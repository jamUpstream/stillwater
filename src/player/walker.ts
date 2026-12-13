import type { Rect } from "../gen/block";
export const inside = (x: number, z: number, b: Rect, pad = 0) =>
  Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad;
const limitPitch = (pitch: number) => Math.max(-1.52, Math.min(1.52, pitch));

export class Walker {
  x = 7.22;
  z = 10.6;
  y = 0.15;
  yaw = 0.026;
  pitch = 0.084;
  phase = 0;
  speed = 0;
  velocity = 0;
  air = 0;
  bob = 0;
  crouch = 0;
  roll = 0;
  private remainingYaw = 0;
  private remainingPitch = 0;
  keys = new Set<string>();
  constructor(
    public obstacles: Rect[],
    public walks: Rect[],
  ) {}
  mouseLook(dx: number, dy: number) {
    this.remainingYaw -= dx * 0.002;
    // Clamp the intended angle so reversing at the sky or ground works immediately.
    this.remainingPitch =
      limitPitch(this.pitch + this.remainingPitch - dy * 0.002) - this.pitch;
  }
  advanceLook(elapsedMs: number, delayMs: number) {
    if (!this.remainingYaw && !this.remainingPitch) return;
    // Decay only the unapplied part of each turn, using elapsed time between renders.
    const settled =
      Math.max(Math.abs(this.remainingYaw), Math.abs(this.remainingPitch)) <
      1e-7;
    const amount =
      delayMs > 0 && !settled ? -Math.expm1(-elapsedMs / delayMs) : 1;
    this.remainingPitch =
      limitPitch(this.pitch + this.remainingPitch) - this.pitch;
    this.yaw += this.remainingYaw * amount;
    this.pitch += this.remainingPitch * amount;
    this.remainingYaw *= 1 - amount;
    this.remainingPitch *= 1 - amount;
  }
  releaseInput() {
    this.keys.clear();
    this.remainingYaw = this.remainingPitch = 0;
  }
  move(dx: number, dz: number) {
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
    const valid = (x: number, z: number) =>
      Math.abs(x) <= 41 &&
      Math.abs(z) <= 74 &&
      !this.obstacles.some((b) => inside(x, z, b, 0.31));
    for (let i = 0; i < count; i++) {
      if (valid(this.x + dx / count, this.z)) this.x += dx / count;
      if (valid(this.x, this.z + dz / count)) this.z += dz / count;
    }
  }
  tick(
    dt: number,
    sway: boolean | number,
    step: (concrete: boolean, speed: number, landed: boolean) => void,
  ) {
    const key = (k: string) => +this.keys.has(k);
    this.crouch +=
      (key("KeyC") * 0.57 - this.crouch) * (1 - Math.exp(-dt * 12));
    this.yaw += (key("ArrowLeft") - key("ArrowRight")) * dt * 1.6;
    this.pitch = limitPitch(
      this.pitch + (key("ArrowUp") - key("ArrowDown")) * dt * 1.25,
    );
    const f = key("KeyW") - key("KeyS"),
      s = key("KeyD") - key("KeyA"),
      l = Math.hypot(f, s);
    const speed =
      ((key("KeyC")
        ? 1.12
        : key("ShiftLeft") || key("ShiftRight")
          ? 5.1
          : 1.87) *
        dt) /
      Math.max(1, l);
    const c = Math.cos(this.yaw),
      a = Math.sin(this.yaw),
      x = this.x,
      z = this.z;
    this.move((s * c - f * a) * speed, (-f * c - s * a) * speed);
    const sidewalk = this.walks.some((b) => inside(this.x, this.z, b));
    this.y += ((sidewalk ? 0.15 : 0) - this.y) * (1 - Math.exp(-dt * 19));
    if (this.keys.delete("Space") && !this.air) this.velocity = 4;
    const airborne = this.air > 0;
    this.velocity -= dt * 10;
    this.air = Math.max(0, this.air + dt * this.velocity);
    // Leave head clearance at projecting shop canopies along the sidewalk.
    const canopy = this.walks.some(
      (w) =>
        Math.abs(this.z - w.z) < 16.9 &&
        Math.abs(Math.abs(this.x - w.x) - 13.35) < 0.96,
    );
    if (canopy && this.air > 0.43) {
      this.air = 0.43;
      this.velocity = Math.min(0, this.velocity);
    }
    if (!this.air) this.velocity = 0;
    const travel = Math.hypot(this.x - x, this.z - z);
    this.speed = dt > 0 ? travel / dt : 0;
    if (airborne && !this.air) {
      step(sidewalk, this.speed, true);
      this.phase = 0;
    } else if (!this.air) {
      // Longer strides at sprint speed avoid a rapid series of short walk steps.
      const stride = 0.58 + 0.207 * this.speed;
      this.phase += (Math.PI * travel) / stride;
      if (this.phase >= Math.PI) {
        step(sidewalk, this.speed, false);
        this.phase -= Math.PI;
      }
    }
    this.bob +=
      ((travel && sway && !this.air
        ? Number(sway) * 0.032 * Math.cos(2 * this.phase)
        : 0) -
        this.bob) *
      (1 - Math.exp(-dt * 22));
    this.roll +=
      ((travel && !this.air
        ? Math.sin(this.phase * 2) * Number(sway) * 0.006
        : 0) -
        this.roll) *
      (1 - Math.exp(-dt * 12));
    return this.y + this.air + 1.7 + this.bob - this.crouch;
  }
}
