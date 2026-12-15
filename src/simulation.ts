import { balance as b, harvest, buildings, Point } from "./content";
import { route, follow, open } from "./navigation";
import { disk, key, point, distance, tile } from "./world";
import { Game } from "./state";
import { quantity, resource, take, recover } from "./ecology";
import { field, projects } from "./chapter";
import { unload } from "./settlement";
import { travel } from "./exploration";
import { add, amount } from "./economy";
import { bonus, capacity, seconds, item } from "./progression";
import { automate } from "./workers";
export class Simulation {
  changed = new Set<string>();
  target?: Point;
  path: Point[] = [];
  impact?: Point & { type: string };
  work = 0;
  moving = false;
  private blocked = false;
  constructor(
    public s: Game,
    public feedback = (message: string) => {},
  ) {}
  stop() {
    this.path = [];
    this.target = undefined;
    this.work = 0;
  }
  select(p: Point) {
    this.stop();
    const s = this.s,
      q = point(key(p)),
      t = tile(s.seed, q.x, q.z);
    if (!s.seen.has(key(p))) return this.feedback("Unexplored territory");
    if (t.water && !s.bridges.includes(key(q))) return;
    const type = resource(s, q);
    if (type && !quantity(s, q)) return this.feedback("Depleted · Recovering");
    const path = route(s, s.hero, type ? q : p, type ? harvest.approach : 0);
    if (!path) {
      this.feedback("No clear path");
      return;
    }
    this.path = path;
    if (type) this.target = q;
  }
  nearest() {
    const p = this.s.hero;
    let best = b.reach;
    disk(p, b.reach, (x, z) => {
      const q = { x, z },
        d = distance(q, p);
      if (d <= best && quantity(this.s, q)) {
        this.select(q);
        best = d;
      }
    });
  }
  tick(dt: number, dir: Point) {
    const s = this.s,
      h = s.hero;
    recover(s, dt, this.changed);
    travel(s, dt, this.feedback);
    automate(s, dt, this.changed);
    const manual = dir.x || dir.z;
    if (manual) this.stop();
    const step =
      dt *
      b.speed *
      (1 + bonus(s, "pace") + Math.min(b.maxStride, bonus(s, "stride")));
    this.moving = false;
    let frontier = false;
    if (manual) {
      const k = step / Math.hypot(dir.x, dir.z);
      for (const axis of ["x", "z"] as const) {
        const p = { ...h };
        p[axis] += dir[axis] * k;
        if (!s.seen.has(key(p))) {
          frontier = true;
          continue;
        }
        if (!open(s, p)) continue;
        if (h[axis] !== p[axis]) this.moving = true;
        h[axis] = p[axis];
      }
    } else this.moving = follow(h, this.path, step);

    if (frontier && !this.blocked) this.feedback("Edge of surveyed land");
    this.blocked = frontier;
    if (
      this.moving &&
      amount(s.bag) &&
      (s.posts.some((id) => distance(point(id), h) <= field.reach) ||
        s.sites.some((t) => {
          const def = buildings[t.id],
            u = def.upgrade;
          return (
            distance(h, t) <=
            def.radius +
              b.deposit +
              (t.level > 1 && u.effect === "range" ? u.value : 0)
          );
        }))
    ) {
      this.feedback("Stored +" + amount(s.bag));
      unload(s);
    }
    if (this.target && !this.moving && distance(h, this.target) <= b.reach) {
      const room = capacity(s) - amount(s.bag);
      if (!room) {
        this.feedback("Pack full · Return to a building");
        this.stop();
        return;
      }
      const id = resource(s, this.target);
      if ((this.work += (dt * b.work) / seconds(s, id)) >= b.work) {
        const n = take(
          s,
          this.target,
          Math.min(room, b.maxYield, item(s, id).yield ?? 1),
        );
        if (n) {
          this.impact = { ...this.target, type: id };
          this.changed.add(key(this.target));
          add(s.bag, id, n);
          s.effort++;
          if (
            s.worked.length < projects.commons.target &&
            !s.worked.includes(key(this.target))
          )
            s.worked.push(key(this.target));
          this.feedback("+" + n + " " + id);
        }
        this.work = 0;
        if (!quantity(s, this.target)) {
          this.stop();
          this.feedback((n ? "+" + n + " " + id + " · " : "") + "Depleted");
        }
      }
    }
  }
}
