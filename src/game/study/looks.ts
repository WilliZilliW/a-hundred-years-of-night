import type { Look, UniformValue } from '../../engine/view/picture';
import { AGE_ROWS, type Box, SHAPE_COLUMN } from './art';
import { depthOf, onWall, type Point3, placeBox, project, rangeOf } from './layout';
import { type Mood, PASSES } from './mood';
import type { State, Time } from './state';
import { glassPlate, paintedCanvas } from './textures';

/**
 * GLSL that every look shares. `lit` is the light of the room at this moment, in linear values
 * without an upper limit. Then come the things that move: flames, pendulum, steam and dust.
 */
const SHARED = `
const float SHAPE = ${SHAPE_COLUMN}.0;
uniform float uStill, uA, uA2, uB, uB2, uFire, uDust;
uniform float uFlameNear;
uniform vec4 uFlameA, uFlameB;
// The rectangle of the pendulum at rest, and where it hangs from with the angle of its swing.
uniform vec4 uPendulum;
uniform vec3 uPivot;
uniform float uHangNear;
uniform vec3 uSteamA, uSteamB, uSteamC, uDustColour;

vec3 open(vec4 stored) {
  vec3 c = stored.rgb * stored.rgb;
  return c / (1.0 - 0.985 * c);
}

vec2 stage(vec2 uv) { return vec2(uv.x, 1.0 - uv.y) * STAGE; }

// Where the picture is looked up. Near things move more than far ones, as if the head moved a little.
const vec2 REACH = vec2(10.0, 5.0);
// The step from the place that is seen behind the pendulum to the place that is seen on it.
vec2 apart;
vec2 seen(vec2 at) {
  // The left and right edges hold back only what goes sideways, and the others only what goes up and down.
  // An upright line then stays straight all the way to the bottom of the picture.
  vec2 most = uPan * REACH * smoothstep(vec2(0.0), vec2(120.0, 60.0), min(at, 1.0 - at) * STAGE) / STAGE;
  float near = texture2D(uPass6, at).r;
  apart = most * (uHangNear - near);
  return at + most * near;
}

// The pendulum is not in the pictures. The pass 'swing' holds it at rest, once for every light, side by side.
vec4 pendulum(vec2 p, float column) {
  return texture2D(uPass7, vec2(p.x + column * uPendulum.z, STAGE.y - p.y) / STAGE);
}

// The place on the pendulum that is seen here, and how much of it. It turns round its pivot like a real one.
vec3 hanging(vec2 uv) {
  if (uPendulum.z <= 0.0) return vec3(0.0);
  vec2 d = stage(uv + apart) - uPivot.xy;
  float s = sin(uPivot.z), c = cos(uPivot.z);
  vec2 p = vec2(c * d.x + s * d.y, c * d.y - s * d.x) + uPivot.xy - uPendulum.xy;
  if (p.x < 0.5 || p.y < 0.5 || p.x > uPendulum.z - 0.5 || p.y > uPendulum.w - 0.5) return vec3(0.0);
  return vec3(p, pendulum(p, SHAPE).r);
}

vec3 lit(vec2 uv) {
  vec3 c = open(texture2D(uPass0, uv)) * uStill;
  if (uA + uA2 > 0.001) c += open(texture2D(uPass1, uv)) * uA + open(texture2D(uPass2, uv)) * uA2;
  if (uB + uB2 > 0.001) c += open(texture2D(uPass3, uv)) * uB + open(texture2D(uPass4, uv)) * uB2;
  if (uFire > 0.001) c += open(texture2D(uPass5, uv)) * uFire;
  vec3 h = hanging(uv);
  if (h.z > 0.0) {
    vec3 brass = open(pendulum(h.xy, 0.0)) * uStill;
    if (uA + uA2 > 0.001) brass += open(pendulum(h.xy, 1.0)) * uA + open(pendulum(h.xy, 2.0)) * uA2;
    if (uB + uB2 > 0.001) brass += open(pendulum(h.xy, 3.0)) * uB + open(pendulum(h.xy, 4.0)) * uB2;
    if (uFire > 0.001) brass += open(pendulum(h.xy, 5.0)) * uFire;
    c = mix(c, brass, h.z);
  }
  return c;
}

// f: place of the wick, height in stage units, lean. Returns the flame, and its glow in the last value.
vec4 flame(vec2 uv, vec4 f) {
  if (f.z <= 0.5) return vec4(0.0);
  vec2 p = (stage(uv) - f.xy) / f.z * vec2(1.0, -1.0);
  vec2 q = p;
  q.x -= f.w * 0.16 * max(q.y, 0.0) * max(q.y, 0.0);
  float wide = 0.25 * pow(max(q.y + 0.1, 0.0), 0.55) * pow(max(1.0 - q.y, 0.0), 0.75);
  float body = smoothstep(wide, wide * 0.35, abs(q.x)) * step(-0.1, q.y) * step(q.y, 1.0);
  vec3 colour = mix(vec3(1.0, 0.42, 0.09), vec3(1.0, 0.82, 0.46), smoothstep(wide, 0.0, abs(q.x)) * smoothstep(1.05, 0.25, q.y));
  colour = mix(vec3(0.12, 0.16, 0.42), colour, smoothstep(-0.05, 0.22, q.y));
  float d = length((p - vec2(0.0, 0.4)) * vec2(1.0, 0.8));
  return vec4(colour * body, 0.32 * exp(-d * 1.7) + 0.09 * exp(-d * 0.42));
}

vec4 flames(vec2 at) {
  vec2 p = at + uPan * REACH * uFlameNear / STAGE;
  return flame(p, uFlameA) + flame(p, uFlameB);
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cloud(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float steam(vec2 uv, vec3 s) {
  if (s.z <= 0.0) return 0.0;
  vec2 p = (stage(uv) - s.xy) / s.z * vec2(1.0, -1.0);
  if (abs(p.x) > 1.6 || p.y < -0.05 || p.y > 3.2) return 0.0;
  p.x += (cloud(vec2(p.y * 0.8 - uTime * 0.3, s.x)) - 0.5) * p.y * 0.55;
  float body = exp(-p.x * p.x * 6.0 / (0.3 + p.y * 0.9)) * smoothstep(-0.05, 0.3, p.y) * smoothstep(3.0, 0.7, p.y);
  float wisps = cloud(vec2(p.x * 3.5, p.y * 1.7 - uTime * 0.9)) * cloud(vec2(p.x * 7.0 + 3.0, p.y * 3.1 - uTime * 1.3));
  return body * wisps * 0.55;
}

// Dust in the air. Slow, sparse, and never brighter than the light it hangs in.
float dust(vec2 uv) {
  float sum = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    vec2 p = stage(uv) / (210.0 - 50.0 * k) + vec2(uTime * (0.012 + 0.006 * k), -uTime * (0.02 - 0.005 * k)) + k * 17.0;
    vec2 cell = floor(p), f = fract(p) - 0.5;
    vec2 at = vec2(hash(cell + 1.0), hash(cell + 2.0)) - 0.5;
    at += 0.12 * vec2(sin(uTime * 0.3 + at.x * 30.0), cos(uTime * 0.23 + at.y * 30.0));
    float size = 0.006 + 0.006 * hash(cell + 3.0);
    sum += smoothstep(size, 0.0, length(f - at * 0.8)) * step(0.55, hash(cell + 4.0));
  }
  return sum;
}

float grey(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// Holds back the brightest places, so that a table right under a candle keeps its colour.
vec3 held(vec3 c) { return c / (1.0 + 0.4 * grey(c)); }
vec3 film(vec3 x) { return pow(clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0), vec3(0.4545)); }

vec3 air(vec2 uv, vec3 light) {
  if (uDust > 0.0) light += dust(uv) * uDust * uDustColour * (0.04 + light);
  light += (steam(uv, uSteamA) + steam(uv, uSteamB) + steam(uv, uSteamC)) * vec3(0.95, 0.97, 1.0);
  return light;
}
`;

const NOWHERE = [0, 0, 0, 0];
/** How far the pendulum swings to each side, in radians. The clock is narrow. */
const SWING = 0.078;
/** The pictures of the night are a little too bright as they are. */
const NIGHT = 0.74;

export class LightUniforms {
  private flames: { x: number; y: number; h: number }[] = [];
  /** The same measure as in the pictures of nearness. */
  private readonly flameNear = 1.3 / depthOf('room', placeBox('candleA')[0] as Point3);
  private pivot: [number, number] = [0, 0];
  private hangNear = 0;
  private view = 'room';
  private steam: number[][] = [];
  private time: Time = 'now';
  private swing = 0;
  private swings = true;

  constructor(
    private readonly mood: Mood,
    /** Where the pendulum hangs in a view, if it can be seen there. */
    private readonly hangs: (view: string, time: Time) => Box | undefined,
  ) {}

  /** The moving things are only drawn where they can be seen. */
  follow(state: State): void {
    this.mood.follow(state);
    const { view, variant, flags } = state;
    this.time = variant as Time;
    this.flames =
      view === 'room' && variant === 'now'
        ? (['candleA', 'candleB'] as const).map((id) => {
            const top = placeBox(id).slice(4);
            const middle = [0, 1].map((axis) => top.reduce((sum, p) => sum + (p[axis] ?? 0), 0) / 4);
            const [x, y] = project('room', [middle[0] ?? 0, middle[1] ?? 0, (top[0]?.[2] ?? 0) + 0.008]);
            return { x, y, h: 42 };
          })
        : [];
    this.steam =
      view === 'room' && variant === 'before'
        ? MUGS.map((mug) => {
            const [x, y] = project('room', mug);
            return [x, y, 42];
          })
        : [];
    this.swings = variant !== 'now' || !flags.bent || flags.ran;
    this.view = view;
    if (view === 'clock' || view === 'room') {
      const { u } = rangeOf('pendulum');
      const pivot = onWall('back', (u[0] + u[1]) / 2, 1.63, 0.2);
      this.pivot = project(view, pivot);
      this.hangNear = Math.min(1.3 / depthOf(view, pivot), 1);
    }
  }

  at(seconds: number): Record<string, UniformValue> {
    const light = this.mood.light(seconds);
    const flame = (i: number) => {
      const spot = this.flames[i];
      const { height, lean } = light.flames[i] ?? { height: 0, lean: 0 };
      return spot ? [spot.x, spot.y, spot.h * height, lean] : NOWHERE;
    };
    // One second to each side. When it stops, it runs out instead of freezing in the air.
    this.swing += ((this.swings ? 1 : 0) - this.swing) * 0.03;
    const strength = this.time === 'now' ? NIGHT : 1;
    return {
      uStill: light.still * strength,
      uA: light.a * strength,
      uA2: light.a2 * strength,
      uB: light.b * strength,
      uB2: light.b2 * strength,
      uFire: light.fire * strength,
      uFlameA: flame(0),
      uFlameB: flame(1),
      uFlameNear: this.flameNear,
      uPendulum: this.hangs(this.view, this.time) ?? NOWHERE,
      uHangNear: this.hangNear,
      uPivot: [...this.pivot, Math.sin(seconds * Math.PI) * this.swing * SWING],
      uSteamA: this.steam[0] ?? [0, 0, 0],
      uSteamB: this.steam[1] ?? [0, 0, 0],
      uSteamC: this.steam[2] ?? [0, 0, 0],
      uDust: { before: 0.5, now: 2.2, later: 0.35 }[this.time],
      uDustColour: { before: [1, 0.95, 0.8], now: [1, 0.7, 0.4], later: [1, 1, 1] }[this.time],
      // 0 before, 1 now, 2 later: the looks treat daylight and candlelight differently.
      uWhen: { before: 0, now: 1, later: 2 }[this.time],
    };
  }
}

/** The builders' tea. The same places as in `art/study/things.py`. */
const MUGS: Point3[] = [
  [-0.3, 1.15, 0.85],
  [0, 1.22, 0.85],
  [0.3, 1.12, 0.85],
];

const passes = [...PASSES, 'near', 'swing'];

/** The room as it was modelled: the light, the air, and nothing on top. */
export function bareLook(light: LightUniforms): Look {
  return {
    id: 'bare',
    name: 'No effect',
    passes,
    fragment: `${SHARED}
vec3 look(vec2 at) {
  vec2 uv = seen(at);
  vec3 c = air(uv, lit(uv));
  vec4 candles = flames(at);
  c += candles.rgb * 3.2 + candles.a * vec3(1.0, 0.5, 0.16) * 0.7;
  // Less than one step of brightness, so that the dark walls do not break into bands.
  return film(held(c)) + (hash(at * STAGE + fract(uTime)) - 0.5) / 255.0;
}`,
    uniforms: (seconds) => light.at(seconds),
  };
}

/** What both painted looks share: the room in oil colours, the ridges of the paint and the canvas under it. */
const PAINTED = `${SHARED}
uniform float uWhen;
vec3 oil(vec2 at, vec2 uv) {
  vec3 c = air(uv, lit(uv));
  vec4 candles = flames(at);
  c += candles.rgb * 2.6 + candles.a * vec3(1.0, 0.5, 0.16) * 0.8;
  c = film(held(c));
  // Brown ground shines through where the paint is thin.
  vec3 ground = vec3(0.078, 0.047, 0.027);
  c = c * (1.0 - ground) + ground * (1.0 - smoothstep(0.0, 0.5, grey(c)));
  // Shadows go to umber, lights to a warm yellow, as old oil does.
  return mix(c, c * vec3(1.06, 0.97, 0.82), 0.75);
}

vec3 ridges(vec3 c, vec2 at, vec2 uv, float v) {
  vec3 h = hanging(uv);
  float relief = mix(texture2D(uPass8, uv).r, pendulum(h.xy, SHAPE + 1.0).r, h.z) - 0.5;
  c *= 1.0 + relief * 0.85 + (texture2D(uExtra0, at * STAGE / 512.0).r - 0.5) * 0.2 * (1.0 - 0.6 * v);
  return c + pow(max(relief - 0.05, 0.0), 1.5) * (0.12 + 0.55 * v) * vec3(1.0, 0.95, 0.85);
}

float corners(vec2 at) { return 1.0 - 0.55 * smoothstep(0.32, 0.86, length((at - 0.5) * vec2(1.05, 1.0))); }
`;

/** A dark painting in an old varnish. The strokes themselves are in the files. */
export function oilLook(light: LightUniforms): Look {
  return {
    id: 'oil',
    name: 'Oil painting',
    passes: [...passes, 'relief'],
    extras: () => [paintedCanvas()],
    fragment: `${PAINTED}
vec3 look(vec2 at) {
  vec2 uv = seen(at);
  vec3 c = oil(at, uv);
  float v = grey(c);
  if (uWhen > 1.5) c = mix(vec3(grey(c)), c, 0.6) * vec3(0.96, 1.0, 0.97);
  c = ridges(c, at, uv, v);
  // The cracks of the years, and the dirt.
  float crack = texture2D(uExtra0, at * STAGE / 760.0 + 0.37).g;
  c *= 1.0 - crack * 0.17 * (0.35 + 0.65 * smoothstep(0.03, 0.3, v));
  c *= 0.95 + 0.1 * texture2D(uExtra0, at * 1.3).b;
  return c * corners(at);
}`,
    uniforms: (seconds) => light.at(seconds),
  };
}

/**
 * The same painting in three ages. Before it is not finished: canvas, drawing and first washes show round what
 * the painter cared for. Now it is whole. A hundred years later it is faded, cracked and flaking.
 */
export function ageingLook(light: LightUniforms): Look {
  return {
    id: 'ageing',
    name: 'Ageing painting',
    passes: [...passes, 'relief', ...AGE_ROWS],
    extras: () => [paintedCanvas()],
    fragment: `${PAINTED}
vec3 unfinished(vec3 c, float v, vec2 at, vec2 uv) {
  float cover = texture2D(uPass9, uv).r;
  float drawn = texture2D(uPass10, uv).r;
  float lift = texture2D(uPass11, uv).r - 0.5;
  float weave = texture2D(uExtra0, at * STAGE / 512.0).r - 0.5;
  float stain = texture2D(uExtra0, at * 1.1 + 0.2).b;
  // The canvas has been primed with a warm ground. Nothing of the room is lit here yet.
  vec3 cloth = vec3(0.60, 0.515, 0.395) * (0.9 + 0.2 * stain) * (1.0 + weave * 0.34);
  // The first brown wash only says where it is dark.
  float wash = smoothstep(0.02, 0.5, cover);
  vec3 dark = mix(vec3(0.34, 0.21, 0.12), vec3(0.98, 0.95, 0.9), smoothstep(0.06, 0.62, v + weave * 0.08));
  vec3 under = cloth * mix(vec3(1.0), dark, wash * 0.92);
  under = mix(under, vec3(0.15, 0.105, 0.08), clamp(drawn * (0.78 + weave * 0.7), 0.0, 1.0));
  float paint = smoothstep(0.5, 0.96, cover);
  under *= 1.0 + lift * 0.3 * wash;
  return mix(under, c * (1.0 + lift * 0.35), paint);
}

vec3 aged(vec3 c, vec2 at) {
  float left = texture2D(uPass9, at).r;
  float crack = texture2D(uPass10, at).r;
  float lift = texture2D(uPass11, at).r - 0.5;
  float weave = texture2D(uExtra0, at * STAGE / 512.0).r - 0.5;
  // The varnish has gone brown, more in some places than in others.
  float varnish = 0.35 + 0.65 * smoothstep(0.1, 0.9, 0.7 * cloud(at * vec2(3.2, 2.1) + 4.0) + 0.3 * cloud(at * vec2(8.0, 5.0)));
  // The colours have gone first, and the blacks are chalky. Only the red earth holds, and rust is painted with it.
  float red = smoothstep(0.42, 0.62, (c.r - c.b) / max(c.r, 0.02)) * smoothstep(0.03, 0.08, c.r);
  c = mix(vec3(grey(c)), c, mix(0.42, 1.25, red)) * mix(0.92, 1.12, red) + vec3(0.052, 0.047, 0.038);
  c *= mix(vec3(1.02, 1.0, 0.95), vec3(0.93, 0.80, 0.57), varnish);
  c *= 1.0 + lift * 0.9;
  c += max(lift, 0.0) * 0.12 * vec3(1.0, 0.96, 0.86) * (0.3 + grey(c));
  c = mix(c, c * 0.25 + vec3(0.012, 0.010, 0.008), crack * 0.8);
  // Where the paint is gone: the chalk ground, and here and there the bare cloth.
  float bare = smoothstep(0.42, 0.8, 0.7 * cloud(at * vec2(21.0, 12.0)) + 0.3 * cloud(at * vec2(47.0, 26.0)) + weave * 0.4);
  vec3 ground = mix(vec3(0.49, 0.445, 0.36), vec3(0.37, 0.31, 0.225), bare) * (1.0 + weave * (0.24 + 0.4 * bare));
  ground *= (1.0 + lift * 0.7) * (1.0 - 0.72 * crack);
  return mix(ground, c, left);
}

vec3 look(vec2 at) {
  vec2 uv = seen(at);
  vec3 c = oil(at, uv);
  float v = grey(c);
  if (uWhen > 1.5) return aged(ridges(c, at, uv, v), at) * corners(at);
  c = ridges(c, at, uv, v);
  if (uWhen < 0.5) c = unfinished(c, v, at, uv);
  return c * corners(at);
}`,
    uniforms: (seconds) => light.at(seconds),
  };
}

/** A photograph on a glass plate, a hundred years in a drawer. */
export function photographLook(light: LightUniforms): Look {
  return {
    id: 'photograph',
    name: 'Old photograph',
    passes,
    extras: () => [glassPlate()],
    fragment: `${SHARED}
uniform float uWhen;
// The plate sees blue light best and hardly sees red. Candles needed a long exposure.
float plate(vec3 c) {
  return uWhen > 0.5 && uWhen < 1.5 ? dot(c, vec3(0.42, 0.5, 0.3)) * 1.6 : dot(c, vec3(0.14, 0.46, 0.42));
}
vec3 look(vec2 at) {
  vec2 q = at - 0.5;
  float far = dot(q, q);
  vec2 uv = seen(at);
  // An old lens is sharp in the middle only.
  float soft = 0.4 + 11.0 * far * far * 4.0;
  vec2 d = vec2(soft) / STAGE;
  vec3 c = lit(uv) * 0.36;
  c += (lit(uv + d * vec2(1.0, 0.35)) + lit(uv - d * vec2(1.0, 0.35)) + lit(uv + d * vec2(-0.35, 1.0)) + lit(uv - d * vec2(-0.35, 1.0))) * 0.16;
  c = air(uv, c);
  vec4 candles = flames(at);
  c += candles.rgb * 4.0 + candles.a * vec3(1.0, 0.62, 0.3) * 1.3;

  float v = film(vec3(plate(c))).r;
  // Silver: deep blacks that have faded a little, and a long bright shoulder.
  v = mix(v, v * v * (3.0 - 2.0 * v), 0.35);
  vec4 marks = texture2D(uExtra0, at * STAGE / 1024.0);
  float moment = uCalm > 0.5 ? 0.0 : floor(uTime * 9.0);
  float grain = texture2D(uExtra0, at * STAGE / 1024.0 + vec2(hash(vec2(moment, 1.0)), hash(vec2(moment, 2.0)))).r;
  v += (grain - 0.5) * 0.17 * (0.35 + 0.65 * sqrt(max(v * (1.0 - v) * 4.0, 0.0)));
  v *= 1.0 - 1.0 * smoothstep(0.13, 0.64, far * 1.25);
  v += marks.g * 0.2 * (0.25 + v);
  v = 0.035 + 0.95 * clamp(v, 0.0, 1.0);

  vec3 tone = mix(vec3(0.052, 0.041, 0.036), vec3(0.44, 0.35, 0.27), smoothstep(0.0, 0.5, v));
  tone = mix(tone, vec3(0.95, 0.89, 0.77), smoothstep(0.38, 1.0, v));
  // The silver has come up at the edges, as a cold sheen.
  float stain = smoothstep(0.52, 0.75, marks.b + far * 0.9);
  tone = mix(tone, tone * vec3(0.86, 0.95, 1.04) + vec3(0.02, 0.026, 0.034), stain * 0.6 * (1.0 - v));
  return tone;
}`,
    uniforms: (seconds) => light.at(seconds),
  };
}
