import { wetCamera } from "./wetCamera";
import { optics } from "./optics";
import * as T from "three/webgpu";
import {
  pass,
  mrt,
  output,
  velocity,
  uniform,
  vec2,
  vec3,
  vec4,
  screenUV,
  screenSize,
  mix,
  renderOutput,
} from "three/tsl";
import { godrays } from "three/addons/tsl/display/GodraysNode.js";
import { ao } from "three/addons/tsl/display/GTAONode.js";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { traa } from "three/addons/tsl/display/TRAANode.js";
import { SkyMesh } from "three/addons/objects/SkyMesh.js";

export async function studio() {
  if (
    !navigator.gpu ||
    !(await navigator.gpu.requestAdapter({
      powerPreference: "high-performance",
    }))
  )
    throw Error(
      "WebGPU unavailable. Open localhost or HTTPS in a WebGPU browser with hardware acceleration enabled.",
    );
  const extended = matchMedia("(dynamic-range: high)").matches;
  const renderer = new T.WebGPURenderer({
    outputType: extended ? T.HalfFloatType : undefined,
    powerPreference: "high-performance",
  });
  await renderer.init();
  if (!("isWebGPUBackend" in renderer.backend))
    throw Error(
      "WebGPU failed to start. Check your GPU driver and hardware acceleration.",
    );
  document.body.prepend(renderer.domElement);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMappingExposure = 0.71;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(65, 1, 0.095, 245);
  const skyScene = new T.Scene(),
    sky = new SkyMesh();
  sky.scale.setScalar(10000);
  sky.cloudSpeed.value = 0;
  sky.cloudScale.value = 0.0011;
  // A diffuse layer behind the rain clouds keeps gaps in the low deck
  // from revealing a nearly black sky when looking straight up.
  const lowDeck = uniform(0),
    cloudLight = uniform(1);
  const skyRadiance = sky.material.colorNode as T.Node<"vec4">;
  const storm = skyRadiance.rgb
    .mul(0.55)
    .add(vec3(0.68, 0.77, 0.88).mul(cloudLight));
  sky.material.colorNode = vec4(mix(skyRadiance.rgb, storm, lowDeck), 1);
  skyScene.add(sky);
  const env = new T.CubeRenderTarget(256, { type: T.HalfFloatType });
  const cube = new T.CubeCamera(0.1, 20000, env);
  scene.environment = scene.background = env.texture;
  const haze = new T.FogExp2(0xffedd4, 0.009);
  scene.fog = haze;
  const sun = new T.DirectionalLight(),
    fill = new T.HemisphereLight(0xd2e6ff, 0xc79879, 1);
  const torch = new T.SpotLight(0xffedcf, 0, 32, 0.46, 0.72, 1.55);
  torch.position.set(0.115, -0.105, 0);
  torch.target.position.set(0, -0.1, -8);
  camera.add(torch, torch.target);
  scene.add(camera);
  const bounce = new T.HemisphereLight(0xffecce, 0xd9a377, 0.37);
  scene.add(sun, sun.target, fill, bounce);
  const controls = {
    ev: 0,
    bounce: true,
    torch: false,
    reflect: true,
    shafts: true,
  };
  let sunPower = 0,
    bouncePower = 0;
  const lens = uniform(0.34),
    sharpness = uniform(0.31),
    rays = uniform(0),
    hdr = uniform(0);
  function updateEffects(mats: Map<string, T.Material>) {
    torch.intensity = controls.torch ? 68 : 0;
    bounce.intensity = controls.bounce ? bouncePower : 0;
    rays.value = controls.shafts ? sunPower : 0;
    const glass = mats.get("glass") as T.MeshStandardMaterial;
    glass.envMapIntensity = controls.reflect ? 1.28 : 0;
  }
  sun.castShadow = true;
  const shadow = sun.shadow;
  shadow.mapSize.set(2048, 2048);
  shadow.autoUpdate = false;
  shadow.normalBias = 0.018;
  shadow.bias = -0.000052;
  shadow.radius = 1.68;
  Object.assign(shadow.camera, {
    left: -33,
    right: 33,
    top: 33,
    bottom: -33,
    near: 1,
    far: 180,
  });
  shadow.camera.updateProjectionMatrix();
  const direction = new T.Vector3();
  function focus(force = false) {
    const p = camera.position,
      t = sun.target.position;
    if (force || Math.hypot(p.x - t.x, p.z - t.z) > 10) {
      // Recenter by whole shadow texels in the light's image plane so
      // static surfaces keep the same sample grid while walking.
      t.set(p.x, 0, p.z);
      const right = new T.Vector3()
        .crossVectors(shadow.camera.up, direction)
        .normalize();
      const up = new T.Vector3().crossVectors(direction, right);
      const texel =
        (shadow.camera.right - shadow.camera.left) / shadow.mapSize.x;
      for (const axis of [right, up]) {
        const coord = t.dot(axis);
        t.addScaledVector(axis, Math.round(coord / texel) * texel - coord);
      }
      sun.position.copy(t).addScaledVector(direction, 80);
      shadow.needsUpdate = true;
    }
  }
  function light(hour = 9, weather = "clear") {
    const a = ((hour - 6) * Math.PI) / 12,
      day = T.MathUtils.smoothstep(Math.sin(a), -0.14, 0.25),
      cloud = weather !== "clear";
    direction.set(-Math.cos(a) * 0.85, Math.sin(a), 0.55).normalize();
    sky.sunPosition.value.copy(direction);
    lowDeck.value = weather === "rain" ? 1 : 0;
    cloudLight.value = day + 0.001;
    sky.showSunDisc.value = weather === "rain" ? 0 : 1;
    sky.cloudCoverage.value = cloud ? 1.6 : 0.32;
    sky.cloudDensity.value = cloud ? 1 : 0.52;
    sky.turbidity.value = cloud ? 16 : 3;
    sky.rayleigh.value = cloud ? 0.17 : 1.65;
    cube.update(renderer, skyScene);
    env.texture.needsPMREMUpdate = true;
    sunPower = cloud ? 0 : day * 0.56;
    bouncePower = 0.074 + day * 0.41;
    sun.intensity = day * (cloud ? 0.45 : 4.3);
    sun.color
      .set(0xffad64)
      .lerp(new T.Color(0xffeccf), Math.max(0, direction.y));
    fill.intensity = 0.32 + day * (cloud ? 1 : 0.345);
    fill.color.set(0x8caeff).lerp(new T.Color(0xd2e6ff), day);
    scene.environmentIntensity = 0.082;
    scene.backgroundIntensity = 0.6 + 3.5 * (1 - day);
    haze.color
      .set(0x162442)
      .lerp(new T.Color(cloud ? 0xa9bac4 : 0xfff1dc), day);
    haze.density = weather === "rain" ? 0.019 : cloud ? 0.013 : 0.009;
    focus(true);
    return day;
  }
  let exposure = 0.71,
    pending = false;
  function adapt(day: number, dt: number, measure: boolean) {
    renderer.toneMappingExposure +=
      (exposure * 2 ** controls.ev - renderer.toneMappingExposure) *
      (1 - Math.exp(-2.4 * dt));
    if (!measure || pending) return;
    pending = true;
    const target = main.renderTarget;
    void renderer
      .readRenderTargetPixelsAsync(
        target,
        Math.floor(target.width / 2),
        Math.floor(target.height / 2),
        1,
        1,
      )
      .then((bytes) => {
        const sample = new Uint16Array(bytes.buffer, bytes.byteOffset, 3);
        const value = T.DataUtils.fromHalfFloat(sample[1]);
        if (Number.isFinite(value))
          exposure =
            T.MathUtils.lerp(1.9, 0.72, day) *
            T.MathUtils.clamp(0.95 / Math.pow(0.6 + value, 0.28), 0.8, 1.18);
      })
      .finally(() => (pending = false));
  }
  // Bake static street reflections separately from the sky irradiance.
  const probeTarget = new T.CubeRenderTarget(128, { type: T.HalfFloatType });
  const probe = new T.CubeCamera(0.2, 170, probeTarget);
  probe.position.set(0, 3.3, 2);
  function capture(mats: Map<string, T.Material>) {
    const glass = mats.get("glass") as T.MeshStandardMaterial;
    glass.visible = false;
    const intensity = torch.intensity;
    torch.intensity = 0;
    probe.update(renderer, scene);
    torch.intensity = intensity;
    glass.visible = true;
    glass.envMap = probeTarget.texture;
    glass.envMapIntensity = 1.28;
  }
  const pipeline = new T.RenderPipeline(renderer);
  const main = pass(scene, camera);
  main.setMRT(mrt({ output, velocity }));
  const aa = traa(
    main.getTextureNode("output"),
    main.getTextureNode("depth"),
    main.getTextureNode("velocity"),
    camera,
  );
  const occlusion = ao(main.getTextureNode("depth"), null!, camera);
  occlusion.resolutionScale = 0.5;
  occlusion.samples.value = 8;
  occlusion.radius.value = 0.72;
  occlusion.scale.value = 1.35;
  const glow = bloom(aa, 0.085, 0.32, 1.05);
  glow.setResolutionScale(0.28);
  const shafts = godrays(main.getTextureNode("depth"), camera, sun);
  shafts.resolutionScale = 0.36;
  shafts.raymarchSteps.value = 29;
  shafts.density.value = 0.93;
  shafts.maxDensity.value = 0.26;
  const color = (
    aa as typeof aa & { getTextureNode(): T.TextureNode }
  ).getTextureNode();
  const xy = screenUV.sub(0.5),
    radius = xy.dot(xy);
  const uv = xy.mul(radius.mul(0.68).sub(0.34).mul(lens).add(1)).add(0.5);
  const delta = vec2(1.35).div(screenSize);
  const effects = optics(
    camera,
    color,
    main.getTextureNode("depth"),
    main.getTextureNode("velocity"),
    occlusion.getTextureNode(),
    uv,
  );
  const base = color.sample(uv).rgb;
  const mean = color
    .sample(uv.add(delta))
    .rgb.add(color.sample(uv.sub(delta)).rgb)
    .add(color.sample(uv.add(vec2(delta.x, delta.y.negate()))).rgb)
    .add(color.sample(uv.add(vec2(delta.x.negate(), delta.y))).rgb)
    .mul(0.25);
  const detail = base.sub(mean).clamp(-0.115, 0.115).mul(sharpness);
  const beams = shafts
    .getTextureNode()
    .sample(uv)
    .r.mul(rays)
    .mul(vec3(1, 0.71, 0.375));
  const shade = occlusion.getTextureNode();
  const aoStep = vec2(0.96).div(screenSize);
  const visibility = shade
    .sample(uv)
    .r.mul(0.5)
    .add(shade.sample(uv.add(aoStep)).r.mul(0.25))
    .add(shade.sample(uv.sub(aoStep)).r.mul(0.25));
  const sceneColor = mix(
    base.add(detail).max(0).mul(visibility),
    effects.image.rgb,
    effects.image.a,
  )
    .add(
      (glow as typeof glow & { getTextureNode(): T.TextureNode })
        .getTextureNode()
        .sample(uv).rgb,
    )
    .add(beams);
  const vignette = radius.smoothstep(0.128, 0.48).mul(lens).mul(0.8).oneMinus();
  const wetLens = wetCamera(color, uv, sceneColor);
  const finalColor = vec4(wetLens.image.mul(vignette), 1);
  pipeline.outputColorTransform = false;
  const sdr = renderOutput(
    finalColor,
    T.ACESFilmicToneMapping,
    T.SRGBColorSpace,
  );
  pipeline.outputNode = extended
    ? mix(sdr, renderOutput(finalColor, T.NoToneMapping, T.SRGBColorSpace), hdr)
    : sdr;
  function size(scale = 1) {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * scale);
    renderer.setSize(innerWidth, innerHeight);
  }
  size();
  light();
  const queue = (renderer.backend as unknown as { device: GPUDevice }).device
    .queue;
  return {
    controls,
    lens,
    sharpness,
    effects,
    wetLens,
    updateEffects,
    hdr,
    extended,
    queue,
    scene,
    camera,
    renderer,
    pipeline,
    size,
    focus,
    light,
    capture,
    adapt,
    occlusion,
  };
}
