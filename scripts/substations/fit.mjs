// The yard of a place: the size, direction and position that finds free ground, keeps close to the evidence and takes up most of the lines that arrive.
//   ESTIMATED: OpenStreetMap gives the middle of a substation or the ends of its lines, no outline that this data keeps. So size and direction are the best fit, not a survey.
import { CLASSES, GIS, INDOOR, OPEN, sizeOf } from '../../public/countryside/substation/plan.js';
import { connect, terminals } from './lines.mjs';
import { groundAt } from './ground.mjs';
const { abs, atan2, ceil, cos, hypot, max, min, PI, round, sin } = Math;

const AWAY = { 1: { 154: 25, 345: 45, 765: 60 }, 2: { 154: 45, 345: 60, 765: 60 }, 3: { 154: 45, 345: 60, 765: 60 } }; // metres from the evidence to the yard
const WOODS = { 1: .6, 2: .4, 3: .4 }; // most of a yard that may lie under trees: a real one is a clearing too small for the 10 m map in places
const TOWN = 60; // houses within 220 m

/** Forms to try for a voltage: [bays, sides, type] */
export function forms(kv, town) {
  const out = [];
  if (kv === 154) {
    if (!town) for (const n of [4, 3, 2, 1]) for (const m of [2, 1]) out.push([n, m, OPEN]);
    for (const n of [2, 1, 0]) out.push([n, 1, INDOOR]);
  } else for (const n of kv === 765 ? [4, 3, 2, 1] : [5, 4, 3, 2, 1]) for (const m of [2, 1]) out.push([n, m, kv === 765 || n < 3 ? GIS : OPEN]);
  return out;
}

export function fit(site, grid) {
  const { x, z, kv, evidence } = site, away = AWAY[evidence][kv], big = hypot(...sizeOf(kv, GIS, kv === 345 ? 5 : 4, 2)) / 2, R = big * 2 + away;
  const G = groundAt(x, z, R), near = grid.near(x, z, R + 40), ends = terminals(site, grid), town = G.houses > TOWN;
  if (G.seoul) return { why: 'seoul' };
  // directions: every line that arrives, as a front, and quarter turns of it; without lines the compass
  const D = new Set();
  for (const t of ends.values()) for (const n of grid.next(t.k)) { const a = atan2(n.x - t.x, n.z - t.z); for (let q = 0; q < 4; q++) D.add(round(((a + q * PI / 2) / PI * 180 + 720) % 360 / 5) * 5 % 360); }
  if (!D.size) for (let a = 0; a < 360; a += 15) D.add(a);
  const P = [], want = max(1, ends.size);
  for (const [bays, sides, type] of forms(kv, town)) {
    const [w, d] = sizeOf(kv, type, bays, sides), step = max(6, min(w, d) / 9), hx = w / 2 + 3, hz = d / 2 + 3, r = ceil((max(w, d) / 2 + away) / step), nu = ceil(hx * 2 / 8), nv = ceil(hz * 2 / 8);
    for (const deg of D) {
      const yaw = round(deg / 180 * PI * 1000) / 1000, s = sin(yaw), c = cos(yaw);
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
        const du = i * step, dv = j * step, off = hypot(max(0, abs(du) - w / 2), max(0, abs(dv) - d / 2)); // from the evidence to the yard
        if (off > away) continue;
        const cx = x + du * c + dv * s, cz = z - du * s + dv * c;
        let woods = 0, ok = true;
        for (let a = 0; a <= nu && ok; a++) for (let b = 0; b <= nv; b++) { const u = -hx + 2 * hx * a / nu, v = -hz + 2 * hz * b / nv, k = G.at(cx + u * c + v * s, cz - u * s + v * c); if (k === 1) { ok = false; break; } woods += k === 2; }
        woods /= (nu + 1) * (nv + 1);
        if (!ok || woods > WOODS[evidence]) continue;
        // how far the yard's own middle is from the evidence matters for a mapped middle, less for line ends, which lie on its edge
        const from = hypot(du, dv) / (evidence === 1 ? 60 : 160) / CLASSES[kv].s;
        P.push({ x: round(cx * 10) / 10, z: round(cz * 10) / 10, yaw, sin: s, cos: c, kv, type, bays, sides, w, d, c: CLASSES[kv], base: -from - woods - off / away * .5 - abs(bays * sides - want - 1) * .12 });
      }
    }
  }
  if (!P.length) return { why: 'ground' };
  // the lines are looked at only for the best of what is left: connecting is the slow part
  P.sort((a, b) => b.base - a.base || a.x - b.x || a.z - b.z || a.yaw - b.yaw);
  const L = [];
  for (const s of P.slice(0, 4000)) {
    s.flip = 0;
    const gate = f => G.road(s.x - f * s.cos * s.w / 2, s.z + f * s.sin * s.w / 2);
    if (gate(-1) < gate(1) - 5) s.flip = 1;
    const j = connect(s, ends, grid, near);
    if (!j || evidence > 1 && !j.lines.length) continue; // without a line there is nothing left that speaks for such a place
    const share = j.last ? j.lines.length / j.last - .12 * j.lost : 0;
    const idle = s.sides === 2 && !(j.lines.some(l => l.side === 0) && j.lines.some(l => l.side === 1)) ? .6 : 0;
    L.push({ s, j, score: s.base + 3 * share - .16 * max(0, s.bays * s.sides - j.lines.length - 1) - idle - j.turn * .3 });
  }
  if (!L.length) return { why: 'pylons' };
  L.sort((a, b) => b.score - a.score);
  for (const { s, j } of L.slice(0, 600)) if (!G.clash(s)) return { s: { ...s, ...j, evidence, name: site.name } };
  return { why: 'ground' };
}
