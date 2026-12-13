import { grid, join } from "./profiles";
import { random } from "./random";
import type { V, Part } from "./block";
const { sin, cos, PI, exp, abs } = Math;
const bend = (t: number) => 0.098 * sin(6 * t) - 0.18 * t * t;
const lean = (t: number) => 0.06 * sin(11 * t) + 0.16 * t * t;
// One continuous fluted bole, with root buttresses that disappear into the soil.
export function trunk() {
  const bark = grid(52, 64, (t, u) => {
    const a = u * 2 * PI;
    const ridge =
      0.044 * cos(8 * a + 5 * t) +
      0.033 * cos(17 * a - 3 * t) +
      0.012 * sin(26 * a + 4 * t);
    const flare = exp(-20 * t) * (0.148 + 0.047 * sin(a * 7));
    const r = (0.231 - 0.104 * t - 0.091 * t ** 3 + flare) * (1 + ridge);
    return [bend(t) + r * cos(a), t * 4.6, lean(t) + r * sin(a)];
  });
  const roots = Array.from({ length: 8 }, (_, i) =>
    grid(
      9,
      10,
      (t, u) => {
        const a = (i * PI) / 4 + 0.12 * sin(7 * t + i),
          dist = 0.128 + (0.482 + 0.039 * cos(i * 33)) * t;
        const r = 0.123 * (1 - 0.87 * t),
          h = u * PI * 2;
        return [
          dist * cos(a) + sin(a) * r * cos(h),
          0.345 * (1 - t) ** 4 + r * sin(h) - 0.026 * t,
          dist * sin(a) - cos(a) * r * cos(h),
        ];
      },
      true,
    ),
  );
  return join(bark, ...roots);
}
type Place = (
  mat: Part["mat"],
  tint: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  ry?: number,
  rx?: number,
  rz?: number,
  form?: Part["form"],
  detail?: boolean,
) => void;
type Limb = (a: V, b: V, width: number, c: number, mat: Part["mat"]) => void;
export const litter = [0xc4842f, 0xdcad39, 0x8a5628, 0xb39841, 0x815227];
export function tree(
  seed: string,
  x: number,
  z: number,
  put: Place,
  line: Limb,
  grow: (path: V[], width: number) => void,
) {
  const r = random(seed + "/elm/" + x),
    h = 0.94 + r() * 0.27,
    width = 0.89 + r() * 0.33;
  const rot = r() * PI * 2,
    bark = 0x756454;
  const gold = x === 4 ? 0.62 : r() * 0.57;
  const colors = [0x657429, 0x9c9b35, 0x808135, 0xb8ac3c, 0x5a6429];
  const fall = [0xc39429, 0xeaaf2f, 0xb7801b, 0xdaa534, 0xa8a32a];
  const pick = (a: number[]) => a[Math.floor(r() * a.length)];
  put("bark", bark, x, 0.154, z, width, h, width, rot, 0, 0, "trunk");
  // Keep grass roots and litter clear of the metal edging.
  put("soil", 0x634f3d, x, 0.152, z, 1.49, 0.031, 1.25, 0, 0, 0, "slat");
  for (const k of [-1, 1]) {
    put("metal", 0x403f38, x + k * 0.745, 0.168, z, 0.032, 0.046, 1.29);
    put("metal", 0x403f38, x, 0.168, z + k * 0.629, 1.48, 0.046, 0.032);
  }
  const grass = random(seed + "/grass/" + x);
  const hues = [0x808835, 0x738839, 0x516831, 0x9c9e4b, 0xb49a48, 0x638136];
  for (let i = 0; i < 30 * 25; i++) {
    // Jitter a grid to keep a continuous understory, then add taller clumps
    // in patches. The root flare and metal edging remain visible.
    const dx = ((i % 30) + grass()) * 0.046 - 0.69,
      dz = (Math.floor(i / 30) + grass()) * 0.046 - 0.575;
    if (Math.hypot(dx, dz) < 0.285) continue;
    const coverage =
      0.5 + 0.23 * sin(14 * dx + 4 * dz) + 0.19 * cos(19 * dz - 6 * dx);
    const tall = grass() < coverage * 0.82;
    const h = tall
        ? 0.115 + 0.14 * grass() * coverage
        : 0.061 + 0.048 * grass(),
      w = (tall ? 0.086 : 0.054) + grass() * 0.041;
    put(
      "grass",
      hues[Math.floor(grass() * hues.length)],
      x + dx,
      0.163,
      z + dz,
      w,
      h,
      w,
      grass() * PI * 2,
      0,
      0,
      "tuft",
      true,
    );
  }
  for (let i = 0; i < 94; i++) {
    const a = r() * PI * 2,
      d = 0.39 + r() ** 1.7 * 1.81,
      dx = cos(a) * d,
      dz = sin(a) * d;
    if (z + dz > 15.75) continue;
    const l = 0.068 + r() * 0.093;
    const rim = Math.max(abs(dx) - 0.745, abs(dz) - 0.629);
    if (abs(rim) < l * 0.56 + 0.017) continue;
    put(
      "leaf",
      pick(litter),
      x + dx,
      (Math.abs(dx) < 0.74 && Math.abs(dz) < 0.63 ? 0.184 : 0.164) +
        r() * 0.011,
      z + dz,
      0.66 * l,
      l,
      l,
      a,
      PI / 2 + r() * 0.12,
      0,
      "leaf",
      i > 53,
    );
  }
  function twig(a: V, b: V, d: number) {
    line(a, b, d, bark, "bark");
  }
  function reach(p: V, a: number, d: number, rise: number): V {
    return [p[0] + cos(a) * d, p[1] + rise, Math.max(12.88, p[2] + sin(a) * d)];
  }
  const n = 15;
  for (let j = 0; j < n; j++) {
    const ratio = j / (n - 1),
      t = 0.443 + ratio * 0.551;
    const fork: V = [
      x + width * (cos(rot) * bend(t) + sin(rot) * lean(t)),
      0.154 + 4.6 * t * h,
      z + width * (cos(rot) * lean(t) - sin(rot) * bend(t)),
    ];
    const a = rot + 2.39996 * j + r() * 0.34,
      span = (1.41 + r() * 0.68) * (1 - 0.79 * ratio ** 4);
    const elbow = reach(fork, a, 0.29 * span, 0.57 + 0.46 * r());
    const joint = reach(
      elbow,
      a - 0.35 + 0.7 * r(),
      0.38 * span,
      0.49 + ratio * 0.42,
    );
    const tip = reach(
      joint,
      a + 0.68 * r() - 0.34,
      0.33 * span,
      0.13 + ratio * 0.68 + r() * 0.56,
    );
    const d = (0.185 - 0.12 * ratio) * width;
    grow([fork, elbow, joint, tip], d);
    const warm = r() < gold;
    for (let k = 0; k < 7; k++) {
      const bearing = a + (k - 3) * 0.81 + r() * 0.42;
      const origin = k < 2 ? joint : tip;
      const bud = reach(origin, bearing, 0.26 + r() * 0.68, 0.08 + r() * 0.87);
      twig(origin, bud, 0.029);
      for (let m = 0; m < 8; m++) {
        const direction = bearing + 2.4 * m;
        const end = reach(
          bud,
          direction,
          0.26 + r() * 0.46,
          (r() - 0.41) * 0.96,
        );
        twig(bud, end, 0.009);
        for (let l = 0; l < 9; l++) {
          const f = (l + 0.85) / 9,
            az = PI / 2 - direction + (l % 2 ? 1 : -1) * (0.61 + r() * 0.94);
          const tilt = 0.79 + r() * 1.6,
            L = 0.097 + r() * 0.127;
          const p = bud.map((v, i) => v + f * (end[i] - v));
          const tint = pick((r() < 0.81 ? warm : !warm) ? fall : colors);
          put(
            "leaf",
            tint,
            p[0] + sin(az) * sin(tilt) * L * 0.5,
            p[1] + cos(tilt) * L * 0.5,
            p[2] + cos(az) * sin(tilt) * L * 0.5,
            L * (0.53 + 0.16 * r()),
            L,
            L,
            az,
            tilt,
            0,
            "leaf",
            l % 2 === 1,
          );
        }
      }
    }
  }
}
