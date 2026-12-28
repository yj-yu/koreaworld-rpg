// A run in short pieces for what is seen only from near by, so that the nearest ones are built and drawn first. They are cut once and stay the same objects.
import { NOTE } from './format.js';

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
      ...site, ...p, x, z, n, k: `${site.k}/${n}`, from: run, notes: site.notes & ~(NOTE.head | NOTE.tail) | ends,
      r: Math.max(...p.stations.flatMap(s => [Math.hypot(s[0] - x, s[1] - z), Math.hypot(s[2] - x, s[3] - z)])) + 7,
    };
    run += p.long;
    return piece;
  });
  return site.pieces;
}
