import { castings, refuseBag, lampArm } from "../gen/fixtures";
import { signBatch } from "./signs";
import { flights, pose, type Flight } from "../gen/autumn";
import { trunk } from "../gen/tree";

import * as T from "three/webgpu";
import {
  blade,
  handle,
  hood,
  limbMesh,
  tuft,
  join,
  type Surface,
  type Limb,
} from "../gen/profiles";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Part, Rect } from "../gen/block";
import { palette } from "../materials";
function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d")!;
}
export function builder(seed: string) {
  const { mats, maps, night, wind, wetness } = palette(seed);
  const ctx = canvas(128, 128),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#000d");
  g.addColorStop(0.53, "#0008");
  g.addColorStop(1, "#0000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const shadow = new T.CanvasTexture(ctx.canvas);
  maps.push(shadow);
  mats.set(
    "contact",
    new T.MeshBasicMaterial({
      map: shadow,
      transparent: true,
      depthWrite: false,
    }),
  );
  function meshData(data: Surface) {
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.Float32BufferAttribute(data.positions, 3),
    );
    geo.setAttribute(
      "uv",
      new T.Float32BufferAttribute(
        data.positions.flatMap((v, i) => (i % 3 === 2 ? [] : [v])),
        2,
      ),
    );
    geo.setIndex(data.indices);
    geo.computeVertexNormals();
    return geo;
  }
  const lathe = (points: number[][]) =>
    new T.LatheGeometry(
      points.map(([r, y]) => new T.Vector2(r, y)),
      36,
    );
  const turned = Object.fromEntries(
    Object.entries(castings).map(([name, profile]) => [name, lathe(profile)]),
  ) as Record<keyof typeof castings, T.LatheGeometry>;
  const forms = {
    ...turned,
    lampArm: meshData(lampArm()),
    sack: meshData(refuseBag()),
    nut: new T.CylinderGeometry(0.5, 0.5, 1, 6),
    taper: new T.CylinderGeometry(0.373, 0.5, 1, 20),
    rim: new T.CylinderGeometry(0.5, 0.5, 1, 36, 1, true),
    ring: new T.TorusGeometry(0.5, 0.026, 6, 32),
    hoop: new T.TorusGeometry(0.5, 0.01, 6, 48),
    link: new T.TorusGeometry(0.5, 0.118, 6, 12),
    crossLink: new T.TorusGeometry(0.5, 0.118, 6, 12).rotateY(Math.PI / 2),
    lampBase: lathe([
      [0.185, 0],
      [0.185, 0.04],
      [0.164, 0.05],
      [0.124, 0.062],
      [0.114, 0.111],
      [0.115, 0.154],
      [0.128, 0.162],
      [0.128, 0.186],
      [0.109, 0.197],
      [0.099, 0.664],
      [0.112, 0.679],
      [0.112, 0.715],
      [0.097, 0.731],
      [0.077, 0.761],
      [0.063, 0.824],
    ]),
    cap: lathe([
      [0.288, -0.018],
      [0.31, 0.003],
      [0.311, 0.047],
      [0.289, 0.078],
      [0.251, 0.103],
      [0.169, 0.119],
      [0.154, 0.112],
      [0.147, 0.091],
      [0.15, -0.027],
    ]),
    handle: meshData(handle()),
    hood: meshData(hood()),
    oval: new T.SphereGeometry(0.5, 10, 7),
    tuft: meshData(tuft(seed)),
    distantTuft: meshData(tuft(seed, true)),
    trunk: meshData(trunk()),
    box: new T.BoxGeometry(),
    rod: new T.CylinderGeometry(0.5, 0.5, 1, 24),
    rail: new T.CylinderGeometry(0.5, 0.5, 1, 8, 1, true),
    branch: new T.CylinderGeometry(0.27, 0.57, 1, 7, 1, false),
    round: new RoundedBoxGeometry(1, 1, 1, 3, 0.24),
    slat: new RoundedBoxGeometry(1, 1, 1, 2, 0.062),
    plane: new T.PlaneGeometry(),
    leaf: meshData(blade()),
  };
  const root = new T.Group(),
    details: { mesh: T.InstancedMesh; distant?: T.InstancedMesh }[] = [];
  function cull(eye: T.Vector3, range: number) {
    for (const { mesh, distant } of details) {
      const distance = mesh.boundingSphere!.center.distanceTo(eye);
      if (distant) {
        // Keep the same roots, heights and blade directions at both resolutions.
        const near = distance < (mesh.visible ? 13 : 11);
        mesh.visible = near;
        distant.visible = !near && distance < range;
      } else mesh.visible = distance < range;
    }
  }
  const showers: { mesh: T.InstancedMesh; leaves: Flight[] }[] = [];
  const fallingMaterial = mats.get("leaf")!;
  const transform = new T.Object3D();
  function animate(dt: number, wet: boolean) {
    wetness.value = wet ? 1 : 0;
    wind.value += dt * (wet ? 1.32 : 1);
    for (const { mesh, leaves } of showers) {
      leaves.forEach((f, i) => {
        const { x, y, z, tilt, roll, yaw, length } = pose(f, wind.value);
        transform.position.set(x, y, z);
        transform.scale.set(0.66 * length, length, length);
        transform.rotation.set(tilt, yaw, roll, "YXZ");
        transform.updateMatrix();
        mesh.setMatrixAt(i, transform.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  const signs: ReturnType<typeof signBatch>[] = [];
  const crowns: T.BufferGeometry[] = [];
  function add(parts: Part[], solids: Rect[] = [], limbs: Limb[] = []) {
    if (limbs.length) {
      const crown = meshData(join(...limbs.map(limbMesh)));
      crowns.push(crown);
      const branches = new T.InstancedMesh(crown, mats.get("bark"), 1);
      branches.setColorAt(0, new T.Color(0x756454));
      branches.castShadow = branches.receiveShadow = true;
      root.add(branches);
    }
    const leaves = flights(seed, parts, solids);
    if (leaves.length) {
      const mesh = new T.InstancedMesh(
        forms.leaf,
        fallingMaterial,
        leaves.length,
      );
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.receiveShadow = true;
      mesh.boundingSphere = new T.Sphere(new T.Vector3(...leaves[0].start), 42);
      leaves.forEach((f, i) => mesh.setColorAt(i, new T.Color(f.tint)));
      showers.push({ mesh, leaves });
      root.add(mesh);
    }
    const groups = new Map<string, Part[]>();
    const artwork: Part[] = [];
    const beds = parts.filter((p) => p.mat === "soil");
    for (const p of parts) {
      if (p.mat.startsWith("sign:")) {
        artwork.push(p);
        continue;
      }
      // A tree bed is small enough to cull on its own, unlike the full block.
      const bed =
        p.form === "tuft"
          ? beds.findIndex(
              ({ at }) =>
                Math.abs(at[0] - p.at[0]) < 1 && Math.abs(at[2] - p.at[2]) < 1,
            )
          : "";
      const key = p.mat + p.form + p.detail + bed;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(p);
    }
    if (artwork.length) {
      const batch = signBatch(artwork, night);
      signs.push(batch);
      root.add(batch.mesh);
    }
    const obj = new T.Object3D(),
      color = new T.Color();
    for (const list of groups.values()) {
      const { form, mat, detail } = list[0];
      const mesh = new T.InstancedMesh(forms[form], mats.get(mat), list.length);
      mesh.receiveShadow = mat !== "contact";
      mesh.castShadow =
        mat !== "contact" &&
        mat !== "glass" &&
        mat !== "glow" &&
        mat !== "lantern" &&
        !detail;
      list.forEach(({ at, size, rot, tint }, i) => {
        obj.position.set(...at);
        obj.scale.set(...size);
        obj.rotation.set(...rot, "YXZ");
        obj.updateMatrix();
        mesh.setMatrixAt(i, obj.matrix);
        mesh.setColorAt(i, color.set(tint));
      });
      mesh.computeBoundingSphere();
      mesh.matrixAutoUpdate = false;
      if (form === "tuft") {
        const distant = mesh.clone();
        distant.geometry = forms.distantTuft;
        distant.visible = false;
        details.push({ mesh, distant });
        root.add(distant);
      } else if (detail) details.push({ mesh });
      root.add(mesh);
    }
  }
  function dispose() {
    for (const crown of crowns) crown.dispose();
    for (const batch of signs) batch.dispose();
    for (const mesh of root.children)
      if (mesh instanceof T.InstancedMesh) mesh.dispose();
    for (const geo of Object.values(forms)) geo.dispose();
    for (const mat of mats.values()) mat.dispose();
    for (const map of maps) map.dispose();
  }
  return { add, animate, root, dispose, night, cull, mats, maps };
}
