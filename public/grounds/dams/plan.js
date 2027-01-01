// The parts of a dam as sites of their own, so that the nearest are drawn first and none is too big. Bodies are seen from far (skyline.js), furniture from near (theme.js).
//   ESTIMATED: where the furniture stands: intake and gauge at a third or two thirds of the crest, boards at both ends, stairs near the middle, a lamp every 48 m.
import { edgeOf } from './line.js';

const SECTION = 2; // intervals between stations in one section of a body
const PIECE = 16;  // metres of a chute in one part
const WIDEST = 27; // metres of a row of bays in one part
const SPAN = 12;   // metres between the piers of the footbridge over an open sill
const TOWER_OUT = 9; // metres from the water line on the slope to the intake tower
const HAS_FURNITURE = new Set(['fill', 'rock', 'faced', 'dike', 'wall']);

/** Lake side: metres from the line to where the body goes under the water for good */
const lakeReach = dam => edgeOf(dam) + (dam.freeboard + 1.5) * dam.inward;

/** A part between two stations, its middle d metres across the line, and how far it reaches from there */
function part(dam, kind, from, to, d, r, more) {
  const { line } = dam;
  const [x, z] = line.at((from + to) / 2, d);
  const [a, b] = [Math.floor(from), Math.max(Math.floor(from) + 1, Math.ceil(to))];
  return { kind, dam, from, to, d, x, z, r, yaw: line.yaw(a, b), k: `${dam.k},${kind},${Math.round(from * 10)},${Math.round(d)}`, ...more };
}

/** Whether the interval after station i can have a body: nothing in the way at either end */
const solidAt = (dam, i) => dam.valley[i] > 0 && dam.valley[i + 1] > 0;
/** and not where the spillway crosses it as an open sill */
const inSpill = (dam, i) => dam.wide > 0 && !dam.mouth && i >= dam.spill && i < dam.spill + dam.wide;

function* bodies(dam) {
  const { line, wide } = dam;
  const kind = { weir: 'weir', sluice: 'sluice', wall: 'wall' }[dam.kind] || 'bank';
  const through = kind === 'wall';
  for (let i = 0; i < line.last;) {
    if (!solidAt(dam, i) || inSpill(dam, i)) {
      i++;
      continue;
    }
    let to = i + 1;
    while (to < line.last && to - i < SECTION && solidAt(dam, to) && !inSpill(dam, to)) to++;
    const reach = Math.max(...Array.from({ length: to - i + 1 }, (_, k) => Math.max(dam.valley[i + k], dam.lake[i + k])), lakeReach(dam));
    yield part(dam, kind, i, to, 0, Math.hypot((line.s[to] - line.s[i]) / 2, reach) + 2);
    i = to;
  }
  if (!wide) return;
  const to = dam.spill + wide;
  const across = line.s[to] - line.s[dam.spill];
  if (!dam.mouth) {
    // bays side by side, a few in each part
    const { count, pitch } = baysOf(dam);
    const per = Math.max(1, Math.floor(WIDEST / pitch));
    const deep = through ? dam.run : dam.crest / 2 + 6;
    for (let k = 0; k < count; k += per) {
      const n = Math.min(per, count - k);
      yield part(dam, 'over', dam.spill + wide * k / count, dam.spill + wide * (k + n) / count, 0, Math.hypot(n * pitch / 2 + 2, Math.max(deep, lakeReach(dam) + 2)) + 3, { nth: k, count: n, of: count, pitch });
    }
  }
  if (through) return;
  const [from, end] = [chuteStart(dam), dam.run];
  const pieces = Math.max(1, Math.round((end - from) / PIECE));
  for (let k = 0; k < pieces; k++) {
    const [a, b] = [from + (end - from) * k / pieces, from + (end - from) * (k + 1) / pieces];
    yield part(dam, 'chute', dam.spill, to, (a + b) / 2, Math.hypot((b - a) / 2, across / 2 + 1.5) + 2.5, { a, b, nth: k, of: pieces });
  }
}

/** The bays of the spillway: how many side by side, and the metres from one to the next */
function baysOf(dam) {
  const across = dam.line.s[dam.spill + dam.wide] - dam.line.s[dam.spill];
  const count = dam.bays || Math.max(1, Math.round(across / SPAN));
  return { count, pitch: across / count };
}

/** Metres from the crest line at which the chute begins */
export const chuteStart = dam => dam.mouth || dam.crest / 2 + 2.5;

/** Metres from the middle of an interval to the farthest corner of its crest: more than half its length where the line bends */
function cornerOf(line, i, edge) {
  const [x, z] = line.at(i + .5);
  return Math.max(...[i, i + 1].flatMap(k => [-edge, edge].map(d => Math.hypot(line.at(k, d)[0] - x, line.at(k, d)[1] - z))));
}

function* furniture(dam) {
  if (!HAS_FURNITURE.has(dam.kind)) return;
  const { line, look, town } = dam;
  const edge = edgeOf(dam);
  const last = line.last;
  const free = i => i >= 0 && i < last && solidAt(dam, i) && !inSpill(dam, i);
  /** The place nearest to a share of the crest where there is a body, in the middle of an interval */
  const spot = (share, off = 0) => {
    for (let k = 0; k < last; k++) for (const e of [1, -1]) if (free(Math.floor(share * last) + off + e * k)) return Math.floor(share * last) + off + e * k + .5;
    return null;
  };
  if (dam.kind !== 'dike' && (look % 3 || town)) {
    for (let i = 0; i < last; i++) if (free(i)) yield part(dam, 'rail', i, i + 1, 0, cornerOf(line, i, edge) + .5);
  }
  const where = look % 2 ? .34 : .66;
  const at = (kind, share, d, r, off) => {
    const i = spot(share, off);
    return i === null ? null : part(dam, kind, i, i, d, r);
  };
  const lake = -(edge + dam.freeboard * dam.inward);
  const list = [
    dam.intake === 2 && at('tower', where, dam.kind === 'wall' ? -dam.crest / 2 - 2.5 : lake - TOWER_OUT, 6 - lake + TOWER_OUT),
    dam.intake === 1 && at('intake', where, lake, 4 - lake + dam.freeboard),
    dam.kind !== 'dike' && at('gauge', where, lake, 4 + dam.freeboard * dam.inward, 1),
    at('warning', .02, -edge + .3, 2),
    dam.kind !== 'dike' && at('buoy', .5, -edge + .3, 2),
    last > 5 && at('warning', .98, -edge + .3, 2),
    dam.name && at('name', dam.spill > last / 2 ? .02 : .98, edge - .6, 3),
    dam.kind !== 'wall' && dam.level + dam.freeboard - dam.floor > 4 && at('stairs', .5, edge, Math.max(...dam.valley) + 4),
  ];
  for (const p of list) if (p) yield p;
  if (town) for (let i = 1; i < last; i += 4) if (free(i)) yield part(dam, 'lamp', i + .5, i + .5, edge - .35, 3);
}

/** Seen from afar: these belong to skyline.js, all others to theme.js */
export const FAR = new Set(['bank', 'wall', 'over', 'chute', 'weir', 'sluice', 'tower']);

export const partsOf = dam => [...bodies(dam), ...furniture(dam)];
