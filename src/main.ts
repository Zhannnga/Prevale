import "./style.css";
import { recruit, send, equip } from "./exploration";
import { quantity } from "./ecology";
let ordering = false;
import { balance, buildings, difficulties, Point } from "./content";
import { build, improve, valid } from "./construction";
import { amount } from "./economy";
import { Input } from "./input";
import { Saves } from "./persistence";
import { buy, capacity, craft } from "./progression";
import { View } from "./render";
import { Simulation } from "./simulation";
import { create, Game } from "./state";
import { button, counters, drawer, hud, menu, message } from "./ui";
import { hire, source, train, outfit } from "./workers";
import { distance } from "./world";
const main = document.querySelector("main")!,
  aside = document.querySelector("aside")!;
const saves = new Saves(localStorage),
  view = new View();
let sim: Simulation | undefined,
  slot = 0,
  paused = false,
  page = "",
  placing = "",
  lastSave = 0,
  dirty = true,
  timeout = 0;
let fps = Number(localStorage.getItem("ka.fps")) || 60;
view.quality = localStorage.getItem("ka.graphics") !== "low";
function notify(text: string) {
  aside.innerHTML = '<div class="float"></div>';
  aside.firstElementChild!.textContent = text;
  clearTimeout(timeout);
  timeout = window.setTimeout(() => (aside.innerHTML = ""), 2000);
}
function save() {
  if (!sim) return false;
  lastSave = performance.now();
  try {
    saves.save(slot, sim.s);
    return true;
  } catch {
    notify("Save failed · Check browser storage");
    return false;
  }
}
function home() {
  sim = undefined;
  paused = false;
  page = placing = "";
  view.reset();
  main.innerHTML = menu(saves);
  dirty = true;
}
function start(s: Game) {
  sim = new Simulation(s, notify);
  view.reset(sim);
  input.reset();
  lastSave = performance.now();
  show();
}
function update() {
  if (!sim || paused) return;
  const s = sim.s;
  const bar = main.querySelector(".bar")!,
    hint = main.querySelector(".hint")!;

  const html = counters(s);
  if (bar.getAttribute("data-cache") !== html) {
    for (const el of main.querySelectorAll<HTMLElement>("[data-good]")) {
      const missing = Number(el.dataset.price) - s.stock[el.dataset.good!];
      el.classList.toggle("funded", missing <= 0);
      el.title = missing > 0 ? missing + " more needed" : "In storage";
    }
    bar.innerHTML = html;
    bar.setAttribute("data-cache", html);
  }
  hint.textContent = ordering
    ? "Click fog next to reachable land · Esc to cancel"
    : placing
      ? "Click to build · Esc to cancel"
      : sim.path.length
        ? "Walking · WASD to take control"
        : sim.target
          ? "Gathering · " +
            Math.floor((sim.work / balance.work) * 100) +
            "% · " +
            quantity(s, sim.target) +
            " left · Walk to stop"
          : amount(s.bag) >= capacity(s)
            ? "Pack full · Walk to a building to unload"
            : !input.follow
              ? "F · Return to character"
              : s.effort < 4
                ? "WASD · Walk     ｜     Click a tree, rock or bush to gather     ｜     Pinch or +/− to zoom"
                : "E · Gather nearby    ｜    Right drag · Pan    ｜    Esc · Pause";
}
function show(name = "") {
  ordering = false;
  paused = false;
  page = name;
  placing = "";
  view.ghost();
  main.innerHTML = hud() + (page ? drawer(sim!.s, page) : "");
  update();
  dirty = true;
}
function pause() {
  ordering = false;
  paused = true;
  input.keys.clear();
  view.ghost();
  placing = page = "";
  main.innerHTML = message(
    "<h2>Paused</h2>" +
      button("close", "Resume") +
      button("save", "Save world", "paper") +
      button("settings", "Settings", "paper") +
      button("exit", "Save and quit", "text"),
  );
  dirty = true;
}
function settings() {
  main.innerHTML = message(
    "<h2>Settings</h2>" +
      button(
        "graphics",
        "Graphics · " + (view.quality ? "High" : "Low"),
        "paper",
      ) +
      button("fps", "Frame limit · " + fps + " FPS", "paper") +
      button("back", "Back"),
  );
}
const input = new Input(
  view,
  () => !!sim && !paused,
  (p) => {
    const s = sim!.s;
    if (ordering) {
      if (!send(s, p))
        return notify("Check supplies and choose fog beside reachable land");
      show();
      notify("Explorer departed");
      save();
      return;
    }
    if (placing) {
      if (!valid(s, placing, p)) return notify("Choose clear, explored ground");
      if (!build(s, placing, p)) return notify("Insufficient stored resources");
      show();
      notify("Construction complete");
      save();
      return;
    }
    const index = s.sites.findIndex(
      (t) => distance(t, p) < buildings[t.id].radius,
    );
    if (index >= 0) {
      show("site");
      main
        .querySelectorAll(".entry")
        [index].scrollIntoView({ block: "nearest" });
      return;
    }
    if (page) show();
    sim!.select(p);
  },
  (k) => {
    if (!sim) return;
    if (k === "escape") {
      if (paused || page || placing || ordering) show();
      else pause();
    }
    if (paused) return;
    if (k === "f") input.follow = true;
    if (k === "e") sim.nearest();
  },
  () => !placing && !ordering,
);
main.onclick = (e) => {
  const target = (e.target as HTMLElement).closest("button");
  if (!target) return;
  const [id, arg, n] = target.dataset.id!.split(":");
  if (id === "settings") return settings();
  if (id === "graphics") {
    view.quality = !view.quality;
    localStorage.setItem("ka.graphics", view.quality ? "high" : "low");
    view.resize();
    dirty = true;
    return settings();
  }
  if (id === "fps") {
    fps = fps === 30 ? 60 : 30;
    localStorage.setItem("ka.fps", String(fps));
    return settings();
  }
  if (id === "back") return sim ? pause() : home();
  if (id === "new") {
    slot = +arg;
    main.innerHTML = message(
      "<h2>World 0" +
        arg +
        "</h2><p>Select difficulty. This changes construction, recruitment and upgrade costs.</p>" +
        Object.entries(difficulties)
          .map(([k, d]) =>
            button(
              "create:" + k,
              d.label + " · " + Math.round(d.cost * 100) + "% costs",
              k === "standard" ? "primary" : "paper",
            ),
          )
          .join("") +
        button("back", "Cancel", "text"),
    );
    return;
  }
  if (id === "create") {
    if (saves.load(slot)) return home();
    start(create(crypto.getRandomValues(new Uint32Array(1))[0], arg));
    save();
    return;
  }
  if (id === "load") {
    slot = +arg;
    const s = saves.load(slot);
    return s ? start(s) : home();
  }
  if (id === "delete") {
    main.innerHTML = message(
      "<h2>Delete World 0" +
        arg +
        "?</h2><p>This permanently erases this world and all its progress.</p>" +
        button("back", "Keep world") +
        button("erase:" + arg, "Delete permanently", "text danger"),
    );
    return;
  }
  if (id === "erase") {
    saves.remove(+arg);
    return home();
  }
  if (!sim) return;
  const s = sim.s;
  if (id === "pause") return pause();
  if (id === "close") return show();
  if (id === "save") {
    if (save()) notify("World saved");
    return;
  }
  if (id === "exit") {
    if (save()) home();
    return;
  }
  if (id === "focus") {
    input.follow = true;
    return show();
  }
  if (["build", "book", "crew", "upgrade", "gear", "settlement"].includes(id))
    return show(id === page && !target.closest("nav") ? "" : id);
  if (id === "order" && s.scout && !s.trip) {
    show();
    sim.stop();
    ordering = true;
    update();
    return;
  }
  if (id === "place") {
    show();
    sim.stop();
    placing = arg;
    update();
    return;
  }
  if (id === "hire" && !source(s, arg, +n))
    return notify("No suitable resource nearby");
  const success =
    id === "craft"
      ? craft(s, arg, n)
      : id === "outfit"
        ? outfit(s, +arg)
        : id === "scout"
          ? recruit(s)
          : id === "equip"
            ? equip(s)
            : id === "buy"
              ? buy(s, arg)
              : id === "improve"
                ? improve(s, +arg)
                : id === "hire"
                  ? hire(s, arg, +n)
                  : id === "train"
                    ? train(s, +arg)
                    : false;
  if (success) {
    const scroll = main.querySelector(".drawer")?.scrollTop ?? 0;
    show(page);
    const panel = main.querySelector(".drawer");
    if (panel) panel.scrollTop = scroll;
    notify(id === "craft" ? "Crafted and equipped" : "Completed");
    save();
  } else notify("Check stored goods and capacity");
};
window.onresize = () => {
  view.resize();
  dirty = true;
};
window.onpagehide = save;
document.onvisibilitychange = () => {
  if (document.hidden) {
    save();
    input.keys.clear();
  }
  last = performance.now();
};
let lastGhost: (Point & { id: string }) | undefined;
let last = 0,
  ui = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  if (
    document.hidden ||
    (paused && !dirty) ||
    (!dirty && now - last < 1000 / (sim ? fps : 30) - 0.6)
  )
    return;
  const dt = Math.min((now - last) / 1000, 0.09);
  last = now;
  if (sim && !paused) {
    const status = sim.s.trip?.returning;
    sim.tick(dt, input.direction(dt));
    if (page === "crew" && status !== sim.s.trip?.returning) show(page);
    input.updateCamera(dt, sim.s.hero);
    if (now - ui > 100) {
      update();
      ui = now;
    }
    if (now - lastSave > balance.autosave) save();
  }
  if (placing && sim && !paused) {
    const p = view.pick(input.pointer.x, input.pointer.y);
    if (
      !lastGhost ||
      lastGhost.id !== placing ||
      Math.hypot(lastGhost.x - p.x, lastGhost.z - p.z) > 0.02
    ) {
      view.ghost(placing, p);
      lastGhost = { ...p, id: placing };
    }
  } else lastGhost = undefined;
  view.draw(now / 1000);
  dirty = false;
}
home();
requestAnimationFrame(frame);
