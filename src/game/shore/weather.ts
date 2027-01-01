/** What the mist and the sea are doing, in stage units and from 0 to 1. */
export interface Mist {
  /** How thick it is in the whole room. */
  level: number;
  /** What it has taken: chair, mirror, shelf, hearth, cabinet, window, old door, table, side window. */
  gone: number[];
  /** What it leaves alone: clock, garden door, the dog on his rug, the dog at the door, two lights, a book. */
  stay: number[];
}
export interface Sea {
  /** 0 when it holds its breath. */
  swell: number;
  horizon: number;
}

export const NO_MIST: Mist = { level: 0, gone: Array(9).fill(0), stay: Array(6).fill(0) };

/** Goes on from one mist to another. Nothing in it is ever sudden. */
export function towards(from: Mist, to: Mist, seconds: number): Mist {
  const part = 1 - Math.exp(-seconds / 1.1);
  const ease = (a: number, b: number) => (Math.abs(b - a) < 0.002 ? b : a + (b - a) * part);
  return {
    level: ease(from.level, to.level),
    gone: to.gone.map((value, i) => ease(from.gone[i] ?? 0, value)),
    stay: to.stay.map((value, i) => ease(from.stay[i] ?? 0, value)),
  };
}

/**
 * The mist is painted over the room. Where each thing is, is in the lower half of the pass `swing`, in tiles that
 * `art/study/masks.py` has made. It takes them from the edges, in wisps, and it is thicker further away.
 */
export const MIST = `
uniform float uMist;
uniform vec3 uGoneA, uGoneB, uGoneC, uStayA, uStayB;
const vec2 TILE = vec2(480.0, 270.0);
vec3 tile(vec2 p, float k) {
  vec2 q = clamp(p / 4.0, vec2(1.0), TILE - 1.0) + vec2(mod(k, 4.0), floor(k / 4.0)) * TILE;
  return texture2D(uPass7, vec2(q.x, STAGE.y * 0.5 - q.y) / STAGE).rgb;
}
float most(vec3 v) { return max(v.x, max(v.y, v.z)); }

// How much of it lies over this place, and its colour.
vec4 mist(vec2 at, vec2 uv) {
  if (uMist <= 0.001) return vec4(0.0);
  vec2 p = stage(uv);
  float t = uTime;
  float slow = cloud(p / vec2(420.0, 230.0) + vec2(t * 0.035, t * 0.011));
  float quick = cloud(p / vec2(150.0, 84.0) - vec2(t * 0.05, -t * 0.02) + slow * 1.7);
  float wisp = 0.6 * slow + 0.4 * quick;
  // It is laid on with a broad brush, and the strokes lie across one another.
  float stroke = texture2D(uPass8, fract(uv * vec2(0.62, 0.55) + vec2(0.31, 0.04))).r - 0.5;
  float shred = 0.55 * cloud(p / vec2(92.0, 58.0) + vec2(t * 0.06, slow * 2.0)) + 0.45 * cloud(p / vec2(34.0, 22.0) - vec2(t * 0.05, 0.0) + quick);
  float gone = max(most(tile(p, 0.0) * uGoneA), max(most(tile(p, 1.0) * uGoneB), most(tile(p, 2.0) * uGoneC)));
  gone = smoothstep(0.26, 0.8, gone * 1.18 + (shred - 0.5) * 0.62 + stroke * 0.5) * (0.9 + 0.1 * smoothstep(0.3, 0.6, wisp));
  float stay = max(most(tile(p, 3.0) * uStayA), most(tile(p, 4.0) * uStayB));
  float far = 1.0 - texture2D(uPass6, uv).r;
  float low = smoothstep(0.35, 1.0, p.y / STAGE.y);
  float all = uMist * (0.62 + 0.3 * far + 0.14 * low) + (wisp - 0.5) * 0.5 * uMist * (1.6 - uMist);
  float cover = clamp(max(all * (1.0 - 0.86 * stay), gone * (1.0 - stay)), 0.0, 1.0);
  cover = smoothstep(0.0, 1.0, cover * 0.55 + cover * cover * 0.45);
  // Darker under the ceiling and in the folds, and the candles shine into it for as long as there are any.
  float bright = mix(0.27, 0.64, uMist) * (0.68 + 0.5 * wisp + 0.16 * low + 0.14 * (shred - 0.5)) * (1.0 + stroke * 0.55);
  vec3 colour = bright * mix(vec3(0.9, 0.92, 0.9), vec3(0.93, 0.985, 1.0), uMist);
  float lamp = uA * exp(-length(p - uFlameA.xy) / 300.0) * step(1.0, uFlameA.z) + uB * exp(-length(p - uFlameB.xy) / 300.0) * step(1.0, uFlameB.z);
  float coals = uFire * exp(-length(p - uHearth.xy) / 420.0) * step(1.0, uHearth.z);
  return vec4(colour + vec3(0.34, 0.17, 0.055) * lamp + vec3(0.3, 0.1, 0.02) * coals, cover);
}
`;

/** The sea breathes: a long swell that comes in and goes back. The picture itself is moved, so it stays a painting. */
export const SEA = `
uniform vec2 uSea;
// The water, and not what stands before it.
float water(vec2 uv) {
  float down = (stage(uv).y - uSea.y) / (STAGE.y - uSea.y);
  return smoothstep(0.004, 0.03, down) * (1.0 - smoothstep(0.34, 0.4, down)) * (1.0 - smoothstep(0.19, 0.25, texture2D(uPass6, uv).r));
}
vec2 swell(vec2 uv) {
  if (uSea.y <= 0.0) return uv;
  vec2 p = stage(uv);
  float down = max((p.y - uSea.y) / (STAGE.y - uSea.y), 0.002);
  // The same step is longer the nearer it is.
  float away = 1.0 / (down + 0.03), x = (p.x - 960.0) * away / 900.0;
  float wave = sin(away * 1.15 + uTime * 0.85 + 1.3 * sin(x * 0.35 + uTime * 0.13));
  float ripple = sin(away * 3.7 + uTime * 1.5 + x * 0.9) * 0.35;
  float breath = sin(uTime * 0.78) * smoothstep(0.1, 0.36, down) * 1.6;
  float by = (wave + ripple + breath) * (1.2 + 16.0 * down) * water(uv) * uSea.x;
  return vec2(uv.x + 0.25 * by * sin(x + uTime * 0.4) / STAGE.x, uv.y + by / STAGE.y);
}
// The light of the round thing in the sky, broken on the water.
vec3 glints(vec2 uv, vec3 c) {
  if (uSea.y <= 0.0) return c;
  vec2 p = stage(uv);
  float down = max((p.y - uSea.y) / (STAGE.y - uSea.y), 0.002), away = 1.0 / (down + 0.03);
  float spark = cloud(vec2((p.x - 960.0) * away / 150.0, away * 5.0 + uTime * 1.1)) * cloud(vec2((p.x - 960.0) * away / 60.0 + 7.0, away * 9.0 - uTime * 0.8));
  float v = dot(c, vec3(0.3333));
  return c * (1.0 + (smoothstep(0.3, 0.75, spark) - 0.16) * 0.75 * water(uv) * smoothstep(0.1, 0.6, v) * uSea.x);
}
`;
