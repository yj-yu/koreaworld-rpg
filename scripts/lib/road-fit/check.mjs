// What must still hold after a fit: every road goes on where it went on before, and no house or track gets into the asphalt.
import { cellMap } from '../regional-decks/road-net.mjs';
import { keyOf } from './chains.mjs';

const { hypot, max, round } = Math;

// Ends of ground roads that meet: [points that joined n >= 2 ends before, how many of those ends are apart now].
export function looseEnds(before, after, moves) {
  const now = new Map(), old = new Map(), put = (m, r) => { for (const e of [0, 1]) { const p = r.pts, k = e ? keyOf(p.at(-2), p.at(-1)) : keyOf(p[0], p[1]); m.set(k, (m.get(k) || 0) + 1); } };
  for (const r of before) put(old, r);
  for (const r of after) put(now, r);
  let joints = 0, loose = 0; const places = [];
  for (const r of before) for (const e of [0, 1]) {
    const p = r.pts, x = e ? p.at(-2) : p[0], z = e ? p.at(-1) : p[1], k = keyOf(x, z), n = old.get(k); if (!(n > 1)) continue;
    old.set(k, 0); joints++;
    const m = moves.get(k) || [0, 0], got = now.get(keyOf(round((x + m[0]) * 10) / 10, round((z + m[1]) * 10) / 10)) || 0;
    if (got < n) { loose += n - got; if (places.length < 20) places.push([x, z, n, got]); }
  }
  return { joints, loose, places };
}

// Metres of road, by 5 m, whose asphalt lies on something. stands(x, z) names it.
export function covered(records, stands) {
  const out = {};
  for (const r of records) {
    const p = r.pts, w = r.w10 / 20;
    for (let i = 2; i < p.length; i += 2) {
      const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], l = hypot(dx, dz); if (l < .1) continue;
      for (let s = 2.5; s < max(l, 2.6); s += 5) { const t = Math.min(1, s / l); for (const q of [-1, -.5, 0, .5, 1]) { const hit = stands(p[i - 2] + dx * t - dz / l * w * q, p[i - 1] + dz * t + dx / l * w * q); if (hit) { out[hit] = (out[hit] || 0) + 1; break; } } }
    }
  }
  return out;
}

// Ground carriageways that overlap though they run side by side, in stations of 10 m.
export function sideBySide(records) {
  const at = cellMap(16); let n = 0;
  const each = (r, f) => { const p = r.pts; for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], l = hypot(dx, dz); for (let s = 5; s < l; s += 10) f(p[i - 2] + dx * s / l, p[i - 1] + dz * s / l, dx / l, dz / l); } };
  for (const r of records) if (r.c <= 3) each(r, (x, z, ux, uz) => at.add(x, z, [r, x, z, ux, uz]));
  for (const r of records) if (r.c <= 3) each(r, (x, z, ux, uz) => { for (const [q, X, Z, a, b] of at.near(x, z, 12)) if (q !== r && Math.abs(a * ux + b * uz) > .95 && hypot(X - x, Z - z) < 12 && Math.abs((X - x) * uz - (Z - z) * ux) > 2.5 && Math.abs((X - x) * uz - (Z - z) * ux) < (r.w10 + q.w10) / 20 - 1) { n++; return; } });
  return n;
}
