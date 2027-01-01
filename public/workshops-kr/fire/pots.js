// What stands round a kiln: split pine, the potter's wheel, pots on boards from the wet clay to the finished glaze, big raw onggi in rows.
// Onggi walls are built up from coils on the wheel and beaten thin with paddles, and dry for half a month to two months (koreascience JAKO201564750652183,
// m.go.seoul.co.kr 2015-07-13). Shapes of the ware: maebyeong, moon jar of some 46 cm (v.daum.net 20230302050344551), tea bowls. ESTIMATED: all other sizes, how many.
import { hash, mix, tint } from '../../nature/kit.js';
import { lathe } from '../../countryside/yard/parts.js';
import { JARS } from '../../countryside/yard/regions.js';
import { stand } from '../../retreats/stand.js';
import { POST, shed, table } from '../shed.js';

const RAW = [.72, .62, .5];
const WET = [.5, .41, .33];
const PINE = [.72, .54, .35];
const GLAZE = { celadon: [.5, .63, .56], white: [.9, .9, .87], buncheong: [.62, .62, .56], onggi: [.33, .2, .13] };

/** Outlines from the foot to the lip: [radius, height] in metres */
const SHAPES = {
  maebyeong: [[.07, 0], [.075, .08], [.125, .27], [.11, .36], [.035, .4], [.045, .43]],
  moon: [[.09, 0], [.19, .1], [.23, .23], [.19, .37], [.1, .45], [.105, .47]],
  bowl: [[.03, 0], [.035, .015], [.075, .06], [.085, .085]],
  bottle: [[.055, 0], [.1, .08], [.095, .16], [.03, .26], [.045, .32]],
};
const MADE = { celadon: ['maebyeong', 'bowl', 'bottle'], white: ['moon', 'bowl', 'bottle'], buncheong: ['bowl', 'bottle', 'bowl'], onggi: ['bottle'] };

export const wareOf = place => place.ware || 'white';
/** Colour of the pots by the round of the kiln: bone dry clay until they are fired, glazed when the kiln is opened */
export const shade = (ware, phase) => (phase === 'open' ? GLAZE[ware] : RAW);

export function pot(S, name, x, y, z, colour, sides = 8) {
  const line = SHAPES[name];
  const [r, top] = line.at(-1);
  lathe(S, x, y, z, line, sides, colour);
  lathe(S, x, y, z, [[r, top], [r * .55, top - .05]], sides, tint(colour, .45));
}

/** Split logs in a stack 1 m deep; much of it has gone into the fire while the kiln burns */
export function wood(piece, env, out, phase) {
  const h = stand(env, out, piece, { half: [1.5, .6], fall: .5 });
  if (!h) return;
  const rows = phase === 'fire' ? 4 : phase === 'cool' ? 2 : 8;
  h.far.box(0, -.1 - h.drop, 0, 2.9, .2 + h.drop, 1, tint(POST, .6));
  for (let j = 0; j < rows; j++) {
    const y = .1 + j * .15;
    h.far.box(0, y, 0, 2.8 - (j & 1) * .1, .15, .92, tint(PINE, .62));
    for (let i = 0; i < 17; i++) {
      const u = -1.36 + i * .168 + (j & 1) * .06;
      const c = tint(PINE, .8 + .4 * hash(piece.seed + i, j, 631));
      h.near.tri([u - .075, y + .01, .47], [u + .075, y + .02, .47], [u + .02 * (i % 3 - 1), y + .14, .47], c);
      h.near.tri([u + .075, y + .02, -.47], [u - .075, y + .01, -.47], [u + .02 * (i % 3 - 1), y + .14, -.47], c);
    }
  }
  for (const e of [-1, 1]) h.near.bar([e * 1.46, -h.drop, .3], [e * 1.46, 1.35, .3], .04, .035, 5, POST).bar([e * 1.46, -h.drop, -.3], [e * 1.46, 1.35, -.3], .04, .035, 5, POST);
  for (const u of [-1, 0, 1]) h.solid(u, 0, .5, .2 + rows * .15);
}

export const WHEEL = { u: .5, v: .35, top: .46, seat: [.5, -.35] };
/** Kick wheel in its pit frame, clay in blocks, today's pots on a board */
export function wheel(piece, env, out, { phase, kind }) {
  const h = stand(env, out, piece, { half: [1.9, 1.6], fall: .6 });
  if (!h) return;
  shed(h, 3.6, 3, { high: 2.2, rise: .85, roof: 'shingle', walls: ['back'] });
  const { u, v, top } = WHEEL;
  h.far.bar([u, .14, v], [u, .22, v], .42, .42, 12, tint(POST, .8), 1); // the fly wheel that the foot turns
  h.near.bar([u, .2, v], [u, top - .05, v], .05, .05, 6, POST);
  h.far.bar([u, top - .05, v], [u, top, v], .19, .19, 12, tint(POST, 1.2), 1);
  const onggi = kind === 'onggi';
  const busy = phase === 'make' || phase === 'load';
  if (busy) onggi ? lathe(h.near, u, top, v, [[.17, 0], [.23, .2], [.26, .42], [.25, .44], [.21, .42]], 10, WET) : pot(h.near, 'bowl', u, top, v, WET, 10);
  h.near.box(WHEEL.seat[0], .12, WHEEL.seat[1], .4, .24, .24, POST);
  table(h.far, -.95, -.75, 1.4, .5, .72);
  const pots = MADE[onggi ? 'onggi' : wareOf(piece.place)];
  for (let i = 0; i < 5; i++) pot(h.near, pots[i % pots.length], -1.5 + i * .27, .72, -.75, i > 2 && busy ? WET : RAW, 7);
  for (let i = 0; i < 4; i++) h.near.box(-1.35 + (i & 1) * .32, .12 + (i >> 1) * .2, .7, .3, .2, .22, tint(WET, .95 + .1 * hash(i, 1, 632)));
  h.near.bar([1.35, .12, 1], [1.35, .42, 1], .16, .19, 9, tint(GLAZE.onggi, 1.2)); // water jar
  h.solid(u, v, .4, .5);
  h.solid(-.95, -.75, .45, .9);
}

/** Boards on trestles, full of pots; empty while they are in the kiln */
export function ware(piece, env, out, phase) {
  const h = stand(env, out, piece, { half: [1.4, .5], fall: .5 });
  if (!h) return;
  for (const [y, z] of [[.42, .22], [.95, -.2]]) {
    h.far.box(0, y, z, 2.7, .05, .34, tint(PINE, .8), { bottom: true });
    for (const e of [-1, 1]) h.far.box(e * 1.2, -.2 - h.drop, z, .08, y + .2 + h.drop, .3, POST);
  }
  if (phase === 'fire' || phase === 'cool' || phase === 'load') return;
  const type = wareOf(piece.place);
  const names = MADE[type];
  for (const [j, [y, z]] of [[.47, .22], [1, -.2]].entries()) {
    for (let i = 0; i < 8; i++) {
      const name = names[(i + j + piece.seed) % names.length];
      const c = shade(type, phase);
      pot(h.near, name, -1.18 + i * .335, y, z, type === 'buncheong' && phase === 'open' ? mix(c, [.88, .86, .78], .6 * hash(piece.seed, i, 633)) : tint(c, .95 + .1 * hash(piece.seed, i, 634)), 7);
    }
  }
  h.solid(-.7, 0, .5, 1.3);
  h.solid(.7, 0, .5, 1.3);
}

/** Raw jars of up to 90 cm drying in rows on the ground, turned upside down one in three */
export function jars(piece, env, out, phase) {
  if (phase === 'fire' || phase === 'cool') return;
  const h = stand(env, out, piece, { half: [2.6, 1.9], fall: .7 });
  if (!h) return;
  const colour = phase === 'open' ? GLAZE.onggi : tint(RAW, .86);
  const { line } = JARS.south;
  for (let i = 0; i < 12; i++) {
    const [u, v] = [(i % 4 - 1.5) * 1.25 + .1 * hash(piece.seed, i, 635), (Math.floor(i / 4) - 1) * 1.3];
    const tall = .6 + .3 * hash(piece.seed, i, 636);
    const over = hash(piece.seed, i, 637) < .33;
    const y = h.ground(u, v);
    const turned = over ? line.map(([r, at]) => [r * tall, (1 - at) * tall]).reverse() : line.map(([r, at]) => [r * tall, at * tall]);
    const c = tint(colour, .9 + .2 * hash(piece.seed, i, 638));
    lathe(h.far, u, y, v, turned, 7, [tint(c, .88), c, tint(c, 1.1)]);
    const [r, top] = turned.at(-1);
    lathe(h.near, u, y, v, over ? [[r, top], [0, top + .01]] : [[r, top], [r * .7, top - .12]], 7, tint(c, over ? .95 : .4));
    h.solid(u, v, .4 * tall, tall);
  }
}
