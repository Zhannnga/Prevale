import { difficulties, Goods, resources } from "./content";
import { Game } from "./state";
export const amount = (g: Goods) => Object.values(g).reduce((a, b) => a + b, 0);
export const price = (s: Game, p: Goods) =>
  Object.fromEntries(
    Object.entries(p).map(([id, n]) => [
      id,
      // A prepared lot always feeds one batch. Difficulty already scales its
      // quarry supplies and fuel, then the cost of the finished project.
      resources[id]?.fixedLot
        ? n
        : Math.ceil(n * difficulties[s.difficulty].cost),
    ]),
  );
export function add(g: Goods, id: string, n: number) {
  g[id] = (g[id] || 0) + n;
}
export function spend(s: Game, p: Goods) {
  const cost = Object.entries(price(s, p));
  if (cost.some(([id, n]) => !(s.stock[id] >= n))) return false;
  for (const [id, n] of cost) add(s.stock, id, -n);
  return true;
}
