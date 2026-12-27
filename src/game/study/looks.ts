import type { Look, UniformValue } from '../../engine/view/picture';
import { depthOf, onWall, type Point3, placeBox, project, rangeOf } from './layout';
import { type Mood, PASSES } from './mood';
import type { State, Time } from './state';
import { glassPlate, paintedCanvas, roughPaper, strokes } from './textures';

/**
 * GLSL that every look shares. `lit` is the light of the room at this moment, in linear values
 * without an upper limit. Then come the things that move: flames, pendulum, steam and dust.
 */
const SHARED = `
uniform float uStill, uA, uA2, uB, uB2, uFire, uSwing, uDust;
uniform float uFlameNear;
uniform vec4 uFlameA, uFlameB, uPendulum;
uniform vec3 uSteamA, uSteamB, uSteamC, uDustColour;

vec3 open(vec4 stored) {
  vec3 c = stored.rgb * stored.rgb;
  return c / (1.0 - 0.985 * c);
}

vec2 stage(vec2 uv) { return vec2(uv.x, 1.0 - uv.y) * STAGE; }

// Where the picture is looked up. Near things move more than far ones, as if the head moved a little.
const vec2 REACH = vec2(10.0, 5.0);
vec2 seen(vec2 at) {
  vec2 e = min(at, 1.0 - at) * STAGE;
  float held = smoothstep(0.0, 60.0, min(e.x, e.y));
  return at + uPan * REACH * texture2D(uPass7, at).r * held / STAGE;
}

// The pendulum is part of the picture. Only the strip that it hangs in is pushed to and fro.
vec2 swung(vec2 uv) {
  if (uPendulum.w <= 0.0) return uv;
  vec2 p = stage(uv);
  float down = (p.y - uPendulum.y) / uPendulum.z;
  float near = 1.0 - smoothstep(0.45, 1.0, abs(p.x - uPendulum.x) / uPendulum.w);
  if (down < 0.0 || down > 1.35) return uv;
  uv.x -= uSwing * down * near * uPendulum.w * 0.42 / STAGE.x;
  return uv;
}

vec3 lit(vec2 uv) {
  vec3 c = open(texture2D(uPass0, uv)) * uStill;
  if (uA + uA2 > 0.001) c += open(texture2D(uPass1, uv)) * uA + open(texture2D(uPass2, uv)) * uA2;
  if (uB + uB2 > 0.001) c += open(texture2D(uPass3, uv)) * uB + open(texture2D(uPass4, uv)) * uB2;
  if (uFire > 0.001) c += open(texture2D(uPass5, uv)) * uFire;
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
/** The pictures of the night are a little too bright as they are. */
const NIGHT = 0.74;

export class LightUniforms {
  private flames: { x: number; y: number; h: number }[] = [];
  /** The same measure as in the pictures of nearness. */
  private readonly flameNear = 1.3 / depthOf('room', placeBox('candleA')[0] as Point3);
  private pendulum = NOWHERE;
  private steam: number[][] = [];
  private time: Time = 'now';
  private swing = 0;
  private swings = true;

  constructor(private readonly mood: Mood) {}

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
    if ((view === 'clock' || view === 'room') && variant !== 'before') {
      const { u, z } = rangeOf('pendulum');
      const middle = (u[0] + u[1]) / 2;
      const [x, y] = project(view, onWall('back', middle, 1.63, 0.2));
      const [, low] = project(view, onWall('back', middle, 0.975, 0.2));
      const [side] = project(view, onWall('back', middle + 0.1, z[0], 0.2));
      this.pendulum = [x, y, low - y, side - x];
    } else this.pendulum = NOWHERE;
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
      uPendulum: this.pendulum,
      uSwing: Math.sin(seconds * Math.PI) * this.swing,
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

const passes = [...PASSES, 'extra', 'near'];

/** The room as it was modelled: the light, the air, and nothing on top. */
export function bareLook(light: LightUniforms): Look {
  return {
    id: 'bare',
    name: 'No effect',
    passes,
    fragment: `${SHARED}
vec3 look(vec2 at) {
  vec2 here = seen(at);
  vec2 uv = swung(here);
  vec3 c = air(uv, lit(uv));
  vec4 candles = flames(at);
  c += candles.rgb * 3.2 + candles.a * vec3(1.0, 0.5, 0.16) * 0.7;
  // Less than one step of brightness, so that the dark walls do not break into bands.
  return film(held(c)) + (hash(at * STAGE + fract(uTime)) - 0.5) / 255.0;
}`,
    uniforms: (seconds) => light.at(seconds),
  };
}

/** A dark painting in an old varnish. The strokes themselves are in the files. */
export function oilLook(light: LightUniforms): Look {
  return {
    id: 'oil',
    name: 'Oil painting',
    passes,
    extras: () => [paintedCanvas()],
    fragment: `${SHARED}
uniform float uWhen;
vec3 look(vec2 at) {
  vec2 here = seen(at);
  vec2 uv = swung(here);
  vec3 c = air(uv, lit(uv));
  vec4 candles = flames(at);
  c += candles.rgb * 2.6 + candles.a * vec3(1.0, 0.5, 0.16) * 0.8;
  c = film(held(c));

  // Brown ground shines through where the paint is thin.
  float v = grey(c);
  vec3 ground = vec3(0.078, 0.047, 0.027);
  c = c * (1.0 - ground) + ground * (1.0 - smoothstep(0.0, 0.5, v));
  // Shadows go to umber, lights to a warm yellow, as old oil does.
  c = mix(c, c * vec3(1.06, 0.97, 0.82), 0.75);
  if (uWhen > 1.5) c = mix(vec3(grey(c)), c, 0.6) * vec3(0.96, 1.0, 0.97);

  // The ridges of the paint, the canvas under it, and the cracks of the years.
  float relief = texture2D(uPass6, uv).r - 0.5;
  vec4 cloth = texture2D(uExtra0, at * STAGE / 512.0);
  float crack = texture2D(uExtra0, at * STAGE / 760.0 + 0.37).g;
  c *= 1.0 + relief * 0.85 + (cloth.r - 0.5) * 0.2 * (1.0 - 0.6 * v);
  c += pow(max(relief - 0.05, 0.0), 1.5) * (0.12 + 0.55 * v) * vec3(1.0, 0.95, 0.85);
  c *= 1.0 - crack * 0.17 * (0.35 + 0.65 * smoothstep(0.03, 0.3, v));
  c *= 0.95 + 0.1 * texture2D(uExtra0, at * 1.3).b;

  vec2 q = at - 0.5;
  c *= 1.0 - 0.55 * smoothstep(0.32, 0.86, length(q * vec2(1.05, 1.0)));
  return c;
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
  vec2 here = seen(at);
  vec2 uv = swung(here);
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

/** Charcoal and ink on rough paper. Fire, rust and red lead are the only colour. */
export function charcoalLook(light: LightUniforms): Look {
  return {
    id: 'charcoal',
    name: 'Charcoal and ink',
    passes,
    extras: () => [roughPaper(), strokes()],
    fragment: `${SHARED}
uniform float uWhen;
const vec3 RED = vec3(0.80, 0.20, 0.045);

// One of twelve directions. Where the direction turns, strokes of both reach into each other.
float stroke(vec2 at, float stored) {
  vec2 p = at * STAGE;
  float angle = stored * 4.5 - 1.0 + (cloud(p / 17.0) - 0.5) * 0.24;
  float k = floor(angle / 0.2618 + 0.5);
  float a = k * 0.2618;
  p = vec2(p.x * cos(a) + p.y * sin(a), p.y * cos(a) - p.x * sin(a)) + k * vec2(37.0, 91.0);
  p.y += 5.0 * sin(p.x / 90.0);
  return texture2D(uExtra1, p / 1024.0).r;
}

// How much paper is left, from 0 to 1.
float tone(vec3 light, float glow, vec2 at) {
  bool night = uWhen > 0.5 && uWhen < 1.5;
  float v = film(vec3(dot(light, vec3(0.36, 0.44, 0.2)) * (night ? 1.5 : 0.95) + glow * 0.9)).r;
  // Charcoal has to keep some paper even at night, or there is nothing left to see.
  if (night) v = mix(pow(v, 0.62), v, smoothstep(0.1, 0.6, v));
  // It is laid on thicker towards the sides.
  vec2 q = at - 0.5;
  return v * (1.0 - (night ? 0.55 : 0.3) * smoothstep(0.12, 0.6, dot(q, q) * 1.5));
}

vec3 look(vec2 at) {
  vec2 here = seen(at);
  vec2 uv = swung(here);
  vec4 paper = texture2D(uExtra0, at * STAGE / 512.0);
  float tooth = paper.r;
  // The drawing breathes: it is drawn again five times a second, never quite the same.
  float moment = uCalm > 0.5 ? 0.0 : floor(uTime * 5.0);
  vec2 again = (vec2(hash(vec2(moment, 5.0)), hash(vec2(moment, 7.0))) - 0.5) * 1.3 / STAGE;
  vec3 drawing = texture2D(uPass6, uv + again).rgb;
  drawing.g = stroke(here + again, drawing.g);
  // Outlines have the lower two thirds of the scale, signs the rest.
  float line = min(drawing.r / 0.66, 1.0) * (1.1 + 0.5 * tooth);
  float sign = smoothstep(0.68, 0.86, drawing.r);

  vec4 candles = flames(at);
  float glow = candles.a;
  float v = tone(air(uv, lit(uv)), glow, at);
  float own = v;
  if (line > 0.02) {
    // A line is drawn against what lies around it, not against its own colour.
    vec2 d = vec2(9.0) / STAGE;
    vec2 e = vec2(d.x, -d.y);
    vec3 near = (lit(uv + d) + lit(uv - d) + lit(uv + e) + lit(uv - e)) * 0.25;
    v = mix(v, tone(near, glow, at), clamp(line * 1.5, 0.0, 1.0));
  }
  float dark = 1.0 - v;

  // Tone first, rubbed in with the thumb. The strokes and the tooth of the paper only stir it.
  float middle = 1.0 - abs(2.0 * dark - 1.0);
  float laid = dark + (tooth - 0.5) * 0.26 + (0.5 - drawing.g) * (0.1 + 0.22 * middle);
  float sheet = 0.93 - 0.05 * paper.g - 0.05 * paper.b;
  float c = sheet * (1.0 - 0.95 * smoothstep(0.1, 1.02, laid));
  // Ink where there is light to see it by, and scratched out again where there is none.
  // Where something is drawn with a line, the strokes keep out of its way.
  c = mix(c, sheet * (1.0 - 0.8 * smoothstep(0.1, 1.0, dark)), 0.7 * smoothstep(0.1, 0.5, line));
  float chalk = smoothstep(0.64, 0.74, dark);
  c *= 1.0 - 0.9 * clamp(line, 0.0, 1.0) * (1.0 - chalk);
  c += 0.34 * min(line, 1.2) * chalk * (0.4 + 0.8 * tooth);
  // Writing and masons' marks are clues: chalk on anything dark, ink on anything light.
  c = mix(c, dark > 0.4 ? sheet * (0.72 + 0.2 * tooth) : 0.1, sign * 0.9);

  vec3 colour = c * vec3(1.0, 0.965, 0.9);
  float ember = smoothstep(1.1, 4.5, open(texture2D(uPass5, uv)).r * uFire);
  float kept = max(drawing.b * (0.55 + 0.45 * own), ember);
  colour = mix(colour, RED * (0.45 + 0.85 * max(own, ember)), kept * (0.55 + 0.45 * smoothstep(0.2, 0.6, tooth)));
  if (uWhen > 0.5 && uWhen < 1.5) {
    // Two points of light in the small window. They are what the night is about, so they are the
    // brightest red on the sheet and a little larger than life.
    float glint = 0.0;
    for (int i = 0; i < 5; i++) {
      vec2 o = i == 0 ? vec2(0.0) : i == 1 ? vec2(2.2, 0.0) : i == 2 ? vec2(-2.2, 0.0) : i == 3 ? vec2(0.0, 2.2) : vec2(0.0, -2.2);
      vec3 l = lit(uv + o / STAGE);
      glint = max(glint, smoothstep(0.25, 0.9, l.r) * smoothstep(0.15, 0.5, texture2D(uPass6, uv + o / STAGE).b));
    }
    colour = mix(colour, vec3(1.0, 0.36, 0.12), glint);
  }
  // Red chalk round the flames, rubbed out into the paper.
  colour = mix(colour, colour * vec3(1.16, 0.62, 0.36) + vec3(0.15, 0.03, 0.0), clamp(glow * 2.1, 0.0, 0.85) * (0.55 + 0.45 * tooth));
  float body = clamp(candles.r * 1.25, 0.0, 1.0);
  colour = mix(colour, mix(RED * 1.25, vec3(1.0, 0.86, 0.62), smoothstep(0.35, 0.85, candles.g)), body);

  // The drawing stops before the paper does.
  vec2 e = min(at, 1.0 - at) * STAGE;
  float edge = smoothstep(-4.0, 22.0, min(e.x, e.y) + (cloud(at * STAGE / 46.0) - 0.5) * 34.0 + (tooth - 0.5) * 16.0);
  return mix(vec3(0.60, 0.545, 0.46) * (0.98 - 0.08 * paper.g), colour, edge);
}`,
    uniforms: (seconds) => light.at(seconds),
  };
}
