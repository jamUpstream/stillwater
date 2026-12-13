import type { Part } from "./block";

type Facade = (
  mat: Part["mat"],
  tint: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  detail?: boolean,
  rx?: number,
  form?: Part["form"],
  rz?: number,
) => void;

const iron = 0x27292a;
const brass = 0xc19752;

export function architecture(
  f: Facade,
  style: number,
  w: number,
  H: number,
  trim: number,
  skin: "plaster" | "brick",
  color: number,
  frame: number,
  shop: number,
) {
  const classical = style === 0,
    stepped = style === 1;
  const masonry = classical ? trim : color;
  function shell() {
    // Offset bands throw a continuous shadow along the roof and the shopfront.
    f("concrete", trim, 0, H - 0.22, 0.064, w, 0.092, 0.31);
    f("metal", iron, 0, H - 0.151, 0.231, w, 0.033, 0.187);
    f("concrete", trim, 0, H + 0.085, 0.27, w + 0.046, 0.116, 0.41);
    const parapet = stepped ? 0.76 : 0.42;
    f(skin, color, 0, H + 0.17 + parapet / 2, -0.2, w, parapet, 0.42);
    f("concrete", trim, 0, H + 0.2 + parapet, -0.2, w + 0.05, 0.098, 0.56);
    if (stepped) {
      for (const [span, y] of [
        [0.56, 0.99],
        [0.32, 1.23],
      ]) {
        f(skin, color, 0, H + y + 0.09, -0.2, w * span, 0.24, 0.4);
        f(
          "concrete",
          trim,
          0,
          H + y + 0.22,
          -0.2,
          w * span + 0.066,
          0.062,
          0.49,
        );
      }
      for (const side of [-1, 1])
        for (const k of [0, 1]) {
          const x = side * (w / 2 - 0.11 - k * 0.13);
          f("concrete", trim, x, (H + 4.44) / 2, 0.075, 0.095, H - 2.78, 0.184);
          f("concrete", trim, x, H + 0.9 - k * 0.14, 0.1, 0.122, 0.27, 0.235);
        }
    } else {
      const n = Math.round(w / (classical ? 0.51 : 0.74));
      for (let i = 0; i < n; i++) {
        const x = w * ((i + 0.5) / n - 0.5);
        f("concrete", trim, x, H - 0.12, 0.285, 0.157, 0.281, 0.237, true);
        f("concrete", trim, x, H - 0.266, 0.16, 0.12, 0.118, 0.249, true);
      }
    }
    const stack = w * (classical ? -0.35 : 0.31);
    f("brick", 0x784937, stack, H + 0.626, -2.55, 0.89, 1.328, 0.61);
    f("concrete", trim, stack, H + 1.32, -2.55, 1.01, 0.125, 0.73);
    for (const s of [-1, 1]) {
      f(
        "brick",
        0x975036,
        stack + s * 0.212,
        H + 1.581,
        -2.55,
        0.239,
        0.434,
        0.239,
        false,
        0,
        "rod",
      );
      f(
        "brick",
        0xac6c53,
        stack + s * 0.212,
        H + 1.764,
        -2.55,
        0.291,
        0.092,
        0.291,
        false,
        0,
        "rod",
      );
    }
    f("concrete", trim, 0, 3.586, 0.096, w + 0.044, 0.097, 0.57);
    f("metal", iron, 0, 3.661, 0.22, w + 0.044, 0.046, 0.385);
    if (!stepped) {
      f("concrete", trim, 0, 4.07, 0.047, w, 0.093, 0.185);
      for (const s of [-1, 1]) {
        const x = s * (w / 2 - 0.14);
        f(skin, color, x, (H + 3.68) / 2, 0.042, 0.269, H - 3.68, 0.125);
        for (let y = 3.94; y < H - 0.51; y += 0.6) {
          f(
            classical ? "concrete" : skin,
            masonry,
            x - s * 0.042,
            y,
            0.071,
            0.36,
            0.253,
            0.172,
            true,
          );
        }
      }
    }
  }
  function windowTrim(x: number, y: number, width: number, h: number) {
    const top = y + h;
    f("concrete", trim, x, y - 0.122, 0.016, width + 0.145, 0.063, 0.226, true);
    f("metal", frame, x, y + 0.039, -0.065, width - 0.13, 0.06, 0.089, true);
    for (const s of [-1, 1]) {
      if (classical || stepped)
        f(
          "concrete",
          trim,
          x + s * (width / 2 + 0.046),
          y + h / 2,
          0.019,
          0.094,
          h,
          0.119,
          true,
        );
      if (!stepped) {
        f(
          "metal",
          frame,
          x + s * width * 0.24,
          top - 0.395,
          -0.089,
          0.024,
          0.76,
          0.033,
          true,
        );
        f(
          "concrete",
          trim,
          x + s * width * 0.39,
          y - 0.181,
          0.062,
          0.105,
          0.132,
          0.157,
          true,
        );
      }
    }
    if (classical) {
      f(
        "concrete",
        trim,
        x,
        top,
        0.038,
        width + 0.32,
        0.448,
        0.214,
        false,
        0,
        "hood",
      );
      // Radial joints and a central keystone in the raised stone arch.
      for (const i of [-2, -1, 0, 1, 2]) {
        const angle = i * 0.47;
        f(
          "concrete",
          i === 0 ? 0xdbceb4 : trim,
          x + Math.sin(angle) * 0.733,
          top + Math.cos(angle) * 0.348,
          0.121,
          i === 0 ? 0.16 : 0.037,
          i === 0 ? 0.287 : 0.2,
          0.115,
          true,
          0,
          "box",
          -0.65 * angle,
        );
      }
      f("metal", frame, x, top - 0.045, -0.068, width, 0.069, 0.091);
    } else {
      f("concrete", trim, x, top + 0.095, 0.015, width + 0.24, 0.19, 0.23);
      f(
        "concrete",
        trim,
        x,
        top + 0.213,
        0.064,
        width + 0.365,
        0.063,
        0.272,
        true,
      );
      if (stepped) {
        for (const i of [-1, 0, 1])
          f(
            "concrete",
            trim,
            x + i * 0.101,
            top + 0.17,
            0.091,
            0.072,
            0.293 - Math.abs(i) * 0.079,
            0.167,
            true,
          );
      } else {
        f("concrete", trim, x, top + 0.108, 0.121, 0.161, 0.263, 0.114, true);
      }
    }
  }
  function shopfront(cols: number, step: number) {
    for (let i = 0; i <= cols; i++) {
      const x =
        (i - cols / 2) * step + (i === 0 ? 0.092 : i === cols ? -0.092 : 0);
      f("wood", shop, x, 1.305, 0.043, 0.172, 2.5, 0.135);
      f("wood", shop, x, 1.31, 0.117, 0.106, 1.955, 0.038, true);
      f("wood", shop, x, 0.172, 0.08, 0.214, 0.322, 0.179);
      f("wood", shop, x, 2.411, 0.081, 0.233, 0.269, 0.197);
      for (const y of [0.346, 2.277, 2.515])
        f("metal", brass, x, y, 0.108, 0.213, 0.023, 0.159, true);
      if (i <= 1) continue;
      const mid = step * (i - 0.5) - w / 2;
      f("wood", shop, mid, 0.258, 0.056, step - 0.172, 0.383, 0.082);
      f("concrete", 0x706962, mid, 0.068, 0.059, step - 0.184, 0.11, 0.152);
      f("wood", shop, mid, 0.471, 0.037, step - 0.134, 0.066, 0.222);
      for (const s of [-1, 1]) {
        const cx = mid + s * (step - 0.31) * 0.25;
        const span = (step - 0.31) * 0.5 - 0.132;
        for (const edge of [-1, 1]) {
          f(
            "wood",
            shop,
            cx,
            0.278 + edge * 0.105,
            0.112,
            span,
            0.033,
            0.045,
            true,
          );
          f(
            "wood",
            shop,
            cx + (edge * span) / 2,
            0.278,
            0.112,
            0.035,
            0.24,
            0.045,
            true,
          );
        }
      }
    }
    for (const y of [2.58, 3.299]) {
      f("wood", shop, 0, y, 0.166, w - 0.206, 0.064, 0.112);
      f("metal", brass, 0, y, 0.226, w - 0.23, 0.016, 0.013, true);
    }
    for (const s of [-1, 1]) {
      f("wood", shop, s * (w / 2 - 0.19), 2.936, 0.168, 0.138, 0.684, 0.112);
      f(
        "metal",
        brass,
        s * (w / 2 - 0.205),
        2.936,
        0.228,
        0.021,
        0.616,
        0.014,
        true,
      );
    }
  }
  function planter(x: number, y: number, r: () => number) {
    const pot = r() < 0.5 ? 0x874c34 : 0x364b37;
    const flower = r() < 0.5 ? 0xd66754 : 0xe9b568;
    f("wood", pot, x, y, 1.049, 1.33, 0.189, 0.213, true);
    f("wood", pot, x, y + 0.079, 1.049, 1.375, 0.047, 0.248, true);
    for (const s of [-1, 1]) {
      f(
        "metal",
        iron,
        x + s * 0.482,
        y - 0.061,
        1.029,
        0.051,
        0.039,
        0.27,
        true,
      );
      f(
        "metal",
        iron,
        x + s * 0.482,
        y - 0.041,
        1.166,
        0.054,
        0.166,
        0.019,
        true,
      );
    }
    for (let i = 0; i < 67; i++) {
      const u = x + (r() - 0.5) * 1.26;
      const tilt = r() * 1.89;
      const h = 0.134 + r() * 0.113;
      f(
        "leaf",
        r() < 0.5 ? 0x577139 : 0x718141,
        u,
        y + 0.091 + Math.cos(tilt) * h * 0.43,
        1.063 + Math.sin(tilt) * h * 0.46,
        0.09,
        h,
        h,
        true,
        tilt,
        "leaf",
        (r() - 0.5) * 1.7,
      );
      if (i % 6 === 0) {
        const lift = 0.136 + r() * 0.129;
        f(
          "wood",
          0x51602a,
          u,
          y + 0.084 + lift / 2,
          1.056,
          0.012,
          lift,
          0.012,
          true,
        );
        f(
          "plaster",
          flower,
          u,
          y + 0.084 + lift,
          1.056,
          0.094,
          0.085,
          0.087,
          true,
          0,
          "oval",
        );
      }
    }
  }
  return { shell, windowTrim, shopfront, planter };
}

// The wall is at z=0 in this local frame. Each flight leaves an inner walkway
// clear along the windows and has a corresponding opening on the next landing.
export function escapeStairs(f: Facade, floors: number) {
  const dark = 0x363333;
  for (let l = 1; l < floors; l++) {
    const base = 0.96 + l * 3;
    const deck = (x: number, width: number, z: number, depth: number) => {
      f("metal", dark, x, base, z, width, 0.071, depth);
    };
    deck(0, 5.35, 0.453, 0.792);
    if (l === 1) deck(0, 5.35, 1.239, 0.779);
    else for (const s of [-1, 1]) deck(s * 2.153, 1.044, 1.239, 0.779);
    for (const y of [base - 0.05, base + 0.195, base + 1.025]) {
      f("metal", iron, 0, y, 1.629, 5.417, 0.056, 0.065);
      for (const s of [-1, 1])
        f("metal", iron, s * 2.676, y, 0.827, 0.051, 0.057, 1.604);
    }
    for (let i = 0; i <= 32; i++) {
      const post = i % 8 === 0;
      f(
        "metal",
        dark,
        (i - 16) * 0.167,
        base + 0.49,
        1.63,
        post ? 0.052 : 0.022,
        1.066,
        0.03,
        !post,
      );
    }
    for (const s of [-1, 1]) {
      for (let i = 1; i < 10; i++)
        f(
          "metal",
          iron,
          s * 2.675,
          base + 0.509,
          i * 0.163,
          0.023,
          1.021,
          0.023,
          true,
        );
      for (const v of [0.61, 2.481]) {
        f("metal", iron, s * v, base - 0.129, 0.836, 0.078, 0.13, 1.672);
        f(
          "metal",
          iron,
          s * v,
          base - 0.59,
          0.777,
          0.07,
          0.076,
          1.71,
          false,
          -0.52,
        );
      }
    }
    if (l + 1 === floors) continue;
    const slope = Math.atan2(3, 3.26);
    for (const z of [0.862, 1.568])
      f(
        "metal",
        iron,
        0,
        base + 1.466,
        z,
        4.441,
        0.131,
        0.051,
        false,
        0,
        "box",
        slope,
      );
    f(
      "metal",
      iron,
      0,
      base + 2.425,
      0.862,
      4.441,
      0.044,
      0.045,
      false,
      0,
      "box",
      slope,
    );
    for (let i = 0; i < 15; i++) {
      const x = ((i - 7) * 3.26) / 15,
        y = base + 0.2 * (i + 1);
      f("metal", dark, x, y, 1.218, 0.249, 0.045, 0.716);
      if (i % 2 === 0)
        f("metal", iron, x, y + 0.402, 0.864, 0.024, 0.921, 0.025, true);
    }
  }
}

export type Stock = { height: number; tint: number; width: number };
export function displayShelf(
  f: Facade,
  trade: string,
  x: number,
  y: number,
  w: number,
  items: Stock[],
) {
  const ivory = 0xe9d9b8;
  f("wood", 0x76513b, x, y - 0.027, -0.62, w, 0.055, 0.38);
  f("metal", brass, x, y - 0.023, -0.423, w, 0.019, 0.02, true);
  for (const s of [-1, 1])
    f(
      "metal",
      iron,
      x + s * (w / 2 - 0.074),
      y + 0.203,
      -0.733,
      0.037,
      0.482,
      0.036,
      true,
    );
  items.forEach(({ height, tint, width }, i) => {
    const u = x + (w * (i - 4)) / 10;
    const small = (
      mat: Part["mat"],
      c: number,
      cx: number,
      cy: number,
      z: number,
      a: number,
      b: number,
      d: number,
      form: Part["form"] = "box",
      rx = 0,
    ) => f(mat, c, cx, y + cy, z, a, b, d, true, rx, form);
    if (trade === "MARKET" || trade === "COFFEE") {
      const h = height * 0.66 + 0.045;
      const jar = i % 3 === 1;
      small(
        "wood",
        i % 2 ? tint : 0x785332,
        u,
        h / 2,
        -0.579,
        0.135,
        h,
        0.131,
        jar ? "rod" : "box",
      );
      small(
        "wood",
        ivory,
        u,
        h * 0.46,
        -0.579,
        0.139,
        h * 0.36,
        0.135,
        jar ? "rod" : "box",
      );
      small(
        "metal",
        brass,
        u,
        h + 0.008,
        -0.579,
        0.134,
        0.022,
        0.13,
        jar ? "rod" : "box",
      );
      const emblem = i % 3 === 0 ? 0x7b3325 : 0x31493a;
      small("wood", emblem, u, h * 0.48, -0.51, 0.048, 0.034, 0.008, "oval");
      small("wood", emblem, u, h * 0.36, -0.51, 0.06, 0.005, 0.008);
    } else if (trade === "RECORDS" || trade === "STUDIO") {
      if (i % 2) return;
      small("wood", tint, u, 0.167, -0.598, 0.332, 0.334, 0.048);
      small(
        "metal",
        trade === "RECORDS" ? 0x181718 : ivory,
        u,
        0.176,
        -0.564,
        0.273,
        0.016,
        0.273,
        "rod",
        Math.PI / 2,
      );
      small(
        "wood",
        trade === "RECORDS" ? ivory : tint,
        u,
        0.176,
        -0.552,
        0.083,
        0.014,
        0.083,
        "rod",
        Math.PI / 2,
      );
    } else if (trade === "BAKERY") {
      small(
        "wood",
        i % 2 ? 0xb86c2c : 0xe4a856,
        u,
        0.063,
        -0.61,
        0.185,
        0.136,
        0.299,
        "oval",
      );
      for (const s of [-1, 1])
        small(
          "wood",
          0xf7ce8d,
          u,
          0.125,
          -0.61 + s * 0.041,
          0.082,
          0.013,
          0.023,
          "oval",
        );
    } else if (trade === "FLOWERS") {
      if (i % 2) return;
      small("wood", tint, u, 0.094, -0.59, 0.173, 0.188, 0.173, "rod");
      for (const s of [-1, 0, 1]) {
        const h = 0.209 + height * 0.49 - 0.031 * Math.abs(s);
        small("wood", 0x48572e, u + s * 0.057, h / 2, -0.59, 0.015, h, 0.015);
        small(
          "wood",
          s === 0 ? ivory : 0xcc6656,
          u + s * 0.057,
          h,
          -0.591 + s * 0.045,
          0.129,
          0.106,
          0.141,
          "oval",
        );
      }
    } else if (trade === "OPTICS") {
      if (i % 2) return;
      small("metal", brass, u, 0.071, -0.56, 0.014, 0.142, 0.014);
      small("metal", iron, u, 0.139, -0.56, 0.185, 0.012, 0.024);
      for (const s of [-1, 1])
        small(
          "metal",
          0x373336,
          u + s * 0.051,
          0.128,
          -0.537,
          0.091,
          0.073,
          0.025,
          "oval",
        );
    } else if (trade === "TAILOR") {
      const h = height * 0.8;
      small("plaster", tint, u, h / 2, -0.598, 0.157, h, 0.191, "rod");
      small("wood", ivory, u, h + 0.016, -0.598, 0.088, 0.032, 0.105, "rod");
    } else {
      const a = Math.min(width, w / 10 - 0.018);
      small("wood", tint, u, height / 2, -0.62, a, height, 0.238);
      for (const t of [0.21, 0.83])
        small("wood", ivory, u, height * t, -0.498, a * 0.83, 0.015, 0.009);
    }
  });
}
