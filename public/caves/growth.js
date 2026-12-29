// Everything between the named formations: what grows on roof, walls and bed of each metre, more in halls than in passages, nothing over or on the trail.
// ESTIMATED: number and size of the single pieces. In a mine only lamps, rails and timber (trail.js) belong here, a few drips of calcite on old walls aside.
import { dice } from './builder.js';
import { DECK, bed, partAt, rockAt, roof } from './rock.js';
import { stalactite, stalagmite, straws, column, flowstone, curtain, coral, flowLines, raft, CALCITE } from './forms.js';
const { max, min } = Math;
const FEW = { hwanseon: .35, baengnyong: 1.2, gosu: 1.4, yongyeon: .7 }; // Hwanseon is known for its size, not for its dripstone (Wikipedia: hardly any)

export function* buildGrowth(B, R, from, to, low) {
  const named = R.cave.sights, lush = (FEW[R.cave.id] ?? 1) * (low ? .6 : 1);
  for (let s = from; s < to; s++) {
    if (named.some(f => Math.abs(f.at - s) < 3)) continue;
    const rock = rockAt(R, s), half = R.w(s) / 2, k = partAt(R, s).k, d = i => dice(s, i, 1);
    if (rock === 'lava') lava(B, R, s, half, d, lush);
    else if (rock === 'lime' && half > 1.2) lime(B, R, s, half, k, d, lush * (k === 'hall' ? 1.5 : 1));
    if (s % 6 === 0) yield;
  }
  B.as(0);
}

function lime(B, R, s, half, k, d, lush) {
  const h = R.h(s), wide = max(.3, half * .8), at = i => (d(i) * 2 - 1) * wide;
  const cap = min(3.6, h * .3);
  if (d(0) < .55 * lush) { // stalactites come in groups along a joint of the roof
    const u = at(1), n = 3 + Math.floor(d(2) * 5), big = cap * (.3 + .7 * d(3) ** 2);
    for (let i = 0; i < n; i++) stalactite(B, R, s + d(i + 4) * 1.6, u + (d(i + 9) - .5) * min(2.4, half), big * (i ? .15 + .6 * d(i + 14) : 1), .04 + .055 * big * (i ? .6 : 1), s * 9 + i);
  }
  if (d(20) < .2 * lush) straws(B, R, s, at(21), .3, 9, s);
  if (half < DECK + .7) return;
  const beside = i => (d(i) < .5 ? -1 : 1) * (DECK + .35 + d(i + 1) * max(.05, half - DECK - .8));
  const wet = u => k === 'lake' || k === 'river' && u > 0 && u < DECK + 3.6;
  const u = beside(23);
  if (d(22) < .5 * lush && !wet(u)) {
    const tall = min(h * .45, .3 + 2.4 * d(25) ** 2);
    stalagmite(B, R, s, u, tall, .08 + .1 * tall, s * 5);
    for (let i = 0; i < 3; i++) { const v = u + (d(i + 50) - .5) * 1.5; if (Math.abs(v) > DECK + .3 && Math.abs(v) < half - .2 && !wet(v)) stalagmite(B, R, s + d(i + 55) - .5, v, tall * (.15 + .5 * d(i + 60)), .05 + .05 * tall, s * 5 + i); }
  }
  if (d(27) < .08 * lush && h < 13) { const v = beside(28); if (!wet(v)) column(B, R, s, v, .14 + .02 * h, s); }
  if (d(31) < .07 * lush) flowstone(B, R, s, d(32) < .5 ? 1 : -1, min(h * .7, 1.5 + 3 * d(33)), 2.4 + 2 * d(34), s, CALCITE[s % 3]);
  if (d(35) < .09 * lush) curtain(B, R, s, (d(36) < .5 ? -1 : 1) * half * .55, min(1.6, h * .22), 1.8, s);
  if (d(37) < .05 * lush) coral(B, R, s, d(38) < .5 ? 1 : -1, 14, .12, s);
  if (k === 'hall' && d(40) < .3) block(B, R, s, beside(41), .3 + .7 * d(43), d(44) * 6, [.42, .36, .29]);
}

function lava(B, R, s, half, d, lush) {
  if (d(1) < .10 && half > 3) flowLines(B, R, s, d(2) < .5 ? 1 : -1, 9, [.5 + d(3) * R.h(s) * .4], .13);
  if (d(4) < .3 && half > 2) { const u = (d(5) < .5 ? -1 : 1) * (DECK + .5 + d(6) * max(.1, half - DECK - 1.2)); block(B, R, s, u, .15 + .3 * d(7), d(8) * 6, [.25, .235, .23]); }
  for (let i = 0; i < 2; i++) if (d(9 + i) < .5) stalactite(B, R, s, (d(11 + i) * 2 - 1) * half * .7, .1 + .1 * d(13), .03, s + i, [.29, .27, .26]);
  if (d(15) < .008 && half > 5) raft(B, R, s, half * .55, 1.6, .5, s);
  if (!R.cave.lime) return;
  // shell sand over the tube of Hallim washes lime through the roof: white straws and small stalagmites on black rock
  for (let i = 0; i < 2; i++) if (d(16 + i) < .5 * lush) straws(B, R, s, (d(18 + i) * 2 - 1) * half * .75, .32, 8, s + i);
  if (d(21) < .35) stalactite(B, R, s, (d(22) * 2 - 1) * half * .75, .2 + .3 * d(23), .05, s, CALCITE[1]);
  if (d(24) < .3 && half > DECK + .8) stalagmite(B, R, s, (d(25) < .5 ? -1 : 1) * (DECK + .4 + d(26) * (half - DECK - .9)), .12 + .3 * d(27), .07, s, CALCITE[1]);
}

/** A fallen block of the roof */
function block(B, R, s, u, size, yaw, col) {
  if (Math.abs(u) - size * .7 < DECK + .1 || Math.abs(u) + size * .5 > R.w(s) / 2) return;
  const [x, z] = R.side(s, u);
  if (roof(R, s, u) < 1.2) return;
  B.as(1).turned(x, z, [[R.y(s) + bed(R, s, u) - .15, size * .75], [R.y(s) + bed(R, s, u) + size * .35, size * .7], [R.y(s) + bed(R, s, u) + size * .75, size * .3], [R.y(s) + bed(R, s, u) + size * .76, .01]], 6, () => col, { rough: .5, seed: s, flat: .8 });
}
