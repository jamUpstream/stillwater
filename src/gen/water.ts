import { random } from "./random";
const n = 512;
export const inlets = [-15.96, 6.84] as const;
export const drainX = 4.723;
function grate(x: number, z: number) {
  const local = ((z * Math.sign(x) + 125) % 50) - 25;
  return (
    Math.abs(Math.abs(x) - drainX) < 0.26 &&
    inlets.some((i) => Math.abs(local - i) < 0.521)
  );
}
export const road = {
  waterHeight: 0.013,
  gutter: 4.55,
  width: 0.68,
  depth: 0.255,
  crown: 0.09,
};
export const scaleX = 30.7,
  scaleZ = 41.3;
// Periodic height field shared by the water shader and foot contact audio.
export function drainage(seed: string) {
  const r = random(seed + "/basins");
  const layers = [13, 29, 61, 139, 283].map((m, i) => {
    const grid = Float32Array.from({ length: m * m }, () => r() - 0.5);
    const smooth = (t: number) => t * t * (3 - 2 * t);
    const weight = [0.58, 0.31, 0.17, 0.1, 0.072][i];
    return (u: number, v: number) => {
      const x = u * m,
        y = v * m,
        a = Math.floor(x),
        b = Math.floor(y),
        t = smooth(x - a),
        s = smooth(y - b);
      const row = (j: number) =>
        grid[j * m + a] * (1 - t) + grid[j * m + ((a + 1) % m)] * t;
      return weight * (row(b) * (1 - s) + row((b + 1) % m) * s);
    };
  });
  const data = new Uint8Array(n * n);
  for (let i = 0; i < data.length; i++) {
    let level = 0.5;
    for (const layer of layers)
      level += layer((i % n) / n, Math.floor(i / n) / n);
    data[i] = Math.round(255 * Math.max(0, Math.min(1, level)));
  }
  // Sample between texel centers just like the bilinear road texture.
  function readLevel(x: number, z: number) {
    const u = (x * n) / scaleX - 0.5,
      v = (z * n) / scaleZ - 0.5;
    const i = Math.floor(u),
      j = Math.floor(v);
    const wrap = (a: number) => ((a % n) + n) % n;
    const row = (y: number) => {
      const offset = wrap(y) * n;
      return (
        data[offset + wrap(i)] * (1 - (u - i)) +
        data[offset + wrap(i + 1)] * (u - i)
      );
    };
    return (row(j) * (1 - (v - j)) + row(j + 1) * (v - j)) / 255;
  }
  return {
    data,
    n,
    pooled(x: number, z: number) {
      if (grate(x, z)) return false;
      const gutter = Math.max(
        0,
        1 - Math.abs(Math.abs(x) - road.gutter) / road.width,
      );
      const crown = Math.max(0, 1 - Math.abs(x) / road.gutter);
      return readLevel(x, z) + road.depth * gutter - road.crown * crown > 0.58;
    },
  };
}
