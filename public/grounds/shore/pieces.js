// A run in short pieces for what is seen only from near by, so that the nearest ones are built and drawn first. They are cut once and stay the same objects.
import { NOTE, SLOPED } from './format.js';

// The moving-solids registry expects convex outlines. Use one strategy
// for a whole run: a legacy strip can rely on its neighbour's overlap.
const turn = (x, z, u, v) => x * v - z * u;

/** Can every drawn face be represented by one four-sided prism? */
export function fitsCrown(site) {
  // For sloping armour the setback is computed again at intermediate
  // stations and need not coincide with the original rendered edge.
  if (site.notes & NOTE.bare || site.faces.some(face => SLOPED.has(face))) return false;
  for (let i = 1; i < site.stations.length; i++) {
    const a = site.stations[i - 1], b = site.stations[i];
    const ax = a[0] - a[2], az = a[1] - a[3], bx = b[0] - b[2], bz = b[1] - b[3];
    const lx = b[0] - a[0], lz = b[1] - a[1], rx = b[2] - a[2], rz = b[3] - a[3];
    if (turn(ax, az, lx, lz) <= 1e-6 || turn(ax, az, rx, rz) <= 1e-6 ||
        turn(bx, bz, lx, lz) <= 1e-6 || turn(bx, bz, rx, rz) <= 1e-6) return false;
    if (ax * ax + az * az <= .16 || bx * bx + bz * bz <= .16) return false;
    const dx = lx + rx, dz = lz + rz, d2 = dx * dx + dz * dz;
    if (d2 < .01) return false;
    if (a[4] !== b[4]) {
      // A twisted quad cannot be represented by one ramp. Only use a
      // rise normal to both cross sections within 2 cm at all corners.
      const na = Math.hypot(ax, az), nb = Math.hypot(bx, bz);
      const fx = -az / na - bz / nb, fz = ax / na + bx / nb;
      const along = dx * fx + dz * fz;
      const skew = Math.max(Math.abs(ax * fx + az * fz), Math.abs(bx * fx + bz * fz));
      if (along < .1 || skew * Math.abs(b[4] - a[4]) > .02 * along) return false;
    }
  }
  return true;
}

const LONG = 18;      // metres of a piece
const BOTH = 10;      // of one that is all covered with armour units or stones

/** Stations no further apart than `most`: { s, mark (of the stretch before it), stretch } */
function finer(site, most) {
  const out = [{ s: site.stations[0], mark: 0, stretch: 0 }];
  for (let i = 1; i < site.stations.length; i++) {
    const [a, b] = [site.stations[i - 1], site.stations[i]];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] + b[2] - a[0] - a[2], b[1] + b[3] - a[1] - a[3]) / 2 / most - .01));
    for (let k = 1; k <= n; k++) out.push({ s: a.map((v, q) => v + (b[q] - v) * k / n), mark: site.open[i - 1], stretch: i - 1 });
  }
  return out;
}

const lengthTo = (a, b) => Math.hypot(b[0] + b[2] - a[0] - a[2], b[1] + b[3] - a[1] - a[3]) / 2;

export function piecesOf(site) {
  if (site.pieces) return site.pieces;
  const most = site.kind === 'groyne' || (site.faces[0] === 'units' && site.faces[1] === 'units') ? BOTH : LONG;
  const exactFloor = fitsCrown(site);
  const all = finer(site, most);
  const parts = [];
  let at = null;
  for (let i = 1; i < all.length; i++) {
    const long = lengthTo(all[i - 1].s, all[i].s);
    if (!at || at.long + long > most + .1) parts.push(at = { long: 0, stations: [all[i - 1].s], open: [] });
    at.long += long;
    at.stations.push(all[i].s);
    at.open.push(all[i].mark);
  }
  let run = 0;
  site.pieces = parts.map((p, n) => {
    const ends = (n ? 0 : site.notes & NOTE.tail) | (n < parts.length - 1 ? 0 : site.notes & NOTE.head);
    const [xs, zs] = [0, 1].map(k => p.stations.flatMap(s => [s[k], s[k + 2]]));
    const [x, z] = [xs, zs].map(v => (Math.min(...v) + Math.max(...v)) / 2);
    const piece = {
      ...site, ...p, x, z, n, exactFloor, k: `${site.k}/${n}`, from: run, notes: site.notes & ~(NOTE.head | NOTE.tail) | ends,
      r: Math.max(...p.stations.flatMap(s => [Math.hypot(s[0] - x, s[1] - z), Math.hypot(s[2] - x, s[3] - z)])) + 7,
    };
    run += p.long;
    return piece;
  });
  return site.pieces;
}
