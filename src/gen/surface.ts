import { random } from "./random";
export const finishes = [
  "asphalt",
  "concrete",
  "brick",
  "plaster",
  "metal",
  "glass",
  "wood",
  "leaf",
  "paint",
  "bark",
  "soil",
  "grass",
  "cast",
] as const;
export type Finish = (typeof finishes)[number];
// RGBA holds reflectance, two tangent slopes and cavity visibility.
export function surface(seed: string, kind: Finish, n = 512) {
  const r = random(seed + kind),
    data = new Uint8Array(n * n * 4),
    h = new Float32Array(n * n);
  const fields = [4, 16, 64, 128].map((size) => {
    const values = Float32Array.from({ length: size * size }, () => r() - 0.5);
    return (x: number, y: number) => {
      x *= size / n;
      y *= size / n;
      const a = x | 0,
        b = y | 0,
        u = x - a,
        v = y - b;
      const row = (j: number) =>
        values[j * size + a] * (1 - u) +
        values[j * size + ((a + 1) % size)] * u;
      return row(b) * (1 - v) + row((b + 1) % size) * v;
    };
  });
  const bricks = Array.from({ length: 256 }, () => r());
  for (let i = 0; i < h.length; i++) {
    const x = i % n,
      y = (i / n) | 0,
      g = r() - 0.5;
    const noise =
      fields[0](x, y) * 0.34 +
      fields[1](x, y) * 0.24 +
      fields[2](x, y) * 0.19 +
      fields[3](x, y) * 0.23;
    let v = 0.78 + noise + g * 0.28,
      ao = 0.97,
      z = v;
    if (kind === "brick") {
      const row = y >> 4,
        bx = (x + (row % 2) * 32) % 512,
        edge =
          Math.min(bx % 64, 64 - (bx % 64), y % 16, 16 - (y % 16)) + g * 0.9;
      v = 0.58 + bricks[(bx >> 6) + row * 8] * 0.34 + noise * 0.85 + g * 0.28;
      if (edge < 1.2) {
        v = 0.34 + g * 0.25;
        ao = 0.59;
        z -= 0.65;
      } else if (edge < 2.1) {
        ao = 0.82;
        z -= 0.23;
      }
    } else if (kind === "asphalt") {
      v += g * 0.56 - noise * 0.34;
      z = v;
      ao = g < -0.38 ? 0.68 : 1;
    } else if (kind === "soil") {
      const grit = fields[3](x, y) + 0.38 * g;
      v = 0.62 + noise * 1.7 + 0.43 * g + (grit > 0.23 ? 0.23 : 0);
      z = grit + noise * 1.71;
      ao = Math.min(1, 0.76 + grit * 0.34);
    } else if (kind === "grass") {
      v =
        0.81 + noise * 0.69 + 0.11 * Math.sin(x * 0.79 + noise * 6) + g * 0.09;
      z = v * 0.6;
    } else if (kind === "bark") {
      const shift =
        fields[0](x, y) * 19 + fields[1](x, y) * 6 + fields[2](x, y) * 1.7;
      const grain = ((x + shift) * Math.PI) / 6.4;
      const groove =
        Math.pow(Math.abs(Math.sin(grain + noise * 1.5)), 9) *
        (0.84 + 0.68 * fields[1](x, y));
      const scar = Math.pow(Math.abs(Math.sin(grain * 0.43 + noise * 6)), 13);
      const fine = Math.sin(grain * 3 + noise * 7);
      v =
        0.81 +
        noise * 0.98 +
        fine * 0.089 +
        g * 0.25 -
        0.27 * groove -
        0.14 * scar;
      ao = 1 - 0.43 * groove;
      z = v - 0.53 * groove;
    } else if (kind === "wood") {
      const grain = y * 0.49 + fields[0](x, y) * 15 + fields[1](x, y) * 1.6;
      v =
        0.76 +
        g * 0.21 +
        noise * 0.81 +
        0.069 * Math.sin(grain) +
        0.088 * Math.sin(grain * 3 + noise * 4);
      z = v;
    } else if (kind === "cast") {
      const pits = noise + g * 0.16;
      const chip = pits < -0.185;
      v = 0.84 + noise * 0.8 + g * 0.141 - (chip ? 0.26 : 0);
      ao = chip ? 0.78 : 0.97;
      z = 0.24 * g + 0.24 * noise - (chip ? 0.44 : 0);
    } else if (kind === "glass" || kind === "metal") {
      v = 0.93 + noise * 0.21 + g * 0.045;
      z = v * 0.12;
    } else if (kind === "leaf") {
      v += 0.12 * Math.sin((x + y) * 0.28);
      z = v;
    } else if (kind === "paint") {
      v -= r() < 0.1 ? 0.5 : 0;
    }
    h[i] = z;
    data[4 * i] = Math.max(10, Math.min(255, 255 * v));
    data[i * 4 + 3] = ao * 255;
  }
  const slope = (v: number) => Math.min(255, Math.max(0, 128 + v * 108));
  for (let i = 0; i < h.length; i++) {
    data[4 * i + 1] = slope(h[i] - h[i % n === n - 1 ? i - n + 1 : i + 1]);
    data[4 * i + 2] = slope(h[i] - h[(i + n) % h.length]);
  }
  return data;
}
