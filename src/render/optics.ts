import type { Node, TextureNode, PerspectiveCamera } from "three/webgpu";
import {
  Fn,
  If,
  float,
  ivec2,
  screenSize,
  uniform,
  vec2,
  vec4,
  texture,
} from "three/tsl";

// Both effects sample the resolved HDR image, before the display transform.
// The same points cover a disc, a shutter interval or a combination of both.
export function optics(
  camera: PerspectiveCamera,
  color: TextureNode,
  depth: TextureNode,
  velocity: TextureNode,
  occlusion: TextureNode,
  uv: Node<"vec2">,
) {
  const enabled = uniform(1),
    focus = uniform(0),
    shutter = uniform(0);
  const inverseDistance = (at: Node<"vec2">) => {
    const pixel = ivec2(at.mul(screenSize).clamp(vec2(0), screenSize.sub(1)));
    const z = depth.load(pixel).r;
    return z
      .oneMinus()
      .mul(1 / camera.near - 1 / camera.far)
      .add(1 / camera.far);
  };
  const base = color.sample(uv).rgb;
  const image = Fn(() => {
    const radius = float(0).toVar(),
      trail = vec2(0).toVar();
    const center = float(0).toVar();
    const scale = screenSize.y.div(1080);
    If(enabled.greaterThan(0), () => {
      center.assign(inverseDistance(uv));
      const plane = focus.max(0.35).reciprocal().toVar();
      If(focus.equal(0), () => {
        // Discard the nearest and farthest reading to ignore small foreground
        // details passing through the focus area, such as falling leaves.
        const samples = [
          [0, 0],
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ].map(([x, y]) =>
          inverseDistance(vec2(0.5 + x * 0.008, 0.5 + y * 0.012)).clamp(
            1 / 60,
            2.5,
          ),
        );
        const sum = samples.reduce((a, b) => a.add(b));
        const lo = samples.reduce((a, b) => a.min(b));
        const hi = samples.reduce((a, b) => a.max(b));
        plane.assign(sum.sub(lo).sub(hi).div(3));
      });
      radius.assign(
        center.sub(plane).abs().sub(0.03).mul(8.5).clamp(0, 6).mul(scale),
      );
    });
    If(shutter.greaterThan(0), () => {
      // NDC motion to pixels, accounting for the inverted texture Y axis.
      const delta = texture(velocity, uv, 0)
        .xy.mul(vec2(0.5, -0.5))
        .mul(screenSize)
        .mul(shutter);
      const cap = scale.mul(16);
      trail.assign(delta.mul(cap.div(delta.length().max(cap))));
    });
    const spread = radius.max(trail.length().mul(0.5));
    const result = base.toVar();
    const amount = spread.smoothstep(0.32, 1.28);
    If(spread.greaterThan(0.32), () => {
      const total = float(1).toVar(),
        sum = base.mul(texture(occlusion, uv, 0).r).toVar();
      // Opposite tap pairs keep the centroid stable even on fast pans.
      for (let i = 0; i < 8; i++) {
        const a = i * 2.399963,
          r = Math.sqrt((i + 0.5) / 8);
        const disc = vec2(Math.cos(a) * r, Math.sin(a) * r);
        const offset = disc
          .mul(radius)
          .add(trail.mul((((i * 5) % 8) + 1) / 16))
          .div(screenSize);
        for (const sign of [-1, 1]) {
          const at = uv.add(offset.mul(sign));
          // Keep a blurred background from picking up sharp foreground trim.
          const nearer = inverseDistance(at).sub(center);
          const weight = nearer.smoothstep(0.04, 0.26).mul(enabled).oneMinus();
          // Set coordinates and mip level together. Cloning a pass texture
          // again for .level() would discard its offset coordinates.
          sum.addAssign(
            texture(color, at, 0)
              .rgb.mul(texture(occlusion, at, 0).r)
              .mul(weight),
          );
          total.addAssign(weight);
        }
      }
      result.assign(sum.div(total));
    });
    return vec4(result, amount);
  })();
  return { enabled, focus, shutter, image };
}
