// Anglers on the breakwaters, quays and piers of public/grounds/shore, by day and by night with a light stick on the rod, and somebody who mends nets on a quay that has no
// fishing village by it (those are ../quays.js). They stand on the crown as body.js of the shore builds it, at an edge without a wall, and never on the armour units: many a
// harbour forbids that, for one falls between them.
// ESTIMATED: how many of them stand at one place, and when.
import { crownOf } from '../../../../grounds/shore/body.js';
import { NOTE } from '../../../../grounds/shore/format.js';
import { piecesOf } from '../../../../grounds/shore/pieces.js';
import { store } from '../../../../grounds/shore/real.js';
import { working } from '../../calendar.js';
import { person } from '../../tasks.js';
import { angling, nightAngling, seaCalm, sitting } from '../../visitors/hours.js';
import { wearOn } from '../../visitors/dress.js';
import { once, planAt } from './place.js';

const { abs, atan2, floor, hypot, PI } = Math;
const SHARE = { units: .16, stone: .13, caisson: .13, quay: .07, deck: .1 };
const STAND = { wall: .52, stone: .6, units: .6, none: .5 }; // metres from the edge
const RAILED = .5;
const LEAST = 1.7;  // metres of crown
const DRY = .4;     // and over the water
const EACH = 3.2;   // metres from one rod to the next
const BOLLARD = { every: 8, from: 3 }; // of works.js, .7 m from the edge
const MENDS = .03;
const HARBOUR = 90; // metres round a small harbour that has menders already

/** Edges of a piece to fish from: { p, q, out, long, inset, from: metres along the run } in metres from the middle of the piece */
export function edgesOf(piece) {
  if (piece.notes & NOTE.bare) return [];
  const crown = crownOf(piece);
  const out = [];
  let from = piece.from || 0;
  for (let i = 1; i < crown.length; i++) {
    const [a, b] = [crown[i - 1], crown[i]];
    const step = hypot(b.left[0] + b.right[0] - a.left[0] - a.right[0], b.left[2] + b.right[2] - a.left[2] - a.right[2]) / 2;
    ['left', 'right'].forEach((side, k) => {
      const [p, q] = [a[side], b[side]];
      const long = hypot(q[0] - p[0], q[2] - p[2]);
      const wide = Math.min(...[a, b].map(s => hypot(s.left[0] - s.right[0], s.left[2] - s.right[2])));
      const shut = piece.notes & (k ? NOTE.right : NOTE.left); // a parapet
      if (shut || piece.open[i - 1] & (k + 1) || long < 1.5 || wide < LEAST) return;
      // square to the edge itself, which need not run along the middle line
      const n = [(q[2] - p[2]) / long, (p[0] - q[0]) / long];
      const e = (n[0] * b.n[0] + n[1] * b.n[2] < 0) === !k ? -1 : 1;
      out.push({ p, q, out: n.map(v => v * e), long, wide, from, inset: piece.kind === 'deck' ? RAILED : STAND[piece.faces[k]] });
    });
    from += step;
  }
  return out;
}

/** A place t metres along an edge and `inset` from it: { x, y, z } */
const on = (piece, { p, q, out, long }, t, inset) => {
  const [x, y, z] = p.map((v, i) => v + (q[i] - v) * t / long);
  return { x: piece.x + x - out[0] * inset, y, z: piece.z + z - out[1] * inset };
};

/** Off the bollards of a quay */
function clearOfBollards(t, from) {
  const d = ((from + t - BOLLARD.from) % BOLLARD.every + BOLLARD.every) % BOLLARD.every;
  return Math.min(d, BOLLARD.every - d) > .6;
}

const alongEdge = roles => function* anglers(piece, put, env, { day }, { seed, daily }) {
  const edges = edgesOf(piece);
  if (!edges.length) return;
  const edge = edges[floor(daily(2) * edges.length)];
  const n = Math.min(1 + floor(daily(3) * 2.6), Math.max(1, floor(edge.long / EACH)));
  const first = .6 + daily(4) * Math.max(0, edge.long - 1.2 - (n - 1) * EACH);
  for (let k = 0; k < n; k++) {
    const t = first + k * EACH;
    const at = on(piece, edge, t, edge.inset);
    if (t > edge.long - .3 || piece.faces.includes('wall') && !clearOfBollards(t, edge.from) || at.y < piece.water + DRY) continue;
    const { role, wear } = roles(daily(5 + k), day);
    put(person(role, at, atan2(...edge.out) + .3 * (daily(8 + k) - .5), seed + k, { wear }));
    yield;
  }
};

const BY_DAY = alongEdge(() => ({ role: 'caster' }));
const BY_NIGHT = alongEdge(() => ({ role: 'nightCaster' }));
const LOOKING = alongEdge((draw, day) => (draw < .5 ? { role: 'leaningWoman', wear: wearOn('woman', day) } : { role: 'leaningMan', wear: wearOn('man', day) }));

function* mender(piece, put, env, _, { seed, daily }) {
  const edge = edgesOf(piece).find(e => e.wide > 5 && e.long > 3);
  if (!edge) return;
  const at = on(piece, edge, edge.long * (.3 + .4 * daily(2)), 2.2);
  if (at.y > piece.water + DRY) put(person('mender', at, atan2(...edge.out) + PI + .6 * (daily(3) - .5), seed));
}

const plansOf = once(piece => {
  if (!SHARE[piece.kind]) return [];
  const share = SHARE[piece.kind];
  const plan = (key, when, crew) => planAt(piece, key, piece.r, when, (...a) => crew(piece, ...a));
  // a deck over a river or lake is for a walk: people lean on its rail
  if (piece.kind === 'deck' && piece.notes & NOTE.river) return [plan('pier', (clock, sun) => .12 * sitting(clock, sun), LOOKING)];
  return [plan('angler', (clock, sun) => share * angling(clock, sun), BY_DAY), plan('night', (clock, sun) => share * nightAngling(clock, sun), BY_NIGHT)];
});
const mendersOf = once(piece => [planAt(piece, 'mends', piece.r, (clock, sun) => (working(clock, sun) && seaCalm(clock) ? MENDS : 0), (...a) => mender(piece, ...a))]);

export const atShore = spots => (x, z, r) => store.near(x, z, r).filter(s => s.stations).flatMap(piecesOf).filter(p => abs(p.x - x) < r + p.r && abs(p.z - z) < r + p.r)
  .flatMap(p => [...plansOf(p), ...(p.kind === 'quay' && !spots?.near(p.x, p.z, HARBOUR).length ? mendersOf(p) : [])]);
