import { disk, key } from "./world";
import { balance, Point } from "./content";
export function reveal(seen: Set<string>, p: Point) {
  disk(p, balance.sight, (x, z) => seen.add(key({ x, z })));
}
