import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1152, height: 720 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("requestfailed", (r) => {
    if (
      /\.(ogg|mp3)$/.test(r.url()) &&
      r.failure()?.errorText !== "net::ERR_ABORTED"
    )
      errors.push(r.url());
  });
  await p.addInitScript(() => {
    const NativeAudio = window.Audio,
      NativeContext = window.AudioContext;
    window.audioProbe = {
      players: [],
      contexts: [],
      effects: 0,
      output: null,
      master: null,
    };
    window.Audio = class extends NativeAudio {
      constructor(...args) {
        super(...args);
        window.audioProbe.players.push(this);
      }
    };
    window.AudioContext = class extends NativeContext {
      constructor(...args) {
        super(...args);
        window.audioProbe.contexts.push(this);
      }
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (!this.loop && this.buffer) window.audioProbe.effects++;
      return start.apply(this, args);
    };
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (target, ...args) {
      const result = connect.apply(this, [target, ...args]);
      if (target instanceof AudioDestinationNode && this instanceof GainNode) {
        window.audioProbe.master = this;
        const analyser = this.context.createAnalyser();
        connect.call(this, analyser);
        window.audioProbe.output = analyser;
      }
      return result;
    };
  });
  const click = (id) => p.locator('[data-id="' + id + '"]').click();
  await p.clock.install();
  await p.goto("http://127.0.0.1:5173");
  assert.equal(await p.evaluate(() => audioProbe.contexts.length), 0);
  await click("settings");
  await p.waitForFunction(
    () =>
      audioProbe.players[0]?.currentTime > 1 &&
      audioProbe.contexts[0].state === "running",
  );
  await p.waitForFunction(() => {
    const a = audioProbe.output;
    if (!a) return false;
    const samples = new Float32Array(a.fftSize);
    a.getFloatTimeDomainData(samples);
    return samples.some((v) => Math.abs(v) > 0.002);
  });
  const first = await p.evaluate(() => audioProbe.players[0].src);
  const effectStart = await p.evaluate(() => audioProbe.effects);
  await click("fps");
  await p.waitForTimeout(200);
  await click("fps");
  await p.waitForFunction((n) => audioProbe.effects >= n + 2, effectStart);
  await p.locator('input[data-volume="master"]').fill("35");
  await p.locator('input[data-volume="music"]').fill("51");
  await p.locator('input[data-volume="effects"]').fill("60");
  await p.locator('input[data-volume="ambience"]').fill("20");
  await p.waitForFunction(
    () => Math.abs(audioProbe.master.gain.value - 0.35) < 0.015,
  );
  await click("mute");
  await p.waitForFunction(
    () => audioProbe.players[0].paused && audioProbe.master.gain.value < 0.01,
  );
  await click("mute");
  await p.waitForFunction(() => !audioProbe.players[0].paused);
  await click("credits");
  for (const title of ["Elementary", "Life Is", "Childhood", "Sleep"])
    assert(await p.getByText(title, { exact: true }).isVisible());
  assert(
    await p.getByText("Music by Scott Buckley", { exact: false }).isVisible(),
  );
  await click("settings");
  await click("back");
  await click("worlds");
  await click("new:1");
  await click("create:standard");
  await click("book");
  await click("close");
  assert.equal(await p.evaluate(() => audioProbe.players[0].src), first);
  await p.waitForTimeout(350);
  const impacts = await p.evaluate(() => audioProbe.effects);
  await p.keyboard.press("e");
  await p.waitForFunction((n) => audioProbe.effects >= n + 4, impacts, {
    timeout: 15000,
  });
  const footsteps = await p.evaluate(() => audioProbe.effects);
  await p.keyboard.down("d");
  await p.waitForFunction((n) => audioProbe.effects > n, footsteps, {
    timeout: 8000,
  });
  await p.keyboard.up("d");
  console.log("Repeated gathering and footsteps played.");
  // Seek to real media completion. Advance the browser clock to exercise
  // the long active-time silence without waiting minutes in each test.
  const tracks = new Set([first]);
  for (let i = 0; i < 4; i++) {
    const previous = await p.evaluate(() => {
      const a = audioProbe.players[0];
      a.currentTime = a.duration - 0.25;
      return a.src;
    });
    await p.waitForFunction(() => audioProbe.players[0].ended);
    await p.clock.fastForward(58000);
    assert.equal(await p.evaluate(() => audioProbe.players[0].src), previous);
    assert(await p.evaluate(() => audioProbe.players[0].ended));
    await p.clock.fastForward(123000);
    await p.waitForFunction(
      (src) =>
        audioProbe.players[0].src !== src &&
        audioProbe.players[0].currentTime > 0.15,
      previous,
      { timeout: 15000 },
    );
    const currentTrack = await p.evaluate(() => audioProbe.players[0].src);
    if (i < 3) assert(!tracks.has(currentTrack));
    tracks.add(currentTrack);
  }
  assert.equal(tracks.size, 4);
  assert.deepEqual(
    [...tracks].map((url) => new URL(url).pathname.split("/").pop()).sort(),
    ["childhood.mp3", "elementary.mp3", "life-is.mp3", "sleep.mp3"],
  );
  const current = await p.evaluate(() => audioProbe.players[0].currentTime);
  await p.evaluate(() => dispatchEvent(new Event("blur")));
  await p.waitForFunction(
    () =>
      audioProbe.players[0].paused &&
      audioProbe.contexts[0].state === "suspended",
  );
  await p.waitForTimeout(400);
  assert(
    Math.abs(
      (await p.evaluate(() => audioProbe.players[0].currentTime)) - current,
    ) < 0.5,
  );
  await p.evaluate(() => dispatchEvent(new Event("focus")));
  await p.waitForFunction(
    () =>
      !audioProbe.players[0].paused &&
      audioProbe.contexts[0].state === "running",
  );
  await p.reload();
  assert.deepEqual(
    await p.evaluate(() => JSON.parse(localStorage["prevale.audio"])),
    { master: 0.35, music: 0.51, effects: 0.6, ambience: 0.2, muted: false },
  );
  assert.deepEqual(errors, []);
  console.log(
    "Audio output, effects, four persistent volumes, mute, four tracks, 60–180-second intervals, continuity and suspension passed.",
  );
} finally {
  await browser.close();
}
