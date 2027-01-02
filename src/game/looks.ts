import type { Look, UniformValue } from '../engine/view/picture';
import { type Mood, PASSES } from './mood';
import { type Box, SHAPE_COLUMN } from './room-art';
import { MIST, type Mist, NO_MIST, SEA, type Sea, towards } from './shore/weather';
import { byDay, paintedTime, roomOf, type State, type Time } from './state';
import { paintedCanvas } from './textures';

/**
 * GLSL for the light of the room. `lit` is the light of the room at this moment, in linear values
 * without an upper limit. Then come the things that move: flames, pendulum, steam and dust.
 */
const SHARED = `
const float SHAPE = ${SHAPE_COLUMN}.0;
uniform float uStill, uA, uA2, uB, uB2, uFire, uDust;
uniform float uFlameNear;
uniform vec4 uFlameA, uFlameB;
// An open fire: the middle of its foot, its width and its height.
uniform vec4 uHearth;
uniform float uHearthNear;
// The rectangle of the pendulum at rest, and where it hangs from with the angle of its swing.
uniform vec4 uPendulum;
uniform vec3 uPivot;
uniform float uHangNear;
uniform vec3 uSteamA, uSteamB, uSteamC, uDustColour;
uniform float uRain;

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

// Tongues of fire that climb and tear off. Each has a life of its own, so all together are always about as bright.
vec3 hearth(vec2 at) {
  if (uHearth.z <= 0.0 || uFire <= 0.001) return vec3(0.0);
  vec2 p = (stage(at + uPan * REACH * uHearthNear / STAGE) - uHearth.xy) / uHearth.zw * vec2(1.0, -1.0);
  if (abs(p.x) > 0.8 || p.y < -0.1 || p.y > 1.25) return vec3(0.0);
  float t = uTime * 0.9;
  float heat = 0.0;
  for (int i = 0; i < 6; i++) {
    float k = float(i);
    float from = (k - 2.5) * 0.15 + 0.03 * sin(k * 2.4);
    float tall = (0.35 + 0.75 * cloud(vec2(k * 7.3 + 1.0, t * 0.75))) * (1.0 - 2.0 * from * from);
    float y = p.y / tall;
    if (y > 1.0) continue;
    float lean = (cloud(vec2(k * 3.7, p.y * 1.7 - t * 1.25)) - 0.5) * 0.5 * p.y - from * 0.45 * p.y;
    float wide = 0.25 * pow(max(y + 0.15, 0.0), 0.4) * pow(1.0 - y, 1.1);
    heat += smoothstep(wide, 0.0, abs(p.x - from - lean)) * (1.0 - 0.5 * y);
  }
  heat *= smoothstep(-0.05, 0.16, p.y) * (0.5 + 0.75 * cloud(vec2(p.x * 11.0, p.y * 5.0 - t * 3.0)));
  vec3 colour = mix(vec3(0.8, 0.13, 0.015), vec3(1.0, 0.4, 0.07), smoothstep(0.05, 0.5, heat));
  colour = mix(colour, vec3(1.0, 0.68, 0.25), smoothstep(0.45, 1.3, heat));
  return colour * min(heat, 1.3) * (0.55 + 0.45 * uFire);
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

// Rain, in three sheets one behind another. Each drop is a short stroke, as a painter would put it.
float rain(vec2 uv) {
  float sum = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    vec2 p = stage(uv);
    p.x += p.y * 0.17 + k * 311.0;
    vec2 size = vec2(46.0 - 12.0 * k, 330.0 - 80.0 * k);
    p /= size;
    float column = floor(p.x);
    p.y -= uTime * (3.4 - 0.5 * k) * (0.85 + 0.3 * hash(vec2(column, k)));
    p.y += hash(vec2(column, k + 5.0)) * 9.0;
    vec2 cell = vec2(column, floor(p.y)), f = fract(p);
    float across = abs(f.x - 0.2 - 0.6 * hash(cell + k)) * size.x;
    float stroke = 0.16 + 0.16 * hash(cell + 3.0);
    sum += smoothstep(1.5, 0.3, across) * smoothstep(0.0, 0.05, f.y) * smoothstep(stroke, stroke - 0.1, f.y) * step(0.35, hash(cell + 9.0)) * (1.0 - 0.24 * k);
  }
  return sum;
}

float grey(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// Holds back the brightest places, so that a table right under a candle keeps its colour.
vec3 held(vec3 c) { return c / (1.0 + 0.4 * grey(c)); }
vec3 film(vec3 x) { return pow(clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0), vec3(0.4545)); }

vec3 air(vec2 uv, vec3 light) {
  if (uDust > 0.0) light += dust(uv) * uDust * uDustColour * (0.04 + light);
  // It takes its light from what is behind it, and is never brighter than the sky.
  if (uRain > 0.0) light = light * (1.0 - 0.1 * uRain) + rain(uv) * uRain * (0.03 + 0.4 * light) * vec3(0.9, 0.97, 1.0);
  light += (steam(uv, uSteamA) + steam(uv, uSteamB) + steam(uv, uSteamC)) * vec3(0.95, 0.97, 1.0);
  return light;
}
`;

const NOWHERE = [0, 0, 0, 0];
const NO_SEA: Sea = { swell: 0, horizon: 0 };
/** How far the pendulum swings to each side, in radians. The clock is narrow. */
const SWING = 0.078;
/** The pictures of the night are a little too bright as they are. */
const NIGHT = 0.74;

/** What moves in one view of a room, in stage units. */
export interface Moving {
  /** The wicks of the candles, and the height of their flames. */
  flames?: { x: number; y: number; h: number }[];
  /** The same measure as in the pictures of nearness. */
  flameNear?: number;
  hearth?: [x: number, y: number, w: number, h: number];
  hearthNear?: number;
  steam?: [x: number, y: number, size: number][];
  /** How hard it rains, from 0 to 1. */
  rain?: number;
  mist?: Mist;
  sea?: Sea;
  pendulum?: { at: Box; pivot: [number, number]; near: number; swings: boolean };
}

export class LightUniforms {
  private moving: Moving = {};
  private time: Time = 'now';
  private dust = true;
  private swing = 0;
  private mist = NO_MIST;
  private swell = 0;
  private place = '';
  private seconds = 0;
  private shore = false;
  private run = false;
  private stone = false;
  private morning = false;
  /** How old the painting has got while the years run, from 0 to 1, and how old it ought to be. */
  private age = 0;
  private aged = 0;

  constructor(
    private readonly mood: Mood,
    private readonly movingIn: (state: State) => Moving,
  ) {}

  /** The moving things are only drawn where they can be seen. */
  follow(state: State, soft = false): void {
    this.mood.follow(state, soft);
    this.time = paintedTime(state);
    // Not a grain of it moves in the great cellar, and under the hill the air is wet. In the other house there is none.
    this.dust =
      !['cellar', 'ravine', 'shore'].includes(roomOf(state.view)) &&
      !['ruin', 'ruinafter', 'first', 'page'].includes(state.view);
    this.morning = byDay(state.view);
    this.stone = roomOf(state.view) === 'other' && !this.morning;
    this.moving = this.movingIn(state);
    const { mist = NO_MIST, sea = NO_SEA } = this.moving;
    // In another place it has been like that for a while.
    if (state.view !== this.place) {
      this.mist = mist;
      this.swell = sea.swell;
    }
    this.place = state.view;
    this.shore = roomOf(state.view) === 'shore';
    const run = roomOf(state.view) === 'run';
    this.aged = run ? Math.min(state.flags.years / 11, 1) : this.time === 'later' ? 1 : 0;
    if (!run || !this.run) this.age = this.aged;
    this.run = run;
  }

  at(seconds: number): Record<string, UniformValue> {
    const light = this.mood.light(seconds);
    const { flames = [], steam = [], hearth, pendulum, mist = NO_MIST, sea = NO_SEA } = this.moving;
    const passed = Math.min(Math.max(seconds - this.seconds, 0), 0.1);
    this.seconds = seconds;
    this.mist = towards(this.mist, mist, passed);
    this.swell += (sea.swell - this.swell) * (1 - Math.exp(-passed / 0.9));
    this.age += (this.aged - this.age) * (1 - Math.exp(-passed / 1.2));
    const { level, gone, stay } = this.mist;
    const flame = (i: number) => {
      const spot = flames[i];
      const { height, lean } = light.flames[i] ?? { height: 0, lean: 0 };
      return spot ? [spot.x, spot.y, spot.h * height, lean] : NOWHERE;
    };
    // One second to each side. When it stops, it runs out instead of freezing in the air.
    this.swing += ((pendulum?.swings ? 1 : 0) - this.swing) * 0.03;
    const strength =
      this.time === 'now' && !this.shore && !this.run && !this.stone && !this.morning ? NIGHT : 1;
    return {
      uStill: light.still * strength,
      uA: light.a * strength,
      uA2: light.a2 * strength,
      uB: light.b * strength,
      uB2: light.b2 * strength,
      uFire: light.fire * strength,
      uFlameA: flame(0),
      uFlameB: flame(1),
      uFlameNear: this.moving.flameNear ?? 0,
      uHearth: hearth ?? NOWHERE,
      uHearthNear: this.moving.hearthNear ?? 0,
      uPendulum: pendulum?.at ?? NOWHERE,
      uHangNear: pendulum?.near ?? 0,
      uPivot: [...(pendulum?.pivot ?? [0, 0]), Math.sin(seconds * Math.PI) * this.swing * SWING],
      uSteamA: steam[0] ?? [0, 0, 0],
      uSteamB: steam[1] ?? [0, 0, 0],
      uSteamC: steam[2] ?? [0, 0, 0],
      uRain: this.moving.rain ?? 0,
      uMist: level,
      uGoneA: gone.slice(0, 3),
      uGoneB: gone.slice(3, 6),
      uGoneC: gone.slice(6, 9),
      uStayA: stay.slice(0, 3),
      uStayB: stay.slice(3, 6),
      uSea: [this.swell, sea.horizon],
      uDust:
        !this.dust || this.stone
          ? 0
          : this.run
            ? 0.5 + 0.8 * this.age
            : { before: 0.5, now: 2.2, later: 0.35 }[this.time],
      uDustColour:
        this.run || this.morning
          ? [1, 0.95, 0.85]
          : { before: [1, 0.95, 0.8], now: [1, 0.7, 0.4], later: [1, 1, 1] }[this.time],
      // 0 before, 1 now, 2 later: the painting has another age in each.
      uWhen: { before: 0, now: 1, later: 2 }[this.time],
      uAge: this.age,
      // How much the oil has yellowed: 1 for an old painting, 0 for one that is still wet. The light of the shore is cold.
      uBrown:
        this.shore || this.run || this.stone
          ? 0.3
          : this.morning
            ? 0.7
            : { before: 0.12, now: 1, later: 1 }[this.time],
    };
  }
}

const passes = [...PASSES, 'near', 'swing'];

/** The room in oil colours, the ridges of the paint and the canvas under it. The strokes themselves are in the files. */
const PAINTED = `${SHARED}${MIST}${SEA}
uniform float uWhen, uAge, uBrown;
vec3 oil(vec2 at, vec2 uv) {
  float brown = uBrown;
  vec3 c = air(uv, lit(uv));
  vec4 candles = flames(at);
  c += candles.rgb * 2.6 + candles.a * vec3(1.0, 0.5, 0.16) * 0.8 + hearth(at);
  c = film(held(c));
  // Brown ground shines through where the paint is thin.
  vec3 ground = vec3(0.078, 0.047, 0.027) * (0.3 + 0.7 * brown);
  c = c * (1.0 - ground) + ground * (1.0 - smoothstep(0.0, 0.5, grey(c)));
  // Shadows go to umber, lights to a warm yellow, as old oil does.
  return mix(c, c * vec3(1.06, 0.97, 0.82), 0.75 * brown);
}

vec3 ridges(vec3 c, vec2 at, vec2 uv, float v) {
  vec3 h = hanging(uv);
  float relief = mix(texture2D(uPass8, uv).r, pendulum(h.xy, SHAPE + 1.0).r, h.z) - 0.5;
  c *= 1.0 + relief * 0.85 + (texture2D(uExtra0, at * STAGE / 512.0).r - 0.5) * 0.2 * (1.0 - 0.6 * v);
  return c + pow(max(relief - 0.05, 0.0), 1.5) * (0.12 + 0.55 * v) * vec3(1.0, 0.95, 0.85);
}

// The cracks of the years.
vec3 cracked(vec3 c, vec2 at, float v) {
  float crack = texture2D(uExtra0, at * STAGE / 760.0 + 0.37).g;
  return c * (1.0 - crack * 0.17 * uAge * (0.35 + 0.65 * smoothstep(0.03, 0.3, v)));
}

vec3 dirty(vec3 c, vec2 at) { return c * (0.95 + 0.1 * texture2D(uExtra0, at * 1.3).b); }

float corners(vec2 at) { return 1.0 - 0.55 * smoothstep(0.32, 0.86, length((at - 0.5) * vec2(1.05, 1.0))); }
`;

/**
 * An oil painting whose age tells the time, quietly. Before it has just been painted: clean colours and a wet shine
 * on the ridges. Now it is dry and whole. A hundred years later the colours have faded and it has fine cracks.
 */
export function oilLook(light: LightUniforms): Look {
  return {
    id: 'oil',
    name: 'Oil painting',
    passes: [...passes, 'relief'],
    extras: () => [paintedCanvas()],
    fragment: `${PAINTED}
vec3 wet(vec3 c, vec2 at, vec2 uv) {
  float v = grey(c);
  // Nothing has sunk in or gone dull yet.
  c = mix(vec3(v), c, 1.25) * 1.07;
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.3);
  // The room where it was painted is mirrored in the wet paint, and moves a little when the head does.
  float shine = smoothstep(0.35, 0.75, cloud(at * vec2(2.6, 1.9) + uPan * 0.35 + 7.0));
  float ridge = texture2D(uPass8, uv).r - 0.5;
  float glint = smoothstep(0.05, 0.2, ridge) * (0.3 + 0.7 * shine);
  c += glint * (0.05 + 0.24 * v) * vec3(0.95, 0.98, 1.0);
  return c + shine * 0.03;
}

vec3 look(vec2 at) {
  vec2 uv = swell(seen(at));
  bool fresh = uWhen < 0.5;
  vec3 c = glints(uv, oil(at, uv));
  float v = grey(c);
  if (uAge > 0.0) c = mix(vec3(v), c, 1.0 - 0.4 * uAge) * mix(vec3(1.0), vec3(0.96, 1.0, 0.97), uAge);
  c = ridges(c, at, uv, v);
  if (uAge > 0.0) c = cracked(c, at, v);
  // The mist has been painted on last, with a broad brush, and only the canvas comes through it.
  vec4 over = mist(at, uv);
  if (over.a > 0.0) {
    float weave = (texture2D(uExtra0, at * STAGE / 512.0).r - 0.5) * 0.16 + (texture2D(uPass8, uv).r - 0.5) * 0.3 * (1.0 - over.a);
    c = mix(c, over.rgb * (1.0 + weave), over.a);
  }
  c = fresh ? wet(c, at, uv) : dirty(c, at);
  return c * corners(at);
}`,
    uniforms: (seconds) => light.at(seconds),
  };
}
