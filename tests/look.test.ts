import { expect, it } from "vitest";
import { Walker } from "../src/player/walker";

it("follows the mouse smoothly at different render rates and settles at the same angle", () => {
  for (const frames of [1, 3, 6, 12]) {
    const p = new Walker([], []);
    const { yaw, pitch } = p;
    p.mouseLook(180, -90);
    p.mouseLook(20, -10);
    for (let i = 0; i < frames; i++) p.advanceLook(60 / frames, 60);
    expect(p.yaw).toBeCloseTo(yaw - 0.4 * (1 - Math.exp(-1)), 10);
    expect(p.pitch).toBeCloseTo(pitch + 0.2 * (1 - Math.exp(-1)), 10);
    p.advanceLook(1200, 60);
    expect(p.yaw).toBeCloseTo(yaw - 0.4, 8);
    expect(p.pitch).toBeCloseTo(pitch + 0.2, 8);
  }
});

it("keeps direct mouse control at zero and discards excess pitch at the limits", () => {
  const p = new Walker([], []);
  const start = p.yaw;
  p.mouseLook(-200, -5000);
  p.advanceLook(16, 0);
  expect(p.yaw).toBeCloseTo(start + 0.4);
  expect(p.pitch).toBeCloseTo(1.52);
  p.mouseLook(0, 10);
  p.advanceLook(16, 60);
  expect(p.pitch).toBeLessThan(1.52);
  p.mouseLook(0, 5000);
  p.advanceLook(16, 0);
  expect(p.pitch).toBeCloseTo(-1.52);
});

it("cancels unfinished turns and held keys on release", () => {
  const p = new Walker([], []);
  p.keys.add("KeyW");
  p.mouseLook(90, 50);
  p.advanceLook(10, 100);
  const { yaw, pitch } = p;
  p.releaseInput();
  p.advanceLook(250, 100);
  expect(p.keys.size).toBe(0);
  expect(p.yaw).toBe(yaw);
  expect(p.pitch).toBe(pitch);
});
