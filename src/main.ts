import {
  AudioManager,
  audioTracks,
  volumes,
  type Volume,
  type Cue,
} from "./audio";
import { stages } from "./chapter";
import { tile, disk } from "./world";
import { refreshRequirements } from "./illustrations";
import { portraits } from "./portraits";
import { advance, decree, light, found } from "./civilization";
import { assign, produce } from "./industry";
import { resources, workers } from "./content";
import { deal } from "./diplomacy";
import "./style.css";
import { assemble, brush } from "./assembly";
import { parts, stairsAt } from "./architecture";
import { palette, inspect } from "./palette";
import { appoint, available, enlist, escort, placeWork } from "./company";
import {
  approachFind,
  resolve,
  trade,
  passage,
  relay,
  complete,
  bridge,
} from "./settlement";
import { overview, review } from "./opportunities";
import { field } from "./chapter";
import { key, point, distance } from "./world";

import { recruit, send, equip, surveySelectable } from "./exploration";
import {
  patch,
  quantity,
  clearResource,
  clearingBlock,
  resource,
} from "./ecology";

import { harvest, balance, buildings, difficulties, Point } from "./content";
import {
  build,
  improve,
  valid,
  relocate,
  demolish,
  demolitionBlock,
} from "./construction";
import { amount, price } from "./economy";
import { Input } from "./input";
import { Saves } from "./persistence";
import { buy, capacity, craft } from "./progression";
import { View } from "./render";
import { Simulation } from "./simulation";
import { create, Game } from "./state";
import { button, counters, drawer, hud, menu, title, message } from "./ui";
import {
  hire,
  hiringBlock,
  source,
  train,
  outfit,
  reassign,
  reassignmentBlock,
} from "./workers";
let clearing = false,
  clearSelection = "",
  movingSite = -1;
let method = "",
  ordering = false,
  crossing = false,
  visiting = "",
  panelHTML = "";
// Local menu hints clear as each menu is visited. The journal retains
// unread entries across sessions until the player acknowledges them.
const menuSeen = new Set<string>();
const main = document.querySelector("main")!,
  aside = document.querySelector("aside")!;
const audio = new AudioManager(localStorage);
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
view.gridEnabled = localStorage.getItem("ka.grid") === "on";
function toggleGrid() {
  view.gridEnabled = !view.gridEnabled;
  localStorage.setItem("ka.grid", view.gridEnabled ? "on" : "off");
  dirty = true;
}
const graphics = localStorage.getItem("ka.graphics");
view.quality = graphics === "low" || graphics === "medium" ? graphics : "high";
function notify(text: string) {
  aside.innerHTML = '<div class="float"></div>';
  aside.firstElementChild!.textContent = text;
  clearTimeout(timeout);
  timeout = window.setTimeout(() => (aside.innerHTML = ""), 2000);
}
function reject(text: string) {
  void audio.play("error", 0.55);
  notify(text);
}
function harvestCue(id?: string): Cue {
  return id === "wood" ? "wood" : id === "food" ? "food" : "stone";
}
let footDistance = 0,
  stage = -1,
  earned = new Set<string>();
function achievements(snapshot: ReturnType<typeof overview>, initial = false) {
  const next = stages.indexOf(snapshot.stage);
  const current = new Set(snapshot.earned);
  if (!initial && (next > stage || [...current].some((id) => !earned.has(id))))
    void audio.play("achievement", 0.65);
  stage = initial ? next : Math.max(stage, next);
  earned = initial ? current : new Set([...earned, ...current]);
}
function save() {
  if (!sim) return false;
  lastSave = performance.now();
  try {
    saves.save(slot, sim.s);
    localStorage.setItem("prevale.last", String(slot));
    return true;
  } catch {
    notify("Save failed · Check browser storage");
    return false;
  }
}
function home(picker = false) {
  sim = undefined;
  audio.scene(false);
  paused = false;
  page = placing = "";
  clearing = false;
  clearSelection = "";
  movingSite = -1;
  view.reset();
  main.innerHTML = picker ? menu(saves) : title(saves);
  dirty = true;
}
function start(s: Game) {
  menuSeen.clear();
  const snapshot = overview(s);
  for (const a of snapshot.actions) menuSeen.add(a.action);
  footDistance = 0;
  achievements(snapshot, true);
  sim = new Simulation(s, notify, (event, id, location) => {
    if (event === "unavailable") void audio.play("error", 0.55);
    else if (event === "worker" || event === "workerDeposit") {
      const gain = 0.32 * Math.max(0, 1 - distance(s.hero, location!) / 9);
      void audio.play(
        event === "worker" ? harvestCue(id) : "deposit",
        gain,
        true,
      );
    } else if (event === "harvest") {
      void audio.play(harvestCue(id), 0.8);
      void audio.play("collect", 0.19);
    } else if (event === "deposit") void audio.play("deposit", 0.7);
    else void audio.play(event === "survey" ? "discovery" : "recruit", 0.7);
  });
  audio.scene(true);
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

  const viewState = overview(s);
  achievements(viewState);
  const updates = viewState.fresh.size;
  for (const id of ["build", "crew"]) {
    const items = viewState.actions.filter((a) => a.page === id);
    if (page === id) for (const a of items) menuSeen.add(a.action);
    const button = main.querySelector('[data-id="' + id + '"]');
    const unseen = items.some((a) => !menuSeen.has(a.action));
    if (button)
      button.querySelector("span")!.textContent =
        (id === "build" ? "Build" : "Workers") + (unseen ? " •" : "");
  }
  if (
    [
      "company",
      "book",
      "crew",
      "settlement",
      "build",
      "site",
      "gear",
      "upgrade",
      "inventory",
      "handbook",
    ].includes(page)
  ) {
    const panel = main.querySelector<HTMLElement>(".drawer")!;
    const next = drawer(s, page, viewState, profile);
    if (panelHTML !== next) {
      const top = panel.scrollTop;
      const sections = new Map(
        [...panel.querySelectorAll("details")].map((d) => [
          d.dataset.key,
          d.open,
        ]),
      );
      const focus = panel.contains(document.activeElement)
        ? (document.activeElement as HTMLElement).dataset.id
        : undefined;
      panel.outerHTML = next;
      const replacement = main.querySelector<HTMLElement>(".drawer")!;
      for (const d of replacement.querySelectorAll("details")) {
        if (sections.has(d.dataset.key)) d.open = sections.get(d.dataset.key)!;
      }
      if (focus)
        replacement
          .querySelector<HTMLElement>(`[data-id="${focus}"]`)
          ?.focus({ preventScroll: true });
      replacement.scrollTop = top;
      panelHTML = next;
      bar.removeAttribute("data-cache");
    }
  }
  if (page === "company" || page === "introduction" || page === "gear")
    portraits(main, view.renderer, s);
  const html = counters(s);
  if (bar.getAttribute("data-cache") !== html) {
    refreshRequirements(main, s);
    const packFocused = bar.contains(document.activeElement);
    bar.innerHTML = html;
    if (packFocused)
      bar
        .querySelector<HTMLButtonElement>("button")
        ?.focus({ preventScroll: true });
    bar.setAttribute("data-cache", html);
  }
  const book = main.querySelector('[data-id="book"]');
  if (book)
    book.querySelector("span")!.textContent = updates ? "Journal •" : "Journal";
  if (view.edit) return;
  if (s.stairJourney) {
    hint.textContent = "Walking the stairs…";
    return;
  }
  if (clearing) {
    hint.textContent = clearSelection
      ? "Click the same resource again to permanently clear it · Esc to cancel"
      : "Choose nearby timber, food or stone to clear · Esc to cancel";
    return;
  }
  if (!placing && !ordering && !crossing && !method && stairsAt(s)) {
    hint.textContent = s.storey
      ? "Space · Go downstairs"
      : "Space · Go upstairs";
    return;
  }
  if (s.storey) {
    hint.textContent = "Upper floor · Return to the stairs and press Space";
    return;
  }
  hint.textContent = crossing
    ? "Click surveyed water next to you · Esc to cancel"
    : method && !ordering
      ? "Choose nearby clear surveyed ground · Esc to cancel"
      : ordering
        ? "Amber outlines mark the frontier · Hover to check a tile · Esc to cancel"
        : placing
          ? movingSite >= 0
            ? "Choose a new location · Esc to cancel"
            : "Click to build · Esc to cancel"
          : sim.path.length
            ? "Walking · WASD to take control"
            : sim.target
              ? patch(s, sim.target)!.detail +
                " · " +
                quantity(s, sim.target) +
                " left · " +
                Math.floor(sim.phase * 100) +
                "% · " +
                (sim.ready
                  ? "E or click again · Extra strike"
                  : "Focus " +
                    s.focus +
                    "/" +
                    harvest.focus +
                    " · Walk to stop")
              : amount(s.bag) >= capacity(s)
                ? "Pack full · Walk to a building to unload"
                : !input.follow
                  ? "F · Return to character"
                  : s.effort < 4
                    ? "WASD · Walk     ｜     Click a tree, rock or bush to gather     ｜     Pinch or +/− to zoom · G grid"
                    : "E · Gather · G · Tile grid · Esc · Pause";
}
let previewAt = -Infinity,
  previewCell = "";
function tool(action: string, id = "") {
  if (!sim || !view.edit) return;
  const b = view.edit;
  if (action === "turn") b.turn = (b.turn + 1) % 4;
  if (action === "strip") b.remove = !b.remove;
  if (action === "part" && Object.hasOwn(parts, id)) b.id = id;
  if (action === "layer") {
    b.level = 1 - b.level;
    if (b.level ? parts[b.id].ground : parts[b.id].upper)
      b.id = b.level ? "floor" : "foundation";
  }
  previewCell = "";
  const panel = main.querySelector(".kit");
  const html = palette(sim.s, b);
  if (panel) {
    const y = panel.scrollTop;
    panel.outerHTML = html;
    main.querySelector(".kit")!.scrollTop = y;
  } else main.insertAdjacentHTML("beforeend", html);
}
let profile = "";
function show(name = "", member = "", place = "") {
  profile = member;
  if (paused) last = performance.now();
  view.edit = undefined;
  view.gridTarget = undefined;
  visiting = "";
  crossing = false;
  method = "";
  ordering = false;
  paused = false;
  audio.scene(true);
  page = name;
  placing = "";
  clearing = false;
  clearSelection = "";
  movingSite = -1;
  lastGhost = undefined;
  previewCell = "";
  view.ghost();
  panelHTML = page ? drawer(sim!.s, page, undefined, profile, place) : "";
  main.innerHTML = hud(sim!.s) + panelHTML;
  main
    .querySelector(
      `.bottom [data-id="${["gear", "settlement"].includes(page) ? "upgrade" : page === "introduction" ? "company" : page}"]`,
    )
    ?.setAttribute("aria-pressed", "true");
  update();
  dirty = true;
}
function pause() {
  view.edit = undefined;
  view.gridTarget = undefined;
  visiting = "";
  crossing = false;
  method = "";
  ordering = false;
  paused = true;
  audio.scene(false);
  input.keys.clear();
  view.ghost();
  placing = page = "";
  clearing = false;
  clearSelection = "";
  movingSite = -1;
  main.innerHTML = message(
    "<h2>Paused</h2>" +
      button("close", "Resume") +
      button("save", "Save world", "paper") +
      button("settings", "Settings", "paper") +
      button("exit", "Save and quit", "text"),
    "pause-menu",
  );
  dirty = true;
}
function settings() {
  main.innerHTML = message(
    "<h2>Settings</h2>" +
      button(
        "graphics",
        "Graphics · " +
          { high: "High", medium: "Medium", low: "Low" }[view.quality],
        "paper",
      ) +
      button("fps", "Frame limit · " + fps + " FPS", "paper") +
      button(
        "grid",
        "Tile grid (G) · " + (view.gridEnabled ? "On" : "Off"),
        "paper",
      ) +
      '<div class="audio-settings"><h3>Audio</h3>' +
      volumes
        .map(
          (key) =>
            `<label>${key[0].toUpperCase() + key.slice(1)} <output>${Math.round(audio.settings[key] * 100)}%</output><input type="range" min="0" max="100" value="${Math.round(audio.settings[key] * 100)}" data-volume="${key}"></label>`,
        )
        .join("") +
      button(
        "mute",
        audio.settings.muted ? "Unmute audio" : "Mute audio",
        "paper",
      ) +
      button("credits", "Audio credits", "text") +
      "</div>" +
      button("back", "Back"),
  );
}
function credits() {
  main.innerHTML = message(
    "<h2>Audio credits</h2><p>Music by Scott Buckley (scottbuckley.com.au)</p>" +
      audioTracks
        .map(
          (t) =>
            `<p><a href="https://www.scottbuckley.com.au/library/${t.file}/" target="_blank" rel="noopener noreferrer">${t.title}</a></p>`,
        )
        .join("") +
      '<p><a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p><p>Sound effects by <a href="https://kenney.nl/" target="_blank" rel="noopener noreferrer">Kenney</a> from RPG Audio, Impact Sounds and Interface Sounds · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a></p><p>Wind and water generated by Prevale.</p>' +
      button("settings", "Back to settings"),
  );
}
main.addEventListener("input", (e) => {
  const target = e.target;
  if (!(target instanceof HTMLInputElement) || !target.dataset.volume) return;
  const channel = target.dataset.volume as Volume;
  if (!volumes.includes(channel)) return;
  audio.set(channel, Number(target.value) / 100);
  target.parentElement!.querySelector("output")!.textContent =
    target.value + "%";
});
main.addEventListener("change", (e) => {
  if (
    e.target instanceof HTMLInputElement &&
    e.target.dataset.volume === "effects"
  )
    void audio.play("click", 0.65);
});
const input = new Input(
  view,
  () => !!sim && !paused && !suspended,
  (p) => {
    const s = sim!.s;
    if (s.stairJourney) return;
    if (clearing) {
      const reason = clearingBlock(s, p);
      if (reason) return reject(reason);
      const id = key(p);
      if (clearSelection !== id) {
        clearSelection = id;
        update();
        return;
      }
      if (!clearResource(s, p))
        return reject("This resource cannot be cleared");
      sim!.stop();
      sim!.changed.add(id);
      clearSelection = "";
      save();
      update();
      void audio.play("demolish", 0.75);
      notify("Land cleared");
      return;
    }
    if (view.edit) {
      const reason = assemble(s, view.edit, p);
      if (reason) return reject(reason);
      void audio.play(view.edit.remove ? "demolish" : "build", 0.75);
      sim!.stop();
      sim!.changed.add(key(p));
      previewCell = "";
      save();
      update();
      return;
    }
    if (s.storey) {
      show();
      sim!.select(p);
      return;
    }
    if (ordering) {
      if (!send(s, p, method))
        return reject("Check supplies and choose fog beside reachable land");
      show();
      void audio.play("depart", 0.8);
      notify("Explorer departed");
      save();
      return;
    }
    if (method) {
      if (!placeWork(s, method, p))
        return reject("Choose clear ground beside you and check supplies");
      sim!.changed.add(key(p));
      show();
      save();
      void audio.play("build", 0.65);
      notify("Fieldwork complete");
      return;
    }
    if (crossing) {
      if (!bridge(s, p))
        return reject("Stand beside surveyed water with enough supplies");
      sim!.changed.add(key(p));
      void audio.play("build", 0.75);
      show();
      save();
      return;
    }
    if (placing) {
      if (!valid(s, placing, p, movingSite >= 0 ? movingSite : undefined))
        return reject("Choose clear, explored ground with safe access");
      const moving = movingSite >= 0;
      if (moving ? !relocate(s, movingSite, p) : !build(s, placing, p))
        return reject(
          moving
            ? "Check relocation supplies and choose a new clear position"
            : "Insufficient stored resources",
        );
      show();
      void audio.play("build", 0.85);
      notify(moving ? "Building relocated" : "Construction complete");
      save();
      return;
    }
    visiting = "";
    if (s.finds[key(p)]) return visit(key(p));
    const index = s.sites.findIndex(
      (t) => distance(t, p) < buildings[t.id].radius,
    );
    if (index >= 0) {
      show("site");
      main
        .querySelector('[data-site="' + index + '"]')
        ?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (page) show();
    sim!.select(p);
  },
  (k) => {
    if (!sim) return;
    if (k === "escape") {
      if (
        paused ||
        view.edit ||
        page ||
        placing ||
        ordering ||
        crossing ||
        clearing ||
        method ||
        visiting
      )
        show();
      else pause();
    }
    if (
      paused ||
      (k === " " && document.activeElement instanceof HTMLButtonElement)
    )
      return;
    if (k === "g") {
      toggleGrid();
      return;
    }
    if (view.edit) {
      if (k === "r") tool("turn");
      if (k === "q") tool("layer");
      if (k === "x") tool("strip");
      if (k !== "f") return;
    }
    if (
      k === " " &&
      !placing &&
      !ordering &&
      !method &&
      !crossing &&
      !clearing &&
      sim.climb()
    ) {
      show();
      save();
      return;
    }
    if (k === "f") input.follow = true;
    if (k === "e") {
      visiting = "";
      sim.nearest();
    }
  },
  () =>
    !view.edit && !placing && !ordering && !crossing && !method && !clearing,
);
function visit(id: string) {
  if (!sim) return;
  const path = approachFind(sim.s, id);
  if (!path) return reject("No clear path");
  sim.stop();
  show();
  input.follow = true;
  visiting = id;
  sim.path = path;
}
main.onclick = (e) => {
  const target = (e.target as HTMLElement).closest("button");
  if (!target) return;
  if (target.getAttribute("aria-disabled") === "true")
    return reject("Store the missing goods first");
  const [id, arg, n] = target.dataset.id!.split(":");
  if (
    [
      "worlds",
      "settings",
      "graphics",
      "fps",
      "grid",
      "back",
      "new",
      "create",
      "load",
      "delete",
      "erase",
      "pause",
      "close",
      "focus",
      "company",
      "build",
      "book",
      "inventory",
      "handbook",
      "crew",
      "upgrade",
      "gear",
      "settlement",
      "profile",
      "roster",
      "go",
      "order",
      "technique",
      "place",
      "custom",
      "turn",
      "layer",
      "part",
      "strip",
      "visit",
      "cross",
      "review",
      "credits",
    ].includes(id)
  )
    void audio.play("click", 0.5);
  if (id === "mute") {
    audio.set("muted", !audio.settings.muted);
    return settings();
  }
  if (id === "credits") return credits();
  if (id === "worlds") return home(true);
  if (id === "settings") return settings();
  if (id === "graphics") {
    view.quality = ({ high: "medium", medium: "low", low: "high" } as const)[
      view.quality
    ];
    localStorage.setItem("ka.graphics", view.quality);
    view.resize();
    dirty = true;
    return settings();
  }
  if (id === "grid") {
    toggleGrid();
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
        button("worlds", "Cancel", "text"),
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
        button("worlds", "Keep world") +
        button("erase:" + arg, "Delete permanently", "text danger"),
    );
    return;
  }
  if (id === "erase") {
    saves.remove(+arg);
    return home(true);
  }
  if (!sim) return;
  const s = sim.s;
  if (id === "pause") return pause();
  if (id === "close") return show();
  if (id === "save") {
    if (save()) {
      void audio.play("learn", 0.5);
      notify("World saved");
    }
    return;
  }
  if (id === "exit") {
    if (save()) home(true);
    return;
  }
  if (id === "focus") {
    input.follow = true;
    return show();
  }
  if (
    [
      "company",
      "build",
      "book",
      "inventory",
      "handbook",
      "crew",
      "upgrade",
      "gear",
      "settlement",
    ].includes(id)
  )
    return show(id === page && !target.closest("nav") ? "" : id);
  if (s.stairJourney) return reject("Finish walking the stairs first");
  if (id === "clearLand") {
    if (s.storey) return reject("Go downstairs first");
    show();
    sim.stop();
    clearing = true;
    update();
    return;
  }
  if (id === "relocate") {
    const site = s.sites[+arg];
    if (!site || site.id === "home" || s.storey)
      return reject("Choose another building from ground level");
    show();
    sim.stop();
    movingSite = +arg;
    placing = site.id;
    update();
    return;
  }
  if (id === "demolish") {
    const reason = demolitionBlock(s, +arg);
    if (reason) return reject(reason);
    show(page, "demolish:" + arg);
    main
      .querySelector('[data-site="' + arg + '"]')
      ?.scrollIntoView({ block: "center" });
    return;
  }
  if (id === "cancelDemolish") return show(page);
  if (id === "demolishConfirm") {
    if (profile !== "demolish:" + arg || !demolish(s, +arg))
      return reject("Cannot demolish this building");
    sim.stop();
    show(page);
    save();
    void audio.play("demolish", 0.8);
    notify("Building removed");
    return;
  }
  if (id === "workerProfile" && s.hands[+arg])
    return show("crew", "worker:" + arg);
  if (id === "workerList") return show("crew");
  if (id === "locateWorker" && s.hands[+arg]) {
    input.focusOn(s.hands[+arg]);
    return show();
  }
  if (id === "reassign") {
    const reason = reassignmentBlock(s, +arg, +n);
    if (reason) return reject(reason);
    if (!reassign(s, +arg, +n)) return reject("Cannot reassign worker");
    show("crew", "worker:" + arg);
    save();
    notify("Worker reassigned");
    return;
  }
  if (
    page === "book" &&
    ["undertake", "decree", "signal", "found"].includes(id)
  ) {
    const ok =
      id === "undertake"
        ? advance(s, arg, Number(n), target.dataset.id!.split(":")[3])
        : id === "decree"
          ? decree(s, arg)
          : id === "signal"
            ? light(s, arg, n)
            : found(s, arg);
    if (!ok) return reject("Check location, supplies and progress");
    if (s.watches[arg]) sim.changed.add(s.watches[arg].site);
    if (s.bonds[arg]) sim.changed.add(s.bonds[arg].site);
    if (id === "undertake") update();
    else show("book");
    save();
    void audio.play("learn", 0.7);
    notify(
      id === "found"
        ? "Journey complete · Your world continues"
        : "Journal updated",
    );
    return;
  }
  if (
    id === "journal" &&
    page === "book" &&
    ["options", "projects", "earned"].includes(arg)
  ) {
    const section = main.querySelector<HTMLDetailsElement>(
      '.drawer [data-key="' + arg + '"]',
    );
    if (section) {
      section.open = true;
      section.scrollIntoView({ block: "start" });
      section.querySelector("summary")?.focus({ preventScroll: true });
      void audio.play("click", 0.5);
    }
    return;
  }
  if (id === "review" && page === "book") {
    review(s);
    update();
    save();
    return;
  }
  if (
    (page === "company" || page === "introduction") &&
    id === "profile" &&
    Object.hasOwn(s.company, arg)
  ) {
    show("company", arg);
    main
      .querySelector<HTMLElement>('[data-id="roster"]')
      ?.focus({ preventScroll: true });
    return;
  }
  if (page === "company" && id === "roster") {
    const previous = profile;
    show("company");
    main
      .querySelector<HTMLElement>('[data-id="profile:' + previous + '"]')
      ?.focus();
    return;
  }
  if (id === "go" && page === "book") {
    const action = target.dataset.id!.split(":").slice(2).join(":");
    show(arg, arg === "company" ? action.split(":")[1] : "");
    if (action)
      main
        .querySelector<HTMLElement>('.drawer [data-id="' + action + '"]')
        ?.scrollIntoView({ block: "center" });
    return;
  }
  if (id === "appoint") {
    if (!appoint(s, arg)) return reject("Check trust, location and supplies");
    show("company", arg);
    save();
    void audio.play("learn", 0.7);
    notify("Adviser appointed");
    return;
  }
  if (id === "join" || id === "develop" || id === "host") {
    if (!enlist(s, arg, id)) return reject("Check requirements and supplies");
    show("company", arg);
    save();
    void audio.play(id === "develop" ? "learn" : "recruit", 0.75);
    notify(id !== "develop" ? "Companion recruited" : "Development complete");
    return;
  }
  if (
    s.storey &&
    ["visit", "cross", "order", "place", "technique"].includes(id)
  )
    return reject("Go downstairs first");
  if (id === "technique") {
    const t = available(s, arg);
    if (!t) return;
    if (t.kind === "return") {
      if (!escort(s, arg))
        return reject("Check pack, supplies, location and explorer");
      void audio.play("recruit", 0.55);
      sim.stop();
      input.follow = true;
      show();
      save();
      return;
    }
    show();
    sim.stop();
    method = arg;
    ordering = t.kind === "survey";
    update();
    return;
  }
  if (id === "custom") {
    if (s.storey) return reject("Go downstairs before building");
    show();
    sim.stop();
    view.edit = brush();
    tool("open");
    return;
  }
  if (["turn", "layer", "part", "strip"].includes(id)) return tool(id, arg);
  if (id === "deal") {
    if (!deal(s, arg, n)) return reject("Check the offer and your supplies");
    show("book");
    save();
    void audio.play("learn", 0.65);
    notify("Agreement recorded");
    return;
  }
  if (id === "visit") return visit(arg);
  if (
    id === "deposit" &&
    sim.s.seen.has(arg) &&
    resources[sim.s.plants[arg]]?.tool
  ) {
    show();
    sim.select(point(arg));
    return;
  }
  if (id === "cross") {
    show();
    sim.stop();
    crossing = true;
    return;
  }
  if (id === "relay") {
    if (!relay(s))
      return reject(
        "Load the pack and store " + price(s, field.relay).food + " food first",
      );
    save();
    void audio.play("deposit", 0.75);
    notify("Pack delivered");
    return;
  }
  if (["resolve", "complete", "trade", "bulkTrade", "passage"].includes(id)) {
    const known = new Set(Object.keys(s.company));
    const ok =
      id === "resolve"
        ? resolve(s, arg, n)
        : id === "complete"
          ? complete(s, arg)
          : id === "trade" || id === "bulkTrade"
            ? trade(s, arg, n, id === "bulkTrade" ? field.tradeBatch : 1)
            : passage(s, arg);
    if (!ok) return reject("Check location, requirements and supplies");
    if (id === "resolve") {
      sim.changed.add(arg);
      sim.stop();
    }
    if (id === "passage") {
      sim.stop();
      input.follow = true;
      show();
    } else {
      const discovery = Object.keys(s.company).find((id) => !known.has(id));
      if (discovery) {
        save();
        show("introduction", discovery, arg);
        audio.introduction();
        main
          .querySelector<HTMLButtonElement>(".introduction .primary")
          ?.focus({ preventScroll: true });
        return;
      }
      show("book");
    }
    save();
    void audio.play(
      id === "resolve" ? "discovery" : id === "complete" ? "learn" : "purchase",
      0.65,
    );
    notify("Completed");
    return;
  }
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
  if (id === "hire" && s.sites[+n] && workers[arg]) {
    const block = hiringBlock(s, +n);
    if (block) return reject(block);
    if (!workers[arg].production && !source(s, arg, +n))
      return reject(
        "No reachable " +
          resources[workers[arg].resource].label.toLowerCase() +
          " nearby. Check access or let supplies recover.",
      );
  }
  const success =
    id === "produce" || id === "batch"
      ? produce(s, +arg, n, id === "batch" ? 5 : 1)
      : id === "assign"
        ? assign(s, +arg, n ?? "")
        : id === "craft"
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
    void audio.play(
      id === "buy" || id === "train"
        ? "learn"
        : id === "hire" || id === "scout"
          ? "recruit"
          : id === "improve"
            ? "build"
            : "purchase",
      0.75,
    );
    const scroll = main.querySelector(".drawer")?.scrollTop ?? 0;
    show(page, page === "crew" ? profile : "");
    const panel = main.querySelector(".drawer");
    if (panel) panel.scrollTop = scroll;
    if (id === "craft" || id === "buy")
      panel
        ?.querySelector(
          id === "craft"
            ? `[data-slot="${arg}"] .wearing`
            : `[data-skill="${arg}"] .seal`,
        )
        ?.classList.add("earned");
    notify(
      id === "craft"
        ? "Crafted and equipped"
        : id === "buy"
          ? "Learned"
          : "Completed",
    );
    save();
  } else reject("Check stored goods and capacity");
};
window.onresize = () => {
  view.resize();
  dirty = true;
};
// Visible windows can lose focus without a visibility change. Never count
// inactive time toward a stroke, a delivery, regrowth or an expedition.
let suspended = document.hidden || !document.hasFocus();
function suspend() {
  if (!suspended) save();
  suspended = true;
  audio.setActive(false);
  input.keys.clear();
}
function resume() {
  if (document.hidden || !document.hasFocus()) return;
  last = performance.now();
  suspended = false;
  audio.setActive(true);
}
window.addEventListener("blur", suspend);
window.addEventListener("focus", resume);
window.addEventListener("pagehide", suspend);
window.addEventListener("pageshow", resume);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) suspend();
  else resume();
});
let lastGhost:
  (Point & { id: string; ok: boolean; checked: number }) | undefined;
let surveyHover = "",
  surveyAt = -Infinity,
  surveyOK = false;
let nextFrame = 0,
  last = 0,
  ui = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  if (
    suspended ||
    document.hidden ||
    (paused && !dirty) ||
    (!dirty && now < nextFrame - 0.6)
  )
    return;
  // Carry fractional refresh intervals forward without replaying missed frames.
  const interval = 1000 / (sim ? fps : 30);
  nextFrame =
    (dirty || now - nextFrame >= interval ? now : nextFrame) + interval;
  const dt = Math.max(0, Math.min((now - last) / 1000, 0.09));
  last = now;
  if (sim && !paused) {
    const dir = input.direction(dt);
    if (dir.x || dir.z) visiting = "";
    sim.s.played += dt;
    const before = { ...sim.s.hero };
    const climbing = !!sim.s.stairJourney;
    sim.tick(dt, dir);
    if (climbing && !sim.s.stairJourney) {
      save();
      update();
    }
    if (sim.moving) {
      footDistance += distance(before, sim.s.hero);
      if (footDistance >= 0.65) {
        footDistance %= 0.65;
        void audio.play(sim.s.storey ? "floor" : "step", 0.38);
      }
    } else footDistance = 0;
    if (visiting && !sim.path.length) {
      if (distance(sim.s.hero, point(visiting)) <= field.reach) show("book");
      visiting = "";
    }

    input.updateCamera(dt, sim.s.hero, before);
    if (now - ui > 100) {
      update();
      ui = now;
      const hero = sim.s.hero;
      let water = 0;
      disk(hero, 4, (x, z) => {
        if (sim!.s.seen.has(key({ x, z })) && tile(sim!.s.seed, x, z).water)
          water = Math.max(water, 1 - distance(hero, { x, z }) / 5);
      });
      audio.scene(true, water);
    }
    if (now - lastSave > balance.autosave) save();
  }
  view.gridMode =
    sim && !paused
      ? ordering
        ? "survey"
        : view.edit || placing || crossing || method || clearing
          ? "build"
          : ""
      : "";
  const overMap = view.renderer.domElement.matches(":hover");
  if (!view.gridMode || !overMap) view.gridTarget = undefined;
  if (!ordering || !overMap) surveyHover = "";
  if (sim && !paused && ordering && overMap) {
    const p = point(key(view.pick(input.pointer.x, input.pointer.y)));
    const id = key(p);
    if (surveyHover !== id || now - surveyAt > 180) {
      surveyHover = id;
      surveyAt = now;
      surveyOK = surveySelectable(sim.s, p, method);
    }
    view.gridTarget = { p, ok: surveyOK };
    main.querySelector(".hint")!.textContent = surveyOK
      ? "Click highlighted tile to send the explorer · Further discoveries depend on the survey"
      : "Choose fog beside reachable land and check supplies · Esc to cancel";
  }
  if (view.edit && sim && !paused && !overMap) {
    if (previewCell || now - previewAt > 180) {
      previewAt = now;
      view.ghost();
      previewCell = "";
      main.querySelector(".hint")!.textContent =
        "Aim at a tile · R rotate · Q change floor · X dismantle · Esc finish";
    }
  } else if (view.edit && sim && !paused) {
    const p = view.pick(input.pointer.x, input.pointer.y);
    if (previewCell !== key(p) || now - previewAt > 180) {
      previewCell = key(p);
      previewAt = now;
      const result = inspect(sim.s, view.edit, p);
      view.partGhost(p, view.edit, result.ok);
      view.gridTarget = { p, ok: result.ok };
      main.querySelector(".hint")!.innerHTML = result.html;
    }
  }
  if (placing && sim && !paused && overMap) {
    const p = view.pick(input.pointer.x, input.pointer.y);
    if (
      !lastGhost ||
      lastGhost.id !== placing ||
      key(lastGhost) !== key(p) ||
      Math.hypot(lastGhost.x - p.x, lastGhost.z - p.z) > 0.02 ||
      now - lastGhost.checked > 200
    ) {
      const ok = valid(
        sim.s,
        placing,
        p,
        movingSite >= 0 ? movingSite : undefined,
      );
      if (
        !lastGhost ||
        lastGhost.id !== placing ||
        lastGhost.ok !== ok ||
        distance(lastGhost, p) > 0.02
      )
        view.ghost(
          placing,
          p,
          ok,
          movingSite >= 0 ? sim.s.sites[movingSite].level : 1,
        );
      view.gridTarget = { p, ok };
      lastGhost = { ...p, id: placing, ok, checked: now };
    }
  } else {
    if (lastGhost && placing) view.ghost();
    lastGhost = undefined;
  }
  if (clearing && sim && !paused && overMap) {
    const p = point(key(view.pick(input.pointer.x, input.pointer.y)));
    if (previewCell !== key(p) || now - previewAt > 180) {
      previewCell = key(p);
      previewAt = now;
      const reason = clearingBlock(sim.s, p);
      view.gridTarget = { p, ok: !reason };
      main.querySelector(".hint")!.textContent =
        reason ||
        (clearSelection === key(p)
          ? "Click again to permanently clear " +
            resources[resource(sim.s, p)].label +
            " · No salvage"
          : "Click to select " +
            resources[resource(sim.s, p)].label +
            " for clearing");
    }
  }
  view.draw(now / 1000);
  dirty = false;
}
home();
requestAnimationFrame(frame);
