// 숲속의집, the wooden houses that a recreational forest lets, and the 휴양관 with many rooms: on legs where the slope asks for them.
// Documented: houses for 4 to 6 people of 23 to 40 square metres (foresttrip.go.kr, Cheongtaesan). ESTIMATED: form, height, colours, terrace, how many are lit.
import { hash, tint } from '../../nature/kit.js';
import { DARKWOOD, LOG, PAPER, PLANK, SHINGLE, STONE, bench, lamp, logWall, pane, saddle } from '../wood.js';
import { legs, stand } from '../stand.js';

const ROOFS = [SHINGLE, [.34, .23, .19], [.23, .28, .26]];
const WALLS = [LOG, [.6, .5, .38], [.44, .34, .26]];
const TREES = ['소나무', '잣나무', '전나무', '편백', '주목', '느티나무', '단풍나무', '자작나무', '산벚나무', '층층나무', '구상나무', '박달나무'];

function railing(h, wide, z0, z1, y) {
  for (const [x0, a, x1, b] of [[-wide / 2, z1, wide / 2, z1], [-wide / 2, z0, -wide / 2, z1], [wide / 2, z0, wide / 2, z1]]) {
    h.far.bar([x0, y + .95, a], [x1, y + .95, b], .04, .04, 4, DARKWOOD);
    h.near.bar([x0, y + .5, a], [x1, y + .5, b], .03, .03, 4, DARKWOOD);
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, b - a) / 1.3));
    for (let i = 0; i <= n; i++) h.near.box(x0 + (x1 - x0) * i / n, y, a + (b - a) * i / n, .07, .95, .07, DARKWOOD);
  }
}

/** One house. guests: somebody is in, dark: their lamps are on */
export function* cabin(piece, env, out, { guests, dark, heat }) {
  const { seed } = piece;
  const [w, d] = [5 + hash(seed, 1, 402), 4.4 + .8 * hash(seed, 2, 402)];
  const deep = 1.7; // of the terrace
  const h = stand(env, out, piece, { half: [w / 2, (d + deep) / 2], fall: 3.4, lift: .35 });
  if (!h) return;
  const wall = WALLS[Math.floor(hash(seed, 3, 402) * 3)];
  const roof = ROOFS[Math.floor(hash(seed, 4, 402) * 3)];
  const back = -(d + deep) / 2;
  const front = back + d;
  const lit = guests && dark;
  const eaves = 2.5;
  legs(h, h.far, w, d + deep, -.1, .22, h.drop > 1 ? DARKWOOD : STONE);
  h.far.box(0, -.18, 0, w, .18, d + deep, tint(PLANK, .8), { top: PLANK, bottom: h.drop > 1 });
  yield;
  for (const [x0, z0, x1, z1] of [[-w / 2, front, w / 2, front], [w / 2, front, w / 2, back], [w / 2, back, -w / 2, back], [-w / 2, back, -w / 2, front]]) {
    logWall(h.far, x0, z0, x1, z1, 0, eaves, seed, wall);
  }
  yield;
  const mid = (front + back) / 2;
  const [rx, rz] = h.point(0, mid);
  h.far.at(rx, h.y, rz, h.yaw);
  saddle(h.far, w, d, eaves, 1.7, roof, { over: .6, gable: tint(wall, 1.05) });
  h.far.at(h.x, h.y, h.z, h.yaw);
  yield;
  // the roof of the terrace on two posts
  const lean = front + deep;
  h.far.quad([-w / 2 - .2, eaves - .05, front - .1], [-w / 2 - .2, eaves - .45, lean + .2], [w / 2 + .2, eaves - .45, lean + .2], [w / 2 + .2, eaves - .05, front - .1], roof);
  h.far.quad([-w / 2 - .2, eaves - .1, front - .1], [w / 2 + .2, eaves - .1, front - .1], [w / 2 + .2, eaves - .5, lean + .2], [-w / 2 - .2, eaves - .5, lean + .2], tint(PLANK, .7));
  for (const e of [-1, 1]) h.far.box(e * (w / 2 - .1), 0, lean - .1, .14, eaves - .5, .14, DARKWOOD);
  pane(h.far, w * .22, .85, front + .08, 1.5, 1.05, { lit });
  pane(h.near, -w * .22, 0, front + .08, .9, 2, { frame: DARKWOOD, glass: [.42, .27, .16] });
  railing(h, w, front, lean, 0);
  yield;
  bench(h.near, h.near, w * .22, front + .45, 1.3);
  lamp(h.near, -w * .22 + .75, 1.95, front + .14);
  h.near.box(-w * .22, 2.08, front + .1, .8, .26, .04, DARKWOOD);
  h.text(TREES[seed % TREES.length], -w * .22, front + .125, .3, 2.13, .16, PAPER);
  if (heat) h.far.bar([w * .3, eaves + .4, mid - .6], [w * .3, eaves + 2.2, mid - .6], .1, .1, 6, [.35, .35, .36], 1);
  const up = Math.min(0, h.ground(-w * .22, lean + .5));
  const steps = Math.min(9, Math.ceil(-up / .19));
  for (let i = 0; i < steps; i++) h.near.box(-w * .22, -.19 * (i + 1) - .12, lean + .14 + i * .27, 1.1, .12, .3, tint(PLANK, .9), { bottom: true });
  h.floor(-w / 2, w / 2, (d + deep) / 2, 0);
  for (const [x0, z0, x1, z1] of [[-w / 2, back, w / 2, back], [-w / 2, front, w / 2, front], [-w / 2, back, -w / 2, front], [w / 2, back, w / 2, front]]) h.wall(x0, z0, x1, z1, .35, eaves);
}

/** The house with rooms on two floors along galleries */
export function* lodge(piece, env, out, { dark }) {
  const [w, d, storey] = [15, 6.4, 2.9];
  const h = stand(env, out, piece, { half: [w / 2, d / 2 + .8], fall: 4, lift: .2 });
  if (!h) return;
  const { seed } = piece;
  const plaster = [.86, .81, .7];
  const foot = -h.drop - .4;
  h.far.box(0, foot, 0, w, -foot, d, STONE);
  for (const level of [0, 1]) {
    const y = level * storey;
    h.far.box(0, y, -.4, w, storey, d - .8, level ? plaster : tint(LOG, 1.05));
    h.far.box(0, y - .12, d / 2 + .15, w, .14, 1.5, PLANK, { bottom: true });
    h.far.bar([-w / 2, y + 1, d / 2 + .85], [w / 2, y + 1, d / 2 + .85], .04, .04, 4, DARKWOOD);
    yield;
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * w / 5;
      const lit = dark && hash(seed, i + level * 5, 403) < .6; // share of the rooms that are lit
      pane(h.far, x + .55, y + .8, d / 2 - .78, 1.3, 1.15, { lit });
      pane(h.near, x - .75, y, d / 2 - .78, .85, 2, { glass: [.4, .27, .17] });
      for (const e of [-1, 1]) h.near.box(x + e * w / 10, y, d / 2 + .85, .1, 1, .1, DARKWOOD);
    }
    yield;
  }
  for (const e of [-1, 0, 1]) h.far.box(e * (w / 2 - .15), -.1, d / 2 + .8, .2, storey * 2 + .1, .2, DARKWOOD);
  saddle(h.far, w, d + 1.6, storey * 2, 2.1, [.34, .23, .19], { over: .5, gable: plaster });
  yield;
  h.near.box(0, storey * 2 - .55, d / 2 - .74, 3, .45, .05, DARKWOOD);
  h.text('산림문화휴양관', 0, d / 2 - .71, 1.35, storey * 2 - .47, .3, PAPER);
  for (const x of [-w / 4, w / 4]) lamp(h.near, x, storey - .35, d / 2 - .6);
  for (const z of [-d / 2 + .5, d / 2 - 1]) h.wall(-w / 2, z, w / 2, z, .6, storey * 2);
  h.wall(-w / 2, -d / 2, -w / 2, d / 2 - 1, .5, storey * 2);
  h.wall(w / 2, -d / 2, w / 2, d / 2 - 1, .5, storey * 2);
}
