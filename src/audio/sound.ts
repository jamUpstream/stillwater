import { soundtrack } from "./music";
import { random } from "../gen/random";

const breathGain = 0.4;

// Filtered air through changing resonances gives inhalation a brighter
// character than exhalation. A slow recovery keeps breaths going after a run.
export function respiration(phase: number, effort: number) {
  const inhale = phase < 0.4;
  const t = inhale ? phase / 0.4 : (phase - 0.4) / 0.6;
  const shape = Math.sin(Math.PI * t) ** 1.5;
  return {
    level:
      breathGain * shape * (0.013 + 0.143 * effort) * (inhale ? 0.78 : 1.12),
    hz: (inhale ? 1020 : 620) + shape * (inhale ? 510 : 260) + effort * 140,
    period: 4.45 - 2.92 * effort,
  };
}

export function sound(seed: string) {
  const r = random("sound" + seed);
  let ctx: AudioContext | undefined, buffer: AudioBuffer;
  let enabled = true,
    wet = false,
    foot = 1,
    effort = 0,
    phase = 0;
  let musicLevel = 0.4;
  let schedule: ReturnType<typeof soundtrack> | undefined;
  let mix: GainNode,
    music: GainNode,
    shower: GainNode,
    lungs: GainNode,
    throat: BiquadFilterNode,
    air: BiquadFilterNode;

  function noise(
    out: AudioNode,
    type: BiquadFilterType,
    hz: number,
    q: number,
    level: number,
    start = 0,
    attack = 0,
    duration = 0,
  ) {
    const c = ctx!,
      src = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      gain = c.createGain();
    src.buffer = buffer;
    src.loop = true;
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    gain.gain.value = level;
    src.connect(filter).connect(gain).connect(out);
    src.start(start, r() * 6);
    if (duration) {
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(level, start + attack);
      gain.gain.exponentialRampToValueAtTime(0.00001, start + duration);
      src.stop(start + duration + 0.002);
    }
    return filter;
  }
  function makeRain(c: AudioContext) {
    shower = c.createGain();
    shower.gain.value = wet ? 1 : 0;
    shower.connect(mix);
    for (const side of [-1, 1]) {
      const pan = c.createStereoPanner();
      pan.pan.value = side * 0.82;
      pan.connect(shower);
      noise(pan, "lowpass", 1250, 0.4, 0.081);
      noise(pan, "bandpass", 5300, 0.56, 0.034);
      // Bake thousands of scattered, resonant drops once per channel.
      const splats = c.createBuffer(1, c.sampleRate * 9, c.sampleRate);
      const samples = splats.getChannelData(0);
      for (let j = 0; j < 1500; j++) {
        const off = Math.floor(r() * samples.length),
          hz = 680 + r() * 4100,
          level = 0.003 + r() ** 5 * 0.045,
          decay = 80 + r() * 190;
        for (let i = 0; i < 0.037 * c.sampleRate; i++) {
          const t = i / c.sampleRate;
          samples[(off + i) % samples.length] +=
            level *
            Math.exp(-decay * t) *
            Math.sin(2 * Math.PI * hz * t * (1 + 4 * t));
        }
      }
      const src = c.createBufferSource();
      src.buffer = splats;
      src.loop = true;
      src.connect(pan);
      src.start();
    }
  }
  return {
    musicVolume(level: number) {
      musicLevel = Math.max(0, Math.min(1, level));
      if (!ctx) return;
      const now = ctx.currentTime;
      music.gain.cancelAndHoldAtTime(now);
      music.gain.linearRampToValueAtTime(musicLevel, now + 0.045);
    },
    mute(off: boolean) {
      enabled = !off;
      if (ctx) void (off ? ctx.suspend() : ctx.resume());
    },
    unlock() {
      if (!enabled) return;
      if (!ctx) {
        const c = (ctx = new AudioContext());
        mix = c.createGain();
        mix.gain.value = 0.84;
        mix.connect(c.destination);
        music = c.createGain();
        music.gain.value = musicLevel;
        music.connect(mix);
        schedule = soundtrack(c, music, seed);
        schedule();
        buffer = c.createBuffer(1, c.sampleRate * 7, c.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = r() * 2 - 1;
        noise(mix, "lowpass", 200, 0.45, 0.097);
        noise(mix, "lowpass", 930, 0.5, 0.016);
        makeRain(c);
        lungs = c.createGain();
        lungs.gain.value = 0;
        lungs.connect(mix);
        throat = noise(lungs, "bandpass", 800, 1.35, 0.85);
        air = noise(lungs, "bandpass", 2300, 0.81, 0.29);
        noise(lungs, "bandpass", 355, 1.4, 0.48);
      }
      void ctx.resume();
    },
    breathe(dt: number, speed: number) {
      if (!ctx || !enabled || !dt) return;
      schedule?.();
      const target = Math.min(1, speed / 5.1) ** 1.75;
      effort +=
        (target - effort) * (1 - Math.exp(-dt / (target > effort ? 2.1 : 5.4)));
      const breath = respiration(phase, effort);
      phase = (phase + dt / breath.period) % 1;
      const now = ctx.currentTime;
      lungs.gain.setTargetAtTime(breath.level, now, 0.04);
      throat.frequency.setTargetAtTime(breath.hz, now, 0.05);
      air.frequency.setTargetAtTime(breath.hz * 2.13, now, 0.046);
    },
    step(paved: boolean, speed: number, landing: boolean, pooled: boolean) {
      if (!ctx || !enabled) return;
      const c = ctx,
        now = c.currentTime + 0.004;
      const run = Math.min(1, Math.max(0, (speed - 1.87) / 3.23));
      const force =
        (landing ? 1.4 : speed < 1.35 ? 0.51 : 0.87 + run * 0.41) *
        (0.9 + r() * 0.18);
      const pitch = 0.9 + r() * 0.21,
        toe = now + 0.078 - run * 0.041 + r() * 0.013;
      const pan = c.createStereoPanner();
      foot = -foot;
      pan.pan.value = landing ? 0 : foot * (0.12 + r() * 0.09);
      pan.connect(mix);
      // The heel excites a short low resonance. A second, softer strike
      // and granular scuff follow as weight rolls forward onto the sole.
      const thud = c.createOscillator(),
        env = c.createGain();
      thud.frequency.setValueAtTime((paved ? 139 : 112) * pitch, now);
      thud.frequency.exponentialRampToValueAtTime(51, now + 0.095);
      env.gain.setValueAtTime(0, now);
      env.gain.linearRampToValueAtTime(0.115 * force, now + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.133);
      thud.connect(env).connect(pan);
      thud.start(now);
      thud.stop(now + 0.135);
      noise(
        pan,
        "lowpass",
        (paved ? 510 : 340) * pitch,
        1.3,
        0.79 * force,
        now,
        0.004,
        0.22,
      );
      noise(
        pan,
        "bandpass",
        (paved ? 1800 : 970) * pitch,
        1.45,
        0.22 * force,
        now,
        0.002,
        0.084,
      );
      noise(pan, "lowpass", 460 * pitch, 0.73, 0.48 * force, toe, 0.009, 0.205);
      noise(
        pan,
        "bandpass",
        (paved ? 2350 : 3640) * pitch,
        0.71,
        (paved ? 0.052 : 0.083) * force,
        toe,
        0.017,
        0.245,
      );
      for (let i = 0; i < (paved ? 3 : 7); i++) {
        noise(
          pan,
          "bandpass",
          1100 + r() * 2800,
          2.8,
          force * r() * 0.085,
          toe + 0.08 * r(),
          0.001,
          0.029,
        );
      }
      if (wet) {
        const splash = force * (pooled ? 1 : 0.32);
        noise(pan, "bandpass", 3050, 0.66, 0.28 * splash, now, 0.014, 0.32);
        noise(pan, "bandpass", 850, 0.76, 0.37 * splash, toe, 0.021, 0.32);
        for (let j = 0; j < (pooled ? 9 : 3); j++) {
          const t = toe + r() * 0.154,
            hz = 730 + r() * 1950;
          const bubble = noise(
            pan,
            "bandpass",
            hz,
            8,
            0.24 * splash,
            t,
            0.002,
            0.067,
          );
          bubble.frequency.setValueAtTime(hz, t);
          bubble.frequency.exponentialRampToValueAtTime(hz * 1.7, t + 0.051);
        }
      }
    },
    weather(raining: boolean) {
      wet = raining;
      if (ctx) shower.gain.setTargetAtTime(wet ? 1 : 0, ctx.currentTime, 0.28);
    },
    dispose() {
      void ctx?.close();
    },
  };
}
