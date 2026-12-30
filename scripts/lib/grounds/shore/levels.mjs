// Heights of a run and its cut into sites of the game
import { NOTE, OPEN } from '../../../../public/grounds/shore/format.js';
import { STEP, middleOf, thin } from './axis.mjs';

const OVER = .14;    // metres a deck lies over the ground of the game
const RAMP = 1 / 8;  // from the land up to the top of a run
const FALL = 1 / 4;  // and down from higher land
const LONG = 56;     // metres of a site at most
const MANY = 10;     // stations of a site at most

/** Tops of the stations over the sea. start, end: height of the land at which the run begins or ends, or null at a free end */
export function tops(facts, want, start, end) {
  const out = facts.map((f, i) => {
    let top = want;
    for (const [land, d] of [[start, i], [end, facts.length - 1 - i]]) if (land !== null) top = Math.min(top, Math.max(land + OVER, 0) + d * STEP * RAMP);
    return Math.max(top, f.water + .3 < f.high || !f.wet ? f.high + OVER : -9);
  });
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1] - STEP * FALL);
  for (let i = out.length - 2; i >= 0; i--) out[i] = Math.max(out[i], out[i + 1] - STEP * FALL);
  return out;
}

/** base: what all sites of the run share. stations: [lx, lz, rx, rz, top] each, marks and bare for every station, ends: [tail, head] free */
export function cut(base, stations, marks, bare, ends) {
  const change = i => i > 0 && (marks[i] !== marks[i - 1] || bare[i] !== bare[i - 1]);
  const kept = thin(stations, i => change(i));
  const sites = [];
  let at = null;
  for (let q = 1; q < kept.length; q++) {
    const [i, j] = [kept[q - 1], kept[q]];
    const m = Math.ceil((i + j) / 2); // a stretch is like the middle of it
    const length = Math.hypot(...[0, 1].map(k => middleOf(stations[j])[k] - middleOf(stations[i])[k]));
    if (!at || at.bare !== bare[m] || at.long + length > LONG || at.stations.length >= MANY) {
      at = { bare: bare[m], long: 0, from: i, stations: [stations[i]], open: [] };
      sites.push(at);
    }
    at.long += length;
    at.to = j;
    at.stations.push(stations[j]);
    at.open.push(marks[m]);
  }
  return sites.map(({ bare: laid, from, to, stations: S, open }) => ({
    ...base, stations: S, open,
    notes: base.notes | (laid ? NOTE.bare : 0) | (ends[0] && from === 0 ? NOTE.tail : 0) | (ends[1] && to === stations.length - 1 ? NOTE.head : 0),
  }));
}

export const marksOf = (left, right) => (left ? OPEN.left : 0) | (right ? OPEN.right : 0);
