import { expect, it } from "vitest";
import { block } from "../src/gen/block";
import { limbMesh, handle } from "../src/gen/profiles";
import { Walker } from "../src/player/walker";
import { district, surround } from "../src/gen/city";
import { drainage, road, inlets, drainX } from "../src/gen/water";
import { respiration } from "../src/audio/sound";

it("seals every edge of bent armrests and limbs with opposite-facing neighbours", () => {
  for (const side of [-1, 1]) {
    const lot = block("14", side, 0);
    for (const { indices } of [handle(), ...lot.limbs.map(limbMesh)]) {
      const edges = new Set<number>();
      for (let i = 0; i < indices.length; i += 3) {
        for (let k = 0; k < 3; k++) {
          const a = indices[i + k],
            b = indices[i + ((k + 1) % 3)];
          if (!edges.delete(b * 65536 + a)) edges.add(a * 65536 + b);
        }
      }
      expect(edges.size).toBe(0);
    }
  }
});

it("keeps the reflection plane above crosswalks, patches and cracks", () => {
  const parts = [
    ...surround("14"),
    ...Array.from(district("14")).flatMap((b) => b.parts),
  ];
  const markings = parts.filter((p) => p.mat === "paint" && p.at[1] < 0.1);
  expect(markings.length).toBeGreaterThan(0);
  for (const p of [...markings, ...parts.filter((p) => p.mat === "asphalt")]) {
    // Cracks use horizontal cylinders with their length along local Y.
    const thickness = p.form === "rail" ? p.size[0] : p.size[1];
    expect(p.at[1] + thickness / 2).toBeLessThan(road.waterHeight);
  }
});

it("produces a reproducible mix of runoff and shallow water near both curbs", () => {
  const a = drainage("14"),
    b = drainage("14");
  expect(a.data.every((v, i) => v === b.data[i])).toBe(true);
  const wet = (x: number) =>
    Array.from({ length: 300 }, (_, i) => a.pooled(x, (i - 150) / 5)).filter(
      Boolean,
    ).length;
  for (const side of [-1, 1]) {
    expect(wet(4.55 * side)).toBeGreaterThan(wet(2 * side));
    expect(wet(4.55 * side)).toBeLessThan(300);
  }
});

it("changes stride with pace and emits a single impact when landing", () => {
  const p = new Walker([], []);
  p.keys.add("KeyW");
  let steps = 0,
    impacts = 0;
  const cycle = (n: number) => {
    for (let i = 0; i < n; i++)
      p.tick(1 / 60, false, (_, __, landed) => {
        steps++;
        if (landed) impacts++;
      });
  };
  cycle(240);
  expect(steps).toBe(7);
  steps = 0;
  p.keys.add("ShiftLeft");
  cycle(240);
  expect(steps).toBeGreaterThanOrEqual(12);
  expect(steps).toBeLessThanOrEqual(13);
  steps = 0;
  p.keys.clear();
  p.keys.add("Space");
  cycle(120);
  expect(steps).toBe(1);
  expect(impacts).toBe(1);
});

it("breathes faster and louder after exertion, with a quiet gap between breaths", () => {
  const idle = respiration(0.2, 0),
    run = respiration(0.2, 1);
  expect(run.period).toBeLessThan(idle.period);
  expect(run.level).toBeGreaterThan(idle.level);
  expect(respiration(0.4, 1).level).toBe(0);
  expect(respiration(0.7, 1).hz).toBeLessThan(run.hz);
});

it("keeps rain and splash audio out of the actual grates across the mirrored blocks", () => {
  const water = drainage("14");
  for (const side of [-1, 1])
    for (const row of [-1, 0, 1]) {
      const parts = block("14", side, row).parts;
      for (const local of inlets) {
        const x = side * drainX,
          z = row * 50 + local * side;
        const grate = parts.filter(
          (p) =>
            p.mat === "cast" &&
            Math.abs(p.at[0] - x) < 0.24 &&
            Math.abs(p.at[2] - z) < 0.52 &&
            p.at[1] < 0.013,
        );
        expect(grate.length).toBeGreaterThan(12);
        expect(
          grate.every((p) => p.at[1] + p.size[1] / 2 < road.waterHeight),
        ).toBe(true);
        expect(water.pooled(x, z)).toBe(false);
      }
    }
});
