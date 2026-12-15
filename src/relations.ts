import { companions } from "./frontier";
import type { Game } from "./state";

type Counsel = (typeof companions)[string]["counsel"];
export function contribute(s: Game, task: Counsel["service"], amount: number) {
  for (const [id, m] of Object.entries(s.company)) {
    const { service, target } = companions[id].counsel;
    if (m.recruited && service === task)
      m.service = Math.min(target, (m.service ?? 0) + amount);
  }
}
export function trusted(s: Game, id: string) {
  const m = s.company[id],
    c = companions[id];
  return !!(c && m?.developed && (m.service ?? 0) >= c.counsel.target);
}
export function policy(s: Game, name: Counsel["policy"]) {
  return trusted(s, s.adviser) && companions[s.adviser].counsel.policy === name;
}
