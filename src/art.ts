import type { companions } from "./frontier";
import type { Landmark } from "./chapter";
import { finishes, hides } from "./content";
import * as T from "three";
const shapes = {
  box: new T.BoxGeometry(),
  pine: new T.ConeGeometry(1, 1, 7),
  rock: new T.DodecahedronGeometry(1),
  roof: new T.CylinderGeometry(0.45, 1, 1, 4, 1, false, Math.PI / 4).scale(
    Math.SQRT2,
    1,
    Math.SQRT2,
  ),
  cylinder: new T.CylinderGeometry(1, 1, 1, 8),
};
const mat = new T.MeshStandardMaterial({ flatShading: true, roughness: 1 });
const brown = 0x693c28,
  beam = 0x894627,
  cream = 0xffdf9c,
  slate = 0x79818a,
  red = 0xd44a25,
  blue = 0x2365a0;
type Shape = keyof typeof shapes;
export class Batch {
  private transform = new T.Object3D();
  hits: Record<string, Record<number, { x: number; z: number }>> = {};
  selectable = false;
  parts = new Map<Shape, [T.Matrix4, T.Color][]>();
  constructor(
    public x = 0,
    public z = 0,
  ) {}
  part(
    shape: Shape,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
  ) {
    const o = this.transform;
    o.position.set(this.x + x, y, this.z + z);
    o.scale.set(w, h, d);
    o.rotation.set(0, ry, rz);
    o.updateMatrix();
    if (!this.parts.has(shape)) this.parts.set(shape, []);
    if (this.selectable)
      (this.hits[shape] ??= {})[this.parts.get(shape)!.length] = {
        x: this.x,
        z: this.z,
      };
    this.parts.get(shape)!.push([o.matrix.clone(), new T.Color(c)]);
  }
  box(...params: Parameters<typeof this.block>) {
    this.block(...params);
  }
  block(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
  ) {
    this.part("box", c, x, y, z, w, h, d, rz, ry);
  }
  beacon(x: number, lit: boolean) {
    this.box(slate, x, 1, -0.3, 0.24, 2, 0.24);
    this.box(brown, x, 2, -0.3, 0.46, 0.16, 0.46);
    this.part("rock", 0xff8a25, x, 2.18, -0.3, 0.19, 0.22, 0.19);
    if (lit) this.part("pine", 0xffed88, x, 2.47, -0.3, 0.16, 0.54, 0.16);
  }
  finish() {
    const g = new T.Group();
    for (const [shape, parts] of this.parts) {
      const m = new T.InstancedMesh(shapes[shape], mat, parts.length);
      parts.forEach(([matrix, c], i) => {
        m.setMatrixAt(i, matrix);
        m.setColorAt(i, c);
      });
      m.userData.hits = this.hits[shape];
      m.receiveShadow = m.castShadow = true;
      g.add(m);
    }
    return g;
  }
  node(model: string, r: number, scale = 1) {
    if (model === "pine") {
      const height = (1.75 + r * 0.95) * scale;
      this.box(brown, 0, height * 0.22, 0, 0.16, height * 0.44, 0.16);
      const palette =
        r > 0.68
          ? [0x41782c, 0x619a32, 0x98b938]
          : [0x11543d, 0x196d43, 0x338747];
      palette.forEach((c, i) => {
        const w = height * (0.28 - i * 0.042);
        this.part(
          "pine",
          c,
          0,
          height * (0.43 + i * 0.2),
          0,
          w,
          height * 0.53,
          w,
          0,
          r * 4 + i,
        );
      });
    } else if (model === "rock" || model === "clay" || model === "ore") {
      for (let i = 0; i < 4; i++) {
        const w = (0.53 - i * 0.1) * scale;
        this.part(
          "rock",
          (model === "clay"
            ? [0xb77758, 0xc68562, 0x995e50, 0xd29875]
            : model === "ore"
              ? [0x755c50, 0x9b5844, 0x625c65, 0xb87c5f]
              : [0x848994, 0xa4a7a0, 0x646e7e, 0xb9b7aa])[i],
          Math.cos(i * 2) * 0.32,
          w * 0.48,
          Math.sin(i * 2) * 0.36,
          w,
          w * (1 + r),
          w,
          0.3 + i,
          r * 5,
        );
      }
    } else {
      for (let i = 0; i < 4; i++)
        this.part(
          "rock",
          i % 2 ? 0x4b8a22 : 0x639c26,
          Math.cos(i * 2) * 0.24,
          0.32,
          Math.sin(i * 2) * 0.24,
          0.38,
          0.42,
          0.38,
          0.3,
          i,
        );
      for (let i = 0; i < Math.ceil(11 * scale); i++)
        this.part(
          "rock",
          0xe52b19,
          Math.cos(i * 4) * 0.49,
          0.5 + 0.14 * Math.sin(i),
          Math.sin(i * 4) * 0.49,
          0.09,
          0.09,
          0.09,
        );
    }
  }
  landmark(shape: NonNullable<Landmark["shape"]>, color: number) {
    switch (shape) {
      case "hamlet":
        for (const side of [-1, 1]) {
          this.box(cream, 0.235 * side, 0.27, 0.12 * side, 0.41, 0.54, 0.51);
          this.part(
            "roof",
            color,
            0.235 * side,
            0.68,
            0.12 * side,
            0.53,
            0.32,
            0.62,
          );
          this.box(
            brown,
            0.235 * side,
            0.17,
            0.12 * side + 0.26,
            0.14,
            0.34,
            0.035,
          );
        }
        this.box(brown, 0, 0.58, 0, 0.055, 1.16, 0.055);
        this.box(color, 0.16, 1.06, 0, 0.31, 0.19, 0.045);
        break;
      case "tent":
        for (const side of [-1, 1])
          this.box(cream, 0.205 * side, 0.38, 0, 0.06, 0.87, 0.78, side * 0.5);
        this.box(brown, 0, 0.76, 0, 0.09, 0.09, 0.92);
        break;
      case "arch":
        for (const side of [-1, 1]) {
          this.box(slate, 0.31 * side, 0.5, 0, 0.21, 1, 0.38);
          this.box(0xc6c6ab, 0.31 * side, 0.18, 0, 0.28, 0.36, 0.44);
        }
        this.box(0xbcbba9, 0, 1, 0, 0.94, 0.22, 0.42);
        this.box(color, 0, 1, 0.23, 0.19, 0.19, 0.07, 0.78);
        break;
      case "cart":
        this.box(beam, 0, 0.3, 0, 0.76, 0.18, 0.66, 0.12);
        this.box(cream, 0.09, 0.51, 0, 0.44, 0.28, 0.5, 0.12);
        for (const side of [-1, 1])
          this.box(brown, 0.04, 0.23, 0.34 * side, 0.36, 0.36, 0.09, 0.5);
        break;
      case "thorns":
        for (let i = -1; i <= 1; i++) {
          this.part("rock", 0x426932, i * 0.27, 0.36, 0, 0.24, 0.37, 0.4);
          this.box(brown, i * 0.27, 0.4, 0, 0.06, 0.99, 0.06, 0.72);
          this.box(color, i * 0.27, 0.69, 0.09, 0.13, 0.12, 0.14);
        }
        break;
      case "dial":
        this.part("cylinder", slate, 0, 0.27, 0, 0.23, 0.54, 0.23);
        this.part("cylinder", color, 0, 0.57, 0, 0.44, 0.09, 0.44);
        this.box(beam, 0, 0.79, 0, 0.09, 0.44, 0.11, 0.52);
    }
  }
  companion(c: (typeof companions)[string], master: boolean) {
    this.box(c.coat, 0, 0.43, 0, 0.36, 0.46, 0.27);
    this.box(0xffbd7e, 0, 0.8, 0, 0.33, 0.32, 0.32);
    this.box(c.hair, 0, 0.95, -0.02, 0.37, 0.14, 0.37);
    this.box(c.trim, 0, 0.63, 0, 0.41, 0.1, 0.33);
    this.box(master ? 0xfcd459 : brown, 0, 0.36, 0, 0.38, 0.06, 0.3);
    for (const side of [-1, 1]) {
      this.box(brown, 0.073 * side, 0.81, 0.162, 0.033, 0.045, 0.02);
      this.box(brown, 0.1 * side, 0.13, 0, 0.13, 0.26, 0.16);
      this.box(c.coat, 0.225 * side, 0.46, 0, 0.12, 0.31, 0.18, 0.08 * side);
      this.box(0xffbd7e, 0.24 * side, 0.27, 0, 0.12, 0.11, 0.14);
    }
    if (c.dress === "brim") {
      this.part("cylinder", c.trim, 0, 0.97, 0, 0.35, 0.05, 0.35);
      this.part("cylinder", c.coat, 0, 1.06, 0, 0.2, 0.16, 0.2);
      this.box(cream, 0.18, 1.16, 0, 0.06, 0.24, 0.07, -0.4);
    } else if (c.dress === "wreath") {
      this.box(c.hair, 0, 0.66, 0.16, 0.29, 0.16, 0.1);
      for (let i = -2; i <= 2; i++)
        this.box(
          i % 2 ? 0x4c883a : c.trim,
          i * 0.08,
          0.99,
          0.15,
          0.1,
          0.12,
          0.1,
          0.7,
        );
    } else if (c.dress === "apron") {
      this.box(c.trim, 0, 0.37, 0.153, 0.28, 0.43, 0.05);
      this.box(c.hair, 0, 1.015, 0, 0.33, 0.07, 0.3);
    } else if (c.dress === "scarf") {
      this.box(c.trim, 0, 0.96, 0, 0.39, 0.105, 0.38);
      this.box(c.trim, 0.16, 0.67, -0.17, 0.14, 0.37, 0.08, 0.36);
    } else if (c.dress === "cap") {
      this.part("cylinder", c.trim, 0, 1.02, 0, 0.32, 0.13, 0.31);
      this.box(c.coat, 0.03, 0.99, 0.16, 0.33, 0.055, 0.22);
    } else {
      this.part("roof", c.coat, 0, 1.03, 0, 0.24, 0.23, 0.24);
      for (const side of [-1, 1])
        this.box(c.coat, 0.19 * side, 0.82, 0, 0.08, 0.33, 0.42);
      this.box(c.trim, 0, 0.7, 0.16, 0.37, 0.105, 0.1);
    }
  }
  house(model: string, level = 1) {
    if (model === "forge" || model === "kiln") {
      this.box(slate, 0, 0.16, 0, 1.6, 0.32, 1.48);
      this.part(
        "cylinder",
        model === "forge" ? 0x62656d : 0xa35435,
        -0.36,
        0.58,
        -0.08,
        0.76,
        1,
        0.79,
      );
      this.box(
        model === "forge" ? 0x313a42 : 0x7b4534,
        -0.36,
        1.23,
        -0.18,
        0.39,
        0.65,
        0.42,
      );
      this.box(0xac652e, -0.34, 0.43, 0.34, 0.49, 0.3, 0.12);
      this.box(0xf39b41, -0.34, 0.39, 0.42, 0.31, 0.13, 0.07);
      this.box(beam, 0.45, 0.49, 0.32, 0.66, 0.12, 0.58);
      for (const x of [0.2, 0.7])
        this.box(brown, x, 0.28, 0.28, 0.09, 0.44, 0.48);
      if (level > 1) this.box(cream, 0.48, 0.55, -0.41, 0.34, 0.76, 0.34);
      return;
    }
    const shed = model === "shed",
      hall = model === "hall",
      w = shed ? 1.5 : 2.3,
      d = shed ? 1.32 : 1.86,
      h = (shed ? 0.97 : hall ? 1.98 : 1.46) + (level - 1) * 0.38;
    const roof = model === "inn" ? 0x2e8272 : hall || level > 1 ? blue : red;
    if (model === "inn") {
      this.box(brown, 0.82, 1.22, 1.22, 0.09, 0.66, 0.09);
      this.box(0xe7a342, 0.82, 0.98, 1.25, 0.52, 0.4, 0.11);
      this.box(cream, 0.82, 0.99, 1.32, 0.19, 0.21, 0.03);
      this.box(slate, -0.82, h + 0.32, -0.4, 0.38, 1.36, 0.38);
    }
    this.box(slate, 0, 0.17, 0, w + 0.15, 0.34, d + 0.15);
    this.box(shed ? 0xc38447 : cream, 0, h / 2 + 0.12, 0, w, h - 0.18, d);
    for (const a of [-1, 1]) {
      for (const f of [-1, 1])
        this.box(brown, (a * w) / 2, h / 2 + 0.1, (f * d) / 2, 0.13, h, 0.13);
      this.box(beam, a * w * 0.22, h / 2 + 0.1, d / 2, 0.09, h, 0.11);
      this.box(
        brown,
        w / 2,
        h / 2 + 0.15,
        a * 0.41,
        0.1,
        h * 0.8,
        0.09,
        a * 0.54,
      );
      this.box(brown, a * w * 0.34, h * 0.66, d / 2 + 0.055, 0.32, 0.44, 0.08);
      this.box(
        0xffb634,
        a * w * 0.34,
        h * 0.66,
        d / 2 + 0.101,
        0.21,
        0.31,
        0.025,
      );
      this.box(beam, a * w * 0.34, h * 0.66, d / 2 + 0.12, 0.04, 0.32, 0.03);
      this.box(
        brown,
        a * w * 0.34,
        h * 0.66 - 0.24,
        d / 2 + 0.13,
        0.43,
        0.07,
        0.18,
      );
    }
    for (const y of [0.35, h * 0.92])
      this.box(beam, 0, y, 0, w + 0.12, 0.115, d + 0.12);
    this.box(brown, 0, 0.55, d / 2 + 0.04, 0.6, 1, 0.12);
    this.box(0xa65e29, 0, 0.51, d / 2 + 0.11, 0.45, 0.88, 0.05);
    this.box(0xffcb55, 0.15, 0.55, d / 2 + 0.16, 0.08, 0.08, 0.08);
    this.box(0xb3a797, 0, 0.09, d / 2 + 0.25, 0.83, 0.18, 0.45);
    this.box(brown, 0, h + 0.08, 0, w + 0.4, 0.14, d + 0.4);
    for (let a of [-1, 1]) {
      const span = w / 2 + 0.22,
        angle = 0.59;
      for (let i = 0; i < 10; i++)
        this.box(
          i % 2 ? roof : roof === red ? 0xe6622b : 0x337bbb,
          (a * span) / 2,
          h + 0.17 + span * 0.33,
          ((i - 4.5) * (d + 0.44)) / 10,
          span / Math.cos(angle),
          i % 2 ? 0.135 : 0.15,
          (d + 0.46) / 10,
          -a * angle,
        );
      this.box(
        beam,
        (a * span) / 2,
        h + 0.16 + span * 0.33,
        d / 2 + 0.24,
        span * 1.24,
        0.115,
        0.12,
        -a * angle,
      );
    }
    for (let i = 0; i < 8; i++)
      this.box(
        i % 2 ? beam : brown,
        0,
        h + 0.16 + i * 0.095,
        d / 2,
        (8 - i) * 0.32,
        0.1,
        0.1,
      );
    this.box(
      brown,
      0,
      h + 0.22 + (w / 2 + 0.22) * 0.66,
      0,
      0.17,
      0.18,
      d + 0.64,
    );
    if (!shed) {
      this.box(slate, 0.64, h + 0.7, -0.4, 0.33, 1.32, 0.37);
      this.box(0xc3bca9, 0.64, h + 1.38, -0.4, 0.43, 0.16, 0.46);
    }
  }
  mill() {
    this.part("cylinder", cream, 0, 1.5, 0, 0.76, 3, 0.76);
    for (const y of [0.18, 1.7, 2.9])
      this.part("cylinder", brown, 0, y, 0, 0.82, 0.2, 0.82);
    this.part("pine", blue, 0, 3.47, 0, 1.04, 1.13, 1.04);
    this.box(brown, 0, 0.53, 0.72, 0.5, 1, 0.1);
  }
}
export function blades() {
  const b = new Batch();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    b.box(brown, Math.cos(a) * 0.97, Math.sin(a) * 0.97, 0, 2, 0.1, 0.1, a);
    b.box(
      0xfff4cf,
      Math.cos(a) * 1.27,
      Math.sin(a) * 1.27,
      0.06,
      1.4,
      0.34,
      0.05,
      a,
    );
  }
  b.box(beam, 0, 0, 0.1, 0.3, 0.3, 0.25);
  return b.finish();
}
export function actor(color: number) {
  const b = new Batch();
  b.box(color, 0, 0.44, 0, 0.34, 0.43, 0.25);
  b.box(0xffbd7e, 0, 0.81, 0, 0.32, 0.32, 0.31);
  b.box(brown, 0, 0.95, -0.025, 0.36, 0.14, 0.37);
  b.box(0xeeb337, 0, 0.63, 0, 0.4, 0.085, 0.31);
  b.box(beam, 0, 0.46, -0.17, 0.28, 0.29, 0.18);
  for (const a of [-1, 1]) {
    b.box(brown, 0.073 * a, 0.81, 0.156, 0.033, 0.045, 0.02);
    b.box(0x492a20, a * 0.098, 0.13, 0, 0.13, 0.26, 0.16);
  }
  const g = b.finish();
  for (const a of [-1, 1]) {
    const arm = new Batch();
    arm.box(color, 0, -0.115, 0, 0.115, 0.25, 0.15);
    arm.box(0xffba76, 0, -0.27, 0, 0.12, 0.13, 0.13);
    const m = arm.finish();
    if (a === 1) {
      const socket = new T.Group();
      socket.name = "tool";
      socket.position.set(0, -0.28, 0);
      m.add(socket);
    }
    m.position.set(0.224 * a, 0.59, 0);
    g.add(m);
  }
  const cargo = new T.Group();
  cargo.name = "cargo";
  g.add(cargo);
  return g;
}
export function packModel(level: number) {
  const b = new Batch(),
    color = hides[level];
  b.box(color, 0, 0.48, -0.27, 0.35, 0.32, 0.21);
  b.box(brown, 0, 0.54, -0.27, 0.37, 0.045, 0.235);
  if (level === 1)
    for (const y of [0.38, 0.44, 0.5, 0.6])
      b.box(0xf5c36b, 0, y, -0.27, 0.37, 0.025, 0.23);
  if (level >= 2)
    for (const sign of [-1, 1]) {
      b.box(color, 0.208 * sign, 0.43, -0.26, 0.103, 0.19, 0.19);
      b.box(0xf1b540, 0.107 * sign, 0.52, -0.389, 0.047, 0.062, 0.025);
      if (sign === 1 && (level === 3 || level === 5)) {
        b.box(
          level === 5 ? 0xd9ad64 : 0xb2bd82,
          0,
          0.69,
          -0.285,
          0.51,
          0.125,
          0.19,
        );
        for (const side of [-1, 1])
          b.box(brown, side * 0.125, 0.69, -0.285, 0.038, 0.135, 0.2);
      }
      if (level === 5) {
        b.box(color, 0.247 * sign, 0.415, -0.29, 0.15, 0.27, 0.26);
        b.box(0xe3bd70, 0.247 * sign, 0.45, -0.43, 0.15, 0.04, 0.025);
      }
      if (level >= 4) b.box(brown, 0.17 * sign, 0.48, -0.4, 0.04, 0.55, 0.04);
    }
  return b.finish();
}
export function toolModel(slot: string, level: number) {
  const b = new Batch(),
    metal = finishes[level];
  b.box(brown, 0, 0, 0.18, 0.055, 0.055, 0.64);
  if (level) b.box(metal, 0, 0, 0.08, 0.074, 0.074, 0.1);
  // A cast socket, forged collar and bound grip distinguish the later tools.
  if (level >= 2) b.box(metal, 0, 0, 0.305, 0.09, 0.09, 0.18);
  if (level >= 3) b.box(0xe9d7ab, 0, 0, 0.24, 0.105, 0.105, 0.045);
  if (level === 4) {
    for (const z of [-0.105, -0.045, 0.015])
      b.box(0xb7582c, 0, 0, z, 0.078, 0.078, 0.04);
    b.box(0xe1ac49, 0, 0, 0.35, 0.1, 0.1, 0.035);
  }
  if (slot === "wood") {
    b.box(metal, 0, -0.06, 0.45, 0.096, 0.24, 0.14);
    b.box(
      level >= 3 ? 0xf6f2db : metal,
      0,
      -0.19,
      0.45,
      0.08,
      0.075,
      level >= 3 ? 0.27 : 0.19,
    );
    if (level === 4) b.box(metal, 0, -0.13, 0.35, 0.095, 0.095, 0.14);
  } else if (slot === "stone") {
    if (level >= 3)
      b.box(
        level === 4 ? 0xeae4d4 : metal,
        0,
        0.31,
        0.4,
        0.105,
        0.09,
        level === 4 ? 0.17 : 0.1,
      );
    b.box(metal, 0, 0, 0.45, 0.087, 0.43, 0.09);
    for (const sign of [-1, 1])
      b.box(metal, 0, 0.26 * sign, 0.403, 0.07, 0.17, 0.064);
  } else {
    if (level >= 3)
      b.box(0xf6f2db, 0, -0.265, 0.38, 0.05, 0.035, level === 4 ? 0.29 : 0.19);
    b.box(metal, 0, -0.11, 0.46, 0.07, 0.27, 0.08);
    b.box(metal, 0, -0.23, 0.38, 0.06, 0.07, 0.2);
    b.box(metal, 0, -0.18, 0.28, 0.05, 0.13, 0.05);
  }
  const g = b.finish();
  g.scale.setScalar(0.9 + level * 0.065);
  return g;
}
export function dispose(g: T.Group) {
  g.removeFromParent();
  g.traverse((m) => {
    if (m instanceof T.InstancedMesh) m.dispose();
  });
}
