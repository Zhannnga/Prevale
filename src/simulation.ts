import { balance as b, buildings, Point } from "./content";
import { route, follow, open } from "./navigation";
import { disk, key, point, distance, tile } from "./world";
import { Game } from "./state";
import { reveal } from "./exploration";
import { add, amount } from "./economy";
import { bonus, capacity } from "./progression";
import { automate } from "./workers";
export class Simulation {
  target?: Point;
  path: Point[] = [];
  work = 0;
  moving = false;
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
    if (!s.seen.has(key(p)) || t.water) return;
    const path = route(s, s.hero, t.node ? q : p, t.node ? 1.04 : 0);
    if (!path) {
      this.feedback("No clear path");
      return;
    }
    this.path = path;
    if (t.node) this.target = q;
  }
  nearest() {
    const p = this.s.hero;
    let best = b.reach;
    disk(p, b.reach, (x, z) => {
      const q = { x, z },
        d = distance(q, p);
      if (d <= best && tile(this.s.seed, q.x, q.z).node) {
        this.select(q);
        best = d;
      }
    });
  }
  tick(dt: number, dir: Point) {
    const s = this.s,
      h = s.hero;
    automate(s, dt);
    const manual = dir.x || dir.z;
    if (manual) this.stop();
    const old = key(h),
      step = dt * b.speed * (1 + bonus(s, "pace"));
    this.moving = false;
    if (manual) {
      const k = step / Math.hypot(dir.x, dir.z);
      for (const axis of ["x", "z"] as const) {
        const p = { ...h };
        p[axis] += dir[axis] * k;
        if (!open(s, p)) continue;
        if (h[axis] !== p[axis]) this.moving = true;
        h[axis] = p[axis];
      }
    } else this.moving = follow(h, this.path, step);
    if (key(h) !== old) reveal(s.seen, h);
    if (
      this.moving &&
      amount(s.bag) &&
      s.sites.some((t) => {
        const def = buildings[t.id],
          u = def.upgrade;
        return (
          distance(h, t) <=
          def.radius +
            b.deposit +
            (t.level > 1 && u.effect === "range" ? u.value : 0)
        );
      })
    ) {
      for (const [id, n] of Object.entries(s.bag)) add(s.stock, id, n);
      this.feedback("Stored +" + amount(s.bag));
      s.bag = {};
    }
    if (this.target && !this.moving && distance(h, this.target) <= b.reach) {
      const room = capacity(s) - amount(s.bag);
      if (!room) {
        this.feedback("Pack full · Return to a building");
        this.stop();
        return;
      }
      if ((this.work += dt) >= b.work) {
        const id = tile(s.seed, this.target.x, this.target.z).node,
          n = Math.min(room, 1 + bonus(s, "yield"));
        if (id) {
          add(s.bag, id, n);
          s.effort++;
          this.feedback("+" + n + " " + id);
        }
        this.work = 0;
      }
    }
  }
}
