import type { Part, V } from "./block";
import type { Kit } from "./fixtures";
import { random } from "./random";
const iron = 0x433e36,
  dark = 0x222423,
  zinc = 0x8d8b80,
  rust = 0x75432b,
  pine = 0x93704d;
const { PI, sin, cos } = Math;

// Local outward distance starts at the service wall. Both sides leave a
// continuous clear path along the centre of the shared lane.
export function serviceBay(
  kit: Kit,
  seed: string,
  X: number,
  back: number,
  w: number,
  H: number,
  bay: number,
) {
  const { b, solid, line, contact } = kit;
  const front = back > 0,
    s = front ? -1 : 1,
    yaw = front ? PI : 0;
  const r = random(seed + "/lane/" + bay + "/" + front);
  const pos = (u: number, y: number, d: number): V => [
    X + s * u,
    y,
    back + s * d,
  ];
  function put(
    mat: Part["mat"],
    c: number,
    u: number,
    y: number,
    d: number,
    width: number,
    height: number,
    depth: number,
    form: Part["form"] = "box",
    detail = false,
    rx = 0,
    rz = 0,
    ry = 0,
  ) {
    b(
      mat,
      c,
      ...pos(u, y, d),
      width,
      height,
      depth,
      yaw + ry,
      rx,
      rz,
      form,
      detail,
    );
  }
  function ground(u: number, d: number, width: number, depth: number) {
    const [x, , z] = pos(u, 0, d);
    solid(x, z, width, depth);
    contact(x, z, width * 1.45, depth * 1.55, 0.138);
  }
  const pipe = (a: V, e: V, gauge: number, c = iron) =>
    line(pos(...a), pos(...e), gauge, c);
  // Foundation blocks, high windows, painted steel frames and sill caps.
  put("concrete", 0x766c5d, 0, 0.373, 0.021, w, 0.48, 0.083);
  put("concrete", 0x827868, 0, 0.613, 0.051, w, 0.06, 0.126);
  for (let level = 1; level * 3 < H - 1; level++) {
    const y = level * 3 + 1.673;
    for (const u of [-w * 0.288, 0, w * 0.288]) {
      const wide = r() < 0.5 ? 1.258 : 1.681;
      put("metal", dark, u, y, 0.038, wide, 1.469, 0.126);
      put(
        r() < 0.19 ? "room" : "wood",
        0x423e39,
        u,
        y,
        0.107,
        wide - 0.139,
        1.29,
        0.016,
      );
      put("glass", 0x334647, u, y, 0.129, wide - 0.149, 1.295, 0.014);
      for (const v of [-1, 0, 1])
        put(
          "metal",
          iron,
          u + v * (wide / 2 - 0.048),
          y,
          0.141,
          0.052,
          1.394,
          0.042,
        );
      put("metal", iron, u, y + 0.156, 0.154, wide, 0.043, 0.051);
      put("concrete", 0x928877, u, y - 0.766, 0.108, wide + 0.24, 0.121, 0.326);
      put("concrete", 0x837263, u, y + 0.792, 0.062, wide + 0.18, 0.124, 0.176);
    }
  }
  const door = [0x525a50, 0x563e32, 0x364247][Math.floor(r() * 3)];
  put("cast", dark, 0, 1.249, 0.07, 1.438, 2.234, 0.161);
  put("cast", door, 0, 1.231, 0.158, 1.263, 2.117, 0.048);
  put("metal", iron, 0, 0.311, 0.186, 1.224, 0.214, 0.023);
  put("metal", zinc, 0, 0.157, 0.183, 1.386, 0.049, 0.254);
  put("metal", dark, 0, 1.786, 0.192, 0.798, 0.53, 0.023);
  for (let i = 0; i < 9; i++)
    put(
      "metal",
      0x645f54,
      0,
      1.577 + i * 0.052,
      0.212,
      0.741,
      0.034,
      0.054,
      "box",
      true,
      -0.44,
    );
  for (const y of [0.391, 1.23, 2.071])
    put("metal", zinc, -0.638, y, 0.188, 0.042, 0.145, 0.044, "rod", true);
  put("metal", dark, 0.519, 1.184, 0.207, 0.105, 0.256, 0.052);
  put("metal", zinc, 0.43, 1.183, 0.266, 0.218, 0.038, 0.062, "slat", true);
  put(
    "metal",
    zinc,
    0.515,
    1.179,
    0.219,
    0.048,
    0.126,
    0.048,
    "rod",
    true,
    PI / 2,
  );
  // Ribbed sheet canopy with braces and a protected wall light.
  put(
    "cast",
    0x545953,
    0,
    2.89,
    0.399,
    2.061,
    0.056,
    0.829,
    "box",
    false,
    0.113,
  );
  for (let i = -9; i <= 9; i++)
    put(
      "metal",
      zinc,
      i * 0.104,
      2.925,
      0.398,
      0.019,
      0.022,
      0.817,
      "box",
      true,
      0.113,
    );
  for (const u of [-0.872, 0.872]) {
    put("metal", iron, u, 2.442, 0.029, 0.119, 0.213, 0.082);
    pipe([u, 2.442, 0.054], [u, 2.816, 0.761], 0.046);
  }
  put("metal", iron, 0, 2.844, 0.795, 2.103, 0.086, 0.054);
  put("metal", dark, 0, 2.564, 0.121, 0.568, 0.221, 0.209, "slat");
  put("glow", 0xffdb9c, 0, 2.555, 0.224, 0.457, 0.12, 0.141, "slat");
  for (let j = -2; j <= 2; j++)
    put(
      "metal",
      iron,
      j * 0.081,
      2.555,
      0.297,
      0.015,
      0.162,
      0.03,
      "box",
      true,
    );
  const number = bay * 2 + (front ? 1 : 2);
  put(
    `sign:bay|${number}`,
    0xffffff,
    0.024,
    0.935,
    0.187,
    0.435,
    0.228,
    1,
    "plane",
  );
  // Collectors, collars and wall-mounted conduit.
  for (const t of [-1, 1]) {
    const u = t * (w * 0.5 - 0.264);
    pipe([u, 0.139, 0.135], [u, H + 0.12, 0.135], 0.129, t > 0 ? iron : rust);
    for (let y = 0.429; y < H; y += 1.74) {
      put("metal", zinc, u, y, 0.135, 0.161, 0.088, 0.161, "rod", true);
      put("metal", iron, u, y, 0.061, 0.217, 0.063, 0.108, "box", true);
    }
    put("cast", iron, u, H + 0.081, 0.114, 0.257, 0.302, 0.243, "taper");
    pipe([u, 0.258, 0.133], [u, 0.163, 0.336], 0.124);
    contact(X + s * u, back + s * 0.239, 0.396, 0.501, 0.137);
    for (let i = 0; i < 2; i++)
      pipe(
        [u - t * (0.201 + 0.119 * i), 0.167, 0.074],
        [u - t * (0.201 + 0.119 * i), 3.51, 0.074],
        0.042,
        zinc,
      );
  }
  for (const y of [3.23, 3.451]) {
    pipe([-w / 2 - 0.031, y, 0.176], [w / 2 + 0.031, y, 0.176], 0.074);
    for (let i = 0; i < 8; i++)
      put(
        "metal",
        zinc,
        ((i - 3.5) * w) / 8,
        y,
        0.12,
        0.06,
        0.125,
        0.22,
        "box",
        true,
      );
  }
  for (let i = 0; i < 3; i++)
    pipe(
      [1.231 + i * 0.145, 0.284, 0.111],
      [1.231 + i * 0.145, 3.445, 0.111],
      0.032,
      zinc,
    );
  for (const y of [1.308, 1.927])
    put("metal", iron, 1.421, y, 0.046, 0.697, 0.076, 0.119);
  put("cast", 0x707773, 1.421, 1.606, 0.211, 0.702, 0.842, 0.319);
  put("metal", 0x757d74, 1.421, 1.607, 0.378, 0.649, 0.791, 0.04);
  put(
    "metal",
    iron,
    1.427,
    1.761,
    0.415,
    0.266,
    0.069,
    0.266,
    "rod",
    true,
    PI / 2,
  );
  put(
    "plaster",
    0xd1bea0,
    1.427,
    1.761,
    0.453,
    0.217,
    0.015,
    0.217,
    "rod",
    true,
    PI / 2,
  );
  put(
    "metal",
    dark,
    1.427,
    1.778,
    0.464,
    0.016,
    0.131,
    0.012,
    "box",
    true,
    0,
    -0.73,
  );
  put("wood", 0xe7ab43, 1.322, 1.414, 0.404, 0.28, 0.115, 0.019, "box", true);
  for (let i = -1; i <= 1; i++)
    put(
      "metal",
      dark,
      1.322,
      1.414 + i * 0.023,
      0.415,
      0.216,
      0.009,
      0.009,
      "box",
      true,
    );
  solid(X + s * 1.42, back + s * 0.243, 0.72, 0.478);
  if (r() < 0.69) {
    const u = 2.83;
    put("cast", 0x87857b, u, 2.213, 0.268, 1.264, 1.037, 0.514);
    put(
      "metal",
      dark,
      u - 0.135,
      2.235,
      0.529,
      0.879,
      0.046,
      0.879,
      "rod",
      false,
      PI / 2,
    );
    for (let j = 0; j < 7; j++) {
      const a = (j * 2 * PI) / 7;
      put(
        "metal",
        0x756f61,
        u - 0.135 + 0.216 * cos(a),
        2.235 + 0.216 * sin(a),
        0.553,
        0.306,
        0.154,
        0.039,
        "oval",
        true,
        0,
        a + 0.478,
      );
    }
    for (const d of [0.351, 0.557, 0.784])
      put("metal", zinc, u - 0.135, 2.235, 0.592, d, d, 0.64, "hoop", true);
    for (let i = 0; i < 6; i++)
      put(
        "metal",
        iron,
        u - 0.135,
        2.235,
        0.582,
        0.018,
        0.87,
        0.023,
        "box",
        true,
        0,
        (i * PI) / 6,
      );
    put(
      "metal",
      zinc,
      u - 0.135,
      2.235,
      0.598,
      0.133,
      0.038,
      0.133,
      "rod",
      true,
      PI / 2,
    );
    for (let j = 0; j < 9; j++)
      put(
        "metal",
        iron,
        u + 0.463,
        1.946 + j * 0.066,
        0.535,
        0.207,
        0.024,
        0.031,
        "box",
        true,
      );
    for (const v of [-0.485, 0.485]) {
      put("metal", iron, u + v, 1.378, 0.038, 0.089, 0.638, 0.08);
      for (const y of [1.121, 1.51])
        put(
          "metal",
          zinc,
          u + v,
          y,
          0.087,
          0.034,
          0.028,
          0.034,
          "nut",
          true,
          PI / 2,
        );
      pipe([u + v, 1.644, 0.561], [u + v, 1.168, 0.054], 0.05);
      put("metal", iron, u + v, 1.663, 0.296, 0.058, 0.067, 0.586);
    }
    solid(X + s * u, back + s * 0.304, 1.28, 0.61);
  }
  function bag(u: number, d: number, size: number) {
    const c = r() < 0.7 ? 0x282926 : 0x45463f;
    put(
      "metal",
      c,
      u,
      0.135,
      d,
      size,
      size,
      size,
      "sack",
      true,
      0,
      0,
      PI * r(),
    );
    put(
      "metal",
      c,
      u,
      0.138 + size * 0.895,
      d,
      0.103,
      0.09,
      0.09,
      "oval",
      true,
    );
    put(
      "metal",
      c,
      u,
      0.129 + size * 0.961,
      d,
      0.138,
      0.086,
      0.058,
      "oval",
      true,
      0,
      0.4,
    );
    ground(u, d, size * 1.06, size);
  }
  // Stagger local notices clear of door and pipework.
  const sheets = r() < 0.58 ? 3 : 1;
  for (let i = 0; i < sheets; i++) {
    const u = -2.651 + (i - 1) * 0.434;
    const name = ["JAZZ", "MARKET", "PRINTS"][(i + number) % 3];
    put(
      `sign:poster|${name}`,
      0xffffff,
      u,
      2.033 + r() * 0.195,
      0.009 + i * 0.005,
      0.513,
      0.763,
      1,
      "plane",
      false,
      0,
      (r() - 0.5) * 0.16,
    );
  }
  const u = -2.74;
  if (front) {
    const green = r() < 0.62 ? 0x355442 : 0x3e5054;
    // Caster wheels, split lids, lifting pockets and reinforcing ribs.
    ground(u, 0.644, 1.888, 1.004);
    for (const a of [-1, 1]) {
      for (const v of [0.342, 0.918]) {
        put(
          "metal",
          dark,
          u + a * 0.681,
          0.225,
          v,
          0.182,
          0.082,
          0.182,
          "rod",
          false,
          PI / 2,
        );
        put("metal", zinc, u + a * 0.681, 0.245, v, 0.056, 0.21, 0.054);
      }
      put("cast", green, u + a * 0.841, 0.841, 0.63, 0.111, 0.239, 0.75);
      put("metal", dark, u + a * 0.841, 0.843, 1.01, 0.069, 0.164, 0.021);
      put(
        "metal",
        dark,
        u + a * 0.404,
        1.402,
        0.63,
        0.789,
        0.083,
        1.017,
        "slat",
        false,
        0.081,
      );
      put(
        "metal",
        iron,
        u + a * 0.404,
        1.326,
        1.13,
        0.31,
        0.041,
        0.06,
        "slat",
        true,
      );
      for (let i = 0; i < 4; i++)
        put(
          "metal",
          iron,
          u + a * (0.105 + i * 0.181),
          1.452,
          0.63,
          0.052,
          0.035,
          0.918,
          "box",
          true,
          0.081,
        );
    }
    for (const a of [-1, 1]) {
      put("cast", green, u + a * 0.795, 0.638, 0.611, 0.044, 0.086, 0.92);
      put("cast", green, u + a * 0.795, 1.203, 0.611, 0.044, 0.068, 0.92);
      put("metal", zinc, u + a * 0.82, 1.208, 0.632, 0.016, 0.035, 0.56);
      put("metal", 0xde9c33, u + a * 0.839, 1.208, 0.572, 0.028, 0.042, 0.168);
    }
    put("cast", green, u, 0.828, 0.622, 1.587, 1.066, 0.937);
    put("cast", green, u, 1.318, 0.63, 1.665, 0.084, 0.99);
    put("cast", green, u, 0.372, 0.623, 1.623, 0.076, 0.974);
    for (let j = -3; j <= 3; j++)
      put("cast", green, u + j * 0.221, 0.814, 1.1, 0.062, 0.862, 0.052);
    put("metal", 0x242b26, u, 0.93, 1.144, 0.529, 0.289, 0.031);
    put(
      "sign:badge|REFUSE",
      0xffffff,
      u,
      0.93,
      1.163,
      0.511,
      0.275,
      1,
      "plane",
    );
    bag(-1.478, 0.724, 0.511);
    if (r() < 0.74) bag(-1.053, 0.432, 0.414);
    // A small cable bundle crosses the alley over each loading door.
    for (let i = 0; i < 3; i++) {
      const pt = (t: number): V => [
        X - 1.84 + t * 2.402,
        4.63 + i * 0.175 - 0.594 * sin(PI * t) + 0.185 * t,
        1.601 - 3.202 * t,
      ];
      for (let j = 0; j < 14; j++)
        line(pt(j / 14), pt((j + 1) / 14), i === 0 ? 0.035 : 0.018, dark);
    }
  } else {
    ground(u, 0.624, 1.539, 0.907);
    for (let j = -3; j <= 3; j++)
      put("wood", pine, u + j * 0.193, 0.284, 0.617, 0.172, 0.046, 0.807);
    for (const j of [-1, 0, 1])
      put("wood", 0x785b40, u, 0.201, 0.619 + j * 0.324, 1.35, 0.129, 0.104);
    for (const t of [-1, 1]) {
      const cx = u + t * 0.327;
      if (t > 0 && r() < 0.43) {
        put("cast", 0x455557, cx, 0.309, 0.624, 1, 1, 1, "barrel");
        put(
          "metal",
          zinc,
          cx + 0.152,
          1.127,
          0.624,
          0.071,
          0.023,
          0.071,
          "nut",
        );
        continue;
      }
      const count = 1 + Math.floor(r() * 3);
      for (let l = 0; l < count; l++) {
        const y = 0.524 + l * 0.433,
          offset = cx + (r() - 0.5) * 0.047;
        put(
          "wood",
          0xc69f6e,
          offset,
          y,
          0.613,
          0.598,
          0.083,
          0.638,
          "box",
          true,
        );
        put(
          "plaster",
          r() < 0.5 ? 0xad8351 : 0x947048,
          offset,
          y,
          0.619,
          0.594,
          0.429,
          0.633,
        );
        put(
          "wood",
          0xd6b67b,
          offset,
          y,
          0.619,
          0.082,
          0.432,
          0.639,
          "box",
          true,
        );
        put(
          "plaster",
          0xdad6bb,
          offset + 0.151,
          y + 0.036,
          0.941,
          0.141,
          0.111,
          0.016,
          "box",
          true,
        );
        for (let j = 0; j < 8; j++)
          put(
            "metal",
            dark,
            offset + 0.106 + 0.012 * j,
            y + 0.027,
            0.951,
            j % 3 ? 0.004 : 0.008,
            0.051,
            0.005,
            "box",
            true,
          );
      }
    }
    bag(-1.402, 0.67, 0.557);
    if (r() < 0.71) bag(-1.361, 0.294, 0.296);
  }
  // Paving panels and local grated channels ending by the downpipes.
  const count = Math.round(w / 1.45);
  for (let i = 0; i < count; i++) {
    const centre = ((i + 0.5) * w) / count - w / 2;
    put(
      "concrete",
      r() < 0.46 ? 0x969186 : 0xa39c8f,
      centre,
      0.131,
      0.801,
      w / count - 0.014,
      0.006,
      1.586,
    );
    if (r() < 0.48)
      put(
        "concrete",
        0x615f58,
        centre,
        0.135,
        0.724,
        0.014,
        0.002,
        1.411,
        "box",
        true,
        0,
        0,
        r() - 0.5,
      );
  }
  for (const side of [-1, 1]) {
    const u = side * (w * 0.5 - 0.292);
    put("cast", iron, u, 0.136, 0.524, 0.441, 0.006, 0.236);
    for (let i = 0; i < 9; i++)
      put(
        "metal",
        dark,
        u - 0.176 + i * 0.044,
        0.141,
        0.524,
        0.024,
        0.005,
        0.198,
        "box",
        true,
      );
  }
  for (let i = 0; i < 5; i++) {
    const d = 0.439 + r() * 0.689;
    const dx = r() * (w - 1) - w / 2 + 0.5;
    if (r() < 0.47)
      put(
        "plaster",
        r() < 0.5 ? 0xad9774 : 0xcfc9a8,
        dx,
        0.146,
        d,
        0.137,
        0.013,
        0.195,
        "box",
        true,
        0,
        0,
        r() * 6,
      );
    else
      put(
        "leaf",
        0x91612c,
        dx,
        0.161,
        d,
        0.107,
        0.168,
        0.124,
        "leaf",
        true,
        PI / 2,
        0,
        r() * 6,
      );
  }
  contact(X, back, w * 1.4, 2.34, 0.14);
  return pos(0, 2.427, 0.538);
}
