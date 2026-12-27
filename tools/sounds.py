"""Makes every sound of the study from nothing but arithmetic. No recordings are used.

Run with the Python that comes with Blender, because it has numpy:
  /Applications/Blender.app/Contents/Resources/5.2/python/bin/python3.13 -I tools/sounds.py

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


# name: (function, loudest peak in dB, seed)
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
        for line in pool.map(make, SOUNDS):
            print(line)
