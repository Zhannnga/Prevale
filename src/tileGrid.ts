import * as T from "three";
import { neighbors } from "./distribution";
import { key, point } from "./world";
import { open } from "./navigation";
import type { Game } from "./state";
import type { Point } from "./content";

export type TileHighlight = { p: Point; ok: boolean; selected?: boolean };

function square(vertices: number[], { x, z }: Point, inset = 0) {
  const d = 0.5 - inset;
  vertices.push(
    x - d,
    0,
    z - d,
    x + d,
    0,
    z - d,
    x + d,
    0,
    z - d,
    x + d,
    0,
    z + d,
    x + d,
    0,
    z + d,
    x - d,
    0,
    z + d,
    x - d,
    0,
    z + d,
    x - d,
    0,
    z - d,
  );
}

function lines(color: number, opacity: number, onTop = false) {
  const mesh = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      depthTest: !onTop,
      fog: false,
    }),
  );
  mesh.renderOrder = onTop ? 5 : 2;
  return mesh;
}

function replace(mesh: T.LineSegments, vertices: number[]) {
  mesh.geometry.dispose();
  mesh.geometry = new T.BufferGeometry();
  mesh.geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(vertices, 3),
  );
}

// A few shared draw calls regardless of the number of surveyed cells.
export class TileGrid extends T.Group {
  private known = lines(0x303f30, 0.45);
  private boundary = lines(0xeee5c2, 0.85, true);
  private frontier = lines(0xffd08a, 0.85, true);
  private cursor = lines(0xffe4ab, 1, true);
  private fill = new T.Mesh(
    new T.PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      depthTest: false,
      fog: false,
    }),
  );
  private seen?: Set<string>;
  private count = -1;
  private sites = -1;
  private bridges = -1;

  constructor() {
    super();
    this.cursor.geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [
          -0.46, 0, -0.46, 0.46, 0, -0.46, 0.46, 0, -0.46, 0.46, 0, 0.46, 0.46,
          0, 0.46, -0.46, 0, 0.46, -0.46, 0, 0.46, -0.46, 0, -0.46,
        ],
        3,
      ),
    );
    this.fill.renderOrder = 4;
    this.add(this.known, this.boundary, this.frontier, this.fill, this.cursor);
  }

  update(
    s: Game,
    show: boolean,
    planning: boolean,
    level: number,
    zoom: number,
    target?: TileHighlight,
  ) {
    const seen = s.seen;
    this.visible = show || planning || !!target?.selected;
    if (!this.visible) return;
    if (
      this.seen !== seen ||
      this.count !== seen.size ||
      this.sites !== s.sites.length ||
      this.bridges !== s.bridges.length
    ) {
      this.seen = seen;
      this.count = seen.size;
      this.sites = s.sites.length;
      this.bridges = s.bridges.length;
      const grid: number[] = [],
        edge: number[] = [],
        fog: number[] = [];
      const candidates = new Set<string>();
      for (const id of seen) {
        const p = point(id);
        const adjacent = neighbors(p);
        // Shared edges are submitted once. Border lines remain continuous.
        const corners = [
          [p.x + 0.5, p.z - 0.5, p.x + 0.5, p.z + 0.5],
          [p.x - 0.5, p.z - 0.5, p.x - 0.5, p.z + 0.5],
          [p.x - 0.5, p.z + 0.5, p.x + 0.5, p.z + 0.5],
          [p.x - 0.5, p.z - 0.5, p.x + 0.5, p.z - 0.5],
        ];
        adjacent.forEach((q, i) => {
          const outside = !seen.has(key(q));
          if (outside && open(s, p)) candidates.add(key(q));
          if (!outside && i % 2) return;
          const [x, z, u, v] = corners[i];
          (outside ? edge : grid).push(x, 0, z, u, 0, v);
        });
      }
      for (const id of candidates) square(fog, point(id), 0.035);
      replace(this.known, grid);
      replace(this.boundary, edge);
      replace(this.frontier, fog);
    }
    this.position.y = level + 0.165;
    this.known.visible = show;
    this.boundary.visible = show || planning;
    this.frontier.visible = planning;
    this.known.material.opacity = Math.max(0.12, 0.54 - zoom / 155);
    this.cursor.visible = this.fill.visible = !!target;
    if (target) {
      const p = point(key(target.p));
      const color = target.ok
        ? planning || target.selected
          ? 0xffbc43
          : 0xa8f0a1
        : 0xee8276;
      this.cursor.material.color.setHex(color);
      this.fill.material.color.setHex(color);
      this.fill.material.opacity = planning || target.selected ? 0.56 : 0.28;
      this.cursor.position.set(p.x, 0.008, p.z);
      this.fill.position.set(p.x, 0, p.z);
    }
  }
}
