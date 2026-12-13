import * as T from "three/webgpu";
import {
  positionWorld as p,
  normalWorldGeometry as normal,
  texture,
  vec2,
  vec3,
  normalMap,
  positionLocal,
  uniform,
  uv,
  float,
} from "three/tsl";
import { surface, finishes } from "../gen/surface";
export function palette(seed: string) {
  const mats = new Map<string, T.Material>(),
    maps: T.Texture[] = [];
  const night = uniform(0),
    wind = uniform(0),
    wetness = uniform(0);
  for (const kind of finishes) {
    const map = new T.DataTexture(surface(seed, kind), 512, 512);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.generateMipmaps = true;
    map.minFilter = T.LinearMipMapLinearFilter;
    map.magFilter = T.LinearFilter;
    map.anisotropy = 4;
    map.needsUpdate = true;
    maps.push(map);
    const m = new T.MeshStandardNodeMaterial();
    const horizontal = normal.y.abs().greaterThan(0.65);
    const coord = horizontal.select(
      p.xz,
      vec2(normal.x.abs().greaterThan(0.65).select(p.z, p.x), p.y),
    );
    const st =
      kind === "wood"
        ? vec2(p.z, p.x.add(p.y)).div(vec2(2.48, 1.06))
        : coord.div(
            kind === "grass"
              ? 0.23
              : kind === "soil"
                ? 0.69
                : kind === "bark"
                  ? 1.07
                  : kind === "brick"
                    ? 2.56
                    : kind === "asphalt"
                      ? 2
                      : 1.65,
          );
    const s = texture(map, st);
    const macro = texture(maps[0], coord.div(15.73).add(p.yx.mul(0.013))).r;
    const grime = p.y
      .add(macro.mul(0.55))
      .smoothstep(0.18, 1.12)
      .mul(0.42)
      .add(0.58);
    const base = s.r.mul(macro.mul(0.44).add(0.74));
    m.colorNode = vec3(
      ["brick", "plaster"].includes(kind) ? base.mul(grime) : base,
    );
    const rough = kind === "glass" ? 0.08 : kind === "metal" ? 0.32 : 0.86;
    const finish = float(rough).mul(s.r.mul(-0.32).add(1.25));
    m.roughnessNode = finish;
    if (["asphalt", "concrete", "paint", "soil", "wood"].includes(kind)) {
      const film = wetness
        .mul(normal.y.smoothstep(0.52, 0.99))
        .mul(p.y.smoothstep(0.25, 2).oneMinus());
      m.colorNode = m.colorNode.mul(
        film.mul(kind === "asphalt" ? 0.4 : 0.26).oneMinus(),
      );
      m.roughnessNode = finish.mul(film.mul(0.51).oneMinus());
    }
    m.normalNode = normalMap(
      vec3(s.gb, 1),
      vec2(kind === "glass" ? 0.035 : kind === "metal" ? 0.22 : 0.65),
    );
    m.aoNode = s.a;
    if (kind === "paint") {
      // Fade worn flecks into asphalt rather than rejecting whole pixels as the
      // jittered camera crosses the paint threshold.
      const coverage = s.r.add(macro.mul(0.6)).smoothstep(0.54, 0.78);
      m.colorNode = m.colorNode
        .mul(macro.smoothstep(0.53, 0.79).mul(0.48).add(0.52))
        .mul(coverage.mul(0.9).add(0.1));
    }
    m.metalness = kind === "metal" ? 0.58 : kind === "glass" ? 0.32 : 0;
    if (kind === "cast") {
      m.metalness = 0.41;
      m.roughnessNode = finish.mul(wetness.mul(0.31).oneMinus()).mul(0.66);
      m.colorNode = vec3(base).mul(
        p.y.smoothstep(0.14, 0.67).mul(0.31).add(0.69),
      );
    }
    if (kind === "glass") {
      m.transparent = true;
      m.opacity = 0.49;
      m.depthWrite = false;
      m.envMapIntensity = 1.7;
    }
    if (kind === "grass") {
      m.side = T.DoubleSide;
      const tip = positionLocal.y.sub(0.163).mul(8.7).clamp();
      const breeze = wind
        .mul(2.1)
        .add(positionLocal.z.mul(3.4))
        .add(positionLocal.x.mul(6));
      m.positionNode = positionLocal.add(
        vec3(breeze.sin(), 0, breeze.mul(1.4).cos()).mul(
          tip.mul(tip).mul(0.013),
        ),
      );
      m.colorNode = vec3(base).mul(tip.mul(0.96).add(0.39));
      m.emissiveNode = vec3(0.029, 0.034, 0.004).mul(tip).mul(night.oneMinus());
    }
    if (kind === "leaf") {
      m.side = T.DoubleSide;
      const span = uv().x.abs();
      const rib = span.smoothstep(0.003, 0.023).oneMinus();
      const vein = uv().y.sub(span.mul(0.46)).mul(43).cos().smoothstep(0.88, 1);
      const flutter = positionLocal.y.smoothstep(2, 5).mul(uv().y.add(0.5));
      const phase = wind
        .mul(1.53)
        .add(positionLocal.z.mul(0.98))
        .add(positionLocal.x.mul(0.76));
      m.positionNode = positionLocal.add(
        vec3(
          phase.sin().mul(0.036),
          phase.mul(1.72).sin().mul(0.023),
          phase.mul(0.78).cos().mul(0.068),
        ).mul(flutter),
      );
      m.colorNode = vec3(
        base
          .mul(p.y.smoothstep(2.7, 7).mul(0.59).add(0.81))
          .mul(rib.mul(0.45).add(vein.mul(0.15)).add(0.93)),
      );
      m.emissiveNode = vec3(0.026, 0.018, 0.003)
        .mul(night.oneMinus())
        .mul(p.y.smoothstep(2, 6));
    }
    mats.set(kind, m);
  }
  // Shade the opal lens independently of its own nearby point light.
  const lantern = new T.MeshBasicNodeMaterial();
  lantern.colorNode = vec3(1, 0.81, 0.56)
    .mul(night.mul(3.5).add(0.55))
    .mul(normal.y.abs().mul(0.46).add(0.63));
  mats.set("lantern", lantern);
  const glow = new T.MeshStandardNodeMaterial();
  glow.emissiveNode = vec3(1, 0.53, 0.21).mul(night.mul(2.4).add(0.09));
  mats.set("glow", glow);
  // A pool of warm light on each shop's back wall, dim at the corners.
  const display = new T.MeshStandardNodeMaterial({ roughness: 0.89 });
  const beam = uv()
    .sub(vec2(0.5, 0.817))
    .mul(vec2(2.1, 1.4))
    .length()
    .smoothstep(0.06, 1.21)
    .oneMinus();
  display.emissiveNode = vec3(1, 0.546, 0.25)
    .mul(beam.mul(0.77).add(0.045))
    .mul(night.mul(0.46).add(0.137));
  mats.set("display", display);
  const room = new T.MeshStandardNodeMaterial();
  room.emissiveNode = vec3(1, 0.51, 0.19).mul(night.mul(0.67));
  mats.set("room", room);
  return { mats, maps, night, wind, wetness };
}
