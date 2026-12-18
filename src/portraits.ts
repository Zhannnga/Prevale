import * as T from "three";
import { Batch, dispose } from "./art";
import { companions } from "./frontier";
import type { Game } from "./state";

const cache = new Map<string, string>();
// Draw a discovered model once per costume using the world's WebGL context.
function render(renderer: T.WebGLRenderer, id: string, master: boolean) {
  const batch = new Batch();
  batch.companion(companions[id], master);
  const scene = new T.Scene(),
    model = batch.finish();
  scene.background = new T.Color(0x31564c);
  const light = new T.DirectionalLight(0xffecd1, 2.4);
  light.position.set(-2, 4, 3);
  scene.add(model, light, new T.HemisphereLight(0xfff9ef, 0xffdaad, 1.85));
  const camera = new T.OrthographicCamera(-0.55, 0.55, 0.55, -0.55, 0.1, 10);
  camera.position.set(1, 1.34, 3);
  camera.lookAt(0, 0.76, 0);
  const size = 192;
  const target = new T.WebGLRenderTarget(size, size, {
    colorSpace: T.SRGBColorSpace,
    samples: 4,
  });
  const previous = renderer.getRenderTarget();
  const bytes = new Uint8Array(size * size * 4);
  try {
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, size, size, bytes);
  } finally {
    renderer.setRenderTarget(previous);
    target.dispose();
    dispose(model);
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!,
    image = ctx.createImageData(size, size);
  const row = size * 4;
  for (let y = 0; y < size; y++)
    image.data.set(
      bytes.subarray(y * row, (y + 1) * row),
      (size - 1 - y) * row,
    );
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}
export function portraits(
  root: HTMLElement,
  renderer: T.WebGLRenderer,
  s: Game,
) {
  for (const img of root.querySelectorAll<HTMLImageElement>(
    "img[data-portrait]:not([src])",
  )) {
    const id = img.dataset.portrait!,
      master = s.company[id].developed,
      key = id + ":" + master;
    if (!cache.has(key)) cache.set(key, render(renderer, id, master));
    img.src = cache.get(key)!;
  }
}
