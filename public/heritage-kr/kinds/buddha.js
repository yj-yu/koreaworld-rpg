// Stone Buddhas and Bodhisattvas in the open. Documented: the name, which gives pose, number of figures and rank of the figure (image-name.js), and the
// height of a few famous ones (TALL, rounded, after the descriptions of the Korea Heritage Service). Typical: lotus seat and halo of the Silla and
// early Goryeo ages, pillar like country figures of Maitreya with a flat stone hat, slabs with the figure in half relief, worn faces, open shelters.
// Estimated: every other size, and which of these forms an image gets where its name does not tell.
import { hash, tint } from '../../nature/kit.js';
import { DARK, GRANITE, PALE, worn } from '../stone.js';
import { pen } from '../parts/skin.js';
import { figure } from '../parts/figure.js';
import { anyHat, hat, head } from '../parts/head.js';
import { disc, haloStone, seat } from '../parts/seat.js';
import { boulder, stone } from '../parts/crag.js';
import { shelter } from '../parts/shelter.js';
import { groupOf, mudraOf, notOutdoors, poseOf, topOf } from '../parts/image-name.js';

const TALL = [[/관봉/, 4, 'square', 'earth'], [/대조사/, 10, 'double'], [/충주 미륵리/, 10.6, 'octagon'], [/당진 안국사지/, 4.9, 'square'], [/개태사지/, 4, null], [/고도리/, 4.2, 'square'], [/매산리석불/, 5.6, 'square'], [/어석리/, 4.3, 'octagon'], [/상하리미륵/, 6, 'round'], [/감산사/, 1.1, null]];

/** Everything decided about an image before it is drawn. */
export function plan(name = '', seed = 1) {
  if (notOutdoors(name)) return { form: 'none' };
  const q = i => hash(seed, i, 50), known = TALL.find(([r]) => r.test(name)), group = groupOf(name);
  const pose = poseOf(name) || (group !== 'one' || /미륵|석불$/.test(name) || q(1) < .5 ? 'standing' : 'seated');
  const top = topOf(name, seed), country = pose === 'standing' && top !== 'bald' && (known?.[2] || (/미륵/.test(name) ? q(2) < .75 : /리\s?석(불|조)/.test(name) && q(2) < .4));
  const capped = known ? known[2] : (country && q(3) < .62) || (pose === 'seated' && /미륵/.test(name) && q(3) < .5) ? anyHat(seed) : null;
  const height = known ? known[1] : pose === 'standing' ? (country ? 2.3 + 1.7 * q(4) : 1.6 + 1.1 * q(4)) : 1.05 + .7 * q(4);
  const slab = !country && !capped && group === 'one' && (/(선각|비상|석불상)/.test(name) || (pose === 'standing' && q(5) < .3));
  const form = group !== 'one' ? group : /불감/.test(name) ? 'house' : slab ? 'slab' : country ? 'country' : pose;
  const crowd = group === 'triad' || group === 'group';
  const halo = /광배/.test(name) ? 'boat' : country || capped || group === 'group' ? null : q(6) < .4 ? 'boat' : q(6) < .55 ? 'disc' : null;
  const sheltered = !known && height < 2.7 && form !== 'house' && form !== 'head' && !crowd && q(7) < .28;
  return {
    form, pose, group, height, top: capped ? 'hat' : top, hat: capped, mudra: known?.[3] || mudraOf(name, pose, seed), halo, sheltered,
    age: .2 + .75 * q(8), seat: ['full', 'full', 'low', 'block'][q(9) * 4 | 0], col: q(10) < .3 ? PALE : q(10) < .45 ? DARK : GRANITE,
  };
}

export const foot = ({ name, seed }) => {
  const p = plan(name, seed);
  if (p.form === 'none') return [1, 1];
  if (p.sheltered) return [3.5, 3.1];
  return ['triad', 'group', 'pair'].includes(p.form) ? [3.6, 2] : [Math.max(2, Math.min(3.6, p.height * .6)), 2];
};

/** Rough footing stone round x, z whose top is at y. */
function footing(S, at, x, z, a, b, y, p, seed) {
  const g = Math.min(at.ground(x - a, z), at.ground(x + a, z), at.ground(x, z + b), at.ground(x, z - b));
  stone(S, [[g - .35, a, b, x, z], [g + (y - g) * .6, a, b, x, z], [y, a * .9, b * .9, x, z]], { n: 10, rough: .1, pow: 3, seed, col: tint(p.col, .93), moss: .5 });
}

/** One figure with what belongs to it, its foot at y. Returns the height it reaches. */
function image(C, p, { x = 0, z = 0, y, height = p.height, seed, small = false, yaw = 0, top = p.top, mudra = p.mudra, pose = p.pose, halo = p.halo }) {
  const place = { x, y, z, k: height, yaw }, stands = pose === 'standing', pillar = stands && p.form === 'country';
  const o = { pose: pillar ? 'pillar' : pose, top, mudra: pillar && mudra === 'ease' ? 'breast' : mudra, col: p.col, seed, worn: p.age, sides: small ? 6 : 10, detail: !small || p.age < .5, folds: small ? 3 : 6, light: small && p.form !== 'pair' };
  const f = figure(pen(C.far, place), pen(C.near, place), o), headY = y + (f.crown - f.headHalf) * height;
  if (p.hat && !small) hat(pen(C.far, { x, z, yaw, y: 0 }), y + (f.crown - .012) * height, f.headHalf * height * (p.hat === 'double' ? 1.75 : 2), p.hat, p.col, seed);
  if (halo === 'boat') {
    const w = height * (stands ? .27 : .46), broken = small || hash(seed, 57) < .6 ? 0 : .16;
    haloStone(pen(C.far, place0(x, z, yaw)), pen(C.near, place0(x, z, yaw)), { y: y - .04, z: -height * (stands ? .075 : .13), w, h: height * 1.2, thick: .1 + height * .03, col: p.col, seed, headY, headR: height * (stands ? .12 : .17), broken });
  } else if (halo === 'disc') {
    disc(pen(C.far, place0(x, z, yaw)), pen(C.near, place0(x, z, yaw)), headY, -height * (stands ? .06 : .09), height * (stands ? .16 : .24), p.col, seed);
  }
  return y + height;
}
const place0 = (x, z, yaw) => ({ x, z, yaw });

function seatedOn(C, p, seed) {
  const g = C.at.ground(0, 0), r = p.height * .5, h = p.seat === 'full' ? .5 + .3 * p.height : p.seat === 'low' ? .28 : .4;
  const y = seat(C.far, C.near, g, r, h, p.seat, p.col, seed);
  return image(C, p, { y, seed });
}

function standingOn(C, p, seed) {
  const y = Math.max(C.at.ground(0, 0), 0) + .2, r = p.height * .19;
  if (p.form === 'country') footing(C.far, C.at, 0, 0, r * 1.15, r, y, p, seed);
  else seat(C.far, C.near, y - .24, r * 1.25, .24, p.height > 2.6 ? 'block' : 'low', p.col, seed);
  return image(C, p, { y, seed });
}

// The figure in half relief on the face of one tall slab.
function onSlab(C, p, seed) {
  const g = C.at.ground(0, 0), h = p.height, w = h * (p.pose === 'standing' ? .27 : .47), y = g + .3;
  const base = Math.min(g, C.at.ground(-w, 0), C.at.ground(w, 0)) - .4, top = y + h * 1.12;
  stone(C.far, [[base, w * 1.02, .2, 0, -.2], [y + h * .4, w * 1.05, .19, 0, -.2], [y + h * .85, w * .95, .17, 0, -.2], [top, w * .62, .13, 0, -.2]], { n: 12, rough: .07, pow: 4, seed, col: p.col, moss: .4 });
  const o = { pose: p.pose, top: p.top, mudra: p.mudra, col: tint(p.col, 1.05), seed, worn: p.age, sides: 10 }, place = { y, z: -.035, k: h, flat: .62, cut: true };
  figure(pen(C.far, place), pen(C.near, place), o);
  return top;
}

function triad(C, p, seed) {
  const seats = p.pose !== 'standing', main = Math.min(p.height, seats ? 1.4 : 3.1), side = main * (seats ? .98 : .78), gap = seats ? main * .82 : main * .43;
  const y = Math.max(0, C.at.ground(0, 0)) + (seats ? .5 : .25), all = /보살좌상|삼존좌상/.test(C.name);
  for (const e of [-1, 0, 1]) {
    const x = e * gap, k = e ? side : main, half = e && !all ? k * .2 : k * (seats ? .47 : .2);
    footing(C.far, C.at, x, 0, half, half * .85, y, p, seed + e);
    image(C, p, { x, y, height: e && all ? k * .82 : k, seed: seed + e * 7, small: e !== 0, top: e ? 'crown' : p.top, pose: e && !all ? 'standing' : p.pose, mudra: e ? 'breast' : p.mudra, halo: e ? null : p.halo });
  }
  return y + main;
}

function pair(C, p, seed) {
  const h = Math.min(p.height, 2.4), y = Math.max(0, C.at.ground(0, 0)) + .25, gap = h * (p.pose === 'standing' ? .21 : .46);
  footing(C.far, C.at, 0, 0, gap + h * .2, h * .2, y, p, seed);
  for (const e of [-1, 1]) image(C, p, { x: e * gap, y, height: h * (e > 0 ? 1 : .96), seed: seed + e, small: true, halo: null });
  return y + h;
}

// Several small images in a row, brought together from round about: no two alike.
function group(C, p, seed) {
  const n = 4;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * .95, z = .25 * (hash(seed, i, 58) - .5), sits = hash(seed, i, 59) < .5, h = sits ? .7 + .2 * hash(seed, i, 60) : 1.1 + .6 * hash(seed, i, 60), y = C.at.ground(x, z) + .22;
    footing(C.far, C.at, x, z, sits ? h * .45 : h * .19, .3, y, p, seed + i);
    image(C, p, { x, z, y, height: h, seed: seed + i, small: true, pose: sits ? 'seated' : 'standing', top: i % 2 ? 'crown' : 'knot', mudra: i % 2 ? 'breast' : 'lap', halo: null });
  }
  return 1.8;
}

// One squared pillar with an image on each side.
function faces(C, p, seed) {
  const h = Math.min(2.6, p.height), g = C.at.ground(0, 0), w = h * .24;
  stone(C.far, [[-.4, w * 1.05, w * 1.05], [g + h * .6, w, w], [g + h * 1.06, w * .9, w * .9]], { n: 12, rough: .05, pow: 7, seed, col: p.col, moss: .4 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, d = w * .9, place = { x: Math.sin(a) * d, z: Math.cos(a) * d, y: g + .25, k: h * .78, yaw: a, flat: .55, cut: true };
    figure(pen(C.far, place), pen(C.near, place), { pose: i ? 'standing' : p.pose, mudra: i % 2 ? 'breast' : 'ease', col: tint(p.col, 1.05), seed: seed + i, worn: .85, sides: 8, folds: 3 });
  }
  return g + h;
}

// A head alone, set on a low stone.
function headOnly(C, p, seed) {
  const g = C.at.ground(0, 0), k = .5 + .5 * hash(seed, 61), y = g + .3;
  footing(C.far, C.at, 0, 0, .6, .5, y, p, seed);
  const place = { y: y + k * .3, k };
  head(pen(C.far, place), pen(C.near, place), { col: p.col, seed, top: p.top, worn: p.age, sides: 12 });
  return y + k * 1.6;
}

// The stone house of Unjusa: a walled cell open to the front under a two part hipped roof, one Buddha looking out, one behind him to the back.
function house(C, p, seed) {
  const S = C.far, g = C.at.ground(0, 0), c = i => worn(p.col, seed, i, .2), w = 2.5, d = 1.9, y = g + 1.1;
  stone(S, [[-.4, 1.7, 1.3], [g + .5, 1.6, 1.25], [g + .55, 1.55, 1.2]], { n: 10, rough: .06, pow: 5, seed, col: p.col, moss: .5 });
  S.box(0, g + .5, 0, w * .86, .6, d * .86, c(1));
  for (const e of [-1, 1]) S.box(e * (w / 2 - .18), y, 0, .26, 2.05, d * .8, c(2 + e));
  S.box(0, y, 0, w * .7, 2.05, .16, c(5));
  let v = y + 2.05;
  for (const [a, b, h, t] of [[w * 1.25, d * 1.3, .42, .8], [w * .92, d * .95, .55, .55]]) { S.box(0, v, 0, a, .14, b, c(6), { bottom: true }); S.box(0, v + .14, 0, a, h, b, c(7), { taper: t }); v += .14 + h; }
  S.box(0, v, 0, w * .52, .2, .3, c(8));
  for (const e of [0, 1]) image(C, { ...p, col: tint(p.col, 1.04) }, { y, z: e ? -.42 : .42, yaw: e * Math.PI, height: 1.55, seed: seed + e, pose: 'seated', small: e > 0, halo: null, mudra: e ? 'fist' : 'earth', top: 'knot' });
  return v + .2;
}

const FORMS = { seated: seatedOn, banga: seatedOn, standing: standingOn, country: standingOn, slab: onSlab, triad, pair, group, faces, head: headOnly, house };

export function* make({ far, near, out, at, seed, name }) {
  const p = plan(name, seed); if (p.form === 'none') return;
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  const C = { far, near, at, name }, top = FORMS[p.form](C, p, seed), [w] = foot({ name, seed });
  yield;
  if (p.sheltered) {
    const h = Math.max(top + .35, 2.3) + (p.halo === 'boat' ? p.height * .22 : 0);
    shelter(far, near, at, { w: 3, d: 2.5, h, seed });
    for (const i of [-1.5, 1.5]) for (const j of [-1.25, 1.25]) out.solid(...at.at(i, j), .15, at.y + h);
  } else if (hash(seed, 62) < .4 && p.form !== 'house') boulder(far, at, w * .5, -.5, .4, .35, .35, p.col, seed + 9);
  const wide = ['triad', 'group', 'pair'].includes(p.form);
  for (const x of wide ? [-1, 0, 1] : [0]) out.solid(...at.at(x, 0), wide ? .6 : Math.max(.45, Math.min(1.7, p.height * (p.pose === 'standing' ? .2 : .5))), at.y + top);
}
