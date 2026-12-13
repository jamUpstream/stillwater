import { random } from "../gen/random";
import * as T from "three/webgpu";
import { texture, uv } from "three/tsl";
import type { Part } from "../gen/block";
import type { palette } from "../materials";

// Small line drawings in the sign painter's local coordinates.
const emblems: Record<string, string> = {
  BOOKS:
    "M-37 -21 Q-14 -25 0 -14 Q14 -25 37 -21 V22 Q15 17 0 27 Q-15 17 -37 22 Z M0 -14V27 M-29 -11L-10 -7 M10 -7L29 -11 M-29 0L-10 4 M10 4L29 0",
  COFFEE:
    "M-30 -8 H24 Q25 18 8 22 H-14 Q-30 17 -30 -8 M24 -4 Q51 -9 33 11 L19 14 M-35 28H32 M-13 -16 Q-21 -22 -12 -31 M1 -16 Q-7 -22 2 -31 M14 -16 Q6 -22 15 -31",
  BAKERY:
    "M-36 17 Q-36 -24 8 -22 Q38 -21 38 16 Q33 24 0 24 Q-32 23 -36 17 M-19 -12 L-10 3 M-3 -20L6 -3 M14 -20L22 -6",
  FLOWERS:
    "M0 29V-1 Q-8 -30 0 -33 Q10 -30 0 -1 Q-27 -31 -27 -14 Q-29 0 0 -1 Q30 -29 28 -13 Q28 2 0 -1 M0 25Q-26 25 -27 7 Q-7 5 0 25 Q27 25 27 7 Q7 5 0 25",
  MARKET:
    "M-35 -6H35L26 23H-26Z M-23 -6L-8 -26 M23 -6L8 -26 M-14 3V14 M0 3V14 M14 3V14",
  OPTICS:
    "M-38 -6 Q-16 -15 -6 -5 Q-5 18 -22 18 Q-37 18 -38 -6 M38 -6 Q16 -15 6 -5 Q5 18 22 18 Q37 18 38 -6 M-6 -3Q0 -7 6 -3 M-37 -6 L-25 -21 M37 -6L25 -21",
  RECORDS:
    "M0 -30 A30 30 0 1 1 -.01 -30 M0 -9 A9 9 0 1 1 -.01 -9 M-22 0 Q-20 -18 -3 -22 M22 0Q20 18 3 22 M-15 0Q-13 -12 -3 -15 M15 0Q13 12 3 15",
  TAILOR:
    "M-13 -15 Q-14 -31 1 -30 Q18 -29 9 -16 L0 -9 V-4 L37 16 Q42 23 32 23 H-32 Q-42 23 -37 16 L0 -4",
  SUPPLY:
    "M-26 25L9 -12M-6 -20L3 -30L29 -5L20 3L14 -4L-19 30Z M-29 -22L-17 -22L-5 -10L-12 -3Z M9 5L27 23L20 30L2 12",
  STUDIO:
    "M-32 -22H32V22H-32Z M-23 13L-5 -7L7 5L15 -3L26 13Z M14 -11A3 3 0 1 1 13.9 -11",
};
const cream = "#fff1cf",
  gold = "#efbc70";
function paint(c: CanvasRenderingContext2D, key: string, w: number, h: number) {
  const [kind, name, trade, address, style] = key.slice(5).split("|");
  const classic = style === "0",
    modern = style === "1";
  const face = modern ? "bold Arial" : "bold Georgia";
  function text(
    value: string,
    x: number,
    y: number,
    font: string,
    size: number,
    spacing: number,
    ink: string,
    max: number,
  ) {
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = font.replace(" ", " " + size + "px ");
    c.letterSpacing = spacing + "px";
    c.fillStyle = ink;
    c.fillText(value, x + spacing * 0.5, y, max);
  }
  function mark(x: number, y: number, k: number) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.strokeStyle = gold;
    c.lineWidth = 3.8;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.stroke(new Path2D(emblems[trade]));
    c.restore();
  }
  c.save();
  c.scale(
    w / (kind === "front" ? 2000 : kind === "street" ? 500 : 300),
    h /
      (kind === "front"
        ? 122
        : kind === "street"
          ? 94
          : kind === "blade"
            ? 180
            : 228),
  );
  c.strokeStyle = gold;
  if (kind === "front") {
    // Match lettering and ornament to the style of the building.
    const title = classic ? name[0] + name.slice(1).toLowerCase() : name;
    const left = 699;
    const year = 1920 + ((Number(address) * 7) % 77);
    if (modern) {
      for (const s of [-1, 1]) {
        c.fillStyle = gold;
        for (let i = -1; i <= 1; i++)
          c.fillRect(
            1000 + s * 737 - (213 - Math.abs(i) * 45),
            60 + i * 12,
            426 - Math.abs(i) * 90,
            3,
          );
      }
      text(name, 728, 65, face, 92, 8, cream, 455);
      mark(1000, 62, 1.12);
      text(trade, 1272, 65, face, 85, 8, cream, 455);
    } else if (classic) {
      for (const s of [-1, 1]) {
        c.fillStyle = gold;
        c.fillRect(1000 + s * 565 - 2, 29, 4, 64);
      }
      text("EST. " + year, 240, 64, "bold Georgia", 37, 5, gold, 295);
      text("No. " + address, 1760, 64, "bold Georgia", 37, 5, gold, 275);
      text(title, left, 67, face, 104, 4, "#402315", 481);
      text(title, left - 2, 63, face, 104, 4, cream, 481);
      mark(1000, 61, 1.17);
      text(trade, 2000 - left, 64, "bold Arial", 64, 9, cream, 461);
    } else {
      mark(212, 61, 1.24);
      mark(1788, 61, 1.24);
      for (const s of [-1, 1]) {
        c.fillStyle = gold;
        c.fillRect(1000 + s * 641 - 79, 60, 158, 3);
      }
      text(title + " " + trade, 1000, 64, face, 93, 7, cream, 1078);
    }
  } else if (kind === "blade") {
    c.lineWidth = 3;
    c.strokeRect(5, 5, 290, 170);
    c.lineWidth = 1.6;
    c.strokeRect(11, 11, 278, 158);
    mark(150, 58, 1.14);
    for (const x of [40, 203]) {
      c.fillStyle = gold;
      c.fillRect(x, 57, 57, 3);
    }
    text(trade, 150, 125, face, 41, 4, cream, 242);
  } else if (kind === "door") {
    c.lineWidth = 5;
    c.strokeRect(8, 8, 284, 212);
    text(name, 150, 57, "bold Georgia", 44, 4, cream, 252);
    c.fillStyle = gold;
    c.fillRect(56, 93, 188, 4);
    text("OPEN DAILY", 150, 133, "bold Arial", 27, 4, cream, 255);
    text("9 AM - 6 PM", 150, 177, "bold Arial", 26, 3, cream, 232);
  } else if (kind === "bay") {
    text("BAY 0" + name, 150, 117, "bold Arial", 79, 3, "#ddd4b7", 278);
    c.fillStyle = "#c9be9d";
    c.fillRect(13, 36, 274, 5);
    c.fillRect(13, 190, 274, 5);
  } else if (kind === "poster") {
    const jazz = name === "JAZZ",
      market = name === "MARKET";
    const paper = jazz ? "#bd6e4b" : market ? "#d4bb7a" : "#7a9590";
    const ink = "#21201b";
    c.scale(1, 0.507);
    c.fillStyle = paper;
    c.fillRect(0, 0, 300, 450);
    c.fillStyle = ink;
    c.fillRect(16, 14, 268, 6);
    c.fillRect(16, 425, 268, 7);
    text(
      jazz ? "AFTER HOURS" : market ? "OLD TOWN" : "AUTUMN FAIR",
      150,
      47,
      "bold Arial",
      21,
      3,
      ink,
      261,
    );
    text(name, 150, 102, "bold Georgia", 72, 1, ink, 276);
    if (jazz) {
      c.fillStyle = ink;
      c.beginPath();
      c.arc(150, 244, 97, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = paper;
      c.beginPath();
      c.arc(150, 244, 32, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = paper;
      c.lineWidth = 4;
      for (let j = 0; j < 5; j++) {
        c.beginPath();
        c.arc(150, 244, 48 + 8 * j, 0.18, 1.51);
        c.stroke();
        c.beginPath();
        c.arc(150, 244, 48 + 8 * j, 3.32, 4.65);
        c.stroke();
      }
    } else if (market) {
      c.fillStyle = ink;
      c.fillRect(58, 212, 13, 112);
      c.fillRect(231, 212, 13, 112);
      c.fillRect(38, 285, 224, 39);
      for (let j = 0; j < 7; j++) {
        c.fillStyle = j % 2 ? "#ae452b" : ink;
        c.fillRect(38 + j * 32, 162, 32, 60);
        c.beginPath();
        c.arc(54 + j * 32, 222, 16, 0, Math.PI);
        c.fill();
      }
    } else {
      c.fillStyle = ink;
      for (let j = 0; j < 8; j++)
        c.fillRect(47 + j * 26, 170 + 22 * Math.sin(j * 0.9), 19, 145);
    }
    text(
      jazz ? "LIVE AT ORIEL" : market ? "SAT + SUN" : "LOCAL ARTISTS",
      150,
      369,
      "bold Arial",
      29,
      2,
      ink,
      254,
    );
    text("STILLWATER HALL", 150, 403, "bold Arial", 19, 2, ink, 246);
    const wear = random(key + " paper");
    for (let i = 0; i < 820; i++) {
      const u = wear() * 300,
        v = wear() * 450;
      c.fillStyle = wear() < 0.5 ? "#36231338" : "#fff9ca38";
      c.fillRect(u, v, wear() * 5, wear() * 7);
      if (v > 426 || v < 15) c.clearRect(u, v, 5 + wear() * 11, 9);
    }
  } else if (kind === "badge" && name === "DRAIN") {
    text("STILLWATER", 150, 82, "bold Arial", 38, 1, "#999180", 283);
    text("DRAIN", 150, 144, "bold Arial", 48, 5, "#a09a89", 259);
  } else if (kind === "badge") {
    c.strokeStyle = cream;
    c.lineWidth = 7;
    c.strokeRect(6, 6, 288, 216);
    text(name, 150, 165, "bold Arial", 46, 4, cream, 248);
    text("STILLWATER", 150, 49, "bold Arial", 22, 4, gold, 264);
    c.fillStyle = gold;
    c.fillRect(56, 97, 188, 5);
  } else {
    c.strokeStyle = "#ecede0";
    c.lineWidth = 5;
    c.strokeRect(4, 4, 492, 86);
    const [road, suffix] = name.split(" ");
    text(road, 199, 50, "bold Arial", 61, 2, "#fffdeb", 317);
    text(suffix, 409, 56, "bold Arial", 39, 1, cream, 80);
  }
  c.restore();
}

// Pack an entire block on a single sheet and draw its coplanar artwork in one batch.
export function signBatch(
  parts: Part[],
  night: ReturnType<typeof palette>["night"],
) {
  const sheet = document.createElement("canvas");
  sheet.width = 2048;
  sheet.height = 1280;
  const c = sheet.getContext("2d")!;
  const slots = new Map<string, number[]>();
  let front = 0,
    blade = 0,
    door = 0,
    poster = 0,
    bay = 0,
    badge = 0,
    street = 0;
  const v = new T.Vector3(),
    rotation = new T.Euler();
  const positions: number[] = [],
    uvs: number[] = [],
    indices: number[] = [];
  for (const { mat, at, size, rot } of parts) {
    if (!slots.has(mat)) {
      const [x, y, w, h] = mat.startsWith("sign:front")
        ? [10, front++ * 126 + 3, 2028, 120]
        : mat.startsWith("sign:blade")
          ? [6 + blade++ * 272, 760, 263, 163]
          : mat.startsWith("sign:door")
            ? [6 + door++ * 124, 934, 112, 86]
            : mat.startsWith("sign:poster")
              ? [6 + poster++ * 178, 1032, 165, 239]
              : mat.startsWith("sign:bay")
                ? [544 + bay++ * 246, 1032, 232, 134]
                : mat.startsWith("sign:badge")
                  ? [1641 + badge++ * 134, 764, 125, 100]
                  : [766 + street++ * 427, 934, 415, 85];
      if (x + w > sheet.width || y + h > sheet.height)
        throw Error("Shop sign sheet overflow");
      c.save();
      c.translate(x, y);
      paint(c, mat, w, h);
      c.restore();
      slots.set(mat, [x, y, w, h]);
    }
    const [x, y, w, h] = slots.get(mat)!;
    const first = positions.length / 3;
    rotation.set(...rot, "YXZ");
    for (const [u, t] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      v.set((u - 0.5) * size[0], (t - 0.5) * size[1], 0).applyEuler(rotation);
      positions.push(at[0] + v.x, at[1] + v.y, at[2] + v.z);
      uvs.push((x + u * w) / sheet.width, 1 - (y + (1 - t) * h) / sheet.height);
    }
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const material = new T.MeshStandardNodeMaterial({
    map,
    alphaTest: 0.22,
    roughness: 0.44,
    metalness: 0.16,
  });
  // Posters, cast lettering and bay numbers catch light from their surroundings.
  // The lit fascia and blade artwork occupies the upper 926 pixels of the sheet.
  const lit = uv().y.smoothstep(1 - 934 / sheet.height, 1 - 926 / sheet.height);
  material.emissiveNode = texture(map)
    .rgb.mul(night.mul(0.94).add(0.19))
    .mul(lit);
  const mesh = new T.Mesh(geo, material);
  mesh.receiveShadow = true;
  return {
    mesh,
    dispose() {
      geo.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
