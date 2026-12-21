import type { companions } from "./frontier";
import type { Landmark } from "./chapter";
import { finishes, hides } from "./content";
import * as T from "three";
// A chamfered cross section with deliberately broad front and side planes.
type Vertex = [number, number, number];
type Contour = [
  y: number,
  width: number,
  depth: number,
  x?: number,
  z?: number,
];
function contour([y, width, depth, x = 0, z = 0]: Contour): Vertex[] {
  return [
    [-0.65, 1],
    [0.65, 1],
    [1, 0.58],
    [1, -0.58],
    [0.65, -1],
    [-0.65, -1],
    [-1, -0.58],
    [-1, 0.58],
  ].map(([u, v]) => [x + u * width, y, z + v * depth]);
}

function facetedVolume(rings: Vertex[][]) {
  const vertices: number[] = [];
  const face = (a: Vertex, b: Vertex, c: Vertex) =>
    vertices.push(...a, ...b, ...c);
  for (let row = 0; row < rings.length - 1; row++) {
    const lower = rings[row],
      upper = rings[row + 1];
    for (let i = 0; i < lower.length; i++) {
      const next = (i + 1) % lower.length;
      face(lower[i], lower[next], upper[next]);
      face(lower[i], upper[next], upper[i]);
    }
  }
  const bottom = rings[0],
    top = rings[rings.length - 1];
  for (let i = 1; i < bottom.length - 1; i++) {
    face(bottom[0], bottom[i + 1], bottom[i]);
    face(top[0], top[i], top[i + 1]);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const loft = (profiles: Contour[]) => facetedVolume(profiles.map(contour));

// The swept fringe and taper at the nape are part of one coherent hair volume.
function heroHair() {
  // Custom contours give the front a pointed swept fringe and an uninterrupted
  // rear silhouette, with angular planes across the crown.
  const fringe: Vertex[] = [
    [-0.129, 0.986, 0.165],
    [-0.068, 0.957, 0.178],
    [0.032, 0.908, 0.19],
    [0.114, 0.974, 0.17],
    [0.18, 0.923, 0.096],
    [0.18, 0.875, -0.096],
    [0.118, 0.86, -0.166],
    [-0.118, 0.867, -0.166],
    [-0.18, 0.895, -0.096],
    [-0.18, 0.95, 0.096],
  ];
  const ridge: Vertex[] = [
    [-0.15, 1.064, 0.158],
    [-0.098, 1.093, 0.193],
    [0.023, 1.063, 0.198],
    [0.114, 1.034, 0.158],
    [0.184, 1.025, 0.096],
    [0.185, 1.045, -0.092],
    [0.115, 1.055, -0.164],
    [-0.13, 1.056, -0.16],
    [-0.19, 1.07, -0.1],
    [-0.194, 1.084, 0.08],
  ];
  const crown: Vertex[] = [
    [-0.145, 1.159, 0.084],
    [-0.108, 1.187, 0.106],
    [-0.015, 1.145, 0.094],
    [0.057, 1.112, 0.071],
    [0.099, 1.105, 0.04],
    [0.094, 1.105, -0.045],
    [0.045, 1.114, -0.12],
    [-0.125, 1.12, -0.125],
    [-0.17, 1.137, -0.066],
    [-0.18, 1.151, 0.02],
  ];
  return facetedVolume([fringe, ridge, crown]);
}

const shapes = {
  box: new T.BoxGeometry(),
  // Hero-only shapes share the same matte material and batching as the world.
  heroCoat: loft([
    [0.225, 0.198, 0.145],
    [0.259, 0.201, 0.145],
    [0.455, 0.145, 0.116],
    [0.493, 0.142, 0.116],
    [0.61, 0.185, 0.135],
    [0.668, 0.18, 0.125],
    [0.72, 0.094, 0.081],
  ]),
  heroHead: loft([
    [0.74, 0.108, 0.096, 0, 0.019],
    [0.787, 0.149, 0.143, 0, 0.012],
    [0.845, 0.169, 0.154, 0, 0.004],
    [0.96, 0.163, 0.153, 0, 0.004],
    [1.027, 0.143, 0.13],
  ]),
  heroHair: heroHair(),
  heroLeg: loft([
    [0.11, 0.055, 0.067],
    [0.23, 0.067, 0.073],
    [0.375, 0.078, 0.091],
  ]),
  heroBoot: loft([
    [0, 0.066, 0.102, 0, 0.029],
    [0.038, 0.071, 0.114, 0, 0.031],
    [0.095, 0.065, 0.096, 0, 0.015],
    [0.157, 0.061, 0.069],
  ]),
  heroSleeve: loft([
    [-0.214, 0.052, 0.057],
    [-0.115, 0.062, 0.067],
    [-0.035, 0.069, 0.074],
    [0.015, 0.064, 0.066],
    [0.046, 0.045, 0.052],
  ]),
  heroHand: loft([
    [-0.335, 0.044, 0.046, 0, 0.005],
    [-0.3, 0.055, 0.06],
    [-0.229, 0.047, 0.049],
  ]),
  heroScarf: loft([
    [0.59, 0.028, 0.013, 0.035, 0.144],
    [0.65, 0.095, 0.022, 0, 0.132],
    [0.697, 0.086, 0.025, 0, 0.092],
  ]),
  heroPack: loft([
    [-0.5, 0.42, 0.38],
    [-0.37, 0.5, 0.5],
    [0.3, 0.5, 0.48],
    [0.5, 0.39, 0.37],
  ]),

  pine: new T.ConeGeometry(1, 1, 6),
  rock: new T.IcosahedronGeometry(1),
  gable: new T.CylinderGeometry(1, 1, 1, 3)
    .rotateX(-Math.PI / 2)
    .translate(0, -0.25, 0)
    .scale(1 / Math.sqrt(3), 2 / 3, 1),
  roof: new T.CylinderGeometry(0.45, 1, 1, 4, 1, false, Math.PI / 4).scale(
    Math.SQRT2,
    1,
    Math.SQRT2,
  ),
  tunic: new T.CylinderGeometry(0.42, 0.57, 1, 7),
  cylinder: new T.CylinderGeometry(1, 1, 1, 8),
};
const mat = new T.MeshStandardMaterial({ flatShading: true, roughness: 1 });
export const timber = {
  oak: 0x985337,
  dark: 0x58332a,
  plank: 0xd49757,
  rock: 0x777e89,
  wall: 0xffe2af,
  red: 0xc55232,
  blue: 0x385a78,
};
const brown = timber.dark,
  beam = timber.oak,
  cream = timber.wall,
  slate = timber.rock,
  red = timber.red,
  blue = timber.blue;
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
  node(model: string, r: number, scale = 1, detail = true) {
    // Offsets stay local so ray hits still carry the logical tile coordinates.
    const x = 0.115 * Math.sin(149 * r),
      z = 0.105 * Math.cos(91 * r);
    if (model === "pine") {
      const height = (1.65 + 0.94 * r) * scale;
      this.box(brown, x, height * 0.24, z, 0.15, height * 0.53, 0.15);
      if (r < 0.34 || r > 0.91) {
        for (const side of [-1, 1]) {
          this.box(
            beam,
            x + side * 0.14,
            height * 0.47,
            z,
            0.082,
            height * 0.42,
            0.09,
            -side * 0.49,
          );
          this.part(
            "rock",
            side === 1 ? 0x6a9d32 : 0x487e32,
            x + side * 0.26,
            height * 0.69,
            z + side * 0.1,
            height * 0.29,
            height * 0.31,
            height * 0.3,
            side * 0.6,
            r * 13,
          );
        }
        this.part(
          "rock",
          0x92bd38,
          x,
          height * 0.88,
          z,
          height * 0.31,
          height * 0.3,
          height * 0.3,
          r * 6,
          r * 4,
        );
        return;
      }
      const greens =
        r > 0.76
          ? [0x376638, 0x52833b, 0x80a848]
          : r > 0.43
            ? [0x194c44, 0x23684f, 0x42874e]
            : [0x215942, 0x337744, 0x60a44f];
      const spread = 0.25 + 0.058 * Math.sin(69 * r);
      for (let i = 0; i < 4; i++) {
        const w = height * (spread - 0.029 * i);
        this.part(
          "pine",
          greens[Math.min(2, i)],
          x + i * 0.033 * Math.cos(48 * r),
          height * (0.47 + i * 0.147),
          z,
          w,
          height * (0.4 + i * 0.032),
          w * 0.93,
          (r - 0.5) * 0.33,
          r * 6 + i * 1.2,
        );
      }
      if (detail && r > 0.64)
        this.part(
          "pine",
          greens[1],
          -0.29,
          0.37 * scale,
          0.23,
          0.23 * scale,
          0.68 * scale,
          0.25 * scale,
          0.13,
          r * 5,
        );
    } else if (model === "rock" || model === "clay" || model === "ore") {
      const tones =
        model === "clay"
          ? [0xa9624b, 0xd99868, 0xc07851]
          : model === "ore"
            ? [0x665767, 0xa0694d, 0xcf8652]
            : [0x647487, 0x96a0aa, 0xbfc1b2];
      for (let i = 0; i < 3; i++) {
        const w = (0.52 - i * 0.11) * scale;
        this.part(
          "rock",
          tones[i],
          x + Math.cos(r * 6 + i * 2) * 0.29,
          w * 0.48,
          z + Math.sin(r * 6 + i * 2) * 0.27,
          w,
          w * (1 + r * 0.81),
          w * 0.89,
          0.3 + i,
          r * 5,
        );
      }
    } else {
      for (let i = 0; i < 3; i++)
        this.part(
          "rock",
          [0x246048, 0x367c3f, 0x559638][i],
          x + Math.cos(i * 2) * 0.21,
          0.23 + scale * 0.09,
          z + Math.sin(i * 2) * 0.22,
          0.38,
          0.31 + r * 0.13,
          0.38,
          0.3,
          i + r,
        );
      for (let i = 0; i < Math.ceil((detail ? 8 : 3) * scale); i++)
        this.part(
          "rock",
          i % 3 ? 0xc53232 : 0xff6550,
          x + Math.cos(i * 4) * 0.41,
          0.49 + 0.09 * Math.sin(i),
          z + Math.sin(i * 4) * 0.41,
          0.09,
          0.1,
          0.09,
        );
    }
  }
  // One shared silhouette batch per chunk at atlas scale.
  distantNode(model: string, r: number) {
    if (model === "pine") {
      this.part(
        "rock",
        r > 0.6 ? 0x508335 : 0x255f42,
        0,
        0.93,
        0,
        0.58,
        1.17,
        0.57,
        0.03,
        r * 6,
      );
    } else if (model === "berry") {
      this.part("rock", 0x528433, 0, 0.3, 0, 0.53, 0.38, 0.49);
      this.part("rock", 0xd74732, 0, 0.64, 0.13, 0.185, 0.13, 0.156);
    } else
      this.part(
        "rock",
        model === "clay" ? 0xc07851 : model === "ore" ? 0x875d50 : 0x839097,
        0,
        0.33,
        0,
        0.6,
        0.59,
        0.54,
        0.29,
        r * 5,
      );
  }
  meadow(r: number) {
    const x = 0.31 * Math.sin(143 * r),
      z = 0.32 * Math.cos(77 * r);
    for (let i = -1; i <= 1; i++) {
      this.part(
        "pine",
        i ? 0x6d993b : 0x9bbf51,
        x + i * 0.081,
        0.065,
        z + i * 0.037,
        0.046,
        0.11 + r * 0.13,
        0.042,
        -0.34 * i,
        r * 12,
      );
      if (r > 0.93 && i !== 0)
        this.part(
          "rock",
          r > 0.965 ? 0xffedbc : 0x8c72e0,
          x + i * 0.11,
          0.19,
          z + i * 0.037,
          0.056,
          0.043,
          0.057,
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
        this.box(color, 0.16, 1.06, 0, 0.31, 0.19, 0.045, -0.12);
        break;
      case "tent":
        for (const side of [-1, 1])
          this.box(cream, 0.205 * side, 0.38, 0, 0.06, 0.87, 0.78, side * 0.5);
        this.part("gable", color, 0, 0.37, -0.32, 0.81, 0.74, 0.1);
        this.box(brown, 0, 0.76, 0, 0.09, 0.09, 0.92);
        break;
      case "arch":
        for (const side of [-1, 1]) {
          this.box(slate, 0.31 * side, 0.5, 0, 0.21, 1, 0.38);
          this.box(0xc6c6ab, 0.31 * side, 0.18, 0, 0.28, 0.36, 0.44);
        }
        this.part("roof", 0xbcbba9, 0, 1, 0, 0.98, 0.29, 0.47);
        this.box(color, 0, 1, 0.23, 0.19, 0.19, 0.07, 0.78);
        break;
      case "cart":
        this.box(beam, 0, 0.3, 0, 0.76, 0.18, 0.66, 0.12);
        this.part("roof", cream, 0.09, 0.51, 0, 0.52, 0.38, 0.62, 0.12);
        for (const side of [-1, 1])
          this.part(
            "rock",
            brown,
            0.04,
            0.23,
            0.34 * side,
            0.24,
            0.24,
            0.067,
            0.5,
          );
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
  figure(coat: number, hair: number, trim: number, master = false) {
    this.part("tunic", coat, 0, 0.443, 0, 0.38, 0.436, 0.31);
    this.part("cylinder", 0xffbd83, 0, 0.8, 0, 0.184, 0.302, 0.175, 0, 0.39);
    this.part(
      "rock",
      hair,
      -0.018,
      0.947,
      -0.015,
      0.224,
      0.138,
      0.219,
      -0.14,
      0.32,
    );
    this.part("cylinder", trim, 0, 0.634, 0, 0.214, 0.087, 0.181);
    this.part("cylinder", brown, 0, 0.366, 0, 0.202, 0.06, 0.168);
    this.box(master ? 0xffdf73 : 0xd08b39, 0, 0.366, 0.164, 0.07, 0.064, 0.026);
    for (const side of [-1, 1]) {
      this.box(0x38262a, 0.071 * side, 0.811, 0.164, 0.032, 0.049, 0.022);
      this.box(0x4c332d, 0.093 * side, 0.138, 0, 0.127, 0.268, 0.15);
      this.box(brown, 0.093 * side, 0.069, 0.036, 0.139, 0.133, 0.202);
      this.part(
        "rock",
        hair,
        0.146 * side,
        0.87,
        -0.034,
        0.06,
        0.135,
        0.14,
        side * 0.3,
      );
    }
  }
  companion(c: (typeof companions)[string], master: boolean, id: string) {
    this.figure(c.coat, c.hair, c.trim, master);
    if (id === "ivo" || id === "nessa" || id === "alis") {
      this.part("rock", c.hair, -0.13, 1.028, -0.109, 0.123, 0.129, 0.14);
      this.part("cylinder", c.trim, -0.31, 0.4, 0, 0.042, 0.79, 0.042, -0.12);
      this.part(
        "rock",
        id === "ivo" ? slate : c.trim,
        -0.264,
        0.816,
        0,
        0.13,
        0.11,
        0.081,
        0.31,
      );
    } else if (
      c.dress === "scarf" ||
      c.dress === "apron" ||
      c.dress === "cap"
    ) {
      this.box(brown, 0, 0.526, 0.164, 0.042, 0.394, 0.04, -0.68);
      this.box(beam, 0.196, 0.34, 0.15, 0.16, 0.188, 0.095);
      this.part("rock", c.trim, -0.207, 0.56, 0, 0.146, 0.132, 0.155);
    }
    for (const side of [-1, 1]) {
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
      this.part("rock", c.coat, 0, 0.955, -0.045, 0.283, 0.25, 0.236);
      for (const side of [-1, 1])
        this.box(c.coat, 0.19 * side, 0.82, 0, 0.08, 0.33, 0.42);
      this.box(c.trim, 0, 0.7, 0.16, 0.37, 0.105, 0.1);
    }
  }
  house(model: string, level = 1, kind = model) {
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
      this.part("roof", slate, -0.36, 1.57, -0.18, 0.54, 0.21, 0.56);
      if (model === "forge")
        this.part("roof", brown, 0.45, 0.65, 0.35, 0.44, 0.24, 0.32);
      else this.part("cylinder", 0xca6743, 0.45, 0.7, 0.32, 0.18, 0.23, 0.18);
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
    const span = w / 2 + 0.22,
      rise = span * (hall ? 0.86 : 0.68),
      slope = Math.atan2(rise, span);
    this.part(
      "gable",
      shed ? timber.plank : cream,
      0,
      h + 0.15 + rise / 2,
      0,
      w,
      rise,
      d,
    );
    for (const a of [-1, 1]) {
      const length = Math.hypot(span, rise);
      this.box(
        roof,
        (a * span) / 2,
        h + 0.16 + rise / 2,
        0,
        length,
        0.14,
        d + 0.5,
        -a * slope,
      );
      this.box(
        brown,
        (a * span) / 2,
        h + 0.16 + rise / 2,
        d / 2 + 0.26,
        length + 0.09,
        0.12,
        0.115,
        -a * slope,
      );
      this.box(beam, a * span * 0.94, h + 0.14, 0, 0.13, 0.16, d + 0.54);
      this.box(beam, a * 0.31, 1.07, d / 2 + 0.14, 0.1, 0.38, 0.11, a * 0.65);
    }
    this.box(brown, 0, h + 0.21 + rise, 0, 0.16, 0.16, d + 0.67);
    this.box(
      beam,
      0,
      h + 0.13 + rise * 0.43,
      d / 2 + 0.04,
      0.1,
      rise * 0.9,
      0.1,
    );
    if (!shed) this.box(blue, 0, 1.21, d / 2 + 0.17, 0.85, 0.11, 0.42);
    if (hall || level > 1) {
      this.part("cylinder", cream, 0, h + rise + 0.34, -0.33, 0.29, 0.55, 0.29);
      this.part("pine", roof, 0, h + rise + 0.91, -0.33, 0.42, 0.72, 0.42);
    }
    if (shed) {
      for (let i = 0; i < 3; i++) {
        const lodge = kind === "lodge";
        this.part(
          lodge ? "rock" : "box",
          lodge ? 0x51733d : timber.plank,
          0.55 + 0.11 * i,
          0.23 + i * 0.08,
          0.7,
          0.22,
          0.27,
          0.23,
          0,
          i * 0.25,
        );
      }
    }
    if (!shed) {
      this.box(slate, 0.64, h + 0.7, -0.4, 0.33, 1.32, 0.37);
      this.box(0xc3bca9, 0.64, h + 1.38, -0.4, 0.43, 0.16, 0.46);
    }
  }
  mill() {
    this.part("cylinder", cream, 0, 1.5, 0, 0.76, 3, 0.76);
    for (const y of [0.18, 1.7, 2.9])
      this.part("cylinder", brown, 0, y, 0, 0.82, 0.2, 0.82);
    this.part("cylinder", beam, 0, 2.24, 0, 0.8, 0.09, 0.8);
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
function protagonist(color: number) {
  const g = new T.Group();
  const body = new Batch();
  const leather = 0x68412e;
  const gold = 0xdca139;
  const kerchief = 0xc45731;
  const skin = 0xe9ab76;
  body.part("heroCoat", color, 0, 0, 0, 1, 1, 1);
  body.part("cylinder", skin, 0, 0.722, 0, 0.074, 0.089, 0.072);
  body.part("heroHead", skin, 0, 0, 0, 1, 1, 1);
  body.part("heroHair", 0x81492c, 0, 0, 0, 1, 1, 1);
  body.part("cylinder", kerchief, 0, 0.713, 0, 0.096, 0.045, 0.088);
  body.part("heroScarf", kerchief, 0, 0, 0, 1, 1, 1);
  body.part("heroPack", leather, 0, 0.475, 0, 0.316, 0.054, 0.25);
  body.part("heroPack", 0xe2ae54, 0, 0.475, 0.132, 0.064, 0.055, 0.022);
  for (const side of [-1, 1]) {
    body.part("heroLeg", 0x263e64, side * 0.09, 0, 0, 1, 1, 1);
    body.part("heroBoot", 0x59382b, side * 0.09, 0, 0, 1, 1, 1);
    // Shoulder straps travel with the body. Keep the chest colour visible.
    body.box(
      leather,
      side * 0.112,
      0.581,
      0.132,
      0.037,
      0.158,
      0.022,
      -side * 0.13,
    );
    body.box(leather, side * 0.113, 0.652, 0, 0.039, 0.035, 0.224);
  }
  g.add(body.finish());
  for (const side of [-1, 1]) {
    const arm = new Batch();
    arm.part("heroSleeve", color, 0, 0, 0, 1, 1, 1);
    arm.part("heroPack", gold, 0, -0.216, 0, 0.111, 0.043, 0.119);
    arm.part("heroHand", skin, 0, 0, 0, 1, 1, 1);
    const pivot = arm.finish();
    pivot.position.set(side * 0.216, 0.64, 0);
    if (side === 1) {
      const socket = new T.Group();
      socket.name = "tool";
      socket.position.set(0, -0.3, 0.025);
      pivot.add(socket);
    }
    g.add(pivot);
  }
  const cargo = new T.Group();
  cargo.name = "cargo";
  g.add(cargo);
  return g;
}

export function actor(color: number, role = "hero") {
  if (role === "hero") return protagonist(color);
  const b = new Batch();
  b.figure(color, brown, cream);
  const brim = role === "food" || role === "scout";
  b.part(
    "cylinder",
    brim ? 0xd6a24b : color,
    0,
    0.965,
    0,
    brim ? 0.296 : 0.213,
    0.073,
    brim ? 0.288 : 0.214,
  );
  b.part(
    "tunic",
    role === "stone" ? slate : color,
    0,
    1.043,
    0,
    0.35,
    0.134,
    0.343,
  );
  if (role === "stone") b.box(0xffc558, 0, 0.984, 0.2, 0.095, 0.071, 0.045);
  // Preserve the body, left arm and right arm pivots for Motion.
  const g = new T.Group();
  g.add(b.finish());
  for (const a of [-1, 1]) {
    const arm = new Batch();
    arm.box(color, 0, -0.115, 0, 0.115, 0.25, 0.15);
    arm.box(beam, 0, -0.212, 0, 0.13, 0.062, 0.16);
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
// Keep the largest bag below the head and inside the shoulder silhouette.
export function heroPackModel(level: number) {
  const b = new Batch();
  const color = hides[level];
  const width = 0.275 + 0.014 * level;
  const height = 0.265 + 0.008 * level;
  const depth = 0.19 + 0.012 * level;
  const y = 0.51,
    z = -0.14 - depth / 2;
  b.part("heroPack", color, 0, y, z, width, height, depth);
  b.part(
    "heroPack",
    level === 1 ? 0xc68b42 : 0x785139,
    0,
    y + height * 0.3,
    z - 0.017,
    width * 0.99,
    height * 0.37,
    depth * 1.05,
  );
  b.part(
    "heroPack",
    0xe2b15f,
    0,
    y + 0.018,
    z - depth / 2 - 0.005,
    0.055,
    0.061,
    0.022,
  );
  if (level === 1) {
    for (const offset of [-0.064, 0.004, 0.072])
      b.box(0xf1c17b, 0, y + offset, z - depth / 2, width * 0.82, 0.016, 0.015);
  }
  if (level >= 2) {
    for (const side of [-1, 1]) {
      b.part(
        "heroPack",
        0x795139,
        side * width * 0.23,
        y,
        z - depth / 2,
        0.031,
        height * 0.92,
        0.024,
      );
      if (level === 5) {
        b.part(
          "heroPack",
          color,
          side * (width / 2 - 0.036),
          y - 0.022,
          z - 0.017,
          0.1,
          0.19,
          depth * 0.9,
        );
        b.part(
          "heroPack",
          0xb88b52,
          side * (width / 2 - 0.036),
          y + 0.039,
          z - depth * 0.43,
          0.103,
          0.059,
          0.09,
        );
      }
    }
  }
  if (level === 3 || level === 5) {
    b.part(
      "heroPack",
      level === 3 ? 0xb6b982 : 0xc99d64,
      0,
      y + height / 2 - 0.013,
      z,
      width + 0.022,
      0.081,
      depth * 0.94,
    );
    for (const side of [-1, 1])
      b.part(
        "heroPack",
        0x68412e,
        side * width * 0.28,
        y + height / 2 - 0.013,
        z,
        0.034,
        0.093,
        depth,
      );
  }
  if (level >= 4) {
    for (const side of [-1, 1])
      b.part(
        "heroPack",
        0x4f382d,
        side * width * 0.41,
        y,
        z - depth / 2,
        0.031,
        height * 1.04,
        0.025,
      );
  }
  return b.finish();
}
export function packModel(level: number) {
  const b = new Batch(),
    color = hides[level];
  b.part("tunic", color, 0, 0.48, -0.27, 0.366, 0.33, 0.235);
  b.part("roof", color, 0, 0.64, -0.27, 0.377, 0.104, 0.245);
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
  b.box(beam, 0, 0, 0.18, 0.055, 0.055, 0.64);
  b.box(brown, 0, 0, -0.056, 0.067, 0.068, 0.17);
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
    b.part("roof", metal, 0, -0.054, 0.45, 0.11, 0.246, 0.226);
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
    b.part("roof", metal, 0, 0.105, 0.45, 0.095, 0.238, 0.123);
    b.part("roof", metal, 0, -0.105, 0.45, 0.095, 0.238, 0.123, Math.PI);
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
    else if (m instanceof T.Mesh && m.userData.surface) m.geometry.dispose();
  });
}
