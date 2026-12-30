// Terraces of jars (jangdok) with pepper paste, bean paste and soy sauce, and the racks where soybean blocks hang in straw.
// On clear days the lids stand open to the sun; from the first lunar month blocks of meju float in brine with red peppers and charcoal (lady.khan.co.kr 201104041436401,
// imaeil.com 2015120501512604356). Pepper paste is stirred with a wooden paddle (jjan.kr 20031201107242). Outlines of the jars: public/countryside/yard/regions.js.
// ESTIMATED: how many jars, sizes, which stand open.
import { hash, mix, tint } from '../../nature/kit.js';
import { lathe } from '../../countryside/yard/parts.js';
import { JARS } from '../../countryside/yard/regions.js';
import { stand } from '../../retreats/stand.js';
import { POST, shed } from '../shed.js';

const STONE = [.6, .58, .53];
const PASTES = [[.45, .09, .05], [.5, .33, .15], [.1, .06, .04]]; // pepper, bean, soy sauce
const BLOCK = [.6, .45, .27];
const STRAW = [.78, .68, .42];
const ROWS = 4;
const COLUMNS = 8;
const PITCH = [1.12, 1.28];
const STEP = .22;
const lidOff = (seed, i) => hash(seed, i, 675) < .75;
const across = i => (i % COLUMNS - (COLUMNS - 1) / 2) * PITCH[0];
const along = row => ((ROWS - 1) / 2 - row) * PITCH[1];

// Only the front row can be reached from the yard. Keep the daily starting
// column, then walk along the row to an open jar away from the other paddle.
function firstOpen(seed, start, occupied = -1) {
  for (let n = 0; n < COLUMNS; n++) {
    const i = (start + n) % COLUMNS;
    if (i !== occupied && lidOff(seed, i)) return i;
  }
  return -1;
}

export function stirringJar(seed, count, visitor = false, withWorker = false) {
  const start = ((seed + count) % COLUMNS + COLUMNS) % COLUMNS;
  const occupied = withWorker ? firstOpen(seed, start) : -1;
  const i = firstOpen(seed, start + (visitor ? 3 : 0), occupied);
  return i < 0 ? null : { u: across(i), v: along(0) };
}

/** Middle, height and paste of every jar; the higher ones behind */
export const setOut = seed => Array.from({ length: ROWS * COLUMNS }, (_, i) => {
  const row = Math.floor(i / COLUMNS);
  return {
    i, row, u: across(i), v: along(row), y: row * STEP,
    tall: .55 + row * .11 + .1 * hash(seed, i, 671), paste: Math.floor(hash(seed, i, 672) * 3),
  };
});

function lid(S, x, y, z, r, c, sides) {
  lathe(S, x, y, z, [[r * 1.18, 0], [r * 1.08, .05], [0, .13]], sides, [tint(c, .85), tint(c, 1.2)]);
}

export function* terrace(piece, env, out, { open, brine }) {
  const h = stand(env, out, piece, { half: [4.5, 2.4], fall: 1.4 });
  if (!h) return;
  const style = JARS[piece.place.ware === 'gochujang' ? 'west' : 'middle'];
  const mouth = style.line.at(-1)[0];
  for (let row = 0; row < ROWS; row++) {
    const v = along(row);
    const top = row * STEP + .08;
    h.far.box(0, -h.drop - .2, v, COLUMNS * PITCH[0] + .3, top + h.drop + .2, PITCH[1] + .01, tint(STONE, .9), { top: tint(STONE, 1.08) });
    for (let k = 0; k < 14; k++) h.near.rock(-4.3 + k * .66, top - .11, v + PITCH[1] / 2, .34, .11, .07, tint(STONE, .75 + .4 * hash(k, row, 673)), { seed: k + row * 20, sides: 5, rows: 1, rough: .15 });
  }
  yield;
  for (const { i, u, v, y, tall, paste } of setOut(piece.seed)) {
    const c = tint(style.glaze, .85 + .35 * hash(piece.seed, i, 674));
    const [r, foot] = [mouth * tall, y + .08];
    lathe(h.far, u, foot, v, style.line.map(([a, b]) => [a * tall, b * tall]), 7, [tint(c, .85), c, tint(c, 1.18)]);
    if (open && lidOff(piece.seed, i)) {
      // the lid leans on its jar, a net keeps the flies out
      const what = brine && paste ? PASTES[2] : PASTES[paste];
      h.far.bar([u, foot + tall - .05, v], [u, foot + tall - .04, v], r * .93, r * .93, 7, mix(what, [.8, .8, .78], .12), 1);
      if (brine && paste) for (let k = 0; k < 3; k++) h.near.box(u + r * .4 * Math.cos(k * 2.1), foot + tall - .06, v + r * .4 * Math.sin(k * 2.1), .13, .05, .1, k < 2 ? BLOCK : [.6, .08, .05], { yaw: k });
      const a = r * 1.15;
      h.near.bar([u + style.line[1][0] * tall + .1, y + .1 + a * .9, v + .1], [u + style.line[1][0] * tall + .16, y + .14 + a * .9, v + .13], a, a * .9, 8, c, 2);
    } else lid(h.far, u, foot + tall * .98, v, r, c, 7);
    h.solid(u, v, .3 * tall / .7, foot + tall);
    if (i % 12 === 11) yield;
  }
}

/** Blocks of 20 by 13 by 12 cm tied in rice straw, two rows under a roof open to the wind */
export function meju(piece, env, out, hung) {
  const h = stand(env, out, piece, { half: [1.6, .8], fall: .6 });
  if (!h) return;
  shed(h, 3.2, 1.5, { high: 2.2, rise: .6, roof: 'shingle', floor: 0 });
  for (const z of [-.4, .4]) h.far.bar([-1.6, 2, z], [1.6, 2, z], .035, .035, 5, POST);
  if (!hung) return;
  for (const z of [-.4, .4]) for (let i = 0; i < 9; i++) for (const y of [1.45, 1.02]) {
    const u = -1.4 + i * .35;
    const c = tint(BLOCK, .8 + .35 * hash(piece.seed + i, y > 1.2 ? 1 : 2, 676));
    h.near.box(u, y, z, .2, .13, .12, c, { bottom: true, taper: .94 });
    h.near.box(u, y - .008, z, .025, .15, .135, STRAW).bar([u, y + .13, z], [u, y > 1.2 ? 2 : 1.45, z], .012, .012, 3, STRAW);
  }
}
