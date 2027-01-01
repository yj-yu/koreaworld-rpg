// The hoarding along the mapped outline, or barriers along earthworks, and the gate at the nearest road.
// MEASURED: the outline. ESTIMATED: where the gate is, that it stands a little inside where the outline runs on a road, and that wide building land is only shut
// off beside roads and houses. Heights: public/grounds/construction/rules.js.
import { HOARDING } from '../../../../public/grounds/construction/rules.js';
import { atHouse, besideRoads, piecesOf, rounded, runsOf, sample, simplify } from '../barriers/clip.mjs';
import { grow } from '../../../../public/grounds/golf/surface.js';
import { cellOf } from '../../korea-cells.mjs';
import { area, fromSegment, inside, lengthOf } from '../shapes.mjs';

const INSETS = [.7, 3.5, 7]; // metres inside the outline that are tried in turn
const BESIDE = 8;            // metres, and up to twice as many, from a run that stands already, where no second one is set
const LONGEST = 30;          // metres of a piece
const OPEN = 1e5;            // square metres from which only the sides at roads and houses are shut off
const GAP = 40;              // metres between two runs that are joined
const BENDS = [0, 2, -2, 4, -4]; // metres the middle of such a piece may stand aside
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

const LEAP = 30;    // metres it crosses in a straight line where the outline leaves it no place
const DEEPEST = 10; // metres inside the outline that a closed hoarding goes to keep off the street
const BEND = 4;     // metres on both sides over which its direction is taken, so that it goes round corners
const CALM = 6;     // and over which it keeps to the deepest place

/** One closed hoarding: at each metre of the outline it stands as near to it as the streets and houses of the game let it, without gaps beside roads */
export function closedRound(ring, { around, why }) {
  const whole = area(ring) > 0 ? ring : [...ring].reverse();
  const P = sample([...whole, whole[0]], 1).slice(0, -1);
  const n = P.length;
  const inward = P.map((_, i) => {
    const [a, b] = [P[(i + n - BEND) % n], P[(i + BEND) % n]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
  const at = (i, d) => [P[i][0] + inward[i][0] * d, P[i][1] + inward[i][1] * d];
  const deep = P.map((_, i) => {
    for (let d = .7; d <= DEEPEST; d += .7) {
      const [x, z] = at(i, d);
      const [ux, uz] = inward[i].slice(2);
      const { roads, houses } = around.at(x, z);
      const to = besideRoads([x, z, ux, uz], roads);
      if (inside(x, z, whole) && to && to[0] === x && to[1] === z && !atHouse(to, [ux, uz], houses) && !why(x, z)) return d;
    }
    return 0;
  });
  // as deep as the deepest place beside it, so that no bend cuts back into the street
  const calm = deep.map((d, i) => d && Math.max(...Array.from({ length: 2 * CALM + 1 }, (_, k) => deep[(i + n + k - CALM) % n])));
  const first = Math.max(0, calm.indexOf(0));
  const out = [[]];
  for (let k = 0; k <= n; k++) {
    const i = (first + k) % n;
    if (calm[i]) out.at(-1).push(at(i, calm[i]));
    else out.push([]);
  }
  const runs = out.filter(Q => Q.length > 2).map(Q => simplify(Q, .5));
  // across a corner where no place was found the hoarding goes straight on, where no house or road is in its way
  const free = ([ax, az], [bx, bz]) => {
    const l = Math.hypot(bx - ax, bz - az), [ux, uz] = [(bx - ax) / l, (bz - az) / l];
    for (let t = .5; t < l; t += .5) {
      const [x, z] = [ax + ux * t, az + uz * t], { roads, houses } = around.at(x, z), to = besideRoads([x, z, ux, uz], roads);
      if (!to || to[0] !== x || to[1] !== z || atHouse(to, [ux, uz], houses) || why(x, z)) return false;
    }
    return l <= LEAP;
  };
  for (let i = 0; i < runs.length && runs.length > 1;) {
    const j = (i + 1) % runs.length;
    if (!free(runs[i].at(-1), runs[j][0])) { i++; continue; }
    runs[i] = [...runs[i], ...runs[j]];
    runs.splice(j, 1);
    if (j < i) i--;
  }
  return runs.map(unlooped);
}

const LOOP = 30; // metres; in a sharp corner the line can cross itself and close a small ring of fence there

/** A line without such rings: it turns where it meets itself */
function unlooped(P) {
  for (let i = 1; i < P.length; i++) {
    for (let j = P.length - 1; j > i + 1; j--) {
      const [[ax, az], [bx, bz], [cx, cz], [dx, dz]] = [P[i - 1], P[i], P[j - 1], P[j]];
      const by = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
      const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / by, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / by;
      if (!(t > 0 && t < 1 && u > 0 && u < 1) || lengthOf(P.slice(i, j)) > LOOP) continue;
      P = [...P.slice(0, i), [ax + (bx - ax) * t, az + (bz - az) * t], ...P.slice(j)];
      break;
    }
  }
  return P;
}

/**
 * Pieces across the gaps that runsRound leaves where a run gives way to a road, [[x, z] ...] each: from the end of a run to the nearest corner of another.
 * None crosses a road, leaves the site, or stands beside a run.
 */
export function linksOf(runs, ring, { around, why }) {
  const free = points => {
    const left = runsOf({ points }, around, { why: (x, z) => (inside(x, z, ring) ? why(x, z) : 'outside'), twins: { has: () => false }, lost: {} });
    return left.length === 1 && lengthOf(left[0].points) > lengthOf(points) - .1;
  };
  const out = [];
  const ends = runs.flatMap(run => [run[0], run.at(-1)].map(from => {
    const to = runs.filter(r => r !== run).flat().reduce((m, p) => (Math.hypot(p[0] - from[0], p[1] - from[1]) < Math.hypot(m[0] - from[0], m[1] - from[1]) ? p : m), [Infinity, 0]);
    return [from, to, Math.hypot(to[0] - from[0], to[1] - from[1])];
  }));
  for (const [from, to, long] of ends.filter(e => e[2] > .5 && e[2] < GAP).sort((a, b) => a[2] - b[2])) {
    const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    if ([...runs, ...out].some(run => run.some((p, n) => n && fromSegment(x, z, run[n - 1], p) < long * .4))) continue;
    const way = BENDS.map(d => (d ? [from, [x - (to[1] - from[1]) / long * d, z + (to[0] - from[0]) / long * d], to] : [from, to])).find(free);
    if (way) out.push(way);
  }
  return out;
}

/** The place of the gate, as near as can be to `entry` where that is known: { run, at (metres along it), x, z, yaw (its front looks out to the road) } or null */
export function gateOf(runs, lines, ring, entry) {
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
        if (entry) {
          const d = Math.hypot(x - entry[0], z - entry[1]);
          if (!best || d < best.d) best = { d, run, at: gone + t, x, z, ux, uz };
          continue;
        }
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

/** Opens the run nearest to a place in the street for a gate of `long` metres that faces it. The run is replaced in runs by what is left on both sides */
export function openAt(runs, [px, pz], long) {
  let best = null;
  for (const run of runs) {
    let gone = 0;
    for (let i = 1; i < run.length; i++) {
      const [[ax, az], [bx, bz]] = [run[i - 1], run[i]];
      const l = Math.hypot(bx - ax, bz - az);
      const [ux, uz] = [(bx - ax) / l, (bz - az) / l];
      const t = Math.max(long / 2, Math.min(l - long / 2, (px - ax) * ux + (pz - az) * uz));
      const d = Math.hypot(ax + ux * t - px, az + uz * t - pz);
      if (l > long && (!best || d < best.d)) best = { d, run, at: gone + t, x: ax + ux * t, z: az + uz * t, ux, uz };
      gone += l;
    }
  }
  const { run, at, x, z, ux, uz } = best;
  runs.splice(runs.indexOf(run), 1, ...parted(run, at, long));
  return { x, z, d: best.d, yaw: (px - x) * uz - (pz - z) * ux > 0 ? Math.atan2(uz, -ux) : Math.atan2(-uz, ux) };
}

/** The run without the opening of the gate */
function parted(run, at, long = DRIVE) {
  const [before, after] = [[run[0]], []];
  let gone = 0;
  for (let i = 1; i < run.length; i++) {
    const [a, b] = [run[i - 1], run[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const on = t => [a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l];
    const [from, to] = [at - long / 2 - gone, at + long / 2 - gone];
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
