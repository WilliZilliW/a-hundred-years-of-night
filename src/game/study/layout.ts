import type { Area } from '../../engine/core/types';
import data from './layout.json';

export type ViewId = keyof typeof data.cameras;
export const VIEWS = Object.keys(data.cameras) as ViewId[];
export type WallId = keyof typeof data.walls;
export type PlaceId = keyof typeof data.onWall | keyof typeof data.onFloor;
export type Point3 = [number, number, number];
export type Point2 = [number, number];

/** A box as its eight corners: the first four are its back or bottom, the last four its front or top. */
export type Corners = [Point3, Point3, Point3, Point3, Point3, Point3, Point3, Point3];

interface Range {
  u: number[];
  z: number[];
  d: number[];
}

/** The sides of something on a wall, for drawing it. */
export function rangeOf(place: keyof typeof data.onWall): Record<'u' | 'z' | 'd', [number, number]> {
  const { u, z, d } = data.onWall[place];
  return { u: pair(u), z: pair(z), d: pair(d) };
}

const pair = (range: number[] | undefined): [number, number] => [range?.[0] ?? 0, range?.[1] ?? 0];

export function onWall(wall: WallId, u: number, z: number, d: number): Point3 {
  const { origin, along } = data.walls[wall];
  const [ox, oy] = pair(origin);
  const [ax, ay] = pair(along);
  // The normal into the room is on the right-hand side when walking along the wall.
  return [ox + ax * u + ay * d, oy + ay * u - ax * d, z];
}

export function wallBox(wall: WallId, range: Range): Corners {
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

export function placeBox(place: PlaceId): Corners {
  if (place in data.onWall) {
    const spot = data.onWall[place as keyof typeof data.onWall];
    return wallBox(spot.wall as WallId, spot);
  }
  return floorBox(data.onFloor[place as keyof typeof data.onFloor]);
}

/** Distance in front of the camera. */
export function depthOf(view: ViewId, [x, y]: Point3): number {
  const camera = data.cameras[view];
  const [cx, cy] = pair(camera.position);
  const [fx, fy] = pair(camera.facing);
  return (x - cx) * fx + (y - cy) * fy;
}

export function project(view: ViewId, point: Point3): Point2 {
  const camera = data.cameras[view];
  const [cx, cy] = pair(camera.position);
  const [fx, fy] = pair(camera.facing);
  const depth = Math.max(depthOf(view, point), 0.05);
  const right = (point[0] - cx) * fy - (point[1] - cy) * fx;
  const scale = camera.focal / depth;
  return [960 + right * scale, camera.horizon + ((camera.position[2] ?? 0) - point[2]) * scale];
}

/** The smallest hotspot side: 44 CSS pixels in a window of 1024 x 576. */
export const MIN_SIZE = 83;

/** A rectangle around a place as seen in a view, grown until it is easy to hit. */
export function areaOf(view: ViewId, places: PlaceId | PlaceId[], pad = 10): Area {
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
  const [y0, y1] = grow(
    points.map((p) => p[1]),
    1080,
  );
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export { data as layout };
