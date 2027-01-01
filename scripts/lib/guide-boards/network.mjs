// The main roads the game draws outside Seoul (public/korea/r_*.bin, classes 0 to 2) as one graph for the whole country.
// Joined by the game's own rule (noderizeWays of public/traffic-ext/regional.js): a turn exists here only where the game has one.
// Metres, x east, z south. Edge: { u, v, L, s (seconds), c, w, ow, deck, ramp, pts: [x, z, ...] from u to v }.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { noderizeWays } from '../../../public/traffic-ext/regional.js';

const SLOT = 500, JOIN = 1.5, ONEWAY = 2;
// km/h by class. Estimates, used only to choose between routes
export const SPEED = [95, 65, 45], RAMP_SPEED = 40;
// Flag bits of the packs as regionalWays reads them: 64 a tunnel, (f & 176) === 48 a line with explicit joins, expressways
// and ramps. Bit 1 is a bridge. None of these meets a road that crosses it halfway.
const routed = f => (f & 176) === 48;
export const RAMP_W = 9;

export function readRoads(root, maxClass = 2) {
  const atlas = JSON.parse(fs.readFileSync(path.join(root, 'public/data/korea-atlas.json'), 'utf8')).rTiles, ways = [], flags = [];
  for (let t = 0; t < atlas.length; t += 2) {
    const [gx, gz] = [atlas[t], atlas[t + 1]], u8 = zlib.inflateRawSync(fs.readFileSync(path.join(root, `public/korea/r_${gx}_${gz}.bin`)));
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    for (let sl = 0; sl < 1024; sl++) {
      let o = dv.getUint32(4 + sl * 4, true);
      if (dv.getUint32(8 + sl * 4, true) <= o + 2) continue;
      const ox = (gx * 32 + (sl & 31)) * SLOT + SLOT / 2, oz = (gz * 32 + (sl >> 5)) * SLOT + SLOT / 2, count = dv.getUint16(o, true);
      o += 2;
      for (let k = 0; k < count; k++) {
        const c = u8[o], f = u8[o + 1], w = dv.getUint16(o + 2, true) * .1, n = dv.getUint16(o + 4, true), r = [c, w];
        o += 6;
        for (let i = 0; i < n; i++, o += 4) r.push(ox + dv.getInt16(o, true) * .1, oz + dv.getInt16(o + 2, true) * .1);
        if (c <= maxClass && n > 1) { ways.push(r); flags.push(f); }
      }
    }
  }
  return { ways, flags };
}

// noderizeWays hands back one mark per way ('1' one way, anything else both ways): the other marks carry the level and the ramp
const MARK = f => (f & ONEWAY ? 1 : 0) + (f & 65 ? 2 : 0) + (routed(f) ? 4 : 0);

export function buildNetwork({ ways, flags }) {
  const [lines, marks] = noderizeWays(ways, flags.map(f => String(MARK(f))), null, true);
  const ids = new Map(), at = [], deg = [];
  const node = (x, z, own = '') => {
    const k = Math.round(x / JOIN) + ',' + Math.round(z / JOIN) + own;
    let i = ids.get(k);
    if (i === undefined) { ids.set(k, i = at.length); at.push([x, z]); deg.push(0); }
    return i;
  };
  const keyed = lines.map((r, i) => {
    const m = +marks[i], own = m & 2 ? '|' + i : '', n = r.length;
    const V = [];
    for (let j = 2; j < n; j += 2) V.push(node(r[j], r[j + 1], j > 2 && j < n - 2 ? own : ''));
    V.forEach((v, j) => { deg[v] += j && j < V.length - 1 ? 2 : 1; });
    return [r, m, V];
  });
  const edges = [], out = at.map(() => []), into = at.map(() => []);
  for (const [r, m, V] of keyed) for (let a = 0, b = 1; b < V.length; b++) {
    if (b < V.length - 1 && deg[V[b]] === 2) continue; // a bend, not a junction
    const pts = r.slice(2 + a * 2, 4 + b * 2);
    let L = 0;
    for (let i = 2; i < pts.length; i += 2) L += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
    if (V[a] !== V[b] && L > 0) {
      const ramp = r[0] === 1 && r[1] <= RAMP_W && !!(m & 4), e = { u: V[a], v: V[b], L, s: L * 3.6 / (ramp ? RAMP_SPEED : SPEED[r[0]]), c: r[0], w: r[1], ow: m & 1, deck: m >> 1 & 1, ramp, pts };
      const add = q => { out[q.u].push(q); into[q.v].push(q); edges.push(q); };
      add(e);
      if (!e.ow) { const back = { ...e, u: e.v, v: e.u, pts: [] }; for (let i = pts.length - 2; i >= 0; i -= 2) back.pts.push(pts[i], pts[i + 1]); add(back); }
    }
    a = b;
  }
  return { at, edges, out, into };
}

// Nearest node to a point, ramps and expressways left out: [node, metres] or null beyond `far`
export function nodeFinder({ at, out, into }, cell = 1000) {
  const grid = new Map();
  at.forEach(([x, z], i) => {
    if (![...out[i], ...into[i]].some(e => e.c > 0 && !e.ramp)) return;
    const k = Math.floor(x / cell) + ',' + Math.floor(z / cell), a = grid.get(k);
    if (a) a.push(i); else grid.set(k, [i]);
  });
  return (x, z, far) => {
    let best = null;
    for (let i = Math.floor((x - far) / cell); i <= Math.floor((x + far) / cell); i++) for (let j = Math.floor((z - far) / cell); j <= Math.floor((z + far) / cell); j++)
      for (const n of grid.get(i + ',' + j) || []) { const d = Math.hypot(at[n][0] - x, at[n][1] - z); if (d <= far && (!best || d < best[1])) best = [n, d]; }
    return best;
  };
}

// The quickest way to `goal` from every node within `far` metres of road: visit(node, metres left, edge to take)
export function routesTo({ into, at }, goal, far, visit) {
  const time = new Map([[goal, 0]]), done = new Set(), heap = [[0, goal, 0, null]];
  const up = i => { while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; }
    }
    return top;
  };
  while (heap.length) {
    const [t, n, metres, edge] = pop();
    if (done.has(n)) continue;
    done.add(n);
    visit(n, metres, edge);
    for (const e of into[n]) {
      const nt = t + e.s;
      if (metres + e.L > far || done.has(e.u) || nt >= (time.get(e.u) ?? Infinity)) continue;
      time.set(e.u, nt); heap.push([nt, e.u, metres + e.L, e]); up(heap.length - 1);
    }
  }
}
