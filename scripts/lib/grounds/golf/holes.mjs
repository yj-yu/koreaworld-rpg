// Which tee, fairway and green belong together. The map does not say it: ESTIMATED from what lies nearest. The order of the holes is not known and not made up.
import { centroid, inside } from '../shapes.mjs';
import { hash } from '../../korea-cells.mjs';
import { edgeGap, gapTo, over } from './outline.mjs';

const BESIDE = 60;       // metres from a fairway to its green
const CARRY = 260;       // metres from a tee to its fairway
const SHORT = 230;       // and to the green of a short hole: par 3 of up to 230 m, course rating guide of the USGA
const NUMBERED = 700;    // a tee and a green with the same number of the map
const PACES = 4;         // metres from the pin to the edge: at least four paces, Committee Procedures of the Rules of Golf
const MARKS = [100, 150];
const SQUARE = 1000;

const between = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function near(items) {
  const cells = new Map();
  for (const s of items) {
    const k = Math.floor(s.middle[0] / SQUARE) + ',' + Math.floor(s.middle[1] / SQUARE);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(s);
  }
  return ([x, z]) => {
    const [i, j] = [Math.floor(x / SQUARE), Math.floor(z / SQUARE)];
    return [-1, 0, 1].flatMap(a => [-1, 0, 1].flatMap(b => cells.get(i + a + ',' + (j + b)) || []));
  };
}

const least = (items, cost, limit) => {
  let [best, low] = [null, limit];
  for (const s of items) {
    const c = cost(s);
    if (c < low) [best, low] = [s, c];
  }
  return best;
};

/** The two ends of a fairway: its corners farthest from each other */
function ends(P) {
  let best = [P[0], P[0]];
  for (const a of P) for (const b of P) if (between(a, b) > between(...best)) best = [a, b];
  return best;
}

/** Fairways get { green, start } where a green lies at one end, tees get { aim, green } */
export function link({ fairway, green, tee }) {
  for (const f of fairway) f.ends = ends(f.points);
  const [fairways, greens] = [near(fairway), near(green)];
  for (const g of green) {
    const f = least(fairways(g.middle), s => gapTo(...g.middle, s.points), BESIDE);
    if (!f) continue;
    g.fairway = f;
    const gap = Math.min(...f.ends.map(e => between(e, g.middle)));
    if (!f.green || gap < f.gap) Object.assign(f, { green: g, gap, start: between(f.ends[0], g.middle) > between(f.ends[1], g.middle) ? f.ends[0] : f.ends[1] });
  }
  for (const t of tee) {
    const same = t.tags.ref && least(greens(t.middle).filter(g => g.tags.ref === t.tags.ref), g => between(g.middle, t.middle), NUMBERED);
    const f = same ? same.fairway : least(fairways(t.middle).filter(s => s.start), s => between(s.start, t.middle), CARRY);
    const g = same || least(greens(t.middle).filter(s => !s.fairway), s => between(s.middle, t.middle), Math.min(SHORT, f ? between(f.start, t.middle) : SHORT));
    if (g && (same ? !f?.start || between(g.middle, t.middle) < SHORT : true)) Object.assign(t, { green: g, aim: g.middle });
    else if (f?.start) Object.assign(t, { green: f.green, aim: f.start });
  }
}

/** Back, middle or front tee (0, 1, 2) by the distance to the green */
export function colours(tee) {
  const holes = new Map();
  for (const t of tee) if (t.green) holes.set(t.green, [...(holes.get(t.green) || []), t]);
  for (const [g, all] of holes) {
    all.sort((a, b) => between(b.middle, g.middle) - between(a.middle, g.middle));
    all.forEach((t, i) => { t.colour = all.length === 1 ? 1 : i === all.length - 1 ? 2 : all.length > 2 && i === 0 ? 0 : 1; });
  }
}

/** The pin stands in the green, not at its edge */
export function pinOf(P) {
  const all = [...over(P, 1)].filter(p => inside(...p, P)).map(p => ({ p, gap: edgeGap(...p, P) }));
  const good = all.filter(q => q.gap >= PACES);
  const [x, z] = centroid(P).map(Math.round);
  return good.length ? good[Math.floor(hash(x, z) * good.length)].p : all.reduce((a, b) => (b.gap > a.gap ? b : a)).p;
}

/** Where a circle of r metres round the green crosses the fairway: both ends of its widest part inside */
function crossing(P, [x, z], r) {
  const n = Math.ceil(2 * Math.PI * r);
  const at = i => [x + r * Math.cos(i * 2 * Math.PI / n), z + r * Math.sin(i * 2 * Math.PI / n)];
  const inIt = Array.from({ length: n }, (_, i) => inside(...at(i), P));
  let best = null;
  for (let i = 0; i < n; i++) {
    if (!inIt[i] || inIt[(i || n) - 1]) continue;
    let k = 1;
    while (k < n && inIt[(i + k) % n]) k++;
    if (!best || k > best.k) best = { i, k };
  }
  return best && best.k > 8 && best.k < 90 ? [at(best.i - 2), at(best.i + best.k + 1)] : [];
}

/** Stakes at the edges of a fairway, in a straight line from the middle of the green as they are measured for play */
export function stakesOf(f) {
  if (!f.green) return [];
  return MARKS.flatMap(metres => crossing(f.points, f.green.middle, metres).map(([x, z]) => {
    const [dx, dz] = [x - f.green.middle[0], z - f.green.middle[1]];
    return { x, z, metres, dir: Math.atan2(dx, dz) };
  }));
}

/** Half the distance of the tee markers, up to 2.5 m, both on the turf */
export function markersAt(P, [x, z], dir) {
  for (let d = 2.5; d > .9; d -= .25) if ([-1, 1].every(s => gapTo(x + s * d * Math.cos(dir), z - s * d * Math.sin(dir), P) === 0 && edgeGap(x + s * d * Math.cos(dir), z - s * d * Math.sin(dir), P) > .4)) return d;
  return 0;
}
