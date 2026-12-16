import { companions } from "./frontier";
import type { Game } from "./state";

type Counsel = NonNullable<(typeof companions)[string]["counsel"]>;
export function contribute(s: Game, task: Counsel["service"], amount: number) {
  for (const [id, m] of Object.entries(s.company)) {
    const counsel = companions[id].counsel;
    if (!counsel) continue;
    const { service, target } = counsel;
    if (m.recruited && service === task)
      m.service = Math.min(target, (m.service ?? 0) + amount);
  }
}
export function trusted(s: Game, id: string) {
  const m = s.company[id],
    c = companions[id]?.counsel;
  return !!(c && m?.developed && (m.service ?? 0) >= c.target);
}
export function policy(s: Game, name: Counsel["policy"]) {
  return (
    trusted(s, s.adviser) && companions[s.adviser].counsel?.policy === name
  );
}
