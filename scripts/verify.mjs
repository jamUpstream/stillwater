import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
const folder = "output/playwright";
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const noGPU = await browser.newPage();
  await noGPU.addInitScript(() =>
    Object.defineProperty(navigator, "gpu", { value: undefined }),
  );
  await noGPU.goto(process.env.URL || "http://localhost:4173");
  await noGPU.getByText("WebGPU unavailable.", { exact: false }).waitFor();
  await noGPU.close();
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.addInitScript(() => {
    if (!window.GPUAdapter) return;
    const current = GPUCanvasContext.prototype.getCurrentTexture;
    window.times = [];
    GPUCanvasContext.prototype.getCurrentTexture = function () {
      if (this.canvas.width === 1920) window.times.push(performance.now());
      return current.call(this);
    };
    const create = GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice = async function (...args) {
      const device = await create.apply(this, args);
      window.testDevice = device;
      const submit = device.queue.submit.bind(device.queue);
      device.queue.submit = (buffers) => {
        window.submits++;
        return submit(buffers);
      };
      return device;
    };
  });
  await p.goto(process.env.URL || "http://localhost:4173");
  await p.locator("#walk").waitFor({ timeout: 45000 });
  console.log(
    browser.version(),
    await p.evaluate(() => [
      testDevice.adapterInfo.vendor,
      testDevice.adapterInfo.architecture,
      document.querySelector("canvas").width,
      document.querySelector("canvas").height,
    ]),
  );
  const snap = async (name) => {
    await p.waitForTimeout(1600);
    await p.screenshot({ path: folder + "/" + name + ".png" });
  };
  const bench = async (seconds) =>
    console.log(
      await p.evaluate(async (seconds) => {
        const wait = () =>
          new Promise((resolve) => requestAnimationFrame(resolve));
        await testDevice.queue.onSubmittedWorkDone();
        const start = performance.now(),
          ms = [];
        window.submits = 0;
        window.times = [];
        let last = start;
        do {
          await wait();
          const now = performance.now();
          ms.push(now - last);
          last = now;
        } while (last - start < seconds * 1000);
        await testDevice.queue.onSubmittedWorkDone();
        const total = performance.now() - start;
        assertFrames();
        function assertFrames() {
          if (times.length < 1) throw Error("No WebGPU frames recorded");
        }
        ms.length = 0;
        for (let i = 1; i < times.length; i++) ms.push(times[i] - times[i - 1]);
        return {
          uiFPS: document.querySelector("#fps").textContent,
          submits: window.submits,
          frames: times.length,
          seconds: total / 1000,
          fps: (times.length * 1000) / total,
          worst: Math.max(...ms),
          p95: ms.sort((a, b) => a - b)[Math.floor(ms.length * 0.95)],
        };
      }, seconds),
    );
  await snap("avenue");
  await p.context().setOffline(true);
  await p.click("#settings");
  assert(await p.isChecked("#dof"));
  assert(!(await p.isChecked("#motion")));
  await p.check("#motion");
  await p.click("#close");
  await p.locator("#walk").click();
  await p.waitForFunction(() => document.pointerLockElement !== null);
  await p.keyboard.down("w");
  await p.keyboard.down("Shift");
  console.log("Clear sprint, autofocus and motion blur");
  await bench(10);
  await p.keyboard.up("w");
  await p.keyboard.up("Shift");
  await p.evaluate(() =>
    document.dispatchEvent(
      new MouseEvent("mousemove", { movementX: -440, movementY: 43 }),
    ),
  );
  await snap("crossing");
  await p.keyboard.press("Tab");
  await p.locator("#panel").waitFor();
  const hour = async (h) =>
    p.locator("#hour").evaluate((el, h) => {
      el.value = h;
      el.dispatchEvent(new Event("change"));
    }, h);
  const toggle = async () =>
    p
      .locator((await p.locator("#panel").isVisible()) ? "#close" : "#settings")
      .click();
  await snap("camera-panel");
  assert.equal(await p.textContent("#turnDelayText"), "60 ms");
  await p.fill("#turnDelay", "0");
  assert.equal(await p.textContent("#turnDelayText"), "Off");
  await p.fill("#turnDelay", "85");
  assert.equal(await p.getAttribute("#turnDelay", "aria-valuetext"), "85 ms");
  await p.uncheck("#dof");
  assert(await p.isHidden("#focusRow"));
  await p.check("#dof");
  await p.fill("#distance", "1");
  assert.equal(await p.textContent("#focusText"), "0.4 m");
  await p.uncheck("#motion");
  await p.check("#motion");
  await p.fill("#blur", "75");
  assert.equal(await p.textContent("#blurText"), "75%");
  await snap("camera-effects");
  const still = p.waitForEvent("download");
  await p.click("#still");
  const capture = await still;
  await capture.saveAs(folder + "/still.png");
  assert((await readFile(folder + "/still.png")).length > 100000);
  await p.fill("#distance", "0");
  assert.equal(await p.textContent("#focusText"), "Auto");
  await p.uncheck("#motion");
  assert(await p.isHidden("#blurRow"));
  await p.fill("#music", "0");
  assert.equal(await p.textContent("#musicText"), "Off");
  await p.fill("#music", "33");
  assert.equal(await p.textContent("#musicText"), "33%");
  for (const id of ["bounce", "shafts", "reflect", "sound", "torch"]) {
    const item = p.locator("#" + id);
    const was = await item.isChecked();
    await item.click();
    assert.equal(await item.isChecked(), !was);
    await item.click();
  }
  await p.locator("#ev").fill("0.5");
  assert.equal(await p.textContent("#evText"), "+0.5 EV");
  await p.locator("#ev").fill("0");
  await p.click("#cityTab");
  await hour(22);
  await toggle();
  await snap("night");
  await toggle();
  await hour(11);
  await p.selectOption("#weather", "rain");
  await toggle();
  await snap("rain");
  console.log("Rain stationary");
  await bench(5);
  // Aim the camera into the rain, save the wet view and bring the lens
  // back to eye level. Exercise the wet lens switch without leaving rain.
  await p.click("#photo");
  await p.waitForFunction(() => document.pointerLockElement !== null);
  const tilt = async (movementY) =>
    p.evaluate(
      (movementY) =>
        document.dispatchEvent(
          new MouseEvent("mousemove", { movementX: 0, movementY }),
        ),
      movementY,
    );
  await tilt(-530);
  await snap("wet-lens-up");
  const rainyStill = p.waitForEvent("download");
  await p.keyboard.press("Enter");
  await (await rainyStill).saveAs(folder + "/rain-photo.png");
  assert((await readFile(folder + "/rain-photo.png")).length > 100000);
  await tilt(530);
  await p.waitForTimeout(280);
  await p.screenshot({ path: folder + "/wet-lens-draining.png" });
  await p.keyboard.press("Tab");
  await p.locator("#panel").waitFor();
  await p.click("#viewTab");
  assert(await p.isChecked("#wetLens"));
  await p.uncheck("#wetLens");
  assert(!(await p.isChecked("#wetLens")));
  await p.check("#wetLens");
  await p.click("#cityTab");
  await p.selectOption("#weather", "overcast");
  await toggle();
  await snap("overcast");
  await toggle();
  await p.click("#viewTab");
  await p.selectOption("#quality", "Native");
  await p.selectOption("#quality", "Low");
  await p.waitForTimeout(500);
  await p.selectOption("#quality", "High");
  await p.waitForTimeout(500);
  await p.selectOption("#quality", "Medium");
  await p.click("#cityTab");
  await p.fill("#seed", "Bayview");
  await p.locator("form button").click();
  await p.locator("#walk").waitFor();
  await snap("regenerated");
  assert.equal(await p.inputValue("#turnDelay"), "85");
  assert.equal(await p.textContent("#musicText"), "33%");
  await p.locator("#photo").click();
  const download = p.waitForEvent("download", { timeout: 10000 });
  await p.keyboard.press("Enter");
  const file = await download;
  await file.saveAs(folder + "/photo.png");
  const png = await readFile(folder + "/photo.png");
  assert(
    png.length > 100000 &&
      png.readUInt32BE(16) === 1920 &&
      png.readUInt32BE(20) === 1080,
  );
  console.log(file.suggestedFilename(), png.length, "bytes");
  assert.deepEqual(errors, []);
  console.log("No console or page errors");
} finally {
  await browser.close();
}
