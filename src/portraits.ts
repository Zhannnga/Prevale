import * as T from "three";
import { Batch, dispose, toolModel, heroPackModel } from "./art";
import { companions } from "./frontier";
import type { Game } from "./state";

const cache = new Map<string, string>();
// Draw a discovered model once per costume using the world's WebGL context.
function render(renderer: T.WebGLRenderer, model: T.Group, gear = false) {
  const scene = new T.Scene();
  if (!gear) scene.background = new T.Color(0x426258);
  const light = new T.DirectionalLight(0xffecd1, 2.4);
  light.position.set(-2, 4, 3);
  scene.add(model, light, new T.HemisphereLight(0xfff9ef, 0xffdaad, 1.85));
  const camera = new T.OrthographicCamera(-0.55, 0.55, 0.55, -0.55, 0.1, 10);
  camera.position.set(1, 1.34, 3);
  camera.lookAt(0, 0.76, 0);
  if (gear) {
    const box = new T.Box3().setFromObject(model, true);
    const middle = box.getCenter(new T.Vector3());
    const size = box.getSize(new T.Vector3());
    const span = Math.max(size.x, size.y, size.z) * 0.61;
    camera.position.copy(middle).add(new T.Vector3(1, 1, 3));
    camera.lookAt(middle);
    camera.zoom = 0.55 / span;
    camera.updateProjectionMatrix();
  }
  const size = gear ? 112 : 192;
  const target = new T.WebGLRenderTarget(size, size, {
    colorSpace: T.SRGBColorSpace,
    samples: 4,
  });
  const previous = renderer.getRenderTarget();
  const bytes = new Uint8Array(size * size * 4);
  const alpha = renderer.getClearAlpha();
  try {
    if (gear) renderer.setClearAlpha(0);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, size, size, bytes);
  } finally {
    renderer.setClearAlpha(alpha);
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
    if (!cache.has(key)) {
      const batch = new Batch();
      batch.companion(companions[id], master, id);
      cache.set(key, render(renderer, batch.finish()));
    }
    img.src = cache.get(key)!;
  }
  for (const img of root.querySelectorAll<HTMLImageElement>(
    "img[data-model]:not([src])",
  )) {
    const slot = img.dataset.model!,
      tier = Number(img.dataset.tier),
      key = slot + "/" + tier;
    if (!cache.has(key)) {
      const model =
        slot === "pack" ? heroPackModel(tier) : toolModel(slot, tier);
      if (slot === "pack") model.rotation.y = Math.PI;
      else {
        model.rotation.set(-Math.PI / 2, 0, -0.58, "ZXY");
        model.rotateZ(1.18);
      }
      cache.set(key, render(renderer, model, true));
    }
    img.src = cache.get(key)!;
  }
}
