import { lampArm, refuseBag } from "../src/gen/fixtures";
import { trunk } from "../src/gen/tree";
import { flights, pose } from "../src/gen/autumn";
import { block } from "../src/gen/block";
import { expect, it } from "vitest";
import { handle, hood, tuft, limbMesh, blade } from "../src/gen/profiles";
import { Walker } from "../src/player/walker";

it("builds finite indexed strips with no collapsed triangles", () => {
  for (const geo of [
    trunk(),
    handle(),
    hood(),
    lampArm(),
    refuseBag(),
    tuft("14"),
    tuft("14", true),
    ...block("14", 1, 0).limbs.map(limbMesh),
    blade(),
  ]) {
    const { indices, positions } = geo;
    expect(positions.every(Number.isFinite)).toBe(true);
    expect(indices.length % 3).toBe(0);
    let min = Infinity;
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices
        .slice(i, i + 3)
        .map((k) => positions.slice(k * 3, k * 3 + 3));
      const [x, y, z] = b.map((v, j) => v - a[j]),
        [u, v, w] = c.map((val, j) => val - a[j]);
      min = Math.min(
        min,
        Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u),
      );
    }
    expect(min).toBeGreaterThan(1e-10);
  }
});
it("keeps both sides of the avenue free of obstacles up to the curb", () => {
  for (const side of [-1, 1]) {
    const lot = block("14", side, 0);
    expect(lot.solids.every((s) => Math.abs(s.x) - s.w / 2 >= 5)).toBe(true);
    expect(lot.parts.filter((p) => p.form === "handle")).toHaveLength(4);
    expect(lot.limbs).toHaveLength(45);
  }
});
it("crouches smoothly and bounds vertical look", () => {
  const p = new Walker([], []);
  p.y = 0;
  p.keys.add("KeyC");
  p.keys.add("ArrowUp");
  for (let i = 0; i < 100; i++) p.tick(0.016, 0, () => {});
  expect(p.tick(0.016, 0, () => {})).toBeCloseTo(1.13);
  expect(p.pitch).toBeCloseTo(1.52);
  p.keys.clear();
  for (let i = 0; i < 100; i++) p.tick(0.016, 0, () => {});
  expect(p.tick(0.016, 0, () => {})).toBeCloseTo(1.7);
});
it("drops seeded leaves from real crowns and settles them clear of obstacles", () => {
  const b = block("14", 1, 0);
  const drops = flights("14", b.parts, b.solids);
  expect(drops.length).toBeGreaterThan(40);
  expect(drops).toEqual(flights("14", b.parts, b.solids));
  const origins = new Set(
    b.parts.filter((p) => p.form === "leaf" && p.at[1] > 3).map((p) => p.at),
  );
  for (const d of drops) {
    expect(origins.has(d.start)).toBe(true);
    const mid = pose({ ...d, phase: 0 }, d.period * 0.31);
    expect(mid.y).toBeLessThan(d.start[1]);
    expect(mid.y).toBeGreaterThan(0.17);
    const landed = pose({ ...d, phase: 0 }, d.period * 0.85);
    expect(landed.y).toBeCloseTo(0.17);
    expect(landed.tilt).toBeCloseTo(Math.PI / 2);
    expect(
      b.solids.some(
        (s) =>
          Math.abs(landed.x - s.x) < s.w / 2 &&
          Math.abs(landed.z - s.z) < s.d / 2,
      ),
    ).toBe(false);
  }
});

it("pairs each hanging sign with its storefront and a matching reverse face", () => {
  for (const side of [-1, 1]) {
    const lot = block("14", side, 0);
    const signs = lot.parts.filter((p) => p.mat.startsWith("sign:"));
    const fronts = signs.filter((p) => p.mat.startsWith("sign:front|"));
    expect(fronts).toHaveLength(6);
    expect(new Set(fronts.map((p) => p.mat.split("|")[3])).size).toBe(6);
    expect(
      new Set(fronts.slice(0, 3).map((p) => p.mat.split("|")[4])).size,
    ).toBe(3);
    expect(lot.parts.some((p) => p.form === "hood")).toBe(true);
    const blades = signs.filter((p) => p.mat.startsWith("sign:blade|"));
    expect(blades.length).toBeGreaterThanOrEqual(4);
    for (const sign of blades) {
      expect(
        fronts.some((p) => p.mat === sign.mat.replace("blade|", "front|")),
      ).toBe(true);
      const pair = blades.filter((p) => p.mat === sign.mat);
      expect(pair).toHaveLength(2);
      expect(Math.abs(pair[0].rot[1] - pair[1].rot[1])).toBeCloseTo(Math.PI);
    }
  }
});

it("fills tree beds with dense grass rooted inside the edging and outside the trunk", () => {
  const parts = block("14", 1, 0).parts;
  const beds = parts.filter((p) => p.mat === "soil");
  const grass = parts.filter((p) => p.form === "tuft");
  expect(beds).toHaveLength(3);
  for (const bed of beds) {
    const roots = grass.filter(
      ({ at }) =>
        Math.abs(at[0] - bed.at[0]) < 0.61 &&
        Math.abs(at[2] - bed.at[2]) < 0.72,
    );
    expect(roots.length).toBeGreaterThan(560);
    expect(
      roots.every(
        ({ at }) => Math.hypot(at[0] - bed.at[0], at[2] - bed.at[2]) >= 0.285,
      ),
    ).toBe(true);
    expect(roots.some((p) => p.size[1] > 0.18)).toBe(true);
    expect(roots.some((p) => p.size[1] < 0.08)).toBe(true);
  }
});

it("mounts a pair of readable, opposing faces on every street blade", () => {
  const lot = block("14", 1, 0);
  const plates = lot.parts.filter((p) => p.mat.startsWith("sign:street|"));
  expect(plates.length).toBe(8);
  expect(new Set(plates.map((p) => p.mat)).size).toBe(3);
  for (let i = 0; i < plates.length; i += 2) {
    expect(plates[i].mat).toEqual(plates[i + 1].mat);
    expect(Math.abs(plates[i].rot[1] - plates[i + 1].rot[1])).toBeCloseTo(
      Math.PI,
    );
  }
  expect(lot.parts.filter((p) => p.form === "shade")).toHaveLength(4);
  expect(lot.parts.filter((p) => p.form === "lampArm")).toHaveLength(4);
  expect(lot.parts.filter((p) => p.form === "coupling")).toHaveLength(3);
});
