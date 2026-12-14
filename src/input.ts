import { View } from "./render";
import { Point } from "./content";
export class Input {
  keys = new Set<string>();
  follow = true;
  pointer = { x: 0, y: 0 };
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
        this.follow = false;
      }
    };
    canvas.onpointermove = (e) => {
      if (!active()) return;
      this.pointer = { x: e.clientX, y: e.clientY };
      const p = view.pick(e.clientX, e.clientY);
      if (drag) {
        const old = view.pick(drag.x, drag.y);
        view.center.x += old.x - p.x;
        view.center.z += old.z - p.z;
        drag = this.pointer;
      }
    };
    canvas.onpointerup = canvas.onpointercancel = () => (drag = undefined);
    canvas.onwheel = (e) => {
      if (active())
        view.zoom = Math.min(
          24,
          Math.max(6, view.zoom * Math.exp(e.deltaY * 0.001)),
        );
    };
    window.onkeydown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (!e.repeat) key(k);
      if (active()) this.keys.add(k);
    };
    window.onkeyup = (e) => this.keys.delete(e.key.toLowerCase());
    window.onblur = () => {
      this.keys.clear();
      drag = undefined;
    };
  }
  direction(dt: number) {
    const axis = (a: string, b: string) =>
      Number(this.keys.has(a)) - Number(this.keys.has(b));
    const rotate = (x: number, z: number) => ({
      x: (2 * x + z) / Math.sqrt(5),
      z: (2 * z - x) / Math.sqrt(5),
    });
    const pan = rotate(
      axis("arrowright", "arrowleft"),
      axis("arrowdown", "arrowup"),
    );
    if (pan.x || pan.z) {
      this.follow = false;
      this.view.center.x += pan.x * dt * 10;
      this.view.center.z += pan.z * dt * 10;
    }
    return rotate(axis("d", "a"), axis("s", "w"));
  }
}
