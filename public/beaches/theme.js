// What stands on the beaches of the mainland, as a theme of the countryside (public/countryside/index.js): drawn by the shared mesh of the nature details, no draw
// call of its own. One site for every 40 m of beach near the player. What stands there follows the day, the hour and the sea: now.js.
import { measure, packSurvey } from './ground.js';
import { createHand, taken } from './hand.js';
import { life } from './life.js';
import { nowOf } from './now.js';
import { near, within } from './places.js';
import { HALF, middleOf, piecesOf, rolesOf, stretches, surfed } from './plan.js';
import { SOFT } from './shapes/colours.js';
import { forget, note } from './stands.js';
import * as dune from './shapes/dune.js';
import * as guard from './shapes/guard.js';
import * as pine from './shapes/pine.js';
import * as rent from './shapes/rent.js';
import * as strand from './shapes/strand.js';
import * as surfing from './shapes/surfing.js';
import * as wash from './shapes/wash.js';
import * as winter from './shapes/winter.js';

export const id = 'beach';
export const R = 320;
export const FINE = 42;
/** A stretch whose hour is over is taken away */
export const follows = 'at:';
export const LOOKS = 4; // stretches measured in one look, twice a second
const ROOM = HALF + 16; // metres round the middle of a stretch that its pieces stay in
/** Pieces that run along the shore, and how far to both sides */
const LONG = { wrack: 20, shells: 20, ripples: 8, trap: 20, ropeFence: 20, boardWalk: 20, sedge: 8, vitex: 8 };
/** Pieces of cloth, foam, sand, wood and plants, which do not wear like painted steel */
const UNPAINTED = new Set(['stall', 'stacks', 'trap', 'driftwood', 'sedge', 'vitex', 'wrack', 'shells', 'ripples', 'rack', 'lesson']);
export const SHAPES = { ...guard, ...wash, ...rent, ...winter, ...dune, ...pine, ...strand, ...surfing };

export { load } from './places.js';

/** The point of the line nearest to the middle of a stretch */
export const pointOf = (b, i) => Math.min(b.L.length - 1, Math.round(middleOf(b, i) / b.long * (b.L.length - 1)));

/** Numbers of the stretches of a beach within r of a point */
export function around(b, x, z, r) {
  const out = [];
  for (let i = 0; i < stretches(b); i++) {
    const [px, pz] = b.L[pointOf(b, i)];
    if (Math.hypot(px - x, pz - z) < r + ROOM) out.push(i);
  }
  return out;
}

// The parasol theme runs inside this radius and shares our ground. Hold
// both records until even the main nature pool's last job has gone.
const active = new WeakMap();
function retire(beaches, b) {
  packSurvey(b);
  b.kept = b.now = null;
  forget(b);
  beaches.delete(b);
}

export function sites(list, x, z, r, env) {
  let beaches = active.get(list);
  if (!beaches) active.set(list, beaches = new Set());
  for (const b of beaches) if (!within(b, x, z, R + 160 + ROOM)) retire(beaches, b);
  life.tick(list, env);
  const out = [];
  const left = { n: LOOKS };
  for (const b of near(list, x, z, r + ROOM)) {
    beaches.add(b);
    const now = nowOf(b, env);
    b.kept ||= new Map(); // number of a stretch -> its name now and the one before, which goes when the new one stands
    for (const i of around(b, x, z, r)) {
      const g = measure(env, b, i, left);
      if (!g) continue;
      const k = `${follows}${b.id},${i},${g.mark},${now.words}${rolesOf(b, i).report ? now.report : ''}`;
      const names = b.kept.get(i);
      if (names?.[0] !== k) b.kept.set(i, [k, names?.[0]]);
      const [px, pz] = b.L[pointOf(b, i)];
      out.push({ k, was: b.kept.get(i)[1], x: px, z: pz, r: ROOM, b, i, g, now });
    }
  }
  return out;
}

export function away(list) {
  const beaches = active.get(list);
  if (beaches) for (const b of beaches) retire(beaches, b);
  return life.stop(list);
}

export function* build({ k, b, i, g, now }, env, out) {
  const h = createHand(env, out, b, g);
  const towers = new Set();
  for (const { shape, a, d, back, turn = 0, r, rough, low, o } of piecesOf(b, i, now)) {
    const at = d ?? g.deep + back;
    // a narrow beach has no room for what stands in the middle of the sand, and what belongs to its back keeps off the waves
    if (d > g.deep - 2 || back !== undefined && at < 7) continue;
    if (!h.at(a, at, { turn, r, rough, low, long: LONG[shape] })) continue;
    if (shape === 'grove') o.free = (dx, dz) => { const [px, pz] = h.point(dx, dz); return env.free(px, pz, 1.2) && !taken(b, px, pz, 1.2) && env.H(px, pz) > .8; };
    const glow = UNPAINTED.has(shape) ? SOFT : 0;
    out.far.mark(0, glow);
    out.near.mark(0, glow);
    SHAPES[shape](h, o);
    if (shape === 'tower') towers.add(0);
    yield;
  }
  note(b, 'tower', i, `${id}:${k}`, g, towers);
  if (now.state.phase === 'summer') {
    // the edge of the bathing water, 40 m out, never farther than the water reaches
    if (!surfed(b, middleOf(b, i), HALF) && h.afloat(0, 40, 0, 20)) guard.buoys(out.far, 40);
  }
}
