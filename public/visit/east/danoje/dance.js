// Where each of the cast is in the five acts of the Gwanno mask play and how they stand. Pure; the common step is that of hahoe/dance.js.
import { CAST, WHO } from './masks.js';
import { BAR, actAt, bout } from './plan.js';
import { at, step, stand, round, smooth } from '../hahoe/dance.js';

const { sin, cos, PI, abs, atan2 } = Math, TAU = 2 * PI, BAND = ['gong', 'drum', 'jing'];
const pose0 = id => ({ id, on: false, x: 0, y: 0, z: 0, yaw: 0, lean: 0, tilt: 0, dip: 0, nod: [0, 0, 0], arms: [[0, 0], [0, 0]], legs: [0, 0] });
export const createCast = () => CAST.map(pose0), createPair = () => [pose0('red'), pose0('blue')];
const look = (p, x, z) => { p.yaw = atan2(x - p.x, z - p.z); };
const belly = (p, k) => { p.lean = -.22 + .12 * sin(k * TAU); p.tilt = .16 * sin(k * PI); };

const ACT = {
  open(c, t, k) { [WHO.jang1, WHO.jang2].forEach((i, n) => { const p = c[i], a = t * .55 + n * PI; round(p, a, 1.4 + 2.6 * smooth(t / 14)); step(p, k, .5, n * .5); belly(p, k + n * .5); if (t > 16) p.yaw += 1.2 * sin(t * 2 + n); }); },
  love(c, t, k) { const u = smooth(t / 12), y = c[WHO.yangban], g = c[WHO.gaksi], a = t * .22; at(y, -4 + 3.3 * u, 1.2 * (1 - u), 0); at(g, 4 - 3.3 * u, -1.2 * (1 - u), 0); if (t > 14) { const q = smooth((t - 14) / 3), e = a - 14 * .22; y.x = -.7 * cos(e * q); y.z = .7 * sin(e * q); g.x = -y.x; g.z = -y.z; } look(y, g.x, g.z); look(g, y.x, y.z); step(y, k, .75); step(g, k, .45, .3); if (t < 14) g.nod[1] = .5 * sin(t); },
  spoil(c, t, k) {
    const y = c[WHO.yangban], g = c[WHO.gaksi], part = smooth((t - 9) / 5), hold = [c[WHO.sisi1], c[WHO.sisi2]], drop = 1 - smooth(t / 1.5); at(y, -.7 - 2.6 * part, .1 * drop, PI / 2); at(g, .7 + 2.4 * part, -.1 * drop, -PI / 2); step(y, k, .3); step(g, k, .3, .4);
    hold.forEach((p, n) => { const s = n ? 1 : -1, near = smooth(t / 8), r = 4.4 - 2.9 * near, a = t * .9 * (1 - part) + n * PI; at(p, sin(a) * r * (1 - part) + s * .8 * part, cos(a) * r * (1 - part), 0); look(p, n ? g.x : y.x, n ? g.z : y.z); step(p, k * 1.5, .8, n * .5); p.lean = .25; p.arms[1][0] = -1.9 + .6 * sin(t * 6 + n); });
    if (t > 20) { const q = smooth((t - 20) / 6); g.z += 1.3 * q; look(g, 0, 0); look(y, g.x, g.z); y.arms[1][0] = -1.6; y.lean = .15 * sin(t * 5); }
  },
  death(c, t, k) {
    const y = c[WHO.yangban], g = c[WHO.gaksi], come = smooth(t / 6), lie = smooth((t - 9) / 1.6) * (1 - smooth((t - 25) / 2.5)); at(y, -3.3 + 2.7 * come, 0, PI / 2); at(g, 3.1 - 2.9 * come, 1.3 * (1 - come), -PI / 2); stand(y, k); stand(g, k); if (t < 6) { step(y, k, .2); step(g, k, .3); }
    if (t > 6) { g.arms[0][0] = g.arms[1][0] = -1.9 * (1 - lie); g.lean = .3 * (1 - lie) - 1.45 * lie; g.y = .12 * lie; g.dip = .5 * lie * (1 - lie); y.lean = .35 * lie; y.nod[0] = .3 * lie; y.arms[0][0] = y.arms[1][0] = -1.1 * lie - .3 * lie * sin(t * 6); }
    [c[WHO.sisi1], c[WHO.sisi2]].forEach((p, n) => { const away = smooth((t - 10) / 8); at(p, (n ? 1 : -1) * .8 * (1 - away), -2.2 - 2.0 * away, 0); p.x += (n ? 1 : -1) * 2.2 * away; look(p, g.x, g.z); stand(p, k); p.lean = -.12; }); if (t > 13) [c[WHO.jang1], c[WHO.jang2]].forEach((p, n) => { round(p, t * .4 + n * PI, 3.6); step(p, k, .3, n * .5); belly(p, k); });
  },
  peace(c, t, k) { for (let n = 0; n < 6; n++) { const p = c[n]; round(p, n / 6 * TAU + t * .3, 3.1 + .3 * sin(n * 2)); step(p, k, .9, (n % 3) / 3); if (n < 2) belly(p, k); if (n & 1) p.yaw += .6 * sin(k * PI); } },
};
/** the cast at second t; returns the act */
export function pose(cast, t) {
  for (const p of cast) { p.on = false; p.tilt = 0; } const s = actAt(t), k = t / BAR; ACT[s.id](cast, s.t, k);
  BAND.forEach((id, n) => { const p = cast[WHO[id]], hit = 1 - (k * (n === 2 ? 1 : 3)) % 1; at(p, -5 + n * .15, -1.4 + n * 1.3, PI / 2); stand(p, k); p.arms[1][0] = -.75 - .5 * hit * hit; p.arms[0][0] = -.8 - (n === 1 ? .4 * abs(sin(k * 3 * PI)) : 0); }); return s;
}
/** the two wrestlers at second t */
export function wrestle(pair, t) {
  const b = bout(t), low = b.bow ? 0 : 1; pair.forEach((p, n) => { const s = n ? -1 : 1, up = b.win === n, a = b.spin; at(p, sin(a) * .42 * s * (b.bow ? 2.6 : 1), cos(a) * .42 * s * (b.bow ? 2.6 : 1), a + (n ? 0 : PI)); stand(p, 0); p.nod[1] = 0;
    if (b.bow) { p.lean = b.u < 2.5 ? .5 * sin(b.u / 2.5 * PI) : up ? -.1 : .2; if (up && b.u > 21) p.arms[0][0] = p.arms[1][0] = -2.8; return; }
    p.lean = .78 - .5 * b.lift; p.dip = .13; p.arms[0][0] = p.arms[1][0] = -1.0; p.legs[0] = .35 * sin(b.u * 2.2 + n); p.legs[1] = -p.legs[0]; if (up) { if (b.over) { p.lean = .2; p.arms[0][0] = -.6; } } else { p.y = .45 * b.lift * (1 - b.fall) + .16 * b.fall * low; p.lean = .5 - 2 * b.fall; p.legs[0] = p.legs[1] = -.7 * b.lift; } }); return b;
}
