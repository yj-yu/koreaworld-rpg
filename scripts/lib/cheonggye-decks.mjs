// The footbridges over the Cheonggyecheon at street level: lines from data/cheonggye-footbridges.json, cut to the walls of the channel.
import fs from 'node:fs';
import { normalAt } from './cheonggye-line.mjs';

const { hypot, abs, floor, max, min } = Math, OVER = .45; // the deck rests on the coping
export const FOOTBRIDGES = JSON.parse(fs.readFileSync(new URL('../../data/cheonggye-footbridges.json', import.meta.url), 'utf8')).bridges;
export const BROOK_BRIDGES = JSON.parse(fs.readFileSync(new URL('../../data/seongbukcheon-footbridges.json', import.meta.url), 'utf8')).bridges; // Seongbukcheon
/** Position beside the channel samples: distance s, signed offset o (left bank positive) and the wall on that side. */
export function beside(rows, step, x, z) {
  let b = -1, d = 1e18; for (let i = 0; i < rows.length; i++) { const e = (rows[i][0] - x) ** 2 + (rows[i][1] - z) ** 2; if (e < d) { d = e; b = i; } }
  let r = null; for (const i of [b - 1, b]) { if (i < 0 || i + 1 >= rows.length) continue; const A = rows[i], C = rows[i + 1], l = hypot(C[0] - A[0], C[1] - A[1]), u = (C[0] - A[0]) / l, v = (C[1] - A[1]) / l, t = max(0, min(1, ((x - A[0]) * u + (z - A[1]) * v) / l)), e = hypot(x - A[0] - u * l * t, z - A[1] - v * l * t); if (!r || e < r.e) { const o = (x - A[0]) * -v + (z - A[1]) * u, k = o > 0 ? 2 : 3; r = { e, i, s: (i + t) * step, o, hw: A[k] + (C[k] - A[k]) * t }; } }
  return r;
}
/** The line of a bridge from coping to coping, a point every metre or so. */
export function span(rows, step, line) {
  const P = [line[0]]; for (const p of line.slice(1)) { const a = P.at(-1), l = hypot(p[0] - a[0], p[1] - a[1]); if (l > .3) P.push(p); }
  const inside = p => { const q = beside(rows, step, ...p); return q.e < 60 && abs(q.o) < q.hw + OVER; };
  // a mapped line can stop short of the wall: carry it on straight
  for (const e of [0, 1]) for (let k = 0; k < 60; k++) { const a = e ? P.at(-1) : P[0], b = e ? P.at(-2) : P[1]; if (!inside(a)) break; const l = hypot(a[0] - b[0], a[1] - b[1]), n = [a[0] + (a[0] - b[0]) / l, a[1] + (a[1] - b[1]) / l]; if (l < 1.5) P.splice(e ? P.length - 1 : 0, 1, n); else e ? P.push(n) : P.unshift(n); }
  const fine = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / .1); for (let k = 1; k <= n; k++) fine.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  const a = fine.findIndex(inside), z = fine.findLastIndex(inside), part = fine.slice(a, z + 1), n = max(2, Math.round((part.length - 1) / 20));
  return Array.from({ length: n + 1 }, (_, k) => part[Math.round(k * (part.length - 1) / n)]);
}
