import type { Group, Object3D } from "three";
import type { Point } from "./content";

function approach(value: number, goal: number, rate: number, dt: number) {
  return value + (goal - value) * -Math.expm1(-rate * dt);
}

export function turn(yaw: number, heading: number, dt: number) {
  const diff = heading - yaw;
  const arc = Math.atan2(Math.sin(diff), Math.cos(diff));
  const step = Math.min(17 * dt, Math.abs(approach(0, arc, 24, dt)));
  return yaw + Math.sign(arc) * step;
}

// Per-figure presentation state only. Never feed visual positions back to routes.
export class Motion {
  load = 0;
  private stride = 0;
  private walking = 0;
  private working = 0;
  private heading = 0;
  private height = 0;
  private previous?: Point;

  move(g: Group, p: Point, ground: number, dt: number, worker: boolean) {
    const dx = p.x - (this.previous?.x ?? p.x),
      dz = p.z - (this.previous?.z ?? p.z);
    const distance = Math.hypot(dx, dz);
    const moving = distance > 0.0001;
    if (moving) this.heading = Math.atan2(dx, dz);
    this.stride += distance * 3.2;
    this.walking = approach(this.walking, moving ? 1 : 0, 19, dt);
    // The player already moves every rendered frame. Only soften autonomous
    // waypoint corners and small changes in footing, never delay controls.
    const blend =
      worker && this.previous && distance < 1 ? -Math.expm1(-30 * dt) : 1;
    this.height =
      this.previous && Math.abs(ground - this.height) < 0.5
        ? approach(this.height, ground, 24, dt)
        : ground;
    g.position.set(
      g.position.x + (p.x - g.position.x) * blend,
      this.height + 0.087 * this.walking * Math.sin(this.stride) ** 2,
      g.position.z + (p.z - g.position.z) * blend,
    );
    this.previous = { x: p.x, z: p.z };
    return moving;
  }

  pose(
    g: Group,
    tool: Object3D,
    focus: Point | undefined,
    active: boolean,
    phase: number,
    slot: string,
    rank: number,
    recoil: number,
    dt: number,
  ) {
    if (focus && this.previous) {
      const dx = focus.x - this.previous.x,
        dz = focus.z - this.previous.z;
      if (Math.hypot(dx, dz) > 0.0001) this.heading = Math.atan2(dx, dz);
    }
    g.rotation.y = turn(g.rotation.y, this.heading, dt);
    this.working = approach(this.working, active ? 1 : 0, active ? 28 : 18, dt);
    const weight = this.working;
    tool.visible = !!slot && (active || weight > 0.12);
    // A smooth arc with matching position and velocity across contact.
    const peak = slot === "stone" ? 0.65 : slot === "food" ? 0.48 : 0.6;
    const u = phase < peak ? phase / peak : (1 - phase) / (1 - peak);
    const swing = u * u * (3 - 2 * u);
    const lean = slot === "food" ? 0.32 : slot === "wood" ? 0.16 : 0.04;
    g.rotation.x = approach(
      g.rotation.x,
      weight * (0.19 * (1 - swing) + recoil * 0.13),
      32,
      dt,
    );
    g.rotation.z = approach(
      g.rotation.z,
      weight * lean * Math.sin(phase * 2 * Math.PI),
      32,
      dt,
    );
    tool.rotation.y = approach(
      tool.rotation.y,
      slot === "food" ? weight * (swing - 0.5) * 1.3 : 0,
      32,
      dt,
    );
    tool.rotation.z = approach(
      tool.rotation.z,
      slot === "wood" ? weight * 0.45 * swing : 0,
      32,
      dt,
    );
    const step = this.walking * Math.sin(this.stride) * 0.62;
    for (let j = 0; j < 2; j++) {
      const arm = g.children[1 + j];
      const work = j
        ? -0.08 - swing * (1.45 + rank * 0.15)
        : -0.48 - swing * 0.55;
      const goal = (j ? step : -step) * (1 - weight) + work * weight;
      const change = approach(arm.rotation.x, goal, 48, dt) - arm.rotation.x;
      arm.rotation.x += Math.max(-19 * dt, Math.min(19 * dt, change));
    }
  }
}
