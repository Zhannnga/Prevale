import { Motion, turn } from "./motion";
import { finished } from "./undertakings";
import { countries, district } from "./regions";
import { companions } from "./frontier";
import { drawFrame, piece } from "./carpentry";
import { buildingRules, deck, parts } from "./architecture";
import { type Brush, slotOf } from "./assembly";
import { landmarks } from "./chapter";
import * as T from "three";
import { tier } from "./progression";
import { packModel, toolModel, actor, Batch, blades, dispose } from "./art";
import {
  balance as b,
  buildings,
  characters,
  Point,
  resources,
  workers,
} from "./content";
import { workTime } from "./workers";
import { survey, harvest } from "./content";
import { resource, stage, patch, supply } from "./ecology";
import { chunk, key, tile, point } from "./world";
import { Simulation } from "./simulation";
import { valid } from "./construction";
const ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
export class View {
  private chips = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    12,
  );
  private burst = -Infinity;
  private gain = document.createElement("span");
  private screen = new T.Vector3();
  renderer = new T.WebGLRenderer({
    canvas: document.querySelector("canvas")!,
    antialias: true,
  });
  camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 160);
  scene = new T.Scene();
  sun = new T.DirectionalLight(0xffebc3, 2.35);
  center = { x: 0, z: 0 };
  zoom = 14;
  chunks = new Map<string, T.Group>();
  figures: T.Group[] = [];
  private motions = new WeakMap<T.Group, Motion>();
  private lastDraw = 0;
  village = new T.Group();
  preview = new T.Group();
  edit?: Brush;
  cut = 2;
  roofs = true;

  private ghostKey = "";
  partGhost(p: Point, b: Brush, ok: boolean) {
    const k = key(p),
      f = this.sim?.s.frames[k];
    const old = f?.[slotOf(b.id, b.level, b.turn)];
    const signature = [
      k,
      b.id,
      b.turn,
      b.level,
      b.remove,
      ok,
      old?.id,
      old?.turn,
    ].join("/");
    if (signature === this.ghostKey) return;
    this.ghost();
    this.ghostKey = signature;
    if (!b.remove && old?.id === b.id && old.turn === b.turn) return;
    const batch = new Batch(Math.round(p.x), Math.round(p.z));
    const color = ok ? (b.remove ? 0xffa120 : 0x76ffad) : 0xff5850;
    batch.box(color, 0, b.level * buildingRules.height + 0.16, 0, 1, 0.028, 1);
    if (!b.remove || old)
      piece(
        batch,
        b.remove ? old!.id : b.id,
        b.remove ? old!.turn : b.turn,
        b.level,
        color,
      );
    this.preview = batch.finish();
    this.preview.position.y = 0.022;
    this.scene.add(this.preview);
  }
  sails = blades();
  ring = new T.Mesh(
    new T.RingGeometry(0.67, 0.72, 32),
    new T.MeshBasicMaterial({ color: 0xfff3a1, side: T.DoubleSide }),
  );
  marker = new T.Mesh(
    new T.OctahedronGeometry(0.12),
    new T.MeshBasicMaterial({
      color: 0xffcf4e,
      depthTest: false,
      transparent: true,
    }),
  );
  version = "";
  explorer = actor(survey.color);
  readonly tilt = 31 / Math.hypot(14, 31, 28);
  private mapped = new Map<string, Point & { count: number }>();
  private seen = -1;
  private span = { width: 0, height: 0 };
  get maxZoom() {
    return Math.max(
      72,
      2.7 *
        Math.max(
          this.span.height * this.tilt,
          (this.span.width * innerHeight) / innerWidth,
        ),
    );
  }
  private indexMap(seen: Set<string>) {
    const previous = this.mapped;
    this.mapped = new Map();
    // Include enough margin to see the opposite edge while following any discovered tile.
    let left = Infinity,
      right = -Infinity,
      top = Infinity,
      bottom = -Infinity;
    for (const id of seen) {
      const p = point(id),
        x = chunk(p.x),
        z = chunk(p.z);
      const k = x + "," + z;
      const entry = this.mapped.get(k);
      if (entry) entry.count++;
      else this.mapped.set(k, { x, z, count: 1 });
      const u = (2 * p.x - p.z) / Math.sqrt(5),
        v = (p.x + 2 * p.z) / Math.sqrt(5);
      left = Math.min(left, u);
      right = Math.max(right, u);
      top = Math.min(top, v);
      bottom = Math.max(bottom, v);
    }
    this.span = { width: right - left + 2, height: bottom - top + 5 };
    // Surveys only append tiles. Other edits arrive separately via sim.changed.
    for (const [k, g] of this.chunks) {
      if (previous.get(k)?.count === this.mapped.get(k)?.count) continue;
      dispose(g);
      this.chunks.delete(k);
    }
    this.seen = seen.size;
  }
  sim?: Simulation;
  quality = true;
  constructor() {
    this.gain.className = "harvest-gain";
    this.gain.hidden = true;
    document.body.append(this.gain);
    this.scene.add(this.chips);
    this.chips.frustumCulled = false;
    this.chips.visible = false;
    this.scene.background = new T.Color(0x87bac1);
    this.scene.add(
      new T.HemisphereLight(0xfffaff, 0xe0deb6, 1.74),
      this.sun,
      this.sun.target,
    );
    this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, {
      left: -19,
      right: 19,
      top: 19,
      bottom: -19,
      near: 1,
      far: 75,
    });
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.normalBias = 0.018;
    this.sun.shadow.bias = -0.00025;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.ring.rotation.x = -Math.PI / 2;
    this.marker.renderOrder = 2;
    this.scene.add(
      this.explorer,
      this.village,
      this.preview,
      this.ring,
      this.marker,
    );
  }
  resize() {
    this.renderer.shadowMap.enabled = this.quality;
    this.renderer.setPixelRatio(
      this.quality ? Math.min(1.75, devicePixelRatio) : 1,
    );
    this.renderer.setSize(innerWidth, innerHeight);
  }
  reset(sim?: Simulation) {
    this.gain.hidden = true;
    this.lastDraw = 0;
    this.burst = -Infinity;
    this.sim = sim;
    this.edit = undefined;
    this.ghostKey = "";
    this.seen = -1;
    this.center = sim ? { ...sim.s.hero } : { x: -3, z: 1.5 };
    this.zoom = sim ? 13 : 12;
    this.clear();
    this.version = "";
    dispose(this.village);
    dispose(this.preview);
    this.figures.forEach(dispose);
    this.figures = [];
    this.sails.removeFromParent();
    if (!sim) {
      this.sails.position.set(2, 2.62, -3.13);
      this.scene.add(this.sails);
    }
    this.resize();
  }
  clear() {
    this.chunks.forEach(dispose);
    this.chunks.clear();
  }
  terrain(cx: number, cz: number) {
    const batch = new Batch(),
      s = this.sim?.s,
      seed = s?.seed ?? 34;
    for (let x = cx * b.chunk; x < (cx + 1) * b.chunk; x++)
      for (let z = cz * b.chunk; z < (cz + 1) * b.chunk; z++) {
        batch.x = x;
        batch.z = z;
        batch.selectable = false;

        // The scene background covers all fog, including chunks never loaded.
        if (s && !s.seen.has(key({ x, z }))) continue;
        const { rand: r, color, water } = tile(seed, x, z);
        const node = s ? resource(s, { x, z }) : "";
        const river = s
          ? water
          : z > 3.7 + Math.sin(x * 0.64) * 0.85 &&
            z < 8 + Math.sin(x * 0.65) * 1.3;
        const id = key({ x, z });
        if (s?.bridges.includes(id)) {
          for (let i = -2; i <= 2; i++)
            batch.box(
              i % 2 ? 0xbd8246 : 0x986034,
              0,
              -0.07,
              i * 0.2,
              1,
              0.14,
              0.187,
            );
          for (const sign of [-1, 1])
            batch.box(
              0x65432b,
              sign * 0.43,
              0.035,
              sign * 0.43,
              0.1,
              0.27,
              0.1,
            );
          continue;
        }
        if (river) {
          batch.box(
            r > 0.6 ? 0x30b8dc : 0x37bfdf,
            0,
            -0.48,
            0,
            1.002,
            0.48,
            1.002,
          );
          if (r > 0.28)
            batch.box(
              0x98eaf1,
              r - 0.5,
              -0.23,
              r - 0.4,
              0.12 + r * 0.42,
              0.01,
              0.033,
            );
          continue;
        }
        const road = !s && (z === 2 || (x === 1 && z < 2 && z > -6));
        batch.box(0xb38951, 0, -0.39, 0, 1, 0.5, 1);
        batch.box(
          road
            ? 0xecc47a
            : (s && countries[district(seed, { x, z })]?.tint) || color,
          0,
          -0.085,
          0,
          1.001,
          0.17,
          1.001,
        );
        if (s?.frames[id]) {
          drawFrame(batch, s.frames[id], this.cut, this.roofs);
          continue;
        }
        if (s && (s.finds[id] || s.posts.includes(id))) {
          batch.selectable = true;
          const find = landmarks[s.finds[id]];
          const watch = Object.values(s.watches).find((w) => w.site === id);
          if (watch) batch.beacon(0.32, watch.kind === "lookout");
          if (s.bonds[s.finds[id]] && finished(s, s.finds[id]))
            batch.beacon(0.39, s.relay.includes(s.finds[id]));
          if (find?.shape) batch.landmark(find.shape, find.color);
          else if (find?.blocked) batch.node("rock", r, 0.9);
          else {
            batch.box(0x70452c, 0, 0.25, 0, 0.63, 0.45, 0.52);
            batch.box(0xd0a05c, 0, 0.49, 0, 0.7, 0.09, 0.57);
            if (!find) batch.box(0x2963a1, 0, 0.8, 0, 0.85, 0.13, 0.72);
          }
          batch.box(0x684126, -0.3, 0.81, 0, 0.065, 1.62, 0.065);
          batch.box(find?.color ?? 0x207368, -0.06, 1.43, 0, 0.48, 0.32, 0.06);
          batch.box(0xffdc63, -0.3, 1.66, 0, 0.13, 0.13, 0.13);
          continue;
        }
        const field = !s && x >= 3 && x <= 6 && z >= -2 && z <= 1;
        if (field) {
          batch.box(0x975722, 0, 0.04, 0, 0.99, 0.08, 0.99);
          for (let i = -1; i <= 1; i++)
            batch.box(
              i === 0 ? 0xffbf23 : 0xffd640,
              0,
              0.19 + r * 0.08,
              i * 0.316,
              0.95,
              0.31 + r * 0.14,
              0.18,
            );
          continue;
        }
        if (!s && x === 2 && z === -4) {
          batch.mill();
          continue;
        }
        if (
          !s &&
          ((x === 1 && z === 0) ||
            (x === -3 && z === -4) ||
            (x === 6 && z === -5))
        ) {
          batch.house(x === 6 ? "hall" : "home");
          continue;
        }
        if (!s && x >= 3 && x <= 6 && z === 2) {
          for (const i of [-1, 1])
            batch.box(0x92532a, 0, 0.31 + 0.11 * i, -0.48, 1, 0.072, 0.07);
          batch.box(0x774227, 0.45, 0.27, -0.48, 0.1, 0.54, 0.1);
        }
        const wild =
          !s &&
          !road &&
          (z < -6 ||
            x > 7 ||
            x < -4 ||
            z > 6 ||
            (x < 0 && z === 3) ||
            (x === -1 && z === 0));
        if (s && node) {
          batch.selectable = true;
          const dep = s.nodes[key({ x, z })];
          const model = resources[node].model;
          const ratio = dep ? dep.left / supply(s, { x, z }) : 1;
          if (ratio > 0) {
            const accent = patch(s, { x, z })!.color;
            for (const sign of [-1, 1])
              batch.box(
                accent,
                sign * 0.14,
                0.09,
                0.39,
                0.14,
                0.1,
                0.12,
                sign * 0.35,
              );
          }
          if (dep && !dep.left) {
            const growth = stage(dep) / harvest.stages;
            if (model === "pine" && !growth)
              batch.box(0x82502a, 0, 0.15, 0, 0.29, 0.3, 0.29);
            else
              batch.node(
                model,
                r,
                model === "berry" ? 0 : 0.17 + growth * 0.68,
              );
          } else
            batch.node(
              model,
              r,
              model === "berry" ? ratio : 0.54 + ratio * 0.46,
            );
        } else if (wild && r > 0.38)
          batch.node(r > 0.48 ? "pine" : "rock", r, 1.28);
        else if (!road && r > 0.48) {
          for (let i = 0; i < 3; i++)
            batch.box(
              i === 1 && r > 0.88 ? 0xffefbc : 0x8eb73c,
              r - 0.6 + i * 0.09,
              0.08,
              r - 0.5,
              0.045,
              0.11 + i * 0.035,
              0.046,
              (1 - i) * 0.4,
            );
        }
      }
    return batch.finish();
  }
  pick(x: number, y: number, objects = false) {
    const ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2((x * 2) / innerWidth - 1, 1 - (y * 2) / innerHeight),
      this.camera,
    );
    if (objects && !this.sim?.s.storey && !this.edit) {
      const hit = ray.intersectObjects(
        [this.village, ...this.chunks.values()],
        true,
      )[0];
      const p = hit?.object.userData.hits?.[hit.instanceId!];
      if (p) return p;
    }
    ground.constant = -(
      (this.edit?.level ?? this.sim?.s.storey ?? 0) * buildingRules.height
    );
    const v = ray.ray.intersectPlane(ground, new T.Vector3())!;
    return { x: v.x, z: v.z };
  }
  ghost(id?: string, p?: Point) {
    dispose(this.preview);
    this.ghostKey = "";
    if (!id || !p || !this.sim) return;
    const batch = new Batch(p.x, p.z);
    batch.box(
      valid(this.sim.s, id, p) ? 0x79ff94 : 0xff4747,
      0,
      0.11,
      0,
      buildings[id].radius * 2,
      0.15,
      buildings[id].radius * 2,
    );
    batch.house(buildings[id].model);
    this.preview = batch.finish();
    this.scene.add(this.preview);
  }
  draw(time: number) {
    const dt = Math.max(0, Math.min(0.09, time - this.lastDraw));
    this.lastDraw = time;
    const { x, z } = this.center,
      s = this.sim?.s,
      aspect = innerWidth / innerHeight;
    const h = s ? this.zoom : Math.max(11, 14 / aspect),
      w = h * aspect;
    const here = s?.frames[key(s.hero)];
    const indoor = !!here && (deck(here) || !!here["0roof"]);
    const cut = this.edit?.level ?? (indoor ? s!.storey : 2);
    const roofs =
      cut === 2 || !!(this.edit && parts[this.edit.id].slot === "roof");
    if (this.cut !== cut || this.roofs !== roofs) {
      this.cut = cut;
      this.roofs = roofs;
      if (this.sim)
        for (const k of Object.keys(this.sim.s.frames)) this.sim.changed.add(k);
    }
    const lift = (s?.storey ?? 0) * buildingRules.height;
    const cam = this.camera;
    Object.assign(cam, {
      left: -w / 2,
      right: w / 2,
      top: h / 2,
      bottom: -h / 2,
    });
    const still = !s && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const drift =
      s || still || !this.quality ? 0 : Math.sin(time * 0.13) * 1.45;
    const scale = s ? Math.max(1, h / 48) : 1;
    cam.far = 160 * scale;
    cam.position.set(
      x + 14 * scale + drift,
      lift + (s ? 31 : 21) * scale,
      z + 28 * scale,
    );
    this.renderer.shadowMap.enabled = this.quality && h <= 36;
    cam.lookAt(x, lift, z);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.sun.position.set(x - 11, 21, z + 9);
    this.sun.target.position.set(x, 0, z);
    this.explorer.visible = !!s?.trip;
    if (s?.trip) {
      const t = s.trip;
      this.explorer.position.set(
        t.x,
        0.08 * Math.abs(Math.sin(time * 10)),
        t.z,
      );
      if (t.path.length)
        this.explorer.rotation.y = turn(
          this.explorer.rotation.y,
          Math.atan2(t.path[0].x - t.x, t.path[0].z - t.z),
          dt,
        );
    }
    if (s && this.seen !== s.seen.size) {
      this.indexMap(s.seen);
    }
    if (this.sim) {
      for (const id of this.sim.changed) {
        const p = point(id),
          k = chunk(p.x) + "," + chunk(p.z),
          g = this.chunks.get(k);
        if (g) {
          dispose(g);
          this.chunks.delete(k);
        }
      }
      this.sim.changed.clear();
    }
    const a = chunk(x - w * 0.46 - h * 0.44),
      c = chunk(x + w * 0.46 + h * 0.44 + 3),
      d = chunk(z - h * 0.83 - w * 0.24),
      e = chunk(z + h * 0.83 + w * 0.24 + 4);
    const needed = new Set<string>();
    const include = (i: number, j: number) => {
      const id = i + "," + j;
      if (s && !this.mapped.has(id)) return;
      needed.add(id);
      if (!this.chunks.has(id)) {
        const g = this.terrain(i, j);
        this.scene.add(g);
        this.chunks.set(id, g);
      }
    };
    // At distant zoom, visit known chunks only, even for widely separated discoveries.
    if (s && this.mapped.size < (c - a + 1) * (e - d + 1)) {
      for (const p of this.mapped.values())
        if (p.x >= a && p.x <= c && p.z >= d && p.z <= e) include(p.x, p.z);
    } else {
      for (let i = a; i <= c; i++) for (let j = d; j <= e; j++) include(i, j);
    }
    for (const [id, g] of this.chunks)
      if (!needed.has(id)) {
        dispose(g);
        this.chunks.delete(id);
      }
    const hit = this.sim?.impact;
    if (hit && this.sim) {
      this.burst = time;
      this.gain.textContent =
        (hit.strong ? "✦ " : "") +
        "+" +
        hit.amount +
        " " +
        resources[hit.type].label;
      this.gain.style.color = hit.strong ? "#ffdc6b" : "#fff7d9";
      this.sim.impact = undefined;
      this.chips.position.set(hit.x, hit.type === "wood" ? 0.78 : 0.45, hit.z);
      this.chips.scale.setScalar(hit.strong ? 1.45 : 1);
      if (hit.type === "wood") this.chips.scale.y *= 1.25;
      this.chips.userData.strong = hit.strong;
      this.chips.userData.type = hit.type;
      const tint = new T.Color(resources[hit.type].color);
      for (let i = 0; i < this.chips.count; i++)
        this.chips.setColorAt(
          i,
          tint.clone().lerp(new T.Color(0xffefac), (i % 3) * 0.29),
        );
      this.chips.instanceColor!.needsUpdate = true;
    }
    const age = time - this.burst;
    this.gain.hidden = age > 0.84;
    if (!this.gain.hidden) {
      const pos = this.screen.copy(this.chips.position);
      pos.y += 1.05;
      pos.project(cam);
      this.gain.style.transform =
        "translate(-50%,-100%) translate(" +
        ((pos.x + 1) * innerWidth) / 2 +
        "px," +
        (((1 - pos.y) * innerHeight) / 2 - 16 - age * 34) +
        "px)";
      this.gain.style.opacity = String(Math.min(1, (0.84 - age) * 4));
    }
    this.chips.visible = age < 0.52;
    if (this.chips.visible) {
      const obj = new T.Object3D(),
        size = 0.09 * (1 - age / 0.52);
      for (let i = 0; i < this.chips.count; i++) {
        const angle = i * 2.4,
          radius = 0.17 + age * (0.9 + (i % 4) * 0.35);
        obj.position.set(
          Math.cos(angle) * radius,
          age * (2 + (i % 4) * 0.4 - 6 * age),
          Math.sin(angle) * radius,
        );
        obj.rotation.set(angle, age * 7, angle + age * 10);
        obj.scale.set(
          size,
          this.chips.userData.type === "wood" ? size * 2 : size,
          size,
        );
        obj.updateMatrix();
        this.chips.setMatrixAt(i, obj.matrix);
      }
      this.chips.instanceMatrix.needsUpdate = true;
    }
    this.marker.visible = !!s;
    this.ring.visible = !!this.sim?.target;
    if (this.sim?.target) {
      this.ring.material.color.setHex(this.sim.ready ? 0xffbe32 : 0xfff3a1);
      this.ring.scale.setScalar(
        this.sim.ready ? 1.08 + 0.08 * Math.sin(time * 7) : 1,
      );
    }
    if (this.sim?.target)
      this.ring.position.set(this.sim.target.x, 0.045, this.sim.target.z);
    if (s) {
      this.marker.position.set(
        s.hero.x,
        lift + 1.45 + 0.045 * Math.sin(time * 3),
        s.hero.z,
      );
      const size = Math.max(1, h / 28);
      this.marker.scale.set(size, size * 1.45, size);
      const roster = Object.entries(s.company)
        .filter(([, m]) => m.recruited)
        .map(([id, m]) => [id, m.developed] as const);
      const ver = JSON.stringify([s.sites, roster, s.legacy]);
      if (this.version !== ver) {
        dispose(this.village);
        const batch = new Batch();
        for (const t of s.sites) {
          batch.selectable = true;
          batch.x = t.x;
          batch.z = t.z;
          batch.house(buildings[t.id].model, t.level);
          if (s.legacy && t.id === "hall") batch.beacon(1.1, true);
        }
        batch.selectable = false;
        roster.forEach(([id, master], i) => {
          batch.x = i === 0 ? -0.99 : i === 1 ? 0.99 : 1.48;
          batch.z = i < 2 ? 1.29 : 0.25;
          batch.companion(companions[id], master);
        });
        this.village = batch.finish();
        this.scene.add(this.village);
        this.version = ver;
      }
      [s.hero, ...s.hands].forEach((p, i) => {
        let g = this.figures[i];
        if (!g) {
          g = actor(
            characters[i ? workers[s.hands[i - 1].id].character : "hero"].color,
          );
          this.scene.add(g);
          g.rotation.order = "YXZ";
          this.motions.set(g, new Motion());
          this.figures.push(g);
        }
        const motion = this.motions.get(g)!;
        const ground =
          (i ? 0 : lift) +
          (s.frames[key(p)]?.["0base"]?.id === "foundation" ? 0.14 : 0);
        const moving = motion.move(g, p, ground, dt, !!i);
        const hand = i ? s.hands[i - 1] : undefined;
        const contact = !hand && !moving && age < 0.16;
        const focus = moving
          ? undefined
          : hand
            ? hand.target
            : (this.sim!.target ?? (contact ? this.chips.position : undefined));
        // A worker resets work to zero on the exact frame its load increases.
        const phase = hand
          ? hand.work
            ? hand.work / workTime(s, hand)
            : 0
          : this.sim!.phase;
        const active =
          !moving &&
          (phase > 0 ||
            (hand
              ? hand.load > motion.load && !!focus
              : contact || (!!focus && !this.sim!.path.length)));
        if (hand) motion.load = hand.load;
        const tool = g.getObjectByName("tool")!,
          cargo = g.getObjectByName("cargo")!;
        const resourceId = i
          ? workers[s.hands[i - 1].id].resource
          : focus
            ? resource(s, focus)
            : "";
        const equipped = resourceId
          ? (resources[resourceId]?.tool ??
            (resources[resourceId]?.start === undefined ? "stone" : resourceId))
          : "";
        if (active && equipped) tool.userData.slot = equipped;
        const slot: string = tool.userData.slot ?? "";
        const rank = i ? s.hands[i - 1].level : slot ? tier(s, slot) : 0;
        const pack = i ? (s.hands[i - 1].kit ? 3 : 0) : tier(s, "pack");
        if (cargo.userData.rank !== pack) {
          if (cargo.children.length) dispose(cargo.children[0] as T.Group);
          cargo.add(packModel(pack));
          cargo.userData.rank = pack;
        }
        cargo.visible = i
          ? s.hands[i - 1].load > 0
          : pack > 0 || Object.keys(s.bag).length > 0;
        if (active && slot && tool.userData.model !== slot + rank) {
          if (tool.children.length) dispose(tool.children[0] as T.Group);
          tool.add(toolModel(slot, rank));
          tool.userData.model = slot + rank;
        }
        const recoil = contact
          ? (1 - age / 0.16) * (this.chips.userData.strong ? 1.5 : 1)
          : 0;
        motion.pose(
          g,
          tool,
          active ? focus : undefined,
          active,
          Math.min(1, phase),
          slot,
          rank,
          recoil,
          dt,
        );
      });
    } else this.sails.rotation.z = (still ? 0 : time) * 0.32 + 0.5;
    this.renderer.render(this.scene, cam);
  }
}
