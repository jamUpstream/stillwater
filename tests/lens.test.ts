import { expect, it } from "vitest";
import { focusMeters, shutterFraction } from "../src/render/lens";

it("reserves zero for autofocus and increases manual focus from 40 cm to 60 m", () => {
  expect(focusMeters(0)).toBe(0);
  expect(focusMeters(1)).toBeCloseTo(0.4);
  expect(focusMeters(100)).toBeCloseTo(60);
  for (let i = 1; i <= 100; i++)
    expect(focusMeters(i)).toBeGreaterThan(focusMeters(i - 1));
});

it("keeps shutter time constant at different frame rates and caps it at one frame", () => {
  expect(shutterFraction(0, 50)).toBe(0);
  expect(shutterFraction(1 / 120, 100)).toBe(1);
  for (const hz of [24, 30, 60, 90, 120]) {
    const dt = 1 / hz;
    expect(shutterFraction(dt, 50) * dt).toBeCloseTo(1 / 120, 6);
  }
});
