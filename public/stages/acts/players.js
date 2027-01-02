// The hands of those who play and the place of the band at the edge of the yard.
import { at, bounce } from '../figure.js';
import { hit } from '../jangdan.js';

/** who is who: the role they are dressed for (dress.js). The band comes first */
export const ROLE = {
  soe: 'soe', jing: 'jing', jang1: 'janggu', jang2: 'janggu', buk: 'buk',
  sogo1: 'sogo', sogo2: 'sogo', sogo3: 'sogo', sogo4: 'sogo', kid1: 'child', kid2: 'child', hand1: 'hand', hand2: 'hand', hand3: 'hand', walker: 'walker', tumbler: 'farmer',
  drum1: 'drummer', drum2: 'drummer', drum3: 'drummer', drum4: 'drummer', drum5: 'drummer', gent: 'gentleman', man1: 'farmer', man2: 'farmer',
  sangjwa: 'sangjwa', mok1: 'mokjung', mok2: 'mokjung', mok3: 'mokjung', mok4: 'mokjung', nojang: 'nojang', somu: 'somu', malttugi: 'malttugi',
  yangban1: 'yangban', yangban2: 'yangban', halmi: 'halmi', yeonggam: 'yeonggam', lion1: 'lionhead', lion2: 'lionback',
};
export const BAND = ['soe', 'jing', 'jang1', 'buk'];
const PLACE = { soe: [-3.4, -4.5], jing: [-4.5, -3.8], jang1: [-2.3, -5], buk: [-5.3, -2.8] };

/** Arms of somebody with an instrument at second t of a rhythm */
export function play(p, id, name, t) {
  const role = ROLE[id], [l, r] = p.arms;
  if (role === 'janggu') {
    const deep = hit(name, ['J', 'K'], t), thin = hit(name, ['J', 'D'], t);
    l[0] = -.62 - .3 * (1 - deep); l[1] = .42 - .2 * deep; l[2] = -1.25 + .2 * deep;
    r[0] = -.5 - .15 * (1 - thin); r[1] = -.45 - .3 * (1 - thin); r[2] = -1.2;
  } else if (role === 'buk' || role === 'drummer') {
    const h = hit(name, ['B'], t);
    l[0] = -.55; l[1] = .3; l[2] = -1.2;
    r[0] = -.7 - 1.25 * (1 - h); r[1] = -.3; r[2] = -.95 - .35 * (1 - h);
  } else if (role === 'soe') {
    const h = Math.max(hit(name, ['Q'], t), .55 * hit(name, ['q'], t));
    l[0] = -.85; l[1] = .05; l[2] = -1.2;
    r[0] = -.75 + .12 * h; r[1] = -.42 + .3 * h; r[2] = -1.35 + .2 * h;
  } else if (role === 'jing') {
    const h = hit(name, ['G'], t);
    l[0] = -.7; l[1] = .1; l[2] = -.7;
    r[0] = -.3 + .1 * h; r[1] = -.7 + .62 * h; r[2] = -.7;
  } else if (role === 'sogo') {
    const h = hit(name, ['J', 'K'], t);
    l[0] = -1.15; l[1] = .25; l[2] = -.75;
    r[0] = -1 - .25 * (1 - h); r[1] = -.25 - .5 * (1 - h); r[2] = -1.05;
  }
}
/** The band stands behind the ring on the left and plays for the others */
export function band(C, name, t, k) {
  for (const id of BAND) {
    const p = C.cast[id];
    if (!p || p.on) continue;
    const [x, z] = PLACE[id];
    at(p, x, z, Math.atan2(-x, -z));
    bounce(p, k, .14);
    play(p, id, name, t);
    p.head[0] = .06 * Math.sin(k * Math.PI);
  }
}
/** Sleeves or empty hands that swing up in turn: the shoulder dance. big 0 to 1, k main beats, one swing in two of them */
export function sway(p, k, big = .8) {
  const s = Math.sin(k * Math.PI / 2);
  for (let i = 0; i < 2; i++) {
    const q = i ? -1 : 1, up = .5 + .5 * s * q, a = p.arms[i];
    a[0] = -.35; a[1] = q * (.35 + big * (.55 + .85 * up)); a[2] = -.25 - .55 * big * (1 - up);
  }
  p.roll = .05 * s; p.head[2] = -.1 * s;
}
export const smooth = x => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
export const hump = x => (x > 0 && x < 1 ? Math.sin(x * Math.PI) : 0);
/** in the ring at angle a (0 is towards the audience), looking the way he walks */
export const ring = (p, a, r, way = 1, y = 0) => at(p, Math.sin(a) * r, Math.cos(a) * r, a + way * Math.PI / 2, y);
