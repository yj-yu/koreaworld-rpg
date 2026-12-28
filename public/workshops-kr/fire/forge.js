// The forge of the brass smiths (bangjja): a hearth with its bellows, the flat anvil stone in the floor, ladles and the round lumps the metal is cast to, gongs on
// the wall. 78 parts of copper and 22 of tin, heated and hammered by a team that strikes in turn, then quenched, which keeps it from cracking
// (imaeil.com 2016091204064371844, encykorea E0021796, news.knn.co.kr 131826: front, middle and side hammer, work in the dark to see the colour of the metal).
// ESTIMATED: sizes, how the shed is laid out, three hammers.
import { tint } from '../../nature/kit.js';
import { lathe } from '../../countryside/yard/parts.js';
import { stand } from '../../retreats/stand.js';
import { POST, shed, table } from '../shed.js';
import { glow, shine } from './firing.js';

const STONE = [.46, .45, .43];
const BRICK = [.47, .3, .24];
const BRASS = [.85, .66, .28];
const IRON = [.2, .2, .22];
export const RED = 700; // degrees at which the metal is struck
export const HEARTH = { u: -1.5, v: -1.1, top: .95 };
export const ANVIL = { u: .7, v: .2, top: .3 };

/** A gong seen from the front, hanging on the wall at z */
function gong(S, x, y, z, r) {
  const ring = (k, off) => Array.from({ length: 12 }, (_, i) => [x + Math.cos(i / 12 * 2 * Math.PI) * r * k, y + Math.sin(i / 12 * 2 * Math.PI) * r * k, z + off]);
  const [rim, face, heart] = [ring(1, 0), ring(.86, .05), ring(.3, .062)];
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12;
    S.quad(rim[i], rim[j], face[j], face[i], tint(BRASS, .7));
    S.quad(face[i], face[j], heart[j], heart[i], tint(BRASS, .92 + .12 * (i & 1)));
    S.tri(heart[i], heart[j], [x, y, z + .065], tint(BRASS, 1.1));
  }
}

export function forge(piece, env, out, burning) {
  const h = stand(env, out, piece, { half: [2.8, 2.1], fall: .8 });
  if (!h) return;
  shed(h, 5.4, 4, { high: 2.5, rise: 1.2, walls: ['back', 'left'] });
  const { u, v, top } = HEARTH;
  h.far.box(u, .12, v, 1.2, top - .12, 1, BRICK, { top: IRON });
  h.far.box(u, top, v - .42, 1.1, 1.5, .16, tint(BRICK, .9));
  h.far.box(u, 2.1, v - .1, 1.2, .5, .8, tint(IRON, 1.3), { taper: .5, bottom: true }); // hood
  h.near.mark(0, burning ? .9 : 0);
  for (let i = 0; i < 9; i++) h.near.rock(u - .32 + (i % 3) * .3, top + .02, v - .18 + Math.floor(i / 3) * .2, .13, .09, .11, burning ? glow(850 + 90 * (i * 5 % 4)) : IRON, { seed: i, sides: 5, rows: 1, rough: .3 });
  h.near.mark();
  h.near.box(u - .95, .12, v, .5, .62, .85, tint(POST, .9)).bar([u - .95, .55, v + .42], [u - .95, .55, v + .85], .025, .025, 5, POST); // box bellows and its rod
  h.far.box(ANVIL.u, .02, ANVIL.v, .75, ANVIL.top - .02, .6, STONE, { taper: .92 });
  const hot = h.near.mark(0, burning ? shine(RED) : 0);
  hot.bar([ANVIL.u, ANVIL.top, ANVIL.v], [ANVIL.u, ANVIL.top + .035, ANVIL.v], .17, .16, 12, burning ? glow(RED) : BRASS, 1);
  h.near.mark();
  h.far.bar([1.9, .12, -.9], [1.9, .72, -.9], .36, .4, 10, tint(POST, .8)); // the tub in which it is quenched
  h.near.bar([1.9, .6, -.9], [1.9, .62, -.9], .36, .36, 10, [.2, .27, .3], 1);
  table(h.near, .7, -1.65, 1.5, .45, .8);
  for (let i = 0; i < 5; i++) lathe(h.near, .15 + i * .28, .8, -1.65, [[.05, 0], [.09, .02], [.12, .07], [.125, .075], [.1, .03]], 9, BRASS);
  for (const [x, r] of [[-.1, .2], [.5, .16], [1.1, .24]]) gong(h.near, x, 1.75, -1.93, r);
  for (const [x, long] of [[2.35, .9], [2.5, .8]]) h.near.bar([x, .12, .2], [x + .1, long, -.1], .02, .02, 5, tint(POST, 1.2)).box(x + .1, long, -.1, .1, .1, .22, IRON);
  h.solid(u, v, .62, 1.6);
  h.solid(ANVIL.u, ANVIL.v, .38, .4);
  h.solid(1.9, -.9, .4, .8);
}
