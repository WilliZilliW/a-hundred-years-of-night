import type { Area } from '../engine/core/types';

export type Point3 = [number, number, number];
export type Point2 = [number, number];

/** A box as its eight corners: the first four are its back or bottom, the last four its front or top. */
export type Corners = [Point3, Point3, Point3, Point3, Point3, Point3, Point3, Point3];

interface Range {
  u: number[];
  z: number[];
  d: number[];
}

interface Camera {
  position: number[];
  facing: number[];
  focal: number;
  horizon: number;
  /** Degrees downwards. Most cameras look straight ahead, and the picture is moved instead. */
  tilt?: number;
}

/** The measures of a room, in metres. The game and the Blender model read the same file. */
export interface RoomLayout {
  walls: Record<string, { origin: number[]; along: number[]; length: number }>;
  cameras: Record<string, Camera>;
  onWall: Record<string, Range & { wall: string }>;
  onFloor: Record<string, { x: number[]; y: number[]; z: number[] }>;
}

/** The smallest hotspot side: 44 CSS pixels in a window of 1024 x 576. */
export const MIN_SIZE = 83;

const pair = (range: number[] | undefined): [number, number] => [range?.[0] ?? 0, range?.[1] ?? 0];

export function floorBox(range: { x: number[]; y: number[]; z: number[] }): Corners {
  const [x0, x1] = pair(range.x);
  const [y0, y1] = pair(range.y);
  const [z0, z1] = pair(range.z);
  const level = (z: number): [Point3, Point3, Point3, Point3] => [
    [x0, y0, z],
    [x1, y0, z],
    [x1, y1, z],
    [x0, y1, z],
  ];
  return [...level(z0), ...level(z1)];
}

/** Everything that can be worked out from the measures of one room. */
export function measured<D extends RoomLayout>(data: D) {
  type ViewId = keyof D['cameras'] & string;
  type WallId = keyof D['walls'] & string;
  type OnWall = keyof D['onWall'] & string;
  type PlaceId = OnWall | (keyof D['onFloor'] & string);

  const wallOf = (id: string) => data.walls[id] as RoomLayout['walls'][string];
  const cameraOf = (view: string) => data.cameras[view] as RoomLayout['cameras'][string];

  function onWall(wall: WallId, u: number, z: number, d: number): Point3 {
    const { origin, along } = wallOf(wall);
    const [ox, oy] = pair(origin);
    const [ax, ay] = pair(along);
    // The normal into the room is on the right-hand side when walking along the wall.
    return [ox + ax * u + ay * d, oy + ay * u - ax * d, z];
  }

  function wallBox(wall: WallId, range: Range): Corners {
    const [u0, u1] = pair(range.u);
    const [z0, z1] = pair(range.z);
    const [d0, d1] = pair(range.d);
    const side = (d: number): [Point3, Point3, Point3, Point3] => [
      onWall(wall, u0, z0, d),
      onWall(wall, u1, z0, d),
      onWall(wall, u1, z1, d),
      onWall(wall, u0, z1, d),
    ];
    return [...side(d0), ...side(d1)];
  }

  /** The sides of something on a wall, for drawing it. */
  function rangeOf(place: OnWall): Record<'u' | 'z' | 'd', [number, number]> {
    const { u, z, d } = data.onWall[place] as Range;
    return { u: pair(u), z: pair(z), d: pair(d) };
  }

  function placeBox(place: PlaceId): Corners {
    const spot = data.onWall[place];
    if (spot) return wallBox(spot.wall as WallId, spot);
    return floorBox(data.onFloor[place] as RoomLayout['onFloor'][string]);
  }

  /** A point as the camera sees it: how far ahead, to the right and up. */
  function seenFrom(view: ViewId, [x, y, z]: Point3): { ahead: number; right: number; up: number } {
    const camera = cameraOf(view);
    const [cx, cy] = pair(camera.position);
    const [fx, fy] = pair(camera.facing);
    const level = (x - cx) * fx + (y - cy) * fy;
    const rise = z - (camera.position[2] ?? 0);
    const tilt = ((camera.tilt ?? 0) * Math.PI) / 180;
    return {
      ahead: level * Math.cos(tilt) - rise * Math.sin(tilt),
      right: (x - cx) * fy - (y - cy) * fx,
      up: level * Math.sin(tilt) + rise * Math.cos(tilt),
    };
  }

  /** Distance in front of the camera. */
  const depthOf = (view: ViewId, point: Point3): number => seenFrom(view, point).ahead;

  function project(view: ViewId, point: Point3): Point2 {
    const camera = cameraOf(view);
    const { ahead, right, up } = seenFrom(view, point);
    const scale = camera.focal / Math.max(ahead, 0.05);
    return [960 + right * scale, camera.horizon - up * scale];
  }

  /**
   * A rectangle around a place as seen in a view, grown until it is easy to hit. The upper edge of the picture belongs
   * to nobody: a click there only moves a text on.
   */
  function areaOf(view: ViewId, places: PlaceId | PlaceId[], pad = 10): Extract<Area, { x: number }> {
    const points = [places].flat().flatMap((place) => placeBox(place).map((p) => project(view, p)));
    const grow = (values: number[], limit: number): [number, number] => {
      let low = Math.max(0, Math.min(...values) - pad);
      let high = Math.min(limit, Math.max(...values) + pad);
      const missing = MIN_SIZE + 2 - (high - low);
      if (missing > 0) {
        low -= missing / 2;
        high += missing / 2;
      }
      return [Math.round(low), Math.round(high)];
    };
    const [x0, x1] = grow(
      points.map((p) => p[0]),
      1920,
    );
    const [top, y1] = grow(
      points.map((p) => p[1]),
      1080,
    );
    const y0 = Math.max(top, 16);
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  return { areaOf, depthOf, layout: data, onWall, placeBox, project, rangeOf };
}
