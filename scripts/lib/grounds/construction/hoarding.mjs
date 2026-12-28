// The hoarding along the mapped outline, or barriers along earthworks, and the gate at the nearest road.
// MEASURED: the outline. ESTIMATED: where the gate is, that it stands a little inside where the outline runs on a road, and that wide building land is only shut
// off beside roads and houses. Heights: public/grounds/construction/rules.js.
import { HOARDING } from '../../../../public/grounds/construction/rules.js';
import { piecesOf, rounded, runsOf } from '../barriers/clip.mjs';
import { grow } from '../../../../public/grounds/golf/surface.js';
import { cellOf } from '../../korea-cells.mjs';
import { area, fromSegment, inside, lengthOf } from '../shapes.mjs';

const INSETS = [.7, 3.5, 7]; // metres inside the outline that are tried in turn
const BESIDE = 8;            // metres, and up to twice as many, from a run that stands already, where no second one is set
const LONGEST = 30;          // metres of a piece
const OPEN = 1e5;            // square metres from which only the sides at roads and houses are shut off
const SIGHT = 25;            // metres to these
export const DRIVE = 7;      // metres of a gate, two lorries wide
const HOMES = new Set([1, 2, 3]); // flats, homes, shops

/** Remembers where runs stand, in squares */
function createShut() {
  const squares = new Set();
  const at = v => Math.floor(v / BESIDE);
  return {
    add(P) {
      for (let i = 1; i < P.length; i++) {
        const [a, b] = [P[i - 1], P[i]];
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
        for (let k = 0; k <= n; k++) {
          const [x, z] = [at(a[0] + (b[0] - a[0]) * k / n), at(a[1] + (b[1] - a[1]) * k / n)];
          for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) squares.add((x + u) + ',' + (z + v));
        }
      }
    },
    has: (x, z) => squares.has(at(x) + ',' + at(z)),
  };
}

/** Runs of free ground just inside the outline, [[x, z] ...] each */
export function runsRound(ring, { size, room, around, twins, why }) {
  const out = [];
  const lost = {};
  const shut = createShut();
  const whole = area(ring) > 0 ? ring : [...ring].reverse();
  for (const d of INSETS) {
    const inner = grow(whole, -d);
    const reason = (x, z) => {
      if (size > OPEN && room.free(x, z) > SIGHT) return 'open land';
      if (shut.has(x, z)) return 'shut off already';
      if (!room.within(x, z) && !inside(x, z, whole)) return 'outside';
      return why(x, z);
    };
    const found = runsOf({ points: [...inner, inner[0]] }, around, { why: reason, twins, lost }).map(r => r.points).filter(P => lengthOf(P) > 4);
    out.push(...found);
    found.forEach(shut.add);
  }
  return out;
}

/** The place of the gate: { run, at (metres along it), x, z, yaw (its front looks out to the road) } or null */
export function gateOf(runs, lines, ring) {
  let best = null;
  const roads = lines.filter(l => !l.rail && l.kind <= 7);
  for (const run of runs) {
    let gone = 0;
    for (let i = 1; i < run.length; i++) {
      const [a, b] = [run[i - 1], run[i]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      for (let t = DRIVE / 2 + 1; t <= l - DRIVE / 2 - 1; t += 3) {
        const [x, z] = [a[0] + ux * t, a[1] + uz * t];
        for (const r of roads) {
          // a wide road is worth a longer way
          const d = fromSegment(x, z, r.a, r.b) - r.half - Math.min(4, r.half);
          if (!best || d < best.d - 1e-9) best = { d, run, at: gone + t, x, z, ux, uz };
        }
      }
      gone += l;
    }
  }
  if (!best) return null;
  const { run, at, x, z, ux, uz } = best;
  const out = inside(x + uz * 2, z - ux * 2, ring) ? [-uz, ux] : [uz, -ux];
  return { run, at, x, z, yaw: Math.atan2(out[0], out[1]) };
}

/** The run without the opening of the gate */
function parted(run, at) {
  const [before, after] = [[run[0]], []];
  let gone = 0;
  for (let i = 1; i < run.length; i++) {
    const [a, b] = [run[i - 1], run[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const on = t => [a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l];
    const [from, to] = [at - DRIVE / 2 - gone, at + DRIVE / 2 - gone];
    if (from >= 0 && from < l) before.push(on(from));
    if (to >= 0 && to < l) after.push(on(to));
    if (l <= from) before.push(b);
    if (l > to) after.push(b);
    gone += l;
  }
  return [before, after].filter(P => P.length > 1 && lengthOf(P) > 1);
}

/** Homes or shops within the distance that asks for the higher hoarding */
export function besideHomes([x, z]) {
  const r = HOARDING.near;
  for (let i = Math.floor((x - r) / 500); i <= Math.floor((x + r) / 500); i++) {
    for (let j = Math.floor((z - r) / 500); j <= Math.floor((z + r) / 500); j++) {
      const { b, bm } = cellOf(i, j);
      for (let n = 0; n < b.length; n++) {
        if (!HOMES.has(bm[n]?.[0])) continue;
        const P = b[n];
        for (let k = 0; k < P.length; k += 2) if (Math.hypot(P[k] - x, P[k + 1] - z) < r) return true;
      }
    }
  }
  return false;
}

/** Pieces ready for their rows: [[[x, z] ...] ...] */
export function piecesRound(runs, gate) {
  return runs.flatMap(run => (gate?.run === run ? parted(run, gate.at) : [run])).flatMap(points => piecesOf({ points }, LONGEST)).map(p => rounded(p.points));
}
