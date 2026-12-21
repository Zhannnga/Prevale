import { countries, district } from "./regions";
import {
  stairsAt,
  crosses,
  upperRoute,
  pathSpeed,
  stairPose,
} from "./architecture";
import { balance as b, harvest, buildings, Point } from "./content";
import { route, follow, clearSegment } from "./navigation";
import { disk, key, point, distance, tile } from "./world";
import { Game } from "./state";
import {
  quantity,
  resource,
  take,
  recover,
  patch,
  managedPlot,
} from "./ecology";
import { workHistoryLimit } from "./chapter";
import { contribute } from "./relations";
import { unload, nearPost } from "./settlement";
import { travel } from "./exploration";
import { add, amount } from "./economy";
import { bonus, capacity, seconds, item } from "./progression";
import { automate } from "./workers";
export class Simulation {
  changed = new Set<string>();
  target?: Point;
  path: Point[] = [];
  impact?: Point & { type: string; amount: number; strong: boolean };
  private strikeTime = 0;
  get ready() {
    return this.s.focus >= harvest.focus && !this.strikeTime;
  }
  get phase() {
    return this.strikeTime
      ? 1 - this.strikeTime / harvest.strike
      : this.work / b.work;
  }
  private strike() {
    const p = this.target;
    if (
      !p ||
      this.path.length ||
      distance(this.s.hero, p) > b.reach ||
      this.strikeTime
    )
      return;
    if (!this.ready)
      return this.feedback(
        "Gathering · Focus " + this.s.focus + "/" + harvest.focus,
      );
    this.strikeTime = harvest.strike;
  }
  work = 0;
  moving = false;
  private blocked = false;
  constructor(
    public s: Game,
    public feedback = (message: string) => {},
    public sound?: (
      event:
        | "harvest"
        | "deposit"
        | "worker"
        | "workerDeposit"
        | "survey"
        | "return"
        | "unavailable",
      resource?: string,
      location?: Point,
    ) => void,
  ) {}
  stop() {
    this.strikeTime = 0;
    this.path = [];
    this.target = undefined;
    this.work = 0;
  }
  climb() {
    const s = this.s;
    if (s.stairJourney || !stairsAt(s)) return false;
    this.stop();
    s.stairJourney = {
      tile: key(s.hero),
      from: s.storey,
      start: { ...s.hero },
      elapsed: 0,
    };
    return true;
  }
  select(p: Point) {
    if (this.s.stairJourney) return;
    if (this.s.storey) {
      this.stop();
      const path = upperRoute(this.s, this.s.hero, p);
      if (path) this.path = path;
      else
        this.feedback("Stay on the upper floor · Space at stairs to descend");
      return;
    }
    if (this.target && key(this.target) === key(p)) return this.strike();
    this.stop();
    const s = this.s,
      q = point(key(p)),
      t = tile(s.seed, q.x, q.z);
    if (!s.seen.has(key(p))) {
      this.sound?.("unavailable");
      return this.feedback("Unexplored territory");
    }
    if (t.water && !s.bridges.includes(key(q))) return;
    const type = resource(s, q);
    if (type && !quantity(s, q)) {
      this.sound?.("unavailable");
      return this.feedback("Depleted · Recovering");
    }
    const path = route(s, s.hero, type ? q : p, type ? harvest.approach : 0);
    if (!path) {
      this.sound?.("unavailable");
      this.feedback("No clear path");
      return;
    }
    this.path = path;
    if (type) {
      this.target = q;
      this.feedback(patch(s, q)!.detail + " · " + quantity(s, q) + " left");
    }
  }
  nearest() {
    if (this.s.storey || this.s.stairJourney) return;
    if (this.target) return this.strike();
    const p = this.s.hero;
    let best = b.reach;
    disk(p, b.reach, (x, z) => {
      const q = { x, z },
        d = distance(q, p);
      if (d <= best && !crosses(this.s, p, q) && quantity(this.s, q)) {
        this.select(q);
        best = d;
      }
    });
  }
  tick(dt: number, dir: Point) {
    const s = this.s,
      h = s.hero;
    recover(s, dt, this.changed);
    const trip = s.trip,
      returning = trip?.returning;
    travel(s, dt, this.feedback);
    if (trip && !s.trip) this.sound?.("return");
    else if (trip && !returning && s.trip?.returning) this.sound?.("survey");
    automate(
      s,
      dt,
      this.changed,
      this.sound
        ? (id, location, deposited) =>
            this.sound?.(deposited ? "workerDeposit" : "worker", id, location)
        : undefined,
    );
    if (s.stairJourney) {
      s.stairJourney.elapsed += dt;
      const pose = stairPose(s);
      if (pose) {
        h.x = pose.x;
        h.z = pose.z;
        this.moving = true;
        if (pose.done) {
          s.storey = 1 - s.stairJourney.from;
          s.stairJourney = null;
        }
      } else s.stairJourney = null;
      return;
    }
    const manual = dir.x || dir.z;
    if (manual) this.stop();
    const road = s.storey ? 0 : pathSpeed(s, h);
    const step =
      dt *
      b.speed *
      (1 +
        road +
        (road ? bonus(s, "roadStep") : 0) +
        bonus(s, "pace") +
        Math.min(b.maxStride, bonus(s, "stride")));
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
        if (!clearSegment(s, h, p, s.storey)) continue;
        if (h[axis] !== p[axis]) this.moving = true;
        h[axis] = p[axis];
      }
    } else if (this.path.length) {
      // A route is already checked in full. Verify the short movement about
      // to happen, so walking remains safe without rescanning a long segment
      // every simulation tick.
      const next = this.path[0],
        d = distance(h, next),
        n = Math.min(step, d);
      const p = d
        ? {
            x: h.x + ((next.x - h.x) * n) / d,
            z: h.z + ((next.z - h.z) * n) / d,
          }
        : next;
      if (!clearSegment(s, h, p, s.storey)) {
        const end = this.path[this.path.length - 1];
        const alternate = s.storey
          ? upperRoute(s, h, end)
          : route(s, h, end, 0);
        if (alternate?.length && clearSegment(s, h, alternate[0], s.storey))
          this.path = alternate;
        else this.stop();
      } else if (!d) this.path.shift();
      else this.moving = follow(h, this.path, n);
    }
    if (s.storey) return;
    if (
      this.target &&
      distance(h, this.target) <= b.reach &&
      !this.path.length &&
      crosses(s, h, this.target)
    )
      this.stop();

    if (frontier && !this.blocked) this.feedback("Edge of surveyed land");
    this.blocked = frontier;
    if (
      this.moving &&
      amount(s.bag) &&
      (nearPost(s) ||
        s.sites.some((t) => {
          const def = buildings[t.id],
            u = def.upgrade;
          return (
            !crosses(s, h, t) &&
            distance(h, t) <=
              def.radius +
                b.deposit +
                bonus(s, "unload") +
                (t.level > 1 && u.effect === "range" ? u.value : 0)
          );
        }))
    ) {
      if (nearPost(s)) contribute(s, "deliver", amount(s.bag));
      this.feedback("Stored +" + amount(s.bag));
      unload(s);
      this.sound?.("deposit");
    }
    if (this.target && !this.moving && distance(h, this.target) <= b.reach) {
      const room = capacity(s) - amount(s.bag);
      if (!room) {
        this.feedback("Pack full · Return to a building");
        this.stop();
        return;
      }
      const target = this.target,
        k = key(target),
        id = resource(s, target);
      if (!quantity(s, target)) {
        this.stop();
        return this.feedback("Depleted · Recovering");
      }
      // Preserve the automatic swing and spend focus only on a successful hit.
      const strong = this.strikeTime > 0;
      if (strong) {
        this.strikeTime = Math.max(0, this.strikeTime - dt);
        if (this.strikeTime) return;
      } else {
        const duration = s.nodes[k] ? seconds(s, id) : harvest.opening;
        this.work += (dt * b.work) / duration;
        if (this.work < b.work) return;
        this.work = 0;
      }
      const local = countries[district(s.seed, target)]?.staple === id;
      const extra = strong && local ? bonus(s, "localLore") : 0;
      const n = take(
        s,
        target,
        Math.min(room, Math.min(b.maxYield, item(s, id).yield ?? 1) + extra),
      );
      if (!n) return;
      s.focus = strong
        ? 0
        : Math.min(
            harvest.focus,
            s.focus +
              patch(s, target)!.charge +
              (managedPlot(s, k) ? bonus(s, "tending") : 0),
          );
      this.impact = { ...target, type: id, amount: n, strong };
      this.changed.add(k);
      add(s.bag, id, n);
      this.sound?.("harvest", id, target);
      if (local) s.wildHarvest += n;
      s.effort++;
      if (s.worked.length < workHistoryLimit && !s.worked.includes(k))
        s.worked.push(k);
      const depleted = !quantity(s, target);
      this.feedback(
        (strong ? "Extra strike · " : "") +
          "+" +
          n +
          " " +
          id +
          (depleted ? " · Depleted" : room === n ? " · Pack full" : ""),
      );
      if (depleted || room === n) this.stop();
    }
  }
}
