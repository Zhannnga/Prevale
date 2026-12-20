// Presentation-only audio. Simulation callbacks never depend on playback.
const files = import.meta.glob<string>("./audio-assets/sfx/*.ogg", {
  eager: true,
  query: "?url",
  import: "default",
});
const music = import.meta.glob<string>("./audio-assets/music/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});
const effects = {
  wood: ["chop", "impactWood_medium_000", "impactWood_medium_001"],
  stone: ["impactMining_000", "impactMining_001", "impactMining_002"],
  food: ["cloth1", "cloth2"],
  step: ["footstep_grass_000", "footstep_grass_001", "footstep_grass_002"],
  floor: ["footstep_wood_000", "footstep_wood_001"],
  collect: ["pluck_001", "pluck_002"],
  deposit: ["dropLeather", "handleCoins2"],
  build: ["impactPlank_medium_000", "impactPlank_medium_001"],
  demolish: ["impactWood_medium_002", "impactPlank_medium_001"],
  purchase: ["handleCoins", "handleCoins2"],
  learn: ["confirmation_001", "confirmation_002"],
  recruit: ["confirmation_002", "bookOpen"],
  depart: ["bookOpen"],
  discovery: ["confirmation_001"],
  achievement: ["impactBell_heavy_000"],
  click: ["click_001", "click_002"],
  error: ["error_001", "error_002"],
} satisfies Record<string, string[]>;
export type Cue = keyof typeof effects;
export type Volume = "master" | "music" | "effects" | "ambience";
export const volumes: Volume[] = ["master", "music", "effects", "ambience"];
const defaults = {
  master: 0.8,
  music: 0.42,
  effects: 0.65,
  ambience: 0.25,
  muted: false,
};
export const audioTracks = [
  { title: "Elementary", file: "elementary" },
  { title: "Life Is", file: "life-is" },
  { title: "Childhood", file: "childhood" },
  { title: "Sleep", file: "sleep" },
];
export class AudioManager {
  settings = { ...defaults };
  private context?: AudioContext;
  private master?: GainNode;
  private buses?: Record<Exclude<Volume, "master">, GainNode>;
  private player?: HTMLAudioElement;
  private fade?: GainNode;
  private wind?: GainNode;
  private river?: GainNode;
  private buffers = new Map<string, Promise<AudioBuffer | undefined>>();
  private recent = new Map<string, number>();
  private voices = 0;
  private active = !document.hidden && document.hasFocus();
  private world = false;
  private water = 0;
  private queue: string[] = [];
  private previous = "";
  private gap = 0;
  private last = performance.now();
  private starting = false;
  private duckUntil = 0;

  constructor(private storage: Storage) {
    try {
      const stored = JSON.parse(storage.getItem("prevale.audio") ?? "{}");
      for (const key of volumes)
        if (typeof stored[key] === "number" && Number.isFinite(stored[key]))
          this.settings[key] = Math.min(1, Math.max(0, stored[key]));
      this.settings.muted = stored.muted === true;
    } catch {
      /* use defaults */
    }
    document.addEventListener("pointerdown", () => void this.unlock(), {
      capture: true,
    });
    document.addEventListener("keydown", () => void this.unlock(), {
      capture: true,
    });
    window.setInterval(() => this.update(), 200);
  }
  set(key: Volume | "muted", value: number | boolean) {
    if (key === "muted") this.settings.muted = Boolean(value);
    else if (typeof value === "number" && Number.isFinite(value))
      this.settings[key] = Math.min(1, Math.max(0, value));
    try {
      this.storage.setItem("prevale.audio", JSON.stringify(this.settings));
    } catch {
      /* session only */
    }
    this.mix();
    this.update();
  }
  private mix() {
    if (!this.context || !this.master || !this.buses) return;
    const time = this.context.currentTime;
    this.master.gain.setTargetAtTime(
      this.settings.muted ? 0 : this.settings.master,
      time,
      0.035,
    );
    for (const channel of ["music", "effects", "ambience"] as const)
      this.buses[channel].gain.setTargetAtTime(
        this.settings[channel],
        time,
        0.04,
      );
  }
  private async unlock() {
    if (!this.active || this.starting) return;
    this.starting = true;
    try {
      if (!this.context) {
        const c = (this.context = new AudioContext());
        this.master = c.createGain();
        this.master.connect(c.destination);
        this.buses = {
          music: c.createGain(),
          effects: c.createGain(),
          ambience: c.createGain(),
        };
        for (const bus of Object.values(this.buses)) bus.connect(this.master);
        this.player = new Audio();
        this.player.preload = "metadata";
        this.fade = c.createGain();
        this.fade.gain.value = 0;
        c.createMediaElementSource(this.player)
          .connect(this.fade)
          .connect(this.buses.music);
        this.player.addEventListener("ended", () => {
          this.gap = 60 + Math.random() * 120;
          this.last = performance.now();
        });
        this.player.addEventListener("error", () => {
          this.gap = 8;
        });
        this.ambience();
        this.mix();
        // Only short effects are decoded. Music streams one track at a time.
        for (const name of new Set(Object.values(effects).flat()))
          void this.buffer(name);
      }
      await this.context.resume();
      if (!this.active) {
        void this.context.suspend();
        return;
      }
      this.update();
    } catch {
      /* browser may require another gesture */
    } finally {
      this.starting = false;
    }
  }
  private buffer(name: string) {
    const url = files["./audio-assets/sfx/" + name + ".ogg"];
    if (!this.buffers.has(name))
      this.buffers.set(
        name,
        fetch(url)
          .then((r) => {
            if (!r.ok) throw Error("Audio unavailable");
            return r.arrayBuffer();
          })
          .then((data) => this.context!.decodeAudioData(data))
          .catch(() => undefined),
      );
    return this.buffers.get(name)!;
  }
  async play(cue: Cue, volume = 1, worker = false) {
    const c = this.context;
    if (
      !c ||
      c.state !== "running" ||
      !this.active ||
      this.settings.muted ||
      !this.settings.effects ||
      !this.settings.master
    )
      return;
    const now = performance.now(),
      key = worker ? "worker" : cue;
    const cooldown = worker
      ? 340
      : cue === "step" || cue === "floor"
        ? 125
        : 85;
    if (
      this.voices >= 8 ||
      now - (this.recent.get(key) ?? -Infinity) < cooldown ||
      volume < 0.025
    )
      return;
    this.recent.set(key, now);
    const variants = effects[cue];
    this.voices++;
    const buffer = await this.buffer(
      variants[Math.floor(Math.random() * variants.length)],
    );
    if (
      !buffer ||
      !this.active ||
      c.state !== "running" ||
      performance.now() - now > 450
    ) {
      this.voices--;
      return;
    }
    const source = c.createBufferSource(),
      gain = c.createGain();
    source.buffer = buffer;
    source.playbackRate.value = 0.92 + Math.random() * 0.16;
    gain.gain.value = volume * (0.82 + Math.random() * 0.18);
    source.connect(gain).connect(this.buses!.effects);
    source.onended = () => {
      this.voices--;
      source.disconnect();
      gain.disconnect();
    };
    source.start();
  }
  introduction() {
    const c = this.context;
    if (
      !c ||
      c.state !== "running" ||
      !this.active ||
      this.settings.muted ||
      !this.settings.effects ||
      !this.settings.master
    )
      return;
    this.duckUntil = c.currentTime + 1.8;
    // A short original plucked phrase shares the sound-effects bus.
    [392, 493.88, 587.33, 783.99].forEach((frequency, index) => {
      const note = c.createOscillator(),
        gain = c.createGain();
      const start = c.currentTime + 0.12 + index * 0.18;
      note.type = "triangle";
      note.frequency.value = frequency;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.1, start + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);
      note.connect(gain).connect(this.buses!.effects);
      note.onended = () => {
        note.disconnect();
        gain.disconnect();
      };
      note.start(start);
      note.stop(start + 0.38);
    });
  }
  setActive(active: boolean) {
    this.active = active;
    this.last = performance.now();
    if (!active) {
      this.player?.pause();
      void this.context?.suspend().catch(() => {});
    } else if (this.context) void this.unlock();
  }
  scene(inWorld: boolean, water = 0) {
    this.world = inWorld;
    this.water = water;
  }
  private ambience() {
    const c = this.context!;
    const buffer = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
    const data = buffer.getChannelData(0);
    let noise = 0;
    for (let i = 0; i < data.length; i++) {
      noise = 0.86 * noise + 0.14 * (Math.random() * 2 - 1);
      data[i] = noise;
    }
    // Smooth the loop boundary and filter two quiet layers from original noise.
    for (let i = 0; i < 256; i++) data[i] *= i / 256;
    for (let i = 0; i < 256; i++) data[data.length - 1 - i] *= i / 256;
    const layer = (frequency: number) => {
      const src = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        gain = c.createGain();
      src.buffer = buffer;
      src.loop = true;
      filter.type = "lowpass";
      filter.frequency.value = frequency;
      gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(this.buses!.ambience);
      src.start();
      return gain;
    };
    this.wind = layer(450);
    this.river = layer(1250);
  }
  private next() {
    if (!this.queue.length) {
      this.queue = audioTracks.map((t) => t.file);
      for (let i = this.queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]];
      }
      if (this.queue[0] === this.previous && this.queue.length > 1)
        [this.queue[0], this.queue[1]] = [this.queue[1], this.queue[0]];
    }
    const track = this.queue.shift()!;
    this.previous = track;
    this.player!.src = music["./audio-assets/music/" + track + ".mp3"];
    this.fade!.gain.value = 0;
    void this.player!.play().catch(() => {});
  }
  private update() {
    const now = performance.now(),
      dt = Math.max(0, (now - this.last) / 1000);
    this.last = now;
    const c = this.context,
      p = this.player;
    if (!this.active || !c || c.state !== "running" || !p) return;
    const t = c.currentTime;
    this.wind!.gain.setTargetAtTime(this.world ? 0.17 : 0, t, 0.8);
    this.river!.gain.setTargetAtTime(
      this.world ? this.water * 0.23 : 0,
      t,
      0.8,
    );
    if (this.settings.muted || !this.settings.master || !this.settings.music) {
      p.pause();
      return;
    }
    if (this.gap > 0) {
      this.gap = Math.max(0, this.gap - dt);
      if (this.gap > 0) return;
    }
    if (!p.src || p.ended || p.error) this.next();
    else if (p.paused) void p.play().catch(() => {});
    const remaining = Number.isFinite(p.duration)
      ? p.duration - p.currentTime
      : 3;
    this.fade!.gain.setTargetAtTime(
      Math.max(0, Math.min(1, p.currentTime / 2, remaining / 2)) *
        (t < this.duckUntil ? 0.22 : 1),
      t,
      0.12,
    );
  }
}
