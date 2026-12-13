import { random } from "../gen/random";

// Under the Awning. Two bars per phrase in D major at 64 bpm.
// Each row pairs the low notes and pad voicing with a melody in [beat, MIDI key] pairs.
type Phrase = [number[], number[][]];
const phrases: Phrase[] = [
  [
    [38, 45, 54, 57, 64],
    [
      [1, 69],
      [2.5, 73],
      [3, 76],
      [5.5, 73],
      [6.5, 69],
    ],
  ],
  [
    [37, 45, 52, 59, 64],
    [
      [0.5, 71],
      [2, 69],
      [4, 64],
      [6, 66],
    ],
  ],
  [
    [35, 42, 50, 57, 62],
    [
      [0, 66],
      [1.5, 69],
      [3, 71],
      [5.5, 69],
      [6, 66],
    ],
  ],
  [
    [31, 38, 47, 54, 59],
    [
      [0, 62],
      [2, 66],
      [3.5, 69],
      [6, 64],
    ],
  ],
  [
    [40, 47, 55, 59, 66],
    [
      [1, 67],
      [2.5, 71],
      [3, 74],
      [5, 71],
      [6, 66],
    ],
  ],
  [
    [35, 42, 50, 57, 62],
    [
      [0, 69],
      [2, 66],
      [4.5, 62],
    ],
  ],
  [
    [31, 38, 47, 57, 62],
    [
      [0.5, 59],
      [1.5, 62],
      [2, 66],
      [4, 64],
      [6.5, 62],
    ],
  ],
  [
    [33, 40, 50, 57, 59],
    [
      [1, 64],
      [3, 59],
      [5, 61],
    ],
  ],
  [
    [38, 45, 54, 57, 64],
    [
      [0, 62],
      [1.5, 69],
      [2.5, 73],
      [3, 76],
      [4.5, 78],
      [6, 76],
    ],
  ],
  [
    [42, 49, 57, 61, 64],
    [
      [0, 73],
      [2.5, 69],
      [3, 66],
      [6, 64],
    ],
  ],
  [
    [31, 38, 47, 54, 59],
    [
      [0.5, 62],
      [1.5, 66],
      [2, 69],
      [3.5, 71],
      [5, 74],
      [6.5, 69],
    ],
  ],
  [
    [38, 45, 52, 54, 61],
    [
      [0, 66],
      [2, 64],
      [4, 61],
      [5.5, 62],
    ],
  ],
  [
    [40, 47, 55, 59, 62],
    [
      [1, 59],
      [2, 62],
      [3, 66],
      [4.5, 67],
      [6.5, 71],
    ],
  ],
  [
    [33, 40, 52, 57, 61],
    [
      [0, 69],
      [2.5, 64],
      [4, 61],
      [6, 59],
    ],
  ],
  [
    [31, 38, 47, 54, 59],
    [
      [0, 62],
      [2, 66],
      [3.5, 69],
      [5.5, 66],
    ],
  ],
  [
    [38, 45, 52, 54, 57],
    [
      [1, 64],
      [3, 62],
    ],
  ],
];

export const loopSeconds = 120;
type Note = { at: number; key: number; level: number; pad: boolean };
export function score(seed: string) {
  const r = random(seed + "/score");
  const notes: Note[] = [];
  const beat = loopSeconds / (phrases.length * 8);
  phrases.forEach(([chord, melody], i) => {
    function add(offset: number, key: number, level: number, pad = false) {
      notes.push({
        at: (8 * i + offset) * beat + r() * 0.026,
        key,
        level: level * (0.91 + 0.16 * r()),
        pad,
      });
    }
    add(0, chord[0], 0.045);
    add(0.62, chord[1], 0.022);
    add(2.15, chord[2], 0.017);
    add(4, chord[1], 0.024);
    add(4.66, chord[3], 0.015);
    if (i % 4 !== 3) add(6.12, chord[2], 0.012);
    for (let k = 2; k < 5; k++) add(0.1 * k, chord[k], 0.009, true);
    for (const [offset, key] of melody)
      add(offset, key, offset % 1 === 0 ? 0.046 : 0.035);
  });
  return notes.sort((a, b) => a.at - b.at);
}

export function soundtrack(c: BaseAudioContext, out: AudioNode, seed: string) {
  const notes = score(seed);
  const bus = c.createGain(),
    room = c.createConvolver(),
    send = c.createGain();
  bus.gain.value = 2.25;
  bus.connect(out);
  // A stereo impulse with a short pre-delay lets the piano decay into the pad.
  const r = random(seed + "/room");
  const impulse = c.createBuffer(
    2,
    Math.floor(c.sampleRate * 3.6),
    c.sampleRate,
  );
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = Math.round(c.sampleRate * 0.028); i < data.length; i++) {
      const t = i / c.sampleRate;
      data[i] =
        (2 * r() - 1) * Math.exp(-2.21 * t) * Math.sqrt(15 / c.sampleRate);
    }
  }
  room.normalize = false;
  room.buffer = impulse;
  send.gain.value = 0.38;
  bus.connect(room).connect(send).connect(out);
  const wave = (partials: number[]) =>
    c.createPeriodicWave(
      new Float32Array(partials.length),
      Float32Array.from(partials),
    );
  const felt = wave([0, 1, 0.37, 0.105, 0.036, 0.019, 0.014, 0.005]);
  const hammer = wave([0, 0.25, 0.67, 0.48, 0.21, 0.13, 0.08, 0.046, 0.025]);
  const strings = wave([0, 1, 0.24, 0.11, 0.031, 0.011]);

  function play(note: Note, start: number) {
    const { key, level, pad } = note;
    const hz = 440 * 2 ** ((key - 69) / 12);
    const pan = (key - 56) * 0.012;
    function voice(
      timbre: PeriodicWave,
      cents: number,
      peak: number,
      attack: number,
      decay: number,
      spread: number,
    ) {
      const osc = c.createOscillator(),
        env = c.createGain(),
        pos = c.createStereoPanner();
      osc.setPeriodicWave(timbre);
      osc.frequency.value = hz;
      osc.detune.value = cents;
      pos.pan.value = pan + spread;
      const volume = env.gain;
      volume.setValueAtTime(0, start);
      volume.linearRampToValueAtTime(peak, start + attack);
      if (pad) volume.linearRampToValueAtTime(peak * 0.82, start + 6.15);
      else
        volume.exponentialRampToValueAtTime(
          peak * 0.52,
          start + attack + decay * 0.065,
        );
      volume.exponentialRampToValueAtTime(0.00001, start + decay);
      osc.connect(env).connect(pos).connect(bus);
      osc.start(start);
      osc.stop(start + decay + 0.02);
    }
    if (pad) {
      voice(strings, -4, level, 2.3, 10.7, -0.54);
      voice(strings, 4.6, level, 2.9, 10.4, 0.54);
    } else {
      const sustain = 7.1 - (key - 31) * 0.069;
      voice(felt, -1.3, level, 0.013, sustain, -0.12);
      voice(felt, 2.7, level * 0.48, 0.023, sustain * 0.87, 0.14);
      voice(hammer, 5, level * 0.32, 0.005, 0.63, 0);
    }
  }

  let origin = c.currentTime + 0.08,
    index = 0;
  // Use the audio clock for note starts so a slow frame cannot change the tempo.
  function schedule(until = c.currentTime + 2) {
    while (origin + notes[index].at < until) {
      const start = origin + notes[index].at;
      if (start >= c.currentTime) play(notes[index], start);
      if (++index === notes.length) {
        index = 0;
        origin += loopSeconds;
      }
    }
  }
  return schedule;
}
