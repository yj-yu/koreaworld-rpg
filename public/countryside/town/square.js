// The small square: a tower of flower baskets in summer, a tree or an arch of lights in winter, tubs that are planted new with the seasons.
// Colours of the flowers by kind: pansies in spring, petunias in summer, chrysanthemums in autumn, ornamental cabbage in winter.
// ESTIMATED: all shapes and sizes: a tower 3.4 m high with four rings of baskets, a tree of light strings 4.6 m high, an arch 3 m wide.
import { hash, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, LAYER, STEEL, WHITE, board, face } from './forms.js';

const { cos, sin, PI } = Math;
const TURN = PI * 2;
const BEDS = {
  pansy: { leaf: [.3, .46, .2], petals: [[.95, .8, .15], [.42, .24, .6], [.94, .92, .88]] },
  petunia: { leaf: [.27, .45, .18], petals: [[.86, .2, .46], [.93, .56, .7], [.55, .22, .58], [.94, .92, .92]] },
  chrysanthemum: { leaf: [.32, .42, .2], petals: [[.93, .74, .12], [.72, .2, .22], [.94, .92, .84]] },
  kale: { leaf: [.36, .5, .36], petals: [[.66, .36, .56], [.9, .9, .8]] },
};

/** Blossoms all over a flat dome of radius r and height tall: small squares that lie on its skin */
function blossoms(S, y, r, tall, n, petals, seed) {
  for (let i = 0; i < n; i++) {
    const a = (i + .6 * hash(seed, i, 51)) / n * TURN;
    const s = .06 + .03 * hash(seed, i, 52);
    const up = 1.2 * hash(seed, i, 53);
    const k = r * cos(up);
    const p = [cos(a) * k, y + tall * sin(up) + .03, sin(a) * k];
    const w = [-sin(a) * s, cos(a) * s];
    const lean = [cos(a) * s * .7, sin(a) * s * .7];
    face(S, [[p[0] - w[0], p[1], p[2] - w[1]], [p[0] - lean[0], p[1] + s, p[2] - lean[1]], [p[0] + w[0], p[1], p[2] + w[1]], [p[0] + lean[0], p[1] - s, p[2] + lean[1]]], petals[Math.floor(hash(seed, i, 55) * petals.length)], [cos(a), .7, sin(a)]);
  }
}

export function flowerTower(h, { bed }) {
  const { far, near, seed } = h;
  const { leaf, petals } = BEDS[bed];
  far.bar([0, -h.drop, 0], [0, 3.2, 0], .07, .05, 5, STEEL);
  far.bar([0, -h.drop, 0], [0, .16, 0], 1.12, 1.08, 10, CONCRETE, 1);
  for (let k = 0; k < 4; k++) {
    const r = .98 - .2 * k;
    const y = .4 + .78 * k;
    far.bar([0, y, 0], [0, y + .2, 0], r * .8, r * .86, 8, tint(DARK, 1.6), 2);
    // each ring has one colour as seen from afar
    const c = petals[(k + seed) % petals.length].map((v, i) => v * .6 + leaf[i] * .4);
    far.rock(0, y + .2, 0, r, .2, r, tint(c, .8), { seed: seed + k, sides: 8, rows: 2, sunk: .3, rough: .06, smooth: true, top: c });
    blossoms(near, y + .28, r, .2, 30 - 5 * k, petals, seed + k);
  }
  h.solid(0, 0, 1.1, 1.4);
}

export function tub(h, { bed }) {
  const { far, near, seed } = h;
  const { leaf, petals } = BEDS[bed];
  const kale = bed === 'kale';
  far.bar([0, -h.drop, 0], [0, .45, 0], .4, .52, 8, CONCRETE, 1);
  near.bar([0, .38, 0], [0, .48, 0], .55, .55, 8, tint(CONCRETE, .9), 1);
  far.rock(0, .46, 0, .46, kale ? .07 : .15, .46, leaf, { seed, sides: 7, rows: 1, sunk: .3, rough: .2, smooth: true });
  // heads of cabbage lie open like roses
  if (kale) {
    for (let i = 0; i < 6; i++) {
      const a = i / 5 * TURN;
      const r = i < 5 ? .31 : 0;
      near.rock(cos(a) * r, .55, sin(a) * r, .13, .06, .13, leaf, { seed: seed + i, sides: 6, rows: 1, sunk: .4, rough: .3, top: petals[(seed + i) % 2] });
    }
  } else blossoms(near, .52, .43, .15, 16, petals, seed);
  h.solid(0, 0, .5, .6);
}

const WARM = [.98, .86, .55];
const COLD = [.75, .86, .98];

export function lightTree(h, { words }) {
  const { far, near, seed } = h;
  const lamp = seed % 2 ? WARM : COLD;
  far.bar([0, -h.drop, 0], [0, 4.5, 0], .06, .04, 5, STEEL);
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = i / n * TURN;
    const foot = [cos(a) * 1.35, .25, sin(a) * 1.35];
    far.mark(0, .9).bar(foot, [0, 4.4, 0], .025, .02, 3, i % 3 ? lamp : tint(lamp, .8)).mark();
    // bulbs along the string
    near.mark(0, 1);
    for (let k = 1; k < 5; k++) {
      const t = (k - .3 * (i % 2)) / 5.4;
      near.rock(foot[0] * (1 - t), foot[1] + (4.4 - foot[1]) * t, foot[2] * (1 - t), .05, .05, .05, [[.95, .35, .3], [.4, .8, .45], lamp][(i + k) % 3], { sides: 3, rows: 1, sunk: .5, rough: 0 });
    }
    near.mark();
    const next = (i + 1) / n * TURN;
    near.bar(foot, [cos(next) * 1.35, .25, sin(next) * 1.35], .02, .02, 3, STEEL);
  }
  // star of two triangles, seen from both sides
  far.mark(0, 1);
  for (const up of [1, -1]) {
    const star = [0, 1, 2].map(i => [sin(i / 3 * TURN) * .3, 4.65 + up * cos(i / 3 * TURN) * .3, up * LAYER / 2]);
    for (const side of [1, -1]) face(far, star, [.98, .86, .3], [0, 0, side]);
  }
  far.mark();
  sign(h, words, 1.5, .55);
  h.solid(0, 0, 1.3, 2);
}

export function lightArch(h, { words }) {
  const { far, near, seed } = h;
  const lamp = seed % 2 ? WARM : COLD;
  const R = 1.35;
  // a gate one walks through, its two legs beside the way
  const line = [[-R, -h.drop], [-R, 1.5], ...[1, 2, 3, 4, 5].map(i => [-cos(i / 6 * PI) * R, 1.5 + sin(i / 6 * PI) * R]), [R, 1.5], [R, -h.drop]];
  for (const z of [-.25, .25]) {
    for (let i = 1; i < line.length; i++) far.mark(0, .9).bar([...line[i - 1], z], [...line[i], z], .045, .045, 3, lamp).mark();
  }
  line.slice(1, -1).forEach(([x, y], i) => {
    near.bar([x, y, -.25], [x, y, .25], .03, .03, 3, STEEL);
    near.mark(0, 1).rock(x, y, .32, .08, .08, .08, i % 2 ? [.95, .4, .35] : [.98, .86, .3], { sides: 5, rows: 1, sunk: .5, rough: 0 }).mark();
  });
  for (const e of [-1, 1]) {
    near.box(e * R, -h.drop, 0, .3, .2 + h.drop, .8, CONCRETE);
    h.solid(e * R, 0, .3, 2);
  }
  sign(h, words, .32, 2.62);
}

/** Board with the greeting: z in front of the middle, y its foot */
function sign(h, words, z, y) {
  const { far, near, drop } = h;
  if (y < 1) for (const e of [-1, 1]) near.bar([e * .8, -drop, z], [e * .8, y, z], .03, .03, 4, STEEL);
  board(far, 0, y, z, 2, .4, .06, [.62, .12, .16]);
  h.text(words, 0, z + .03 + LAYER, .92, y + .1, .2, WHITE);
}
