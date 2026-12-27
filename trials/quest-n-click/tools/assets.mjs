/**
 * Puts the pictures and sounds where the tool looks for them, and writes `game/assets.gen.json`.
 *
 *     node tools/assets.mjs
 *
 * This replaces the tool's own `quest-n-click assets`. That one crops every piece to its visible part and shrinks
 * it to 420 pixels, and our pieces have to stay exactly as large as the hole that they cover.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sounds = resolve(here, '../../public/sounds');
const out = resolve(here, 'public/assets');
const RATE = 48000;
const SECONDS = 48;

/** The loops, their lengths in our game, and how much they are stretched to fit 48 seconds. Left out: as they are. */
const LENGTH = { wind: 24, clock: 2, summer: 22, 'clock-far': 2, breath: 14, fire: 17, presence: 18 };
const FITTED = { summer: 24, breath: 16, fire: 16, presence: 16 };

/** The tool only turns a stem on and off, so the loudness of our game is baked in. */
const MUSIC = {
  wind: { of: { wind: 0.8 }, channels: 2 },
  fire: { of: { fire: 0.8 }, channels: 2 },
  presence: { of: { presence: 0.85 }, channels: 2 },
  clock: { of: { clock: 0.6 }, channels: 1 },
  'clock-near': { of: { clock: 0.9 }, channels: 1 },
  breath: { of: { breath: 0.35 }, channels: 1 },
  'breath-near': { of: { breath: 1 }, channels: 1 },
  // For browsers that do not mix, and for the two times that never change.
  tonight: { of: { wind: 0.8, fire: 0.8, clock: 0.6 }, channels: 2 },
  noon: { of: { summer: 1, 'clock-far': 0.5 }, channels: 2 },
  grey: { of: { clock: 0.9 }, channels: 2 },
};

function ffmpeg(args, input) {
  const run = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { input, maxBuffer: 2 ** 28 });
  if (run.status !== 0) throw new Error(run.stderr.toString());
  return run.stdout;
}

/** A loop repeated for a little over 48 seconds. */
function samples(name, channels) {
  const tempo = LENGTH[name] / (FITTED[name] ?? LENGTH[name]);
  const raw = ffmpeg([
    ...['-stream_loop', '-1', '-i', resolve(sounds, `${name}-loop.ogg`)],
    ...['-af', tempo === 1 ? 'anull' : `atempo=${tempo}`, '-t', String(SECONDS + 1)],
    ...['-ac', String(channels), '-ar', String(RATE), '-f', 'f32le', '-'],
  ]);
  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
}

function music(name) {
  const { of, channels } = MUSIC[name];
  const length = SECONDS * RATE * channels;
  const mix = new Float32Array(length);
  const seam = 0.05 * RATE * channels;
  for (const [loop, gain] of Object.entries(of)) {
    const x = samples(loop, channels);
    for (let i = 0; i < length; i++) {
      // What comes after the end fades into the beginning, so that the seam can not be heard.
      const t = Math.min(1, i / seam);
      mix[i] += gain * (t < 1 ? x[i] * Math.sqrt(t) + x[i + length] * Math.sqrt(1 - t) : x[i]);
    }
  }
  const peak = mix.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  if (peak > 1) throw new Error(`${name} is too loud: ${peak.toFixed(2)}`);
  ffmpeg(
    [
      ...['-f', 'f32le', '-ar', String(RATE), '-ac', String(channels), '-i', '-'],
      ...['-c:a', 'libmp3lame', '-b:a', channels === 2 ? '112k' : '64k', resolve(out, `audio/music/${name}.mp3`)],
    ],
    Buffer.from(mix.buffer),
  );
}

/** Width and height from the head of a WebP file. */
function size(file) {
  const b = readFileSync(file);
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  const bits = b.readUInt32LE(21);
  return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
}

for (const folder of ['img', 'audio']) rmSync(resolve(out, folder), { recursive: true, force: true });
for (const folder of ['img', 'audio/music', 'audio/sfx']) mkdirSync(resolve(out, folder), { recursive: true });

const art = resolve(here, 'game/art');
{
  // The title shows the room as the night begins, and the picture alone has the clock at its mark.
  const at = JSON.parse(readFileSync(resolve(art, 'places.json'), 'utf8'))['room-now'].parts['dial-tenPastTwo'];
  const dial = resolve(art, 'room-now/dial-tenPastTwo.webp');
  const [x, y] = [Math.round(at.x * 3 - size(dial)[0] / 2), Math.round((at.y - at.h) * 3)];
  const raw = ffmpeg([
    ...['-i', resolve(art, 'decor/room-now.webp'), '-i', dial],
    ...['-filter_complex', `[0][1]overlay=${x}:${y}`, '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'],
  ]);
  const cwebp = spawnSync('cwebp', ['-quiet', '-q', '88', '-o', resolve(art, 'screen/title.webp'), '--', '-'], { input: raw });
  if (cwebp.status !== 0) throw new Error(cwebp.stderr.toString());
}
const images = {};
for (const folder of readdirSync(art, { withFileTypes: true }).filter((e) => e.isDirectory()))
  for (const file of readdirSync(resolve(art, folder.name)).filter((f) => f.endsWith('.webp')))
    images[`${folder.name}/${file.slice(0, -5)}`] = size(resolve(art, folder.name, file));
for (const id of Object.keys(images)) {
  mkdirSync(dirname(resolve(out, `img/${id}.webp`)), { recursive: true });
  cpSync(resolve(art, `${id}.webp`), resolve(out, `img/${id}.webp`));
}

const effects = readdirSync(sounds)
  .filter((f) => f.endsWith('.ogg') && !f.endsWith('-loop.ogg'))
  .map((f) => f.slice(0, -4));
for (const name of effects)
  ffmpeg(['-i', resolve(sounds, `${name}.ogg`), '-c:a', 'libmp3lame', '-b:a', '128k', resolve(out, `audio/sfx/${name}.mp3`)]);
for (const name of Object.keys(MUSIC)) music(name);

const listed = (kind, names) => Object.fromEntries(names.sort().map((n) => [n, `${kind}/${n}.mp3`]));
const manifest = {
  images: Object.fromEntries(Object.entries(images).sort(([a], [b]) => (a < b ? -1 : 1))),
  audio: { music: listed('music', ['tonight', 'noon', 'grey']), sfx: listed('sfx', effects), voices: {} },
  videos: {},
};
writeFileSync(resolve(here, 'game/assets.gen.json'), `${JSON.stringify(manifest, null, 1)}\n`);

const weight = (folder) =>
  readdirSync(resolve(out, folder), { recursive: true })
    .map((f) => resolve(out, folder, f))
    .filter((f) => existsSync(f) && statSync(f).isFile())
    .reduce((sum, f) => sum + statSync(f).size, 0) / 1e6;
console.log(`${Object.keys(images).length} pictures, ${weight('img').toFixed(1)} MB`);
console.log(`${effects.length} effects and ${Object.keys(MUSIC).length} loops, ${weight('audio').toFixed(1)} MB`);
