import * as T from "three/webgpu";
import {
  cameraPosition,
  uv,
  uniform,
  attribute,
  reflector,
  texture,
  positionWorld as p,
  vec2,
  time,
  screenUV,
  positionLocal,
  vec3,
} from "three/tsl";
import { drainage, scaleX, scaleZ, road, inlets, drainX } from "../gen/water";
import { random } from "../gen/random";
import type { V } from "../gen/block";
export function weatherKit(seed: string, noise: T.Texture, lamps: V[]) {
  const group = new T.Group(),
    r = random(seed + "rain");
  const mirror = reflector({
    resolutionScale: 0.4,
    bounces: false,
    generateMipmaps: true,
  });
  mirror.target.rotation.x = -Math.PI / 2;
  const water = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
  });
  const field = drainage(seed);
  const basin = new T.DataTexture(field.data, field.n, field.n, T.RedFormat);
  basin.wrapS = basin.wrapT = T.RepeatWrapping;
  basin.minFilter = basin.magFilter = T.LinearFilter;
  basin.needsUpdate = true;
  const nightLevel = uniform(0);
  const n = texture(noise, p.xz.div(3.7));
  const edge = p.x
    .abs()
    .sub(road.gutter)
    .abs()
    .div(road.width)
    .oneMinus()
    .max(0);
  const level = texture(basin, p.xz.div(vec2(scaleX, scaleZ)))
    .r.add(edge.mul(road.depth))
    .sub(p.x.abs().div(road.gutter).oneMinus().max(0).mul(road.crown))
    .add(n.r.sub(0.74).mul(0.046));
  // The two curb inlets in each block are mirrored across the avenue.
  const along = p.z.mul(p.x.sign()).add(25).div(50).fract().mul(50).sub(25);
  const offsetZ = along.sub(inlets[0]).abs().min(along.sub(inlets[1]).abs());
  const offsetX = p.x.abs().sub(drainX);
  const open = offsetX
    .abs()
    .sub(0.235)
    .max(offsetZ.sub(0.48))
    .smoothstep(-0.04, 0.046);
  const runoff = offsetZ
    .smoothstep(0.48, 3.7)
    .oneMinus()
    .mul(offsetX.abs().smoothstep(0.041, 0.26).oneMinus());
  const puddle = level.add(runoff.mul(0.22)).smoothstep(0.53, 0.61).mul(open);
  const distance = cameraPosition.sub(p).length();
  const near = distance.smoothstep(4, 19).oneMinus();
  // Two staggered populations of impacts. Keep the outer wave inside
  // its cell and fade it before a new impact starts.
  function rings(freq: number, rate: number, offset: number) {
    const coord = p.xz.mul(freq).add(offset),
      cell = coord.floor();
    const seed = cell.dot(vec2(76.19, 21.37)).sin().mul(4532.61);
    const t = time.mul(rate).add(seed).fract();
    const radial = coord
      .fract()
      .sub(0.5)
      .add(vec2(seed.sin(), seed.mul(7).sin()).mul(0.13));
    const d = radial.length().sub(t.mul(0.34));
    const wave = d
      .mul(98)
      .sin()
      .mul(d.abs().mul(-32).exp())
      .mul(t.oneMinus())
      .mul(t.smoothstep(0, 0.062))
      .mul(near);
    return { slope: radial.mul(wave), light: wave.max(0) };
  }
  const a = rings(1.64, 1.27, 0.37),
    b = rings(2.67, 1.73, 0.91);
  const strength = puddle.mul(0.78).add(0.22);
  const wind = texture(
    noise,
    p.xz.div(vec2(8, 3)).add(vec2(time.mul(0.031), 0)),
  ).gb.sub(0.5);
  // Minify the reflected image over rough asphalt and at grazing angles.
  // Limit distant ripple motion to avoid subpixel flashes as the camera moves.
  mirror.levelNode = puddle
    .oneMinus()
    .mul(1.35)
    .add(distance.smoothstep(6, 42).mul(1.25))
    .add(0.28);
  const stream = offsetZ
    .add(offsetX.mul(offsetX).mul(1.41))
    .mul(22)
    .add(time.mul(6.8))
    .add(n.r.mul(2.6))
    .sin()
    .mul(runoff)
    .mul(near);
  mirror.uvNode = screenUV
    .flipX()
    .add(vec2(stream.mul(0.0014), stream.mul(0.004)))
    .add(a.slope.add(b.slope).mul(strength).mul(0.073))
    .add(n.gb.sub(0.5).mul(puddle.oneMinus().mul(0.03).add(0.0019)))
    .add(wind.mul(near).mul(0.0022));
  const sheen = cameraPosition.y.sub(p.y).div(distance).oneMinus().pow(3);
  const glint = a.light
    .add(stream.max(0).mul(0.13))
    .add(b.light)
    .mul(strength)
    .mul(vec3(0.42, 0.51, 0.57))
    .mul(nightLevel.mul(0.84).oneMinus());
  water.colorNode = mirror.rgb.mul(0.86).add(glint);
  water.opacityNode = puddle
    .mul(0.46)
    .add(0.052)
    .add(sheen.mul(0.27))
    .mul(open);
  const matte = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
  });
  matte.colorNode = vec3(0.08, 0.095, 0.105)
    .mul(nightLevel.mul(0.94).oneMinus())
    .add(glint);
  matte.opacityNode = puddle.mul(0.48).add(0.025).mul(open);
  const wet = new T.Mesh(new T.PlaneGeometry(200, 200), water);
  wet.rotation.x = -Math.PI / 2;
  // Keep the mirror clip plane above paint, asphalt repairs and cracks.
  // A floor below the water must never enter its own reflected image.
  mirror.target.position.y = wet.position.y = road.waterHeight;
  wet.renderOrder = 3;
  group.add(wet, mirror.target);
  // World-anchored streaks wrap at the edge of a moving volume. Only
  // the head wraps, so a tail never stretches across the entire scene.
  const rain = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const drops: number[] = [],
    tips: number[] = [],
    shapes: number[] = [],
    indices: number[] = [];
  for (let i = 0; i < 12500; i++) {
    const x = r() * 32,
      y = r() * 15,
      z = r() * 32,
      speed = 7 + r() * 5,
      len = 0.084 + r() * 0.195,
      w = 0.002 + r() * 0.004;
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      drops.push(x, y, z);
      tips.push(u, v);
      shapes.push(speed, len, w);
    }
    const k = i * 4;
    indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(drops, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(tips, 2));
  geo.setAttribute("drop", new T.Float32BufferAttribute(shapes, 3));
  geo.setIndex(indices);
  const shape = attribute("drop", "vec3");
  const tail = uv().y.mul(shape.y);
  const drift = vec2(1.03, 0.36)
    .mul(time)
    .add(vec2(time.mul(0.86).sin().mul(0.32), 0));
  const offset = positionLocal.xz
    .add(drift)
    .sub(cameraPosition.xz)
    .div(32)
    .add(0.5)
    .fract()
    .sub(0.5)
    .mul(32);
  const right = vec2(offset.y, offset.x.negate()).normalize();
  const at = offset
    .add(cameraPosition.xz)
    .add(
      right.mul(
        uv()
          .x.sub(0.5)
          .mul(shape.z.max(offset.length().mul(0.0032))),
      ),
    )
    .sub(vec2(0.108, 0.039).mul(tail));
  const height = positionLocal.y.sub(time.mul(shape.x)).div(15).fract().mul(15);
  rain.positionNode = vec3(at.x, height.add(tail), at.y);
  rain.colorNode = vec3(0.69, 0.8, 0.9).mul(nightLevel.mul(0.82).oneMinus());
  rain.opacityNode = uv()
    .y.oneMinus()
    .mul(0.27)
    .mul(distance.smoothstep(0.8, 2.45))
    .mul(distance.smoothstep(8, 15.9).oneMinus());
  const shower = new T.Mesh(geo, rain);
  shower.frustumCulled = false;
  shower.renderOrder = 5;
  group.add(shower);
  const lights = Array.from(
    { length: 4 },
    () => new T.PointLight(0xffbb76, 0, 14, 2),
  );
  group.add(...lights);
  function update(
    camera: T.Camera,
    night: number,
    raining: boolean,
    reflect = true,
  ) {
    const { x, z } = camera.position;
    wet.visible = raining;
    wet.material = reflect ? water : matte;
    shower.visible = raining;
    nightLevel.value = night;
    const d = (a: V) => (x - a[0]) ** 2 + (z - a[2]) ** 2;
    if (night > 0) lamps.sort((a, b) => d(a) - d(b));
    lights.forEach((l, i) => {
      l.position.set(...lamps[i]);
      l.intensity =
        night *
        (l.position.y < 3 ? 4.5 : 49) *
        Math.max(0, Math.min(1, (625 - d(lamps[i])) / 400));
    });
  }
  function dispose() {
    for (const target of mirror.reflector.renderTargets.values())
      target.dispose();
    basin.dispose();
    geo.dispose();
    rain.dispose();
    wet.geometry.dispose();
    matte.dispose();
    water.dispose();
  }
  return { group, update, dispose, pooled: field.pooled };
}
