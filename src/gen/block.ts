import { serviceBay } from "./alley";
import { gutter, utilityPole, wires, manhole } from "./utilities";
import { fixtures, type castings } from "./fixtures";
import {
  architecture,
  escapeStairs,
  displayShelf,
  type Stock,
} from "./architecture";
import { tree } from "./tree";
import type { Limb } from "./profiles";
import { random } from "./random";
import type { Finish } from "./surface";
export type V = [number, number, number];
export type Rect = { x: number; z: number; w: number; d: number };
type Mat =
  | Finish
  | "lantern"
  | "display"
  | "glow"
  | "contact"
  | "room"
  | `sign:${string}`;
type Form =
  | keyof typeof castings
  | "nut"
  | "sack"
  | "ring"
  | "link"
  | "crossLink"
  | "lampArm"
  | "rim"
  | "taper"
  | "hoop"
  | "oval"
  | "hood"
  | "cap"
  | "lampBase"
  | "handle"
  | "tuft"
  | "trunk"
  | "box"
  | "rod"
  | "leaf"
  | "round"
  | "plane"
  | "rail"
  | "slat"
  | "branch";
export type Part = {
  at: V;
  size: V;
  rot: V;
  tint: number;
  mat: Mat;
  form: Form;
  detail: boolean;
};
export type Block = {
  parts: Part[];
  limbs: Limb[];
  walls: Rect[];
  solids: Rect[];
  awnings: Rect[];
  walk: Rect;
  lamps: V[];
};
const pi = Math.PI,
  iron = 0x303337,
  stone = 0xd4c7ae,
  dark = 0x1c2021;
const trades = [
  "BOOKS",
  "COFFEE",
  "BAKERY",
  "FLOWERS",
  "MARKET",
  "OPTICS",
  "RECORDS",
  "TAILOR",
  "SUPPLY",
  "STUDIO",
];
const names = [
  "ALDER",
  "ORIEL",
  "MORROW",
  "FINCH",
  "ELM",
  "VESPER",
  "ARLO",
  "ROAN",
  "HOLLIS",
  "REED",
  "LARK",
  "SABLE",
];
export function block(seed: string, side: number, row: number): Block {
  const r = random(seed + ":" + side + ":" + row),
    pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
  const extra = random(seed + side + "decor" + row);
  const parts: Part[] = [],
    limbs: Limb[] = [],
    solids: Rect[] = [],
    awnings: Rect[] = [],
    walls: Rect[] = [],
    lamps: V[] = [];
  const cx = side * 21,
    cz = row * 50,
    yaw = (-side * pi) / 2;
  // local +Z points from the shopfront toward the avenue
  function pos(x: number, y: number, z: number): V {
    return [cx - side * z, y, cz + side * x];
  }
  const rect = (x: number, z: number, w: number, d: number) => ({
    x: cx - side * z,
    z: cz + side * x,
    w: d,
    d: w,
  });
  const solid = (x: number, z: number, w: number, d: number) =>
    solids.push(rect(x, z, w, d));
  function b(
    mat: Mat,
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rx = 0,
    rz = 0,
    form: Form = "box",
    detail = false,
  ) {
    parts.push({
      mat,
      tint,
      at: pos(x, y, z),
      size: [w, h, d],
      rot: [rx, yaw + ry, rz],
      form,
      detail,
    });
  }
  function rod(
    x: number,
    y: number,
    z: number,
    d: number,
    h: number,
    c = iron,
    mat: Mat = "metal",
  ) {
    b(mat, c, x, y, z, d, h, d, 0, 0, 0, "rod");
  }
  function line(a: V, e: V, d: number, c = iron, mat: Mat = "metal") {
    const [x, y, z] = e.map((v, i) => v - a[i]),
      l = Math.hypot(x, y, z);
    b(
      mat,
      c,
      a[0] + x / 2,
      a[1] + y / 2,
      a[2] + z / 2,
      d,
      mat === "bark" ? l + d * 0.65 : l,
      d,
      Math.atan2(x, z),
      Math.acos(y / l),
      0,
      mat === "wood" || mat === "bark" ? "branch" : "rail",
    );
  }
  function contact(x: number, z: number, w: number, d: number, y = 0.154) {
    b("contact", 0x000000, x, y, z, w, d, 1, 0, -pi / 2, 0, "plane");
  }
  const kit = { b, line, contact, solid };
  const street = fixtures(kit);
  b("concrete", 0xbcb7ad, 0, 0.065, 0, 39.9, 0.13, 31.9);
  for (let j = 0; j < 2; j++)
    for (let i = -13; i < 13; i++) {
      const z = j ? -14.38 : 14.38;
      b(
        "concrete",
        pick([0xbbb7ae, 0xafa99e, 0xb6b3ab]),
        i * 1.52 + 0.76,
        0.135,
        z,
        1.51,
        0.03,
        2.749,
      );
      gutter(kit, i * 1.52 + 0.76, j ? -1 : 1);
    }
  for (const s of [-1, 1])
    for (let i = -8; i < 8; i++)
      b(
        "concrete",
        0xbdb9b0,
        18.34 * s,
        0.134,
        i * 1.62 + 0.81,
        3.24,
        0.03,
        1.61,
      );
  const split = 9 + r() * 1.8;
  const firstStyle = Math.floor(
    random(seed + "/style/" + side + "/" + row)() * 3,
  );
  for (const rear of [false, true])
    for (let k = 0; k < 3; k++) {
      const edge = [-16.65, -16.65 + split, -16.65 + split + 10.9, 16.65];
      const w = edge[k + 1] - edge[k] - 0.06,
        X = (edge[k] + edge[k + 1]) / 2;
      const floors = 3 + Math.floor(r() * 4),
        H = floors * 3 + 0.6,
        F = (rear ? -1 : 1) * (12.72 - r() * 0.3),
        back = rear ? -1.6 : 1.6;
      const wall = rect(X, (F + back) / 2, w, Math.abs(F - back));
      walls.push(wall);
      solids.push(wall);
      const plaster = r() < 0.24,
        skin = plaster ? "plaster" : "brick";
      const color = plaster
        ? pick([0xddd2b4, 0xb2b4a9, 0xd1ac88])
        : pick([0x9e5c46, 0x844835, 0xb07956, 0x765045, 0xbb8666, 0xa36751]);
      const trim = pick([stone, 0x938577, 0xb8ac99, 0xddd6c9]),
        frame = pick([iron, 0x473d34, 0xd1c8b7]);
      const sign = pick([0x183d36, 0x832e22, 0x243345, 0x262422, 0x574131]);
      const dir = rear ? -1 : 1,
        offset = dir === 1 ? 0 : pi;
      function facade(
        mat: Mat,
        c: number,
        x: number,
        y: number,
        z: number,
        width: number,
        height: number,
        depth: number,
        detail = false,
        rx = 0,
        form: Form = "box",
        rz = 0,
      ) {
        b(
          mat,
          c,
          X + dir * x,
          y + 0.15,
          F + dir * z,
          width,
          height,
          depth,
          offset,
          rx,
          rz,
          form,
          detail,
        );
      }
      const f = facade;
      const style = (firstStyle + k + Number(rear)) % 3;
      const facadeDetails = architecture(
        f,
        style,
        w,
        H,
        trim,
        skin,
        color,
        frame,
        sign,
      );
      facadeDetails.shell();
      f(
        skin,
        color,
        0,
        H / 2,
        -(Math.abs(F - back) + 1.42) / 2,
        w,
        H,
        Math.abs(F - back) - 1.42,
      );
      f("concrete", trim, 0, H - 0.05, -0.43, w + 0.04, 0.31, 1.5);
      f("metal", iron, 0, H + 0.14, -0.43, w + 0.046, 0.08, 1.62);
      f("concrete", trim, 0, 3.44, -0.46, w, 0.21, 1.46);
      f(
        "concrete",
        0x94918c,
        w / Math.round(w / 2.45) / 2,
        0.24,
        -0.67,
        w - w / Math.round(w / 2.45),
        0.455,
        1.386,
      );
      const cols = Math.round(w / 2.45),
        step = w / cols;
      const blooms = random([seed, side, row, rear, k, "terrace"].join("/"));
      const shelves: { x: number; y: number; width: number; items: Stock[] }[] =
        [];
      const balconies = r() < 0.48,
        display = 1 + Math.floor(r() * 3);
      for (let level = 0; level < floors; level++) {
        const y = level ? 3.6 + (level - 1) * 3 : 0,
          lo = level ? 0.67 : 0.46,
          hi = level ? 2.42 : 2.54;
        const width = level ? 1.26 : step - 0.32;
        if (level) f(skin, color, 0, y + lo / 2, -0.71, w, lo, 1.42);
        f(
          skin,
          color,
          0,
          y + (hi + (level ? 3 : 3.6)) / 2,
          -0.71,
          w,
          (level ? 3 : 3.6) - hi,
          1.42,
        );
        for (let j = 0; j < cols; j++) {
          const x = step * (j + 0.5) - w / 2,
            door = !level && j === 0,
            L = door ? 0 : lo,
            Y = y + (hi + L) / 2,
            h = hi - L,
            lit = r() < 0.32;
          for (const s of [-1, 1]) {
            f(
              skin,
              color,
              x + (s * (step + width)) / 4,
              Y,
              -0.71,
              (step - width) / 2,
              h,
              1.42,
            );
            f(
              "metal",
              level ? frame : sign,
              x + s * (width / 2 - 0.044),
              Y,
              -0.09,
              0.088,
              h,
              0.16,
            );
          }
          f("glass", 0x446071, x, Y, -0.14, width - 0.1, h, 0.019);
          f(
            level || door ? (lit ? "room" : "wood") : "display",
            lit ? 0xbba077 : 0x423931,
            x,
            Y,
            -1.405,
            width,
            h,
            0.035,
          );
          if (level) {
            f("wood", 0x382e25, x, Y, -1.05, width, 0.12, 0.12, true);
            const curtain = r() * 0.98;
            f(
              "plaster",
              pick([0xc3aa88, 0x968b78, 0x645f54]),
              x,
              y + hi - curtain / 2,
              -0.24,
              width,
              curtain + 0.01,
              0.035,
            );
            f("concrete", trim, x, y + lo - 0.045, 0, width + 0.29, 0.12, 0.38);
            facadeDetails.windowTrim(x, y + lo, width, h);
            if (balconies && j === 1) {
              f("concrete", trim, x, y + 0.55, 0.47, 2.06, 0.16, 1);
              f("metal", iron, x, y + 0.803, 0.921, 2.046, 0.044, 0.046, true);
              if (level === 1 || blooms() < 0.39)
                facadeDetails.planter(x, y + 1.564, blooms);
              for (const side of [-1, 1]) {
                f(
                  "concrete",
                  trim,
                  x + 0.809 * side,
                  y + 0.371,
                  0.278,
                  0.136,
                  0.217,
                  0.575,
                  true,
                );
                f(
                  "concrete",
                  trim,
                  x + 0.809 * side,
                  y + 0.231,
                  0.146,
                  0.136,
                  0.143,
                  0.32,
                  true,
                );
              }
              for (let q = 0; q < 14; q++)
                f(
                  "metal",
                  iron,
                  x - 1 + q * 0.15,
                  y + 1.08,
                  0.92,
                  0.029,
                  0.99,
                  0.029,
                );
              f("metal", iron, x, y + 1.59, 0.92, 2.06, 0.055, 0.06);
              for (const s of [-1, 1]) {
                f("metal", iron, x + s, y + 1.59, 0.45, 0.045, 0.055, 0.94);
                f("metal", iron, x + s, y + 1.106, 0.92, 0.054, 0.99, 0.05);
                for (let v = 1; v <= 5; v++)
                  f(
                    "metal",
                    iron,
                    x + s,
                    y + 1.106,
                    0.15 * v,
                    0.024,
                    0.99,
                    0.024,
                    true,
                  );
              }
            } else if (r() < 0.19) {
              f("metal", 0xc5bfb0, x, y + 0.9, 0.24, 0.81, 0.48, 0.62);
              f(
                "metal",
                0x302f2c,
                x,
                y + 0.889,
                0.556,
                0.739,
                0.382,
                0.012,
                true,
              );
              for (const s of [-1, 1]) {
                f(
                  "metal",
                  0x766d63,
                  x + s * 0.257,
                  y + 0.624,
                  0.248,
                  0.047,
                  0.078,
                  0.641,
                  true,
                );
                f(
                  "metal",
                  0x766d63,
                  x + s * 0.257,
                  y + 0.472,
                  0.23,
                  0.032,
                  0.036,
                  0.604,
                  true,
                  -0.531,
                );
                f(
                  "metal",
                  iron,
                  x + s * 0.183,
                  y + 0.891,
                  0.58,
                  0.017,
                  0.375,
                  0.018,
                  true,
                );
              }
              for (let q = 0; q < 7; q++)
                f(
                  "metal",
                  0xa29e91,
                  x,
                  y + 0.74 + q * 0.05,
                  0.568,
                  0.718,
                  0.016,
                  0.031,
                  true,
                );
            }
          } else if (door) {
            f("wood", sign, x, 1.12, -0.085, 0.08, 2.12, 0.078);
            f("wood", sign, x, 0.28, -0.04, width - 0.12, 0.53, 0.1);
            for (const side of [-1, 1]) {
              f(
                "metal",
                stone,
                x + side * 0.17,
                1.08,
                0.017,
                0.034,
                0.46,
                0.046,
              );
              for (const y0 of [0.89, 1.27])
                f(
                  "metal",
                  stone,
                  x + side * 0.17,
                  y0,
                  -0.056,
                  0.034,
                  0.034,
                  0.156,
                );
            }
            f("metal", iron, x, 0.046, 0.036, width, 0.078, 0.2);
            f("metal", frame, x, 0.563, -0.054, width, 0.056, 0.148);
          } else {
            f("metal", iron, x, 2.37, -0.754, 0.02, 0.353, 0.02, true);
            f(
              "metal",
              0xb9935d,
              x,
              2.183,
              -0.754,
              0.206,
              0.089,
              0.206,
              true,
              0,
              "rod",
            );
            f(
              "glow",
              stone,
              x,
              2.079,
              -0.754,
              0.181,
              0.204,
              0.181,
              true,
              0,
              "oval",
            );
            for (let q = 0; q < display; q++) {
              const items = Array.from({ length: 9 }, () => ({
                height: 0.13 + r() * 0.29,
                tint: pick([0xb0815b, 0x914338, 0xb4ad8d, 0x536657]),
                width: 0.082 + r() * 0.11,
              }));
              shelves.push({ x, y: 0.568 + q * 0.48, width, items });
            }
          }
          if (!door)
            f("metal", level ? frame : sign, x, Y, -0.081, 0.047, h, 0.069);
          f(
            "metal",
            level ? frame : sign,
            x,
            y + hi - (level ? 0.82 : 0.45),
            -0.081,
            width,
            0.067,
            0.084,
          );
        }
      }
      f("wood", sign, 0, 2.94, 0.075, w - 0.24, 0.78, 0.19);
      const name = pick(names),
        trade = pick(trades);
      const address =
        100 * (row + 2) +
        (side === 1 ? k : 2 - k) * 22 +
        (side === 1 ? 1 : 2) +
        (rear ? 10 : 0);
      const identity = [name, trade, address, style].join("|");
      const projecting = extra() < 0.53 || k === 1;
      const closed = extra() < 0.22;
      facadeDetails.shopfront(cols, step);
      if (projecting) {
        const sx = X + dir * (w * 0.5 - 0.78),
          sz = F + dir * 1.24;
        b("metal", iron, sx, 4.102, F + dir * 0.188, 0.135, 0.675, 0.12);
        b("metal", iron, sx, 4.013, F + dir * 1.06, 0.064, 0.071, 2.03);
        line([sx, 4.392, F + dir * 0.207], [sx, 4.018, F + dir * 1.376], 0.038);
        rod(sx, 4.025, F + dir * 2.032, 0.087, 0.139, 0xc49d59);
        for (const t of [-0.43, 0.43]) {
          rod(sx, 3.87, sz + t, 0.034, 0.263);
          rod(sx, 3.777, sz + t, 0.076, 0.063, 0xbd8b46);
        }
        b("metal", sign, sx, 3.33, sz, 0.139, 0.853, 1.324);
        for (const s of [-1, 1]) {
          b("metal", 0xb1864b, sx, 3.33 + s * 0.41, sz, 0.157, 0.038, 1.352);
          b("metal", 0xb1864b, sx, 3.33, sz + s * 0.656, 0.157, 0.786, 0.031);
          b(
            `sign:blade|${identity}`,
            0xffffff,
            sx + s * 0.075,
            3.33,
            sz,
            1.265,
            0.756,
            1,
            (s * pi) / 2,
            0,
            0,
            "plane",
          );
        }
      }
      if (closed) {
        for (let j = 0; j < cols; j++) {
          const mid = step * (j + 0.5) - w / 2;
          const bottom = j === 0 ? 0.09 : 0.5;
          f(
            "metal",
            0x777872,
            mid,
            (bottom + 2.53) / 2,
            0.041,
            step - 0.25,
            2.53 - bottom,
            0.071,
          );
          for (let y = bottom + 0.061; y < 2.5; y += 0.087)
            f("metal", iron, mid, y, 0.081, step - 0.25, 0.016, 0.019, true);
          f("metal", iron, mid, bottom, 0.087, step - 0.239, 0.071, 0.042);
        }
      } else {
        for (const shelf of shelves)
          displayShelf(f, trade, shelf.x, shelf.y, shelf.width, shelf.items);
        const doorX = step * 0.5 - w / 2;
        for (const s of [-1, 1]) {
          f("wood", sign, doorX + s * 0.089, 1.323, -0.046, 0.077, 1.46, 0.082);
          f(
            "metal",
            0xb39860,
            doorX + s * 0.17,
            1.082,
            -0.113,
            0.093,
            0.523,
            0.022,
            true,
          );
        }
        b(
          `sign:door|${identity}`,
          0xffffff,
          X + dir * (doorX + (step - 0.32) * 0.26),
          1.687,
          F - dir * 0.122,
          0.464,
          0.354,
          1,
          offset,
          0,
          0,
          "plane",
          true,
        );
      }
      b(
        `sign:front|${identity}`,
        0xffffff,
        X,
        3.09,
        F + dir * 0.178,
        w - 0.63,
        0.612,
        1,
        offset,
        0,
        0,
        "plane",
      );
      // Downlights on bent metal arms above the fascia.
      for (const s of [-1, 1]) {
        const u = s * w * 0.255;
        const ax = X + dir * u;
        line([ax, 3.792, F + dir * 0.214], [ax, 3.905, F + dir * 0.572], 0.032);
        line([ax, 3.905, F + dir * 0.572], [ax, 3.829, F + dir * 0.705], 0.032);
        rod(ax, 3.794, F + dir * 0.705, 0.093, 0.116);
        rod(ax, 3.719, F + dir * 0.705, 0.252, 0.052);
        rod(ax, 3.687, F + dir * 0.705, 0.196, 0.022, stone, "glow");
      }
      if (r() < 0.65) {
        for (const t of [-1, 1]) {
          const xx = X + t * (w / 2 - 0.28);
          line([xx, 2.32, F], [xx, 2.535, F + dir * 1.204], 0.035);
          line([xx, 2.32, F], [xx, 2.84, F], 0.035);
        }
        awnings.push(rect(X, F + dir * 0.62, w - 0.4, 1.25));
        f("wood", sign, 0, 2.55, 0.62, w - 0.4, 0.055, 1.28, false, 0.23);
        f("wood", sign, 0, 2.32, 1.23, w - 0.4, 0.22, 0.04);
        f("wood", stone, 0, 2.251, 1.255, w - 0.4, 0.021, 0.015);
        if (style !== 2) {
          const count = Math.round((w - 0.4) / 0.47);
          const band = (w - 0.4) / count;
          for (let i = 0; i < count; i++) {
            const u = band * (i + 0.5 - count * 0.5);
            const stripe = style === 0 ? band * 0.43 : 0.039;
            f(
              "plaster",
              0xe7d4af,
              u,
              2.58,
              0.628,
              stripe,
              0.009,
              1.28,
              true,
              0.23,
            );
            f("plaster", 0xe7d4af, u, 2.341, 1.254, stripe, 0.18, 0.008, true);
          }
        }
      }
      // Eaves trough, collector, jointed downpipe and slotted pavement shoe.
      const pipeX = X + w / 2 - 0.17,
        pipeZ = F + dir * 0.186;
      f("cast", iron, 0, H + 0.32, 0.127, w, 0.128, 0.208);
      f("metal", 0x787369, 0, H + 0.384, 0.226, w, 0.031, 0.035);
      b(
        "cast",
        iron,
        pipeX,
        H + 0.349,
        pipeZ,
        0.262,
        0.209,
        0.246,
        0,
        0,
        0,
        "taper",
      );
      rod(pipeX, H / 2 + 0.319, pipeZ, 0.123, H - 0.082, iron);
      for (let y = 0.631; y < H; y += 2.673) {
        rod(pipeX, y, pipeZ, 0.16, 0.073);
        b("metal", 0x767062, pipeX, y, F + dir * 0.095, 0.091, 0.034, 0.193);
      }
      line([pipeX, 0.359, pipeZ], [pipeX, 0.196, F + dir * 0.349], 0.119, iron);
      b("cast", iron, pipeX, 0.145, F + dir * 0.41, 0.272, 0.033, 0.275);
      for (let i = -2; i <= 2; i++)
        b(
          "metal",
          dark,
          pipeX + i * 0.046,
          0.163,
          F + dir * 0.41,
          0.023,
          0.007,
          0.226,
          0,
          0,
          0,
          "box",
          true,
        );
      solid(pipeX, pipeZ, 0.169, 0.143);
      b("metal", 0x71716b, X, H + 0.66, F - dir * 4, 3, 1.1, 2.4);
      for (let q = 0; q < 4; q++)
        rod(X - w * 0.34 + q * 0.33, H + 0.73, F - dir * 6, 0.19, 1.6);
      // party walls and return windows
      for (const s of [-1, 1]) {
        const xx = X + s * (w / 2 - 0.056);
        b(
          skin,
          color,
          xx,
          H / 2 + 0.15,
          (F + back) / 2,
          0.12,
          H,
          Math.abs(F - back) - 0.016,
        );
        if ((s === -1 && k === 0) || (s === 1 && k === 2)) {
          const span = Math.abs(F - back);
          const mid = (back + F) / 2;
          const wing: Parameters<typeof escapeStairs>[0] = (
            mat,
            tint,
            u,
            v,
            out,
            width,
            height,
            depth,
            detail = false,
            rx = 0,
            form = "box",
            rz = 0,
          ) =>
            b(
              mat,
              tint,
              xx + s * out,
              v,
              mid - s * u,
              width,
              height,
              depth,
              (s * pi) / 2,
              rx,
              rz,
              form,
              detail,
            );
          wing("concrete", trim, 0, H + 0.214, 0.144, span, 0.151, 0.394);
          wing("metal", iron, 0, H + 0.319, 0.157, span, 0.072, 0.414);
          wing("concrete", trim, 0, H - 0.094, 0.093, span, 0.083, 0.167);
          wing("concrete", trim, 0, 3.591, 0.133, span, 0.219, 0.299);
          wing("metal", iron, 0, 3.733, 0.151, span, 0.042, 0.365);
          wing("concrete", trim, 0, 0.529, 0.098, span, 0.741, 0.129);
          wing("concrete", trim, 0, 0.914, 0.135, span, 0.088, 0.24);
          const hasEscape = !rear && (style !== 0 || k === 0);
          if (hasEscape) escapeStairs(wing, floors);
          for (const end of [-1, 1]) {
            wing(
              skin,
              color,
              end * (span / 2 - 0.131),
              H / 2 + 0.15,
              0.078,
              0.26,
              H,
              0.104,
            );
            for (let y = 1.12; y < H - 0.23; y += 0.601)
              wing(
                style === 0 ? "concrete" : skin,
                style === 0 ? trim : color,
                end * (span / 2 - 0.204),
                y,
                0.122,
                0.406,
                0.254,
                0.105,
                true,
              );
          }
          rod(xx + s * 0.18, H * 0.5, back + dir * 0.39, 0.11, H);
          for (let a = 0; a < 4; a++)
            for (let l = 0; l < floors; l++) {
              const z = back + dir * (1.35 + a * 2.6),
                y = 1.95 + l * 3;
              b("metal", iron, xx + s * 0.08, y, z, 0.1, 1.84, 1.37);
              const u = (mid - z) * s;
              if (style === 0)
                wing(
                  "concrete",
                  trim,
                  u,
                  y + 1.094,
                  0.146,
                  1.66,
                  0.346,
                  0.179,
                  false,
                  0,
                  "hood",
                );
              else
                wing(
                  "concrete",
                  trim,
                  u,
                  y + 1.136,
                  0.152,
                  1.674,
                  0.077,
                  0.323,
                  true,
                );
              for (const d of [-1, 1])
                wing(
                  "metal",
                  frame,
                  u + d * 0.298,
                  y + 0.402,
                  0.173,
                  0.034,
                  0.812,
                  0.045,
                  true,
                );
              wing(
                "metal",
                frame,
                u,
                y + 0.766,
                0.174,
                1.22,
                0.045,
                0.046,
                true,
              );
              const lamp =
                ((Math.floor(X * 117) + l * 11 + a * 23) % 7) ** 2 < 6;
              b(
                lamp ? "room" : "wood",
                lamp ? 0xb5885a : 0x393531,
                xx + s * 0.136,
                y,
                z,
                0.01,
                1.71,
                1.25,
              );
              b("metal", frame, xx + s * 0.184, y, z, 0.073, 1.74, 0.059);
              b("concrete", trim, xx + s * 0.12, y + 1, z, 0.24, 0.19, 1.55);
              for (const edge of [-1, 1])
                b(
                  "metal",
                  frame,
                  xx + s * 0.17,
                  y,
                  z + edge * 0.63,
                  0.08,
                  1.79,
                  0.06,
                );
              b("glass", 0x283847, xx + s * 0.145, y, z, 0.01, 1.66, 1.22);
              b("concrete", trim, xx + s * 0.16, y - 0.94, z, 0.34, 0.12, 1.57);
              b("metal", iron, xx + s * 0.17, y, z, 0.04, 0.06, 1.23);
            }
        }
      }
      contact(X, F, w * 1.32, 2.2);
      lamps.push(
        pos(...serviceBay(kit, [seed, side, row].join("/"), X, back, w, H, k)),
      );
    }
  // furniture
  for (const s of [-1, 1]) {
    const x = s * 19.15,
      z = -3.8;
    lamps.push(pos(...street.lamp(x, z, (s * pi) / 2)));
    for (let j = 0; j < 3; j++) {
      const Z = 1.1 + j * 0.79;
      const bx = s * 17.34;
      const colour = [0x365446, 0x3b515b, 0x575346][j];
      solid(bx, Z, 0.786, 0.698);
      contact(bx, Z, 1.18, 0.985);
      b("cast", colour, bx, 0.688, Z, 0.635, 0.877, 0.61);
      b("metal", dark, bx, 1.135, Z, 0.705, 0.073, 0.683, 0, 0, 0, "slat");
      b("cast", colour, bx, 1.179, Z, 0.638, 0.064, 0.637, 0, 0, 0, "slat");
      for (const t of [-1, 1]) {
        b(
          "metal",
          dark,
          bx - s * 0.227,
          0.245,
          Z + t * 0.296,
          0.195,
          0.081,
          0.195,
          0,
          pi / 2,
          0,
          "rod",
        );
        b(
          "metal",
          0x77766e,
          bx - s * 0.227,
          0.245,
          Z + t * 0.342,
          0.087,
          0.021,
          0.087,
          0,
          pi / 2,
          0,
          "rod",
        );
        b(
          "cast",
          colour,
          bx + s * 0.319,
          0.702,
          Z + t * 0.24,
          0.049,
          0.74,
          0.041,
        );
        b(
          "metal",
          dark,
          bx - s * 0.324,
          1.077,
          Z + t * 0.18,
          0.196,
          0.063,
          0.047,
        );
      }
      b(
        "metal",
        iron,
        bx - s * 0.394,
        1.077,
        Z,
        0.041,
        0.424,
        0.041,
        0,
        pi / 2,
        0,
        "rod",
      );
      b("metal", 0x252623, bx + s * 0.319, 0.851, Z, 0.027, 0.194, 0.321);
      b(
        "sign:badge|REFUSE",
        0xffffff,
        bx + s * 0.338,
        0.851,
        Z,
        0.291,
        0.172,
        1,
        (s * pi) / 2,
        0,
        0,
        "plane",
      );
    }
    street.streetSign(
      s * 18.3,
      13,
      ["ELM ST", "ALDER ST", "BELL ST", "GROVE ST"][
        row + 1 + (s * side > 0 ? 1 : 0)
      ],
    );
  }
  for (const x of [-13, 12]) lamps.push(pos(...street.lamp(x, 15.23, 0)));
  for (const x of [-17, 17]) utilityPole(kit, x);
  if (side * row < 1) wires(kit, true);
  wires(kit, false);
  for (const x of [-6, 8]) {
    solid(x, 15.14, 2, 0.6);
    for (let i = 0; i < 5; i++)
      b(
        "wood",
        0x905933,
        x,
        0.62,
        14.93 + i * 0.105,
        2,
        0.066,
        0.092,
        0,
        0,
        0,
        "slat",
      );
    for (let i = 0; i < 3; i++)
      b(
        "wood",
        0x996644,
        x,
        0.8 + i * 0.131,
        15.42,
        2,
        0.11,
        0.066,
        0,
        0,
        0,
        "slat",
      );
    line([x - 0.818, 0.51, 15.221], [x + 0.818, 0.51, 15.221], 0.067);
    for (const s of [-1, 1]) {
      const u = x + s * 0.78;
      for (const k of [-1, 1]) {
        const zz = 15.15 + k * 0.218;
        b("metal", iron, u, 0.175, zz, 0.129, 0.048, 0.167, 0, 0, 0, "slat");
        line([u, 0.185, zz], [u, 0.564, 15.15 + k * 0.128], 0.078);
        for (const dir of [-1, 1])
          rod(u, 0.209, zz + dir * 0.058, 0.026, 0.024, 0x878b88);
      }
      line([u, 0.334, 15.337], [u, 0.566, 15.034], 0.044);
    }
    for (const s of [-1, 1]) {
      const leg = x + s * 0.78;
      rod(leg, 0.799, 15.466, 0.066, 0.62);
      b("metal", iron, leg, 0.56, 15.184, 0.078, 0.067, 0.571, 0, 0, 0, "slat");
      b("metal", iron, leg, 0.653, 14.93, 1, 1, 1, 0, 0, 0, "handle");
      rod(leg, 0.656, 14.93, 0.079, 0.018);
      b(
        "metal",
        iron,
        leg,
        0.84,
        15.381,
        0.081,
        0.021,
        0.081,
        0,
        pi / 2,
        0,
        "rod",
      );
      for (const y of [0.8, 0.931, 1.062])
        b(
          "metal",
          0xafa594,
          leg,
          y,
          15.382,
          0.023,
          0.018,
          0.023,
          0,
          pi / 2,
          0,
          "rod",
        );
    }
    contact(x, 15.14, 2.85, 1.01);
  }
  street.bin(1, 15.23);
  street.hydrant(-15, 15.29);
  for (const x of [-9, 4, 16]) {
    const z = 14.99 + extra() * 0.17;
    solid(x, z, 0.72, 0.72);
    contact(x, z, 3.42, 2.47);
    tree(seed + "/" + row + "/" + side, x, z, b, line, (path, width) =>
      limbs.push({ path: path.map((pt) => pos(...pt)), width }),
    );
  }
  for (const x of [-7.5, 13.7]) manhole(kit, x, 19.6);
  for (let i = 0; i < 38; i++) {
    const x = extra() * 33 - 16.5;
    b(
      "leaf",
      extra() < 0.5 ? 0x705627 : 0xa5916a,
      x,
      0.14,
      extra() * 2 - 1,
      0.12,
      0.19,
      0.08,
      extra() * 6,
      pi / 2,
      0,
      "leaf",
    );
  }
  for (let i = 0; i < 80; i++)
    b(
      "leaf",
      pick([0x945a1d, 0xad8f52, 0xdad2bb]),
      r() * 38 - 19,
      0.025,
      16.05 + r() * 0.6,
      0.09,
      0.164,
      0.08,
      r() * 6,
      pi / 2,
      0.04,
      "leaf",
    );
  for (let i = 0; i < 15; i++) {
    let x = r() * 38 - 19,
      z = 16.3 + r() * 4;
    for (let j = 0; j < 10; j++) {
      const nx = x + r() * 0.3 - 0.09,
        nz = z + r() * 0.29 - 0.145;
      line([x, 0.006, z], [nx, 0.006, nz], 0.011, 0x232120, "asphalt");
      x = nx;
      z = nz;
    }
  }
  for (let i = 0; i < 4; i++)
    b(
      "asphalt",
      0x464442,
      r() * 36 - 18,
      0.0006 + i * 0.00028,
      17 + r() * 2,
      1 + r() * 2,
      0.003,
      0.6 + r(),
      r() * 0.15,
    );
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++)
      b("paint", 0xd0caba, s * 18, 0.002, 16.46 + i * 0.82, 2.7, 0.004, 0.4);
  for (let i = -4; i < 4; i++)
    b("paint", 0xc3b996, i * 4, 0.002, 18.62, 0.93, 0.004, 0.088);
  b("paint", 0xc49539, 0, 0.002, 20.88, 32, 0.004, 0.086);
  return {
    parts,
    solids,
    walls,
    limbs,
    awnings,
    lamps,
    walk: rect(0, 0, 40, 32),
  };
}
