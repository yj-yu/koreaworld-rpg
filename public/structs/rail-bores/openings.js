// What structs/tunnels.js needs to let people into a tube: its floor, and the ground to take away in front of the hill.
import { place } from './axis.js';
import { ROOM } from './cutting.js';
const FLOOR = .24, STEP = 6, SILL = -1.2;

export function openingOf(bore) {
  const { t, P, D, L, y, cover } = bore, Y = D.map(s => y(s) + FLOOR), cuts = [];
  for (const e of [0, 1]) {
    if (cover[e] < 0) continue;
    const end = Math.min(L, cover[e] + 1), line = [], floor = [];
    for (let s = SILL; ; s = Math.min(end, s + STEP)) {
      const q = e ? L - s : s, p = place(P, D, q); // place() runs on past an end, over the joint with the cutting
      line.push([p.x, p.z]); floor.push(y(q) + FLOOR);
      if (s >= end) break;
    }
    cuts.push([line, floor, t.w]);
    const C = bore.cuttings?.[e];
    if (C) cuts.push([C.map(p => [p[0], p[1]]), C.map(p => p[2] - .1), t.w + 2 * ROOM - .6]);
  }
  return { id: t.id, nm: t.nm, w: t.w, P, Y, cuts, sig: [Y[0], Y.at(-1), ...cover, ...(bore.cuttings || []).map(C => C ? C.length + C.at(-1)[2] : 0)].map(v => v.toFixed(1)).join() };
}
