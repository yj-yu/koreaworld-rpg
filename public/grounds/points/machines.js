// Post boxes, vending machines, pay stations and bins. They face +z. ESTIMATED: forms and sizes; the red of Korean post boxes, the slot at 1.1 m; no mark of any company.
import { hash, tint } from '../../nature/kit.js';
import { field } from '../../countryside/town/forms.js';
import { blockRect, level } from '../stand.js';
import { BLUE, CONCRETE, DARK, GREEN, INK, STEEL, WHITE, WOOD, pick } from '../standing/colours.js';

const POST = [.74, .13, .1];
const GLOW = .45;

export function* postbox(site, f, out) {
  const { wide: w, deep: d, high } = site;
  const { far, near, drop, high: ground } = level(f, out, w / 2, d / 2);
  far.box(0, -drop, 0, w * .7, drop + .28, d * .7, tint(DARK, 1.2));
  far.box(0, .28, 0, w, high - .4, d, POST, { bottom: true });
  far.box(0, high - .12, 0, w + .05, .12, d + .05, tint(POST, .85), { taper: .82, bottom: true });
  blockRect(f, out, 0, 0, w, d, ground + high);
  yield;
  const z = d / 2 + .004;
  field(near, 0, 1.06, z, w * .72, .05, INK);
  near.box(0, 1.11, d / 2 + .02, w * .8, .03, .05, tint(POST, .8), { bottom: true });
  field(near, 0, .36, z, w * .8, .4, tint(POST, .9)); // the door, and the hours beside it
  field(near, w * .12, .56, z + .003, w * .4, .14, WHITE);
  const [x, zz] = f.world(0, z + .004);
  out.text('우체통', x, zz, Math.sin(site.yaw), Math.cos(site.yaw), w * .36, ground + .84, .13, WHITE, 'near');
}

export function* vending(site, f, out) {
  const { wide: w, deep: d, high, look } = site;
  const { far, near, drop, high: ground } = level(f, out, w / 2, d / 2);
  const body = pick([[.72, .73, .73], [.24, .36, .5], [.62, .2, .17], [.32, .42, .37]], look);
  far.box(0, -drop, 0, w + .1, drop + .08, d + .1, CONCRETE);
  far.box(0, .08, 0, w, high - .08, d, body);
  const z = d / 2 + .006;
  far.mark(0, GLOW);
  field(far, -w * .06, high * .47, z, w * .78, high * .47, [.8, .85, .87]);
  far.mark();
  blockRect(f, out, 0, 0, w, d, ground + high);
  yield;
  // three shelves of cans and bottles behind the pane, a button below each
  for (let j = 0; j < 3; j++) {
    const y = high * (.8 - .15 * j);
    near.mark(0, GLOW * .8);
    for (let i = 0; i < 7; i++) {
      const colour = pick([[.7, .25, .2], [.25, .42, .62], [.8, .66, .25], [.32, .55, .36], [.5, .36, .26], [.86, .86, .84]], Math.floor(hash(look, i, j) * 6));
      field(near, -w * .39 + (i + .5) * w * .68 / 7, y, z + .004, .055, .13 + .04 * (i % 2), colour);
    }
    near.mark();
    field(near, -w * .06, y - .035, z + .005, w * .74, .02, [.45, .47, .48]);
  }
  field(near, 0, high * .13, z, w * .6, .2, INK);
  field(near, w * .4, high * .55, z, w * .13, .26, [.3, .32, .33]);
  near.mark(0, .9);
  field(near, w * .4, high * .66, z + .003, w * .09, .035, [.5, .9, .6]);
  near.mark();
}

export function* paystation(site, f, out) {
  const { wide: w, deep: d, high, look } = site;
  const { far, near, drop, high: ground } = level(f, out, w / 2, d / 2);
  const body = pick([STEEL, [.32, .4, .5], [.78, .63, .22]], look);
  far.box(0, -drop, 0, w + .15, drop + .1, d + .15, CONCRETE);
  far.box(0, .1, 0, w, high - .1, d, body, { top: DARK });
  blockRect(f, out, 0, 0, w, d, ground + high);
  yield;
  const z = d / 2 + .005;
  near.mark(0, .5);
  field(near, 0, high * .66, z, w * .7, .24, [.55, .7, .78]);
  near.mark();
  field(near, 0, high * .52, z, w * .5, .06, INK);
  const [x, zz] = f.world(0, z + .003);
  out.text('주차요금 정산', x, zz, Math.sin(site.yaw), Math.cos(site.yaw), w * .42, ground + high - .13, .07, WHITE, 'near');
}

/** Two boxes for rubbish and bottles, a round one of boards, or a plain one with a lid */
export function* bin(site, f, out) {
  const { wide: w, deep: d, look } = site;
  const { far, near, drop, high: ground } = level(f, out, w / 2, d / 2);
  const kind = look & 3;
  out.binSlots = [];
  function opening(u, height, v, round = false) {
    const [x, z] = f.world(u, v);
    out.binSlots.push({ x, y: ground + height, z, fx: Math.sin(site.yaw), fz: Math.cos(site.yaw), round, hidden: true });
  }
  const shade = .88 + .03 * (look >> 2 & 7);
  let top = .95;
  if (kind === 0) {
    top = .82;
    far.bar([0, -drop, 0], [0, top, 0], .22, .24, 8, tint(WOOD, shade));
    far.bar([0, top - .02, 0], [0, top, 0], .255, .25, 8, DARK, 1);
    for (let i = 0; i < 8; i++) {
      const t = (i + .5) / 8 * 2 * Math.PI;
      near.bar([.225 * Math.cos(t), .05, .225 * Math.sin(t)], [.243 * Math.cos(t), top - .05, .243 * Math.sin(t)], .02, .02, 3, tint(WOOD, shade * .8));
    }
    near.bar([0, top + .001, 0], [0, top + .004, 0], .17, .17, 8, INK, 1);
    opening(0, top + .004, 0, true);
  } else if (kind === 2) {
    const colour = tint(pick([GREEN, [.35, .37, .38], BLUE], look >> 2), shade);
    far.box(0, -drop, 0, w * .8, drop + .78, d * .9, colour, { taper: 1.08 });
    far.box(0, .78, 0, w * .9, .17, d, tint(colour, .8), { taper: .7, bottom: true });
    const z = d * .485 + .006;
    field(near, 0, .66, z, w * .4, .1, INK);
    opening(0, .66 + .1 / 2, z);
  } else {
    const steel = tint(kind === 1 ? STEEL : [.33, .32, .3], shade);
    for (const e of [-1, 1]) {
      far.box(e * w * .25, -drop, 0, w * .47, drop + .8, d, steel);
      const u = e * w * .25, z = d / 2 + .005;
      field(near, u, .56, z, w * .3, .12, INK);
      opening(u, .56 + .12 / 2, z);
      field(near, e * w * .25, .38, d / 2 + .005, w * .34, .12, e < 0 ? tint(BLUE, 1.1) : tint(GREEN, 1.1));
    }
    far.box(0, .8, 0, w + .06, .06, d + .06, tint(steel, .7), { bottom: true });
    top = .86;
  }
  blockRect(f, out, 0, 0, w * .9, d * .9, ground + top);
  yield;
}
