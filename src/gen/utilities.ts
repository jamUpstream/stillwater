import type { Kit } from "./fixtures";
import type { V } from "./block";
import { inlets } from "./water";

const iron = 0x494842,
  steel = 0x999687,
  black = 0x1a1a17,
  rust = 0x684938;
const { PI, cos, sin } = Math;

export function utilityPole({ b, solid, line, contact }: Kit, x: number) {
  const z = 15.57;
  solid(x, z, 0.31, 0.36);
  contact(x, z, 1.02, 0.83);
  b("wood", 0x6c5140, x, 4.442, z, 0.282, 8.582, 0.282, 0, 0, 0, "taper");
  b("cast", iron, x, 0.403, z, 0.296, 0.503, 0.296, 0, 0, 0, "rod");
  for (const y of [0.224, 0.651, 1.316, 2.44, 5.44, 6.56, 7.42, 8.45]) {
    const d = 0.32 - 0.0086 * y;
    b("metal", steel, x, y, z, d, 0.045, d, 0, 0, 0, "rod");
    b("metal", iron, x - 0.018, y, z - d * 0.498, 0.072, 0.061, 0.027);
  }
  b("wood", 0x684934, x, 8.3, z, 0.199, 0.181, 2.21);
  for (const s of [-1, 1]) {
    line([x, 7.43, z + s * 0.077], [x, 8.238, z + s * 0.893], 0.053, iron);
    b("cast", iron, x, 8.29, z + s * 0.979, 0.215, 0.199, 0.075);
    for (const dz of [0.038, 0.895]) {
      b(
        "metal",
        steel,
        x + s * 0.108,
        8.29,
        z + dz * s,
        0.055,
        0.044,
        0.055,
        PI / 2,
        PI / 2,
        0,
        "nut",
        true,
      );
    }
  }
  for (const t of [-0.8, 0, 0.8]) {
    b("metal", iron, x, 8.473, z + t, 0.067, 0.192, 0.067, 0, 0, 0, "rod");
    b("glass", 0x47736f, x, 8.414, z + t, 1, 1, 1, 0, 0, 0, "insulator");
    b(
      "metal",
      0x355659,
      x,
      8.413,
      z + t,
      0.915,
      1,
      0.915,
      0,
      0,
      0,
      "insulator",
    );
  }
  // Low service lines share the clamp height on both sides of an intersection.
  for (const y of [5.46, 5.72]) {
    b("metal", iron, x, y, z - 0.122, 0.147, 0.122, 0.197);
    b("metal", steel, x, y, z - 0.223, 0.197, 0.066, 0.043);
  }
  for (let i = 0; i < 7; i++)
    b(
      "metal",
      iron,
      x,
      2.884 + i * 0.349,
      z + (i % 2 ? 1 : -1) * 0.176,
      0.037,
      0.033,
      0.25,
      0,
      0.029,
      0,
      "box",
      true,
    );
  b("metal", steel, x, 2.842, z - 0.139, 0.048, 5.385, 0.048, 0, 0, 0, "rod");
  b("cast", 0x767265, x, 1.644, z - 0.18, 0.16, 0.31, 0.1, 0, 0, 0, "slat");
  b("metal", black, x, 1.678, z - 0.231, 0.128, 0.091, 0.012);
  b("wood", 0xe1b853, x, 1.678, z - 0.24, 0.089, 0.018, 0.01);
  if (x < 0) {
    const cx = x + 0.39;
    for (const y of [6.21, 6.94]) {
      b("metal", iron, x + 0.195, y, z, 0.48, 0.081, 0.25);
      b("cast", steel, cx, y, z, 0.521, 0.04, 0.521, 0, 0, 0, "rod");
    }
    b("cast", 0x9e9f93, cx, 6.579, z, 0.487, 0.92, 0.487, 0, 0, 0, "rod");
    for (const y of [6.137, 6.558, 7.04])
      b("metal", iron, cx, y, z, 0.53, 0.046, 0.53, 0, 0, 0, "rod");
    for (const s of [-1, 1]) {
      b(
        "metal",
        0x929891,
        cx,
        7.059,
        z + s * 0.128,
        0.787,
        0.83,
        0.787,
        0,
        0,
        0,
        "insulator",
      );
      const lead = (i: number): V => {
        const t = i / 12;
        return [
          cx - 0.39 * t + 0.318 * sin(PI * t),
          7.27 + 1.356 * t,
          z + s * (0.128 + 0.672 * t),
        ];
      };
      for (let i = 0; i < 12; i++) line(lead(i), lead(i + 1), 0.024, black);
    }
    b("metal", iron, cx, 6.6, z - 0.243, 0.172, 0.153, 0.023);
    b("wood", 0xdcb056, cx, 6.6, z - 0.258, 0.118, 0.09, 0.014);
    line([cx, 6.142, z], [x, 5.716, z - 0.161], 0.041, black);
  } else {
    for (let i = 0; i < 3; i++)
      b(
        "metal",
        black,
        x,
        5.143,
        z - 0.237 - 0.025 * i,
        0.591,
        0.598,
        0.871,
        0,
        0,
        0,
        "ring",
        true,
      );
    b("metal", iron, x, 5.417, z - 0.246, 0.069, 0.126, 0.164);
  }
}

export function wires({ line }: Kit, crossStreet: boolean) {
  for (const [offset, y, sag, width] of [
    [-0.8, 8.62, 1.44, 0.024],
    [0, 8.62, 1.49, 0.024],
    [0.8, 8.62, 1.44, 0.024],
    [-0.188, 5.46, 0.94, 0.04],
    [-0.188, 5.72, 0.879, 0.019],
  ]) {
    const samples = crossStreet ? 14 : 26;
    const point = (i: number): V => {
      const t = i / samples;
      return [
        crossStreet ? 17 + 16 * t : -17 + 34 * t,
        y - sin(t * PI) * sag * (crossStreet ? 0.44 : 1),
        15.57 + offset,
      ];
    };
    for (let i = 0; i < samples; i++)
      line(point(i), point(i + 1), width, black);
  }
}

// Road fittings below the wet reflection plane. The exposed curb has a separate
// mouth and top lintel while the road grating sits over a dark recessed bed.
export function gutter({ b }: Kit, x: number, side: number) {
  const z = side * 15.88;
  const inlet = side === 1 && inlets.some((p) => Math.abs(x - p) < 0.01);
  const colour = 0x89857b;
  function apron(u: number, w: number) {
    b(
      "concrete",
      colour,
      u,
      0.0002,
      side * 16.263,
      w,
      0.009,
      0.532,
      0,
      -side * 0.008,
    );
    b("concrete", 0x5c584e, u, 0.003, side * 16.042, w, 0.004, 0.089);
  }
  if (!inlet) {
    b("concrete", 0xcac5b9, x, 0.077, z, 1.51, 0.154, 0.23);
    apron(x, 1.508);
    return;
  }
  for (const s of [-1, 1]) {
    b("concrete", 0xb7ada0, x + s * 0.598, 0.077, z, 0.314, 0.154, 0.23);
    apron(x + s * 0.641, 0.227);
    b("cast", iron, x + s * 0.443, 0.078, 15.971, 0.103, 0.151, 0.117);
    b("cast", 0x544d43, x + s * 0.48, 0.006, 16.277, 0.084, 0.011, 0.528);
    b("cast", iron, x, 0.006, 16.277 + s * 0.244, 0.88, 0.011, 0.04);
    for (const end of [-1, 1])
      b(
        "metal",
        steel,
        x + s * 0.479,
        0.011,
        16.277 + end * 0.194,
        0.028,
        0.003,
        0.028,
        0,
        0,
        0,
        "nut",
        true,
      );
  }
  b("cast", black, x, 0.071, 15.966, 0.844, 0.121, 0.041);
  b("cast", 0x494640, x, 0.135, 15.912, 0.936, 0.041, 0.297);
  for (const s of [-1, 1]) {
    b(
      "metal",
      steel,
      x + s * 0.39,
      0.158,
      15.921,
      0.039,
      0.009,
      0.039,
      0,
      0,
      0,
      "nut",
      true,
    );
    for (let i = 0; i < 6; i++)
      b(
        "cast",
        0x695c4a,
        x + s * (0.055 + 0.052 * i),
        0.157,
        15.92,
        0.012,
        0.005,
        0.186,
        0.21 * s,
        0,
        0,
        "box",
        true,
      );
  }
  b("cast", iron, x, 0.044, 16.002, 0.866, 0.067, 0.086, 0, 0.65);
  for (const u of [-0.26, 0, 0.26])
    b("cast", iron, x + u, 0.085, 16.014, 0.029, 0.082, 0.035);
  b("cast", 0x10100f, x, 0.0011, 16.277, 0.929, 0.003, 0.509);
  for (let j = -6; j <= 6; j++) {
    const u = x + j * 0.067;
    b(
      "cast",
      j % 3 === 2 ? rust : iron,
      u,
      0.0068,
      16.277,
      0.026,
      0.009,
      0.463,
    );
    b(
      "metal",
      0x686461,
      u - 0.009,
      0.0114,
      16.277,
      0.005,
      0.001,
      0.45,
      0,
      0,
      0,
      "box",
      true,
    );
  }
  for (const d of [-0.103, 0.103])
    b("cast", iron, x, 0.0046, 16.277 + d, 0.899, 0.006, 0.022);
}

export function manhole({ b }: Kit, x: number, z: number) {
  const disc = (d: number, y: number, h: number, c: number) =>
    b("cast", c, x, y, z, d, h, d, 0, 0, 0, "rod");
  disc(0.873, 0.0018, 0.004, rust);
  disc(0.842, 0.0042, 0.005, black);
  disc(0.762, 0.0059, 0.005, 0x4c4945);
  for (const d of [0.822, 0.739, 0.306, 0.27]) {
    b("metal", 0x7c7669, x, 0.008, z, d, d, 0.217, 0, PI / 2, 0, "hoop");
  }
  for (const [n, r] of [
    [18, 0.191],
    [24, 0.258],
    [30, 0.327],
  ]) {
    for (let j = 0; j < n; j++) {
      const a = (PI * 2 * j) / n;
      b(
        "cast",
        0x6e695f,
        x + r * sin(a),
        0.0091,
        z + r * cos(a),
        0.042,
        0.004,
        0.038,
        a + 0.775,
        0,
        0,
        "box",
        true,
      );
    }
  }
  for (const s of [-1, 1]) {
    b("cast", black, x + s * 0.206, 0.0115, z, 0.082, 0.001, 0.045);
    b("metal", iron, x + s * 0.206, 0.0121, z, 0.011, 0.001, 0.047);
  }
  b(
    "sign:badge|DRAIN",
    0xffffff,
    x,
    0.01,
    z,
    0.197,
    0.14,
    1,
    0,
    -PI / 2,
    0,
    "plane",
  );
}
