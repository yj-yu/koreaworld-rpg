// A glasshouse one can look into: a low wall, white ribs from wall to ridge, and the plants inside, green all winter. The shared mesh has no transparency, so the
// panes are a mesh of their own (../live/panes.js). The great houses of Sejong, Daejeon, Wando and Jinju are models of their own.
// ESTIMATED: size (12 by 7.2 m, 4.6 m to the ridge, as small display houses are built) and form.
import { hash, tint } from '../../nature/kit.js';
import { stand } from '../../retreats/stand.js';
import { DARKWOOD, PAPER, STONE, lamp } from '../../retreats/wood.js';
import { HOUSE } from '../places.js';
import { looksOf } from './bloom.js';
import { cactus, herb, palm, shrub, tree } from './forms.js';
import { PLANTS } from './species.js';
import { HOUSES } from './themes.js';

const [HU, HV] = HOUSE;
const FRAME = [.9, .92, .9];
const [SILL, EAVES, RIDGE] = [.75, 2.7, 4.6];
const DOOR = 1.1; // half width
const DRAW = { palm: h => (u, v, p, look, seed) => palm(h.far, u, .1, v, p, seed), cactus: h => (u, v, p, look, seed) => cactus(h.far, h.near, u, .1, v, p, seed) };

/** The panes, each four corners in the frame of the piece; the door stands open */
export function panes() {
  const out = [];
  for (const e of [-1, 1]) {
    const v = e * HV;
    const wall = (a, b, low) => out.push([[a, low, v], [b, low, v], [b, EAVES, v], [a, EAVES, v]]);
    if (e < 0) wall(-HU, HU, SILL);
    else { wall(-HU, -DOOR, SILL); wall(DOOR, HU, SILL); }
    out.push([[-HU, EAVES, v], [HU, EAVES, v], [HU, RIDGE, 0], [-HU, RIDGE, 0]]);
    const u = e * HU;
    out.push([[u, SILL, -HV], [u, SILL, HV], [u, EAVES, HV], [u, EAVES, -HV]], [[u, EAVES, -HV], [u, EAVES, HV], [u, RIDGE, 0], [u, RIDGE, 0]]);
  }
  return out;
}

function* frame(h) {
  const S = h.far;
  const deep = h.drop + .35;
  // floor and wall, open at the door in the middle of the front
  S.mark(1).box(0, -deep, 0, 2 * HU + .3, deep + .08, 2 * HV + .3, [.55, .53, .48], { top: [.5, .46, .38] }).mark();
  const side = (HU - DOOR) / 2;
  for (const [u, v, w, d] of [[0, -HV, 2 * HU, .2], [HU, 0, .2, 2 * HV], [-HU, 0, .2, 2 * HV], [DOOR + side, HV, 2 * side, .2], [-DOOR - side, HV, 2 * side, .2]]) S.box(u, .05, v, w, SILL - .05, d, tint(STONE, 1.15));
  yield;
  const bars = 6;
  for (let i = 0; i <= bars; i++) {
    const u = -HU + 2 * HU * i / bars;
    for (const e of [-1, 1]) {
      if (e > 0 && Math.abs(u) < DOOR) S.bar([u, 2.2, e * HV], [u, EAVES, e * HV], .035, .035, 4, FRAME);
      else S.bar([u, SILL, e * HV], [u, EAVES, e * HV], .035, .035, 4, FRAME);
      S.bar([u, EAVES, e * HV], [u, RIDGE, 0], .035, .035, 4, FRAME);
    }
    yield;
  }
  for (const [y, v] of [[EAVES, HV], [EAVES, -HV], [RIDGE, 0], [(EAVES + RIDGE) / 2, HV / 2], [(EAVES + RIDGE) / 2, -HV / 2]]) S.bar([-HU, y, v], [HU, y, v], .04, .04, 4, FRAME);
  for (const e of [-1, 1]) {
    for (const v of [-HV / 2, 0, HV / 2]) S.bar([e * HU, SILL, v], [e * HU, v ? (EAVES + RIDGE) / 2 : RIDGE, v], .03, .03, 4, FRAME);
    S.bar([e * HU, EAVES, -HV], [e * HU, EAVES, HV], .03, .03, 4, FRAME);
    S.bar([e * DOOR, .08, HV], [e * DOOR, EAVES, HV], .05, .05, 4, FRAME);
  }
  yield;
}

export function* house(piece, env, out, { state }) {
  const name = piece.place.houses[piece.n];
  const { plants, dry } = HOUSES[name];
  const h = stand(env, out, piece, { half: [HU, HV], fall: 1.5, move: false });
  if (!h) return;
  yield* frame(h);
  const [word, ...marks] = state.split(' ');
  const looks = looksOf(word);
  // beds along both long sides, a path between them
  const earth = dry ? [.74, .66, .5] : [.3, .23, .16];
  h.far.box(0, .06, -2.15, 2 * HU - 1, .12, 2.3, earth);
  for (const e of [-1, 1]) h.far.box(e * (DOOR + HU) / 2, .06, 2.15, HU - DOOR - .6, .12, 2.3, earth);
  let i = 0;
  for (const e of [-1, 1]) for (let k = 0; k < 7; k++) {
    if (e > 0 && Math.abs(k - 3) < 2) continue; // the way in
    const id = plants[i % plants.length];
    const p = PLANTS[id];
    const u = (k - 3) * 1.6;
    const v = e * (1.75 + .7 * hash(h.seed, i, 91));
    const seed = h.seed % 991 + i * 13;
    const look = looks[i % plants.length];
    if (DRAW[p.form]) DRAW[p.form](h)(u, v, p, look, seed);
    else (p.form === 'tree' ? tree : p.form === 'shrub' ? shrub : herb)(h.far, h.near, u, .15, v, p.form === 'tree' ? { ...p, high: 2.6 } : p, look, seed);
    i++;
    yield;
  }
  if (dry) for (let k = 0; k < 8; k++) h.near.rock(-5 + k * 1.4, .15, (k & 1 ? -1 : 1) * 2.9, .22, .16, .2, tint(STONE, 1.1), { seed: k + h.seed % 97, sides: 5, rows: 1 });
  h.far.box(0, 2.25, HV + .07, 2.1, .42, .06, DARKWOOD, { bottom: true });
  h.text(name, 0, HV + .105, .9, 2.35, .2, PAPER);
  if (marks.includes('d')) for (const u of [-3, 3]) lamp(h.far, u, 2.5, 0, .2);
  // walls stop walkers, the door does not
  h.wall(-HU, -HV, HU, -HV, .25, EAVES);
  for (const e of [-1, 1]) { h.wall(e * HU, -HV, e * HU, HV, .25, EAVES); h.wall(e * (DOOR + .4), HV, e * HU, HV, .25, EAVES); }
  h.floor(-HU, HU, 0, .1);
}
