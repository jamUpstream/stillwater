import type { Part, V } from "./block";
import { grid, sweep } from "./profiles";

// Radius and height in metres, from a section through the casting.
export const castings: Record<
  | "hydrant"
  | "coupling"
  | "binLiner"
  | "shade"
  | "lens"
  | "insulator"
  | "barrel"
  | "bollard",
  number[][]
> = {
  hydrant: [
    [0.168, 0],
    [0.177, 0.009],
    [0.177, 0.057],
    [0.171, 0.068],
    [0.129, 0.071],
    [0.119, 0.102],
    [0.113, 0.128],
    [0.113, 0.263],
    [0.125, 0.273],
    [0.131, 0.292],
    [0.131, 0.304],
    [0.149, 0.308],
    [0.149, 0.33],
    [0.139, 0.336],
    [0.139, 0.357],
    [0.142, 0.39],
    [0.142, 0.681],
    [0.154, 0.696],
    [0.176, 0.701],
    [0.182, 0.71],
    [0.182, 0.735],
    [0.168, 0.741],
    [0.169, 0.756],
    [0.16, 0.762],
    [0.154, 0.787],
    [0.147, 0.811],
    [0.128, 0.836],
    [0.095, 0.859],
    [0.057, 0.87],
    [0.003, 0.87],
  ],
  coupling: [
    [0.077, 0],
    [0.091, 0.02],
    [0.083, 0.045],
    [0.08, 0.096],
    [0.09, 0.101],
    [0.094, 0.108],
    [0.094, 0.134],
    [0.082, 0.138],
    [0.077, 0.158],
    [0.068, 0.17],
    [0.046, 0.175],
    [0.001, 0.175],
  ],
  binLiner: [
    [0.001, 0.038],
    [0.216, 0.038],
    [0.224, 0.054],
    [0.254, 0.842],
    [0.256, 0.905],
    [0.249, 0.924],
    [0.231, 0.924],
    [0.225, 0.883],
    [0.205, 0.097],
    [0.001, 0.097],
  ],
  shade: [
    [0.35, 0],
    [0.368, 0.009],
    [0.37, 0.028],
    [0.364, 0.045],
    [0.319, 0.054],
    [0.29, 0.082],
    [0.258, 0.113],
    [0.196, 0.146],
    [0.135, 0.164],
    [0.101, 0.169],
    [0.09, 0.179],
    [0.089, 0.214],
    [0.078, 0.222],
    [0.055, 0.224],
    [0.055, 0.3],
  ],
  lens: [
    [0.001, -0.178],
    [0.082, -0.17],
    [0.149, -0.153],
    [0.219, -0.112],
    [0.258, -0.064],
    [0.273, -0.014],
    [0.272, 0.019],
  ],
  insulator: [
    [0.035, 0],
    [0.048, 0.034],
    [0.075, 0.043],
    [0.076, 0.052],
    [0.058, 0.074],
    [0.039, 0.08],
    [0.041, 0.1],
    [0.069, 0.107],
    [0.069, 0.12],
    [0.041, 0.14],
    [0.041, 0.165],
    [0.061, 0.17],
    [0.057, 0.195],
    [0.035, 0.206],
    [0.026, 0.235],
    [0.022, 0.276],
    [0.006, 0.282],
  ],
  barrel: [
    [0.001, 0],
    [0.273, 0],
    [0.287, 0.011],
    [0.288, 0.031],
    [0.278, 0.04],
    [0.278, 0.255],
    [0.29, 0.265],
    [0.291, 0.28],
    [0.278, 0.292],
    [0.278, 0.526],
    [0.292, 0.536],
    [0.292, 0.55],
    [0.278, 0.562],
    [0.278, 0.792],
    [0.288, 0.8],
    [0.288, 0.819],
    [0.268, 0.826],
    [0.26, 0.81],
    [0.001, 0.81],
  ],
  bollard: [
    [0.103, 0],
    [0.116, 0.009],
    [0.116, 0.035],
    [0.098, 0.047],
    [0.087, 0.054],
    [0.082, 0.188],
    [0.061, 0.237],
    [0.06, 0.27],
    [0.07, 0.279],
    [0.07, 0.295],
    [0.052, 0.303],
    [0.04, 0.318],
  ],
};

export function lampArm() {
  const path: V[] = [];
  for (let i = 0; i <= 36; i++) {
    const a = (i * Math.PI) / 36;
    path.push([0, 0.616 * Math.sin(a), 0.793 * (1 - Math.cos(a))]);
  }
  return sweep(path, () => 0.041, 12);
}

// Gathered top, broad sagging base and irregular folds around the tied neck.
export function refuseBag() {
  return grid(22, 32, (t, u) => {
    const a = 2 * Math.PI * u;
    const crease = Math.sin(9 * a + 3 * t) + 0.44 * Math.cos(13 * a - 6 * t);
    const r =
      (0.026 + 0.515 * Math.pow(Math.sin(Math.PI * t), 0.55) * (1.31 - t)) *
      (1 + (0.038 + 0.083 * t * t) * crease + 0.052 * Math.sin(3 * a - 2 * t));
    return [
      r * Math.cos(a) + 0.055 * t * t,
      0.91 * t + 0.032 * crease * Math.sin(t * Math.PI),
      r * Math.sin(a),
    ];
  });
}

export type Put = (
  mat: Part["mat"],
  color: number,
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
export type Kit = {
  b: Put;
  line: (a: V, end: V, d: number, c?: number, mat?: Part["mat"]) => void;
  contact: (x: number, z: number, w: number, d: number, y?: number) => void;
  solid: (x: number, z: number, w: number, d: number) => void;
};
const iron = 0x343933,
  black = 0x181b1a,
  brass = 0xb69558,
  steel = 0x888983,
  cream = 0xe9deb6;
const { sin, cos, PI } = Math;
const half = PI / 2;
export function fixtures({ b, line, contact, solid }: Kit) {
  function upright(
    x: number,
    y: number,
    z: number,
    d: number,
    h: number,
    c = iron,
    form: Part["form"] = "rod",
    detail = false,
  ) {
    b("metal", c, x, y, z, d, h, d, 0, 0, 0, form, detail);
  }
  function flange(
    x: number,
    y: number,
    z: number,
    r: number,
    n: number,
    diameter: number,
  ) {
    for (let i = 0; i < n; i++) {
      const a = (i * PI * 2) / n;
      upright(
        x + r * cos(a),
        y,
        z + r * sin(a),
        diameter,
        0.023,
        steel,
        "nut",
        true,
      );
    }
  }
  function hydrant(x: number, z: number) {
    const red = 0xc53c23,
      oxide = 0x8b2919;
    solid(x, z, 0.642, 0.53);
    contact(x, z, 1.09, 0.92);
    b("cast", red, x, 0.15, z, 1, 1, 1, 0, 0, 0, "hydrant");
    flange(x, 0.229, z, 0.149, 8, 0.032);
    flange(x, 0.897, z, 0.164, 10, 0.028);
    upright(x, 0.493, z, 0.283, 0.009, black);
    upright(x, 1.026, z, 0.114, 0.029, oxide);
    upright(x, 1.067, z, 0.082, 0.067, brass, "nut");
    // Two side outlets and the larger road-facing outlet share a profiled neck.
    for (const a of [-half, 0, half]) {
      const scale = a === 0 ? 1.25 : 1;
      const mount = (d: number) => [x + sin(a) * d, 0.665, z + cos(a) * d] as V;
      b("cast", red, ...mount(0.101), scale, 1, scale, a, half, 0, "coupling");
      b(
        "metal",
        oxide,
        ...mount(0.199),
        scale * 0.173,
        0.014,
        scale * 0.173,
        a,
        half,
        0,
        "rod",
      );
      b(
        "metal",
        brass,
        ...mount(0.297),
        0.081 * scale,
        0.052,
        0.081 * scale,
        a,
        half,
        0,
        "nut",
      );
      for (let j = 0; j < 10; j++) {
        const roll = (2 * PI * j) / 10;
        const k = 0.097 * scale * cos(roll);
        b(
          "metal",
          oxide,
          x + sin(a) * 0.222 + k * cos(a),
          0.665 + 0.097 * scale * sin(roll),
          z + cos(a) * 0.222 - k * sin(a),
          0.019,
          0.036,
          0.017,
          a,
          0,
          roll,
          "box",
          true,
        );
      }
    }
    for (const side of [-1, 1]) {
      // Alternating link planes follow a hanging chain to the front cap.
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const yaw = side * Math.atan2(0.229, 0.181);
        const angle = Math.atan2(0.294, -0.236 * PI * cos(PI * t));
        b(
          "metal",
          0x665749,
          x + side * (0.236 - 0.181 * t),
          0.59 - 0.236 * sin(PI * t),
          z + 0.032 + 0.229 * t,
          0.023,
          0.044,
          0.023,
          yaw,
          0,
          side * angle,
          i % 2 ? "link" : "crossLink",
          true,
        );
      }
    }
  }
  function bin(x: number, z: number) {
    const green = 0x2c433d;
    solid(x, z, 0.62, 0.62);
    contact(x, z, 1.31, 1.26);
    b("metal", 0x111713, x, 0.152, z, 1, 1, 1, 0, 0, 0, "binLiner");
    // Recessed liner and crumpled paper visible through the opening.
    upright(x, 0.742, z, 0.421, 0.058, black);
    for (let i = 0; i < 6; i++) {
      const a = (2 * PI * i) / 6;
      b(
        "plaster",
        i % 3 ? 0xa19479 : 0xcdc7b6,
        x + 0.119 * sin(a),
        0.795,
        z + 0.119 * cos(a),
        0.144,
        0.114,
        0.176,
        a,
        0.44,
        a,
        "oval",
        true,
      );
    }
    upright(x, 0.195, z, 0.55, 0.086, green);
    for (let j = 0; j < 24; j++) {
      const a = (j * PI) / 12;
      b(
        "cast",
        j % 5 === 0 ? 0x526457 : green,
        x + 0.272 * sin(a),
        0.626,
        z + 0.272 * cos(a),
        0.052,
        0.833,
        0.021,
        a,
        0.045,
      );
      for (const y of [0.322, 0.981]) {
        const d = y < 0.5 ? 0.274 : 0.307;
        b(
          "metal",
          brass,
          x + d * sin(a),
          y,
          z + d * cos(a),
          0.014,
          0.013,
          0.013,
          a,
          half,
          0,
          "nut",
          true,
        );
      }
    }
    for (const [y, d, h] of [
      [0.237, 0.558, 0.043],
      [0.322, 0.551, 0.056],
      [0.981, 0.613, 0.059],
      [1.062, 0.627, 0.039],
    ]) {
      upright(x, y, z, d, h, green, "rim");
      upright(x, y + h * 0.5, z, d + 0.002, 0.009, steel, "rim", true);
    }
    b("cast", green, x, 1.081, z, 1, 1, 1, 0, 0, 0, "cap");
    for (const s of [-1, 1]) {
      b(
        "metal",
        brass,
        x,
        0.697,
        z + s * 0.293,
        0.257,
        0.191,
        0.034,
        0,
        0,
        0,
        "slat",
      );
      b("cast", green, x, 0.697, z + s * 0.312, 0.246, 0.18, 0.009);
      b(
        "sign:badge|LITTER",
        0xffffff,
        x,
        0.697,
        z + s * 0.318,
        0.221,
        0.153,
        1,
        s === 1 ? 0 : PI,
        0,
        0,
        "plane",
      );
    }
  }
  function lamp(x: number, z: number, a: number) {
    const pole = 0x2f3836,
      lampY = 5.17;
    solid(x, z, 0.38, 0.38);
    contact(x, z, 0.98, 0.97);
    upright(x, 2.785, z, 0.132, 5.27, pole);
    b("metal", pole, x, 0.15, z, 1, 1, 1, 0, 0, 0, "lampBase");
    flange(x, 0.206, z, 0.148, 6, 0.031);
    for (let i = 0; i < 12; i++) {
      const q = (2 * PI * i) / 12;
      upright(
        x + 0.107 * sin(q),
        0.572,
        z + 0.107 * cos(q),
        0.021,
        0.482,
        pole,
        "rail",
        true,
      );
    }
    for (const y of [0.972, 1.063, 4.98, 5.335, 5.413]) {
      upright(x, y, z, 0.186, 0.061, pole);
      upright(x, y + 0.031, z, 0.177, 0.012, brass);
    }
    b("metal", pole, x, 5.416, z, 1, 1, 1, a, 0, 0, "lampArm");
    const point = (d: number, y: number): V => [
      x + d * sin(a),
      y,
      z + d * cos(a),
    ];
    line(point(0, 4.98), point(0.593, 6.011), 0.046, pole);
    b(
      "metal",
      pole,
      ...point(0.232, 5.755),
      0.357,
      0.357,
      0.357,
      a + half,
      0,
      0,
      "ring",
      true,
    );
    const [hx, , hz] = point(1.586, lampY);
    b("cast", pole, hx, lampY, hz, 1, 1, 1, a, 0, 0, "shade");
    b("lantern", cream, hx, lampY, hz, 1, 1, 1, a, 0, 0, "lens");
    upright(hx, lampY + 0.192, hz, 0.182, 0.026, brass);
    upright(hx, lampY + 0.009, hz, 0.706, 0.027, brass);
    upright(hx, lampY - 0.174, hz, 0.124, 0.043, pole);
    for (let j = 0; j < 6; j++) {
      const q = (j * PI) / 3;
      for (let i = 0; i < 5; i++) {
        const arc = (n: number): V => [
          hx + 0.285 * sin(q) * cos(n * 0.305),
          lampY - 0.178 * sin(n * 0.305),
          hz + 0.285 * cos(q) * cos(n * 0.305),
        ];
        line(arc(i), arc(i + 1), 0.012, pole);
      }
    }
    return point(1.586, lampY - 0.618);
  }
  function streetSign(x: number, z: number, name: string) {
    solid(x, z, 0.22, 0.22);
    contact(x, z, 0.72, 0.72);
    upright(x, 1.754, z, 0.078, 3.208, 0x747672);
    b("metal", iron, x, 0.15, z, 1, 1, 1, 0, 0, 0, "bollard");
    flange(x, 0.19, z, 0.091, 4, 0.021);
    upright(x, 3.333, z, 0.105, 0.077, iron);
    b("metal", brass, x, 3.389, z, 0.097, 0.1, 0.097, 0, 0, 0, "oval");
    for (const [a, y, label] of [
      [half, 2.697, name],
      [0, 3.123, "STILLWATER AVE"],
    ] as const) {
      const w = a === 0 ? 1.821 : 1.493;
      upright(x, y - 0.184, z, 0.124, 0.063, iron);
      upright(x, y + 0.184, z, 0.124, 0.056, iron);
      b("metal", 0xb8b8a6, x, y, z, w + 0.029, 0.354, 0.118, a, 0, 0, "slat");
      for (const s of [-1, 1]) {
        const q = a + (s === 1 ? 0 : PI);
        const at = (d: number, u = 0): V => [
          x + d * sin(q) + u * cos(q),
          y,
          z + d * cos(q) - u * sin(q),
        ];
        b("metal", 0x135344, ...at(0.063), w, 0.331, 0.012, q);
        b(
          `sign:street|${label}`,
          0xffffff,
          ...at(0.071),
          w - 0.053,
          0.292,
          1,
          q,
          0,
          0,
          "plane",
        );
        for (const edge of [-1, 1])
          b(
            "metal",
            steel,
            ...at(0.073, edge * (w / 2 - 0.063)),
            0.022,
            0.012,
            0.022,
            q,
            half,
            0,
            "nut",
            true,
          );
      }
    }
  }
  return { lamp, streetSign, bin, hydrant };
}
