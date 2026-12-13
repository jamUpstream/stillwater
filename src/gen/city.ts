import { block, type Part, type Rect } from "./block";
import { random } from "./random";
export const lots = [-1, 0, 1].flatMap((row) =>
  [-1, 1].map((side) => ({ side, row })),
);
export const roads: Rect[] = [
  ...[-42, 0, 42].map((x) => ({ x, z: 0, w: 10, d: 160 })),
  ...[-75, -25, 25, 75].map((z) => ({ x: 0, z, w: 94, d: 10 })),
];
export function* district(seed: string) {
  for (const { side, row } of lots) yield block(seed, side, row);
}
export function surround(seed: string) {
  const r = random("outer" + seed),
    parts: Part[] = [];
  function box(
    mat: Part["mat"],
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    parts.push({
      mat,
      tint,
      at: [x, y, z],
      size: [w, h, d],
      form: "box",
      detail: false,
      rot: [0, 0, 0],
    });
  }
  box("asphalt", 0x585653, 0, -0.05, 0, 440, 0.1, 440);
  for (const z of [-25, 25])
    for (const x of [-21, 21]) {
      for (const s of [-1, 1]) {
        box("paint", 0xbca260, x, 0.002, z + s * 0.115, 24, 0.004, 0.086);
        for (let i = -5; i < 5; i++)
          box(
            "paint",
            0xd3cfc4,
            x + s * 14.1,
            0.002,
            z + 0.94 * i + 0.47,
            2.6,
            0.004,
            0.44,
          );
      }
    }
  for (const side of [-1, 1])
    for (const lateral of [true, false]) {
      for (let j = -8; j <= 8; j++) {
        const along = j * 12,
          depth = (lateral ? 54 : 88) + r() * 4,
          levels = 3 + Math.floor(r() * 9);
        const facade = (
          mat: Part["mat"],
          color: number,
          a: number,
          y: number,
          b: number,
          w: number,
          h: number,
          d: number,
        ) =>
          lateral
            ? box(mat, color, b * side, y, a, d, h, w)
            : box(mat, color, a, y, b * side, w, h, d);
        facade(
          "brick",
          r() < 0.5 ? 0xa57e67 : 0x938a82,
          along,
          levels * 1.5,
          depth,
          11.94,
          levels * 3,
          13,
        );
        facade("metal", 0x5e5c57, along, levels * 3 + 0.6, depth, 5, 1.2, 5);
        for (let y = 0; y < levels; y++) {
          facade(
            "concrete",
            0xada296,
            along,
            y * 3 + 0.16,
            depth - 6.55,
            12,
            0.23,
            0.25,
          );
          for (let i = -2; i <= 2; i++)
            facade(
              r() < 0.17 ? "room" : "metal",
              0x38424b,
              along + i * 2.24,
              y * 3 + 1.6,
              depth - 6.52,
              1.38,
              1.87,
              0.1,
            );
        }
      }
    }
  return parts;
}
