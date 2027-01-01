// The trees of an orchard near the player, one by one, in the shape they are trained to. ESTIMATED: all shapes.
import { hash, tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/hill/frame.js';
import { strip } from '../barriers/lay.js';
import { BARK, along, covered, crownColour, hedge, wood } from './body.js';
import { treesOf } from './format.js';

const { cos, max, min, PI, sin } = Math;
const TURN = 2 * PI;
const WIRE = [.6, .62, .62];
const ROOM = 400;   // triangles for the trees of a patch
const LEAVES = 140;  // of a patch, in the near part
const FRUIT = 60;
const SHAPES = [[7, 3, 42], [6, 2, 24], [5, 2, 20], [4, 2, 16], [5, 1, 10], [4, 1, 8]]; // sides, rings, triangles of a crown
// where the crown begins and how high its middle bulges, as shares of the height
const LOW = { vase: .3, round: .03, crown: .24 };

/** A slender spindle: four sides that lean in, cut off at the top, none like the next */
function spindle(S, x, y, z, r, h, seed, colour) {
  const turn = hash(seed, 1, 217) * TURN;
  const at = (i, top) => {
    const a = turn + i * TURN / 4;
    const out = r * (top ? .3 : 1) * (.8 + .4 * hash(seed, i % 4, top ? 218 : 219));
    return [[x + out * cos(a), y + (top ? h * (.88 + .12 * hash(seed, i % 4, 220)) : 0), z + out * sin(a)], [cos(a) * .92, top ? .6 : .2, sin(a) * .92]];
  };
  for (let i = 0; i < 4; i++) {
    const Q = [at(i + 1, 0), at(i, 0), at(i, 1), at(i + 1, 1)];
    S.quad(...Q.map(q => q[0]), tint(colour, .94 + .05 * i), Q.map(q => q[1]));
  }
  S.quad(...[3, 2, 1, 0].map(i => at(i, 1)[0]), tint(colour, 1.1));
}

/** A bush that reaches down to the ground, three triangles for each side */
function bush(S, x, y, z, r, h, sides, seed, colour) {
  const at = (i, k) => {
    const a = seed + i * TURN / sides;
    const out = r * [.86, 1][k] * (.86 + .28 * hash(seed, i % sides, 222 + k));
    return [[x + out * cos(a), y + h * [-.04, .56][k], z + out * sin(a)], [cos(a) * .9, k * .55, sin(a) * .9]];
  };
  for (let i = 0; i < sides; i++) {
    const Q = [at(i + 1, 0), at(i, 0), at(i, 1), at(i + 1, 1)];
    S.quad(...Q.map(q => q[0]), tint(colour, .84 + .06 * (i % 3)), Q.map(q => q[1]));
    S.tri(Q[3][0], Q[2][0], [x, y + h, z], tint(colour, 1.06), [Q[3][1], Q[2][1], [0, 1, 0]]);
  }
}

/** A small thing with four faces: a fruit, or a bag that hangs from its stalk */
function drop(S, x, y, z, r, turn, colour) {
  const at = i => [x + r * cos(turn + i * TURN / 3), y - r * .7, z + r * sin(turn + i * TURN / 3)];
  const top = [x, y + r * 1.2, z];
  for (let i = 0; i < 3; i++) S.tri(at(i + 1), at(i), top, tint(colour, 1.12 - .14 * i));
  S.tri(at(0), at(1), at(2), tint(colour, .75));
}

/** Trunk and limbs of a bare tree or one whose crown is open below */
function limbs(S, kind, y, u, v, q, { bare, thick }) {
  const { form, tall, wide } = kind;
  const colour = tint(BARK, .85 + .35 * q);
  if (form === 'spindle') {
    S.blade(u, y, v, tall * .96, .13, q * 3, 0, colour);
    if (bare) for (let k = 0; k < 2; k++) S.blade(u, y + tall * (.24 + .28 * k), v, tall * .13, .09, q * 6 + k * 2.4, wide * (.5 - .1 * k), colour);
    return;
  }
  const fork = tall * { trellis: .72, vase: .2, round: .1, crown: .3 }[form];
  const top = bare || form === 'trellis' ? fork : tall * (LOW[form] + .18); // into the crown
  if (thick) S.bar([u, y - .1, v], [u, y + top, v], tall * .035, tall * .026, 3, colour);
  else S.blade(u, y - .1, v, top * 1.7, .24, q * 3, 0, colour);
  if (!bare && form !== 'trellis') return;
  const n = form === 'trellis' ? 4 : thick ? 6 : 4;
  for (let k = 0; k < n; k++) {
    const a = q * 6 + k * TURN / n;
    const out = wide * (form === 'trellis' ? .46 : k % 2 ? .46 : .28);
    S.blade(u, y + fork * .9, v, form === 'trellis' ? tall * .27 : tall * (k % 2 ? .62 : .78) - fork * .1, .05 * tall ** .5 + .05, a, out, tint(colour, .9 + .2 * hash(k, Math.round(q * 99), 211)));
  }
}

function crown(S, kind, now, y, u, v, q, [sides, rings], seed) {
  const low = kind.tall * LOW[kind.form];
  const full = .74 + .26 * max(now.leaf, now.bloom);
  const size = full * (.9 + .16 * q);
  const colour = tint(crownColour(kind, now, false), .9 + .2 * hash(seed, 1, 212));
  const high = (kind.tall * (.9 + .16 * q) - low) / 2;
  S.rock(u, y + low, v, kind.wide / 2 * size, high, kind.wide / 2 * size, colour, { seed, sides, rows: rings, rough: .16, sunk: 0, smooth: true, top: tint(colour, 1.1) });
}

/** The flat canopy of pears and kiwis, with the side one sees from below */
function canopy(S, f, kind, now, row, seed, P) {
  const colour = crownColour(kind, now);
  const half = kind.wide / 2;
  const skin = P.map(({ t, y }, i) => [[-1, .8], [-.84, 1], [.84, 1.02], [1, .8]].map(([a, h]) => [t, y + kind.tall * (h + .05 * hash(seed, i, 213)), row.v + a * half]));
  f.zero(S);
  sheet(S, skin, (i, k) => tint(colour, .9 + .18 * hash(seed + i, k, 214)));
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]].map(({ t, y }) => e => [t, y + kind.tall * .82, row.v + e * half * .97]);
    S.quad(a(-1), b(-1), b(1), a(1), tint(colour, .6));
  }
}

/** Place on the outside of a crown: [x, y, z] from the foot of the tree. a: way round, t: height as a share */
function onCrown({ form, tall, wide }, a, t) {
  if (form === 'spindle') return [cos(a) * wide * (.45 - t * .22), tall * (.16 + .72 * t), sin(a) * wide * (.45 - t * .22)];
  if (form === 'round') return [cos(a) * wide * (t < .5 ? .44 : .72 - .56 * t), tall * (.1 + .82 * t), sin(a) * wide * (t < .5 ? .44 : .72 - .56 * t)];
  if (form === 'trellis') return [cos(a) * wide * .44 * (.3 + .7 * t), tall * .8, sin(a) * wide * .44 * (.3 + .7 * t)];
  const low = LOW[form];
  const bulge = sin(PI * (.12 + .72 * t)) * .45;
  return [cos(a) * wide * bulge, tall * (low + (1 - low) * (.08 + .8 * t)), sin(a) * wide * bulge];
}

/** Leaves, blossom, fruit and bags of the patch, or its twigs in winter */
function* small(S, f, kind, now, trees, seed) {
  const leafy = covered(now);
  const place = (i, n) => {
    const { u, v, y } = trees[Math.floor((i + .5) / n * trees.length)];
    const [q, t] = [hash(seed, i, n), hash(seed, i, n + 1)];
    const [x, h, z] = onCrown(kind, q * TURN, t);
    return { p: [u + x, y + h, v + z], a: q * TURN, q, t };
  };
  const colour = leafy ? crownColour(kind, now, false) : BARK;
  for (let i = 0; i < LEAVES; i++) {
    const { p: [x, y, z], a, t } = place(i, LEAVES);
    const flower = kind.bloom && hash(seed, i, 215) < now.bloom;
    if (leafy) S.blade(x, y - .14, z, .3, .24, PI / 2 - a, .15, flower ? tint(kind.bloom, 1.05) : tint(colour, .8 + .5 * t));
    else if (i % 2) S.blade(x, y - .3, z, .55, .03, PI / 2 - a, .1, tint(colour, .9 + .3 * t));
    if (i % 30 === 29) yield;
  }
  const count = Math.round(FRUIT * now.fruit);
  for (let i = 0; i < count; i++) {
    const { p: [x, y, z], a, q } = place(i, FRUIT);
    const size = kind.size * (.55 + .45 * max(now.ripe, now.bags ? 1 : 0)) * 1.3;
    drop(S, x, y - (kind.form === 'trellis' ? .12 : 0), z, now.bags ? .1 : size, a, tint(now.bags || now.fruitColour, .9 + .2 * q));
    if (i % 24 === 23) yield;
  }
}

/** Posts and wires that carry the spindles, or the wires of a canopy */
function support(near, f, kind, row, high, P) {
  const spindle = kind.form === 'spindle';
  if (spindle) {
    const n = max(1, Math.round((row.to - row.from) / 11));
    for (let i = 0; i <= n; i++) {
      const u = row.from + (row.to - row.from) * i / n;
      const y = f.ground(u, row.v);
      near.bar([u, y - .2, row.v], [u, y + high, row.v], .035, .035, 3, WIRE);
    }
  }
  const wires = spindle ? [[0, .9], [0, 1.9]] : [-.3, 0, .3].map(w => [w * kind.pitch, kind.tall * .97]);
  for (const [w, h] of wires) for (let i = 1; i < P.length; i++) strip(near, [P[i - 1].t, P[i - 1].y + h, row.v + w], [P[i].t, P[i].y + h, row.v + w], .007, [0, 1, 0], WIRE);
}

/** All trees of a patch one by one. high: metres of its posts. dry(u, v): no tree stands in water */
export function* single(site, f, { far, near }, kind, now, high) {
  const trees = site.rows.flatMap(row => treesOf(site, row, kind.step).map(u => ({ u, v: row.v, y: f.ground(u, row.v) })));
  if (!trees.length) return trees;
  const leafy = covered(now);
  const flat = kind.form === 'trellis';
  f.zero(near);
  for (const row of site.rows) {
    if (!flat && kind.form !== 'spindle') continue;
    const profile = along(f, row);
    support(near, f, kind, row, high, profile);
    if (flat && leafy) canopy(far, f, kind, now, row, site.seed + Math.round(row.v), profile);
  }
  yield;
  f.zero(far);
  const room = ROOM / trees.length;
  const shape = SHAPES.find(s => s[2] + 6 <= room) || SHAPES.at(-1);
  const sides = min(7, Math.floor(room / 3)); // of a bush
  const low = kind.form === 'round' && sides < 4; // low bushes, too many to be told apart
  if (low) for (const row of site.rows) leafy ? hedge(far, f, kind, now, site, row, true) : wood(far, f, kind, site, row, 2, 0);
  const thick = room > shape[2] + (leafy ? 5.9 : 17) || flat;
  for (const [i, { u, v, y }] of low ? [] : trees.entries()) {
    const seed = site.seed % 9973 + i;
    const q = hash(seed, i, 216);
    if (kind.form !== 'round' || !leafy) limbs(leafy && kind.form === 'spindle' ? near : far, kind, y, u, v, q, { bare: !leafy, thick });
    if (leafy && kind.form === 'spindle') spindle(far, u, y + kind.tall * .13, v, kind.wide * .5 * (.7 + .3 * max(now.leaf, now.bloom)), kind.tall * (.76 + .16 * q), seed, tint(crownColour(kind, now, false), .9 + .2 * q));
    else if (leafy && kind.form === 'round') bush(far, u, y, v, kind.wide * (.47 + .06 * q), kind.tall * (.88 + .18 * q), sides, seed, tint(crownColour(kind, now, false), .9 + .2 * q));
    else if (leafy && !flat) crown(far, kind, now, y, u, v, q, shape, seed);
    if (i % 8 === 7) yield;
  }
  yield;
  yield* small(near, f, kind, now, trees, site.seed % 9973);
  return trees;
}
