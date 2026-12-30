#!/usr/bin/env node
// The courses of the rail bikes -> public/data/cableways/rail-bikes.json, read by public/cableways/rails/index.js.
//   Input: the railway tiles of the game (public/korea/rw_*.json, OpenStreetMap contributors through Overture Maps, ODbL). The old lines that carry
//   rail bikes today are in them as mapped, and the game draws them. The shortest way over the mapped track from station to station is kept.
//   The tiles leave tunnels out. Where the track ends at a hill and goes on behind it, the two mouths are joined by a straight line and marked
//   as a tunnel: its course inside is an ESTIMATE.
// Use: node scripts/bake-rail-bikes.mjs [--check]
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { xz } from '../public/visit/places.js';

const ROOT = new URL('../', import.meta.url), OUT = new URL('public/data/cableways/rail-bikes.json', ROOT), JOIN = 6, BORE = 1500;
/** id, class of the track in the tiles, station of departure, end of the ride (or near it) */
export const COURSES = [
  ['jeongseon', 0, [37.51706, 128.7271], [37.4771, 128.72736]],
  ['samcheok', 3, [37.32361, 129.26607], [37.28994, 129.30371]],
  ['gangchon', 3, [37.8167, 127.71336], [37.81544, 127.63396]],
  ['yangpyeong', 3, [37.47956, 127.58596], [37.47065, 127.56155]],
  ['jeonju', 3, [35.82923, 127.17654], [35.81682, 127.18315]],
];

function ways(cls, box) {
  const dir = new URL('public/korea/', ROOT), out = [];
  for (const f of fs.readdirSync(dir).filter(f => /^rw_.*\.json$/.test(f))) {
    const [gx, gz] = f.slice(3, -5).split('_').map(Number); if ((gx + 1) * 16000 < box[0] - 3000 || gx * 16000 > box[1] + 3000 || (gz + 1) * 16000 < box[2] - 3000 || gz * 16000 > box[3] + 3000) continue;
    for (const [c, a] of JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')).t) {
      if (c !== cls) continue; let x = a[0], z = a[1]; const p = [[x / 10, z / 10, a[2]]]; for (let i = 3; i + 2 < a.length; i += 3) { x += a[i]; z += a[i + 1]; p.push([x / 10, z / 10, a[i + 2]]); }
      let s = p[0][2]; for (let i = 1; i < p.length; i++) p[i][2] = s += p[i][2]; // clearance and state are differences too
      if (p.some(q => q[0] > box[0] && q[0] < box[1] && q[1] > box[2] && q[1] < box[3])) out.push(p);
    }
  }
  return out;
}
export function course([id, cls, from, to]) {
  const a = xz(...from), b = xz(...to), W = ways(cls, [Math.min(a[0], b[0]) - 1800, Math.max(a[0], b[0]) + 1800, Math.min(a[1], b[1]) - 1800, Math.max(a[1], b[1]) + 1800]);
  const N = [], E = [], ends = [], far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), link = (i, j, cost, bore) => { E[i].push([j, cost, bore]); E[j].push([i, cost, bore]); };
  for (const p of W) p.forEach((q, i) => { N.push(q); E.push([]); const n = N.length - 1; if (i) link(n - 1, n, far(N[n - 1], q), false); if (!i || i === p.length - 1) ends.push(n); });
  for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) { const d = far(N[ends[i]], N[ends[j]]); if (d < JOIN) link(ends[i], ends[j], d, false); else if (d < BORE) link(ends[i], ends[j], d * 1.5 + 60, true); }
  const nearest = p => N.reduce((m, q, i) => (far(p, q) < far(p, N[m]) ? i : m), 0), start = nearest(a), goal = nearest(b), D = N.map(() => Infinity), via = [], open = new Set([start]); D[start] = 0;
  while (open.size) { let i = -1; for (const k of open) if (i < 0 || D[k] < D[i]) i = k; open.delete(i); if (i === goal) break; for (const [j, c, bore] of E[i]) if (D[i] + c < D[j]) { D[j] = D[i] + c; via[j] = [i, bore]; open.add(j); } }
  if (!via[goal]) throw new Error(id + ': no way over the mapped track');
  const path = []; for (let i = goal, bore = false; ; [i, bore] = via[i]) { path.unshift([...N[i], bore]); if (i === start) break; } // bore: the piece that follows is a tunnel
  const pts = []; let x = 0, z = 0, length = 0, bores = 0;
  path.forEach((q, i) => {
    if (i) { const d = far(path[i - 1], q); if (d < .4) return; length += d; if (path[i - 1][3]) bores += d; }
    const X = Math.round(q[0] * 10), Z = Math.round(q[1] * 10); pts.push(X - x, Z - z, q[3] ? -1 : q[2] % 4 === 1 ? q[2] >> 2 : 0); x = X; z = Z; // -1 tunnel ahead, over 0: clearance of a bridge in 0.1 m
  });
  return { id, length: Math.round(length), tunnels: Math.round(bores), pts };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const was = JSON.parse(fs.readFileSync(OUT, 'utf8')), lines = was.lines.map(l => { const c = COURSES.find(c => c[0] === l.id), r = course(c); console.log(l.id, r.length, 'm,', r.tunnels, 'm of tunnels,', r.pts.length / 3, 'points'); return { ...l, course: r.length, tunnels: r.tunnels, pts: r.pts }; });
  const { lines: _, ...head } = was, text = JSON.stringify(head, null, 1).slice(0, -2) + ',\n "lines": [\n' + lines.map(l => '  ' + JSON.stringify(l)).join(',\n') + '\n ]\n}\n';
  if (process.argv.includes('--check')) { if (text !== fs.readFileSync(OUT, 'utf8').replaceAll('\r\n', '\n')) { console.error('run node scripts/bake-rail-bikes.mjs'); process.exit(1); } } else fs.writeFileSync(OUT, text);
}
