// Free ground for a yard: what stands or runs round a place in the game's own tiles, first on a coarse raster (fast, for the search), then exactly against the outline.
import fs from 'node:fs';
import { cellOf, inPoly, railOf, seoulChunk } from '../lib/korea-cells.mjs';
import { lcAt } from '../lib/korea-landcover.mjs';
import { AREAS } from '../../public/industry/places.js';
import { read as solarParks } from '../../public/nature/solar-parks.js';

export const ROAD = 3; // metres between the fence and the edge of a road
export const RAIL = 8; // metres to the middle of a track
export const HOUSE = 3;
const CELL = 4, FOREST = 1, WATER = 13;
const { abs, ceil, floor, hypot, max, min } = Math;

const manifest = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const heroes = manifest.heroLandmarks.map(l => [(l.lon - O.lon) * O.kx, -(l.lat - O.lat) * O.kz, (l.exclusionRadius || 52) + 5]);
const works = Object.values(AREAS).flat();
const suns = new Map();
const solar = (gx, gz) => {
  const k = gx + '_' + gz;
  if (!suns.has(k)) {
    const f = `public/data/solar/p_${k}.bin`, b = fs.existsSync(f) ? fs.readFileSync(f) : null;
    suns.set(k, b ? solarParks(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).map(r => r[0]) : []);
  }
  return suns.get(k);
};

/** Does the segment a-b come closer than m to the rectangle of half sizes w, d round the origin? Exact but for the corners, where it errs on the safe side */
export function cuts(ax, az, bx, bz, w, d) {
  let t0 = 0, t1 = 1;
  for (const [p, q, h] of [[ax, bx - ax, w], [az, bz - az, d]]) {
    if (abs(q) < 1e-9) { if (abs(p) > h) return false; continue; }
    const a = (-h - p) / q, b = (h - p) / q;
    t0 = max(t0, min(a, b));
    t1 = min(t1, max(a, b));
  }
  return t0 <= t1;
}

/** Everything within r of a place, that a yard must not touch */
export function groundAt(x, z, r) {
  const polys = [], lines = [], cells = [];
  let seoul = false;
  for (let i = floor((x - r) / 500); i <= floor((x + r) / 500); i++) for (let j = floor((z - r) / 500); j <= floor((z + r) / 500); j++) {
    const c = cellOf(i, j);
    seoul ||= seoulChunk(i, j);
    for (const P of c.b) polys.push(P);
    for (const [hw, P] of c.r) for (let k = 0; k + 3 < P.length; k += 2) lines.push([P[k], P[k + 1], P[k + 2], P[k + 3], hw + ROAD]);
    for (const [ax, az, bx, bz] of railOf(i, j)) lines.push([ax, az, bx, bz, RAIL]);
  }
  for (const P of solar(floor(x / 16000), floor(z / 16000))) polys.push(P);
  for (const P of works) polys.push(P);
  const near = P => { for (let k = 0; k < P.length; k += 2) if (hypot(P[k] - x, P[k + 1] - z) < r + 60) return true; return inPoly(x, z, P); };
  const S = polys.filter(near), L = lines.filter(([a, b, c, d]) => cuts(a - x, b - z, c - x, d - z, r + 20, r + 20)), H = heroes.filter(h => hypot(h[0] - x, h[1] - z) < r + h[2]);
  // raster: 1 taken, 2 forest, 0 free
  const n = ceil(2 * r / CELL), R = new Uint8Array(n * n), x0 = x - r, z0 = z - r;
  const mark = (a, b, c, d, f) => { for (let i = max(0, floor((a - x0) / CELL)); i <= min(n - 1, floor((c - x0) / CELL)); i++) for (let j = max(0, floor((b - z0) / CELL)); j <= min(n - 1, floor((d - z0) / CELL)); j++) if (!R[j * n + i] && f(x0 + (i + .5) * CELL, z0 + (j + .5) * CELL)) R[j * n + i] = 1; };
  for (const P of S) { const X = P.filter((_, k) => !(k % 2)), Z = P.filter((_, k) => k % 2); mark(min(...X), min(...Z), max(...X), max(...Z), (a, b) => inPoly(a, b, P)); }
  for (const [a, b, c, d, m] of L) mark(min(a, c) - m, min(b, d) - m, max(a, c) + m, max(b, d) + m, (p, q) => { const ex = c - a, ez = d - b, t = max(0, min(1, ((p - a) * ex + (q - b) * ez) / (ex * ex + ez * ez || 1))); return hypot(a + ex * t - p, b + ez * t - q) < m; });
  for (const [a, b, m] of H) mark(a - m, b - m, a + m, b + m, (p, q) => hypot(p - a, q - b) < m);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!R[j * n + i]) { const c = lcAt(x0 + (i + .5) * CELL, z0 + (j + .5) * CELL); R[j * n + i] = c === WATER || c === 10 ? 1 : c === FOREST ? 2 : 0; }
  const at = (a, b) => { const i = floor((a - x0) / CELL), j = floor((b - z0) / CELL); return i < 0 || j < 0 || i >= n || j >= n ? 1 : R[j * n + i]; };
  return {
    seoul, at, houses: S.length,
    /** What the yard { x, z, sin, cos, w, d } touches: '' or the first thing found */
    clash(s) {
      const lx = (a, b) => (a - s.x) * s.cos - (b - s.z) * s.sin, lz = (a, b) => (a - s.x) * s.sin + (b - s.z) * s.cos;
      for (const P of S) {
        for (let k = 0, m = P.length; k < m; k += 2) { const q = (k + 2) % m; if (cuts(lx(P[k], P[k + 1]), lz(P[k], P[k + 1]), lx(P[q], P[q + 1]), lz(P[q], P[q + 1]), s.w / 2 + HOUSE, s.d / 2 + HOUSE)) return 'building'; }
        if (inPoly(s.x, s.z, P)) return 'building';
      }
      for (const [a, b, c, d, m] of L) if (cuts(lx(a, b), lz(a, b), lx(c, d), lz(c, d), s.w / 2 + m, s.d / 2 + m)) return 'way';
      for (const [a, b, m] of H) if (hypot(max(0, abs(lx(a, b)) - s.w / 2), max(0, abs(lz(a, b)) - s.d / 2)) < m) return 'landmark';
      for (let u = -s.w / 2; u <= s.w / 2; u += 5) for (let v = -s.d / 2; v <= s.d / 2; v += 5) if ([WATER, 10].includes(lcAt(s.x + u * s.cos + v * s.sin, s.z - u * s.sin + v * s.cos))) return 'water';
      return '';
    },
    /** Metres from a point to the nearest road, to turn the gate towards it */
    road(px, pz) { let best = Infinity; for (const [a, b, c, d, m] of L) { if (m === RAIL) continue; const ex = c - a, ez = d - b, t = max(0, min(1, ((px - a) * ex + (pz - b) * ez) / (ex * ex + ez * ez || 1))); best = min(best, hypot(a + ex * t - px, b + ez * t - pz) - m); } return best; },
  };
}
