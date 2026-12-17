import type { MorphShapeName } from './landingTypes';

// Every shape is 8 anchor points on a 200×200 canvas, drawn as 8 cubic curves.
// Same command structure for all shapes, so an animation can interpolate any two of them.

type Point = [number, number];

interface ShapeDef {
  points: Point[];
  /** Per-anchor smoothness: 0 = sharp corner, 1 = smooth curve (Catmull-Rom tension). */
  smooth: number[];
}

const ring = (radii: number[]): Point[] =>
  radii.map((r, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 4;
    return [100 + r * Math.cos(a), 100 + r * Math.sin(a)];
  });

const SHAPES: Record<MorphShapeName, ShapeDef> = {
  blob: { points: ring([82, 70, 88, 72, 84, 76, 90, 66]), smooth: [1, 1, 1, 1, 1, 1, 1, 1] },
  circle: { points: ring([80, 80, 80, 80, 80, 80, 80, 80]), smooth: [1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3] },
  box: {
    points: [[100, 22], [178, 22], [178, 100], [178, 178], [100, 178], [22, 178], [22, 100], [22, 22]],
    smooth: [1, 0.3, 1, 0.3, 1, 0.3, 1, 0.3],
  },
  house: {
    points: [[100, 18], [140, 56], [180, 94], [180, 182], [100, 182], [20, 182], [20, 94], [60, 56]],
    smooth: [0, 1, 0, 0, 1, 0, 0, 1],
  },
  door: {
    points: [[100, 16], [144, 38], [152, 92], [152, 184], [100, 184], [48, 184], [48, 92], [56, 38]],
    smooth: [1, 1, 0.6, 0, 1, 0, 0.6, 1],
  },
};

const fmt = (n: number) => n.toFixed(1);

const toPath = ({ points, smooth }: ShapeDef): string => {
  const n = points.length;
  let d = `M${fmt(points[0][0])} ${fmt(points[0][1])}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const t1 = smooth[i] / 6;
    const t2 = smooth[(i + 1) % n] / 6;
    const c1x = p1[0] + (p2[0] - p0[0]) * t1;
    const c1y = p1[1] + (p2[1] - p0[1]) * t1;
    const c2x = p2[0] - (p3[0] - p1[0]) * t2;
    const c2y = p2[1] - (p3[1] - p1[1]) * t2;
    d += ` C${fmt(c1x)} ${fmt(c1y)} ${fmt(c2x)} ${fmt(c2y)} ${fmt(p2[0])} ${fmt(p2[1])}`;
  }
  return `${d}Z`;
};

/** SVG path data for each shape, all interpolation-compatible. */
export const MORPH_PATHS: Record<MorphShapeName, string> = {
  blob: toPath(SHAPES.blob),
  circle: toPath(SHAPES.circle),
  box: toPath(SHAPES.box),
  house: toPath(SHAPES.house),
  door: toPath(SHAPES.door),
};
