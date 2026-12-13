import { focusMeters, shutterFraction } from "./render/lens";
import "./ui/style.css";
import { studio } from "./render/studio";
import { builder } from "./render/mesh";
import { weatherKit } from "./render/weather";
import { district, surround } from "./gen/city";
import type { Rect, V } from "./gen/block";
import { Walker, inside } from "./player/walker";
import { sound } from "./audio/sound";

const el = (id: string) => document.getElementById(id)!;
const input = (id: string) => el(id) as HTMLInputElement;
const panel = el("panel"),
  hud = el("hud"),
  loading = el("loading"),
  seed = input("seed"),
  hour = input("hour"),
  weather = el("weather") as HTMLSelectElement,
  quality = el("quality") as HTMLSelectElement;
const progress = document.querySelector("progress")!;
function error(e: unknown) {
  loading.hidden = false;
  progress.hidden = true;
  el("status").textContent = e instanceof Error ? e.message : String(e);
}
async function start() {
  const {
    controls,
    lens,
    sharpness,
    effects,
    wetLens,
    updateEffects,
    hdr,
    extended,
    queue,
    renderer,
    camera,
    scene,
    pipeline,
    light,
    size,
    adapt,
    focus,
    capture,
    occlusion,
  } = await studio();
  const canvas = renderer.domElement;
  let city: ReturnType<typeof builder>,
    player: Walker,
    sky: ReturnType<typeof weatherKit>,
    audio: ReturnType<typeof sound>;
  let busy = false,
    active = "",
    day = 1,
    photo = false,
    save = false,
    frames = 0,
    elapsed = 0,
    last = 0;
  const awnings: Rect[] = [];
  const lensRain = input("wetLens");
  const turnDelay = input("turnDelay");
  function updateTurnDelay() {
    const caption = turnDelay.valueAsNumber ? turnDelay.value + " ms" : "Off";
    el("turnDelayText").textContent = caption;
    turnDelay.setAttribute("aria-valuetext", caption);
  }
  turnDelay.oninput = updateTurnDelay;
  updateTurnDelay();
  const locked = () => document.pointerLockElement === canvas;
  let cut = true;
  function resize() {
    cut = true;
    const q = quality.value;
    size(
      q === "Native"
        ? devicePixelRatio / Math.min(devicePixelRatio, 1.5)
        : q === "Low"
          ? 0.68
          : q === "High"
            ? 1.22
            : 1,
    );
    el("pixels").textContent = canvas.width + " × " + canvas.height + " · " + q;
    occlusion.resolutionScale = q === "Low" ? 0.32 : q === "High" ? 0.77 : 0.5;
  }
  quality.onchange = window.onresize = resize;
  input("fov").oninput = () => {
    cut = true;
    camera.fov = +input("fov").value;
    camera.updateProjectionMatrix();
    el("angle").textContent = camera.fov + "°";
  };
  input("hdr").disabled = !extended;
  function settings() {
    const value = +input("ev").value;
    controls.ev = value;
    el("evText").textContent = (value > 0 ? "+" : "") + value + " EV";
    lens.value = +input("lens").value / 100;
    sharpness.value = +input("sharp").value / 100;
    const dof = input("dof").checked;
    const distance = input("distance");
    const meters = focusMeters(+distance.value);
    const caption = meters ? meters.toFixed(1) + " m" : "Auto";
    el("focusRow").hidden = !dof;
    el("focusText").textContent = caption;
    distance.setAttribute("aria-valuetext", caption);
    effects.enabled.value = Number(dof);
    effects.focus.value = meters;
    el("blurRow").hidden = !input("motion").checked;
    el("blurText").textContent = input("blur").value + "%";
    controls.torch = input("torch").checked;
    controls.bounce = input("bounce").checked;
    controls.reflect = input("reflect").checked;
    controls.shafts = input("shafts").checked;
    hdr.value = +(extended && input("hdr").checked);
    el("format").textContent =
      "16-bit scene · " +
      (hdr.value
        ? "Extended HDR"
        : extended
          ? "SDR tone mapping"
          : "SDR · HDR unavailable");
    updateEffects(city.mats);
  }
  for (const id of [
    "ev",
    "lens",
    "sharp",
    "dof",
    "distance",
    "motion",
    "blur",
    "torch",
    "bounce",
    "reflect",
    "shafts",
    "hdr",
  ])
    input(id).oninput = settings;
  function musicVolume() {
    const pct = +input("music").value;
    el("musicText").textContent = pct ? pct + "%" : "Off";
    audio.musicVolume(pct / 100);
  }
  input("music").oninput = musicVolume;
  input("sound").onchange = () => {
    audio.mute(!input("sound").checked);
    if (input("sound").checked) {
      audio.unlock();
      audio.weather(weather.value === "rain");
    }
  };
  function page(world: boolean) {
    el("view").hidden = world;
    el("city").hidden = !world;
    el("title").textContent = world ? "City & weather" : "Camera & light";
    el("viewTab").setAttribute("aria-pressed", String(!world));
    el("cityTab").setAttribute("aria-pressed", String(world));
    document.querySelector(".pane")!.scrollTop = 0;
  }
  el("viewTab").onclick = () => page(false);
  el("cityTab").onclick = () => page(true);
  el("still").onclick = () => {
    save = true;
  };
  el("close").onclick = () => show(false);
  el("resume").onclick = () => void walk();
  el("restart").onclick = () => {
    cut = true;
    wetLens.reset(active);
    player = new Walker(player.obstacles, player.walks);
    setCamera(0);
    focus(true);
    void walk();
  };
  function clock() {
    const date = new Date(0);
    date.setUTCHours(0, +hour.value * 60);
    const time = date.toISOString().slice(11, 16);
    el("hourText").textContent = time;
    el("clock").textContent =
      time + "  ·  " + weather.value[0].toUpperCase() + weather.value.slice(1);
  }
  function climate() {
    clock();
    day = light(+hour.value, weather.value);
    city.night.value = 1 - day;
    sky.update(camera, 1 - day, false);
    capture(city.mats);
    settings();
    audio.weather(weather.value === "rain");
  }
  hour.oninput = clock;
  hour.onchange = weather.onchange = climate;
  async function stage(amount: number, message: string) {
    progress.value = amount;
    el("status").textContent = message;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => resolve()),
    );
  }
  async function generate() {
    if (busy) return;
    busy = true;
    loading.hidden = false;
    hud.hidden = true;
    if (city) {
      scene.remove(city.root, sky.group);
      city.dispose();
      sky.dispose();
      audio.dispose();
    }
    if (seed.value === active)
      seed.value = String(
        crypto.getRandomValues(new Uint32Array(1))[0] % 10000000,
      );
    active = seed.value;
    wetLens.reset(active);
    awnings.length = 0;
    await stage(7, "Mixing street materials");
    city = builder(active);
    audio = sound(active);
    musicVolume();
    audio.mute(!input("sound").checked);
    const solids: Rect[] = [],
      walks: Rect[] = [],
      lamps: V[] = [];
    let index = 0;
    for (const lot of district(active)) {
      await stage(20 + index++ * 9, "Building block " + index + " of 6");
      city.add(lot.parts, lot.solids, lot.limbs);
      solids.push(...lot.solids);
      awnings.push(...lot.awnings);
      walks.push(lot.walk);
      lamps.push(...lot.lamps);
    }
    await stage(78, "Laying roads and skyline");
    city.add(surround(active));
    sky = weatherKit(active, city.maps[0], lamps);
    scene.add(city.root, sky.group);
    player = new Walker(solids, walks);
    resize();
    setCamera(0);
    climate();
    setCamera(0);
    await stage(89, "Lighting the district");
    await renderer.compileAsync(scene, camera);
    pipeline.render();
    await stage(98, "Opening the street");
    pipeline.render();

    await queue.onSubmittedWorkDone();
    busy = false;
    loading.hidden = true;
    show(false);
    frames = elapsed = 0;
    last = performance.now();
  }
  function show(open: boolean) {
    hud.hidden = busy || locked() || photo;
    panel.hidden = !open;
    el("settings").setAttribute("aria-expanded", String(open));
  }
  async function walk() {
    if (busy) return;
    el("walk").firstChild!.textContent = "Resume walk ";
    (document.activeElement as HTMLElement)?.blur();
    audio.unlock();
    audio.weather(weather.value === "rain");
    try {
      await canvas.requestPointerLock();
    } catch {
      photo = false;
      show(false);
    }
  }
  el("settings").onclick = () => show(!!panel.hidden);
  el("walk").onclick = () => void walk();
  canvas.onclick = () => {
    if (photo) save = true;
    else void walk();
  };
  document.onpointerlockchange = () => {
    if (!locked()) photo = false;
    player.releaseInput();
    show(!locked());
  };
  document.onmousemove = (e) => {
    if (!locked() || busy) return;
    player.mouseLook(e.movementX, e.movementY);
  };
  function togglePhoto() {
    photo = !photo;
    show(false);
    if (!photo && locked()) document.exitPointerLock();
    if (photo && !locked()) void walk();
  }
  el("photo").onclick = togglePhoto;
  document.onkeydown = (e) => {
    if (busy || (e.target === seed && !locked())) return;
    if (e.code === "Tab") {
      e.preventDefault();
      if (locked()) document.exitPointerLock();
      photo = false;
      show(!!panel.hidden);
      return;
    }
    if (!e.repeat && e.code === "KeyF" && e.shiftKey) {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen().catch(() => {});
      return;
    }
    if (!e.repeat && (e.code === "KeyF" || e.code === "KeyG")) {
      const check = input(e.code === "KeyF" ? "torch" : "bounce");
      check.checked = !check.checked;
      settings();
    }
    if (!e.repeat && e.code === "KeyP") togglePhoto();
    if (photo && e.code === "Enter") {
      e.preventDefault();
      save = true;
    }
    if (e.code === "Escape") {
      photo = false;
      show(false);
    }
    if ((locked() || photo) && !e.repeat) player.keys.add(e.code);
  };
  document.onkeyup = (e) => player?.keys.delete(e.code);
  window.onblur = () => player?.releaseInput();
  document.querySelector("form")!.onsubmit = (e) => {
    e.preventDefault();
    void generate().catch(error);
  };
  function setCamera(dt: number) {
    effects.shutter.value =
      cut || !input("motion").checked
        ? 0
        : shutterFraction(dt, +input("blur").value);
    cut = dt === 0;
    city.animate(dt, weather.value === "rain");
    const y = player.tick(
      dt,
      +input("bob").value / 100,
      (paved, speed, landing) => {
        audio.step(
          paved,
          speed,
          landing,
          !paved && sky.pooled(player.x, player.z),
        );
      },
    );
    audio.breathe(dt, player.speed);
    camera.position.set(player.x, y, player.z);
    camera.rotation.set(player.pitch, player.yaw, player.roll, "YXZ");
    focus();
    const dist =
      quality.value === "Low" ? 33 : quality.value === "High" ? 84 : 53;
    city.cull(camera.position, dist);
    const raining = weather.value === "rain";
    const wet = raining && lensRain.checked;
    const exposed =
      wet && !awnings.some((roof) => inside(player.x, player.z, roof));
    wetLens.update(dt, player.pitch, camera.aspect, wet, exposed, day);
    sky.update(camera, 1 - day, raining, controls.reflect);
  }
  let outstanding = 0;
  function render(t: number) {
    requestAnimationFrame(render);
    if (busy || outstanding >= 2) return;
    const dt = Math.max(0, Math.min(0.06, (t - last) / 1000));
    player.advanceLook(Math.max(0, t - last), turnDelay.valueAsNumber);
    elapsed += t - last;
    last = t;
    setCamera(dt);
    pipeline.render();
    outstanding++;
    void queue.onSubmittedWorkDone().then(() => outstanding--);
    adapt(day, dt, frames % 18 === 9);
    if (save) {
      save = false;
      const a = document.createElement("a");
      a.download = "Stillwater-" + active + ".png";
      canvas.toBlob((blob) => {
        if (!blob) return;
        a.href = URL.createObjectURL(blob);
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }, "image/png");
    }
    frames++;
    if (elapsed > 650) {
      el("fps").textContent = Math.round((frames * 1000) / elapsed) + " FPS";
      frames = elapsed = 0;
    }
  }
  await generate();
  requestAnimationFrame(render);
}
start().catch(error);
