// The spillway where it crosses the crest: an ogee sill between piers, with gates or open, a bridge over it. In a gravity dam the water shoots down the body, beside an
//   embankment it goes on in a chute (chute.js). An open sill lies at the level of the full lake (물넘이), gates hold the lake above theirs.
// ESTIMATED: ogee, piers, bridge, hoists; the number and size of gates where none are published.
import { sheet } from '../../countryside/hill/frame.js';
import { tint } from '../../nature/kit.js';
import { floorOf } from './chute.js';
import { DARK, PALE, STEEL, WET, gateColour, poured } from './colours.js';
import { fitOf } from './fit.js';
import { tainter } from './gates.js';
import { partFrame } from './line.js';
import { blockSpan, walkable } from './solid.js';

const DECK = .5;

const LEAST_GATE = 1.2;

/** { sill: metres above the sea, gate: height of the leaf on it, 0 for an open one }. Nothing can be dug into the ground of the game,
 *  so a sill is never deeper than the ground or the floor of the chute behind it */
function sillOf(dam, fit) {
  const top = fit.water + .4;
  const under = dam.kind === 'wall'
    ? Math.max(...Array.from({ length: dam.wide + 1 }, (_, k) => [-2, 1, 4].map(d => fit.ground(dam.spill + k, d))).flat())
    : floorOf(dam, fit).at(dam.crest / 2 + 2.5);
  const sill = Math.max(top - dam.gate, under + .25);
  return dam.bays && top - sill >= LEAST_GATE ? { sill, gate: top - sill } : { sill: fit.water + .02, gate: 0 };
}

export function* over(part, env, out) {
  const { dam, from, to, count, pitch, nth, of } = part;
  const fit = fitOf(dam, env);
  const f = partFrame(part, env);
  const { far, near } = out;
  const half = dam.crest / 2;
  const { sill, gate } = sillOf(dam, fit);
  const crest = Math.max(fit.crest, fit.water + .8);
  const through = dam.kind === 'wall';
  const pier = gate ? Math.min(pitch * .24, Math.max(1, dam.bay * .16)) : .8;
  const end = half + 2.5;
  const low = Math.min(fit.water - 1.4, sill - .6);
  /** Valley side of the ogee at a place of the crest: [[v, y] ...] */
  function fall(i) {
    if (!through) return [[half * .6, sill - .5], [end + .1, floorOf(dam, fit).at(end)]];
    let d = half;
    const at = q => sill - 1 - (q - half) / dam.outward;
    while (d < dam.run && at(d) > fit.ground(i, d) + 1) d += .5;
    const foot = Math.max(at(d), fit.ground(i, d) + .3);
    // the lip at the foot throws the water clear
    const over = (q, y) => Math.max(y, fit.ground(i, q) + .15);
    return [[half, over(half, sill - 1)], [(half + d) / 2, over((half + d) / 2, at((half + d) / 2))], [d, foot], [d + 2.5, foot + .5], [d + 2.6, Math.min(foot, fit.ground(i, d + 2.6)) - .3]];
  }
  f.zero(far);
  f.zero(near);
  for (let k = 0; k < count; k++) {
    const u = (k + .5 - count / 2) * pitch;
    const [a, b] = [k, k + 1].map(e => [[-half - 1.6, low], [-half - .6, sill - .15], [-half * .3, sill], ...fall(from + (to - from) * e / count)]);
    const tone = poured(dam.look, nth + k, 1);
    sheet(far, a.map(([v, y], j) => [[u - pitch / 2, y, v], [u + pitch / 2, b[j][1], b[j][0]]]), row => (row < 2 ? WET : tint(tone, row > 3 ? .84 : .92)));
    if (gate) tainter(far, near, { u, v: -half * .5, y: sill, wide: pitch - pier, high: gate, colour: gateColour(dam.look) });
    yield;
  }
  // piers stand between two bays and at both ends of the whole row
  for (let k = nth ? 1 : 0; k <= count; k++) {
    const u = (k - count / 2) * pitch;
    const outer = nth + k === 0 || nth + k === of;
    const [a, b] = [outer ? -half - Math.min(6, dam.freeboard * dam.inward + 1) : -half - 1.4, end];
    const foot = Math.min(low, fit.ground(from + (to - from) * k / count, end)) - .2;
    far.box(u, foot, (a + b) / 2, pier, crest - DECK - foot + (outer ? DECK + .02 : 0), b - a, poured(dam.look, nth + k, 2));
    if (through) {
      const i = from + (to - from) * k / count;
      const [foot3] = fall(i).slice(-3);
      const wallTop = v => sill - 1 - (v - half) / dam.outward + 2.2;
      const slab = [[end, crest - DECK], [end, foot], [foot3[0], foot3[1] - 1], [foot3[0], wallTop(foot3[0])]];
      if (outer && foot3[0] > end + 1) side(far, u, pier, slab, tint(poured(dam.look, k, 2), .95));
    }
  }
  yield;
  // the bridge
  const wide = count * pitch;
  const deck = Math.max(1.8, Math.min(dam.crest, through ? 6 : 4));
  far.box(0, crest - DECK, 0, wide, DECK, deck, tint(PALE, .92), { bottom: true, top: PALE });
  for (const e of [-1, 1]) {
    far.box(0, crest + 1.02, e * (deck / 2 - .08), wide, .07, .07, STEEL, { bottom: true });
    near.box(0, crest + .55, e * (deck / 2 - .08), wide, .05, .05, STEEL, { bottom: true });
    const n = Math.max(2, Math.round(wide / 2));
    for (let k = 0; k <= n; k++) near.box((k / n - .5) * (wide - .1), crest, e * (deck / 2 - .08), .06, 1.05, .06, STEEL);
  }
  if (gate) {
    for (let k = 0; k < count; k++) {
      const u = (k + .5 - count / 2) * pitch;
      far.box(u, crest, deck / 2 - .9 + .2, Math.min(3, pitch * .4), 1.5, 1.3, tint(PALE, .97), { top: DARK });
    }
  }
  const [y0, y1] = [[-deck / 2, crest], [deck / 2, crest]];
  for (let i = Math.floor(from); i < Math.ceil(to); i++) if (i + .5 > from && i + .5 <= to + .5) walkable(fit, out, i, [y0, y1], [y0, y1]);
  blockSpan(dam.line, out, from, to, -half - 1.4, end, crest - DECK - .1);
}

/** An upright plate across u of thickness wide, outlined by [v, y] going round */
function side(S, u, wide, P, colour) {
  for (const e of [-1, 1]) {
    const Q = P.map(([v, y]) => [u + e * wide / 2, y, v]);
    if (e > 0) S.quad(Q[0], Q[3], Q[2], Q[1], colour);
    else S.quad(...Q, colour);
  }
  const [a, b] = [P[0], P[3]];
  S.quad([u - wide / 2, a[1], a[0]], [u - wide / 2, b[1], b[0]], [u + wide / 2, b[1], b[0]], [u + wide / 2, a[1], a[0]], tint(colour, 1.08));
}
