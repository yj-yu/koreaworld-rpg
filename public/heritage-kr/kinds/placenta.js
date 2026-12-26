// Placenta chambers (taesil), where the royal house of Joseon buried the umbilical cords of its children on round hill tops. Documented: name and place.
// Typical: a king's chamber was rebuilt after his accession as a small stone stupa (square seat, round body, eight sided roof) inside an eight
// sided railing on a stone floor, with a stele on a turtle beside it; a prince or princess has only the seat, a bulb shaped body and a lid
// with a small stele before it. Of many only the stele or scattered parts are left. By the name: "-bi" is the stele, "-ji" the scattered
// remains, King Sejong's sons at Seongju a field of small ones, Kim Yusin a kerbed mound. Sizes are estimates.
import { hash, tint } from '../../nature/kit.js';
import { GRANITE, MARBLE, PALE, slab, turned, worn } from '../stone.js';
import { grass, mound } from '../parts/mound.js';
import { kerb, rubble } from '../parts/masonry.js';
import { headstone, railing } from '../parts/grave-stones.js';
import { block, home, put } from '../parts/lay.js';
const { PI, cos, sin } = Math;

/** 'king', 'stele', 'child', 'field', 'remains' or 'mound'. */
export function formOf(name = '', seed = 0) {
  if (/김유신/.test(name)) return 'mound';
  if (/왕자/.test(name)) return 'field';
  if (/태실지$/.test(name)) return 'remains';
  if (/옹주|왕녀|산덕리/.test(name)) return 'child';
  if (/태실비$/.test(name)) return 'stele';
  return name && name !== '태실' ? 'king' : ['king', 'child', 'king', 'stele', 'remains'][Math.floor(hash(seed, 1) * 5)];
}

export const foot = ({ name, seed }) => ({ king: [7.4, 6.4], stele: [4, 4], child: [3, 3.6], field: [8, 7], remains: [6, 6], mound: [7.4, 7.4] })[formOf(name, seed)];

/** The stone stupa over the chamber, h metres tall. */
function stupa(S, col, seed, h) {
  S.box(0, -.35, 0, h * .6, .35 + h * .16, h * .6, worn(col, seed, 1, .3));
  turned(S, [[h * .2, h * .16], [h * .29, h * .26], [h * .31, h * .4], [h * .25, h * .55], [h * .17, h * .59]], 10, worn(col, seed, 2));
  const eave = [[h * .18, h * .58], [h * .4, h * .61], [h * .41, h * .66], [h * .3, h * .74], [h * .1, h * .82]];
  turned(S, eave, 8, [.75, 1, 1.05, 1.02].map(k => tint(col, k)), { flat: true, twist: PI / 8 });
  turned(S, [[h * .08, h * .82], [h * .12, h * .87], [h * .06, h * .92], [h * .08, h * .95], [0, h]], 8, worn(col, seed, 3));
}

/** Stele on a turtle that lifts its head to +z, dragons on the rounded capstone. */
function turtleStele(S, col, seed, h) {
  const c = worn(col, seed, 4, .2);
  S.box(0, -.35, 0, 1.25, .5, 1.75, tint(c, .9));
  turned(S, [[.66, .12], [.68, .26], [.52, .46], [.26, .58], [0, .6]], 12, c, { sz: 1.2 });
  S.bar([0, .28, .68], [0, .56, 1.02], .17, .15, 7, c);
  S.rock(0, .68, 1.1, .19, .18, .25, tint(c, 1.05), { rough: .1, sunk: .5, sides: 7, rows: 2, smooth: true, seed });
  for (const e of [-1, 1]) for (const f of [-1, 1]) S.box(e * .56, .1, f * .5, .24, .16, .34, c, { yaw: e * f * .5 });
  const face = hash(seed, 5) < .5 ? MARBLE : PALE, top = .56 + h * .74;
  S.box(0, .5, 0, h * .38, top - .5, h * .13, worn(face, seed, 6));
  const cap = Array.from({ length: 9 }, (_, i) => [cos(i / 8 * PI) * h * .24, top + sin(i / 8 * PI) ** .8 * h * .26]), d = h * .09;
  for (let i = 0; i < 8; i++) {
    const [a, b] = [cap[i], cap[i + 1]], k = tint(face, i % 2 ? .84 : .94);
    S.tri([0, top, d], [a[0], a[1], d], [b[0], b[1], d], k);
    S.tri([0, top, -d], [b[0], b[1], -d], [a[0], a[1], -d], k);
    S.quad([a[0], a[1], d], [a[0], a[1], -d], [b[0], b[1], -d], [b[0], b[1], d], tint(face, .9));
  }
  S.quad([-h * .24, top, -d], [h * .24, top, -d], [h * .24, top, d], [-h * .24, top, d], tint(face, .7));
}

function* king({ far, near, out, at, seed }, whole = 1) {
  const col = hash(seed, 2) < .5 ? GRANITE : PALE, cx = -1.15, cz = -.3, r = 2.1, h = 1.9 + .35 * hash(seed, 3);
  // the floor of fan shaped slabs, level, with a step at its edge
  const ring = Array.from({ length: 8 }, (_, i) => [cx + sin((i + .5) * PI / 4) * (r + .3), cz + cos((i + .5) * PI / 4) * (r + .3)]), high = Math.max(...ring.map(p => at.ground(...p))), low = Math.min(...ring.map(p => at.ground(...p)));
  const y = low + Math.min(high - low, .9) * .75 + .14, floor = { ...at, ground: () => y };
  home(far, at); home(near, at);
  far.slab(ring, low - .4, y, worn(col, seed, 7, .3), { top: tint(col, .97) });
  yield;
  const has = i => whole === 1 || hash(seed, i, 9) < whole;
  railing(far, floor, { cx, cz, r, n: 8, h: 1, col, seed, has });
  yield;
  put(far, floor, cx, cz);
  if (whole === 1) stupa(far, col, seed, h);
  else { far.box(0, -.3, 0, 1.1, .62, 1.1, worn(col, seed, 1)); far.rock(1.05, .1, .5, .55, .4, .55, col, { seed, rough: .08, sides: 9, rows: 3, sunk: .3, smooth: true }); }
  block(out, at, cx, cz, r * .95, 1.2);
  yield;
  put(far, at, 2.35, .3);
  if (whole === 1) turtleStele(far, col, seed, 1.9 + .4 * hash(seed, 4));
  else headstone(far, col, seed, { h: 1.2 });
  block(out, at, 2.35, .3, .7, 2);
  if (whole < 1) { home(near, at); rubble(near, at, .6, 2.3, 7, 2.2, col, seed, .24); }
}

function child(S, near, col, seed, k) {
  slab(S, -.35, .35 + .2 * k, 1.15 * k, 1.15 * k, worn(col, seed, 1, .3), { bevel: .04 });
  turned(S, [[.36 * k, .2 * k], [.47 * k, .45 * k], [.46 * k, .7 * k], [.36 * k, .88 * k]], 10, worn(col, seed, 2));
  turned(S, [[.36 * k, .86 * k], [.56 * k, .92 * k], [.52 * k, 1.05 * k], [.26 * k, 1.2 * k], [.13 * k, 1.24 * k], [.15 * k, 1.36 * k], [0, 1.46 * k]], 8, tint(worn(col, seed, 3), 1.03));
}

function* field({ far, near, out, at, seed }) {
  for (let i = 0; i < 10; i++) {
    const back = i < 5, u = (i % 5 - 2) * 1.55, v = back ? -1.7 : 1.3;
    put(far, at, u, v);
    if (hash(seed, i, 2) < .82) child(far, near, GRANITE, seed + i, .72);
    else far.box(0, -.35, 0, .84, .5, .84, worn(GRANITE, seed, i)); // sons who fell from favour: only the seat is left
    put(near, at, u, v + .95);
    headstone(near, GRANITE, seed + i, { h: .78, w: .34 });
    block(out, at, u, v, .5, 1);
    yield;
  }
}

export function* make(site) {
  const { far, near, out, at, env, seed, name } = site, form = formOf(name, seed), col = hash(seed, 2) < .5 ? GRANITE : PALE;
  if (form === 'king') yield* king(site);
  else if (form === 'remains') yield* king(site, .55);
  else if (form === 'field') yield* field(site);
  else if (form === 'stele') {
    home(far, at);
    mound(far, at, { cz: -1.1, rx: 2, h: .5, col: grass(env, seed), sides: 14, rings: 4, full: .95 });
    put(far, at, 0, .4);
    turtleStele(far, col, seed, 2.1 + .5 * hash(seed, 4));
    block(out, at, 0, .4, .8, 2.4);
  } else if (form === 'child') {
    put(far, at, 0, -.3);
    child(far, near, col, seed, 1.15);
    block(out, at, 0, -.3, .7, 1.6);
    put(far, at, 0, 1.1);
    headstone(far, col, seed, { h: 1.15 });
  } else {
    home(far, at);
    for (const [i, r] of [3.4, 2.7].entries()) kerb(far, at, { r, h: .35 + i * .35, n: 18, col: GRANITE, seed: seed + i });
    mound(far, at, { rx: 2.6, h: 1.5, lift: .6, col: grass(env, seed), full: .75 });
    block(out, at, 0, 0, 2.9, 1.3);
  }
}
