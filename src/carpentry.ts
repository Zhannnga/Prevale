import { Batch } from "./art";
import { buildingRules as rules, parts, type Frame } from "./architecture";

const oak = 0x874629,
  dark = 0x5e3624,
  plank = 0xd59350,
  rock = 0x898992;
export function piece(
  b: Batch,
  id: string,
  turn: number,
  h: number,
  tint?: number,
) {
  const a = (turn * Math.PI) / 2,
    y = h * rules.height,
    cos = Math.cos(a),
    sin = Math.sin(a);
  const box = (
    c: number,
    x: number,
    v: number,
    z: number,
    w: number,
    l: number,
    d: number,
    tilt = 0,
  ) =>
    b.box(
      tint ?? c,
      x * cos + z * sin,
      y + v,
      z * cos - x * sin,
      w,
      l,
      d,
      tilt,
      a,
    );
  const wall = parts[id].stone ? rock : 0xffe2ad;
  switch (id) {
    case "foundation":
    case "floor":
      box(dark, 0, 0.05, 0, 1, 0.1, 1);
      for (let i = -2; i <= 2; i++)
        box(i % 2 ? plank : 0xc17a42, i * 0.2, 0.115, 0, 0.19, 0.05, 1);
      if (h)
        for (const i of [-1, 1])
          for (const j of [-1, 1])
            box(oak, 0.45 * i, -0.65, 0.45 * j, 0.093, 1.35, 0.093);
      break;
    case "paving":
    case "path":
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          box(
            (i + j) % 2
              ? id === "paving"
                ? 0xa8503c
                : 0xb8a792
              : id === "paving"
                ? 0xe29a70
                : 0xdac8a3,
            i * 0.326,
            0.026,
            j * 0.326,
            0.309,
            0.066,
            0.307,
          );
      break;
    case "wall":
    case "masonry":
    case "door":
    case "window":
      for (const i of [-1, 1]) {
        box(dark, 0.445 * i, 0.8, 0.455, 0.105, 1.36, 0.1);
        if (id === "window") box(wall, i * 0.34, 0.85, 0.46, 0.16, 0.57, 0.06);
      }
      box(oak, 0, 1.4, 0.45, 1, 0.12, 0.12);
      if (id === "masonry") {
        for (let r = 0; r < 5; r++)
          for (let j = -1; j <= 1; j++)
            box(
              (r + j) % 2 ? rock : 0xb0adb0,
              j * 0.27,
              0.26 + r * 0.24,
              0.46,
              0.254,
              0.224,
              0.095,
            );
      } else if (id === "door") {
        for (const i of [-1, 1])
          box(plank, 0.33 * i, 0.76, 0.45, 0.1, 1.2, 0.12);
        box(plank, 0, 1.29, 0.45, 0.68, 0.12, 0.12);
      } else if (id === "window") {
        box(wall, 0, 0.36, 0.46, 0.82, 0.45, 0.06);
        box(wall, 0, 1.23, 0.46, 0.82, 0.23, 0.06);
        box(oak, 0, 0.85, 0.46, 0.045, 0.53, 0.09);
        box(plank, 0, 0.59, 0.46, 0.64, 0.078, 0.2);
      } else {
        box(wall, 0, 0.75, 0.46, 0.82, 1.19, 0.06);
        box(oak, 0, 0.76, 0.46, 0.095, 1.44, 0.096, -0.55);
      }
      break;
    case "roof":
    case "slate":
      for (const i of [-1, 1]) {
        box(oak, 0.44 * i, 0.79, 0.44 * i, 0.1, 1.34, 0.1);
        box(dark, 0, 1.45, i * 0.43, 1, 0.11, 0.1);
        for (let j = 0; j < 4; j++)
          box(
            id === "slate"
              ? j % 2
                ? 0x425e80
                : 0x547399
              : j % 2
                ? 0xc87930
                : 0xdda148,
            i * (0.07 + j * 0.131),
            1.85 - j * 0.1,
            0,
            0.19,
            0.09,
            1.025,
            -i * 0.65,
          );
      }
      box(dark, 0, 1.94, 0, 0.105, 0.105, 1.055);
      break;
    case "fence":
      for (const i of [-1, 1])
        box(oak, 0.437 * i, 0.36, 0.45, 0.105, 0.72, 0.105);
      for (const j of [0.23, 0.53]) box(plank, 0, j, 0.45, 0.95, 0.11, 0.08);
      break;
    case "stairs":
      for (let j = 0; j < 8; j++) {
        box(oak, 0, 0.2 + j * 0.18, 0.42 - j * 0.12, 0.69, 0.21, 0.125);
        box(plank, 0, 0.31 + j * 0.18, 0.42 - j * 0.12, 0.75, 0.04, 0.14);
      }
      for (const i of [-1, 1]) box(dark, 0.4 * i, 0.8, -0.4, 0.085, 1.44, 0.09);
      break;
    case "chest":
      box(oak, 0, 0.35, -0.25, 0.65, 0.4, 0.4);
      box(plank, 0, 0.56, -0.25, 0.69, 0.095, 0.43);
      for (const i of [-1, 1])
        box(dark, 0.22 * i, 0.4, -0.25, 0.06, 0.44, 0.46);
      box(0xf6ba38, 0, 0.47, -0.02, 0.11, 0.12, 0.055);
      break;
    case "bench":
      for (const i of [-1, 1])
        box(dark, i * 0.28, 0.265, -0.28, 0.1, 0.32, 0.22);
      box(plank, 0, 0.44, -0.28, 0.8, 0.085, 0.29);
      box(oak, 0, 0.6, -0.4, 0.8, 0.23, 0.07);
      break;
    case "planter":
      box(0xaa5034, 0, 0.21, -0.27, 0.6, 0.35, 0.32);
      for (let i = -1; i <= 1; i++) {
        box(0x559135, 0.19 * i, 0.42, -0.27, 0.19, 0.23, 0.25);
        box(i ? 0xf9db52 : 0xe85d52, 0.19 * i, 0.58, -0.27, 0.125, 0.14, 0.14);
      }
  }
}
export function drawFrame(b: Batch, f: Frame, cut: number, roofs: boolean) {
  for (const [slot, v] of Object.entries(f)) {
    const h = Number(slot[0]);
    if (h > cut || (!roofs && h === cut && parts[v.id].slot === "roof"))
      continue;
    piece(b, v.id, v.turn, h);
  }
}
