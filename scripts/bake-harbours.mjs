#!/usr/bin/env node
// Way out of each passenger harbour (public/harbours/ports.js) for public/harbours/service.js, estimated: from the berth sideways off
// the quay, astern to a place wide enough to turn, then along open water for about 900 m (1,500 m for the cruise ship).
//   Water is what the runtime draws, as in scripts/bake-ferries.mjs: scripts/lib/render-terrain.mjs on the online sea polygons and, in a
//   child process, offline. A cell counts only when it is water in both. Boats at the other berths in use count as land.
//   HARBOUR_OFFLINE_ONLY=1 bakes from the offline terrain alone (a machine that cannot reach the map tiles); do not commit that result.
// Output: public/harbours/lanes.js, one entry per port: shore = +1 or -1, the side of the moored hull (its +x is +1) nearest land;
//   f = heading at the berth, the bow away from the turning place; off, run = metres sideways and astern to it; path = [x, z, ...] from
//   the turning place out to sea, world metres.
// Also writes the 여객 항구 circles of public/data/landmark-tree-clear.json: no trees on the quays.
// Usage: node scripts/bake-harbours.mjs [--port=jeju] [--check]
// Select one existing port after rotating its berth. Other berths remain obstacles.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { renderTerrain } from './lib/render-terrain.mjs';
import { turnClear } from './lib/harbour-turn.mjs';
import { PORTS } from '../public/harbours/ports.js';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/harbours/lanes.js'), CHECK = process.argv.includes('--check');
const args = process.argv.slice(2).filter(a => a !== '--check');
const port = args[0]?.slice(7);
if (args.length && (args.length !== 1 || !args[0].startsWith('--port=') || !Object.hasOwn(PORTS, port))) {
  throw Error('Expected --port= followed by an existing passenger port id');
}
const selected = port ? [[port, PORTS[port]]] : Object.entries(PORTS);
const C = 10, R = 2400, N = 2 * R / C + 1, QUAY = 21; // QUAY: sideways room to swing the stern clear of the quay (public/harbours/quay.js), else 66 m along
// half length, half width and turning radius of the ship, sideways room, trees kept this far off, depth of the first look for land
const SHIP = { ferry: { HL: 23, HW: 5.5, TURN: 27, OFF: 60, step: 3, run: 900, tree: [15, 27] }, cruise: { HL: 174, HW: 21, TURN: 178, OFF: 420, step: 10, run: 1500, tree: [45, 62] } }, sz = p => SHIP[p.ship || 'ferry'];
const OFFDIR = path.join(ROOT, 'raw/harbour-offline'), DUMP = process.env.HARBOUR_DUMP === '1', ONLY = process.env.HARBOUR_OFFLINE_ONLY === '1';
const org = p => p.at.map(v => Math.round(v / C) * C - R);
const load = async (RT, [gx, gz]) => { for (let a = Math.floor(gx / 1000); a <= Math.floor((gx + 2 * R) / 1000); a++) for (let b = Math.floor(gz / 1000); b <= Math.floor((gz + 2 * R) / 1000); b++) await RT.tileOf(a, b); };
const grid = (RT, [gx, gz]) => { const g = Buffer.alloc(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = RT.coverNow(gx + i * C, gz + j * C); g[j * N + i] = v < 0 ? 255 : v; } return g; };
if (DUMP) {
  const RT = await renderTerrain({ offline: true }); fs.mkdirSync(OFFDIR, { recursive: true });
  for (const [id, p] of selected) { await load(RT, org(p)); fs.writeFileSync(path.join(OFFDIR, id + '.bin'), grid(RT, org(p))); }
  process.exit(0);
}
execFileSync(process.execPath, [import.meta.filename, ...args], { env: { ...process.env, HARBOUR_DUMP: '1' }, stdio: 'inherit' });
const RT = ONLY ? null : await renderTerrain({});
const PB = fs.readFileSync(path.join(ROOT, 'public/data/port-boats.bin')), boats = [];
for (let i = 0, n = PB.readUInt32LE(8); i < n; i++) { const o = 12 + i * 10; boats.push({ x: PB.readInt32LE(o) / 10, z: PB.readInt32LE(o + 4) / 10, yaw: PB[o + 8] * Math.PI / 128, k: PB[o + 9] }); }

// only the berths in use stand in the way: the runtime clears other moored boats from the way out (public/harbours/runtime.js)
const r1 = v => Math.round(v * 10) / 10, out = {}, stats = {}, trees = [], NOTE = '여객 항구 부두 자리(추정)', TREES = path.join(ROOT, 'public/data/landmark-tree-clear.json');
let failed = 0;
for (const [id, p] of selected) {
  const O = org(p), { HL, HW, TURN, OFF, step: DS, run: RUN, tree } = sz(p);
  const me = p.ship ? { x: p.at[0], z: p.at[1], yaw: p.yaw } : boats.find(b => b.k && Math.hypot(b.x - p.at[0], b.z - p.at[1]) < 1);
  if (!me) { console.error(`[harbours] ${id}: no ferry berth at ${p.at}`); failed++; continue; }
  const off = fs.readFileSync(path.join(OFFDIR, id + '.bin')); let on = off; if (RT) { await load(RT, O); on = grid(RT, O); }
  const idx = (i, j) => j * N + i, ci = x => Math.round((x - O[0]) / C), cj = z => Math.round((z - O[1]) / C);
  const wet = k => on[k] === 3 && off[k] === 3, seaAt = (x, z) => { const i = ci(x), j = cj(z); return i >= 0 && j >= 0 && i < N && j < N && wet(idx(i, j)); };
  // metres to land or to another boat, straight line within 200 m of the point
  const near = Object.values(PORTS).filter(q => q !== p).map(q => ({ x: q.at[0], z: q.at[1], r: sz(q).HL })).filter(b => Math.abs(b.x - me.x) < R + 60 && Math.abs(b.z - me.z) < R + 60);
  const gap = (x, z) => near.reduce((m, b) => Math.min(m, Math.hypot(b.x - x, b.z - z) - b.r), 1e9);
  const D = new Float32Array(N * N); for (let k = 0; k < N * N; k++) D[k] = wet(k) ? 1e9 : 0;
  const far = C * Math.SQRT2, at = (i, j) => (i < 0 || j < 0 || i >= N || j >= N ? 1e9 : D[idx(i, j)]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (D[idx(i, j)]) D[idx(i, j)] = Math.min(D[idx(i, j)], at(i - 1, j) + C, at(i, j - 1) + C, at(i - 1, j - 1) + far, at(i + 1, j - 1) + far);
  for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) if (D[idx(i, j)]) D[idx(i, j)] = Math.min(D[idx(i, j)], at(i + 1, j) + C, at(i, j + 1) + C, at(i + 1, j + 1) + far, at(i - 1, j + 1) + far);
  const room = (x, z) => { const i = ci(x), j = cj(z); return i < 0 || j < 0 || i >= N || j >= N ? 0 : Math.min(D[idx(i, j)], gap(x, z)); };
  const hull = (x, z, yaw, m = 0) => { const s = Math.sin(yaw), c = Math.cos(yaw); for (const a of p.ship ? [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(q => (HL + m) * q / 4) : [0, 12, -12, HL + m, -HL - m]) { for (const b of [0, HW + m, -HW - m]) { const X = x + s * a + c * b, Z = z + c * a - s * b; if (!seaAt(X, Z) || gap(X, Z) < 1) return false; } } return true; };
  const s = Math.sin(me.yaw), c = Math.cos(me.yaw), toLand = k => { for (let d = 5; d < 150; d++) if (!seaAt(me.x + c * k * d, me.z - s * k * d)) return d; return 999; };
  const land = [toLand(1), toLand(-1)], shore = p.ship || land[0] <= land[1] ? 1 : -1, ox = -c * shore, oz = s * shore;
  // turning places: off sideways, run astern with either end of the hull leading
  const turns = [];
  for (const flip of [0, 1]) {
    const f = me.yaw + flip * Math.PI, bx = -Math.sin(f), bz = -Math.cos(f);
    for (let o = 6; o <= OFF; o += DS) {
      let ok = true; for (let d = p.ship ? 10 : 15; d <= o && ok; d += DS) ok = hull(me.x + ox * d, me.z + oz * d, f);
      if (!ok) break;
      for (let r = 0; r <= 420; r += 5) {
        const x = me.x + ox * o + bx * r, z = me.z + oz * o + bz * r; if (!hull(x, z, f)) break;
        // Test the exact pivot the client receives after serialisation. The
        // raster distance above is only a broad phase for this rotation.
        if ((o >= QUAY || r >= 66) && room(x, z) >= TURN &&
            turnClear(r1(x), r1(z), HL, HW, seaAt, C)) {
          turns.push({ f, off: o, run: r, x, z, cost: o * 3 + r });
          break;
        }
      }
    }
  }
  if (!turns.length) { console.error(`[harbours] ${id}: nowhere to turn (land ${land}, sideways ${[0, 9, 21, 30, 40, 60].map(o => `${o}:${hull(me.x + ox * o, me.z + oz * o, me.yaw) ? Math.round(room(me.x + ox * o, me.z + oz * o)) : 'no'}`)})`); failed++; continue; }
  turns.sort((a, b) => a.cost - b.cost);
  let best = null;
  for (const T of turns.slice(0, 12)) {
    // cheapest way over water to RUN m from the turning place, keeping to the middle of the channel
    const dist = new Float64Array(N * N).fill(Infinity), prev = new Int32Array(N * N).fill(-1), heap = [[0, idx(ci(T.x), cj(T.z))]]; dist[heap[0][1]] = 0;
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let k = 0; ;) { let m = k; for (const q of [2 * k + 1, 2 * k + 2]) if (q < heap.length && heap[q][0] < heap[m][0]) m = q; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const push = e => { heap.push(e); for (let k = heap.length - 1; k;) { const q = (k - 1) >> 1; if (heap[q][0] <= heap[k][0]) break; [heap[q], heap[k]] = [heap[k], heap[q]]; k = q; } };
    let end = -1;
    while (heap.length) {
      const [d, k] = pop(); if (d > dist[k]) continue; const i = k % N, j = (k - i) / N, x = O[0] + i * C, z = O[1] + j * C;
      if (Math.hypot(x - T.x, z - T.z) >= RUN && D[k] > Math.max(60, HL)) { end = k; break; }
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const ii = i + a, jj = j + b; if (!a && !b || ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
        const q = idx(ii, jj), w = Math.min(D[q], gap(O[0] + ii * C, O[1] + jj * C)); if (w < (p.ship ? 60 : 14)) continue;
        const nd = d + Math.hypot(a, b) * C * (1 + 4 * Math.max(0, (4 * HL - w) / (4 * HL))); if (nd < dist[q]) { dist[q] = nd; prev[q] = k; push([nd, q]); }
      }
    }
    if (end < 0) continue;
    const cells = []; for (let k = end; k >= 0; k = prev[k]) cells.unshift([O[0] + (k % N) * C, O[1] + Math.floor(k / N) * C]); cells[0] = [T.x, T.z];
    const clear = (p0, p1, m) => { const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); for (let d = 0; d <= L; d += 5) if (room(p0[0] + (p1[0] - p0[0]) * d / L, p0[1] + (p1[1] - p0[1]) * d / L) < m) return false; return true; };
    for (const m of p.ship ? [150, 110, 80] : [40, 30, 22, 16]) {
      let P = [cells[0]]; for (let a = 0; a < cells.length - 1;) { let b = cells.length - 1; while (b > a + 1 && !clear(cells[a], cells[b], m)) b--; P.push(cells[b]); a = b; }
      // points every 20 m, then rounded corners
      const step = Q => { const o = [Q[0]]; let carry = 0; for (let k = 1; k < Q.length; k++) { const [x0, z0] = Q[k - 1], [x1, z1] = Q[k], L = Math.hypot(x1 - x0, z1 - z0); let d = 20 - carry; for (; d < L; d += 20) o.push([x0 + (x1 - x0) * d / L, z0 + (z1 - z0) * d / L]); carry = L - (d - 20); } o.push(Q.at(-1)); return o; };
      P = step(P); for (let t = 0; t < (p.ship ? 160 : 12); t++) P = P.map((q, k) => (k && k < P.length - 1 ? [(P[k - 1][0] + 2 * q[0] + P[k + 1][0]) / 4, (P[k - 1][1] + 2 * q[1] + P[k + 1][1]) / 4] : q));
      let bad = 0; for (let k = 0; k + 1 < P.length; k++) if (!hull(P[k][0], P[k][1], Math.atan2(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]))) bad++;
      if (!bad) { best = { T, P, m }; break; }
    }
    if (best) break;
  }
  if (!best) { console.error(`[harbours] ${id}: no clear way out (${turns.length} turning places)`); failed++; continue; }
  const L = best.P.reduce((q, v, k) => (k ? q + Math.hypot(v[0] - best.P[k - 1][0], v[1] - best.P[k - 1][1]) : 0), 0);
  let twist = 0; for (let k = 2; k < best.P.length; k++) { const h = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]), d = h(best.P[k - 1], best.P[k]) - h(best.P[k - 2], best.P[k - 1]); twist = Math.max(twist, Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))); }
  // the big ship's quay stands 36 m off its middle, towards the door at z 50 (quay.js)
  const along = p.ship ? 36 * (Math.cos(best.T.f - me.yaw) < 0 ? -1 : 1) : 0, tx = me.x + s * along, tz = me.z + c * along;
  trees.push([+(37.5665 - (tz - oz * tree[0]) / 110950).toFixed(6), +(126.978 + (tx - ox * tree[0]) / 88237.38064104556).toFixed(6), tree[1], NOTE]);
  stats[id] = { land: land.join('/'), off: best.T.off, run: best.T.run, len: Math.round(L), clear: best.m, bend: +twist.toFixed(2) };
  out[id] = { shore, f: +Math.atan2(Math.sin(best.T.f), Math.cos(best.T.f)).toFixed(4), off: best.T.off, run: best.T.run, path: best.P.flatMap(q => q.map(r1)) };
}
for (const [id, v] of Object.entries(stats)) console.log('[harbours]', id, JSON.stringify(v));
if (failed) { console.error(`[harbours] ${failed} harbours failed`); if (!ONLY) process.exit(1); }
const original = fs.readFileSync(TREES, 'utf8'), tc = JSON.parse(original);
let text, clearText;
if (port) {
  const { LANES } = await import('../public/harbours/lanes.js');
  if (!out[port] || !LANES[port]) throw Error('Cannot replace a missing passenger lane');
  const lanes = fs.readFileSync(OUT, 'utf8');
  const before = JSON.stringify(LANES[port]);
  if (lanes.split(before).length !== 2) throw Error('Expected one generated lane');
  text = lanes.replace(before, JSON.stringify(out[port]));
  // The tree file also contains unrelated landmark edits. Preserve ordering
  // and whitespace, and reject a stale or ambiguous quay instead of appending.
  // A cruise quay sits 36 m along the ship and 45 m ashore. A small berth
  // shift can put its old marker beyond 62 m from the ship's new centre.
  // Match the old quay to the newly computed quay instead, still requiring
  // one unique circle of the same kind and size.
  const [latNew, lonNew] = trees[0];
  const candidates = tc.circles.filter(([lat, lon, radius, note]) =>
    note === NOTE && radius === trees[0][2] &&
    Math.hypot((latNew - lat) * 110950, (lon - lonNew) * 88237.38064104556) < radius + 1);
  if (candidates.length !== 1) throw Error('Expected one nearby quay clearance');
  const [lat, lon] = candidates[0];
  const coords = new RegExp(String(lat).replace('.', '\\.') + '(,\\s*)' + String(lon).replace('.', '\\.') + '(?=,)', 'g');
  if (original.match(coords)?.length !== 1) throw Error('Expected unique quay coordinates');
  clearText = original.replace(coords, (_, sep) => trees[0][0] + sep + trees[0][1]);
} else {
  text = '// Generated by node scripts/bake-harbours.mjs; do not edit by hand. Estimated ways out of the passenger harbours, format in that script.\nexport const LANES = ' + JSON.stringify(out) + ';\n';
  tc.circles = tc.circles.filter(c => c[3] !== NOTE).concat(trees);
  clearText = JSON.stringify(tc, null, 2);
}
if (CHECK) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text && fs.readFileSync(TREES, 'utf8') === clearText; console.log(same ? '[harbours] same' : '[harbours] MISMATCH'); process.exit(same ? 0 : 1); }
fs.writeFileSync(OUT, text); fs.writeFileSync(TREES, clearText); console.log(`[harbours] ${Object.keys(out).length} harbours, ${text.length} B`);
process.exit(0);
