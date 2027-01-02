// What stands in the yard all year: incense burner, stepping stone with the shoes of those inside, stone trough, board with the hours, rack of brooms, jars, a platform.
// ESTIMATED: all sizes and forms, after what is common in Korean temples. The hall, pagodas and lanterns of stone belong to the models of the temples.
import { jar } from '../../countryside/yard/jars.js';
import { hash, tint } from '../../nature/kit.js';
import { DARKWOOD, PAPER, PLANK, STONE, bench as seat, notice } from '../../retreats/wood.js';
import { stand } from '../../retreats/stand.js';
import { clock } from '../day.js';

export const GRANITE = [.66, .65, .61];
const BRONZE = [.3, .27, .2];
const ASH = [.72, .7, .66];
const INCENSE = [.42, .24, .16];
const WATER = [.3, .4, .42];
const BAMBOO = [.72, .64, .42];
const TWIG = [.48, .38, .26];
const RUBBER = [[.9, .9, .88], [.56, .57, .58]]; // white and grey rubber shoes

/** Bronze burner on three legs, the sand in it at .92 m: where smoke.js lets the incense rise */
export const SAND = .92;
export function* burner(piece, env, out, { lit }) {
  const h = stand(env, out, piece, { half: [.6, .6], fall: .5 });
  if (!h) return;
  const S = h.far;
  S.box(0, -h.drop - .1, 0, 1.15, h.drop + .3, 1.15, GRANITE);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * 2 * Math.PI;
    S.bar([Math.sin(a) * .34, .2, Math.cos(a) * .34], [Math.sin(a) * .27, .55, Math.cos(a) * .27], .05, .09, 6, BRONZE);
  }
  for (const [y0, y1, r0, r1] of [[.5, .66, .24, .43], [.66, .9, .43, .4], [.9, .98, .47, .47]]) S.bar([0, y0, 0], [0, y1, 0], r0, r1, 12, BRONZE);
  yield;
  h.near.bar([0, .86, 0], [0, SAND, 0], .36, .39, 12, ASH, 1);
  for (const e of [-1, 1]) h.near.bar([e * .45, .9, 0], [e * .5, 1.2, 0], .035, .03, 5, BRONZE, 1);
  if (lit) for (let i = 0; i < 5; i++) {
    const [x, z] = [.22 * (hash(piece.seed, i, 1) - .5), .22 * (hash(piece.seed, i, 2) - .5)];
    h.near.bar([x, SAND, z], [x, SAND + .2, z], .005, .005, 3, INCENSE);
    h.near.mark(0, 1).box(x, SAND + .2, z, .013, .013, .013, [1, .4, .12]).mark();
  }
  h.solid(0, 0, .6, 1.2);
}

const PAIRS = 9;
/** Long stone before the door. inside: how many pairs of shoes stand on and before it, their tips to the yard */
export function* shoes(piece, env, out, { inside }) {
  const h = stand(env, out, piece, { half: [.95, .35], fall: .5 });
  if (!h) return;
  h.far.box(0, -h.drop - .1, 0, 1.8, h.drop + .28, .6, GRANITE);
  h.solid(0, 0, .3, .2);
  yield;
  for (let i = 0; i < Math.min(PAIRS, inside); i++) {
    const row = i % 5;
    const front = i >= 5;
    const y = front ? h.ground(-.66 + row * .34, .5) + .01 : .18;
    const col = RUBBER[hash(piece.seed, i, 3) < .3 ? 0 : 1];
    for (const e of [-1, 1]) {
      const [x, z] = [-.66 + row * .33 + e * .055, front ? .5 : 0];
      h.near.box(x, y, z, .085, .035, .26, col, { taper: .92 });
      h.near.box(x, y + .035, z + .075, .078, .03, .1, tint(col, .95), { taper: .7 });
    }
  }
}

/** Stone trough with a bamboo spout and ladles on its rim. frozen: ice on it, no ladle */
export const SPOUT = { u: -.78, y: 1.02, v: -.05, rim: .62 };
export function* spring(piece, env, out, { frozen }) {
  const h = stand(env, out, piece, { half: [1.1, .55], fall: .6 });
  if (!h) return;
  const S = h.far;
  const [w, d, high] = [1.9, .9, SPOUT.rim];
  S.box(0, -h.drop - .1, 0, w - .1, high - .12 + h.drop + .1, d - .08, GRANITE);
  for (const e of [-1, 1]) {
    S.box(e * (w / 2 - .09), high - .12, 0, .18, .12, d, GRANITE);
    S.box(0, high - .12, e * (d / 2 - .08), w - .36, .12, .16, GRANITE);
  }
  S.box(0, high - .12, 0, w - .34, .07, d - .3, frozen ? [.8, .86, .88] : WATER);
  S.box(-1.12, -h.drop - .1, 0, .34, 1.1 + h.drop, .4, STONE, { taper: .85 });
  yield;
  h.near.bar([-1.05, .97, 0], [SPOUT.u, SPOUT.y - .06, 0], .045, .04, 6, BAMBOO, 2);
  if (!frozen) {
    h.near.bar([SPOUT.u + .01, SPOUT.y - .08, 0], [SPOUT.u + .05, high - .06, 0], .012, .018, 4, [.75, .84, .86]);
    for (const [x, c] of [[.35, BAMBOO], [.6, [.86, .4, .3]]]) {
      h.near.bar([x, high + .02, .37], [x + .06, high + .05, .02], .009, .009, 4, c);
      h.near.bar([x + .06, high + .02, .0], [x + .06, high + .08, -.0], .045, .055, 7, tint(c, 1.05), 1);
    }
  }
  h.wall(-1.1, 0, .75, 0, .45, high);
}

/** Board at the way in: the name, the hours that are published, the services and what is asked of visitors */
export function* board(piece, env, out, { winter }) {
  const h = stand(env, out, piece, { half: [.8, .3], fall: 1 });
  if (!h) return;
  const { name, day, said } = piece.place;
  const rows = [[name, .24, PAPER]];
  if (said.includes('close')) rows.push([`개방 ${day.open ? clock(day.open) + '~' : ''}${clock(winter && day.closeWinter ? day.closeWinter : day.close)}`, .12, PAPER]);
  if (said.includes('dawn')) rows.push([`새벽예불 ${clock(day.dawn)}`, .11, [.88, .82, .66]]);
  if (said.includes('evening')) rows.push([`저녁예불 ${clock(day.evening)}`, .11, [.88, .82, .66]]);
  rows.push(['법당 안 촬영 금지', .1, PAPER], ['조용히 걸어 주세요', .1, PAPER]);
  yield;
  notice(h, { w: 1.45, high: .34 + rows.reduce((sum, r) => sum + r[1] * 1.7, 0), foot: .7, rows });
}

/** Rail with brooms of bamboo twigs; snow shovels hang beside them in winter */
export function* brooms(piece, env, out, { winter }) {
  const h = stand(env, out, piece, { half: [.7, .25], fall: .6 });
  if (!h) return;
  for (const e of [-1, 1]) h.far.bar([e * .7, -h.drop - .2, -.1], [e * .7, 1.15, -.1], .035, .035, 5, DARKWOOD, 1);
  h.far.bar([-.78, 1.08, -.1], [.78, 1.08, -.1], .03, .03, 5, DARKWOOD, 2);
  yield;
  for (let i = 0; i < 4; i++) {
    const x = -.5 + i * .33;
    if (winter && i > 1) {
      h.near.bar([x, .4, .1], [x, 1.45, -.13], .016, .016, 5, PLANK, 1);
      h.near.box(x, .06, .14, .3, .38, .025, [.24, .36, .5], { bottom: true });
      continue;
    }
    h.near.bar([x, .62, .06], [x, 1.62, -.16], .014, .012, 5, BAMBOO, 1);
    h.near.bar([x, .02, .2], [x, .7, .05], .14, .028, 7, TWIG);
  }
  h.solid(0, 0, .3, 1);
}

/** Low terrace of rubble with the jars, the large ones behind */
export function* jars(piece, env, out) {
  const h = stand(env, out, piece, { half: [2, 1.3], fall: 1 });
  if (!h) return;
  h.far.box(0, -h.drop - .1, 0, 3.9, h.drop + .3, 2.4, STONE);
  yield;
  for (let i = 0; i < 11; i++) {
    const back = i < 4;
    const row = back ? 0 : i < 8 ? 1 : 2;
    const x = (back || row === 1 ? -1.42 + (i % 4) * .95 : -1.1 + (i - 8) * .95) + .08 * (hash(piece.seed, i, 7) - .5);
    jar(row < 2 ? h.far : h.near, x, .2, -.75 + row * .72, [.95, .7, .46][row] * (.92 + .16 * hash(piece.seed, i, 8)), 'middle', { sides: row < 2 ? 8 : 6, shade: .85 + .3 * hash(piece.seed, i, 9) });
    yield;
  }
  h.wall(-1.6, 0, 1.6, 0, 1, 1);
}

/** Wooden platform on which visitors sit down */
export const SEAT = .46;
export function* bench(piece, env, out) {
  const h = stand(env, out, piece, { half: [1, .4], fall: .6 });
  if (!h) return;
  seat(h.far, h.far, 0, 0, 1.9, 0, 0);
  for (const x of [-.6, 0, .6]) h.solid(x, 0, .3, SEAT);
}
