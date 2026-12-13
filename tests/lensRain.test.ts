import { expect, it } from "vitest";
import { LensRain, lensHeight, lensWidth } from "../src/gen/lensRain";

function advance(
  lens: LensRain,
  seconds: number,
  pitch: number,
  exposed = true,
) {
  for (let i = 0; i < seconds * 60; i++)
    lens.step(1 / 60, pitch, 16 / 9, exposed);
}

it("stays dry at walking pitch and in shelter, accumulating more rain at higher angles", () => {
  const low = new LensRain("14"),
    high = new LensRain("14");
  advance(low, 1, 0.084);
  advance(low, 1, -0.5);
  advance(low, 1, 1.3, false);
  expect(low.drops).toHaveLength(0);
  advance(low, 2, 0.34);
  advance(high, 2, 1.4);
  expect(low.drops.length).toBeGreaterThan(0);
  expect(high.drops.length).toBeGreaterThan(low.drops.length);
  advance(high, 15, 1.4);
  expect(high.drops.length).toBeLessThanOrEqual(160);
});

it("reproduces the drop pattern for the same seed and wipes it on reset", () => {
  const a = new LensRain("Bayview"),
    b = new LensRain("Bayview");
  advance(a, 2, 1.35);
  advance(b, 2, 1.35);
  expect(a.drops).toEqual(b.drops);
  const field = new Uint8Array(lensWidth * lensHeight);
  a.draw(field, 16 / 9);
  expect(field.some((h) => h > 80)).toBe(true);
  a.clear();
  a.draw(field, 16 / 9);
  expect(field.some((h) => h > 0)).toBe(false);
});

it("retains drops after lowering the camera, moves them down and dries completely", () => {
  const lens = new LensRain("14");
  advance(lens, 2, 1.4);
  const drop = lens.drops.find((d) => d.radius > 0.015 && d.y < 0.75)!;
  const y = drop.y;
  advance(lens, 0.3, 0);
  expect(drop.y).toBeGreaterThan(y);
  expect(lens.drops.length).toBeGreaterThan(0);
  advance(lens, 4, 0);
  expect(lens.drops.length).toBe(0);
});
