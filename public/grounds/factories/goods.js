// Goods on pallets, big bags, drums and boards in the open, and the steel of the trade.
//   Pallets: KS T-11, 1.1 by 1.1 m. Drums: 200 litres, .585 m across and .88 m high, four to a pallet (ISO 15750). Big bags: .95 m square.
//   Bars, plates, pipes and beams are 12 m long. ESTIMATED: numbers, colours, sizes of coils.
import { hash, mix, tint } from '../../nature/kit.js';
import { panel } from '../../countryside/field/parts.js';
import { DARK, PRIMER, RUST, STEEL, WHITE, WOOD, ZINC, pick } from './colours.js';
import { LOADS, METAL, PALLET, SPOT } from './format.js';

const LOOKS = {
  film: { skins: [[.68, .71, .72], [.62, .66, .64], [.3, .33, .36]], high: 1.25 },
  carton: { skins: [[.56, .45, .31], [.6, .5, .36]], high: 1.2 },
  bags: { skins: [[.74, .74, .7], [.68, .69, .66]], high: 1.1 },
  drums: { skins: [[.2, .32, .48], [.24, .4, .32], [.5, .19, .14]], high: .88 },
  empty: { skins: [WOOD, WOOD, [.22, .35, .5]], high: 1.5 },
  boards: { skins: [[.66, .55, .38], [.6, .48, .32]], high: .9 },
};
const DECK = .14;

function onDeck({ near }, name, x, y, z, high, skin, draw) {
  if (name === 'bags') for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) near.bar([x + a * .4, y + high - .06, z + b * .4], [x + a * .22, y + high + .22, z + b * .22], .022, .022, 3, [.3, .4, .52]);
  else if (name === 'empty') for (let k = 1; k * .15 < high; k++) near.box(x, y + k * .15 - .03, z, PALLET + .03, .03, PALLET + .03, tint(skin, .5), { bottom: true });
  else if (name === 'film' && draw < .5) near.box(x + .2, y + .7, z + .53, .24, .18, .06, WHITE, { bottom: true });
  else if (name === 'carton' || name === 'boards') for (const k of [.33, .66]) near.box(x, y + high * k, z, PALLET, .02, PALLET, tint(skin, .6), { bottom: true });
}

/** A field of pallets, nx by nz, some places lower or empty */
export function* goods(h, { load, nx, nz, tiers }) {
  const { far, near, seed, drop } = h;
  const name = LOADS[load];
  const { skins, high } = LOOKS[name];
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const n = j * nx + i;
      if (n && hash(seed, n, 80) < .1) continue;
      const [x, z] = [(i - (nx - 1) / 2) * SPOT + .08 * (hash(seed, n, 81) - .5), (j - (nz - 1) / 2) * SPOT + .08 * (hash(seed, n, 82) - .5)];
      const skin = pick(skins, seed + (hash(seed, n, 83) < .2 ? n : 0), 2);
      const up = Math.max(1, tiers - (hash(seed, n, 84) < .3 ? 1 : 0));
      const each = high * (.88 + .16 * hash(seed, n, 85));
      if (name !== 'empty') far.box(x, -drop, z, PALLET, drop + DECK, PALLET, tint(WOOD, .7));
      for (let t = 0; t < up; t++) {
        const y = DECK + t * (each + DECK);
        if (name === 'drums') for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) far.bar([x + a * .28, y, z + b * .28], [x + a * .28, y + high, z + b * .28], .27, .27, 6, skin, 1);
        else if (name === 'empty') far.box(x, t ? y - DECK : -drop, z, PALLET - .06, each + (t ? DECK : drop), PALLET - .06, tint(skin, .75), { top: skin });
        else far.box(x, y, z, 1.04, each, 1.04, skin, { taper: name === 'bags' ? .94 : 1, top: tint(skin, 1.08) });
        if (nx * nz * tiers < 25) onDeck(h, name, x, y, z, each, skin, hash(seed, n, 86));
      }
      h.solid(x, z, .55, up * (each + DECK));
    }
    yield;
  }
  if (name !== 'empty') near.box(0, .02, 0, nx * SPOT, .015, .1, tint(DARK, 2));
}

/** Coils of strip on their bobbins, the eye along v, a second layer in the hollows */
export function* coils(h, { n }) {
  const { far, near, seed, drop } = h;
  const skin = pick([ZINC, STEEL, mix(STEEL, RUST, .5)], seed, 3);
  const r = .76;
  far.box(0, -drop, 0, n * 1.62, drop + .1, .9, tint(WOOD, .6));
  for (let k = 0; k < 2 * n - 1; k++) {
    if (k >= n && hash(seed, k, 87) < .4) continue;
    const [x, y] = k < n ? [(k - (n - 1) / 2) * 1.6, .1 + r] : [(k - n - (n - 2) / 2) * 1.6, .1 + r * 2.72];
    const wide = 1.1 + .4 * hash(seed, k, 88);
    const colour = tint(skin, .9 + .2 * hash(seed, k, 89));
    far.bar([x, y, -wide / 2], [x, y, wide / 2], r, r, 10, colour, 2);
    for (const e of [-1, 1]) near.bar([x, y, e * (wide / 2 - .02)], [x, y, e * (wide / 2 + .035)], .27, .27, 8, DARK, 2);
    for (const z of [-.25, .25]) near.bar([x, y, z - .02], [x, y, z + .02], r + .015, r + .015, 10, tint(colour, .65));
    if (k % 3 === 2) yield;
  }
  h.block(0, 0, n * 1.62, 1.4, 2.3);
}

const LONG = 12;

function plates({ far, near }, seed) {
  for (let i = 0; i < 3; i++) {
    const [high, wide] = [.18 + .3 * hash(seed, i, 90), 2.2 + .6 * hash(seed, i, 91)];
    const x = (i - 1) * .15;
    const y = .16 + i * .62;
    const colour = tint(i & 1 ? mix(STEEL, RUST, .4) : RUST, .9 + .2 * hash(seed, i, 92));
    far.box(x, y, 0, LONG - i * .8, high, wide, colour, { bottom: true });
    for (let k = 1; k < 4; k++) near.box(x, y + high * k / 4, 0, LONG - i * .8 + .04, .02, wide + .04, tint(colour, .6), { bottom: true });
    for (const u of [-4, 0, 4]) far.box(u, y - .16, 0, .16, .16, wide, tint(WOOD, .7));
    if (y + high > .16 + (i + 1) * .62) break;
  }
}

function bars({ far, near }, seed) {
  for (let i = 0; i < 6; i++) {
    const [y, z] = [.16 + Math.floor(i / 3) * .5, (i % 3 - 1) * .95];
    if (i > 2 && hash(seed, i, 93) < .3) continue;
    const colour = mix(RUST, STEEL, .6 * hash(seed, i, 94));
    far.box(0, y, z, LONG - .4 * hash(seed, i, 95), .36, .7, colour, { bottom: true });
    for (const u of [-4.5, -1.5, 1.5, 4.5]) near.box(u, y - .02, z, .06, .41, .74, DARK, { bottom: true });
    for (const up of [.12, .24]) near.box(0, y + up, z, LONG, .02, .73, tint(colour, .6), { bottom: true });
  }
}

function pipes({ far, near }, seed) {
  const r = .24 + .12 * hash(seed, 1, 96);
  const colour = pick([[.3, .32, .34], RUST, ZINC, [.24, .38, .36]], seed, 4);
  const n = Math.floor(1.45 / r);
  for (let t = 0; t < 3; t++) for (let i = 0; i < n - t; i++) {
    const [y, z] = [.16 + r + t * r * 1.74, (i - (n - t - 1) / 2) * 2 * r];
    far.bar([-LONG / 2, y, z], [LONG / 2, y, z], r, r, 6, tint(colour, .9 + .16 * hash(t, i, 97)), 2);
    for (const e of [-1, 1]) near.bar([e * (LONG / 2 - .02), y, z], [e * (LONG / 2 + .035), y, z], r * .84, r * .84, 7, DARK, 2);
  }
}

function beams({ far }, seed) {
  const colour = pick([PRIMER, RUST, STEEL], seed, 5);
  for (let i = 0; i < 8; i++) {
    const [y, z] = [.16 + Math.floor(i / 4) * .46, (i % 4 - 1.5) * .68];
    if (i > 5 && hash(seed, i, 98) < .5) continue;
    const c = tint(colour, .9 + .2 * hash(seed, i, 99));
    for (const up of [0, .36]) far.box(0, y + up, z, LONG, .035, .36, c, { bottom: true });
    far.box(0, y + .035, z, LONG, .33, .03, tint(c, .8));
  }
}

const DRAW = { plates, bars, pipes, beams };

/** Long steel on timbers, along u */
export function* steel(h, { load }) {
  for (const u of [-4.5, 0, 4.5]) h.far.box(u, -h.drop, 0, .22, h.drop + .16, 3, tint(WOOD, .65));
  yield;
  DRAW[METAL[load]](h, h.seed);
  h.block(0, 0, LONG, 2.9, 1.1);
}

/** Hull blocks and large pieces that wait on supports: 0 a block of plates and frames, 1 a vessel on saddles, 2 a section of a steel tower */
export function* part(h, { form }) {
  const { far, near, seed, drop } = h;
  const skin = pick([PRIMER, [.46, .47, .46], [.4, .3, .24]], seed, 6);
  if (form === 0) {
    const [long, wide, high] = [9.6, 6.6, 2.6 + 2 * hash(seed, 1, 100)];
    for (const u of [-3.6, 0, 3.6]) for (const v of [-2.4, 2.4]) far.box(u, -drop, v, .5, drop + 1.1, .5, tint(STEEL, .7));
    far.box(0, 1.1, 0, long, .3, wide, skin, { bottom: true });
    far.box(0, 1.4 + high, 0, long, .12, wide, tint(skin, 1.06), { bottom: true });
    far.box(0, 1.4, -wide / 2 + .1, long, high, .1, tint(skin, .9));
    for (let k = 0; k < 7; k++) {
      far.box((k / 6 - .5) * (long - .2), 1.4, 0, .08, high, wide - .2, tint(skin, .8));
      near.box((k / 6 - .5) * (long - .2), 1.4 + high * .45, wide / 2 - .1, .3, .08, .3, tint(skin, 1.2), { bottom: true });
    }
    for (const v of [-2, -1, 0, 1, 2]) near.box(0, 1.5 + high - .3, v, long - .2, .2, .04, tint(skin, .7), { bottom: true });
    h.block(0, 0, long, wide, 1.5 + high);
    return;
  }
  const r = form === 1 ? 1.5 : 2;
  const long = form === 1 ? 9 : 10.4;
  const colour = form === 1 ? pick([ZINC, PRIMER], seed, 7) : [.72, .73, .72];
  for (const u of [-long * .3, long * .3]) far.box(u, -drop, 0, .5, drop + .3 + r * .5, r * 1.7, tint(STEEL, .7));
  far.bar([-long / 2, .3 + r, 0], [long / 2, .3 + r, 0], r, r, 14, colour, form === 2 ? 0 : 2);
  yield;
  for (const e of [-1, 1]) {
    if (form === 1) far.bar([e * long / 2, .3 + r, 0], [e * (long / 2 + .5), .3 + r, 0], r, r * .55, 14, tint(colour, .92), 1);
    else far.bar([e * (long / 2 - .05), .3 + r, 0], [e * long / 2, .3 + r, 0], r * .97, r * .97, 14, [.3, .31, .31], 2);
  }
  for (const u of [-.35, 0, .35]) near.bar([u * long, .3 + r, 0], [u * long + .06, .3 + r, 0], r + .02, r + .02, 14, tint(colour, .8));
  if (form === 1) for (const u of [-2.4, .6, 2.6]) near.bar([u, .2 + 2 * r, 0], [u, .75 + 2 * r, 0], .22, .22, 8, STEEL, 1);
  h.block(0, 0, long + 1, 2 * r, 2 * r);
}
