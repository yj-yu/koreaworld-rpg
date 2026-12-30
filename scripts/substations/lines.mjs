// The pylons of the game (public/data/power) round a substation: which ones stand where its gantries belong, and which span reaches which gantry.
import fs from 'node:fs';
import { nameOf, read } from '../../public/props-ext/power-tiles.js';
import { gantry, turn, world } from '../../public/countryside/substation/plan.js';
const { abs, floor, hypot, max } = Math;

const G = 200;
export function loadGrid() {
  const T = new Map(), next = new Map(), cell = new Map(), { tiles } = JSON.parse(fs.readFileSync('public/data/power-grid.json', 'utf8'));
  const join = (a, b) => { if (!next.has(a)) next.set(a, new Set()); next.get(a).add(b); };
  for (let i = 0; i < tiles.length; i += 2) {
    const [gx, gz] = [tiles[i], tiles[i + 1]], b = fs.readFileSync(`public/data/power/w_${gx}_${gz}.bin`), t = read(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), gx, gz), N = t.t.map(nameOf);
    t.t.forEach(([x, z, h, yaw], k) => { if (!T.has(N[k])) T.set(N[k], { k: N[k], x, z, h, yaw }); });
    for (const [a, c] of t.s) { join(N[a], N[c]); join(N[c], N[a]); }
  }
  for (const t of T.values()) { const k = floor(t.x / G) + ',' + floor(t.z / G); cell.has(k) ? cell.get(k).push(t) : cell.set(k, [t]); }
  const near = (x, z, r) => { const out = []; for (let i = floor((x - r) / G); i <= floor((x + r) / G); i++) for (let j = floor((z - r) / G); j <= floor((z + r) / G); j++) for (const t of cell.get(i + ',' + j) || []) if (hypot(t.x - x, t.z - z) < r) out.push(t); return out; };
  return { T, near, next: k => [...next.get(k) || []].map(n => T.get(n)) };
}

/** The pylons at which the mapped lines of a place stop. The grid leaves out corners within 40 m of the last pylon and moves some by up to 15 m, so the nearest one within 60 m is it */
export function terminals(site, grid) {
  const out = new Map();
  for (const e of site.ends) { const t = grid.near(e.x, e.z, 60).sort((a, b) => hypot(a.x - e.x, a.z - e.z) - hypot(b.x - e.x, b.z - e.z))[0]; if (t) out.set(t.k, t); }
  return out;
}

export const REACH = { 154: 420, 345: 560, 765: 700 }; // longest last span
export const TURN = 45 * Math.PI / 180; // between the last span and the way the gantry looks

const CLEAR = 9; // metres between the fence and the legs of a pylon that stays
const inside = (s, t, m) => { const dx = t.x - s.x, dz = t.z - s.z; return abs(dx * s.cos - dz * s.sin) < s.w / 2 + m && abs(dx * s.sin + dz * s.cos) < s.d / 2 + m; };

/** Do a-b and c-d cross? a, c: [x, z], b, d: { x, z } */
export function crossing([ax, az], b, [cx, cz], d) {
  const side = (px, pz, qx, qz, x, z) => (qx - px) * (z - pz) - (qz - pz) * (x - px);
  return side(ax, az, b.x, b.z, cx, cz) * side(ax, az, b.x, b.z, d.x, d.z) < 0 && side(cx, cz, d.x, d.z, ax, az) * side(cx, cz, d.x, d.z, b.x, b.z) < 0;
}

/**
 * Lines of a yard put to its bays, or null when a pylon of a line that only passes by stands in the way.
 * gone: pylons the gantries take the place of; lines: [{ side, bay, tower }]; lost: lines that found no gantry of last that arrive
 */
export function connect(s, ends, grid, near) {
  const gone = new Map(), last = new Map();
  for (const t of near) if (inside(s, t, CLEAR)) {
    if (!ends.has(t.k) && !grid.next(t.k).some(n => ends.has(n.k) && inside(s, n, CLEAR))) return null;
    gone.set(t.k, t);
  }
  for (const t of gone.values()) for (const n of grid.next(t.k)) if (!gone.has(n.k)) last.set(n.k, n);
  for (const t of ends.values()) if (!gone.has(t.k) && grid.next(t.k).length < 2) last.set(t.k, t);
  // each line goes to the side that faces it, there in the order in which the lines arrive, so that no two cross
  const sides = [[], []];
  let lost = 0;
  for (const t of last.values()) {
    const fits = [0, 1].slice(0, s.sides).map(side => {
      const [x, z] = world(s, 0, gantry(s, side, 0).v), a = turn(s, side, t.x - x, t.z - z);
      return { side, a };
    }).sort((p, q) => p.a - q.a)[0];
    if (fits && s.bays) sides[fits.side].push(t); else lost++;
  }
  const lines = [];
  for (const side of [0, 1]) {
    const L = sides[side].map(t => ({ t, u: ((t.x - s.x) * s.cos - (t.z - s.z) * s.sin) * (s.flip ? -1 : 1) })).sort((a, b) => a.u - b.u);
    const cost = (t, bay) => { const g = gantry(s, side, bay), [x, z] = world(s, g.u, g.v), d = hypot(t.x - x, t.z - z), a = turn(s, side, t.x - x, t.z - z); return a > TURN || d > REACH[s.kv] || d < 25 ? Infinity : a; };
    // best[i][b]: lines i.. into bays b.., first by how many find a place, then by how little they turn
    const memo = new Map(), best = (i, b) => {
      if (i === L.length || b === s.bays) return [0, 0, null];
      const k = i * 64 + b; if (memo.has(k)) return memo.get(k);
      const better = (p, q) => (q[0] > p[0] || q[0] === p[0] && q[1] < p[1] - 1e-9 ? q : p);
      let r = better(best(i + 1, b).slice(0, 2).concat([[i + 1, b, false]]), best(i, b + 1).slice(0, 2).concat([[i, b + 1, false]]));
      const c = cost(L[i].t, b);
      if (c < Infinity) { const n = best(i + 1, b + 1); r = better(r, [n[0] + 1, n[1] + c, [i + 1, b + 1, true]]); }
      memo.set(k, r); return r;
    };
    let i = 0, b = 0, n = 0;
    for (let r = best(0, 0); r[2]; r = best(i, b)) { if (r[2][2]) { lines.push({ side, bay: b, tower: L[i].t }); n++; } [i, b] = r[2]; }
    lost += L.length - n;
  }
  // pylons at different distances can still cross: change their bays, and where that turns a line too far, leave it out
  const at = l => { const g = gantry(s, l.side, l.bay); return world(s, g.u, g.v); };
  const fine = l => { const [x, z] = at(l), d = hypot(l.tower.x - x, l.tower.z - z); return turn(s, l.side, l.tower.x - x, l.tower.z - z) <= TURN && d <= REACH[s.kv] && d >= 25; };
  for (let again = true, n = 0; again && n < 20; n++) {
    again = false;
    for (let i = 0; i < lines.length && !again; i++) for (let j = 0; j < i && !again; j++) {
      const p = lines[i], q = lines[j];
      if (p.tower === q.tower || !crossing(at(p), p.tower, at(q), q.tower)) continue;
      again = true;
      if (p.side === q.side) { [p.bay, q.bay] = [q.bay, p.bay]; if (fine(p) && fine(q)) continue; [p.bay, q.bay] = [q.bay, p.bay]; }
      lines.splice(i, 1);
      lost++;
    }
  }
  // a pylon where the circuits part, with a mapped stub to each gantry: when one of them has its gantry, the other stubs would end in the air
  const met = new Set(lines.map(l => l.tower.k)), served = n => met.has(n.k) || grid.next(n.k).some(q => met.has(q.k) && grid.next(q.k).length < 2);
  let stubs = 0;
  for (const t of last.values()) if (!met.has(t.k) && ends.has(t.k) && grid.next(t.k).length === 1 && served(grid.next(t.k)[0])) { gone.set(t.k, t); stubs++; }
  return { gone: [...gone.values()], lines, lost: lost - stubs, last: last.size - stubs, turn: lines.reduce((m, l) => { const g = gantry(s, l.side, l.bay), [x, z] = world(s, g.u, g.v); return max(m, turn(s, l.side, l.tower.x - x, l.tower.z - z)); }, 0) };
}
