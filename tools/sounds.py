"""Makes every sound of the game from nothing but arithmetic. No recordings are used.

Run with the Python that comes with Blender, because it has numpy:
  /Applications/Blender.app/Contents/Resources/5.2/python/bin/python3.13 -I tools/sounds.py [folder] [name ...]

Writes public/sounds/*.ogg (Opus) and *.m4a (AAC, for browsers without Opus).
"""

import concurrent.futures
import pathlib
import subprocess
import sys
import wave

import numpy as np

RATE = 48_000
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "sounds"


# Building blocks


def seconds(length):
    return np.arange(int(length * RATE)) / RATE


def noise(length, rng):
    return rng.standard_normal(int(length * RATE))


def band(x, low, high, slope=1.0):
    """Keeps the frequencies between low and high, with soft edges."""
    spectrum = np.fft.rfft(x)
    f = np.maximum(np.fft.rfftfreq(len(x), 1 / RATE), 1e-3)
    gain = 1 / np.sqrt(1 + (low / f) ** (4 * slope)) / np.sqrt(1 + (f / high) ** (4 * slope))
    return np.fft.irfft(spectrum * gain, len(x))


def modes(excitation, freqs, decays, gains):
    """Rings a body with the given resonances. This is what makes a knock sound like wood or iron."""
    n = len(excitation)
    t = np.arange(n) / RATE
    size = 2 * n
    spectrum = np.fft.rfft(excitation, size)
    body = np.zeros(n)
    for f, d, g in zip(freqs, decays, gains):
        body += g * np.sin(2 * np.pi * f * t) * np.exp(-t / d)
    return np.fft.irfft(spectrum * np.fft.rfft(body, size), size)[:n]


def fade(x, start=0.005, end=0.05):
    x = x.copy()
    a, b = int(start * RATE), int(end * RATE)
    if a:
        x[:a] *= np.linspace(0, 1, a)
    if b:
        x[-b:] *= np.linspace(1, 0, b) ** 2
    return x


def put(target, x, at, gain=1.0):
    i = max(int(at * RATE), 0)
    if i >= len(target):
        return
    x = x[: len(target) - i]
    target[i : i + len(x)] += x * gain


def smooth_random(length, per_second, rng):
    """A slow random curve between about -1 and 1."""
    points = rng.uniform(-1, 1, int(length * per_second) + 4)
    t = seconds(length) * per_second
    i = t.astype(int)
    f = t - i
    f = f * f * (3 - 2 * f)
    return points[i] * (1 - f) + points[i + 1] * f


def room(x, rng, length=0.7, wet=0.22, dark=2600):
    """Puts a mono sound in a stone room and returns stereo."""
    tail = int(length * 1.6 * RATE)
    dry = np.concatenate([x, np.zeros(tail)])
    out = []
    for _ in range(2):
        n = rng.standard_normal(tail) * np.exp(-np.arange(tail) / RATE * 6.9 / length)
        n[: int(0.006 * RATE)] = 0
        n = band(n, 120, dark)
        n /= np.sqrt(np.sum(n**2))
        size = len(dry) + tail
        out.append(dry + wet * 3 * np.fft.irfft(np.fft.rfft(dry, size) * np.fft.rfft(n, size), size)[: len(dry)])
    return np.stack(out)


def wide(left, right):
    return np.stack([left, right])


def loop(x, overlap=1.0):
    """Mixes the end into the beginning so that the sound can repeat without a seam."""
    n = int(overlap * RATE)
    head, body, tail = x[..., :n], x[..., n:-n], x[..., -n:]
    t = np.linspace(0, np.pi / 2, n)
    return np.concatenate([tail * np.cos(t) + head * np.sin(t), body], axis=-1)


# Bodies


def knock(rng, size=1.0, hard=1.0, length=0.5):
    """Something struck: small sizes are latches, big ones are beams."""
    hit = np.zeros(int(length * RATE))
    n = int(0.004 * RATE / hard)
    hit[:n] = rng.standard_normal(n) * np.hanning(n)
    base = np.array([1, 1.58, 2.24, 2.92, 3.7, 4.9]) * 210 / size
    base *= rng.uniform(0.96, 1.04, len(base))
    return modes(hit, base, 0.07 * size**0.5 / np.arange(1, 7) ** 0.6, 1 / np.arange(1, 7) ** 0.8)


def iron(rng, size=1.0, length=0.9, ring=0.22):
    hit = np.zeros(int(length * RATE))
    n = int(0.0015 * RATE)
    hit[:n] = rng.standard_normal(n)
    base = np.array([1, 2.76, 5.4, 8.93, 11.3]) * 640 / size * rng.uniform(0.97, 1.03, 5)
    return modes(hit, base, ring / np.arange(1, 6) ** 0.7, [1, 0.8, 0.6, 0.35, 0.2])


def stone(rng, size=1.0, length=0.6):
    hit = np.zeros(int(length * RATE))
    n = int(0.006 * RATE)
    hit[:n] = rng.standard_normal(n) * np.hanning(n)
    low = modes(hit, np.array([62, 118, 190]) / size, [0.05, 0.035, 0.02], [1.4, 0.8, 0.5])
    grit = band(noise(length, rng), 900, 5200) * np.exp(-seconds(length) / 0.018)
    return low + 0.12 * grit * np.max(np.abs(low))


def creak(rng, length, rate=(28, 60), size=1.0, roughness=0.5):
    """Wood that sticks and slips. The rate of the slips is the pitch of the creak."""
    slips = np.zeros(int(length * RATE))
    path = smooth_random(length, 2.2, rng) * 0.5 + 0.5
    speed = rate[0] + (rate[1] - rate[0]) * path
    phase = np.cumsum(speed) / RATE + 0.05 * roughness * np.cumsum(smooth_random(length, 60, rng)) / RATE * 60
    ticks = np.flatnonzero(np.diff(np.floor(phase)) > 0)
    slips[ticks] = rng.uniform(0.4, 1.0, len(ticks))
    f = np.array([190, 340, 520, 810, 1240, 1900]) / size * rng.uniform(0.95, 1.05, 6)
    body = modes(slips, f, [0.03, 0.024, 0.018, 0.012, 0.008, 0.005], [1, 0.9, 0.8, 0.5, 0.35, 0.2])
    swell = np.clip(smooth_random(length, 3, rng) * 0.6 + 0.6, 0.05, 1)
    return fade(body * swell, 0.08, 0.2)


def scrape(rng, length, low=300, high=3000, grain=90):
    """Something heavy dragged over stone."""
    x = band(noise(length, rng), low, high)
    chatter = np.abs(band(noise(length, rng), 8, grain)) * 2.2
    push = np.sin(np.linspace(0, np.pi, len(x))) ** 0.5
    rumble = band(noise(length, rng), 40, 140) * 1.6
    return fade((x * (0.25 + chatter) + rumble) * push, 0.03, 0.08)


def step(rng, weight=1.0, soft=False):
    out = np.zeros(int(0.5 * RATE))
    heel, toe = knock(rng, 1.9 * weight, 0.5), knock(rng, 1.4 * weight, 0.4)
    put(out, heel, 0)
    put(out, toe, 0.11, 0.45)
    put(out, band(noise(0.25, rng), 200, 1500) * np.exp(-seconds(0.25) / 0.05), 0.02, 0.05 if soft else 0.02)
    return out


# The sounds. Each returns stereo. A name ending in -loop repeats for ever.


def clock_tick(rng, dull=False):
    """One second a beat, and always the same two beats."""
    out = np.zeros(int(2 * RATE))
    for at, size in ((0.0, 0.34), (1.0, 0.4)):
        for echo, gain in ((0, 1.0), (0.021, 0.45), (0.047, 0.25)):
            put(out, knock(rng, size, 1.4, 0.3), at + echo, gain)
        put(out, knock(rng, 2.6, 0.5, 0.45), at + 0.004, 0.5)
        put(out, iron(rng, 0.6, 0.4, 0.05), at, 0.12)
    if dull:
        out = band(out, 60, 900)
    x = room(out, rng, 0.5, 0.18)
    turned = x[:, : len(out)].copy()
    turned[:, : x.shape[1] - len(out)] += x[:, len(out) :]  # The echo of the end belongs to the beginning.
    return turned


def wind(rng):
    sides = []
    gust = smooth_random(26, 0.45, rng) * 0.5 + 0.55
    for _ in range(2):
        own = smooth_random(26, 0.8, rng) * 0.2
        low = band(noise(26, rng), 60, 260) * 1.3
        whistle = band(noise(26, rng), 380, 620, 3) * np.clip(gust - 0.55, 0, 1) * 2.4
        sides.append((low + whistle) * np.clip(gust + own, 0.08, 1.3))
    return loop(wide(*sides), 2)


def fire(rng):
    length = 18
    out = band(noise(length, rng), 70, 420) * (0.35 + 0.12 * smooth_random(length, 3, rng))
    for at in np.sort(rng.uniform(0.2, length - 0.3, 95)):
        size = rng.pareto(2.2) + 0.25
        snap = band(noise(0.05, rng), 900, 7000) * np.exp(-seconds(0.05) / rng.uniform(0.0015, 0.008))
        put(out, snap, at, 0.5 * min(size, 2.6))
    return loop(room(out, rng, 0.35, 0.1)[:, : int(length * RATE)], 1)


def breath(rng):
    """The air in the gap. In, and out, and slower than a person."""
    length = 14.0
    t = seconds(length)
    cycle = (t % 7.0) / 7.0
    inward = np.where(cycle < 0.4, np.sin(np.pi * np.clip(cycle / 0.4, 0, 1)) ** 1.5, 0)
    out = np.where((cycle > 0.48) & (cycle < 0.98), np.sin(np.pi * np.clip((cycle - 0.48) / 0.5, 0, 1)) ** 2, 0)
    sides = []
    for _ in range(2):
        a = band(noise(length, rng), 700, 1700, 1.5) * inward
        b = band(noise(length, rng), 260, 800, 1.5) * out * 1.6
        sides.append(a + b + band(noise(length, rng), 40, 90) * out * 1.5)
    return wide(*sides)


def presence(rng):
    """More felt than heard. Two very low tones that do not quite agree."""
    length = 20
    t = seconds(length)
    sides = []
    for shift in (0, 0.11):
        tone = np.sin(2 * np.pi * (41 + shift) * t) + 0.7 * np.sin(2 * np.pi * (43.7 - shift) * t)
        air = band(noise(length, rng), 90, 170) * 0.5
        sides.append(tone * 0.6 + air + 0.18 * np.sin(2 * np.pi * (123.4 + shift) * t))
    return loop(wide(*sides), 2)


def summer(rng):
    """Rooks a field away, and a sheet that moves in the opening."""
    length = 24
    left = band(noise(length, rng), 180, 900) * 0.045
    right = band(noise(length, rng), 180, 900) * 0.045
    for at in np.sort(rng.uniform(0.5, length - 3, 9)):
        pan = rng.uniform(0.25, 0.75)
        pitch = rng.uniform(0.85, 1.12)
        for i in range(rng.integers(1, 4)):
            call = rook(rng, pitch * rng.uniform(0.98, 1.02))
            gain = rng.uniform(0.12, 0.3)
            put(left, call, at + i * 0.55, gain * (1 - pan))
            put(right, call, at + i * 0.55 + 0.0004, gain * pan)
    for at in (2.2, 7.9, 9.0, 15.6, 20.4):
        flap = band(noise(0.7, rng), 120, 1500) * np.sin(np.linspace(0, np.pi, int(0.7 * RATE))) ** 3
        put(left, flap, at, 0.22)
        put(right, flap, at + 0.01, 0.35)
    return loop(wide(left, right), 2)


def rook(rng, pitch):
    length = 0.42
    t = seconds(length)
    f = 520 * pitch * (1 - 0.16 * t / length)
    phase = 2 * np.pi * np.cumsum(f) / RATE
    buzz = sum(np.sin(k * phase + rng.uniform(0, 6)) / k**0.6 for k in range(1, 12))
    buzz = buzz * (0.6 + 0.4 * np.sin(2 * np.pi * 68 * t))
    shape = np.minimum(t / 0.03, 1) * np.clip((length - t) / 0.16, 0, 1)
    return band(buzz + 0.6 * rng.standard_normal(len(t)), 700, 2300) * shape


def latch(rng):
    out = np.zeros(int(1.5 * RATE))
    put(out, iron(rng, 1.5, 0.5, 0.05), 0.0, 0.5)
    put(out, scrape(rng, 0.18, 900, 4200, 160), 0.02, 0.03)
    put(out, iron(rng, 1.1, 0.8, 0.09), 0.62, 1.0)
    put(out, knock(rng, 1.3, 1.0), 0.622, 0.9)
    put(out, iron(rng, 1.2, 0.5, 0.06), 0.71, 0.25)
    return room(out, rng, 0.8, 0.3)


def bend(rng):
    """The door bends without a sound. What is heard is the room holding its breath."""
    length = 3.6
    t = seconds(length)
    swell = np.sin(np.pi * t / length) ** 2
    tone = np.sin(2 * np.pi * np.cumsum(58 - 16 * t / length) / RATE)
    return wide(tone * swell, np.roll(tone, 300) * swell)


def clock_stops(rng):
    out = np.zeros(int(2.4 * RATE))
    put(out, knock(rng, 0.34, 1.4, 0.3), 0, 1)
    put(out, knock(rng, 0.4, 1.0, 0.3), 0.98, 0.6)
    put(out, iron(rng, 0.42, 1.3, 0.5), 1.0, 0.1)
    return room(out, rng, 1.1, 0.35)


def clock_runs(rng):
    """From one beat a second to a single tone, and then nothing."""
    length = 6.2
    out = np.zeros(int((length + 0.4) * RATE))
    beat = knock(rng, 0.34, 1.4, 0.2) + 0.5 * knock(rng, 2.2, 0.6, 0.2)
    bell = iron(rng, 0.8, 0.2, 0.05)
    at, i = 0.0, 0
    while at < length:
        put(out, beat, at, (0.9 if i % 2 else 1.0) * (1 - 0.55 * at / length))
        put(out, bell, at, 0.05 + 0.12 * at / length)
        at += 0.6 * (0.012 / 0.6) ** ((at / length) ** 0.75)
        i += 1
    t = seconds(length + 0.4)
    out += band(noise(length + 0.4, rng), 150, 900) * np.clip(t / length, 0, 1) ** 2 * 0.25 * (t < length)
    return room(out, rng, 1.6, 0.35)


def clock_change(rng, up):
    length = 1.3
    out = np.zeros(int(length * RATE))
    at = 0.0
    while at < 1.1:
        part = at / 1.1
        put(out, knock(rng, 0.3, 1.5, 0.12), at, 0.5 + 0.5 * part)
        put(out, iron(rng, 0.7, 0.12, 0.03), at, 0.1)
        at += 0.085 * (0.18 ** (part if up else 1 - part))
    put(out, knock(rng, 1.9, 0.8), 1.12, 1.3)
    put(out, iron(rng, 1.0, 0.4, 0.3), 1.12, 0.14)
    return room(out, rng, 0.9, 0.3)


def heart(rng):
    """His own heart from the inside. It races, and slows down a little, and he breathes as if he had been running."""
    length = 9.0
    t = seconds(0.4)
    out = np.zeros(int(length * RATE))
    at, gap = 0.05, 0.46
    while at < length - 0.8:
        gain = 1 - 0.75 * (at / length) ** 1.5
        for delay, pitch, size in ((0, 52, 1.0), (0.17, 66, 0.6)):
            # The overtones carry it on small loudspeakers.
            beat = np.sin(2 * np.pi * pitch * t * (1 + 0.5 * np.exp(-t * 40)))
            beat = np.tanh(2.2 * beat) * np.exp(-t / 0.07) * np.minimum(t / 0.006, 1)
            put(out, beat, at + delay, gain * size)
        at += gap * rng.uniform(0.98, 1.02)
        gap += 0.018
    out = band(out, 30, 420)
    for i in range(5):
        x = band(noise(0.75, rng), 500, 2100, 1.5) * np.sin(np.pi * seconds(0.75) / 0.75) ** 2
        put(out, x, 0.9 + i * 1.45, 0.05 * (1 - i * 0.12))
    return room(out, rng, 0.3, 0.05, 900)[:, : int(length * RATE)]


def stone_falls(rng):
    out = np.zeros(int(2.4 * RATE))
    put(out, scrape(rng, 0.35, 300, 2600, 120), 0, 0.12)
    for at, gain in ((0.55, 1.0), (0.78, 0.4), (0.93, 0.2)):
        put(out, stone(rng, 1.0), at, gain)
    for at in 0.6 + rng.exponential(0.35, 40):
        put(out, stone(rng, 0.16, 0.1), at, rng.uniform(0.01, 0.05))
    return room(out, rng, 1.0, 0.35)


def grains(rng, length, count, low, high, decay=0.003):
    out = np.zeros(int(length * RATE))
    for at in np.sort(rng.beta(1.6, 2.6, count) * (length - 0.05)):
        grain = band(noise(0.03, rng), low, high) * np.exp(-seconds(0.03) / decay)
        put(out, grain, at, rng.uniform(0.1, 1))
    return out


def rust(rng):
    return room(grains(rng, 1.4, 260, 2500, 9000, 0.0015), rng, 0.4, 0.15)


def creak_far(rng):
    out = np.zeros(int(2.4 * RATE))
    put(out, creak(rng, 1.3, (16, 48), 1.5), 0)
    put(out, knock(rng, 2.6, 0.7), 1.35, 1.4)
    put(out, iron(rng, 1.0, 0.7, 0.12), 1.38, 0.2)
    return room(out, rng, 0.9, 0.35)


def door_leans(rng):
    return room(creak(rng, 1.1, (12, 34), 1.7), rng, 0.6, 0.22)


def chair(rng):
    out = np.zeros(int(1.6 * RATE))
    put(out, scrape(rng, 0.6, 250, 2400, 70), 0, 0.5)
    put(out, creak(rng, 0.5, (60, 120), 0.9), 0.1, 0.35)
    put(out, knock(rng, 1.6, 0.9), 0.6, 1.0)
    put(out, scrape(rng, 0.75, 250, 2100, 60), 0.78, 0.45)
    return room(out, rng, 0.7, 0.22)


def blind(rng):
    out = np.zeros(int(1.4 * RATE))
    for i, at in enumerate(np.linspace(0, 0.7, 34)):
        put(out, knock(rng, 0.35, 1.3, 0.08), at + rng.uniform(-0.004, 0.004), 0.25 + 0.1 * (i % 3))
    put(out, band(noise(0.8, rng), 500, 3800) * np.hanning(int(0.8 * RATE)), 0, 0.04)
    put(out, iron(rng, 0.7, 0.4, 0.05), 0.86, 0.6)
    return room(out, rng, 0.5, 0.18)


def wall_groans(rng):
    out = np.zeros(int(2.6 * RATE))
    put(out, creak(rng, 1.8, (7, 18), 3.2), 0, 1.0)
    put(out, band(noise(1.8, rng), 30, 95) * np.hanning(int(1.8 * RATE)), 0, 0.5)
    put(out, grains(rng, 1.7, 160, 1400, 6000), 0.7, 0.1)
    return room(out, rng, 0.8, 0.25)


def stone_scrape(rng):
    out = np.zeros(int(1.2 * RATE))
    put(out, scrape(rng, 0.8, 350, 3600, 130), 0, 0.5)
    put(out, stone(rng, 0.7), 0.82, 0.35)
    return room(out, rng, 0.6, 0.2)


def set_stone(rng):
    out = np.zeros(int(1.9 * RATE))
    wet = band(noise(0.9, rng), 250, 1300) * np.abs(band(noise(0.9, rng), 5, 40)) * 6
    put(out, stone(rng, 1.3), 0.02, 0.8)
    put(out, fade(wet, 0.05, 0.4), 0.05, 0.3)
    put(out, stone(rng, 1.1), 0.95, 0.35)
    return room(out, rng, 0.5, 0.18)


def paper(rng):
    out = np.zeros(int(1.1 * RATE))
    for at, gain in ((0.0, 1), (0.28, 0.6), (0.52, 0.9)):
        put(out, grains(rng, 0.4, 130, 1800, 11000, 0.0022), at, gain)
    put(out, iron(rng, 0.55, 0.4, 0.05), 0.72, 0.25)
    return room(out, rng, 0.35, 0.12)


def locked(rng):
    out = np.zeros(int(1.0 * RATE))
    for at, gain in ((0, 1), (0.13, 0.7), (0.24, 0.85)):
        put(out, knock(rng, 1.2, 1.1), at, gain)
        put(out, iron(rng, 1.0, 0.3, 0.04), at + 0.006, 0.35 * gain)
    return room(out, rng, 0.5, 0.2)


def unlock(rng):
    out = np.zeros(int(2.2 * RATE))
    put(out, iron(rng, 0.8, 0.3, 0.03), 0, 0.4)
    put(out, iron(rng, 1.2, 0.5, 0.07), 0.42, 0.9)
    put(out, knock(rng, 1.1, 1.2), 0.425, 0.9)
    put(out, creak(rng, 0.9, (45, 95), 1.0), 0.8, 0.4)
    return room(out, rng, 0.7, 0.25)


def take_planks(rng):
    out = np.zeros(int(1.8 * RATE))
    for at, size, gain in ((0, 1.9, 1), (0.18, 1.5, 0.6), (0.5, 2.1, 0.8), (0.62, 1.4, 0.5), (1.0, 1.8, 0.7)):
        put(out, knock(rng, size, 0.8), at, gain)
    put(out, scrape(rng, 0.5, 300, 1800, 60), 0.25, 0.15)
    put(out, iron(rng, 1.3, 0.5, 0.08), 1.02, 0.3)
    return room(out, rng, 0.6, 0.22)


def skid(rng):
    out = np.zeros(int(1.9 * RATE))
    put(out, scrape(rng, 0.45, 900, 6500, 200), 0.1, 0.5)
    t = seconds(0.45)
    put(out, np.sin(2 * np.pi * np.cumsum(1500 - 900 * t / 0.45) / RATE) * np.hanning(len(t)), 0.1, 0.05)
    put(out, knock(rng, 2.0, 0.9), 0.62, 1.1)
    put(out, iron(rng, 1.2, 0.8, 0.12), 0.63, 0.4)
    put(out, knock(rng, 1.7, 0.8), 0.86, 0.5)
    return room(out, rng, 0.7, 0.25)


def boards(rng):
    out = np.zeros(int(2.4 * RATE))
    for at in (0, 0.7, 1.4):
        put(out, knock(rng, 2.0, 0.9), at, 0.7)
        put(out, scrape(rng, 0.22, 300, 1900, 70), at + 0.08, 0.15)
        put(out, knock(rng, 1.7, 1.2), at + 0.34, 1.1)
    return room(out, rng, 0.6, 0.22)


def prop(rng):
    out = np.zeros(int(1.8 * RATE))
    put(out, knock(rng, 2.0, 0.8), 0, 0.6)
    put(out, scrape(rng, 0.25, 700, 5000, 180), 0.3, 0.25)
    put(out, iron(rng, 1.5, 0.9, 0.14), 0.58, 0.9)
    put(out, stone(rng, 0.9), 0.58, 1.0)
    put(out, creak(rng, 0.5, (20, 40), 1.8), 0.7, 0.4)
    return room(out, rng, 0.7, 0.25)


def bolts_drawn(rng):
    out = np.zeros(int(3.0 * RATE))
    for i, at in enumerate((0, 0.8, 1.55)):
        put(out, scrape(rng, 0.26, 700, 5200, 210), at, 0.35)
        put(out, iron(rng, 1.3 + 0.1 * i, 0.7, 0.12), at + 0.27, 0.9)
        put(out, knock(rng, 1.6, 1.0), at + 0.275, 0.7)
    return room(out, rng, 0.9, 0.3)


def blackout(rng):
    length = 1.8
    t = seconds(length)
    thump = np.sin(2 * np.pi * np.cumsum(70 * np.exp(-t * 3) + 24) / RATE) * np.exp(-t / 0.45)
    return room(thump, rng, 1.4, 0.3, 400)


def steps(rng, away=False):
    count = 6
    out = np.zeros(int(5.0 * RATE))
    for i in range(count):
        near = (i + 1) / count
        gain = 0.25 + 0.6 * (1 - near if away else near)
        put(out, step(rng, 1.0), 0.05 + i * (0.66 if away else 0.62) + rng.uniform(-0.03, 0.03), gain)
        if i == 3:
            put(out, creak(rng, 0.3, (40, 70), 1.3), i * 0.62 + 0.1, 0.25)
    out = band(out, 50, 850)
    if not away:
        handle = np.zeros_like(out)
        put(handle, iron(rng, 0.9, 0.4, 0.05), 4.05, 0.14)
        put(handle, iron(rng, 1.0, 0.4, 0.05), 4.55, 0.11)
        out += handle
    return room(out, rng, 1.1, 0.4, 1200)


def inner_door(rng):
    out = np.zeros(int(2.4 * RATE))
    put(out, iron(rng, 1.0, 0.4, 0.05), 0, 0.6)
    put(out, creak(rng, 1.5, (26, 70), 1.2), 0.15, 0.7)
    put(out, band(noise(1.6, rng), 100, 500) * np.hanning(int(1.6 * RATE)), 0.3, 0.05)
    return room(out, rng, 1.0, 0.35)


def glass(rng, length=1.6):
    out = np.zeros(int(length * RATE))
    put(out, band(noise(0.09, rng), 1500, 12000) * np.exp(-seconds(0.09) / 0.012), 0, 1.0)
    for at in rng.exponential(0.16, 60):
        t = seconds(0.25)
        f = rng.uniform(2400, 9000)
        put(out, np.sin(2 * np.pi * f * t) * np.exp(-t / rng.uniform(0.01, 0.06)), at, rng.uniform(0.02, 0.16))
    return out


def scare(rng):
    """The hand on the bars. One blow, all at once."""
    out = np.zeros(int(2.6 * RATE))
    put(out, iron(rng, 2.6, 1.6, 0.4), 0, 1.6)
    put(out, knock(rng, 3.4, 1.2, 0.9), 0, 2.2)
    put(out, glass(rng), 0.015, 1.3)
    t = seconds(1.1)
    f = 240 + 170 * np.sin(np.pi * t / 1.1) + 30 * smooth_random(1.1, 30, rng)
    phase = 2 * np.pi * np.cumsum(f) / RATE
    throat = sum(np.sin(k * phase) / k**0.5 for k in range(1, 9)) * (0.5 + 0.5 * np.sin(2 * np.pi * 37 * t))
    put(out, fade(band(throat + 1.5 * noise(1.1, rng), 300, 2800), 0.01, 0.5), 0.03, 0.42)
    boom = np.sin(2 * np.pi * np.cumsum(82 * np.exp(-seconds(1.2) * 4) + 34) / RATE) * np.exp(-seconds(1.2) / 0.3)
    put(out, boom, 0, 2.0)
    return room(np.tanh(out * 0.9), rng, 1.0, 0.25)


def scare_soft(rng):
    """The same moment without the blow: something comes closer, slowly."""
    length = 5.0
    t = seconds(length)
    swell = np.sin(np.pi * np.clip(t / length, 0, 1)) ** 2
    tone = np.sin(2 * np.pi * np.cumsum(46 + 10 * t / length) / RATE) + 0.4 * np.sin(2 * np.pi * 69.5 * t)
    air = band(noise(length, rng), 200, 700) * 0.4
    out = (tone + air) * swell
    put(out, band(glass(rng, 1.0), 800, 5000), 3.6, 0.1)
    return room(out, rng, 1.2, 0.3, 900)


def long_push(rng):
    length = 5.4
    out = np.zeros(int((length + 0.6) * RATE))
    shape = np.sin(np.pi * np.clip(seconds(length) / length, 0, 1)) ** 0.7
    put(out, creak(rng, length, (6, 22), 2.8) * shape, 0, 1.0)
    put(out, creak(rng, length, (18, 44), 1.5) * shape, 0, 0.35)
    put(out, band(noise(length, rng), 28, 80) * shape, 0, 0.8)
    for at in (2.1, 3.0, 3.7):
        put(out, iron(rng, 1.4, 0.6, 0.1), at, 0.18)
    return room(out, rng, 0.9, 0.3)


def leaves(rng):
    out = np.zeros(int(5.4 * RATE))
    for i in range(6):
        grass = band(noise(0.55, rng), 500, 4200) * np.hanning(int(0.55 * RATE)) ** 1.5
        gain = 0.9 * 0.72**i
        at = 0.1 + i * 0.85 + rng.uniform(-0.05, 0.05)
        put(out, grass, at, 0.35 * gain)
        put(out, stone(rng, 1.8), at + 0.18, 0.8 * gain)
    return room(band(out, 35, 1700), rng, 0.5, 0.12)


def pen(rng):
    out = np.zeros(int(2.6 * RATE))
    at = 0.0
    while at < 2.3:
        length = rng.uniform(0.05, 0.2)
        stroke = band(noise(length, rng), 1900, 7500) * np.hanning(int(length * RATE)) ** 0.5
        put(out, stroke, at, rng.uniform(0.4, 1))
        at += length + rng.choice([0.02, 0.05, 0.16])
    return room(out, rng, 0.35, 0.1)


def behind(x, rng, high=420, wet=0.5):
    """The same sound from another floor: only the low part comes through, and mostly by way of the walls."""
    return room(band(x, 40, high), rng, 1.1, wet, 700)


def bolt(rng, out, at, gain=1.0, length=0.32):
    put(out, scrape(rng, length, 500, 4200, 110), at, 0.3 * gain)
    put(out, iron(rng, 1.25, 0.6, 0.09), at + length, 0.7 * gain)
    put(out, knock(rng, 1.7, 1.0), at + length, 1.0 * gain)


def page(rng):
    out = np.zeros(int(1.3 * RATE))
    t = seconds(0.62)
    sweep = band(noise(0.62, rng), 700, 6500) * np.sin(np.pi * t / 0.62) ** 1.5
    put(out, sweep, 0.05, 0.12)
    put(out, grains(rng, 0.6, 120, 1500, 8000, 0.002), 0.08, 0.6)
    put(out, band(noise(0.2, rng), 180, 1400) * np.exp(-seconds(0.2) / 0.03), 0.66, 0.35)
    return room(out, rng, 0.35, 0.12)


def steps_below(rng):
    """Somebody light goes past the door and down stone steps, and would sooner not be heard."""
    out = np.zeros(int(5.0 * RATE))
    at = 0.15
    for i in range(10):
        gain = 0.85 * (1 - 0.075 * i)
        put(out, step(rng, 0.62, True), at, gain)
        put(out, band(noise(0.25, rng), 900, 3600) * np.hanning(int(0.25 * RATE)), at + 0.1, 0.012 * gain)
        at += 0.36 if i < 4 else 0.44
    return room(out, rng, 1.2, 0.5, 1500)


def bolts_below(rng):
    out = np.zeros(int(3.6 * RATE))
    bolt(rng, out, 0.1, 1.0)
    bolt(rng, out, 1.9, 0.9, 0.4)
    return behind(out, rng, 620)


def door_soft(rng):
    out = np.zeros(int(2.0 * RATE))
    put(out, creak(rng, 0.7, (22, 38), 1.2, 0.3), 0, 0.22)
    put(out, knock(rng, 1.5, 0.6), 0.78, 0.5)
    put(out, iron(rng, 0.8, 0.3, 0.04), 1.06, 0.35)
    put(out, scrape(rng, 0.2, 500, 3000, 90), 1.3, 0.12)
    put(out, knock(rng, 0.9, 0.9), 1.5, 0.4)
    return room(out, rng, 0.8, 0.3)


def bolts_home(rng):
    out = np.zeros(int(2.0 * RATE))
    bolt(rng, out, 0.02, 1.0, 0.2)
    bolt(rng, out, 0.85, 1.0, 0.18)
    return room(out, rng, 0.8, 0.28)


def bar_turns(rng):
    """Iron that is turned round in a stone hole. It bites, slips, and is held."""
    out = np.zeros(int(3.4 * RATE))
    for at, length, gain in ((0.0, 1.1, 1.0), (1.35, 0.75, 0.7)):
        n = int(length * RATE)
        slips = np.abs(smooth_random(length, 26, rng)) ** 2
        grit = band(noise(length, rng), 260, 2300) * slips[:n] * np.sin(np.pi * seconds(length) / length) ** 0.6
        put(out, modes(grit, np.array([310, 742, 1390, 2210]), [0.06, 0.05, 0.035, 0.02], [1, 0.8, 0.5, 0.3]), at, 0.02 * gain)
        put(out, grit, at, 0.18 * gain)
    put(out, stone(rng, 0.9), 2.25, 0.5)
    return room(out, rng, 0.9, 0.35, 2100)


def knuckles(rng):
    out = np.zeros(int(1.2 * RATE))
    for at, gain in ((0, 1), (0.24, 0.85), (0.5, 0.95)):
        put(out, knock(rng, 1.15, 1.2), at, gain)
    return room(out, rng, 0.7, 0.25)


def bolt_back(rng):
    out = np.zeros(int(2.8 * RATE))
    bolt(rng, out, 0.05, 0.8, 0.3)
    put(out, creak(rng, 1.1, (26, 58), 1.2), 0.9, 0.45)
    put(out, step(rng, 0.62, True), 1.7, 0.4)
    put(out, step(rng, 0.62, True), 2.1, 0.35)
    return room(out, rng, 0.8, 0.28)


def bar_drops(rng):
    out = np.zeros(int(2.0 * RATE))
    put(out, scrape(rng, 0.4, 250, 1700, 60), 0, 0.18)
    for at, size, gain in ((0.62, 2.3, 1.0), (0.71, 2.0, 0.6)):
        put(out, knock(rng, size, 0.9), at, gain)
        put(out, iron(rng, 1.6, 0.8, 0.13), at + 0.004, 0.4 * gain)
    return room(out, rng, 0.8, 0.28)


def bar_lifts(rng):
    """The bar goes up a little way without a sound, and is laid down as one lays down something that is lent."""
    out = np.zeros(int(3.6 * RATE))
    put(out, creak(rng, 0.9, (14, 24), 1.8, 0.3), 0.1, 0.5)
    put(out, iron(rng, 1.6, 0.6, 0.1), 0.95, 0.12)
    put(out, knock(rng, 2.3, 0.5), 2.5, 0.5)
    put(out, iron(rng, 1.6, 0.6, 0.1), 2.51, 0.2)
    return room(out, rng, 1.0, 0.35)


def held_breath(rng):
    """In, out, and then nothing at all for a while. Then somebody lets go."""
    out = np.zeros(int(5.4 * RATE))
    for at, length, low, high, gain in ((0, 1.0, 420, 1900, 0.8), (1.15, 1.0, 260, 1300, 1.0), (3.9, 1.3, 240, 1200, 1.2)):
        x = band(noise(length, rng), low, high, 1.4) * np.sin(np.pi * seconds(length) / length) ** 1.6
        put(out, x, at, gain)
    return room(out, rng, 0.25, 0.08, 1400)


def their_breath(rng):
    """The same breath, a little slower than a man\'s, and it does not stop."""
    out = np.zeros(int(7.0 * RATE))
    for i, at in enumerate((0.1, 1.75, 3.5, 5.2)):
        low, high = (230, 1050) if i % 2 else (340, 1450)
        x = band(noise(1.45, rng), low, high, 1.4) * np.sin(np.pi * seconds(1.45) / 1.45) ** 1.3
        flutter = 1 + 0.35 * smooth_random(1.45, 17, rng)
        put(out, x * flutter, at, 0.7 + 0.12 * i)
    return room(out, rng, 0.25, 0.08, 1200)


def growl(rng):
    length = 2.6
    t = seconds(length)
    pitch = 62 + 5 * smooth_random(length, 3, rng)
    phase = 2 * np.pi * np.cumsum(pitch) / RATE
    throat = sum(np.sin(k * phase + rng.uniform(0, 6)) / k for k in range(1, 16))
    rough = 1 + 0.6 * smooth_random(length, 38, rng)
    x = band(throat * rough, 70, 900) + band(noise(length, rng), 200, 900) * 0.25 * rough
    return room(x * np.sin(np.pi * t / length) ** 0.7, rng, 0.6, 0.2, 1500)


def asks(rng):
    """Three dry syllables without a voice in them, close, and with no room round them."""
    out = np.zeros(int(1.7 * RATE))
    # Where the mouth is, as three resonances for each part, and how much hiss there is.
    parts = (
        (0.02, 0.17, (420, 1950, 2700), 0.9), (0.17, 0.12, (300, 4800, 6400), 0.45),
        (0.33, 0.12, (420, 1950, 2700), 0.8), (0.47, 0.05, (3000, 4300, 5600), 0.8),
        (0.58, 0.13, (300, 2250, 3000), 0.8), (0.69, 0.55, (330, 900, 2300), 1.0),
    )
    for at, length, formants, gain in parts:
        breath_ = noise(length + 0.05, rng)
        envelope = np.sin(np.pi * np.clip(seconds(length + 0.05) / (length + 0.05), 0, 1)) ** 0.8
        x = sum(band(breath_, f * 0.88, f * 1.12, 1.6) * g for f, g in zip(formants, (1, 0.8, 0.45)))
        put(out, x * envelope, at, gain)
    return wide(*(out + 0.02 * band(noise(1.7, rng), 200, 900) * np.hanning(len(out)) for _ in range(2)))


def strip_lead(rng):
    out = np.zeros(int(1.9 * RATE))
    for at in (0.0, 0.45, 0.95):
        put(out, band(noise(0.4, rng), 500, 2600) * np.abs(smooth_random(0.4, 60, rng)) * np.hanning(int(0.4 * RATE)), at, 0.12)
    for at in rng.uniform(0.2, 1.5, 7):
        put(out, band(noise(0.12, rng), 3200, 9000) * np.exp(-seconds(0.12) / 0.016), at, 0.09)
    return room(out, rng, 0.5, 0.18)


def take_ladle(rng):
    out = np.zeros(int(1.4 * RATE))
    put(out, scrape(rng, 0.25, 700, 4000, 140), 0, 0.25)
    put(out, iron(rng, 0.9, 1.1, 0.32), 0.26, 0.8)
    return room(out, rng, 0.8, 0.3)


def take_pencil(rng):
    out = np.zeros(int(0.7 * RATE))
    for at, gain in ((0, 1), (0.09, 0.5)):
        put(out, knock(rng, 0.32, 1.5, 0.15), at, gain)
    return room(out, rng, 0.4, 0.15)


def melt(rng):
    length = 3.6
    t = seconds(length)
    out = band(noise(length, rng), 900, 5200) * (0.1 + 0.06 * smooth_random(length, 9, rng)) * np.sin(np.pi * t / length) ** 0.7
    put(out, iron(rng, 0.9, 0.9, 0.2), 0.05, 0.5)
    for at in np.sort(rng.uniform(0.4, 3.0, 46)):
        put(out, knock(rng, rng.uniform(0.16, 0.4), 1.5, 0.08), at, rng.uniform(0.05, 0.3))
    return room(out, rng, 0.6, 0.2)


def pour(rng):
    length = 4.4
    t = seconds(length)
    hiss = band(noise(length, rng), 1600, 9000) * np.exp(-((t - 0.5) / 1.1) ** 2) * (0.6 + 0.4 * smooth_random(length, 14, rng))
    spit = grains(rng, 2.6, 190, 1500, 9000, 0.004)
    out = np.zeros(int(length * RATE))
    put(out, hiss, 0, 0.2)
    put(out, spit, 0.2, 0.6)
    put(out, stone(rng, 0.5), 3.4, 0.35)
    return room(out, rng, 0.8, 0.28)


def pencil(rng):
    out = np.zeros(int(3.0 * RATE))
    at = 0.0
    while at < 2.7:
        length = rng.uniform(0.06, 0.18)
        stroke = band(noise(length, rng), 700, 3600) * np.hanning(int(length * RATE)) ** 0.5
        put(out, stroke, at, rng.uniform(0.4, 1))
        put(out, knock(rng, 0.3, 1.3, 0.06), at, 0.12)
        at += length + rng.choice([0.03, 0.06, 0.2])
    return room(out, rng, 0.45, 0.15)


def china(rng, length, size=1.0):
    n = int(length * RATE)
    hit = np.zeros(n)
    hit[: int(0.0008 * RATE)] = 1
    base = np.array([1480, 2510, 3890, 5350, 7100]) / size * rng.uniform(0.94, 1.06, 5)
    return modes(hit, base, np.array([0.09, 0.07, 0.05, 0.03, 0.02]) * size, [1, 0.8, 0.7, 0.4, 0.3])


def plate(rng):
    """It slides, and there is just time to know what is coming."""
    out = np.zeros(int(2.6 * RATE))
    put(out, scrape(rng, 0.42, 900, 5200, 160), 0, 0.12)
    put(out, stone(rng, 0.5), 0.72, 0.8)
    for _ in range(26):
        at = 0.72 + rng.exponential(0.09)
        put(out, china(rng, 0.4, rng.uniform(0.5, 1.5)), at, rng.uniform(0.1, 0.8) * np.exp(-(at - 0.72) * 3))
    for i in range(9):
        put(out, china(rng, 0.25, 0.7), 1.15 + 0.5 * (1 - 0.72**i), 0.16 * 0.8**i)
    return room(out, rng, 0.9, 0.3, 5200)


def plate_soft(rng):
    """It slides, tips over on the shelf and rattles round until it lies still."""
    out = np.zeros(int(3.0 * RATE))
    put(out, scrape(rng, 0.8, 900, 4200, 130), 0, 0.14)
    at, gap = 0.95, 0.17
    while gap > 0.02:
        put(out, china(rng, 0.3, 1.4), at, 0.4 * gap / 0.17)
        put(out, knock(rng, 0.7, 0.9, 0.12), at, 0.4 * gap / 0.17)
        at += gap
        gap *= 0.88
    return room(out, rng, 0.8, 0.28)


# name: (function, loudest peak in dB, seed)
# The great cellar. It is large, empty, and answers a little late.


def hall(x, rng, wet=0.42, length=3.4, dark=1700):
    x_ = room(x, rng, length, wet, dark)
    # After this there is nothing left to hear.
    return np.stack([fade(side[: len(x) + int(length * 1.1 * RATE)], 0, 0.4) for side in x_])


def drip(rng):
    """Nine seconds from one drop to the next, for ever."""
    out = np.zeros(int(9 * RATE))
    for at, pitch, gain in ((0.02, 1180, 1.0), (0.062, 1560, 0.4), (0.105, 1910, 0.16)):
        t = seconds(0.09)
        put(out, np.sin(2 * np.pi * (pitch * t + 2600 * t * t)) * np.exp(-t / 0.014), at, gain)
    put(out, band(noise(0.03, rng), 2500, 8000) * np.exp(-seconds(0.03) / 0.003), 0.018, 0.12)
    x = room(out, rng, 3.6, 0.34, 3200)
    turned = x[:, : len(out)].copy()
    turned[:, : x.shape[1] - len(out)] += x[:, len(out) :]
    return turned


def cellar_unlocks(rng):
    """A lock that is oiled once a year, by somebody who then goes no further."""
    out = np.zeros(int(2.6 * RATE))
    put(out, iron(rng, 1.3, 0.4, 0.05), 0.0, 0.45)
    put(out, iron(rng, 1.8, 0.6, 0.09), 0.5, 1.0)
    put(out, knock(rng, 1.9, 1.0), 0.505, 1.0)
    put(out, creak(rng, 1.3, (16, 34), 1.9), 0.95, 0.7)
    return hall(out, rng, 0.35, 1.3, 1900)


def cellar_steps(rng):
    """Down over stone. With every step the walls are further away."""
    count = 6
    near, far = np.zeros(int(3.4 * RATE)), np.zeros(int(3.4 * RATE))
    for i in range(count):
        one = step(rng, 0.95) + 0.25 * np.pad(stone(rng, 0.7, 0.5), (0, 0))[: int(0.5 * RATE)]
        at = 0.03 + i * 0.47 + rng.uniform(-0.02, 0.02)
        put(near, one, at, 0.9 - 0.1 * i)
        put(far, one, at, 0.12 + 0.13 * i)
    a, b = room(near, rng, 0.7, 0.2), hall(far, rng, 0.4)
    long = max(a.shape[1], b.shape[1])
    fit = lambda x: np.pad(x, ((0, 0), (0, long - x.shape[1])))
    return fit(a) + fit(b)


def stub(rng):
    out = np.zeros(int(1.7 * RATE))
    put(out, iron(rng, 1.5, 0.9, 0.24), 0.0, 1.0)
    put(out, knock(rng, 2.4, 0.8), 0.01, 0.8)
    put(out, iron(rng, 1.4, 0.7, 0.2), 0.22, 0.35)
    put(out, knock(rng, 3.4, 0.35, 0.6), 0.5, 1.3)
    put(out, band(noise(0.5, rng), 300, 2400) * np.exp(-seconds(0.5) / 0.1), 0.52, 0.12)
    return hall(out, rng, 0.25)


def deep_knock(rng, gain=1.0):
    """On the other side of something thick. There is more of it in the floor than in the air."""
    body = knock(rng, 4.6, 0.4, 0.9) + 0.6 * knock(rng, 2.9, 0.5, 0.9)
    t = seconds(0.9)
    # Small loudspeakers have no floor in them. For those there is a duller, higher part of the same blow.
    thud = band(knock(rng, 1.5, 0.45, 0.9), 150, 620)
    low = band(body, 30, 330) + 0.5 * np.max(np.abs(body)) * np.sin(2 * np.pi * (47 * t - 9 * t * t)) * np.exp(-t / 0.13)
    even = lambda x: x / np.max(np.abs(x))
    return gain * (even(low) + 0.55 * even(thud))


def knocks(times, gap=0.62, unsure=False):
    def make_(rng):
        out = np.zeros(int((0.4 + times * gap * (1.7 if unsure else 1) + 0.8) * RATE))
        at = 0.03
        for i in range(times):
            put(out, deep_knock(rng), at, (0.55 + 0.3 * rng.random()) if unsure else 0.92 + 0.08 * (i % 2))
            at += gap * (rng.uniform(0.6, 1.9) if unsure else 1.0)
        return hall(out, rng, 0.32, 1.5, 700)

    return make_


def knock_far(rng):
    return hall(band(knocks(3, 0.74)(rng)[0], 30, 300), rng, 0.5, 1.8, 400)


def lid_opens(rng):
    """No hinge, and no creak. Only air that has not been let out for a long time."""
    length = 3.2
    t = seconds(length)
    swell = np.clip(t / 1.4, 0, 1) ** 2 * np.clip((length - t) / 1.3, 0, 1)
    out = (band(noise(length, rng), 28, 95) * 1.8 + band(noise(length, rng), 160, 520, 1.5) * 0.35) * swell
    put(out, knock(rng, 3.6, 0.5, 0.7), 0.05, 0.5 * np.max(np.abs(out)) / 0.35 * 0.2)
    return hall(out, rng, 0.4, 3.0, 700)


def voice(rng, length, pitch, formants, air=0.25):
    """A throat: pulses at a pitch that falls, through the shape of a mouth."""
    t = seconds(length)
    f = pitch[0] + (pitch[1] - pitch[0]) * t / length
    phase = 2 * np.pi * np.cumsum(f * (1 + 0.012 * smooth_random(length, 30, rng))) / RATE
    source = sum(np.sin(k * phase) / k**1.1 for k in range(1, 22))
    x = source + air * 3 * noise(length, rng)
    out = sum(band(x, c * 0.86, c * 1.14, 1.5) * g for c, g in zip(formants, (1, 0.7, 0.35)))
    return out * np.sin(np.pi * t / length) ** 0.7


def titter(rng):
    """High and quick, as if behind a hand. Then lower, and in no hurry at all."""
    out = np.zeros(int(4.4 * RATE))
    at = 0.05
    for i in range(9):
        long = 0.075 + 0.004 * i
        high = 760 - 24 * i + rng.uniform(-25, 25)
        put(out, voice(rng, long, (high, high * 0.82), (620, 1900, 2900), 0.5), at, 0.42 + 0.03 * i - 0.05 * (i % 3))
        at += long + 0.052 + 0.006 * i
    at += 0.42
    for i in range(6):
        long = 0.15 + 0.012 * i
        low = 168 - 13 * i + rng.uniform(-4, 4)
        put(out, voice(rng, long, (low, low * 0.78), (480, 980, 2300), 0.35), at, 1.0 - 0.1 * i)
        at += long + 0.095 + 0.022 * i
    return hall(band(out, 90, 2600), rng, 0.07, 3.4, 1500)


def lid_falls(rng):
    out = np.zeros(int(2.4 * RATE))
    t = seconds(2.0)
    put(out, knock(rng, 5.2, 0.7, 1.4), 0, 2.2)
    put(out, knock(rng, 2.6, 1.3, 0.9), 0.002, 1.2)
    put(out, stone(rng, 1.7, 0.9), 0.004, 1.0)
    peak = np.max(np.abs(out))
    put(out, np.sin(2 * np.pi * (39 * t - 3 * t * t)) * np.exp(-t / 0.4), 0, 0.7 * peak)
    put(out, iron(rng, 1.5, 0.9, 0.2), 0.05, 0.25)
    put(out, knock(rng, 4.0, 0.6, 0.8), 0.31, 0.45)
    return hall(out, rng, 0.36, 5.2, 1200)


def lid_falls_soft(rng):
    """The same weight, laid down instead of dropped."""
    length = 3.0
    t = seconds(length)
    out = np.sin(2 * np.pi * np.cumsum(52 - 5 * t) / RATE) * np.sin(np.pi * np.clip(t / length, 0, 1)) ** 2
    out += band(noise(length, rng), 40, 240) * np.sin(np.pi * t / length) ** 2 * 0.6
    return hall(out, rng, 0.45, 3.6, 500)


def carry_stone(rng):
    out = np.zeros(int(2.0 * RATE))
    put(out, scrape(rng, 0.45, 300, 2600, 100), 0, 0.42)
    for i in range(3):
        put(out, step(rng, 1.25), 0.55 + 0.46 * i, 0.85)
        put(out, stone(rng, 1.2, 0.4), 0.56 + 0.46 * i, 0.16)
    return hall(out, rng, 0.25, 2.6)


def stone_down(rng):
    out = np.zeros(int(1.3 * RATE))
    put(out, stone(rng, 1.6), 0.02, 0.9)
    put(out, knock(rng, 3.4, 0.6, 0.8), 0.022, 1.2)
    put(out, stone(rng, 1.1), 0.15, 0.3)
    put(out, scrape(rng, 0.3, 400, 2600, 110), 0.24, 0.13)
    return hall(out, rng, 0.3, 3.0)


def knock_lid(rng):
    out = np.zeros(int(0.9 * RATE))
    for at, gain in ((0.01, 1.0), (0.34, 0.95)):
        put(out, knock(rng, 1.9, 1.1), at, gain)
        put(out, knock(rng, 3.6, 0.5, 0.7), at, 0.6)
    return hall(out, rng, 0.25, 2.6)


def knock_back(rng):
    """The same two, with the same time between them, from the other side."""
    out = np.zeros(int(1.0 * RATE))
    for at, gain in ((0.01, 1.0), (0.34, 0.95)):
        put(out, deep_knock(rng), at, gain)
    return hall(out, rng, 0.45, 2.4, 700)


def says_yes(rng):
    """His own voice, whispered, with a hand of wood in between."""
    out = np.zeros(int(1.0 * RATE))
    for at, length, formants, gain in ((0.03, 0.12, (290, 2150, 2950), 0.7), (0.12, 0.24, (540, 1820, 2500), 1.0), (0.33, 0.36, (3500, 4700, 5900), 0.55)):
        air = noise(length + 0.04, rng)
        shape = np.sin(np.pi * np.clip(seconds(length + 0.04) / (length + 0.04), 0, 1)) ** 0.8
        put(out, sum(band(air, f * 0.87, f * 1.13, 1.6) * g for f, g in zip(formants, (1, 0.8, 0.45))) * shape, at, gain)
    return hall(band(out, 120, 4200), rng, 0.22, 0.8, 1500)


def lid_lifts(rng):
    """By the width of a finger, with everything that is on it."""
    out = np.zeros(int(2.2 * RATE))
    put(out, creak(rng, 0.9, (9, 17), 2.8, 0.3), 0.02, 0.9)
    put(out, band(noise(1.2, rng), 30, 110) * np.hanning(int(1.2 * RATE)), 0.1, 0.4)
    put(out, knock(rng, 3.8, 0.6, 0.8), 1.3, 1.1)
    put(out, stone(rng, 1.4), 1.305, 0.5)
    return hall(out, rng, 0.35, 3.0)


def take_chisel(rng):
    out = np.zeros(int(0.9 * RATE))
    put(out, knock(rng, 1.0, 0.9), 0, 0.7)
    put(out, iron(rng, 0.42, 0.6, 0.2), 0.1, 0.8)
    put(out, knock(rng, 0.8, 1.0), 0.28, 0.4)
    return room(out, rng, 0.6, 0.2)


def stroke(rng, force=1.0):
    """The mallet, the steel and the stone, all at once."""
    out = np.zeros(int(0.5 * RATE))
    put(out, knock(rng, 1.05, 1.0, 0.3), 0, 0.7 * force)
    put(out, iron(rng, 0.36, 0.4, 0.09), 0.001, 0.8 * force)
    put(out, stone(rng, 0.55, 0.3), 0.002, 0.7 * force)
    put(out, grains(rng, 0.3, 26, 1500, 7000, 0.003), 0.03, 0.14 * force)
    return out


def chisel_tries(rng):
    out = np.zeros(int(1.6 * RATE))
    for i, at in enumerate((0.02, 0.36, 0.69, 1.05)):
        put(out, stroke(rng), at, 0.8 + 0.06 * i)
    return hall(out, rng, 0.28, 2.8, 2600)


def chisel(rng):
    """All the way round. He finds the measure of it, and nothing knocks in between."""
    out = np.zeros(int(4.2 * RATE))
    at = 0.03
    for i in range(12):
        put(out, stroke(rng), at, 0.75 + 0.25 * min(i / 5, 1))
        at += 0.42 - 0.012 * min(i, 9) + rng.uniform(-0.012, 0.012)
    return hall(out, rng, 0.28, 2.8, 2600)


def goes_down(rng):
    """Something heavy that turns round, and goes. It has a long way to go."""
    length = 6.4
    out = np.zeros(int(length * RATE))
    at, gain, dark, gap = 0.05, 1.0, 420.0, 0.5
    while at < length - 0.9:
        put(out, band(deep_knock(rng), 25, dark * 1.5), at, gain)
        drag = band(noise(gap * 0.8, rng), 60, dark * 1.6) * np.hanning(int(gap * 0.8 * RATE))
        put(out, drag, at + 0.08, 0.05 * gain)
        at += gap
        gain, dark, gap = gain * 0.8, max(dark * 0.86, 70), gap * 1.035
    return hall(out, rng, 0.2, 4.0, 700)


def heel(rng):
    """Like a landlady."""
    out = np.zeros(int(1.0 * RATE))
    for at in (0.01, 0.36):
        put(out, knock(rng, 1.25, 1.3), at, 1.0)
        put(out, stone(rng, 0.8, 0.4), at + 0.002, 0.5)
    return room(out, rng, 0.8, 0.22)


def log_settles(rng):
    out = np.zeros(int(1.6 * RATE))
    put(out, knock(rng, 1.7, 0.4), 0.05, 0.6)
    put(out, knock(rng, 1.3, 0.4), 0.2, 0.35)
    put(out, grains(rng, 1.1, 150, 900, 6500, 0.004), 0.06, 0.5)
    return room(out, rng, 0.5, 0.18)


def water_poured(rng):
    """Out of a wide thing into a narrow one. The note goes up as it fills."""
    length = 3.0
    out = band(noise(length, rng), 500, 5200) * (0.05 + 0.03 * smooth_random(length, 11, rng))
    for at in np.sort(rng.uniform(0.05, length - 0.25, 420)):
        long = rng.uniform(0.012, 0.05)
        t = seconds(long * 3)
        f = rng.uniform(380, 1300) * (0.8 + 0.6 * at / length)
        put(out, np.sin(2 * np.pi * (f * t + f * 2.2 * t * t)) * np.exp(-t / long) * np.minimum(t / 0.002, 1), at, rng.uniform(0.05, 0.3))
    shape = np.clip(seconds(length) / 0.25, 0, 1) * np.clip((length - seconds(length)) / 0.5, 0, 1)
    return room(out * shape, rng, 0.7, 0.2)


# The fourth chapter: a wind, a bell, and what comes up the wall


def open_air(x, rng, late=0.34, wet=0.12):
    """Out of doors. Nothing comes back but one wall, a good way off."""
    out = np.concatenate([x, np.zeros(int((late + 0.5) * RATE))])
    far = band(x, 120, 900)
    left, right = out.copy(), out.copy()
    put(left, far, late, wet)
    put(right, far, late + 0.013, wet * 0.8)
    return wide(left, right)


def storm(rng):
    """What the wind does when it means it: it goes over a house with eight sides, and every edge has its own note."""
    length = 28
    sides = []
    gust = np.clip(smooth_random(length, 0.32, rng) * 0.7 + 0.5, 0.03, 1.2) ** 1.5
    for shift in (1.0, 1.09):
        own = np.clip(smooth_random(length, 1.1, rng) * 0.3 + 0.8, 0.2, 1.2)
        roar = band(noise(length, rng), 45, 200) * 1.5
        rush = band(noise(length, rng), 300, 1500) * 0.35 * gust
        howl = sum(
            band(noise(length, rng), f * shift * 0.975, f * shift * 1.025, 4) * np.clip(gust - at, 0, 1) * g
            for f, at, g in ((236, 0.3, 3.2), (318, 0.5, 3.4), (512, 0.7, 2.4))
        )
        sides.append((roar + rush + howl) * gust * own)
    return loop(wide(*sides), 2)


def leaves_far(rng):
    """Leaves that move against a wall outside. Now and then a thorn finds the glass."""
    length = 21
    left, right = np.zeros(int(length * RATE)), np.zeros(int(length * RATE))
    for at in np.sort(rng.uniform(0.1, length - 1.6, 16)):
        long, pan = rng.uniform(0.5, 1.4), rng.uniform(0.15, 0.85)
        x = band(noise(long, rng), 1700, 6500) * (0.35 + np.abs(smooth_random(long, 22, rng))) * np.hanning(int(long * RATE))
        put(left, x, at, 0.16 * (1 - pan))
        put(right, x, at + 0.0005, 0.16 * pan)
    for at in (4.3, 11.8, 12.3, 17.1):
        scratch = squeal(rng, 0.22, 2700, 0.02)
        put(left, scratch, at, 0.03)
        put(right, scratch, at, 0.06)
    return loop(wide(left, right), 1)


def squeal(rng, length, pitch, rise=0.05):
    """Iron or a thorn that slips over something harder."""
    t = seconds(length)
    f = pitch * (1 + rise * np.sin(np.pi * t / length)) * (1 + 0.01 * smooth_random(length, 50, rng))
    phase = 2 * np.pi * np.cumsum(f) / RATE
    x = np.sin(phase) + 0.5 * np.sin(2.01 * phase) + 0.3 * np.sin(3.03 * phase)
    return x * np.clip(smooth_random(length, 26, rng) * 0.7 + 0.6, 0.05, 1.3) * np.sin(np.pi * t / length) ** 0.6


def brass_bell(rng, length=2.0, pitch=1870.0, ring=0.75, hard=1.0):
    """A servants' bell: small, quick, and a little cracked."""
    hit = np.zeros(int(length * RATE))
    n = int(0.0009 * RATE / hard)
    hit[:n] = rng.standard_normal(n)
    parts = np.array([0.502, 1, 1.006, 1.52, 2.04, 2.74, 3.9])
    out = modes(hit, pitch * parts, ring / parts**0.8, [0.35, 1, 0.8, 0.5, 0.42, 0.3, 0.16])
    return out / np.max(np.abs(out))


def jangle(rng, out, at, gain=1.0, pitch=1870.0, strokes=5):
    """It hangs on a spring, so one pull is never one stroke."""
    when = at
    for i in range(strokes):
        put(out, brass_bell(rng, 2.0, pitch * (1 + 0.002 * (i % 2)), 0.75, 1 - 0.1 * i), when, gain * 0.74**i * (1.0 if i % 2 == 0 else 0.8))
        when += 0.135 + 0.012 * i


def dog_walks(rng):
    """Four feet and their claws: over the flags, down the stairs, and back."""
    length = 7.0
    left, right = np.zeros(int(length * RATE)), np.zeros(int(length * RATE))
    at = 0.05
    while at < length - 0.5:
        part = at / (length - 0.5)
        far = np.sin(np.pi * part)
        pan = 0.25 + 0.5 * part
        for foot, lag in enumerate((0, 0.085)):
            paw = band(knock(rng, 1.1, 0.5, 0.2), 60, 1100 - 700 * far) * 0.4
            put(paw, grains(rng, 0.03, 4, 1900, 6000, 0.002), 0.004, 0.35 * (1 - 0.75 * far))
            gain = (1 - 0.72 * far) * (1 if foot else 0.8)
            put(left, paw, at + lag, gain * (1 - pan))
            put(right, paw, at + lag, gain * pan)
        at += 0.27 + 0.05 * far
    return 0.5 * (room(left, rng, 0.9, 0.25) + room(right, rng, 0.9, 0.25)[::-1])


def crank(rng):
    out = np.zeros(int(1.6 * RATE))
    for i in range(7):
        put(out, iron(rng, 0.55, 0.15, 0.02), 0.03 + i * 0.045, 0.3)
    put(out, knock(rng, 0.7, 1.0, 0.2), 0.36, 0.5)
    t = seconds(0.9)
    wire = np.sin(2 * np.pi * np.cumsum(310 - 90 * t) / RATE) * np.exp(-t / 0.2) + 0.4 * band(noise(0.9, rng), 700, 2600) * np.exp(-t / 0.16)
    put(out, wire, 0.37, 0.16)
    return room(out, rng, 0.5, 0.2)


def bell_once(rng):
    out = np.zeros(int(3.0 * RATE))
    jangle(rng, out, 0.02)
    return room(out, rng, 0.8, 0.2)


def bell_far(rng):
    """Two floors down, behind a shut door."""
    out = np.zeros(int(3.0 * RATE))
    jangle(rng, out, 0.02)
    return hall(band(out, 200, 2100), rng, 0.5, 1.9, 1600)


def bell_three(rng):
    """In a house where nobody breathes. There is no mistaking how many."""
    out = np.zeros(int(7.0 * RATE))
    for i in range(3):
        jangle(rng, out, 0.05 + 1.35 * i, 1.0, 1870.0, 3)
    return hall(band(out, 200, 2900), rng, 0.4, 2.8, 2200)


def bell_hangs(rng):
    out = np.zeros(int(1.8 * RATE))
    put(out, iron(rng, 0.5, 0.2, 0.03), 0.02, 0.4)
    put(out, brass_bell(rng, 1.4, 1870, 0.4, 0.6), 0.28, 0.6)
    put(out, brass_bell(rng, 1.0, 1874, 0.2, 0.5), 0.45, 0.3)
    return room(out, rng, 0.7, 0.18)


def wire_snaps(rng):
    out = np.zeros(int(1.5 * RATE))
    t = seconds(1.0)
    twang = np.sin(2 * np.pi * np.cumsum(760 * np.exp(-t / 0.12) + 190) / RATE) * np.exp(-t / 0.09)
    put(out, twang, 0.02, 0.8)
    for at in (0.09, 0.17, 0.3, 0.38, 0.52):
        put(out, iron(rng, 0.35, 0.2, 0.03), at, rng.uniform(0.1, 0.35))
    return room(out, rng, 0.6, 0.2)


def take_rose(rng):
    out = np.zeros(int(1.5 * RATE))
    put(out, band(noise(0.5, rng), 180, 1300) * np.hanning(int(0.5 * RATE)), 0.02, 0.5)
    tear = band(noise(0.3, rng), 900, 6000) * (np.abs(band(noise(0.3, rng), 20, 130)) * 4)
    put(out, fade(tear, 0.01, 0.1), 0.52, 0.16)
    put(out, band(noise(0.4, rng), 150, 900) * np.hanning(int(0.4 * RATE)), 0.9, 0.35)
    return room(out, rng, 0.5, 0.15)


def sack_falls(rng):
    """It takes longer than one likes."""
    out = np.zeros(int(2.2 * RATE))
    put(out, band(noise(0.35, rng), 300, 1800) * np.hanning(int(0.35 * RATE)), 0.02, 0.1)
    t = seconds(0.7)
    thud = np.sin(2 * np.pi * np.cumsum(78 - 40 * t) / RATE) * np.exp(-t / 0.09)
    put(out, thud, 1.18, 1.0)
    put(out, band(noise(0.5, rng), 90, 800) * np.exp(-seconds(0.5) / 0.07), 1.18, 0.5)
    put(out, grains(rng, 0.4, 24, 500, 2600, 0.006), 1.22, 0.1)
    return open_air(out, rng)


def chalk(rng):
    """Scratching out, and then eight letters and an arrow."""
    out = np.zeros(int(3.6 * RATE))

    def line(at, long, force):
        x = band(noise(long, rng), 1700, 7500) * (0.4 + np.abs(band(noise(long, rng), 30, 220)) * 3)
        put(out, x * np.sin(np.pi * seconds(long) / long) ** 0.5, at, 0.5 * force)
        put(out, knock(rng, 0.45, 1.2, 0.1), at, 0.12 * force)

    for i in range(6):
        line(0.03 + 0.14 * i, 0.12, 1.0)
    at = 1.15
    for i in range(18):
        line(at, rng.uniform(0.05, 0.11), 0.7)
        at += rng.uniform(0.09, 0.14) + (0.14 if i % 4 == 3 else 0)
    return open_air(out, rng, 0.2, 0.06)


def stone_grates(rng):
    out = np.zeros(int(1.7 * RATE))
    put(out, scrape(rng, 1.0, 140, 1700, 55), 0.02, 0.9)
    put(out, squeal(rng, 0.3, 610, -0.1), 0.3, 0.04)
    put(out, stone(rng, 2.4, 0.6), 1.0, 0.6)
    return open_air(out, rng)


def pipe_grates(rng):
    out = np.zeros(int(2.0 * RATE))
    put(out, squeal(rng, 0.5, 830, 0.12), 0.05, 0.14)
    put(out, scrape(rng, 0.7, 500, 3400, 120), 0.05, 0.35)
    put(out, iron(rng, 2.6, 0.9, 0.2), 0.62, 0.7)
    put(out, band(noise(1.1, rng), 1500, 6500) * np.hanning(int(1.1 * RATE)) * np.abs(smooth_random(1.1, 20, rng)), 0.5, 0.22)
    return open_air(out, rng)


def chair_carried(rng):
    """Lifted, and taken across the room, and set against a door with its back to the handle."""
    out = np.zeros(int(2.6 * RATE))
    put(out, creak(rng, 0.3, (40, 80), 0.9), 0.02, 0.3)
    for i in range(4):
        put(out, step(rng, 0.9), 0.25 + 0.36 * i, 0.4)
    put(out, knock(rng, 1.5, 0.9), 1.75, 1.0)
    put(out, knock(rng, 1.4, 1.0), 1.83, 0.7)
    put(out, knock(rng, 1.0, 1.2), 2.05, 0.5)
    return room(out, rng, 0.8, 0.25)


def wind_drops(rng):
    """It falls like somebody who has been told to be quiet."""
    length = 3.4
    t = seconds(length)
    sides = []
    for shift in (1.0, 1.06):
        x = band(noise(length, rng), 60, 300) * 1.5
        x += band(noise(length, rng), 300 * shift, 330 * shift, 4) * 2.6 * np.clip(1 - t / 1.3, 0, 1)
        sides.append(x * np.clip(1 - t / 2.9, 0, 1) ** 2.2)
    return wide(*sides)


def pushes(rng):
    """Three times, and each time it has learned something."""
    length = 5.2
    out = np.zeros(int(length * RATE))
    for i, at in enumerate((0.05, 1.55, 3.05)):
        long = 1.1 + 0.15 * i
        t = seconds(long)
        lean = np.sin(2 * np.pi * np.cumsum(44 + 5 * i - 6 * t) / RATE) * np.sin(np.pi * t / long) ** 1.5
        put(out, lean, at, 0.5 + 0.2 * i)
        put(out, creak(rng, long, (18 + 6 * i, 40 + 14 * i), 2.3), at + 0.08, 0.5 + 0.3 * i)
        put(out, knock(rng, 4.4, 0.4, 0.7), at + long - 0.1, 0.35 + 0.2 * i)
    return room(out, rng, 1.0, 0.25)


def door_gives(rng):
    """The top of it, where nobody has set a stone."""
    out = np.zeros(int(2.4 * RATE))
    put(out, creak(rng, 0.5, (60, 150), 1.9), 0.02, 0.8)
    for i in range(9):
        at = 0.5 + 0.9 * (i / 9) ** 1.6
        put(out, knock(rng, rng.uniform(0.7, 1.8), 1.6, 0.3), at, rng.uniform(0.5, 1.1))
        put(out, grains(rng, 0.1, 16, 1200, 7000, 0.003), at, 0.4)
    put(out, knock(rng, 4.6, 0.8, 1.2), 0.56, 1.9)
    put(out, iron(rng, 2.0, 0.6, 0.12), 0.58, 0.3)
    return room(out, rng, 1.1, 0.3)


def stone_falls_far(rng):
    """It slides, and then there are two floors of nothing, and then the yard."""
    out = np.zeros(int(4.2 * RATE))
    put(out, scrape(rng, 1.0, 120, 1500, 45), 0.02, 0.8)
    t = seconds(1.2)
    thud = np.sin(2 * np.pi * np.cumsum(61 - 22 * t) / RATE) * np.exp(-t / 0.22)
    put(out, thud, 2.0, 2.0)
    put(out, stone(rng, 2.6, 0.9), 2.0, 1.4)
    put(out, grains(rng, 1.0, 50, 500, 3200, 0.007), 2.05, 0.25)
    return open_air(out, rng, 0.41, 0.3)


def glass_breaks(rng):
    out = np.zeros(int(2.6 * RATE))
    put(out, knock(rng, 0.9, 1.8, 0.3), 0.01, 0.8)
    put(out, glass(rng, 1.9), 0.014, 1.0)
    for at in np.sort(rng.uniform(0.3, 1.9, 14)):
        put(out, iron(rng, rng.uniform(0.12, 0.3), 0.25, 0.04), at, rng.uniform(0.05, 0.3) * (2.2 - at) / 2)
    return hall(band(out, 200, 4200), rng, 0.25, 1.5, 2600)


def leaves_move(rng):
    """Up, and wait. Up, and wait."""
    out = np.zeros(int(3.4 * RATE))
    for i, at in enumerate((0.02, 1.0, 1.95)):
        long = 0.7
        x = band(noise(long, rng), 1300 - 250 * i, 6800) * (0.3 + np.abs(smooth_random(long, 26, rng))) * np.hanning(int(long * RATE)) ** 0.7
        put(out, x, at, 0.4 + 0.3 * i)
        put(out, creak(rng, 0.35, (50, 90), 0.8), at + 0.2, 0.25 + 0.15 * i)
    return open_air(out, rng, 0.18, 0.06)


def pipe_falls(rng):
    """Five irons, one after the other, and all that grew on them."""
    length = 5.2
    out = np.zeros(int(length * RATE))
    for i in range(5):
        at = 0.1 + 0.33 * i - 0.02 * i * i
        put(out, squeal(rng, 0.34, 1150 - 120 * i, 0.25), at, 0.3)
        put(out, iron(rng, 1.4 + 0.3 * i, 0.7, 0.13), at + 0.27, 0.9)
        put(out, stone(rng, 0.9, 0.3), at + 0.27, 0.5)
    tear = band(noise(2.1, rng), 800, 6000) * (0.3 + np.abs(band(noise(2.1, rng), 12, 70)) * 3) * np.sin(np.linspace(0, np.pi, int(2.1 * RATE)))
    put(out, tear, 0.3, 0.5)
    for at, g in ((2.5, 1.6), (2.72, 1.0), (3.05, 0.6)):
        put(out, iron(rng, 3.6, 1.2, 0.3), at, g)
        put(out, knock(rng, 3.4, 0.7, 0.7), at, 0.8 * g)
    put(out, band(noise(1.2, rng), 300, 3800) * np.exp(-seconds(1.2) / 0.3), 2.5, 0.5)
    return open_air(out, rng, 0.38, 0.25)


def own_voice(rng):
    """Three words and a name, and only the tune of them. An old man, out of breath, a good way down."""
    out = np.zeros(int(2.9 * RATE))
    tune = ((0.05, 0.3, 118, 128, (560, 1180, 2450)), (0.42, 0.24, 130, 122, (420, 1750, 2500)), (0.74, 0.5, 148, 112, (640, 1080, 2400)), (1.55, 0.26, 134, 138, (380, 2000, 2700)), (1.84, 0.62, 142, 96, (500, 1500, 2500)))
    for at, long, a, b, mouth in tune:
        put(out, voice(rng, long, (a, b), mouth, 0.5), at, 1.0)
        put(out, band(noise(0.05, rng), 1500, 5000) * np.hanning(int(0.05 * RATE)), at - 0.03, 0.25)
    return open_air(band(out, 170, 2300), rng, 0.3, 0.2)


def two_heels(rng):
    """She brings it down twice, like a full stop."""
    out = np.zeros(int(1.6 * RATE))
    for at in (0.02, 0.56):
        put(out, knock(rng, 1.2, 1.4), at, 1.0)
        put(out, stone(rng, 0.8, 0.4), at + 0.002, 0.6)
    return hall(out, rng, 0.25, 1.6, 2200)


def one_bolt_more(rng):
    """Through a floor and a door. One, and then another, and one does not count them gladly."""
    out = np.zeros(int(3.2 * RATE))
    bolt(rng, out, 0.05, 0.8)
    bolt(rng, out, 1.35, 1.0)
    return behind(out, rng, 600, 0.45)


# The fifth chapter: water, a hill that says everything a dozen times, and one dog


def stretch(x, length):
    """Silence after a sound, so that what follows has room."""
    n = int(length * RATE)
    return np.concatenate([x, np.zeros(max(n - len(x), 0))])[:n]


def dozen(rng, x, length, first, others=12, start=0.34, apart=0.13, spread=0.5, dark=1900, near=1.0):
    """One sound, and the hill after it. `first` is where the real one is heard: -1 left, 1 right."""
    left, right = np.zeros(int(length * RATE)), np.zeros(int(length * RATE))
    put(left, x, 0.02, near * (1 - max(first, 0) * 0.92))
    put(right, x, 0.02, near * (1 + min(first, 0) * 0.92))
    at = start
    for i in range(others):
        dull = band(x, 110, max(dark * 0.9**i, 420))
        pan = np.clip(rng.uniform(-1, 1) * (0.5 + spread), -1, 1)
        gain = 0.6 * 0.88**i
        put(left, dull, at, gain * (1 - pan) / 2)
        put(right, dull, at + 0.007, gain * (1 + pan) / 2)
        at += apart * rng.uniform(0.7, 1.5)
    return hall(left, rng, 0.2, 3.2, 1300)[0], hall(right, rng, 0.2, 3.2, 1300)[1]


def bark(rng, old=1.0, long=0.2):
    """He is an old dog, and he has a good deal of chest."""
    t = seconds(long)
    f = (370 - 190 * t / long) / old * (1 + 0.05 * smooth_random(long, 60, rng))
    phase = 2 * np.pi * np.cumsum(f) / RATE
    throat = sum(np.sin(k * phase + rng.uniform(0, 6)) / k**0.8 for k in range(1, 14))
    throat = throat * (1 + 0.7 * smooth_random(long, 90, rng)) + 1.6 * noise(long, rng)
    x = sum(band(throat, c * 0.8, c * 1.2, 1.5) * g for c, g in ((470 / old, 1.0), (980 / old, 0.9), (2200, 0.4)))
    return x * np.minimum(t / 0.008, 1) * np.clip((long - t) / (long * 0.5), 0, 1) ** 1.3 / 3


def whine(rng, long, low=820, high=1180):
    """Through the nose."""
    t = seconds(long)
    f = low + (high - low) * np.sin(np.pi * np.clip(t / long, 0, 1)) ** 1.4 + 14 * smooth_random(long, 9, rng)
    phase = 2 * np.pi * np.cumsum(f) / RATE
    return (np.sin(phase) + 0.25 * np.sin(2 * phase) + 0.06 * noise(long, rng)) * np.sin(np.pi * t / long) ** 0.8


def splash(rng, size=1.0, long=0.7):
    """Something goes into water, or comes out of it."""
    t = seconds(long)
    out = band(noise(long, rng), 260 / size, 3800) * np.exp(-t / (0.11 * size)) * np.minimum(t / 0.012, 1) * 0.6
    for at in np.sort(rng.uniform(0.02, long * 0.75, int(26 * size))):
        q = seconds(0.06)
        f = rng.uniform(320, 1500) / size
        put(out, np.sin(2 * np.pi * (f * q + f * 2.5 * q * q)) * np.exp(-q / 0.014) * np.minimum(q / 0.002, 1), at, rng.uniform(0.05, 0.25))
    return out


def rush(rng, length, low=110, high=1900, wild=0.5):
    """Much water, in a hurry. It is never quite even."""
    out = band(noise(length, rng), 40, low) * 1.1 + band(noise(length, rng), low, high) * 0.55 * (1 + wild * smooth_random(length, 5, rng))
    return out + band(noise(length, rng), 500, 1100, 2) * 0.35 * np.clip(smooth_random(length, 2.3, rng), 0, 1)


def scratch_match(rng):
    out = np.zeros(int(1.0 * RATE))
    put(out, band(noise(0.16, rng), 2200, 9000) * (0.5 + np.abs(band(noise(0.16, rng), 60, 300)) * 4) * np.hanning(int(0.16 * RATE)) ** 0.5, 0.01, 0.35)
    t = seconds(0.8)
    put(out, band(noise(0.8, rng), 300, 4200) * np.minimum(t / 0.04, 1) * np.exp(-t / 0.2), 0.13, 0.5)
    return out


def dog_pulls(rng):
    out = np.zeros(int(2.4 * RATE))
    put(out, band(noise(0.4, rng), 250, 2600) * np.abs(band(noise(0.4, rng), 15, 90)) * 5 * np.hanning(int(0.4 * RATE)), 0.02, 0.5)
    put(out, creak(rng, 0.5, (40, 70), 0.6), 0.2, 0.12)
    put(out, whine(rng, 0.55), 0.55, 0.13)
    put(out, whine(rng, 0.85, 760, 1040), 1.3, 0.15)
    return open_air(out, rng, 0.3, 0.05)


def rope_tied(rng):
    out = np.zeros(int(2.0 * RATE))
    for i, at in enumerate((0.02, 0.5)):
        long = 0.42
        put(out, band(noise(long, rng), 500, 3600) * (0.4 + np.abs(band(noise(long, rng), 40, 160)) * 3) * np.hanning(int(long * RATE)) ** 0.6, at, 0.4 + 0.1 * i)
    put(out, creak(rng, 0.6, (26, 60), 1.0), 1.05, 0.9)
    put(out, knock(rng, 1.4, 0.6, 0.3), 1.6, 0.3)
    return open_air(out, rng, 0.3, 0.06)


def climb(rng):
    """Twenty feet of wet rock, and a rope that knows how heavy one is."""
    out = np.zeros(int(3.0 * RATE))
    for at in (0.05, 0.62, 1.05, 1.62, 2.1):
        put(out, scrape(rng, 0.28, 350, 2800, 90), at, 0.5)
        put(out, stone(rng, 0.7, 0.3), at + 0.2, 0.35)
        put(out, creak(rng, 0.25, (24, 40), 1.1), at + 0.1, 0.3)
    for at in (0.9, 1.9, 2.35):
        put(out, splash(rng, 0.4, 0.4), at, 0.5)
    return open_air(out, rng, 0.2, 0.3)


def one_breath(rng, long, inward):
    t = seconds(long)
    low, high = (620, 1900) if inward else (230, 950)
    x = band(noise(long, rng), low, high, 1.5) * np.sin(np.pi * t / long) ** (1.4 if inward else 2)
    return x + (0 if inward else 0.5) * band(noise(long, rng), 45, 110) * np.sin(np.pi * t / long) ** 2


def hill_breathes(rng):
    """Each one a little further in, and a little later, and a little larger."""
    left, right = np.zeros(int(6.4 * RATE)), np.zeros(int(6.4 * RATE))
    for i in range(7):
        pan = (0.5, 0.32, 0.7, 0.4, 0.62, 0.3, 0.55)[i]
        gain = 0.95 * 0.82**i
        slow = 1 + 0.07 * i
        for start, long, inward in ((0.05, 1.3 * slow, True), (1.75, 1.9 * slow, False)):
            x = band(one_breath(rng, long, inward), 40, 2300 * 0.8**i)
            put(left, x, start + 0.27 * i, gain * (1 - pan))
            put(right, x, start + 0.27 * i + 0.01, gain * pan)
    return 0.5 * (hall(left, rng, 0.3, 3.0, 900) + hall(right, rng, 0.3, 3.0, 900)[::-1])


def match(rng):
    return hall(scratch_match(rng), rng, 0.12, 2.2, 2200)


def pebble(rng):
    """Chink, and chink, and chink, and each of them has further to come back."""
    out = np.zeros(int(4.2 * RATE))
    at, gain = 0.02, 1.0
    for i in range(20):
        x = iron(rng, rng.uniform(0.3, 0.42), 0.25, 0.02) * 0.5 + stone(rng, 0.45, 0.25)
        put(out, band(x, 200, 6500 * 0.87**i), at, gain)
        at += 0.1 + 0.011 * i
        gain *= 0.86
    return hall(out, rng, 0.4, 3.4, 1900)


def feet_behind(rng):
    """Four of them, and in the hill they are forty."""
    length = 3.0
    left, right = np.zeros(int(length * RATE)), np.zeros(int(length * RATE))
    at = 0.05
    while at < length - 0.3:
        near = at / length
        paw = band(knock(rng, 1.2, 0.5, 0.2), 50, 500 + 1500 * near) * (0.15 + 0.9 * near**1.6)
        put(paw, grains(rng, 0.04, 5, 1500, 5200, 0.002), 0.004, 0.25 * near)
        for lag in (0, 0.075):
            pan = 0.5 + 0.25 * np.sin(at * 9 + lag * 20)
            put(left, paw, at + lag, 1 - pan)
            put(right, paw, at + lag, pan)
        at += 0.3 - 0.11 * near
    return 0.5 * (hall(left, rng, 0.45, 2.4, 1300) + hall(right, rng, 0.45, 2.4, 1300)[::-1])


def dog_barks(rng):
    out = np.zeros(int(1.2 * RATE))
    put(out, bark(rng, 1.0, 0.2), 0.0, 1.0)
    put(out, bark(rng, 0.95, 0.17), 0.34, 0.9)
    put(out, splash(rng, 0.8, 0.5), 0.5, 0.15)
    return np.stack(dozen(rng, out, 3.6, 0.0, 12, 0.5, 0.17))


def throw_stone(rng):
    out = np.zeros(int(1.4 * RATE))
    put(out, step(rng, 1.1), 0.02, 0.5)
    put(out, step(rng, 1.2), 0.36, 0.6)
    t = seconds(0.4)
    put(out, band(noise(0.4, rng), 200, 1500) * np.sin(np.pi * t / 0.4) ** 2, 0.52, 0.5)
    put(out, voice(rng, 0.22, (128, 104), (520, 1150, 2400), 1.2), 0.62, 0.4)
    return hall(out, rng, 0.25, 2.6, 1500)


def candle_set(rng):
    out = np.zeros(int(1.9 * RATE))
    put(out, scratch_match(rng), 0.0, 0.8)
    put(out, stone(rng, 0.4, 0.2), 1.02, 0.35)
    put(out, band(noise(0.25, rng), 300, 1700) * np.hanning(int(0.25 * RATE)), 1.05, 0.3)
    return hall(out, rng, 0.16, 2.6, 1800)


def trickles(rng, length, count, low, high):
    """Water as thin as a thread: a great many small round notes."""
    out = band(noise(length, rng), 2200, 7000) * 0.006
    for at in np.sort(rng.uniform(0, length - 0.1, count)):
        q = seconds(0.07)
        f = rng.uniform(low, high)
        put(out, np.sin(2 * np.pi * (f * q + f * 1.8 * q * q)) * np.exp(-q / rng.uniform(0.006, 0.016)) * np.minimum(q / 0.0015, 1), at, rng.uniform(0.04, 0.3))
    return out


def thread(rng):
    length = 3.0
    t = seconds(length)
    return hall(trickles(rng, length, 190, 700, 2600) * np.clip(t / 0.5, 0, 1) * np.clip((length - t) / 1.0, 0, 1), rng, 0.3, 2.8, 2400)


def wax(rng):
    out = np.zeros(int(1.0 * RATE))
    put(out, band(noise(0.3, rng), 250, 1900) * np.hanning(int(0.3 * RATE)), 0.02, 0.5)
    put(out, stone(rng, 0.35, 0.2), 0.3, 0.6)
    return hall(out, rng, 0.2, 2.6, 1600)


def key_falls(rng):
    """A seam, and then one small clear note, and then nothing."""
    out = np.zeros(int(2.4 * RATE))
    tear = band(noise(0.3, rng), 900, 6000) * np.abs(band(noise(0.3, rng), 20, 130)) * 4
    put(out, fade(tear, 0.01, 0.1), 0.02, 0.3)
    put(out, iron(rng, 0.24, 0.9, 0.16), 1.0, 1.0)
    put(out, iron(rng, 0.23, 0.5, 0.08), 1.13, 0.25)
    return hall(out, rng, 0.5, 4.2, 4200)


def round_the_pit(rng):
    """He goes sideways, and lights one after another. On the far side it strikes four, over his head."""
    length = 8.4
    out = np.zeros(int(length * RATE))
    for i in range(6):
        at = 0.2 + 1.3 * i
        put(out, scrape(rng, 0.3, 300, 2000, 70), at, 0.3)
        put(out, scrape(rng, 0.26, 300, 2000, 70), at + 0.5, 0.24)
        if i % 2 == 0:
            put(out, scratch_match(rng), at + 0.75, 0.5)
    clock = np.zeros(int(length * RATE))
    for i in range(4):
        t = seconds(2.4)
        note = sum(np.sin(2 * np.pi * 196 * k * t) * np.exp(-t / (0.9 / k)) * g for k, g in ((1, 1.0), (2.01, 0.6), (2.98, 0.35), (4.2, 0.2)))
        put(clock, note * np.minimum(t / 0.006, 1), 3.9 + 1.05 * i, 0.28)
    return hall(out, rng, 0.35, 3.2, 1500) + hall(band(clock, 60, 420), rng, 0.6, 3.2, 500)


def goes_round(rng):
    """No feet, and no voice. It is only that there is less room for a moment, first here, and then there."""
    length = 9.0
    t = seconds(length)
    body = band(noise(length, rng), 38, 130) * 1.6 + band(noise(length, rng), 180, 520, 1.5) * 0.3 * (1 + 0.5 * smooth_random(length, 6, rng))
    hum = np.sin(2 * np.pi * np.cumsum(57 + 4 * np.sin(2 * np.pi * t / length)) / RATE)
    x = (body + 0.5 * hum) * np.clip(t / 1.2, 0, 1) * np.clip((length - t) / 1.6, 0, 1)
    way = 2 * np.pi * t / (length * 0.72)
    near = 0.62 + 0.38 * np.cos(way)
    pan = 0.5 - 0.46 * np.sin(way)
    return 0.5 * (hall(x * near * (1 - pan), rng, 0.3, 3.0, 600) * np.array([[1.0], [0.25]]) + hall(x * near * pan, rng, 0.3, 3.0, 600) * np.array([[0.25], [1.0]]))


def a_howl(rng, long, pitch, laugh=0.0):
    t = seconds(long)
    part = t / long
    f = pitch * (0.72 + 0.42 * np.clip(part / 0.22, 0, 1) - 0.3 * np.clip((part - 0.55) / 0.45, 0, 1) ** 1.5) * (1 + 0.012 * np.sin(2 * np.pi * 5.2 * t))
    phase = 2 * np.pi * np.cumsum(f) / RATE
    throat = sum(np.sin(k * phase) / k**1.3 for k in range(1, 12)) + 0.25 * noise(long, rng)
    x = sum(band(throat, c * 0.8, c * 1.2, 1.5) * g for c, g in ((pitch * 1.1, 1.0), (880, 0.5), (1900, 0.15)))
    shake = 1 - laugh * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(5.6 - 2.2 * part) / RATE))
    return x * shake * np.sin(np.pi * np.clip(part, 0, 1)) ** 0.5


def howl(rng):
    """First he. Then, a good deal lower down, something that has listened well."""
    left = np.zeros(int(7.4 * RATE))
    put(left, a_howl(rng, 2.5, 430), 0.02, 1.0)
    below = np.zeros(int(7.4 * RATE))
    put(below, a_howl(rng, 3.6, 216, 0.85), 2.9, 1.5)
    return hall(left, rng, 0.35, 3.4, 1500) + hall(band(below, 50, 760), rng, 0.8, 4.2, 600)[:, : int(7.4 * RATE) + int(3.4 * 1.1 * RATE)][..., :]


def grows(rng, length, power, low, high):
    t = seconds(length)
    return rush(rng, length, low, high, 0.3) * (0.06 + 0.94 * (t / length) ** power)


def roar_far(rng):
    length = 3.6
    t = seconds(length)
    x = band(rush(rng, length, 90, 500, 0.2), 35, 260) * np.clip(t / 2.2, 0, 1) ** 2 * np.clip((length - t) / 0.9, 0, 1)
    return hall(x, rng, 0.3, 2.6, 400)


def roar(rng):
    length = 3.4
    t = seconds(length)
    return hall(grows(rng, length, 2.6, 100, 1300) * np.clip((length - t) / 0.35, 0, 1), rng, 0.25, 2.4, 1100)


def lake_comes(rng):
    """It comes out of the passage all at once, and goes over the edge, and what ought to come after that does not come."""
    length = 4.6
    t = seconds(length)
    out = rush(rng, length, 120, 2800, 0.5) * (np.minimum(t / 0.05, 1) * (0.55 + 0.45 * np.exp(-t / 0.7))) * np.clip((length - t) / 2.2, 0, 1)
    thud = np.sin(2 * np.pi * np.cumsum(52 - 14 * np.clip(t, 0, 1)) / RATE) * np.exp(-t / 0.4)
    put(out, thud, 0.03, 1.6)
    for at in (0.1, 0.24, 0.5, 0.9):
        put(out, splash(rng, 1.8, 0.9), at, 1.0)
        put(out, stone(rng, 1.8, 0.6), at + 0.05, 0.5)
    return hall(out, rng, 0.22, 2.8, 1400)


def wading(rng, length, count, hurry=0.6, loud=0.5):
    out = np.zeros(int(length * RATE))
    for i in range(count):
        put(out, splash(rng, 1.3, 0.8), 0.05 + hurry * i + rng.uniform(-0.04, 0.04), 1.0)
    t = seconds(length)
    return out + rush(rng, length, 110, 1500) * loud * np.clip(t / 0.3, 0, 1) * np.clip((length - t) / 0.6, 0, 1)


def into_water(rng):
    return hall(wading(rng, 3.2, 4, 0.66, 0.35), rng, 0.25, 2.2, 1200)


def wades(rng):
    return hall(wading(rng, 2.8, 4, 0.55, 0.5), rng, 0.25, 2.2, 1200)


def barks_right(rng):
    """One on the right. Then one on the left, off a wall. Then the hill."""
    x = bark(rng, 1.0, 0.21)
    left, right = np.zeros(int(4.6 * RATE)), np.zeros(int(4.6 * RATE))
    put(right, x, 0.05, 1.0)
    put(left, x, 0.05, 0.07)
    put(left, band(x, 150, 1500), 1.0, 0.6)
    put(right, band(x, 150, 1500), 1.0, 0.05)
    at = 1.75
    for i in range(12):
        dull = band(x, 110, max(1100 * 0.93**i, 420))
        pan = rng.uniform(0.2, 0.8)
        put(left, dull, at, 0.46 * 0.9**i * (1 - pan))
        put(right, dull, at + 0.008, 0.46 * 0.9**i * pan)
        at += rng.uniform(0.09, 0.2)
    a, b = hall(left, rng, 0.14, 3.0, 1200), hall(right, rng, 0.14, 3.0, 1200)
    return np.stack([a[0], b[1]])


def barks_far(rng):
    """The first of them is the smallest."""
    x = bark(rng, 1.0, 0.21)
    left, right = np.zeros(int(4.4 * RATE)), np.zeros(int(4.4 * RATE))
    first = band(x, 220, 1000)
    put(left, first, 0.05, 0.4)
    put(right, first, 0.05, 0.4)
    at = 1.05
    for i in range(12):
        pan = (0.05, 0.95, 0.3, 0.8, 0.15, 0.6, 0.9, 0.4, 0.1, 0.7, 0.5, 0.2)[i]
        dull = band(x, 130, 2100 * 0.92**i)
        put(left, dull, at, 0.95 * 0.9**i * (1 - pan))
        put(right, dull, at + 0.006, 0.95 * 0.9**i * pan)
        at += rng.uniform(0.09, 0.19)
    a, b = hall(left, rng, 0.2, 3.0, 1100), hall(right, rng, 0.2, 3.0, 1100)
    return np.stack([a[0], b[1]])


def hester_calls(rng):
    """A word, and then five, and only the tune of them. She is close, and nothing comes back from any wall."""
    out = np.zeros(int(2.4 * RATE))
    tune = ((0.04, 0.32, 236, 204, (420, 2050, 2800)), (0.72, 0.16, 214, 222, (400, 1950, 2700)), (0.9, 0.13, 220, 214, (360, 2200, 2900)), (1.06, 0.18, 218, 206, (560, 1100, 2600)), (1.28, 0.52, 232, 176, (760, 1500, 2700)))
    for at, long, a, b, mouth in tune:
        put(out, voice(rng, long, (a, b), mouth, 0.35), at, 1.0)
    dry = band(out, 180, 3600)
    return wide(dry, dry * 0.9)


def sleeve_pulls(rng):
    out = np.zeros(int(1.6 * RATE))
    for at in (0.02, 0.62):
        put(out, band(noise(0.45, rng), 220, 2200) * np.abs(band(noise(0.45, rng), 15, 90)) * 5 * np.hanning(int(0.45 * RATE)), at, 0.6)
        put(out, creak(rng, 0.35, (34, 64), 0.6), at + 0.1, 0.12)
    put(out, band(noise(0.5, rng), 500, 1900) * np.hanning(int(0.5 * RATE)) ** 2, 1.05, 0.14)
    return hall(out, rng, 0.08, 1.6, 1200)


def under_water(x, t, deep):
    """What is left of a sound when one's ears are full."""
    dull = band(x, 30, 330)
    k = np.clip((t - deep) / 0.12, 0, 1)
    return x * (1 - k) + dull * 2.4 * k


def falls_in(rng):
    length = 5.2
    t = seconds(length)
    out = rush(rng, length, 110, 1700) * 0.5
    put(out, scrape(rng, 0.3, 300, 2200, 80), 0.02, 0.6)
    put(out, splash(rng, 2.2, 1.0), 0.26, 2.4)
    out = under_water(out, t, 0.42)
    for at in np.sort(rng.uniform(0.6, 4.2, 42)):
        q = seconds(0.2)
        f = rng.uniform(90, 330)
        put(out, np.sin(2 * np.pi * (f * q + f * 2.6 * q * q)) * np.hanning(len(q)), at, rng.uniform(0.1, 0.5))
    beat = np.zeros(int(length * RATE))
    for i in range(4):
        q = seconds(0.3)
        put(beat, np.sin(2 * np.pi * 46 * q) * np.exp(-q / 0.07), 1.0 + 0.9 * i, 0.9)
        put(beat, np.sin(2 * np.pi * 52 * q) * np.exp(-q / 0.05), 1.24 + 0.9 * i, 0.6)
    out = (out + beat) * np.clip((length - t) / 0.8, 0, 1)
    return hall(out, rng, 0.12, 2.0, 700)


def washed_back(rng):
    length = 2.6
    t = seconds(length)
    swell = np.sin(np.pi * np.clip(t / length, 0, 1)) ** 1.3
    out = rush(rng, length, 110, 2200, 0.7) * swell
    put(out, splash(rng, 1.7, 0.9), 0.5, 1.2)
    put(out, splash(rng, 1.2, 0.8), 1.3, 0.8)
    return hall(out, rng, 0.2, 2.2, 1300)


def wrong_hand(rng):
    """It is wet, and it closes. Then there is somebody who has an opinion about that."""
    out = np.zeros(int(3.4 * RATE))
    for at, size in ((0.05, 1.0), (0.22, 0.7)):
        q = seconds(0.3)
        put(out, band(noise(0.3, rng), 140, 900) * np.abs(smooth_random(0.3, 40, rng)) * np.hanning(len(q)) * 2.2, at, size)
    put(out, rush(rng, 0.9, 100, 1500) * np.hanning(int(0.9 * RATE)), 0.3, 0.8)
    t = seconds(1.2)
    phase = 2 * np.pi * np.cumsum(74 + 8 * smooth_random(1.2, 5, rng)) / RATE
    throat = sum(np.sin(k * phase + k) / k for k in range(1, 16)) * (1 + 0.6 * smooth_random(1.2, 38, rng))
    put(out, band(throat, 80, 1100) * np.sin(np.pi * t / 1.2) ** 0.6, 1.0, 0.9)
    put(out, bark(rng, 1.0, 0.2), 1.9, 1.5)
    put(out, splash(rng, 1.3, 0.8), 2.05, 0.9)
    return hall(out, rng, 0.2, 2.2, 1400)


def haul(rng):
    out = np.zeros(int(2.4 * RATE))
    put(out, creak(rng, 1.1, (14, 34), 1.7), 0.02, 1.0)
    put(out, creak(rng, 0.5, (20, 40), 1.3), 1.15, 0.5)
    for at in (0.5, 0.72, 1.3, 1.46, 1.8):
        put(out, scrape(rng, 0.14, 1200, 5200, 160), at, 0.2)
    return open_air(out, rng, 0.3, 0.08)


def haul_slips(rng):
    out = np.zeros(int(2.0 * RATE))
    put(out, creak(rng, 0.6, (14, 30), 1.6), 0.02, 0.8)
    long = 0.45
    put(out, band(noise(long, rng), 700, 4200) * np.linspace(0.3, 1, int(long * RATE)), 0.66, 0.7)
    put(out, creak(rng, 0.25, (50, 90), 1.5), 1.1, 1.1)
    put(out, knock(rng, 2.2, 0.6, 0.4), 1.1, 0.8)
    put(out, splash(rng, 0.9, 0.5), 1.22, 0.35)
    return open_air(out, rng, 0.3, 0.08)


def nose(rng):
    """He breathes in one's ear, and then he shakes himself, and that takes a while."""
    out = np.zeros(int(2.9 * RATE))
    for i, at in enumerate((0.02, 0.2, 0.36, 0.5)):
        put(out, band(noise(0.13, rng), 600, 3600) * np.hanning(int(0.13 * RATE)), at, 0.5 - 0.05 * i)
    long = 1.3
    t = seconds(long)
    flaps = np.clip(np.sin(2 * np.pi * np.cumsum(13 - 3 * t / long) / RATE), 0, 1) ** 2
    put(out, band(noise(long, rng), 180, 4200) * (0.12 + flaps) * np.sin(np.pi * t / long) ** 0.6, 0.95, 1.0)
    put(out, grains(rng, 1.2, 80, 1500, 7000, 0.003), 1.05, 0.35)
    return open_air(out, rng, 0.3, 0.05)


def water_far(rng):
    """The lake below, and four springs that were not there last month."""
    length = 22
    sides = []
    for _ in range(2):
        x = band(noise(length, rng), 200, 1300) * (0.3 + 0.06 * smooth_random(length, 2, rng))
        sides.append(x + trickles(rng, length, 900, 420, 1500) * 0.5 + band(noise(length, rng), 50, 180) * 0.3)
    return loop(wide(*sides), 2)


def rain(rng):
    length = 20
    sides = []
    for _ in range(2):
        x = band(noise(length, rng), 900, 7500) * (0.34 + 0.07 * smooth_random(length, 0.7, rng)) + band(noise(length, rng), 120, 600) * 0.2
        for at in rng.uniform(0, length - 0.1, 1700):
            drop = band(noise(0.02, rng), rng.uniform(600, 1800), 6000) * np.exp(-seconds(0.02) / 0.002)
            put(x, drop, at, rng.uniform(0.1, 0.8))
        sides.append(x)
    return loop(wide(*sides), 2)


def hill(rng):
    """Nothing. But it is a large nothing, and it has a note."""
    length = 24
    t = seconds(length)
    sides = []
    for shift in (0, 0.07):
        air = band(noise(length, rng), 30, 140) * (0.5 + 0.2 * smooth_random(length, 0.3, rng))
        note = np.sin(2 * np.pi * (48.5 + shift) * t) * 0.3 + np.sin(2 * np.pi * (72.9 - shift) * t) * 0.12
        sides.append(air + note * (0.7 + 0.3 * smooth_random(length, 0.25, rng)) + band(noise(length, rng), 300, 700, 2) * 0.05)
    return loop(wide(*sides), 2)


def river_in(rng):
    """Inside a hill, with a whole lake behind it."""
    length = 20
    sides = []
    for _ in range(2):
        sides.append(rush(rng, length, 120, 1500, 0.5) + band(noise(length, rng), 28, 75) * 0.9)
    return loop(wide(*sides), 2)


# The sixth chapter: a bedroom at night, and what is heard from below


def knocks_below(rng):
    """A door that nobody holds, two floors down."""
    out = np.zeros(int(2.6 * RATE))
    for at, gain in ((0.05, 0.8), (0.92, 1.0), (1.14, 0.45)):
        put(out, knock(rng, 2.4, 0.5), at, gain)
    put(out, creak(rng, 0.5, (16, 34), 1.5), 0.4, 0.14)
    return behind(out, rng, 480, 0.5)


def bed_creaks(rng):
    out = np.zeros(int(2.2 * RATE))
    put(out, creak(rng, 0.7, (30, 64), 0.9), 0.02, 0.6)
    put(out, band(noise(0.6, rng), 200, 2400) * np.hanning(int(0.6 * RATE)), 0.15, 0.25)
    put(out, step(rng, 1.3, True), 0.85, 0.6)
    put(out, step(rng, 1.4, True), 1.35, 0.7)
    return room(out, rng, 0.4, 0.14)


def blind_up(rng):
    """A spring that has waited all day."""
    out = np.zeros(int(1.5 * RATE))
    t = seconds(0.55)
    flutter = np.abs(np.sin(2 * np.pi * np.cumsum(9 + 34 * (t / 0.55) ** 1.5) / RATE)) ** 6
    put(out, band(noise(0.55, rng), 260, 3400) * flutter, 0.02, 0.9)
    put(out, knock(rng, 1.1, 1.0, 0.35), 0.57, 0.9)
    for i, at in enumerate((0.7, 0.86, 1.0, 1.13)):
        put(out, knock(rng, 0.5, 1.2, 0.2), at, 0.22 * 0.7**i)
    return room(out, rng, 0.4, 0.14)


def ewer_lifted(rng):
    out = np.zeros(int(1.5 * RATE))
    put(out, iron(rng, 0.5, 0.5, 0.09), 0.02, 0.4)
    put(out, stone(rng, 0.5, 0.3), 0.02, 0.5)
    put(out, splash(rng, 1.3, 0.8), 0.25, 0.16)
    put(out, trickles(rng, 0.9, 20, 260, 620), 0.3, 0.4)
    return room(out, rng, 0.4, 0.16)


def fire_hisses(rng):
    """Most of a gallon, and it is in no hurry."""
    length = 4.2
    t = seconds(length)
    pour = (trickles(rng, length, 260, 300, 1300) + band(noise(length, rng), 300, 2600) * 0.12) * np.clip(t / 0.2, 0, 1) * np.clip((2.3 - t) / 0.5, 0, 1)
    steam = band(noise(length, rng), 1800, 9000) * np.clip((t - 0.12) / 0.08, 0, 1) * np.exp(-np.clip(t - 1.6, 0, None) / 0.9) * (0.75 + 0.25 * smooth_random(length, 9, rng))
    out = pour * 0.5 + steam * 0.32
    for at in np.sort(rng.uniform(0.15, 2.8, 26)):
        put(out, knock(rng, rng.uniform(0.25, 0.6), 1.5, 0.12), at, rng.uniform(0.1, 0.5))
    return room(out, rng, 0.4, 0.14)


def her_door_locks(rng):
    out = np.zeros(int(4.0 * RATE))
    put(out, knock(rng, 1.7, 0.9), 0.02, 0.7)
    put(out, iron(rng, 0.6, 0.4, 0.05), 0.42, 0.35)
    put(out, knock(rng, 0.8, 1.2), 0.5, 0.6)
    at = 0.95
    for i in range(9):
        put(out, band(step(rng, 0.9), 60, 1500 * 0.84**i), at, 0.62 * 0.86**i)
        at += 0.27
    return room(out, rng, 0.7, 0.3, 1600)


def three_bolts_below(rng):
    out = np.zeros(int(3.8 * RATE))
    put(out, knock(rng, 3.0, 0.5), 0.05, 1.3)
    for i, at in enumerate((0.7, 1.35, 2.2)):
        bolt(rng, out, at, 0.8 + 0.1 * i, 0.3 if i < 2 else 0.5)
    return behind(out, rng, 620, 0.45)


def puff(rng):
    """Between two fingers, or with a breath. One does not hear which."""
    out = np.zeros(int(0.9 * RATE))
    t = seconds(0.22)
    put(out, band(noise(0.22, rng), 200, 1600) * np.sin(np.pi * t / 0.22) ** 2, 0.01, 0.8)
    t = seconds(0.45)
    put(out, band(noise(0.45, rng), 3500, 10000) * np.exp(-t / 0.1), 0.17, 0.07)
    return room(out, rng, 0.35, 0.1)


def argus_hoarse(rng):
    """He has barked for nine nights. This is what there is left of it."""
    out = np.zeros(int(2.8 * RATE))
    for at in (0.05, 0.42, 1.35, 1.7, 2.1):
        long = rng.uniform(0.15, 0.2)
        t = seconds(long)
        rasp = band(noise(long, rng), 320, 2300) * (0.5 + np.abs(band(noise(long, rng), 20, 120)) * 3)
        put(out, rasp * np.minimum(t / 0.01, 1) * np.clip((long - t) / (long * 0.6), 0, 1), at, 0.8)
        put(out, bark(rng, 1.2, long), at, 0.18)
    return behind(out, rng, 1000, 0.45)


def door_past_her(rng):
    out = np.zeros(int(3.0 * RATE))
    put(out, knock(rng, 0.7, 0.9, 0.3), 0.02, 0.3)
    put(out, creak(rng, 1.3, (13, 30), 1.3), 0.12, 0.5)
    for start, inward in ((0.3, True), (1.5, False)):
        put(out, one_breath(rng, 1.0, inward), start, 0.35)
    put(out, step(rng, 1.3, True), 1.75, 0.35)
    put(out, step(rng, 1.3, True), 2.3, 0.28)
    return room(out, rng, 0.5, 0.2)


def stands_ajar(rng):
    """Out, and in. There is somebody in no hurry on the other side."""
    length = 3.0
    out = np.zeros(int(length * RATE))
    put(out, creak(rng, 1.0, (12, 26), 1.7), 0.05, 0.8)
    put(out, creak(rng, 0.8, (22, 11), 1.8), 1.3, 0.7)
    put(out, knock(rng, 2.6, 0.35), 2.2, 0.35)
    t = seconds(length)
    draught = band(noise(length, rng), 160, 900) * (0.5 + 0.5 * np.sin(2 * np.pi * t / 2.6 - 1.2)) ** 2
    return room(out + draught * 0.22, rng, 0.7, 0.25)


def door_on_bag(rng):
    out = np.zeros(int(1.2 * RATE))
    put(out, knock(rng, 3.0, 0.4), 0.02, 1.0)
    put(out, band(noise(0.3, rng), 90, 800) * np.exp(-seconds(0.3) / 0.05), 0.02, 0.7)
    put(out, creak(rng, 0.5, (40, 90), 0.6), 0.1, 0.2)
    put(out, iron(rng, 0.5, 0.3, 0.05), 0.07, 0.15)
    return room(out, rng, 0.6, 0.22)


def bag_drags(rng):
    out = np.zeros(int(3.2 * RATE))
    for at in (0.05, 0.75):
        put(out, scrape(rng, 0.55, 160, 1700, 50), at, 0.6)
    put(out, iron(rng, 0.9, 0.4, 0.07), 1.15, 0.3)
    put(out, creak(rng, 0.7, (18, 44), 1.4), 1.25, 0.5)
    put(out, knock(rng, 3.2, 0.7), 1.95, 1.3)
    put(out, stone(rng, 1.5, 0.5), 1.95, 0.6)
    return room(out, rng, 0.8, 0.25)


def leans_on_it(rng):
    """It does not push. It lies down against it."""
    length = 4.6
    t = seconds(length)
    swell = np.sin(np.pi * np.clip(t / length, 0, 1)) ** 1.2
    out = creak(rng, length, (7, 21), 2.6, 0.8) * 1.0 + creak(rng, length, (11, 30), 1.7, 0.7) * 0.5
    out = out * swell + band(noise(length, rng), 28, 90) * swell * 1.4
    for at in (1.5, 2.2, 2.75, 3.3):
        put(out, iron(rng, 1.6, 0.5, 0.06), at, 0.25)
        put(out, knock(rng, 2.0, 0.9, 0.3), at, 0.45)
    return room(out, rng, 0.9, 0.28)


def take_pot(rng):
    out = np.zeros(int(0.9 * RATE))
    put(out, scrape(rng, 0.2, 900, 4200, 120), 0.01, 0.3)
    put(out, iron(rng, 0.75, 0.5, 0.06), 0.18, 0.45)
    put(out, stone(rng, 0.6, 0.3), 0.18, 0.7)
    return room(out, rng, 0.5, 0.18)


def bolt_greased(rng):
    """Fat, and then weight, and then the end of it."""
    out = np.zeros(int(2.2 * RATE))
    t = seconds(0.9)
    put(out, band(noise(0.9, rng), 180, 1100) * np.sin(np.pi * t / 0.9) ** 2, 0.02, 0.22)
    put(out, iron(rng, 1.8, 1.1, 0.2), 0.95, 0.9)
    put(out, knock(rng, 2.7, 1.0), 0.95, 1.5)
    return room(out, rng, 1.0, 0.3)


def her_steps_down(rng):
    out = np.zeros(int(4.0 * RATE))
    put(out, band(knock(rng, 1.9, 1.0), 40, 700), 0.02, 0.9)
    put(out, band(knock(rng, 1.4, 1.0), 40, 700), 0.16, 0.6)
    at = 0.8
    for i in range(9):
        put(out, band(step(rng, 0.9), 60, 420 * 1.3**i), at, 0.3 + 0.07 * i)
        at += 0.29
    put(out, iron(rng, 0.8, 0.7, 0.16), at + 0.05, 0.35)
    return room(out, rng, 0.8, 0.28)


def bare_feet(rng):
    out = np.zeros(int(2.6 * RATE))
    for i, at in enumerate((0.05, 0.6, 1.12, 1.68)):
        slap = band(noise(0.12, rng), 120, 1500) * np.exp(-seconds(0.12) / 0.016)
        put(out, slap, at, 0.9 - 0.12 * i)
        put(out, band(knock(rng, 1.6, 0.4, 0.2), 40, 320), at, 0.5)
    return room(out, rng, 0.8, 0.28)


def feels_bolts(rng):
    out = np.zeros(int(2.4 * RATE))
    for at in (0.05, 0.75, 1.5):
        put(out, band(noise(0.3, rng), 700, 4200) * np.hanning(int(0.3 * RATE)), at, 0.16)
        put(out, iron(rng, 1.3, 0.35, 0.05), at + 0.24, 0.3)
    return room(out, rng, 0.7, 0.2)


def carrier(rng):
    """It goes by at the end of the lane, as it does every Thursday."""
    length = 6.0
    t = seconds(length)
    near = np.exp(-(((t - 2.9) / 1.5) ** 2))
    wheels = band(noise(length, rng), 60, 620) * (0.5 + np.abs(band(noise(length, rng), 4, 22)) * 2.2)
    out = wheels * near * 0.55
    at = 0.25
    while at < length - 0.4:
        for lag in (0, 0.17):
            put(out, band(stone(rng, 0.8, 0.3) + knock(rng, 0.9, 1.0, 0.3), 90, 1500), at + lag, 0.8 * np.exp(-(((at - 2.9) / 1.5) ** 2)))
        at += 0.56
    for at in (1.3, 2.5, 3.6):
        put(out, iron(rng, 0.45, 0.4, 0.08), at, 0.1)
    return open_air(band(out, 50, 1300), rng, 0.3, 0.2)


def cup_turned(rng):
    """Off its saucer, over, and down on it again."""
    out = np.zeros(int(1.6 * RATE))
    for at, size, gain in ((0.03, 0.36, 0.5), (0.1, 0.4, 0.25), (0.86, 0.33, 0.9), (0.9, 0.3, 0.3)):
        put(out, iron(rng, size, 0.5, 0.05), at, gain)
        put(out, stone(rng, 0.35, 0.15), at, 0.25 * gain)
    return room(out, rng, 0.4, 0.14)


def a_wave(rng, length, low=160, high=2600):
    """One wave on fine sand: it comes in, falls, and draws back. One side is a little later than the other."""
    t = seconds(length)
    sides = []
    for lag in (0.0, 0.16):
        u = np.clip((t - lag) / (length - lag), 0, 1)
        come = np.exp(-(((u - 0.36) / 0.15) ** 2))
        back = np.exp(-(((u - 0.68) / 0.17) ** 2))
        low_part = band(noise(length, rng), 45, 210) * come * 1.5
        fall = band(noise(length, rng), low, high) * come ** 1.4 * 0.5
        hiss = band(noise(length, rng), 1500, 6800) * back * 0.22 * (0.75 + 0.25 * smooth_random(length, 18, rng))
        sides.append(low_part + fall + hiss)
    return wide(*sides)


def sea(rng):
    """It is asleep. Four long waves, and no two of them alike."""
    length = 34
    out = np.zeros((2, int(length * RATE)))
    at = -3.0
    while at < length - 1:
        one = a_wave(rng, rng.uniform(8.0, 9.6), 140, rng.uniform(1500, 2400)) * rng.uniform(0.75, 1.0)
        i = max(int(at * RATE), 0)
        one = one[:, max(int(-at * RATE), 0) :][:, : out.shape[1] - i]
        out[:, i : i + one.shape[1]] += one
        at += rng.uniform(6.6, 7.6)
    for side in out:
        side += band(noise(length, rng), 60, 420) * 0.07
    return loop(out, 3)


def sea_turns(rng):
    """Heard through a wall, and then not quite so much of a wall."""
    x = a_wave(rng, 5.2, 130, 1500)
    return np.stack([band(side, 40, 1100) for side in x])


def mist_gives(rng):
    """Nothing breaks. There is a breath, and the room is a little larger than before."""
    length = 3.2
    t = seconds(length)
    shape = np.sin(np.pi * np.clip(t / length, 0, 1)) ** 2
    sides = []
    for k in range(2):
        air = band(noise(length, rng), 260, 1500) * shape * 0.3
        tone = sum(np.sin(2 * np.pi * f * (1 + 0.0006 * k) * t + k) * g for f, g in ((174, 0.5), (261, 0.28), (349, 0.16))) * shape ** 1.5 * 0.09
        sides.append(air + tone)
    return hall(sum(sides) / 2, rng, 0.5, 2.6, 2400)


def says(rng, tune, air=0.55, low=220, high=3800):
    """Only the tune of what somebody says, and the breath round it."""
    out = np.zeros(int((max(at + long for at, long, *_ in tune) + 0.5) * RATE))
    for at, long, a, b, mouth in tune:
        put(out, voice(rng, long, (a, b), mouth, air), at, 1.0)
    return band(out, low, high)


WELL = (560, 1250, 2650)


def well(rng):
    """One word, and it goes up at the end. It is on the other side of oak."""
    x = says(rng, ((0.05, 0.62, 214, 268, WELL),), 0.3)
    return behind(x, rng, 900, 0.35)


def tail(rng):
    """He has not got much of one."""
    out = np.zeros(int(1.5 * RATE))
    for at, gain in ((0.1, 1.0), (0.52, 0.8)):
        put(out, knock(rng, 1.5, 0.35, 0.3), at, gain)
        put(out, band(noise(0.16, rng), 300, 2600) * np.exp(-seconds(0.16) / 0.04), at - 0.02, 0.12 * gain)
    return room(band(out, 60, 2400), rng, 0.5, 0.18)


def door_goes(rng):
    """Three boards, two props, three bolts and a stone, all of them very far off at once. And then the sea is in the room."""
    length = 5.6
    out = np.zeros(int(length * RATE))
    for at, make_one, gain in ((0.05, knock(rng, 1.6, 0.6), 0.9), (0.22, knock(rng, 1.9, 0.6), 0.8), (0.4, knock(rng, 1.4, 0.6), 0.7), (0.62, iron(rng, 1.3, 0.8), 0.35), (0.8, iron(rng, 1.1, 0.8), 0.3), (0.96, iron(rng, 1.5, 0.8), 0.25), (1.25, stone(rng, 1.3), 0.7)):
        put(out, make_one, at, gain)
    far = hall(band(out, 60, 1300), rng, 0.9, 3.0, 1500)
    wave = a_wave(rng, 5.4, 160, 3000) * 1.6
    total = np.zeros((2, max(far.shape[1], int(1.1 * RATE) + wave.shape[1])))
    total[:, : far.shape[1]] += far / (np.max(np.abs(far)) + 1e-9)
    i = int(1.1 * RATE)
    total[:, i : i + wave.shape[1]] += wave / np.max(np.abs(wave)) * 1.1
    return total


def over_water(x, rng):
    """There is no wall out there to give anything back. It is only very far, and quite near."""
    x = band(x, 260, 3400)
    later = np.concatenate([np.zeros(int(0.011 * RATE)), x])[: len(x)]
    left, right = x + later * 0.4, later + x * 0.35
    return wide(left, right) + 0.16 * hall(x, rng, 1.0, 2.4, 2600)[:, : len(x)]


def she_speaks(rng):
    """Her voice, as one remembers a voice: the tune of it, and not the words."""
    tune = (
        (0.05, 0.15, 262, 276, (380, 2250, 2950)),
        (0.24, 0.13, 280, 268, (560, 1750, 2700)),
        (0.4, 0.2, 264, 250, (430, 1900, 2800)),
        (0.68, 0.14, 246, 262, (520, 1150, 2600)),
        (0.86, 0.46, 272, 226, (640, 1350, 2700)),
    )
    return over_water(np.concatenate([says(rng, tune, 0.7), np.zeros(int(0.5 * RATE))]), rng)


def she_laughs(rng):
    """One of them out there, and one of them here, who is out of practice."""
    hers = np.zeros(int(3.2 * RATE))
    at = 0.05
    for i in range(6):
        long = 0.13 + 0.008 * i
        put(hers, voice(rng, long, (352 - 15 * i, 300 - 14 * i), (700, 1500, 2800), 0.75), at, 0.9 - 0.1 * i)
        at += long + 0.055
    his = np.zeros(int(3.2 * RATE))
    at = 0.85
    for i in range(5):
        long = 0.14 + 0.014 * i
        put(his, voice(rng, long, (138 - 4 * i, 112 - 3 * i), (560, 1150, 2400), 0.9), at, 0.7 - 0.06 * i)
        at += long + 0.09
    return over_water(hers, rng) + 0.75 * wide(band(his, 90, 2300), band(his, 90, 2300))


def pin_out(rng):
    """Tortoiseshell leaves paper. It has been there for forty years, and it makes very little of it."""
    out = np.zeros(int(1.1 * RATE))
    put(out, band(noise(0.3, rng), 2300, 7800) * np.hanning(int(0.3 * RATE)) ** 1.5, 0.05, 0.3)
    put(out, knock(rng, 0.22, 1.2, 0.08), 0.36, 0.55)
    return wide(out, out * 0.92)


def touch(rng):
    """Wool, and something that closes on it."""
    out = np.zeros(int(1.5 * RATE))
    put(out, band(noise(0.55, rng), 260, 2100) * np.abs(band(noise(0.55, rng), 12, 70)) * 4 * np.hanning(int(0.55 * RATE)), 0.03, 0.7)
    put(out, band(noise(0.25, rng), 400, 1500) * np.hanning(int(0.25 * RATE)) ** 2, 0.7, 0.14)
    return wide(out, out * 0.8)


def strikes_five(rng):
    """The clock of the study, with nothing round it."""
    out = np.zeros(int(8.4 * RATE))
    put(out, band(noise(0.5, rng), 500, 3800) * np.linspace(0.2, 1, int(0.5 * RATE)) * 0.08, 0.0)
    partials = np.array([1, 1.19, 1.5, 2.0, 2.74, 3.0, 4.1, 5.4])
    for i in range(5):
        hit = np.zeros(int(4.0 * RATE))
        n = int(0.003 * RATE)
        hit[:n] = rng.standard_normal(n) * np.hanning(n)
        put(out, modes(hit, 412 * partials, 1.5 / partials**0.75, [0.8, 0.5, 0.35, 0.8, 0.25, 0.3, 0.16, 0.1]), 0.55 + i * 1.22)
    return hall(out, rng, 0.12, 2.8, 2600)


def years_of_rain(rng):
    """A hundred years of it in four seconds: it does not beat any more, it is one long breath."""
    length = 5.0
    t = seconds(length)
    shape = smooth_up(t / 1.2) * (1 - smooth_up((t - 3.3) / 1.6))
    sides = []
    for _ in range(2):
        x = band(noise(length, rng), 700, 7000) * (0.3 + 0.12 * smooth_random(length, 4, rng))
        x += band(noise(length, rng), 90, 420) * (0.35 + 0.15 * smooth_random(length, 3, rng))
        sides.append(x * shape)
    return wide(*sides)


def smooth_up(u):
    u = np.clip(u, 0, 1)
    return u * u * (3 - 2 * u)


def paper_strip(rng):
    """Dry, and so old that one holds one's breath."""
    out = np.zeros(int(0.8 * RATE))
    put(out, grains(rng, 0.4, 90, 2200, 9000, 0.0016), 0.02, 0.8)
    put(out, band(noise(0.22, rng), 900, 4200) * np.hanning(int(0.22 * RATE)) ** 1.5, 0.32, 0.18)
    return wide(out, out * 0.9)


def leaf_whole(rng):
    out = np.zeros(int(1.9 * RATE))
    for i in range(5):
        put(out, band(noise(0.16, rng), 900, 4600) * np.hanning(int(0.16 * RATE)) ** 1.5, 0.05 + i * 0.2 + rng.uniform(-0.03, 0.03), 0.3)
        put(out, grains(rng, 0.14, 60, 2200, 9000, 0.0016), 0.06 + i * 0.2, 0.5)
    put(out, band(noise(0.3, rng), 160, 1100) * np.exp(-seconds(0.3) / 0.04), 1.2, 0.3)
    return wide(out, out * 0.92)


def pen_down(rng):
    out = np.zeros(int(0.8 * RATE))
    for at, size, gain in ((0.03, 0.34, 1.0), (0.1, 0.3, 0.4), (0.15, 0.3, 0.22)):
        put(out, knock(rng, size, 1.1, 0.12), at, gain)
    return wide(out, out * 0.9)


# The eighth chapter: the years run away, and are held


def world_noise(rng):
    """Every sound that there has been out there, and all of them at once. It has no beginnings in it."""
    length = 20
    sides = []
    for _ in range(2):
        low = band(noise(length, rng), 70, 240) * 1.1
        middle = band(noise(length, rng), 260, 900, 1.5) * (0.5 + 0.2 * smooth_random(length, 9, rng))
        high = band(noise(length, rng), 1400, 3200) * 0.12 * (0.5 + 0.5 * smooth_random(length, 14, rng))
        sides.append((low + middle + high) * (0.85 + 0.15 * smooth_random(length, 0.5, rng)))
    return loop(wide(*sides), 2)


def buzz(rng):
    """A clock that goes so fast that it has a note. A gnat in a bottle."""
    length = 9
    f = 322 * (1 + 0.012 * smooth_random(length, 1.3, rng) + 0.004 * smooth_random(length, 9, rng))
    phase = 2 * np.pi * np.cumsum(f) / RATE
    tone = sum(np.sin(k * phase + k * k) / k**0.9 for k in (1, 2, 3, 4, 5, 7, 9))
    beat = 0.72 + 0.28 * np.sin(phase / 16)
    out = band(tone * beat + 0.5 * noise(length, rng), 280, 3600)
    return loop(wide(out, np.roll(out, 31) * 0.92), 1)


def last_wind(rng):
    """There is hardly enough air left for it."""
    length = 22
    sides = []
    for _ in range(2):
        swell = np.clip(0.5 + 0.5 * smooth_random(length, 0.22, rng), 0, 1) ** 1.5
        sides.append(band(noise(length, rng), 300, 520, 3) * swell + band(noise(length, rng), 40, 90) * 0.5)
    return loop(wide(*sides), 3)


def let_go(rng, length=6.4):
    """The catch of a great clock is lifted, somewhere over the roof. It whirrs, and then it screams, a long way off."""
    t = seconds(length)
    rate = 26 * (1300 / 26) ** np.clip(t / (length * 0.62), 0, 1)
    phase = np.cumsum(rate) / RATE
    ticks = np.zeros(len(t))
    at = np.flatnonzero(np.diff(np.floor(phase)) > 0)
    ticks[at] = rng.uniform(0.6, 1.0, len(at)) / np.sqrt(rate[at] / 26)
    wheel = modes(ticks, np.array([410, 930, 1480, 2350]), [0.02, 0.013, 0.009, 0.006], [1, 0.8, 0.6, 0.35])
    scream = band(np.sin(2 * np.pi * phase) + 0.5 * np.sin(4.02 * np.pi * phase) + 0.5 * noise(length, rng), 500, 2600) * np.clip((t - length * 0.35) / (length * 0.3), 0, 1)
    shape = np.clip(t / 0.5, 0, 1) * np.clip((length - t) / (length * 0.34), 0, 1) ** 1.6
    level = lambda x: x / np.max(np.abs(x))
    out = band(level(wheel) * 0.8 + level(scream) * 0.5, 180, 2100) * shape
    return hall(out, rng, 0.55, 3.2, 1500)


def let_go_again(rng):
    return let_go(rng, 3.4)


def years_go(rng):
    """Days on end, like railings along a road."""
    length = 2.5
    t = seconds(length)
    shape = np.sin(np.pi * np.clip(t / length, 0, 1)) ** 1.4
    sides = []
    for turn in (0, 0.5):
        pulse = 0.35 + 0.65 * np.clip(np.sin(2 * np.pi * (3.1 * t + 0.5 * t**2 / length) + turn), 0, 1) ** 2
        sides.append((band(noise(length, rng), 120, 700) + 0.35 * band(noise(length, rng), 900, 3400)) * pulse * shape)
    return wide(*sides)


def gnat(rng):
    """Somebody speaks to him, urgently, and it takes her a whole day."""
    out = np.zeros(int(0.95 * RATE))
    at = 0.02
    for i in range(13):
        long = rng.uniform(0.028, 0.05)
        high = 1750 + 260 * np.sin(i * 1.7) + rng.uniform(-120, 120)
        put(out, voice(rng, long, (high, high * 0.9), (2500 + 500 * np.sin(i * 2.3), 4100, 5600), 0.3), at, 0.7)
        at += long + (0.012 if i % 5 else 0.05)
    return room(band(out, 1300, 7000), rng, 0.3, 0.12)


def plaster_slides(rng, length=2.4):
    t = seconds(length)
    out = band(noise(length, rng), 120, 1400) * np.sin(np.pi * np.clip(t / length, 0, 1) ** 0.6) ** 1.3 * 0.35
    for at in np.sort(rng.beta(1.5, 2.2, 26) * (length - 0.5)):
        put(out, stone(rng, rng.uniform(0.5, 1.3)), at, rng.uniform(0.15, 0.7))
    put(out, grains(rng, length, 420, 1200, 6500, 0.003), 0, 0.3)
    return out


def chains_break(rng):
    """Two chains of nothing but rust, two weights, and then half a wall."""
    out = np.zeros(int(4.6 * RATE))
    for at, size in ((0.02, 0.8), (0.34, 0.95)):
        put(out, iron(rng, size, 0.5, 0.06), at, 1.1)
        put(out, knock(rng, 1.3, 1.3), at, 0.7)
        for i in range(5):
            put(out, iron(rng, rng.uniform(0.4, 0.7), 0.25, 0.05), at + 0.06 + 0.045 * i, 0.3)
        put(out, knock(rng, 3.4, 0.9, 0.8), at + 0.24, 1.6)
        put(out, iron(rng, 2.6, 0.9, 0.3), at + 0.24, 0.5)
    put(out, plaster_slides(rng), 1.15, 1.5)
    return room(out, rng, 1.1, 0.3, 2000)


def chains_far(rng):
    return hall(band(chains_break(rng)[0], 40, 620), rng, 0.45, 1.6, 600)


def passage_falls(rng):
    """Behind a door of oak. It begins far off, and comes nearer."""
    length = 4.2
    t = seconds(length)
    out = band(noise(length, rng), 30, 160) * np.clip(t / 2.2, 0, 1) ** 1.5 * np.clip((length - t) / 1.4, 0, 1) * 1.2
    for i, at in enumerate(np.sort(rng.beta(2.2, 1.6, 30) * (length - 0.9))):
        put(out, stone(rng, rng.uniform(1.0, 2.2), 0.8), at, 0.25 + 0.03 * i)
    return hall(band(out, 30, 1300), rng, 0.3, 1.4, 900)


def shelf_falls(rng):
    """Rotten wood lets go, and four hundred books come down in one lump."""
    out = np.zeros(int(3.6 * RATE))
    put(out, creak(rng, 0.5, (30, 90), 1.2, 0.9), 0.0, 0.8)
    for at in (0.42, 0.5, 0.63):
        put(out, knock(rng, rng.uniform(0.9, 1.5), 1.6), at, 1.0)
    for at in np.sort(0.55 + rng.beta(1.3, 2.6, 46) * 1.3):
        put(out, knock(rng, rng.uniform(1.6, 3.2), 0.45), at, rng.uniform(0.25, 0.9))
    sift = band(noise(2.6, rng), 300, 2600) * np.exp(-((seconds(2.6) - 0.7) ** 2) / 0.35)
    put(out, sift, 0.7, 0.14)
    return room(out, rng, 0.9, 0.28, 1900)


def dog_falls(rng):
    """Ash, when the door of the stove is opened."""
    length = 1.9
    t = seconds(length)
    out = band(noise(length, rng), 500, 3600) * np.exp(-((t - 0.35) ** 2) / 0.05) * 0.5
    out += band(noise(length, rng), 90, 400) * np.exp(-((t - 0.3) ** 2) / 0.02) * 0.5
    out += grains(rng, length, 150, 1500, 6000, 0.002) * 0.5
    return room(out, rng, 0.35, 0.1)


def room_goes(rng):
    """One thing after another, and each of them falls as softly as snow off a roof."""
    out = np.zeros(int(4.4 * RATE))
    for at, size in ((0.05, 1.0), (0.85, 0.7), (1.45, 1.2), (2.05, 0.6), (2.5, 0.9), (3.1, 0.5)):
        n = 1.1
        t = seconds(n)
        put(out, band(noise(n, rng), 60, 420) * np.exp(-((t - 0.16) ** 2) / 0.008) * 1.5, at, size)
        put(out, band(noise(n, rng), 400, 2400) * np.clip(t / 0.15, 0, 1) * np.exp(-t / 0.22), at, 0.3 * size)
    for i in range(4):
        put(out, band(iron(rng, 0.22 + 0.04 * i, 0.3, 0.05), 1500, 8000), 3.15 + 0.11 * i, 0.16)
    return room(out, rng, 1.2, 0.3, 1500)


def mortar_runs(rng):
    length = 3.4
    t = seconds(length)
    out = grains(rng, length, 620, 1800, 7000, 0.0016) + band(noise(length, rng), 1500, 5200) * 0.05 * np.sin(np.pi * t / length)
    put(out, stone(rng, 0.8), 2.2, 0.5)
    return room(out, rng, 1.2, 0.3)


def dead_bell(rng):
    """A bell under a house that has fallen in. It has hung there for so long that it has forgotten its note."""
    out = np.zeros(int(5.2 * RATE))
    put(out, band(noise(0.5, rng), 700, 3400) * np.hanning(int(0.5 * RATE)), 0.0, 0.06)
    jangle(rng, out, 0.5, 0.9, 1690.0, 4)
    jangle(rng, out, 1.75, 0.45, 1690.0, 2)
    return hall(band(out, 240, 1700), rng, 0.75, 4.2, 1300)


def snip(rng):
    """Twice. Big scissors, and something that is softer than they are."""
    out = np.zeros(int(1.5 * RATE))
    for at in (0.02, 0.72):
        blade = band(noise(0.13, rng), 2400, 9000) * np.linspace(0.2, 1, int(0.13 * RATE)) ** 2
        put(out, blade, at, 0.14)
        put(out, iron(rng, 0.42, 0.35, 0.05), at + 0.13, 0.5)
        put(out, knock(rng, 0.45, 1.5, 0.2), at + 0.132, 0.8)
    return room(out, rng, 0.5, 0.15)


def wire_out(rng):
    """Yard after yard, out of an old wall."""
    length = 2.3
    t = seconds(length)
    out = np.zeros(int((length + 0.5) * RATE))
    pulls = np.clip(np.sin(2 * np.pi * 1.45 * t), 0, 1) ** 0.7
    sings = np.sin(2 * np.pi * np.cumsum(880 + 260 * pulls) / RATE) * 0.05
    put(out, (band(noise(length, rng), 900, 5200) * 0.35 + sings) * pulls, 0.02)
    put(out, grains(rng, length, 180, 900, 5000, 0.004), 0.1, 0.5)
    return room(fade(out, 0.01, 0.2), rng, 0.6, 0.2)


def small_brass(rng, pitch, length=0.8, ring=0.3):
    return brass_bell(rng, length, pitch, ring, 0.6)


def ring_off(rng):
    """A strap, a buckle, and a small ring of brass."""
    out = np.zeros(int(1.5 * RATE))
    put(out, band(noise(0.3, rng), 300, 2200) * np.hanning(int(0.3 * RATE)), 0.0, 0.12)
    for at, pitch, gain in ((0.28, 3900, 0.35), (0.42, 3400, 0.25), (0.78, 4300, 0.5), (0.9, 4280, 0.22)):
        put(out, small_brass(rng, pitch), at, gain)
    return room(out, rng, 0.4, 0.12)


def twist(rng, turns, length):
    t = seconds(length)
    each = np.clip(np.sin(2 * np.pi * turns / length * t), 0, 1) ** 2
    note = np.sin(2 * np.pi * np.cumsum(1250 + 420 * each) / RATE) * 0.16
    return (band(noise(length, rng), 1400, 5600) * 0.3 + note) * each


def ring_on(rng):
    out = np.zeros(int(2.0 * RATE))
    put(out, small_brass(rng, 4300), 0.02, 0.4)
    put(out, twist(rng, 3, 0.9), 0.2, 0.7)
    for i in range(5):
        put(out, small_brass(rng, 4250 + 40 * (i % 2)), 1.15 + 0.13 * i + 0.01 * i * i, 0.32 * 0.72**i)
    return room(out, rng, 0.5, 0.15)


def wire_on(rng):
    """Over brass teeth that will not stand still."""
    out = np.zeros(int(1.9 * RATE))
    for i in range(16):
        put(out, band(iron(rng, 0.24, 0.1, 0.02), 1800, 9000), 0.04 + 0.034 * i, 0.5 * (1 - i / 20))
    put(out, twist(rng, 4, 1.0), 0.68, 0.7)
    return room(out, rng, 0.5, 0.15)


def brass_weight(rng, gain=1.0):
    out = np.zeros(int(1.0 * RATE))
    put(out, knock(rng, 3.0, 0.8, 0.7), 0, 1.3 * gain)
    put(out, iron(rng, 2.3, 0.9, 0.25), 0, 0.5 * gain)
    return out


def weight_slips(rng):
    out = np.zeros(int(2.0 * RATE))
    put(out, twist(rng, 2, 0.5), 0.0, 0.5)
    put(out, band(noise(0.07, rng), 2500, 8000) * np.hanning(int(0.07 * RATE)), 0.72, 0.4)
    put(out, brass_weight(rng), 0.86)
    put(out, brass_weight(rng, 0.35), 1.06)
    return room(out, rng, 0.5, 0.2)


def take_weight(rng):
    out = np.zeros(int(1.5 * RATE))
    put(out, band(scrape(rng, 0.5, 500, 2600, 60), 200, 3000), 0.0, 0.3)
    put(out, iron(rng, 2.3, 0.9, 0.3), 0.42, 0.5)
    put(out, grains(rng, 0.9, 130, 2500, 9000, 0.0015), 0.4, 0.5)
    return room(out, rng, 0.45, 0.15)


def hangs_on(rng):
    """The buzz runs down until it can be counted. Then the chain jerks, and it is off again."""
    length = 4.4
    t = seconds(length)
    rate = np.interp(t, [0, 1.5, 2.9, 3.05, 3.7, length], [300, 7, 2.2, 60, 320, 330])
    phase = np.cumsum(rate) / RATE
    ticks = np.zeros(len(t))
    at = np.flatnonzero(np.diff(np.floor(phase)) > 0)
    ticks[at] = 1 / (rate[at] / 2.2) ** 0.38
    out = modes(ticks, np.array([520, 1180, 2300, 3600]), [0.03, 0.018, 0.01, 0.006], [1, 0.7, 0.5, 0.3])
    out = out / np.max(np.abs(out)) * np.clip((length - t) / 0.7, 0, 1)
    for i in range(6):
        put(out, iron(rng, rng.uniform(0.7, 1.0), 0.3, 0.06), 2.9 + 0.035 * i, 0.3)
    put(out, knock(rng, 2.6, 0.6), 3.25, 0.5)
    return room(out, rng, 0.6, 0.2)


def wipes(rng):
    length = 1.9
    t = seconds(length)
    rub = np.abs(np.sin(2 * np.pi * 1.35 * t)) ** 1.4 * np.clip((length - t) / 0.3, 0, 1)
    return room(band(noise(length, rng), 500, 3200) * rub, rng, 0.3, 0.1)


def take_scissors(rng):
    out = np.zeros(int(1.2 * RATE))
    put(out, band(scrape(rng, 0.25, 900, 4200, 80), 500, 5000), 0, 0.2)
    put(out, iron(rng, 0.55, 0.5, 0.08), 0.22, 0.5)
    put(out, band(noise(0.1, rng), 2400, 9000) * np.linspace(0.3, 1, int(0.1 * RATE)), 0.55, 0.12)
    put(out, iron(rng, 0.42, 0.4, 0.06), 0.65, 0.5)
    return room(out, rng, 0.4, 0.14)


def bell_off(rng):
    """A chair is carried, somebody climbs on it, and a bell is lifted down with a hand round it."""
    out = np.zeros(int(3.6 * RATE))
    put(out, knock(rng, 1.7, 0.9), 0.05, 0.9)
    put(out, knock(rng, 1.5, 0.9), 0.13, 0.6)
    put(out, creak(rng, 0.5, (24, 52), 1.4), 0.7, 0.45)
    put(out, band(noise(0.35, rng), 900, 4200) * np.hanning(int(0.35 * RATE)), 1.5, 0.08)
    put(out, band(brass_bell(rng, 0.5, 1870.0, 0.06), 300, 3500), 1.9, 0.5)
    put(out, band(brass_bell(rng, 0.9, 1870.0, 0.2), 300, 3500), 2.55, 0.4)
    put(out, knock(rng, 0.9, 1.0), 2.55, 0.6)
    return room(out, rng, 0.6, 0.2)


def wheel_holds(rng):
    """It is the whole of time that has to be stopped, and it does not want to. Then one tick."""
    length = 7.6
    t = seconds(length)
    rate = 420 * (1.6 / 420) ** (np.clip(t / 4.6, 0, 1) ** 0.75)
    phase = np.cumsum(rate) / RATE
    ticks = np.zeros(len(t))
    at = np.flatnonzero(np.diff(np.floor(phase)) > 0)
    at = at[at < 4.7 * RATE]
    ticks[at] = (1.6 / rate[at]) ** 0.3
    out = modes(ticks, np.array([180, 420, 980, 1900, 3100]), [0.07, 0.04, 0.02, 0.012, 0.007], [1.2, 1, 0.8, 0.5, 0.3])
    out = out / np.max(np.abs(out)) * 0.5
    groan = band(noise(5.2, rng), 34, 110) * np.sin(np.pi * seconds(5.2) / 5.2) ** 1.2
    put(out, groan / np.max(np.abs(groan)), 0.1, 0.5)
    put(out, creak(rng, 2.6, (9, 30), 2.6, 0.4), 2.1, 0.35)
    for gain, at in ((1.0, 5.6),):
        put(out, knock(rng, 3.8, 0.9, 1.0), at, 1.9 * gain)
        put(out, iron(rng, 3.4, 1.6, 0.7), at, 0.6 * gain)
        put(out, knock(rng, 0.4, 1.4, 0.3), at, 1.2 * gain)
    return hall(out, rng, 0.3, 2.6, 1700)


# The other house. It is of stone that rings, and whatever is done in it is heard twice: here, and a long way off.


def glassy(rng, pitch, length=2.4, long=0.8, soft=0.0):
    """Stone as thin as a cup, when it is touched. `soft` takes the blow away, and leaves the ring."""
    n = int(length * RATE)
    hit = np.zeros(n)
    w = int((0.0006 + 0.03 * soft) * RATE) + 1
    hit[:w] = np.hanning(w + 2)[1:-1]
    # Each of its notes is two that do not quite agree.
    notes = np.array([1, 1.004, 2.31, 2.322, 3.9, 5.7])
    return modes(hit, pitch * notes, np.array([1, 0.95, 0.6, 0.55, 0.3, 0.2]) * long, [1, 0.8, 0.5, 0.4, 0.22, 0.12])


def even(x):
    return x / (np.max(np.abs(x)) + 1e-9)


def stone_hum(rng):
    """The house glows, and that can almost be heard. Four notes, each of which comes and goes by itself."""
    length = 26
    t = seconds(length)
    sides = []
    for shift in (0.0, 0.13):
        out = band(noise(length, rng), 50, 130) * 0.25
        for k, (pitch, turns) in enumerate(((98, 2), (147.3, 3), (221.1, 5), (393.5, 4))):
            swell = (0.5 - 0.5 * np.cos(2 * np.pi * (turns * t / (length - 2) + 0.21 * k + shift))) ** 2
            tone = np.sin(2 * np.pi * (pitch + shift) * t) + 0.6 * np.sin(2 * np.pi * (pitch * 1.0037 - shift) * t)
            out += tone * swell * (0.5, 0.34, 0.16, 0.05)[k]
        sides.append(out)
    return loop(wide(*sides), 2)


def plain(rng):
    """There is no wind on it, and no grass. It is only very large, and there is a fire all the way round it."""
    length = 24
    t = seconds(length)
    sides = []
    for shift in (0.0, 0.3):
        far = band(noise(length, rng), 24, 70) * (0.8 + 0.3 * smooth_random(length, 0.2, rng))
        roar = band(noise(length, rng), 110, 260, 1.5) * (0.5 + 0.4 * smooth_random(length, 0.35, rng)) * 0.28
        out = far + roar
        out += 0.1 * np.std(out) * np.sin(2 * np.pi * (61.5 + shift) * t)
        sides.append(out)
    return loop(wide(*sides), 2.5)


def robin(rng):
    """Four or five small notes, as thin as wire, and the last of them falls."""
    out = np.zeros(int(1.7 * RATE))
    at = 0.0
    for i in range(rng.integers(5, 9)):
        long = rng.uniform(0.06, 0.2)
        t = seconds(long)
        a, b = rng.uniform(3300, 5200), rng.uniform(2700, 4900)
        f = a + (b - a) * t / long + 160 * np.sin(2 * np.pi * rng.uniform(18, 34) * t)
        put(out, np.sin(2 * np.pi * np.cumsum(f) / RATE) * np.sin(np.pi * t / long) ** 0.8, at, rng.uniform(0.35, 1))
        at += long + rng.uniform(0.015, 0.09)
        if at > 1.4:
            break
    return out


def morning(rng):
    """Frost, a robin in the thorns, and rooks a good way off that talk about the frost."""
    length = 26
    left, right = (band(noise(length, rng), 140, 700) * 0.02 for _ in range(2))
    for at in (1.4, 5.2, 11.8, 15.1, 21.0):
        song, pan = robin(rng), rng.uniform(0.55, 0.8)
        put(left, song, at, 0.09 * (1 - pan))
        put(right, song, at + 0.0004, 0.09 * pan)
    for at in (3.6, 8.3, 9.1, 17.9, 19.0):
        call = band(rook(rng, rng.uniform(0.82, 1.0)), 300, 1500)
        put(left, call, at, 0.09)
        put(right, call, at + 0.0006, 0.05)
    return loop(wide(left, right), 2)


def knock_stone(rng):
    """Knuckles on a door that was wood once. Three, and not loud, as he has heard them from the other side."""
    out = np.zeros(int(3.2 * RATE))
    for i, at in enumerate((0.05, 0.72, 1.39)):
        put(out, even(knock(rng, 1.5, 0.7)), at, 0.9)
        put(out, even(glassy(rng, 310 + 6 * i, 1.6, 0.35)), at, 0.5)
    return hall(out, rng, 0.2, 1.8, 1900)


def chair_creaks(rng):
    """Somebody sits up in it, and looks at the window."""
    out = np.zeros(int(1.8 * RATE))
    put(out, creak(rng, 0.55, (34, 70), 0.8), 0.05, 0.7)
    put(out, band(noise(0.5, rng), 200, 1800) * np.hanning(int(0.5 * RATE)), 0.2, 0.08)
    put(out, creak(rng, 0.3, (60, 90), 0.7), 0.85, 0.35)
    return behind(out, rng, 1100, 0.35)


def great_door(rng):
    """Two halves, as high as a house. They make no sound. What is heard is what was behind them."""
    length = 5.0
    t = seconds(length)
    shape = np.clip(t / 2.2, 0, 1) ** 2 * np.clip((length - t) / 2.0, 0, 1)
    out = band(noise(length, rng), 22, 75) * 2.0 * shape + band(noise(length, rng), 180, 420, 1.5) * 0.3 * shape
    put(out, even(glassy(rng, 73.5, 4.0, 2.4, 1.0)), 0.5, 0.3 * np.max(np.abs(out)))
    return hall(out, rng, 0.4, 3.2, 800)


def deep_laugh(rng, count, pitch, gap, mouth=(420, 900, 2100)):
    """It has heard people do this. It does it correctly, and somewhat too low, and it does not breathe in between."""
    out = np.zeros(int((count * (gap + 0.2) + 1.0) * RATE))
    at = 0.05
    for i in range(count):
        long = 0.16 + 0.016 * i
        low = pitch * (1 - 0.045 * i) * rng.uniform(0.985, 1.015)
        both = voice(rng, long, (low, low * 0.8), mouth, 0.3) + 0.5 * voice(rng, long, (low * 1.51, low * 1.18), mouth, 0.3)
        put(out, both, at, 1.0 - 0.07 * i)
        at += long + gap * (1 + 0.14 * i)
    return out


def laughs_below(rng):
    return hall(band(deep_laugh(rng, 7, 108, 0.15), 60, 900), rng, 0.9, 3.4, 800)


def laughs_1(rng):
    return hall(band(deep_laugh(rng, 5, 104, 0.16), 50, 420), rng, 0.8, 3.4, 420)


def laughs_2(rng):
    return hall(band(deep_laugh(rng, 6, 98, 0.17), 50, 900), rng, 0.5, 2.6, 800)


def laughs_3(rng):
    """It has sat down on the top step, and it holds a hand before its mouth."""
    x = deep_laugh(rng, 7, 92, 0.13, (380, 820, 1900))
    out = np.concatenate([x, np.zeros(int(0.8 * RATE))])
    put(out, band(knock(rng, 2.4, 0.4, 0.5), 40, 500), len(x) / RATE + 0.1, 0.3 * np.max(np.abs(x)))
    return room(band(out, 60, 1500), rng, 0.8, 0.3, 1400)


def haze(rng):
    """White, and then a room."""
    length = 4.0
    t = seconds(length)
    out = band(noise(length, rng), 300, 1500) * np.sin(np.pi * t / length) ** 2 * 0.16
    for k, pitch in enumerate((294.7, 441.9, 590.2)):
        out += np.sin(2 * np.pi * pitch * t) * np.sin(np.pi * np.clip((t - 0.3 * k) / (length - 0.6), 0, 1)) ** 2 * 0.1 / (k + 1)
    return hall(out, rng, 0.5, 2.6, 2200)


def drifts(rng):
    """He has only to want it, and is there. It takes a little air with it."""
    length = 1.3
    t = seconds(length)
    shape = np.clip(t / 0.35, 0, 1) ** 2 * np.clip((length - t) / 0.8, 0, 1) ** 2
    sides = []
    for turn in (0, 1):
        x = band(noise(length, rng), 160, 900) * shape
        sides.append(x * (0.6 + 0.4 * np.clip((t / length if turn else 1 - t / length), 0, 1)))
    return wide(*sides)


def quilt(rng, out, at, gain=0.25):
    put(out, band(noise(0.6, rng), 200, 2400) * np.hanning(int(0.6 * RATE)), at, gain)


def she_wakes(rng):
    """One word, which she never says. Then the floor, which is cold, and a door."""
    out = np.zeros(int(4.2 * RATE))
    put(out, creak(rng, 0.5, (34, 70), 0.9), 0.05, 0.55)
    quilt(rng, out, 0.1)
    word = says(rng, [(0.0, 0.16, 262, 236, (700, 1300, 2600)), (0.15, 0.1, 210, 180, (500, 1500, 2700))], 0.5)
    put(out, even(word), 0.85, 0.5)
    for i, at in enumerate((1.5, 1.9, 2.26, 2.6)):
        slap = band(noise(0.12, rng), 120, 1500) * np.exp(-seconds(0.12) / 0.016)
        put(out, even(slap), at, 0.34 - 0.04 * i)
        put(out, even(band(knock(rng, 1.6, 0.4, 0.2), 40, 320)), at, 0.26)
    put(out, creak(rng, 0.5, (26, 48), 1.1), 2.9, 0.3)
    put(out, even(knock(rng, 1.3, 0.8)), 3.5, 0.3)
    return room(out, rng, 0.7, 0.25)


def light_step(rng, gain=1.0):
    """Her shoes. A heel like a landlady's, even when she is in a hurry."""
    out = np.zeros(int(0.4 * RATE))
    put(out, even(knock(rng, 0.95, 0.9, 0.3)), 0, 0.8)
    put(out, even(knock(rng, 1.2, 0.4, 0.3)), 0.07, 0.3)
    return out * gain


def her_steps_by(rng):
    """Along the passage, and there they stop."""
    out = np.zeros(int(3.2 * RATE))
    for i in range(5):
        put(out, light_step(rng), 0.05 + 0.42 * i, 0.4 + 0.12 * i)
    return hall(band(out, 60, 2300), rng, 0.28, 1.3, 1500)


def two_bells(rng):
    """The one in this kitchen is of stone. The other one is of brass, and nobody could say how far away it is."""
    out = np.zeros(int(4.4 * RATE))
    for i, at in enumerate((0.03, 0.2, 0.36, 0.56, 0.8)):
        put(out, even(glassy(rng, 1310, 1.8, 0.5)), at, 0.9 * 0.82**i)
    far = np.zeros(len(out))
    for at in (1.15, 2.05):
        jangle(rng, far, at, 1.0)
    return hall(out * 0.7 + band(even(far), 300, 1700) * 0.34, rng, 0.45, 2.4, 2000)


def her_voice_far(rng):
    """Two sentences, and only the tune of them. She has sat down again."""
    say = says(
        rng,
        [(0.0, 0.14, 232, 226, WELL), (0.17, 0.12, 236, 220, (420, 1700, 2600)), (0.32, 0.3, 246, 196, (480, 1250, 2500)), (0.95, 0.13, 214, 208, WELL), (1.1, 0.12, 216, 204, (420, 1800, 2600)), (1.25, 0.34, 212, 172, (600, 1200, 2500))],
        0.5,
    )
    return behind(even(say), rng, 760, 0.35)


def her_steps_up(rng):
    """One floor, and then the other. She does not hurry. It was only a bell."""
    out = np.zeros(int(4.0 * RATE))
    for i in range(11):
        put(out, band(light_step(rng), 60, 500 * 1.22**i), 0.05 + 0.28 * i, 0.25 + 0.06 * i)
    return room(out, rng, 1.0, 0.35)


def she_runs(rng):
    """She takes two steps at a time. One would not have thought it of her."""
    out = np.zeros(int(3.2 * RATE))
    at = 0.05
    for i in range(14):
        put(out, band(light_step(rng), 60, 520 * 1.17**i), at, 0.4 + 0.045 * i)
        at += 0.165 + 0.02 * (i % 2)
    for k in range(5):
        skirt = band(noise(0.3, rng), 700, 3600) * np.hanning(int(0.3 * RATE))
        put(out, even(skirt), 0.3 + 0.5 * k, 0.06 + 0.02 * k)
    return room(out, rng, 1.0, 0.35)


def pads(rng, out, start, count, gap, gain, high=700):
    """Soft, and heavy, and there is always one foot more than one has counted."""
    at = start
    for i in range(count):
        foot = band(knock(rng, 2.7, 0.35, 0.5), 35, high)
        put(out, even(foot), at, gain * (0.75 + 0.25 * rng.random()))
        nail = band(noise(0.05, rng), 1500, 4200) * np.exp(-seconds(0.05) / 0.008)
        put(out, even(nail), at + 0.02, 0.05 * gain)
        at += gap * (0.45 if i % 4 in (0, 2) else 1.25) * rng.uniform(0.9, 1.1)


def its_steps_up(rng):
    """It comes up one floor below her. It does not hurry, and it is as fast as she is."""
    out = np.zeros(int(4.4 * RATE))
    pads(rng, out, 0.1, 19, 0.23, 0.9, 520)
    for at in (1.3, 2.7):
        put(out, band(scrape(rng, 0.5, 100, 700, 40), 60, 700), at, 0.3)
    put(out, even(band(deep_laugh(rng, 3, 88, 0.1), 50, 500)), 3.1, 0.4)
    return hall(out, rng, 0.3, 1.8, 900)


def both_in_the_passage(rng):
    """Hers are first."""
    out = np.zeros(int(3.6 * RATE))
    for i in range(8):
        put(out, light_step(rng), 0.05 + 0.3 * i, 0.5 + 0.05 * i)
    pads(rng, out, 0.9, 13, 0.19, 0.95)
    return hall(out, rng, 0.25, 1.4, 1500)


def one_step_more(rng):
    """Over a threshold where she has always stopped."""
    out = np.zeros(int(1.5 * RATE))
    put(out, light_step(rng), 0.03, 0.9)
    put(out, even(glassy(rng, 262, 1.2, 0.4)), 0.03, 0.14)
    put(out, light_step(rng), 0.5, 1.0)
    return room(out, rng, 0.6, 0.2)


def scream(rng):
    """It comes out of everything at once, and then it is cut off."""
    length = 3.1
    t = seconds(length)
    out = np.zeros(int(4.4 * RATE))
    throats = np.zeros(len(t))
    for pitch, late, gain in ((610, 0.0, 1.0), (437, 0.05, 0.8), (958, 0.12, 0.45), (205, 0.0, 0.8)):
        f = pitch * (1 + 0.16 * np.sin(np.pi * np.clip((t - late) / (length - late), 0, 1)) + 0.03 * smooth_random(length, 26, rng))
        phase = 2 * np.pi * np.cumsum(f) / RATE
        rough = 0.6 + 0.4 * np.sin(2 * np.pi * (43 + 9 * smooth_random(length, 2, rng)) * t)
        throats += gain * sum(np.sin(k * phase) / k**0.8 for k in range(1, 9)) * rough * (t > late)
    shape = np.clip(t / 0.05, 0, 1) * (0.72 + 0.28 * t / length)
    put(out, even(band(throats + 1.2 * noise(length, rng), 260, 3600)) * shape, 0, 0.72)
    # And behind it every sound that he has made here.
    for k in range(3):
        bolt(rng, out, 0.15 + 0.42 * k, 0.5, 0.2)
    for at, gain in ((0.35, 0.5), (1.0, 0.4), (1.9, 0.5)):
        jangle(rng, out, at, gain * 0.5)
    for at in (0.1, 0.75, 1.35, 1.95, 2.5):
        put(out, even(knock(rng, 3.2, 1.0, 0.8)), at, 0.6)
    boom = np.sin(2 * np.pi * np.cumsum(74 * np.exp(-seconds(1.4) * 3) + 32) / RATE) * np.exp(-seconds(1.4) / 0.4)
    put(out, boom, 0, 0.9)
    out = np.tanh(out * 1.1)
    # The blind runs up, and there is nothing after it.
    out[int(3.06 * RATE) :] *= np.exp(-seconds(len(out) / RATE - 3.06 + 0.01)[: len(out) - int(3.06 * RATE)] / 0.05)
    return room(out, rng, 0.9, 0.16)


def scream_soft(rng):
    """The same, from three hills away, and it comes and goes like a wind."""
    length = 4.4
    t = seconds(length)
    out = np.zeros(len(t))
    for pitch in (408, 611, 306):
        f = pitch * (1 + 0.1 * np.sin(np.pi * t / length) + 0.01 * smooth_random(length, 12, rng))
        phase = 2 * np.pi * np.cumsum(f) / RATE
        out += np.sin(phase) + 0.3 * np.sin(2 * phase)
    out = (out * 0.3 + band(noise(length, rng), 250, 900)) * np.sin(np.pi * t / length) ** 2
    return hall(band(out, 150, 1300), rng, 0.7, 3.2, 1100)


def cup_stirs(rng):
    """Her hand is not quite steady. It has been holding a tray for some time."""
    out = np.zeros(int(1.5 * RATE))
    for at, gain in ((0.05, 0.9), (0.1, 0.4), (0.19, 0.6), (0.25, 0.25), (0.42, 0.3)):
        put(out, even(china(rng, 0.4, 0.8)), at, gain)
    return room(band(out, 200, 3600), rng, 0.8, 0.35, 2000)


# The tenth chapter: what hands do at night, and what they do about it by day


def rope_over(rng, long, force=1.0):
    """A rope that is pulled over wood. It is heard in every one of its strands."""
    x = band(noise(long, rng), 420, 3400) * (0.35 + np.abs(band(noise(long, rng), 40, 170)) * 3)
    return x * np.hanning(int(long * RATE)) ** 0.6 * 0.5 * force


def rope_creaks(rng, long, low=34, high=78):
    """It has taken the weight, and says so."""
    return creak(rng, long, (low, high), 0.55, 0.8)


def nail_in(rng, out, at, blows, size=0.62):
    """A nail goes in with every blow, and sounds shorter each time."""
    for k in range(blows):
        put(out, iron(rng, size * (1 - 0.05 * k), 0.4, 0.05), at, 0.75)
        put(out, knock(rng, 1.7 - 0.06 * k, 1.1), at, 1.0)
        at += 0.3 + rng.uniform(-0.02, 0.03)
    return at


def pads_come(rng):
    """Along the wall outside. Soft, and far too heavy to be soft."""
    out = np.zeros(int(3.6 * RATE))
    pads(rng, out, 0.05, 5, 0.58, 0.9, 520)
    return behind(out, rng, 560, 0.35)


def pads_round(rng):
    length = 6.0
    out = np.zeros(int(length * RATE))
    for i in range(9):
        pads(rng, out, 0.05 + 0.6 * i, 1, 0.6, 0.95 * (1 - i / 10) ** 1.2, 620 - 40 * i)
    return behind(out, rng, 520, 0.4)


def winds_clock(rng):
    """Two chains, and a click for every tooth."""
    out = np.zeros(int(3.4 * RATE))
    at = 0.05
    for pull in range(3):
        for k in range(13):
            put(out, iron(rng, 0.42, 0.2, 0.02), at, 0.5 + 0.2 * (k % 2))
            put(out, knock(rng, 0.4, 1.5, 0.1), at, 0.25)
            at += 0.052 + 0.0016 * k
        put(out, knock(rng, 1.2, 0.7), at, 0.35)
        at += 0.27
    return room(out, rng, 0.6, 0.2)


def prop_lifted(rng):
    out = np.zeros(int(2.7 * RATE))
    put(out, scrape(rng, 0.4, 500, 3600, 130), 0.02, 0.22)
    put(out, iron(rng, 1.5, 0.7, 0.1), 0.38, 0.45)
    put(out, creak(rng, 0.5, (22, 44), 1.7), 0.35, 0.3)
    put(out, step(rng, 0.9), 1.15, 0.35)
    put(out, knock(rng, 2.0, 0.7), 1.85, 0.8)
    put(out, knock(rng, 1.7, 0.7), 1.95, 0.35)
    return room(out, rng, 0.7, 0.25)


def boards_out(rng):
    """Three of them, and nobody is in a hurry."""
    out = np.zeros(int(4.0 * RATE))
    for at in (0.02, 1.2, 2.35):
        put(out, scrape(rng, 0.4, 300, 2100, 70), at, 0.24)
        put(out, knock(rng, 1.8, 0.8), at + 0.42, 0.6)
        put(out, knock(rng, 2.1, 0.7), at + 0.95, 0.85)
    return room(out, rng, 0.7, 0.24)


def slow_bolt(rng, out, at, length, gain=1.0):
    n = int(length * RATE)
    dry = band(noise(length, rng), 480, 3600) * (0.3 + np.abs(smooth_random(length, 30, rng))[:n]) * np.sin(np.pi * seconds(length) / length) ** 0.4
    put(out, modes(dry, np.array([420, 910, 1730, 2600]), [0.03, 0.03, 0.02, 0.012], [1, 0.8, 0.5, 0.3]), at, 0.016 * gain)
    put(out, dry, at, 0.13 * gain)


def bolt_slow(rng):
    out = np.zeros(int(2.4 * RATE))
    slow_bolt(rng, out, 0.05, 1.4)
    put(out, iron(rng, 1.3, 0.7, 0.11), 1.46, 0.6)
    put(out, knock(rng, 1.6, 0.8), 1.465, 0.5)
    return room(out, rng, 0.9, 0.3)


def bolt_foot(rng):
    out = np.zeros(int(2.5 * RATE))
    put(out, knock(rng, 1.9, 0.5), 0.02, 0.5)
    put(out, scrape(rng, 0.25, 300, 1500, 60), 0.1, 0.1)
    slow_bolt(rng, out, 0.45, 1.0, 1.1)
    put(out, iron(rng, 1.45, 0.8, 0.13), 1.45, 0.75)
    put(out, knock(rng, 1.8, 0.9), 1.455, 0.7)
    return room(out, rng, 0.9, 0.3)


def bolt_sticks(rng):
    """Halfway. Then it stops, and then somebody finds out which way it wants to be held."""
    out = np.zeros(int(5.4 * RATE))
    slow_bolt(rng, out, 0.05, 1.1)
    put(out, iron(rng, 1.1, 0.4, 0.05), 1.15, 0.45)
    for at in (1.75, 2.15):
        put(out, iron(rng, 1.15, 0.35, 0.04), at, 0.25)
        put(out, squeal(rng, 0.14, 690, 0.06), at + 0.02, 0.05)
    slow_bolt(rng, out, 2.75, 2.2, 1.25)
    put(out, squeal(rng, 0.5, 560, 0.1), 3.6, 0.045)
    return room(out, rng, 0.9, 0.32)


def all_undone(rng):
    """Everything again, and as quickly as by somebody who has done it before."""
    out = np.zeros(int(5.6 * RATE))
    at = 0.05
    for _ in range(2):
        put(out, iron(rng, 1.5, 0.6, 0.1), at, 0.55)
        put(out, knock(rng, 2.0, 0.8), at + 0.42, 0.9)
        at += 0.78
    for _ in range(3):
        put(out, scrape(rng, 0.2, 300, 2300, 80), at, 0.25)
        put(out, knock(rng, 1.9, 0.9), at + 0.26, 0.9)
        at += 0.5
    for i in range(3):
        put(out, scrape(rng, 0.22, 700, 5200, 210), at, 0.35)
        put(out, iron(rng, 1.3 + 0.1 * i, 0.6, 0.11), at + 0.23, 0.9)
        put(out, knock(rng, 1.6, 1.0), at + 0.235, 0.7)
        at += 0.56
    return room(out, rng, 0.8, 0.28)


def faints(rng):
    """Knees, and a shoulder, and a hand. Then the blood in one's ears, which goes away."""
    out = np.zeros(int(3.2 * RATE))
    for at, size, gain in ((0.05, 2.3, 0.9), (0.22, 2.6, 1.0), (0.47, 3.0, 1.0), (0.66, 1.6, 0.35)):
        put(out, knock(rng, size, 0.35), at, gain)
        put(out, band(noise(0.3, rng), 120, 900) * np.exp(-seconds(0.3) / 0.06), at, 0.12 * gain)
    t = seconds(2.5)
    out[int(0.6 * RATE) : int(0.6 * RATE) + len(t)] += np.sin(2 * np.pi * (52 - 5 * t) * t) * np.hanning(len(t)) * 0.22
    return room(band(out, 30, 1300), rng, 0.8, 0.25, 1200)


def three_home(rng):
    out = np.zeros(int(2.9 * RATE))
    for at, gain in ((0.02, 1.0), (0.78, 1.1), (1.5, 1.2)):
        bolt(rng, out, at, gain, 0.16)
    return room(out, rng, 0.9, 0.3)


def string_undone(rng):
    """A knot as hard as a nut, and then a loop that somebody made on purpose."""
    out = np.zeros(int(2.9 * RATE))
    for at, long in ((0.05, 0.4), (0.6, 0.35), (1.05, 0.45)):
        put(out, creak(rng, long, (60, 130), 0.28, 0.9), at, 0.4)
        put(out, band(noise(long, rng), 1400, 6000) * np.hanning(int(long * RATE)), at, 0.05)
    long = 0.34
    put(out, band(noise(long, rng), 900, 6800) * np.hanning(int(long * RATE)) ** 0.5, 1.72, 0.3)
    put(out, grains(rng, 0.7, 60, 1500, 7500, 0.002), 1.95, 0.55)
    put(out, band(noise(0.5, rng), 500, 5200) * np.abs(smooth_random(0.5, 24, rng)) * np.hanning(int(0.5 * RATE)), 2.05, 0.3)
    return room(out, rng, 0.35, 0.12)


def takes_hammer(rng):
    out = np.zeros(int(1.7 * RATE))
    for _ in range(38):
        put(out, iron(rng, rng.uniform(0.16, 0.26), 0.2, 0.025), 0.05 + rng.beta(2, 2.6) * 0.75, rng.uniform(0.1, 0.35))
    put(out, band(noise(0.35, rng), 300, 2600) * np.hanning(int(0.35 * RATE)), 0.5, 0.12)
    put(out, iron(rng, 0.8, 0.4, 0.05), 1.05, 0.5)
    put(out, knock(rng, 1.1, 0.9), 1.055, 0.5)
    return room(out, rng, 0.4, 0.14)


def takes_line(rng):
    out = np.zeros(int(1.8 * RATE))
    for at, long, force in ((0.02, 0.45, 0.8), (0.4, 0.5, 1.0), (0.95, 0.35, 0.6)):
        put(out, rope_over(rng, long, force), at, 0.7)
    put(out, creak(rng, 0.5, (55, 120), 0.45, 0.9), 0.12, 0.3)
    for at in (0.5, 0.62, 0.71, 1.0):
        put(out, knock(rng, 0.42, 1.3, 0.15), at, 0.22)
    return room(out, rng, 0.4, 0.14)


def hammers(rng):
    """Four legs, and each of them is told twice."""
    out = np.zeros(int(5.4 * RATE))
    at = 0.05
    for blows in (4, 3, 4):
        at = nail_in(rng, out, at, blows) + 0.3
    return room(out, rng, 0.8, 0.26)


def ties_loops(rng):
    out = np.zeros(int(3.0 * RATE))
    for at, long, force in ((0.02, 0.5, 0.7), (0.6, 0.45, 0.9), (1.25, 0.6, 1.1)):
        put(out, rope_over(rng, long, force), at, 0.8)
    put(out, rope_creaks(rng, 0.55), 1.75, 0.8)
    put(out, knock(rng, 1.6, 0.6, 0.3), 2.3, 0.4)
    return room(out, rng, 0.6, 0.2)


def ties_clock(rng):
    out = np.zeros(int(3.2 * RATE))
    put(out, rope_over(rng, 0.9, 0.9), 0.02, 0.7)
    put(out, knock(rng, 1.5, 0.7), 0.95, 0.45)
    put(out, rope_over(rng, 0.5, 0.6), 1.1, 0.5)
    for k in range(9):
        put(out, iron(rng, 0.36, 0.25, 0.03), 1.75 + 0.07 * k + rng.uniform(-0.015, 0.015), 0.4 * (1 - k / 11))
    put(out, iron(rng, 1.3, 1.1, 0.28), 1.8, 0.28)
    put(out, knock(rng, 2.2, 0.6), 1.82, 0.5)
    return room(out, rng, 0.8, 0.26)


def cart_goes(rng):
    """It stops, for once. A door, a key, a voice that is not needed, and then the wheels."""
    length = 7.0
    out = np.zeros(int(length * RATE))
    t = seconds(length)

    def wheels(start, end, low, high):
        near = np.clip((t - start) / 0.5, 0, 1) * np.clip((end - t) / 0.7, 0, 1) * np.linspace(low, high, len(t))
        out[:] += band(noise(length, rng), 60, 620) * (0.5 + np.abs(band(noise(length, rng), 4, 22)) * 2.2) * near * 0.5
        at = start + 0.1
        while at < end - 0.3:
            for lag in (0, 0.17):
                put(out, band(stone(rng, 0.8, 0.3) + knock(rng, 0.9, 1.0, 0.3), 90, 1500), at + lag, 0.75 * np.interp(at, t, near))
            at += 0.56

    wheels(0.0, 1.5, 0.5, 1.0)
    put(out, knock(rng, 1.9, 0.8), 2.35, 1.1)
    put(out, iron(rng, 1.1, 0.5, 0.07), 2.95, 0.5)
    put(out, knock(rng, 1.2, 1.1), 2.96, 0.5)
    for at in (3.3, 3.62):
        put(out, light_step(rng), at, 0.5)
    wheels(4.0, 7.0, 1.0, 0.12)
    return open_air(band(out, 50, 1500), rng, 0.3, 0.2)


def line_strains(rng):
    """It holds. One can hear that it has to."""
    out = np.zeros(int(2.8 * RATE))
    put(out, rope_over(rng, 0.25, 1.2), 0.02, 0.8)
    put(out, rope_creaks(rng, 1.5, 30, 92), 0.2, 1.0)
    put(out, creak(rng, 1.1, (18, 34), 1.5), 0.5, 0.55)
    put(out, knock(rng, 1.5, 0.6), 1.75, 0.35)
    return room(out, rng, 0.5, 0.16)


def chair_walks(rng):
    """Oak on stone, one leg after another."""
    out = np.zeros(int(4.2 * RATE))
    at = 0.05
    for i in range(6):
        put(out, scrape(rng, 0.34, 220, 1900, 55), at, 0.5)
        put(out, knock(rng, 1.9 if i % 2 else 1.6, 0.9), at + 0.34, 0.95)
        put(out, rope_creaks(rng, 0.25), at + 0.05, 0.35)
        at += 0.64
    return room(out, rng, 0.8, 0.26)


def finger_writes(rng):
    """One finger in dry dust. Nothing else in the whole house is to be heard."""
    out = np.zeros(int(6.6 * RATE))
    at = 0.05
    # As many strokes as there are in it.
    for i, long in enumerate([0.5, 0.45, 0.45, 0.3, 0.4, 0.4, 0.3, 0.4, 0.5, 0.35, 0.4, 0.4, 0.3, 0.45]):
        n = int(long * RATE)
        rub = band(noise(long, rng), 700, 4200) * (0.45 + 0.5 * np.abs(smooth_random(long, 34, rng))[:n]) * np.hanning(n) ** 0.5
        put(out, rub, at, 0.3)
        put(out, band(noise(long, rng), 90, 320) * np.hanning(n), at, 0.1)
        at += long * 0.82 + (0.42 if i == 7 else 0.06)
    return room(out, rng, 0.3, 0.08)


def knot_opens(rng):
    """It makes a small sound, like a cup that somebody puts down. Then the line lies on the floor."""
    out = np.zeros(int(2.2 * RATE))
    put(out, knock(rng, 0.62, 0.9, 0.25), 0.03, 0.8)
    put(out, iron(rng, 0.5, 0.3, 0.03), 0.03, 0.12)
    put(out, rope_over(rng, 0.5, 0.7), 0.16, 0.6)
    for at in (0.78, 0.9, 1.0, 1.08):
        put(out, band(noise(0.16, rng), 180, 1900) * np.exp(-seconds(0.16) / 0.03), at, 0.3)
    return room(out, rng, 0.6, 0.2)


# The last chapter, and the ruin


def spur(rng):
    """The water has found its way again. It falls into the pit below the rock, and small birds live in the spray."""
    length = 26
    sides = []
    for shift in (0.0, 0.4):
        fall = band(noise(length, rng), 180, 1500) * (0.34 + 0.05 * smooth_random(length, 1.4, rng))
        deep = band(noise(length, rng), 40, 150) * (0.42 + 0.1 * smooth_random(length, 0.5, rng))
        grass = band(noise(length, rng), 1400, 5200) * np.clip(smooth_random(length, 0.35, rng) + shift * 0.4, 0, 1) ** 2 * 0.09
        sides.append(fall + deep + grass)
    left, right = sides
    for at in (2.1, 6.9, 9.4, 14.8, 18.2, 22.6):
        song, pan = robin(rng), rng.uniform(0.25, 0.8)
        put(left, song, at, 0.16 * (1 - pan))
        put(right, song, at + 0.0004, 0.16 * pan)
    for at in (4.6, 12.1, 20.3):
        call = band(rook(rng, rng.uniform(0.9, 1.05)), 300, 1600)
        put(left, call, at, 0.06)
        put(right, call, at + 0.0006, 0.09)
    return loop(wide(left, right), 2)


def needles(rng):
    """Two thin pieces of steel, and wool. She drops a stitch, and picks it up, and goes on."""
    length = 21.0
    out = np.zeros(int(length * RATE))
    at = 0.3
    while at < length - 1.6:
        for k in range(rng.integers(9, 17)):
            if at > length - 1.6:
                break
            size = 0.17 + 0.02 * (k % 2)
            put(out, iron(rng, size, 0.16, 0.014), at, rng.uniform(0.25, 0.6))
            put(out, band(noise(0.12, rng), 900, 3600) * np.hanning(int(0.12 * RATE)), at + 0.05, 0.05)
            at += rng.uniform(0.27, 0.36)
        at += rng.uniform(0.5, 1.3)
    left, right = room(out, rng, 0.5, 0.16)
    n = int(length * RATE)
    return loop(wide(left[:n], right[:n]), 1)


def stone_in_grass(rng):
    out = np.zeros(int(1.7 * RATE))
    put(out, scrape(rng, 0.45, 240, 2400, 80), 0.02, 0.5)
    put(out, stone(rng, 1.2, 0.5), 0.62, 0.9)
    for at, size in ((0.63, 0.5), (0.74, 0.3), (0.9, 0.22)):
        put(out, band(noise(0.4, rng), 900, 6000) * np.exp(-seconds(0.4) / 0.07), at, size * 0.35)
    return open_air(out, rng, 0.2, 0.08)


def pen_laid(rng):
    out = np.zeros(int(1.2 * RATE))
    put(out, knock(rng, 0.45, 1.2, 0.15), 0.02, 0.7)
    for i in range(9):
        put(out, knock(rng, 0.34, 1.4, 0.09), 0.1 + 0.062 * i + 0.003 * i * i, 0.26 * (1 - i / 11))
    put(out, band(noise(0.6, rng), 1200, 5200) * np.hanning(int(0.6 * RATE)), 0.08, 0.05)
    return room(out, rng, 0.35, 0.12)


def lid_back(rng):
    """Two floors down. It is laid back against the steps, and it is not dropped."""
    out = np.zeros(int(2.8 * RATE))
    put(out, creak(rng, 1.1, (16, 30), 2.6), 0.02, 0.5)
    put(out, knock(rng, 4.4, 0.5, 1.0), 1.25, 1.3)
    put(out, stone(rng, 1.6, 0.7), 1.252, 0.5)
    put(out, scrape(rng, 0.4, 120, 800, 40), 1.4, 0.2)
    return hall(band(out, 30, 420), rng, 0.5, 3.2, 480)


def leaf_torn(rng):
    """Slowly, along a fold, by somebody who has never done that to a book."""
    out = np.zeros(int(1.8 * RATE))
    long = 1.15
    n = int(long * RATE)
    slips = np.abs(band(noise(long, rng), 18, 150)) * 4
    tear = band(noise(long, rng), 1100, 8000) * slips * np.linspace(0.45, 1, n) * np.hanning(n) ** 0.25
    put(out, tear, 0.08, 0.5)
    put(out, grains(rng, 0.25, 30, 1500, 8000, 0.002), 1.2, 0.5)
    put(out, band(noise(0.3, rng), 500, 5000) * np.hanning(int(0.3 * RATE)), 1.36, 0.14)
    return room(out, rng, 0.3, 0.1)


def key_half(rng):
    """Round by half, and back again. It has done it so many times that it does not even wait."""
    out = np.zeros(int(2.7 * RATE))
    for at, gain in ((0.05, 1.0), (1.25, 0.85)):
        put(out, scrape(rng, 0.42, 900, 5200, 170), at, 0.16 * gain)
        for k in range(3):
            put(out, iron(rng, 0.55, 0.2, 0.02), at + 0.13 * k, 0.22 * gain)
        put(out, iron(rng, 1.0, 0.6, 0.07), at + 0.5, 0.75 * gain)
        put(out, knock(rng, 1.2, 0.9), at + 0.505, 0.5 * gain)
    return room(band(out, 90, 4200), rng, 0.9, 0.34, 1700)


def takes_needle(rng):
    out = np.zeros(int(1.1 * RATE))
    long = 0.42
    put(out, band(noise(long, rng), 1500, 5200) * np.hanning(int(long * RATE)) ** 0.7, 0.04, 0.22)
    hiss = np.zeros(int(0.5 * RATE))
    hiss[: int(0.3 * RATE)] = noise(0.3, rng)[: int(0.3 * RATE)] * np.hanning(int(0.3 * RATE)) * 0.05
    put(out, modes(hiss, np.array([2450, 5130, 8020]), [0.1, 0.07, 0.04], [1, 0.6, 0.3]), 0.12, 0.05)
    put(out, iron(rng, 0.17, 0.5, 0.09), 0.5, 0.6)
    return room(out, rng, 0.4, 0.14)


def key_down_stairs(rng):
    """Ninety steps. It does not touch all of them."""
    length = 5.4
    out = np.zeros(int(length * RATE))
    put(out, scrape(rng, 0.14, 900, 4800, 190), 0.02, 0.2)
    at, gap, gain, high = 0.34, 0.3, 1.0, 7000.0
    while at < length - 0.5:
        hit = iron(rng, 0.52 * rng.uniform(0.9, 1.12), 0.5, 0.09) + 0.35 * stone(rng, 0.4, 0.5)
        put(out, band(hit, 200, high), at, gain)
        put(out, band(iron(rng, 0.5, 0.3, 0.05), 300, high), at + rng.uniform(0.05, 0.1), 0.35 * gain)
        at += gap * rng.uniform(0.78, 1.22)
        gap, gain, high = max(gap * 0.975, 0.2), gain * 0.84, max(high * 0.88, 900)
    return hall(out, rng, 0.45, 4.4, 2200)


def goes_after(rng):
    """It had been standing there. It goes to look for it, with its hands, one step and then the next."""
    length = 5.6
    out = np.zeros(int(length * RATE))
    at, gain, dark = 0.1, 1.0, 620.0
    while at < length - 0.9:
        long = 0.42
        rub = band(noise(long, rng), 160, dark * 2.2) * np.abs(smooth_random(long, 18, rng)) * np.hanning(int(long * RATE))
        put(out, rub, at, 0.34 * gain)
        put(out, band(knock(rng, 2.5, 0.35, 0.5), 30, dark), at + 0.36, 0.9 * gain)
        put(out, band(knock(rng, 1.3, 0.5, 0.3), 60, dark), at + 0.55, 0.3 * gain)
        at += 0.82
        gain, dark = gain * 0.76, max(dark * 0.8, 120)
    return hall(out, rng, 0.36, 4.2, 700)


def needle_falls(rng):
    """Thin steel on flags, in the kitchen. It rings, and it rolls, and then it lies against something."""
    out = np.zeros(int(2.6 * RATE))
    for at, gain in ((0.05, 1.0), (0.27, 0.6), (0.41, 0.4), (0.5, 0.25)):
        put(out, iron(rng, 0.2, 1.1, 0.2), at, gain)
    for i in range(15):
        put(out, iron(rng, 0.17, 0.12, 0.012), 0.62 + 0.085 * i + rng.uniform(-0.01, 0.01), 0.16 * (1 - i / 18))
    put(out, iron(rng, 0.19, 0.5, 0.06), 1.95, 0.22)
    return hall(band(out, 500, 5200), rng, 0.4, 2.6, 2400)


def cellar_opens(rng):
    """All the way round this time. Then a door that has not been opened for weeks, and a passage behind it."""
    out = np.zeros(int(4.6 * RATE))
    put(out, scrape(rng, 0.6, 700, 4200, 130), 0.05, 0.2)
    for k in range(4):
        put(out, iron(rng, 0.7, 0.3, 0.03), 0.1 + 0.14 * k, 0.3)
    put(out, iron(rng, 1.35, 1.0, 0.16), 0.78, 1.0)
    put(out, knock(rng, 1.9, 0.9), 0.785, 0.9)
    put(out, creak(rng, 1.9, (13, 27), 2.3, 0.7), 1.75, 0.8)
    put(out, squeal(rng, 0.9, 430, 0.08), 2.1, 0.05)
    put(out, knock(rng, 3.2, 0.5, 0.8), 3.75, 0.7)
    return hall(band(out, 40, 1900), rng, 0.34, 2.8, 1000)


def chisel_flame(rng):
    """Two sides of it and the foot, and then the tip, which is a small thing."""
    out = np.zeros(int(2.3 * RATE))
    for at, force in ((0.04, 0.9), (0.52, 1.0), (1.02, 1.0), (1.62, 0.5)):
        put(out, stroke(rng, force), at, 1.0)
    put(out, grains(rng, 0.5, 40, 1500, 7000, 0.003), 1.72, 0.16)
    return room(out, rng, 0.9, 0.24)


def talk_outside(rng):
    """Two men beyond the hoarding who have both seen it. One says so, and the other one laughs."""
    out = np.zeros(int(3.6 * RATE))
    tune = ((0.1, 0.22, 112, 120, (480, 1300, 2400)), (0.38, 0.2, 118, 108, (600, 1100, 2400)), (0.64, 0.4, 116, 88, (420, 950, 2200)))
    for at, long, a, b, mouth in tune:
        put(out, voice(rng, long, (a, b), mouth, 0.5), at, 0.5)
    at = 1.75
    for i in range(6):
        long = 0.13 + 0.01 * i
        high = 205 - 14 * i + rng.uniform(-6, 6)
        put(out, voice(rng, long, (high * 1.08, high * 0.84), (680, 1200, 2500), 0.35), at, (0.8, 1.0, 1.0, 0.8, 0.55, 0.35)[i])
        at += long + 0.075 + 0.014 * i
    return open_air(band(out, 120, 1700), rng, 0.3, 0.24)


def prop_goes(rng):
    """The one scream of the last page, and it is only iron."""
    out = np.zeros(int(3.0 * RATE))
    long = 0.5
    n = int(long * RATE)
    t = seconds(long)
    f = 1180 + 620 * t / long + 90 * smooth_random(long, 40, rng)
    phase = 2 * np.pi * np.cumsum(f) / RATE
    shriek = sum(np.sin(k * phase * (1 + 0.002 * k)) / k**0.7 for k in range(1, 8)) * np.clip(t / 0.012, 0, 1) * np.linspace(1, 0.5, n)
    put(out, shriek * (0.7 + 0.5 * np.abs(smooth_random(long, 70, rng))), 0.02, 0.55)
    put(out, scrape(rng, long, 700, 7000, 240), 0.02, 0.8)
    for at, size, gain in ((0.5, 2.6, 1.5), (0.72, 2.2, 0.8), (0.92, 2.0, 0.45)):
        put(out, knock(rng, size, 0.9, 0.9), at, gain)
        put(out, iron(rng, 1.6, 0.9, 0.16), at + 0.01, 0.4 * gain)
        put(out, stone(rng, 1.4, 0.6), at, 0.6 * gain)
    return room(out, rng, 1.0, 0.3, 3200)


def prop_lies_down(rng):
    out = np.zeros(int(2.8 * RATE))
    put(out, scrape(rng, 1.3, 300, 2000, 46), 0.03, 0.3)
    put(out, creak(rng, 0.9, (18, 34), 1.8), 0.4, 0.35)
    put(out, knock(rng, 2.6, 0.45, 0.8), 1.5, 0.8)
    put(out, knock(rng, 2.3, 0.4, 0.6), 1.72, 0.35)
    return room(band(out, 50, 1900), rng, 1.0, 0.3, 1400)


def pen_trails(rng):
    """One more word, and then a line with nothing at the end of it."""
    out = np.zeros(int(3.0 * RATE))
    at = 0.04
    for _ in range(7):
        long = rng.uniform(0.07, 0.15)
        put(out, band(noise(long, rng), 1700, 7500) * np.hanning(int(long * RATE)) ** 0.5, at, rng.uniform(0.5, 1))
        at += long + rng.uniform(0.02, 0.06)
    long = 1.25
    n = int(long * RATE)
    put(out, band(noise(long, rng), 1300, 6200) * np.abs(smooth_random(long, 26, rng)) * np.linspace(1, 0, n) ** 0.8, at + 0.05, 1.0)
    put(out, knock(rng, 0.42, 1.0, 0.15), at + 1.35, 0.5)
    return room(out, rng, 0.3, 0.1)


def old_door_opens(rng):
    """Nothing pushes it. It is a heavy door, and it has the whole night to open in."""
    length = 5.2
    out = np.zeros(int(length * RATE))
    put(out, iron(rng, 1.3, 0.8, 0.12), 0.05, 0.35)
    put(out, creak(rng, 3.3, (7, 17), 3.0, 0.8), 0.35, 1.0)
    put(out, creak(rng, 2.2, (22, 41), 1.6, 0.5), 1.2, 0.3)
    t = seconds(length)
    air = band(noise(length, rng), 24, 95) * np.clip(t / 3.4, 0, 1) ** 2 * np.clip((length - t) / 1.2, 0, 1)
    out += air * 1.6 * np.max(np.abs(out)) / (np.max(np.abs(air)) + 1e-9) * 0.5
    put(out, knock(rng, 3.4, 0.4, 0.9), 3.75, 0.6)
    return hall(out, rng, 0.34, 3.4, 900)


def tumbles(rng, length, start, soft=False):
    """Courses of stone, one after the other, and the floors between them."""
    out = np.zeros(int(length * RATE))
    t = seconds(length)
    shape = np.clip((t - start) / 1.4, 0, 1) * np.clip((length - t) / (length * 0.55), 0, 1) ** 1.4
    low = band(noise(length, rng), 22, 90) * (0.8 + 0.5 * smooth_random(length, 3, rng)) * shape
    mid = band(noise(length, rng), 90, 800) * np.clip(0.5 + 0.7 * smooth_random(length, 5, rng), 0, 2) * shape
    out += even(low) * 1.0 + even(mid) * (0.12 if soft else 0.5)
    if soft:
        return out
    for _ in range(95):
        at = start + rng.beta(1.5, 2.4) * (length - start - 1.2)
        size = rng.uniform(0.8, 3.4)
        put(out, even(stone(rng, size, 0.8)), at, 0.55 * rng.uniform(0.3, 1) * np.interp(at, t, shape))
    for _ in range(16):
        at = start + rng.beta(1.3, 2.6) * (length - start - 1.4)
        put(out, even(knock(rng, rng.uniform(3, 6), 0.8, 1.1)), at, 0.7 * rng.uniform(0.4, 1) * np.interp(at, t, shape))
    put(out, even(grains(rng, length - 1.0, 900, 500, 5200, 0.004)) * np.clip(t[: int((length - 1.0) * RATE)] / 2.0, 0, 1), 1.0, 0.16)
    return out


def house_falls(rng):
    """First a beam, then a wall, and then all of it goes the way the gardens went."""
    out = tumbles(rng, 7.4, 0.55)
    put(out, even(creak(rng, 0.7, (9, 20), 3.2, 0.8)), 0.02, 0.6)
    put(out, even(knock(rng, 5.4, 0.9, 1.4)), 0.5, 1.1)
    return hall(np.tanh(out * 0.9), rng, 0.24, 4.6, 1300)


def house_falls_soft(rng):
    """The same, as somebody hears it who is asleep three miles away."""
    return hall(band(tumbles(rng, 7.0, 0.2, True), 24, 200), rng, 0.4, 4.0, 360)


SOUNDS = {
    "clock-loop": (clock_tick, -14, 1),
    "clock-far-loop": (lambda r: clock_tick(r, True), -15, 2),
    "wind-loop": (wind, -20, 3),
    "fire-loop": (fire, -14, 4),
    "breath-loop": (breath, -20, 5),
    "presence-loop": (presence, -16, 6),
    "summer-loop": (summer, -16, 7),
    "latch": (latch, -7, 10),
    "bend": (bend, -10, 11),
    "clock-stops": (clock_stops, -11, 12),
    "clock-runs": (clock_runs, -5, 13),
    "clock-forward": (lambda r: clock_change(r, True), -9, 14),
    "clock-back": (lambda r: clock_change(r, False), -9, 15),
    "stone-falls": (stone_falls, -4, 16),
    "rust": (rust, -18, 17),
    "creak": (creak_far, -7, 18),
    "door-leans": (door_leans, -9, 19),
    "chair": (chair, -7, 20),
    "blind": (blind, -11, 21),
    "wall-groans": (wall_groans, -6, 22),
    "stone-scrape": (stone_scrape, -9, 23),
    "set-stone": (set_stone, -8, 24),
    "paper": (paper, -16, 25),
    "locked": (locked, -8, 26),
    "unlock": (unlock, -7, 27),
    "take-planks": (take_planks, -7, 28),
    "skid": (skid, -6, 29),
    "boards": (boards, -6, 30),
    "prop": (prop, -6, 31),
    "bolts-drawn": (bolts_drawn, -6, 32),
    "blackout": (blackout, -5, 33),
    "steps": (steps, -8, 34),
    "steps-away": (lambda r: steps(r, True), -11, 35),
    "inner-door": (inner_door, -9, 36),
    "scare": (scare, -1.5, 37),
    "scare-soft": (scare_soft, -9, 38),
    "long-push": (long_push, -5, 39),
    "leaves": (leaves, -11, 40),
    "pen": (pen, -20, 41),
    "heart": (heart, -7, 42),
    "page": (page, -16, 50),
    "steps-below": (steps_below, -13, 51),
    "bolts-below": (bolts_below, -10, 52),
    "door-soft": (door_soft, -14, 53),
    "bolts-home": (bolts_home, -6, 54),
    "bar-turns": (bar_turns, -11, 55),
    "knock": (knuckles, -10, 56),
    "bolt-back": (bolt_back, -9, 57),
    "bar-drops": (bar_drops, -6, 58),
    "bar-lifts": (bar_lifts, -13, 59),
    "held-breath": (held_breath, -15, 60),
    "their-breath": (their_breath, -12, 61),
    "growl": (growl, -13, 62),
    "asks": (asks, -11, 63),
    "strip-lead": (strip_lead, -14, 64),
    "take-ladle": (take_ladle, -13, 65),
    "take-pencil": (take_pencil, -17, 66),
    "melt": (melt, -13, 67),
    "pour": (pour, -10, 68),
    "pencil": (pencil, -19, 69),
    "plate": (plate, -4, 70),
    "plate-soft": (plate_soft, -12, 71),
    "drip-loop": (drip, -17, 80),
    "cellar-unlocks": (cellar_unlocks, -7, 81),
    "cellar-steps": (cellar_steps, -9, 82),
    "stub": (stub, -6, 83),
    "knock-far": (knock_far, -13, 84),
    "knock-once": (knocks(1), -7, 85),
    "knock-four": (knocks(4), -7, 86),
    "knock-five": (knocks(5), -7, 87),
    "knock-six": (knocks(6), -7, 88),
    "knock-unsure": (knocks(3, 0.62, True), -10, 89),
    "lid-opens": (lid_opens, -10, 90),
    "titter": (titter, -8, 91),
    "lid-falls": (lid_falls, -1.5, 92),
    "lid-falls-soft": (lid_falls_soft, -11, 93),
    "carry-stone": (carry_stone, -9, 94),
    "stone-down": (stone_down, -7, 95),
    "knock-lid": (knock_lid, -9, 96),
    "knock-back": (knock_back, -7, 97),
    "says-yes": (says_yes, -11, 98),
    "lid-lifts": (lid_lifts, -8, 99),
    "take-chisel": (take_chisel, -13, 100),
    "chisel-tries": (chisel_tries, -9, 101),
    "chisel": (chisel, -8, 102),
    "goes-down": (goes_down, -6, 103),
    "heel": (heel, -8, 104),
    "log-settles": (log_settles, -15, 105),
    "water-poured": (water_poured, -13, 106),
    "storm-loop": (storm, -9, 110),
    "leaves-far-loop": (leaves_far, -24, 111),
    "dog-walks": (dog_walks, -13, 112),
    "crank": (crank, -13, 113),
    "bell-once": (bell_once, -10, 114),
    "bell-far": (bell_far, -15, 115),
    "bell-three": (bell_three, -7, 116),
    "bell-hangs": (bell_hangs, -15, 117),
    "wire-snaps": (wire_snaps, -13, 118),
    "take-rose": (take_rose, -16, 119),
    "sack-falls": (sack_falls, -10, 120),
    "chalk": (chalk, -17, 121),
    "stone-grates": (stone_grates, -9, 122),
    "pipe-grates": (pipe_grates, -9, 123),
    "chair-carried": (chair_carried, -9, 124),
    "wind-drops": (wind_drops, -13, 125),
    "pushes": (pushes, -6, 126),
    "door-gives": (door_gives, -3, 127),
    "stone-falls-far": (stone_falls_far, -4, 128),
    "glass-breaks": (glass_breaks, -5, 129),
    "leaves-move": (leaves_move, -13, 130),
    "pipe-falls": (pipe_falls, -3, 131),
    "own-voice": (own_voice, -10, 132),
    "two-heels": (two_heels, -7, 133),
    "one-bolt-more": (one_bolt_more, -11, 134),
    "water-far-loop": (water_far, -22, 140),
    "rain-loop": (rain, -11, 141),
    "hill-loop": (hill, -19, 142),
    "river-in-loop": (river_in, -11, 143),
    "dog-pulls": (dog_pulls, -13, 144),
    "rope-tied": (rope_tied, -11, 145),
    "climb": (climb, -9, 146),
    "hill-breathes": (hill_breathes, -9, 147),
    "match": (match, -14, 148),
    "pebble": (pebble, -10, 149),
    "feet-behind": (feet_behind, -6, 150),
    "dog-barks": (dog_barks, -4, 151),
    "throw-stone": (throw_stone, -11, 152),
    "candle-set": (candle_set, -14, 153),
    "thread": (thread, -19, 154),
    "wax": (wax, -15, 155),
    "key-falls": (key_falls, -12, 156),
    "round-the-pit": (round_the_pit, -12, 157),
    "goes-round": (goes_round, -9, 158),
    "howl": (howl, -6, 159),
    "roar-far": (roar_far, -13, 160),
    "roar": (roar, -5, 161),
    "wave": (lake_comes, -3, 162),
    "into-water": (into_water, -8, 163),
    "barks-right": (barks_right, -7, 164),
    "barks-far": (barks_far, -8, 165),
    "hester-calls": (hester_calls, -11, 166),
    "sleeve-pulls": (sleeve_pulls, -12, 167),
    "wades": (wades, -8, 168),
    "falls-in": (falls_in, -5, 169),
    "washed-back": (washed_back, -6, 170),
    "wrong-hand": (wrong_hand, -6, 171),
    "haul": (haul, -9, 172),
    "haul-slips": (haul_slips, -8, 173),
    "nose": (nose, -10, 174),
    "knocks-below": (knocks_below, -12, 180),
    "bed-creaks": (bed_creaks, -13, 181),
    "blind-up": (blind_up, -9, 182),
    "ewer-lifted": (ewer_lifted, -14, 183),
    "fire-hisses": (fire_hisses, -8, 184),
    "her-door-locks": (her_door_locks, -9, 185),
    "three-bolts-below": (three_bolts_below, -9, 186),
    "puff": (puff, -17, 187),
    "argus-hoarse": (argus_hoarse, -11, 188),
    "door-past-her": (door_past_her, -12, 189),
    "stands-ajar": (stands_ajar, -9, 190),
    "door-on-bag": (door_on_bag, -6, 191),
    "bag-drags": (bag_drags, -7, 192),
    "leans-on-it": (leans_on_it, -5, 193),
    "take-pot": (take_pot, -13, 194),
    "bolt-greased": (bolt_greased, -5, 195),
    "her-steps-down": (her_steps_down, -8, 196),
    "bare-feet": (bare_feet, -13, 197),
    "feels-bolts": (feels_bolts, -15, 198),
    "carrier": (carrier, -12, 199),
    "cup-turned": (cup_turned, -13, 200),
    "sea-loop": (sea, -15, 210),
    "sea-turns": (sea_turns, -12, 211),
    "mist-gives": (mist_gives, -19, 212),
    "well": (well, -12, 213),
    "tail": (tail, -12, 214),
    "door-goes": (door_goes, -7, 215),
    "she-speaks": (she_speaks, -14, 216),
    "she-laughs": (she_laughs, -12, 217),
    "pin-out": (pin_out, -20, 218),
    "touch": (touch, -15, 219),
    "strikes-five": (strikes_five, -10, 220),
    "years-of-rain": (years_of_rain, -13, 221),
    "paper-strip": (paper_strip, -20, 222),
    "leaf-whole": (leaf_whole, -18, 223),
    "pen-down": (pen_down, -19, 224),
    "world-loop": (world_noise, -17, 230),
    "buzz-loop": (buzz, -23, 231),
    "last-wind-loop": (last_wind, -24, 232),
    "let-go": (let_go, -8, 233),
    "let-go-again": (let_go_again, -11, 234),
    "years-go": (years_go, -14, 235),
    "gnat": (gnat, -21, 236),
    "chains-break": (chains_break, -4, 237),
    "chains-far": (chains_far, -12, 238),
    "passage-falls": (passage_falls, -7, 239),
    "shelf-falls": (shelf_falls, -6, 240),
    "dog-falls": (dog_falls, -20, 241),
    "room-goes": (room_goes, -10, 242),
    "mortar-runs": (mortar_runs, -18, 243),
    "dead-bell": (dead_bell, -12, 244),
    "snip": (snip, -13, 245),
    "wire-out": (wire_out, -14, 246),
    "ring-off": (ring_off, -17, 247),
    "ring-on": (ring_on, -16, 248),
    "wire-on": (wire_on, -15, 249),
    "weight-slips": (weight_slips, -9, 250),
    "take-weight": (take_weight, -14, 251),
    "hangs-on": (hangs_on, -10, 252),
    "wipes": (wipes, -20, 253),
    "take-scissors": (take_scissors, -15, 254),
    "bell-off": (bell_off, -12, 255),
    "wheel-holds": (wheel_holds, -5, 256),
    "stone-loop": (stone_hum, -19, 257),
    "plain-loop": (plain, -20, 258),
    "morning-loop": (morning, -14, 259),
    "knock-stone": (knock_stone, -7, 260),
    "chair-creaks": (chair_creaks, -17, 261),
    "great-door": (great_door, -9, 262),
    "laughs-below": (laughs_below, -9, 263),
    "laughs-1": (laughs_1, -12, 264),
    "laughs-2": (laughs_2, -10, 265),
    "laughs-3": (laughs_3, -9, 266),
    "haze": (haze, -15, 267),
    "drifts": (drifts, -21, 268),
    "she-wakes": (she_wakes, -11, 269),
    "her-steps-by": (her_steps_by, -12, 270),
    "two-bells": (two_bells, -9, 271),
    "her-voice-far": (her_voice_far, -15, 272),
    "her-steps-up": (her_steps_up, -12, 273),
    "she-runs": (she_runs, -9, 274),
    "its-steps-up": (its_steps_up, -7, 275),
    "both-in-the-passage": (both_in_the_passage, -6, 276),
    "one-step-more": (one_step_more, -9, 277),
    "scream": (scream, -3, 278),
    "scream-soft": (scream_soft, -14, 279),
    "cup-stirs": (cup_stirs, -17, 280),
    "pads": (pads_come, -9, 281),
    "pads-round": (pads_round, -9, 282),
    "winds-clock": (winds_clock, -14, 283),
    "prop-lifted": (prop_lifted, -10, 284),
    "boards-out": (boards_out, -10, 285),
    "bolt-slow": (bolt_slow, -10, 286),
    "bolt-foot": (bolt_foot, -9, 287),
    "bolt-sticks": (bolt_sticks, -8, 288),
    "all-undone": (all_undone, -6, 289),
    "faints": (faints, -8, 290),
    "three-home": (three_home, -7, 291),
    "string": (string_undone, -17, 292),
    "takes-hammer": (takes_hammer, -15, 293),
    "takes-line": (takes_line, -17, 294),
    "hammers": (hammers, -8, 295),
    "ties-loops": (ties_loops, -14, 296),
    "ties-clock": (ties_clock, -13, 297),
    "cart-goes": (cart_goes, -11, 298),
    "line-strains": (line_strains, -10, 299),
    "chair-walks": (chair_walks, -8, 300),
    "finger-writes": (finger_writes, -16, 301),
    "knot-opens": (knot_opens, -15, 302),
    "spur-loop": (spur, -17, 303),
    "needles-loop": (needles, -20, 304),
    "stone-in-grass": (stone_in_grass, -12, 305),
    "pen-laid": (pen_laid, -17, 306),
    "lid-back": (lid_back, -10, 307),
    "leaf-torn": (leaf_torn, -13, 308),
    "key-half": (key_half, -13, 309),
    "takes-needle": (takes_needle, -18, 310),
    "key-down-stairs": (key_down_stairs, -10, 311),
    "goes-after": (goes_after, -11, 312),
    "needle-falls": (needle_falls, -14, 313),
    "cellar-opens": (cellar_opens, -9, 314),
    "chisel-flame": (chisel_flame, -9, 315),
    "talk-outside": (talk_outside, -15, 316),
    "prop-goes": (prop_goes, -4, 317),
    "prop-lies-down": (prop_lies_down, -11, 318),
    "pen-trails": (pen_trails, -15, 319),
    "old-door-opens": (old_door_opens, -8, 320),
    "house-falls": (house_falls, -3, 321),
    "house-falls-soft": (house_falls_soft, -11, 322),
}


def make(name):
    function, peak, seed = SOUNDS[name]
    x = function(np.random.default_rng(seed))
    x = x - np.mean(x, axis=-1, keepdims=True)
    x = x / np.max(np.abs(x)) * 10 ** (peak / 20)
    looping = name.endswith("-loop")
    if not looping:
        x = np.stack([fade(side, 0.001, 0.08) for side in x])
    folder = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else OUT
    folder.mkdir(parents=True, exist_ok=True)
    file = folder / f"{name}.wav"
    with wave.open(str(file), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((np.clip(x.T, -1, 1) * 32767).astype("<i2").tobytes())
    common = ["ffmpeg", "-v", "error", "-y", "-i", str(file), "-map_metadata", "-1"]
    subprocess.run([*common, "-c:a", "libopus", "-b:a", "72k", str(file.with_suffix(".ogg"))], check=True)
    subprocess.run([*common, "-c:a", "aac", "-b:a", "96k", str(file.with_suffix(".m4a"))], check=True)
    file.unlink()
    rms = 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9)
    seam = float(np.max(np.abs(x[:, 0] - x[:, -1]))) if looping else 0.0
    ends = float(np.max(np.abs(x[:, -1]))) if not looping else 0.0
    return f"{name:16} {x.shape[1] / RATE:5.1f} s  peak {peak:6.1f} dB  mean {rms:6.1f} dB  seam {seam:.4f}  end {ends:.4f}"


if __name__ == "__main__":
    with concurrent.futures.ProcessPoolExecutor(max_workers=6) as pool:
        for line in pool.map(make, sys.argv[2:] or SOUNDS):
            print(line)
