// The world of public/villages/plan.js read from the map files: buildings and roads of the 500 m cells, land cover, bus stops. Level ground, because heights
// come from the net in the game. For tests/villages*.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { cellOf, inPoly, segD } from './korea-cells.mjs';
import { lcAt } from './korea-landcover.mjs';

const DIR = path.resolve(import.meta.dirname, '../../public/korea');
const NEIGHBOR = 400;

function* cells(x, z, r) {
  for (let i = Math.floor((x - r) / 500); i <= Math.floor((x + r) / 500); i++) {
    for (let j = Math.floor((z - r) / 500); j <= Math.floor((z + r) / 500); j++) yield cellOf(i, j);
  }
}

/** Distance from (x, z) to a building outline, 0 inside */
export function wallD(x, z, P) {
  if (inPoly(x, z, P)) return 0;
  let d = Infinity;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = Math.min(d, segD(x, z, P[j], P[j + 1], P[i], P[i + 1]));
  return d;
}

export function houseOf(pts, tall) {
  let area = 0;
  let x = 0;
  let z = 0;
  const n = pts.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    area += pts[j * 2] * pts[i * 2 + 1] - pts[i * 2] * pts[j * 2 + 1];
    x += pts[i * 2] / n;
    z += pts[i * 2 + 1] / n;
  }
  return { pts, x, z, area: Math.abs(area) / 2, tall };
}

export const mapWorld = {
  cover: (x, z) => { const c = lcAt(x, z); return c === 13 ? 3 : c === 255 ? 0 : c; },
  H: () => 0,
  road(x, z, r) {
    let best = null;
    for (const cell of cells(x, z, r + 250)) { // a long way belongs to the cell of its middle
      for (const [half, P] of cell.r) {
        for (let i = 0; i + 3 < P.length; i += 2) {
          const dx = P[i + 2] - P[i];
          const dz = P[i + 3] - P[i + 1];
          const t = Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
          const [a, b] = [P[i] + dx * t, P[i + 1] + dz * t];
          const d = Math.hypot(a - x, b - z) - half;
          if (d < (best?.d ?? r)) best = { x: a, z: b, d };
        }
      }
    }
    return best;
  },
  free(x, z, r) {
    if (this.cover(x, z) === 3 || this.road(x, z, r)) return false;
    for (const cell of cells(x, z, r + 120)) if (cell.b.some(P => wallD(x, z, P) < r)) return false;
    return true;
  },
  shops(x, z, r) {
    let n = 0;
    for (const cell of cells(x, z, r)) n += cell.s.filter(([a, b]) => Math.hypot(a - x, b - z) < r).length;
    return n;
  },
  houses(x, z, r) {
    const out = [];
    for (const cell of cells(x, z, r)) {
      cell.b.forEach((P, i) => {
        const h = houseOf(P, cell.bm[i]?.[1] ?? 5);
        if (Math.hypot(h.x - x, h.z - z) < r) out.push(h);
      });
    }
    return out;
  },
};

/** The bus stops of one 16 km tile as public/props-ext/korea-stops.js hands them over, v on those with at most two in 400 m */
export function stopsOf(gx, gz) {
  const file = path.join(DIR, `bs_${gx}_${gz}.json`);
  if (!fs.existsSync(file)) return [];
  const all = JSON.parse(fs.readFileSync(file, 'utf8')).map(s => ({ x: s[0] / 10, z: s[1] / 10, tx: s[2] / 1000, tz: s[3] / 1000, name: s[4] }));
  for (const s of all) if (all.filter(q => Math.hypot(q.x - s.x, q.z - s.z) < NEIGHBOR).length <= 2) s.v = 1;
  return all;
}
