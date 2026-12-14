import { balance as b, biomes, Point } from "./content";
export const distance = (a: Point, c: Point) =>
  Math.hypot(a.x - c.x, a.z - c.z);
export const key = ({ x, z }: Point) => Math.round(x) + "," + Math.round(z);
export const point = (id: string) => {
  const [x, z] = id.split(",").map(Number);
  return { x, z };
};
export function hash(seed: number, x: number, z: number) {
  let n = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + seed) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function tile(seed: number, x: number, z: number) {
  const rand = hash(seed, x, z),
    d = Math.hypot(x, z);
  const river =
    Math.sin(x * 0.24 + (seed % 6)) * 1.35 + 7 + Math.sin(x * 0.07) * 3;
  const water = Math.abs(z - river) < 1.85 && d > 4.5;
  const biome =
    biomes[
      Math.cos(x * 0.32 + (seed % 10)) + Math.sin(z * 0.28) > 1 && d > 6
        ? "grove"
        : "meadow"
    ];
  const colors = biome.colors;
  let node =
    rand < biome.density && d > 2.6 && !water
      ? hash(seed + 95, x, z) < 0.55
        ? "wood"
        : hash(seed + 52, x, z) < 0.53
          ? "stone"
          : "food"
      : "";
  if (Math.hypot(Math.abs(x) - 4, z + 2) <= 2.3) node = "";
  if (d < 4.2)
    node =
      (
        {
          "-3,1": "wood",
          "3,1": "stone",
          "1,3": "food",
          "-2,-3": "wood",
        } as Record<string, string>
      )[x + "," + z] || "";
  return { water, node, rand, color: colors[Math.floor(rand * colors.length)] };
}
export function disk(p: Point, r: number, fn: (x: number, z: number) => void) {
  for (let x = Math.ceil(p.x - r); x <= p.x + r; x++)
    for (let z = Math.ceil(p.z - r); z <= p.z + r; z++)
      if (distance({ x, z }, p) <= r) fn(x, z);
}
export const chunk = (n: number) => Math.floor(n / b.chunk);
