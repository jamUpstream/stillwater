// Reserve the leftmost stop for autofocus. Log spacing gives more control
// when framing something within arm's reach.
export function focusMeters(stop: number) {
  return stop === 0 ? 0 : 0.4 * 150 ** ((stop - 1) / 99);
}

// At 50% the shutter is open for 1/120 s. Limit exposure to one frame.
export function shutterFraction(dt: number, strength: number) {
  return dt > 0 ? Math.min(1, strength / (6000 * dt)) : 0;
}
