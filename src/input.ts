import { View } from "./render";
import { Point } from "./content";

const rotate = (x: number, z: number) => ({
  x: (2 * x + z) / Math.sqrt(5),
  z: (2 * z - x) / Math.sqrt(5),
});
const zoomKey = (e: KeyboardEvent) =>
  ["+", "=", "Add"].includes(e.key) || e.code === "NumpadAdd"
    ? "in"
    : ["-", "−", "Subtract"].includes(e.key) || e.code === "NumpadSubtract"
      ? "out"
      : "";

export class Input {
  keys = new Set<string>();
  follow = true;
  pointer = { x: 0, y: 0 };
  private target = { x: 0, z: 0 };
  private targetZoom = 13;
  reset() {
    this.keys.clear();
    this.follow = true;
    this.target = { ...this.view.center };
    this.targetZoom = this.view.zoom;
  }
  focusOn(p: Point) {
    this.follow = false;
    this.target = { ...p };
  }
  private zoom(factor: number) {
    this.targetZoom = Math.max(
      2.6,
      Math.min(this.view.maxZoom, this.targetZoom * factor),
    );
  }
  private pan(dx: number, dy: number) {
    if (!dx && !dy) return;
    if (this.follow) this.target = { ...this.view.center };
    this.follow = false;
    const scale = this.view.zoom / innerHeight;
    const delta = rotate(dx * scale, (dy * scale) / this.view.tilt);
    this.target.x += delta.x;
    this.target.z += delta.z;
  }
  constructor(
    public view: View,
    active: () => boolean,
    click: (p: Point) => void,
    key: (k: string) => void,
    objects: () => boolean,
  ) {
    const canvas = view.renderer.domElement;
    let drag: { x: number; y: number } | undefined;
    canvas.oncontextmenu = (e) => e.preventDefault();
    canvas.onpointerdown = (e) => {
      if (!active()) return;
      if (e.button === 0) click(view.pick(e.clientX, e.clientY, objects()));
      else {
        drag = { x: e.clientX, y: e.clientY };
        canvas.setPointerCapture(e.pointerId);
      }
    };
    canvas.onpointermove = (e) => {
      if (!active()) return;
      this.pointer = { x: e.clientX, y: e.clientY };
      if (drag) {
        this.pan(drag.x - e.clientX, drag.y - e.clientY);
        drag = this.pointer;
      }
    };
    canvas.onpointerup = canvas.onpointercancel = () => (drag = undefined);
    let gestureScale = 0;
    // WebKit sends cumulative scale, Chromium sends Ctrl-wheel pinch deltas.
    for (const type of ["gesturestart", "gesturechange", "gestureend"]) {
      canvas.addEventListener(
        type,
        (event) => {
          if (!active()) return;
          event.preventDefault();
          const scale = (event as Event & { scale: number }).scale;
          if (type === "gesturechange" && gestureScale && scale > 0)
            this.zoom(gestureScale / scale);
          gestureScale = type === "gestureend" ? 0 : scale;
        },
        { passive: false },
      );
    }
    canvas.addEventListener(
      "wheel",
      (e) => {
        if (!active()) return;
        e.preventDefault();
        if (gestureScale) return;
        const unit =
          e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
        const dy = e.deltaY * unit;
        // Pixel scrolling on a Mac is normally a two-finger pan. Keep discrete mouse notches for zoom.
        const legacy = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
        const notch =
          !e.deltaX &&
          legacy &&
          legacy % 120 === 0 &&
          Math.abs(legacy) !== 3 * Math.abs(dy);
        if (e.ctrlKey || e.metaKey) this.zoom(Math.exp(dy * 0.01));
        else if (
          e.deltaMode ||
          notch ||
          (!/Mac/.test(navigator.platform) && !e.deltaX && Math.abs(dy) >= 50)
        )
          this.zoom(
            Math.exp(
              Math.sign(dy) *
                Math.min(0.35, Math.max(0.12, Math.abs(dy) * 0.002)),
            ),
          );
        else this.pan(e.deltaX, dy);
      },
      { passive: false },
    );
    window.onkeydown = (e) => {
      const zoom = zoomKey(e);
      if (
        active() &&
        zoom &&
        !e.altKey &&
        (!(e.metaKey || e.ctrlKey) || canvas.matches(":hover"))
      ) {
        e.preventDefault();
        if (!e.repeat) this.zoom(zoom === "in" ? 1 / 1.2 : 1.2);
        this.keys.add(zoom);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (active() && k.startsWith("arrow")) e.preventDefault();
      if (!e.repeat) key(k);
      if (active()) this.keys.add(k);
    };
    window.onkeyup = (e) => this.keys.delete(zoomKey(e) || e.key.toLowerCase());
    window.onblur = () => {
      this.keys.clear();
      drag = undefined;
      gestureScale = 0;
    };
  }
  direction(dt: number) {
    const axis = (a: string, b: string) =>
      Number(this.keys.has(a)) - Number(this.keys.has(b));
    const speed = dt * innerHeight * 0.85;
    this.pan(
      axis("arrowright", "arrowleft") * speed,
      axis("arrowdown", "arrowup") * speed,
    );
    const change = axis("out", "in");
    if (change) this.zoom(Math.exp(change * dt * 1.8));
    return rotate(axis("d", "a"), axis("s", "w"));
  }
  updateCamera(dt: number, hero: Point, before = hero) {
    const view = this.view;
    const ease = -Math.expm1(-24 * dt);
    // Integrate the moving target across the frame. Sampling only its endpoint
    // makes the follow distance pulse when frame lengths alternate.
    const followEase = -Math.expm1(-30 * dt);
    const lag =
      this.follow && dt ? followEase / (30 * dt) - (1 - followEase) : 0;
    const goal = this.follow ? hero : this.target;
    for (const axis of ["x", "z"] as const) {
      const delta = goal[axis] - view.center[axis];
      const step = this.follow
        ? delta * followEase - (hero[axis] - before[axis]) * lag
        : delta * ease;
      view.center[axis] += Math.abs(delta) < 0.0001 ? delta : step;
    }
    const ratio = Math.log(this.targetZoom / view.zoom);
    view.zoom =
      Math.abs(ratio) < 0.0001
        ? this.targetZoom
        : view.zoom * Math.exp(ratio * ease);
  }
}
