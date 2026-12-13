import { random } from "./random";
import type { Part, Rect, V } from "./block";
import { litter } from "./tree";

export type Flight = {
  start: V;
  landing: V;
  tint: number;
  phase: number;
  period: number;
  size: number;
  spin: number;
};
export function flights(seed: string, parts: Part[], solids: Rect[]) {
  const out: Flight[] = [];
  const r = random(seed + " autumn");
  const leaves = parts.filter(
    (p) => p.form === "leaf" && !p.detail && p.at[1] > 3.25,
  );
  const partsWithBeds = parts.filter((p) => p.form === "trunk");
  for (const tree of partsWithBeds) {
    const [x, , z] = tree.at,
      side = Math.sign(x);
    const candidates = leaves.filter(
      ({ at }) => Math.abs(at[2] - z) < 3 && Math.abs(at[0] - x) < 1.65,
    );
    if (!candidates.length) continue;
    for (let i = 0; i < 24; i++) {
      const leaf = candidates[Math.floor(r() * candidates.length)];
      const start = leaf.at;
      const dx = side * (6.45 + r() * 1.21),
        dz = start[2] + r() * 3.3 - 1.18;
      if (
        solids.some(
          (b) =>
            Math.abs(dx - b.x) < b.w * 0.5 + 0.13 &&
            Math.abs(dz - b.z) < b.d * 0.5 + 0.18,
        )
      )
        continue;
      if (
        partsWithBeds.some(
          (b) => Math.abs(dx - b.at[0]) < 0.78 && Math.abs(dz - b.at[2]) < 0.9,
        )
      )
        continue;
      const landing: V = [dx, 0.17, dz];
      out.push({
        start,
        landing,
        phase: (i + r()) / 24,
        period: 11 + r() * 9,
        size: 0.106 + r() * 0.096,
        spin: (0.78 + r() * 0.51) * (i % 2 === 0 ? 1 : -1),
        tint: litter[i % litter.length],
      });
    }
  }
  return out;
}
export function pose(f: Flight, time: number) {
  // Accelerate off the branch, drift under drag, then damp the roll before landing.
  const t = (time / f.period + f.phase) % 1;
  const u = Math.min(1, t / 0.61),
    fade = Math.max(0.0001, Math.min(1, t * 36, (1 - t) * 8));
  const theta = 2 * Math.PI * f.phase + u * f.spin * 17;
  const travel = (u - 0.0625 * (1 - Math.exp(-16 * u))) / 0.9375;
  const wave = Math.sin(Math.PI * u);
  const flutter = Math.min(1, (1 - u) * 8);
  const tilt =
    Math.PI / 2 +
    flutter * (0.73 * Math.sin(theta) + 0.36 * Math.cos(2 * theta));
  const x =
    f.start[0] +
    (f.landing[0] - f.start[0]) * u +
    wave * 0.37 * Math.sin(theta * 0.81);
  const y =
    f.start[1] +
    (f.landing[1] - f.start[1]) * Math.min(1, travel) +
    wave * 0.12 * Math.sin(theta * 1.56);
  const z =
    f.start[2] +
    (f.landing[2] - f.start[2]) * u +
    wave * 0.58 * Math.cos(theta * 0.68);
  return {
    x,
    y,
    z,
    tilt,
    roll: flutter * 0.98 * Math.cos(theta * 0.82),
    yaw: theta * 0.74,
    length: fade * f.size,
  };
}
