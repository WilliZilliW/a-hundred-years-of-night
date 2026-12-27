import type { Look } from '../../engine/view/picture';
import { placeBox, project } from './layout';
import { type Mood, PASSES } from './mood';
import type { State } from './state';

/**
 * GLSL that every look shares: the passes mixed by the light of the moment, and the two flames.
 * `lit` is the picture without flames, `flames` is their own light.
 */
export const LIGHT_GLSL = `
uniform float uStill, uA, uA2, uB, uB2, uFire;
uniform vec4 uFlameA, uFlameB;

vec3 lit(vec2 uv) {
  return texture2D(uPass0, uv).rgb * uStill
    + texture2D(uPass1, uv).rgb * uA + texture2D(uPass2, uv).rgb * uA2
    + texture2D(uPass3, uv).rgb * uB + texture2D(uPass4, uv).rgb * uB2
    + texture2D(uPass5, uv).rgb * uFire;
}

// flame: place of the wick in stage units from the top left, height, lean
vec4 flame(vec2 uv, vec4 f) {
  if (f.z <= 0.5) return vec4(0.0);
  vec2 p = (vec2(uv.x, 1.0 - uv.y) * STAGE - f.xy) / f.z * vec2(1.0, -1.0);
  vec2 q = p;
  q.x -= f.w * 0.16 * max(q.y, 0.0) * max(q.y, 0.0);
  float wide = 0.19 * pow(max(q.y + 0.1, 0.0), 0.55) * pow(max(1.0 - q.y, 0.0), 0.75);
  float body = smoothstep(wide, wide * 0.35, abs(q.x)) * step(-0.1, q.y) * step(q.y, 1.0);
  vec3 colour = mix(vec3(1.0, 0.52, 0.14), vec3(1.0, 0.9, 0.62), smoothstep(wide, 0.0, abs(q.x)) * smoothstep(1.05, 0.25, q.y));
  colour = mix(vec3(0.25, 0.3, 0.6), colour, smoothstep(-0.05, 0.22, q.y));
  float d = length((p - vec2(0.0, 0.4)) * vec2(1.0, 0.8));
  float glow = 0.3 * exp(-d * 1.7) + 0.1 * exp(-d * 0.45);
  return vec4(colour * body + vec3(1.0, 0.6, 0.24) * glow * (1.0 - body), body);
}
`;

export class LightUniforms {
  private spots: { x: number; y: number; h: number }[] = [];

  constructor(private readonly mood: Mood) {}

  /** The flames are only drawn where the candles themselves can be seen. */
  follow(state: State): void {
    this.mood.follow(state);
    const seen = state.view === 'room' && state.variant === 'now';
    this.spots = seen
      ? (['candleA', 'candleB'] as const).map((id) => {
          const top = placeBox(id).slice(4);
          const [x, y] = project('room', [
            top.reduce((sum, p) => sum + p[0], 0) / 4,
            top.reduce((sum, p) => sum + p[1], 0) / 4,
            (top[0]?.[2] ?? 0) + 0.012,
          ]);
          return { x, y, h: 34 };
        })
      : [];
  }

  at(seconds: number): Record<string, number | number[]> {
    const light = this.mood.light(seconds);
    const flame = (i: number) => {
      const spot = this.spots[i];
      const { height, lean } = light.flames[i] ?? { height: 0, lean: 0 };
      return spot ? [spot.x, spot.y, spot.h * height, lean] : [0, 0, 0, 0];
    };
    return {
      uStill: light.still,
      uA: light.a,
      uA2: light.a2,
      uB: light.b,
      uB2: light.b2,
      uFire: light.fire,
      uFlameA: flame(0),
      uFlameB: flame(1),
    };
  }
}

/** PLACEHOLDER: shows the light and nothing else. */
export function placeholderLook(light: LightUniforms): Look {
  return {
    id: 'placeholder',
    name: 'Placeholder',
    passes: [...PASSES],
    fragment: `${LIGHT_GLSL}
vec3 look(vec2 uv) {
  return lit(uv) + flame(uv, uFlameA).rgb + flame(uv, uFlameB).rgb;
}`,
    uniforms: (seconds) => light.at(seconds),
  };
}
