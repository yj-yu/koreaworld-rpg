// Draws the tunnels around the player into the rail mesh of props-ext/railways.js: no mesh and no draw call of its own.
import { place } from './axis.js';
import { drawLining } from './lining.js';
import { drawPortal } from './portal.js';
const { abs, hypot, max, min } = Math;
const FAR = 45, NEAR = 130, FINE = 420, ROUND = 330;

// Sections of the lining worth drawing: behind each open mouth, and all around a player inside.
export function spans(L, mouths, inside) {
  const out = [];
  if (mouths[0]) out.push([0, min(L, mouths[0])]);
  if (inside != null) out.push([max(0, inside - ROUND), min(L, inside + ROUND)]);
  if (mouths[1]) out.push([max(0, L - mouths[1]), L]);
  const joined = [];
  for (const s of out) { const q = joined.at(-1); if (q && s[0] <= q[1] + 10) q[1] = max(q[1], s[1]); else joined.push([...s]); }
  return joined;
}

// Height of the hill over the track bed, s metres in and o to the right. 0 where nothing is known.
const hillOver = (at, half, ground) => (s, o) => { const q = at(s, o, 0), g = ground(q[0], q[2]); return g == null ? 0 : g - q[1]; };

export function* drawBore(kit, bore, px, pz, R, low, ground) {
  const { t, P, D, L, crown, y, cover, lines } = bore, half = t.w / 2;
  const frame = (s, o, h) => { const p = place(P, D, max(0, min(L, s))), over = s - max(0, min(L, s)); return [p.x + p.ux * over - p.uz * o, y(max(0, min(L, s))) + h, p.z + p.uz * over + p.ux * o]; };
  const flipped = (s, o, h) => frame(L - s, -o, h);
  const away = [P[0], P.at(-1)].map(p => hypot(p[0] - px, p[1] - pz));
  const open = [0, 1].map(e => cover[e] >= 0 && away[e] < R), fine = away.map(d => d < (low ? 200 : FINE));
  for (const e of [0, 1]) if (open[e]) { drawPortal(kit, e ? flipped : frame, { half, crown, cover: cover[e], fine: fine[e], wings: !bore.cuttings?.[e], over: hillOver(e ? flipped : frame, half, ground) }); yield; }
  let inside = null, best = half + 6;
  for (let s = 0; s <= L; s += 40) { const p = place(P, D, s), d = hypot(p.x - px, p.z - pz); if (d < 40 + half && d < best + 40) { best = d; inside = s; } }
  // Metres of each track to the right of the axis, looked up along the way.
  const offs = s => { const p = place(P, D, s); return lines.map(T => side(T, p)); };
  const deep = s => min(cover[0] >= 0 ? s : Infinity, cover[1] >= 0 ? L - s : Infinity);
  for (const [from, to] of spans(L, [0, 1].map(e => open[e] && (fine[e] ? NEAR : FAR)), inside)) {
    for (let s = from; s < to; s += 60) {
      const e = min(to, s + 60);
      drawLining(kit, frame, { half, crown, from: s, to: e, offs, deep, fine: inside != null || away[s < L / 2 ? 0 : 1] < (low ? 200 : FINE), capFrom: s === from && (from > 0 || cover[0] < 0), capTo: e === to && (to < L || cover[1] < 0) });
      yield;
    }
  }
}

function side(T, p) {
  let best = Infinity, off = 0;
  for (let i = 1; i < T.length; i++) {
    const a = T[i - 1], b = T[i], sa = (a[0] - p.x) * p.ux + (a[1] - p.z) * p.uz, sb = (b[0] - p.x) * p.ux + (b[1] - p.z) * p.uz, f = max(0, min(1, -sa / (sb - sa || 1)));
    const x = a[0] + (b[0] - a[0]) * f - p.x, z = a[1] + (b[1] - a[1]) * f - p.z, d = hypot(x, z);
    if (d < best) { best = d; off = z * p.ux - x * p.uz; }
  }
  return abs(off) > 12 ? 0 : off;
}
