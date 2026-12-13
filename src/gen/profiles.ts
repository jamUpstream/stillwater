import { random } from "./random";
import type { V } from "./block";
export type Surface = { positions: number[]; indices: number[] };

export function grid(
  rows: number,
  cols: number,
  point: (i: number, j: number) => V,
  flip = false,
  include?: (i: number, j: number) => boolean,
): Surface {
  const positions: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      positions.push(...point(i / rows, j / cols));
      if (!i || !j || (include && !include(i - 1, j - 1))) continue;
      const a = (i - 1) * (cols + 1) + j - 1,
        b = a + cols + 1;
      if (flip) indices.push(a, a + 1, b, b, a + 1, b + 1);
      else indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  return { positions, indices };
}
export function join(...surfaces: Surface[]): Surface {
  const positions: number[] = [],
    indices: number[] = [];
  for (const s of surfaces) {
    const off = positions.length / 3;
    for (const i of s.indices) indices.push(off + i);
    for (const v of s.positions) positions.push(v);
  }
  return { positions, indices };
}
const { sin, cos, PI, abs } = Math;
export function blade() {
  return grid(
    5,
    2,
    (t, s) => {
      const w = 0.012 + 0.488 * sin(PI * t) ** 0.8;
      return [
        (s * 2 - 1) * w,
        t - 0.5,
        0.09 * sin(PI * t) - 0.15 * w * abs(2 * s - 1),
      ];
    },
    true,
  );
}
export type Limb = { path: V[]; width: number };
const unit = ([x, y, z]: V): V => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
const cross = ([x, y, z]: V, [a, b, c]: V): V => [
  y * c - z * b,
  z * a - x * c,
  x * b - y * a,
];
// Transport the section along the centerline. Adjacent segments share every
// vertex of the ring at a bend, including the smoothly interpolated normals.
export function sweep(path: V[], radius: (t: number) => number, sides: number) {
  const pos: number[] = [],
    indices: number[] = [];
  let axis: V = [1, 0, 0];
  path.forEach((center, i) => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(path.length - 1, i + 1)];
    const dir = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    if (i === 0 && abs(dir[0]) > 0.85) axis = [0, 0, 1];
    const up = unit(cross(dir, axis));
    axis = cross(up, dir);
    const r = radius(i / (path.length - 1));
    for (let j = 0; j < sides; j++) {
      const angle = (j * 2 * PI) / sides;
      for (let k = 0; k < 3; k++)
        pos.push(center[k] + r * (axis[k] * cos(angle) + up[k] * sin(angle)));
      const here = i * sides + j,
        next = i * sides + ((j + 1) % sides);
      if (i)
        indices.push(
          here - sides,
          next - sides,
          here,
          here,
          next - sides,
          next,
        );
    }
  });
  const last = (path.length - 1) * sides;
  for (let j = 1; j < sides - 1; j++)
    indices.push(0, j + 1, j, last, last + j, last + j + 1);
  return { positions: pos, indices };
}
export function limbMesh({ path, width }: Limb) {
  const points: V[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[Math.max(0, i - 1)],
      b = path[i],
      c = path[i + 1],
      d = path[Math.min(path.length - 1, i + 2)];
    for (let j = 0; j < 6; j++) {
      const t = j / 6;
      points.push(
        b.map(
          (v, k) =>
            v +
            (c[k] - v) * t * t * (3 - 2 * t) +
            0.5 * t * (1 - t) * ((1 - t) * (c[k] - a[k]) - t * (d[k] - v)),
        ) as V,
      );
    }
  }
  points.push(path[path.length - 1]);
  return sweep(
    points,
    (t) => width * (0.55 - 0.43 * t + 0.23 * Math.exp(-13 * t)),
    16,
  );
}
export function handle() {
  const path: V[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40,
      u = 1 - t;
    path.push([
      0,
      -0.05 * u ** 3 +
        3 * 0.278 * u * u * t +
        3 * 0.204 * u * t * t +
        0.187 * t ** 3,
      -0.039 * 3 * u * u * t + 0.208 * 3 * u * t * t + 0.51 * t ** 3,
    ]);
  }
  return sweep(path, (t) => 0.022 + 0.005 * sin(t * PI), 20);
}

export function tuft(seed: string, distant = false) {
  const r = random(seed + " fescue");
  return join(
    ...Array.from({ length: 11 }, (_, i) => {
      const a = i * 2.4 + r() * 0.48,
        spread = 0.25 + r() * 0.68,
        height = 1.12 - spread * 0.64 + r() * 0.17;
      const width = 0.034 + r() * 0.024,
        twist = r() - 0.5;
      return grid(distant ? 2 : 3, distant ? 1 : 2, (t, u) => {
        const s = u * 2 - 1,
          w = width * (1 - 0.97 * t * t);
        const d = spread * (0.21 + 0.91 * t * t) + w * (1 - abs(s)) * 0.39;
        return [
          d * cos(a) + w * s * sin(a + twist * t),
          height * (t + spread * 0.21 * sin(t * PI)),
          d * sin(a) - w * s * cos(a + twist * t),
        ];
      });
    }),
  );
}

// A shallow elliptical window hood, normalized to a unit span and projection.
// Each face has its own vertices so the moulding retains sharp arrises.
export function hood() {
  function arc(t: number, inner: number, z: number): V {
    const theta = t * PI;
    return [
      cos(theta) * (0.5 - inner * 0.083),
      sin(theta) * (1 - inner * 0.46),
      z - 0.5,
    ];
  }
  return join(
    grid(20, 1, (t, u) => arc(t, u, 1)),
    grid(20, 1, (t, u) => arc(t, u, 0), true),
    grid(20, 1, (t, u) => arc(t, 0, u)),
    grid(20, 1, (t, u) => arc(t, 1, u), true),
    grid(1, 1, (t, u) => arc(0, t, u), true),
    grid(1, 1, (t, u) => arc(1, t, u)),
  );
}
