// Who is in the ring in each scene, where and how. Pure: writes a pose for each of the cast. t: seconds in the scene, k: bars since the start.
//   Named steps of the play are the mongduri and the ogeum step, light and improvised (Encyclopedia of Korean Culture E0060751); how arms and
//   knees move here is made up from that: a dip on every beat, shoulders and arms that rise with the first of the three.
import { CAST, WHO } from './masks.js';
import { BAR, sceneAt } from './plan.js';

const { sin, cos, PI, abs, max, min } = Math, TAU = 2 * PI, SEATS = [['gong', -5.0, -1.2], ['drum', -5.2, .6], ['jing', -4.7, 2.3]];
export const smooth = x => { const t = max(0, min(1, x)); return t * t * (3 - 2 * t); }, hump = x => (x > 0 && x < 1 ? sin(x * PI) : 0);
export const createCast = () => CAST.map(id => ({ id, on: false, x: 0, y: 0, z: 0, yaw: 0, lean: 0, tilt: 0, dip: 0, nod: [0, 0, 0], arms: [[0, 0], [0, 0]], legs: [0, 0] }));

export function at(p, x, z, yaw, y = 0) { p.on = true; p.x = x; p.z = z; p.y = y; p.yaw = yaw; p.lean = p.tilt = 0; p.nod[0] = p.nod[1] = p.nod[2] = 0; }
/** the common step: big 0 to 1 how high the arms go, lag in bars */
export function step(p, k, big = .7, lag = 0) {
  const q = k + lag, beat = q * 3 * PI, rise = (1 - cos(q * TAU)) / 2; p.dip = .03 + .06 * abs(sin(beat)) * (.5 + big / 2); p.tilt = .07 * sin(q * PI);
  p.arms[0][0] = -.25 - .3 * rise; p.arms[1][0] = -.25 - .3 * (1 - rise); p.arms[0][1] = .35 + big * (.9 + .75 * sin(q * PI)); p.arms[1][1] = -.35 - big * (.9 - .75 * sin(q * PI)); p.legs[0] = .32 * sin(beat / 1.5); p.legs[1] = -.32 * sin(beat / 1.5); p.nod[2] = .09 * sin(q * TAU); p.nod[0] = -.05 + .06 * sin(beat);
}
export function stand(p, k) { p.dip = 0; p.arms[0][0] = p.arms[1][0] = -.12; p.arms[0][1] = .1; p.arms[1][1] = -.1; p.legs[0] = p.legs[1] = 0; p.nod[1] = .25 * sin(k * 1.1 + p.x); }
export const round = (p, a, r, way = 1) => at(p, sin(a) * r, cos(a) * r, a + way * PI / 2);          // walks round the ring, looks ahead

const SCENE = {
  mudong(c, t, k) { const m = c[WHO.bearer], g = c[WHO.gaksi]; round(m, t * .24, 3.7); step(m, k, .1); m.arms[0][0] = m.arms[1][0] = -2.4; m.arms[0][1] = .25; m.arms[1][1] = -.25; at(g, m.x, m.z, m.yaw, 1.42); step(g, k, 1); g.y -= m.dip; g.dip = 0; g.legs[0] = g.legs[1] = -.1; },
  juji(c, t, k) {
    const near = .9 + 1.7 * abs(cos(k * PI / 4)); [WHO.juji, WHO.juji2].forEach((i, n) => { const p = c[i], s = n ? -1 : 1, a = t * .22 + (n ? PI : 0); at(p, sin(a) * near, cos(a) * near, a + PI); step(p, k, .3, n * .5); const bite = hump((k + n * .5) % 1 * 2); p.lean = .32 + .3 * bite; p.arms[0][0] = p.arms[1][0] = -1.6 - .5 * bite; p.arms[0][1] = .2; p.arms[1][1] = -.2; p.nod[0] = -.3 * bite; p.nod[1] = .5 * sin(k * PI + n); p.dip = .1 + .1 * abs(sin(k * PI * 3)) * s * s; });
  },
  baekjeong(c, t, k) { const p = c[WHO.baekjeong]; round(p, t * .2, 2.4); const swing = hump(((t - 14) % 4) / 1.1), mid = smooth((t - 12) / 2) * (1 - smooth((t - 22) / 2)); p.x *= 1 - mid; p.z += (1.2 - p.z) * mid; step(p, k, .8 - .6 * mid); if (t > 14 && t < 22) { p.yaw = PI; p.arms[1][0] = p.arms[0][0] = -2.7 * swing - .2; p.arms[0][1] = -.25; p.arms[1][1] = .25; p.lean = .5 * smooth(1 - swing) - .2; } if (t >= 22) { p.nod[0] = -.35; p.nod[2] += .2 * sin(t * 9); } },
  halmi(c, t, k) { // weaves sitting down, dances with a crooked back, goes round with the gourd
    const p = c[WHO.halmi]; if (t < 9) { at(p, 0, 0, PI / 2, -.42); stand(p, k); p.lean = .25; p.arms[0][0] = -1.1 - .35 * sin(k * TAU); p.arms[1][0] = -1.1 + .35 * sin(k * TAU); p.legs[0] = p.legs[1] = -1.4; p.nod[1] = .5 * sin(k * PI); return; }
    round(p, t * .3 + max(0, t - 17) * .06, 1.8 * smooth((t - 9) / 2) + 3.1 * smooth((t - 17) / 2.5)); if (t < 17) { step(p, k, .45); p.lean = .42; return; } p.yaw = Math.atan2(p.x, p.z) - .5; step(p, k, .1); p.lean = .45; p.arms[1][0] = -1.35; p.arms[1][1] = -.1; p.nod[0] = -.35; },
  jung(c, t, k) { const b = c[WHO.bune], m = c[WHO.jung], away = smooth((t - 25) / 6); at(b, sin(t * .5) * .8 + away * 5.4, cos(t * .37) * .6, t * .6); step(b, k, .55); b.dip += .1 * hump((k / 2) % 1); if (t > 12 && t < 16) { b.dip = .36 * hump((t - 12) / 4); b.lean = .15; }
    if (t < 20) { at(m, 4.1 - .6 * sin(t * .3), -2.6, 0); m.yaw = Math.atan2(b.x - m.x, b.z - m.z); stand(m, k); m.lean = .3 + .12 * sin(t * 2); m.arms[1][0] = -2.2; m.arms[1][1] = .3; m.dip = .12; } else { const u = smooth((t - 20) / 4); at(m, 4.1 + (b.x + .55 - 4.1) * u, -2.6 + (b.z - .2 + 2.6) * u, Math.atan2(b.x - 4.1, b.z + 2.6)); step(m, k, .75); if (t > 25) { m.yaw = b.yaw = PI / 2; b.tilt = .3; m.arms[0][0] = -1.2; } } },
  yangban(c, t, k) {
    const y = c[WHO.yangban], s = c[WHO.seonbi], q = c[WHO.choraengi], b = c[WHO.bune], i = c[WHO.imae], turn = floor2(k / 3); at(y, -1.7, 0, PI / 2); at(s, 1.7, 0, -PI / 2); step(y, k, turn ? .2 : .75); step(s, k, turn ? .75 : .2, .5); (turn ? s : y).lean = -.16; (turn ? s : y).nod[0] = -.25;
    // the servant runs between them, the lady swings behind the scholar
    const u = sin(t * .9) * 1.25; at(q, u, 1.5, cos(t * .9) > 0 ? PI / 2 : -PI / 2); step(q, k * 2, .35); q.lean = .3; at(b, 2.7, -1.1, -PI / 2 - .5); step(b, k, .5, .3);
    if (t < 27) return; const f = t - 27, a = f * .7; round(i, a + 2, 3.2); step(i, k * 1.5, .9); i.tilt = .2 * sin(k * 9); [y, s, q, b].forEach((p, n) => { const e = smooth((f - 3 - n * .5) / 4), g = Math.atan2(p.x, p.z || .1); p.x += sin(g) * 3.2 * e; p.z += cos(g) * 3.2 * e; if (e > 0) p.yaw = g; if (e >= 1) p.on = false; });
  },
  together(c, t, k) { CAST.slice(0, 12).forEach((id, n) => { const p = c[n], a = n / 12 * TAU + t * .16; round(p, a, 3.9 + .4 * sin(n * 2.3)); step(p, k, .9, (n % 3) / 3); if (n & 1) p.yaw += .5 * sin(k * PI); }); },
};
const floor2 = x => Math.floor(x) & 1;
/** all of the cast at second t of the play */
export function pose(cast, t) {
  for (const p of cast) p.on = false; const s = sceneAt(t), k = t / BAR; SCENE[s.id](cast, s.t, k);
  SEATS.forEach(([id, x, z], n) => { const p = cast[WHO[id]]; at(p, x, z, PI / 2); stand(p, k); p.dip = .03 * abs(sin(k * 3 * PI)); const hit = 1 - ((k * (n === 2 ? 1 : 3)) % 1); p.arms[1][0] = -.75 - .5 * hit * hit; p.arms[1][1] = .15; p.arms[0][0] = -.8 - (n === 1 ? .35 * abs(sin(k * 3 * PI)) : 0); p.arms[0][1] = -.1; p.nod[0] = .08 * hit; });
  return s;
}
