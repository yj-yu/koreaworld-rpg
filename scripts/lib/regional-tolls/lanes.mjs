// Toll lanes of the survey: every way through a booth line as one line, with the place of its booth.
// A2 linktype 2 is a Hi-Pass lane, 3 a lane with a booth or ticket machine. A1 nodetype 9 marks the booth: the lane is cut there.
import { at, dist, lengthOf } from './plane.mjs';

export const HIPASS = '2', STAFFED = '3', BOOTH = '9';
export const isTollLane = p => p.linktype === HIPASS || p.linktype === STAFFED;
const node = p => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10);

// links: [{ p, P }], booths: [[x, z]]. Returns [{ P, s, x, z, ux, uz, hipass, rank, marked }]: s = running length of the booth on P,
// marked = the survey has the booth itself (otherwise s is null until its neighbours say where the booth line runs).
export function tollLanes(links, booths) {
  const seen = new Set(), all = [];
  for (const l of links) { const k = node(l.P[0]) + '>' + node(l.P.at(-1)); if (!seen.has(k)) { seen.add(k); all.push(l); } }
  const marks = new Set(booths.map(node)), out = new Map(), into = new Map(), put = (m, k, l) => (m.get(k) || m.set(k, []).get(k)).push(l);
  for (const l of all) { put(out, node(l.P[0]), l); put(into, node(l.P.at(-1)), l); }
  // The straightest neighbour at a node: lanes split and join within the toll section.
  const best = (list, l, end) => {
    if (!list?.length) return null;
    const u = at(l.P, end ? lengthOf(l.P) : 0); let b = null, bc = .8;
    for (const q of list) { const w = at(q.P, end ? 0 : lengthOf(q.P)), c = u[2] * w[2] + u[3] * w[3]; if (c > bc) { bc = c; b = q; } }
    return b;
  };
  const used = new Set(), lanes = [];
  const grow = l => {
    const chain = [l]; used.add(l);
    for (let q = best(into.get(node(l.P[0])), l, false); q && !chain.includes(q); q = best(into.get(node(q.P[0])), q, false)) { chain.unshift(q); used.add(q); }
    for (let q = best(out.get(node(l.P.at(-1))), l, true); q && !chain.includes(q); q = best(out.get(node(q.P.at(-1))), q, true)) { chain.push(q); used.add(q); }
    const P = [...chain[0].P]; let s = null, gate = null, run = lengthOf(P), most = [0, chain[0]];
    for (let i = 0; i < chain.length; i++) {
      const len = lengthOf(chain[i].P); if (len > most[0]) most = [len, chain[i]];
      if (!i) continue;
      if (s === null && marks.has(node(chain[i].P[0]))) { s = run; gate = chain[i - 1]; }
      P.push(...chain[i].P.slice(1)); run += len;
    }
    gate ||= most[1];
    lanes.push({ P, L: run, s, marked: s !== null, hipass: gate.p.linktype === HIPASS, rank: +gate.p.roadrank || 9, route: gate.p.roadno || '' });
  };
  // Links that end at a booth first: each is a lane of its own even where the lanes behind it merge.
  for (const l of all) if (marks.has(node(l.P.at(-1))) && out.has(node(l.P.at(-1)))) grow(l);
  for (const l of all) if (!used.has(l)) grow(l);
  for (const l of lanes) { const q = at(l.P, l.s ?? l.L / 2); [l.x, l.z, l.ux, l.uz] = q; }
  return lanes.filter(l => l.L > 8 && dist([l.ux, l.uz], [0, 0]) > .5);
}
