import * as T from "three";
import { hash, tile } from "./world";
import { balance } from "./content";

const meadow = new T.MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  roughness: 1,
});
const water = new T.MeshBasicMaterial({ vertexColors: true });
export const waves = { value: 0 };
water.onBeforeCompile = (shader) => {
  shader.uniforms.waveTime = waves;
  shader.vertexShader =
    "uniform float waveTime;\n" +
    shader.vertexShader.replace(
      "#include <color_vertex>",
      `
    #include <color_vertex>
    float ripple=sin(position.x*3.2+position.z*5.4+waveTime*1.35);
    vColor.rgb+=vec3(.085,.105,.09)*pow(max(0.,ripple),12.);
  `,
    );
};
type Vertex = [number, number, number];
class Surface {
  points: number[] = [];
  colors: number[] = [];
  face(a: Vertex, b: Vertex, c: Vertex, color: T.Color, shade = 1) {
    this.points.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++)
      this.colors.push(color.r * shade, color.g * shade, color.b * shade);
  }
  add(group: T.Group, material: T.Material) {
    if (!this.points.length) return;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(this.points, 3),
    );
    geometry.setAttribute(
      "color",
      new T.Float32BufferAttribute(this.colors, 3),
    );
    if (material === meadow) geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.receiveShadow = material === meadow;
    mesh.userData.surface = true;
    mesh.raycast = () => {};
    group.add(mesh);
  }
}

// Keep boundary vertices fixed across independently invalidated chunks.
// Only the interior of surveyed land can borrow space from adjacent cells.
export function menuRiver(x: number, z: number) {
  return (
    z > 3.7 + Math.sin(x * 0.64) * 0.85 && z < 8 + Math.sin(x * 0.65) * 1.3
  );
}
const banks = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];
export class Landscape {
  private ground = new Surface();
  private stream = new Surface();
  private corners = new Map<string, Vertex>();
  constructor(
    private seed: number,
    private seen?: Set<string>,
  ) {}
  private corner(x: number, z: number): Vertex {
    const id = x + "," + z;
    const old = this.corners.get(id);
    if (old) return old;
    const free =
      x % balance.chunk &&
      z % balance.chunk &&
      (!this.seen ||
        (this.seen.has(id) &&
          this.seen.has(x - 1 + "," + z) &&
          this.seen.has(x + "," + (z - 1)) &&
          this.seen.has(x - 1 + "," + (z - 1))));
    const p: Vertex = [
      x - 0.5 + (free ? (hash(this.seed + 75, x, z) - 0.5) * 0.56 : 0),
      -0.012 +
        Math.sin(x * 0.83 + z * 0.46) * 0.028 +
        (hash(this.seed + 15, x, z) - 0.5) * 0.056,
      z - 0.5 + (free ? (hash(this.seed + 76, x, z) - 0.5) * 0.56 : 0),
    ];
    this.corners.set(id, p);
    return p;
  }
  tile(
    x: number,
    z: number,
    river: boolean,
    road: boolean,
    tint: number,
    r: number,
    rooted: boolean,
  ) {
    const ring = [
      this.corner(x, z),
      this.corner(x, z + 1),
      this.corner(x + 1, z + 1),
      this.corner(x + 1, z),
    ];
    const light =
      0.5 +
      0.23 * Math.sin(0.56 * x + 0.21 * z + this.seed) +
      0.21 * Math.cos(0.68 * z - 0.26 * x);
    const color = river
      ? new T.Color(0x288aa7).lerp(new T.Color(0x55d4c3), light)
      : road
        ? new T.Color(0xe9c98c)
        : new T.Color(0x63964d)
            .lerp(new T.Color(0xbcd65c), light)
            .lerp(new T.Color(tint), 0.23);
    const center: Vertex = [
      x + (r - 0.5) * 0.36,
      river ? -0.16 : 0,
      z + (hash(this.seed + 7, x, z) - 0.5) * 0.36,
    ];
    for (let i = 0; i < 4; i++) {
      const a = ring[i],
        b = ring[(i + 1) % 4];
      const shade =
        (0.92 + 0.13 * hash(this.seed + i, x, z)) * (0.95 + 0.1 * r);
      const nx = x + banks[i][0],
        nz = z + banks[i][1];
      const known = !this.seen || this.seen.has(nx + "," + nz);
      const wet =
        known &&
        (this.seen ? tile(this.seed, nx, nz).water : menuRiver(nx, nz));
      if (river) {
        const u: Vertex = [a[0], -0.16, a[2]],
          v: Vertex = [b[0], -0.16, b[2]];
        this.stream.face(u, v, center, color, shade);
        if (known && !wet) {
          const foam = new T.Color(0xa3e3ce);
          const lip: Vertex = [
            u[0] * 0.48 + v[0] * 0.4 + center[0] * 0.12,
            -0.152,
            u[2] * 0.48 + v[2] * 0.4 + center[2] * 0.12,
          ];
          this.stream.face(
            [u[0], -0.152, u[2]],
            [v[0], -0.152, v[2]],
            lip,
            foam,
          );
        }
      } else {
        this.ground.face(a, b, center, color, shade);
        if (rooted) {
          // Contact shading stays legible even on the shadow-free preset.
          const colors = this.ground.colors;
          for (let k = colors.length - 3; k < colors.length; k++)
            colors[k] *= 0.48;
        }
        if (known && !wet) continue;
        // A recessed skirt meets the water or the cloud bank at map edges.
        const u: Vertex = [a[0], -0.26, a[2]],
          v: Vertex = [b[0], -0.26, b[2]];
        this.ground.face(b, a, u, new T.Color(0xbd905e));
        this.ground.face(v, b, u, new T.Color(0xd6b478));
      }
    }
  }
  add(group: T.Group) {
    this.ground.add(group, meadow);
    this.stream.add(group, water);
    return group;
  }
}
