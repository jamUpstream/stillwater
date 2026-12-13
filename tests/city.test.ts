import { describe, it, expect } from "vitest";
import { district, roads, surround } from "../src/gen/city";
import { surface, finishes } from "../src/gen/surface";
import { Walker, inside } from "../src/player/walker";
import type { Rect } from "../src/gen/block";

const overlap = (a: Rect, b: Rect) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 &&
  Math.abs(a.z - b.z) < (a.d + b.d) / 2;

describe("seeded generation", () => {
  it("reproduces every district component and map", () => {
    const a = district("sample"),
      b = district("sample");
    for (const lot of a)
      expect(JSON.stringify(lot)).toBe(JSON.stringify(b.next().value));
    expect(surround("sample")).toEqual(surround("sample"));
    for (const kind of finishes) {
      const first = surface("sample", kind);
      expect(first.every((v, i) => Number.isFinite(v))).toBe(true);
      const second = surface("sample", kind);
      expect(second.every((v, i) => first[i] === v)).toBe(true);
    }
    expect(district("sample").next().value!.walls).not.toEqual(
      district("other").next().value!.walls,
    );
  }, 30000);
  it("keeps buildings clear of each other, roads and spawn over 100 seeds", () => {
    for (let seed = 0; seed < 100; seed++) {
      const walls: Rect[] = [];
      for (const lot of district(String(seed))) {
        for (const wall of lot.walls) {
          if ([...roads, ...walls].some((b) => overlap(b, wall)))
            throw Error("Overlap on seed " + seed);
          walls.push(wall);
        }
        if (lot.solids.some((s) => inside(7.22, 10.6, s, 0.31)))
          throw Error("Blocked spawn " + seed);
        // The central line must fit the walker's full 31 cm collision margin.
        if (lot.solids.some((o) => Math.abs(o.x - lot.walk.x) < o.w / 2 + 0.31))
          throw Error("Blocked alley " + seed);
      }
      expect(walls.length).toBe(36);
    }
  }, 60000);
});
describe("walker", () => {
  const lots = [...district("14")],
    solids = lots.flatMap((l) => l.solids);
  const walker = () =>
    new Walker(
      solids,
      lots.map((l) => l.walk),
    );
  it("stops at a wall even during a jump or an unusually long frame", () => {
    const p = walker();
    p.x = 7.1;
    p.z = -3;
    p.keys.add("Space");
    p.tick(0.05, false, () => {});
    expect(p.air).toBeGreaterThan(0);
    p.move(55, 0);
    expect(p.x).toBeLessThan(8.6);
    expect(solids.some((s) => inside(p.x, p.z, s, 0.31))).toBe(false);
    for (let i = 0; i < 100; i++) p.tick(0.016, false, () => {});
    expect(p.air).toBe(0);
  });
  it("walks the full length of all six service alleys", () => {
    for (const lot of lots) {
      const p = walker();
      p.x = lot.walk.x;
      p.z = lot.walk.z + 20;
      p.move(0, -40);
      expect(p.z).toBeCloseTo(lot.walk.z - 20);
    }
  });
  it("blocks a prop and slides along it", () => {
    const p = new Walker([{ x: 1, z: 1, w: 1, d: 1 }], []);
    p.x = 0;
    p.z = 1;
    p.move(3, 0.2);
    expect(p.x).toBeLessThan(0.2);
    expect(p.z).toBeCloseTo(1.2);
  });
  it("bounds both ends of the road and both cross streets", () => {
    const p = walker();
    p.x = p.z = 0;
    p.move(0, 300);
    expect(p.z).toBeCloseTo(74, 0);
    p.move(0, -300);
    expect(p.z).toBeCloseTo(-74, 0);
    p.z = 25;
    p.move(300, 0);
    expect(p.x).toBeCloseTo(41, 0);
    p.move(-300, 0);
    expect(p.x).toBeCloseTo(-41, 0);
  });
  it("eases over a curb and lands safely", () => {
    const p = walker();
    p.x = 5.4;
    p.z = -3;
    p.y = 0;
    expect(p.tick(0.016, false, () => {})).toBeGreaterThan(1.7);
    expect(p.y).toBeLessThan(0.15);
    for (let i = 0; i < 50; i++) p.tick(0.016, false, () => {});
    expect(p.y).toBeCloseTo(0.15);
  });
});
