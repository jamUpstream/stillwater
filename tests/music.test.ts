import { expect, it } from "vitest";
import { score, loopSeconds } from "../src/audio/music";

it("keeps the composition while varying timing and touch by seed", () => {
  const a = score("14"),
    b = score("Bayview");
  expect(a).toEqual(score("14"));
  expect(a).not.toEqual(b);
  const pitches = (notes: typeof a) =>
    notes.map((n) => n.key).sort((x, y) => x - y);
  expect(pitches(a)).toEqual(pitches(b));
});

it("queues both instruments in time order across the two-minute loop", () => {
  const notes = score("14");
  expect(notes.some((n) => n.pad)).toBe(true);
  expect(notes.some((n) => !n.pad)).toBe(true);
  let last = 0;
  for (const n of notes) {
    expect(n.at).toBeGreaterThanOrEqual(last);
    expect(n.at).toBeLessThan(loopSeconds);
    expect(n.at - last).toBeLessThan(4);
    expect(n.level).toBeGreaterThan(0);
    last = n.at;
  }
  expect(loopSeconds - last + notes[0].at).toBeLessThan(4);
});
