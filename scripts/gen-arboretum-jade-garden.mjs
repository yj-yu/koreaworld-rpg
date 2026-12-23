// Jade Garden arboretum, Chuncheon: the red brick entrance group (gabled house, round tower, timber gateway, low wings, second
// house), its forecourt with the oval lawn and the yew walk behind. Origin is the gateway, +Z faces the arrival road.
// The plan follows satellite imagery and the front follows photographs; heights and backs are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';
import { latLonToXZ, sampleDemPoints } from './lib/heritage-park-kit.mjs';

const K = createKit({ seed: 2011, emissive: [.86, .64, .36], rough: .86, metal: 0 });
const RY = -2.39, [X0, Z0] = latLonToXZ(37.832738, 127.542128), c = Math.cos(RY), s = Math.sin(RY);
const dem = pts => sampleDemPoints(pts.map(([x, z]) => [X0 + x * c + z * s, Z0 - x * s + z * c])), BASE = dem([[0, 0]])[0];
const memo = new Map(), g = (x, z) => { const k = x.toFixed(1) + ',' + z.toFixed(1); if (!memo.has(k)) memo.set(k, dem([[x, z]])[0] - BASE); return memo.get(k); };
const BRICK = ['#8d5f50', '#926555', '#89594b', '#976b5b'], TILE = ['#b27252', '#aa694a', '#b97a58', '#a46347'], RIDGE = '#9a5a40', WOOD = '#3f2c25', GLASS = '#39454c', PAVE = '#aaa49a', LAWN = '#6f8a42', YEW = '#36532f', IVY = ['#5a7a38', '#6c8c40', '#4c6a32'];
K.jitter = .04;
const pick = a => a[Math.floor(K.rng() * a.length)];

/** Brick wall from p to q with openings [centre, width, sill, head, shutters]. */
function wall(p, q, y0, h, open = [], gable = 0) {
  K.face(p, q, y0, w => {
    K.q([0, -5, 0], [w, -5, 0], [w, 0, 0], [0, 0, 0], '#7f6a5e');
    const n = Math.max(1, Math.round(w / 1.5)), m = Math.max(1, Math.round(h / .75));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) K.q([w * i / n, h * j / m, 0], [w * (i + 1) / n, h * j / m, 0], [w * (i + 1) / n, h * (j + 1) / m, 0], [w * i / n, h * (j + 1) / m, 0], pick(BRICK));
    if (gable) { K.q([0, h, 0], [w, h, 0], [w * .75, h + gable / 2, 0], [w * .25, h + gable / 2, 0], pick(BRICK)); K.t([w * .25, h + gable / 2, 0], [w * .75, h + gable / 2, 0], [w / 2, h + gable, 0], pick(BRICK)); }
    for (const [x, ow, a, b, shut] of open) {
      K.box(x - ow / 2 - .12, x + ow / 2 + .12, a - .12, b + .12, 0, .07, WOOD, 'sewtb');
      const lit = K.rng() < .4, P = [[x - ow / 2, a, .09], [x + ow / 2, a, .09], [x + ow / 2, b, .09], [x - ow / 2, b, .09]]; lit ? K.glow(...P, '#b89a6a', .5) : K.q(...P, GLASS, .9);
      K.q([x - .04, a, .1], [x + .04, a, .1], [x + .04, b, .1], [x - .04, b, .1], WOOD);
      if (shut) for (const k of [-1, 1]) { const u = x + k * (ow / 2 + .38); K.box(u - .26, u + .26, a - .08, b + .08, 0, .1, WOOD, 'sewtb'); }
    }
  });
}
/** Pitched tile roof, ridge along local z, half width hx, from z0 to z1. */
function roof(hx, z0, z1, eave, ridge, over = .45) {
  const sl = (ridge - eave) / hx, E = hx + over, ye = eave - over * sl, a0 = z0 - .4, a1 = z1 + .4, n = Math.round((a1 - a0) / 1.5), m = Math.max(2, Math.round(E / 1.5));
  for (const k of [-1, 1]) {
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const P = (u, v) => [k * E * (1 - u), lerp(ye, ridge, u) + .16, lerp(a0, a1, v)], a = [P(j / m, i / n), P(j / m, (i + 1) / n), P((j + 1) / m, (i + 1) / n), P((j + 1) / m, i / n)]; K.q(...(k > 0 ? a.reverse() : a), pick(TILE), .95 + (i % 2) * .08); }
    const u = [[k * E, ye, a0], [k * E, ye, a1], [0, ridge, a1], [0, ridge, a0]]; K.q(...(k > 0 ? u : u.reverse()), '#5d4438', .7);
    const f = [[k * E, ye, a1], [k * E, ye, a0], [k * E, ye + .18, a0], [k * E, ye + .18, a1]]; K.q(...(k > 0 ? f : f.reverse()), RIDGE);
    for (const z of [a0, a1]) K.beam([k * E, ye + .02, z], [0, ridge + .02, z], .1, .3, RIDGE);
  }
  K.beam([0, ridge + .2, a0], [0, ridge + .2, a1], .32, .22, RIDGE);
}
/** Leafy patch climbing a wall from its foot. */
const ivy = (p, q, y, h) => K.face(p, q, y, w => { const n = Math.max(2, Math.round(w / .9)); let a = h * (.6 + K.rng() * .4); for (let i = 0; i < n; i++) { const b = h * (.35 + K.rng() * .65); K.q([w * i / n, -.4, .1], [w * (i + 1) / n, -.4, .1], [w * (i + 1) / n, b, .13], [w * i / n, a, .13], pick(IVY)); a = b; } });

// long two-storey house on the left, gable end to the road, lean-to wing at its back
const H = .7;
K.in(-13, H, 0, 0, () => {
  wall([-4.4, 13.3], [4.4, 13.3], 0, 5.8, [[2.3, 1.1, 3.6, 5.2, 1], [6.5, 1.1, 3.6, 5.2, 1], [2.3, 1.2, .9, 2.4], [6.5, 1.2, .9, 2.4]], 4);
  wall([4.4, 13.3], [4.4, -20.5], 0, 5.8, [[2.2, 1.1, 3.5, 5.2, 1], [5.6, 1.1, 3.5, 5.2, 1], [13.5, 1.4, .3, 2.5], [17.5, 2, .3, 2.5], [21.5, 2, .3, 2.5], [25.5, 2, .3, 2.5], [29.5, 1.4, .3, 2.5], [17.5, 1.1, 3.5, 5.1, 1], [21.5, 1.1, 3.5, 5.1, 1], [25.5, 1.1, 3.5, 5.1, 1], [29.5, 1.1, 3.5, 5.1, 1]]);
  wall([4.4, -20.5], [-4.4, -20.5], 0, 5.8, [[2.3, 1.1, 3.6, 5.2, 1], [6.5, 1.1, 3.6, 5.2, 1]], 4); wall([-4.4, -20.5], [-4.4, 13.3], 0, 5.8, [[5, 1.1, 4, 5.2], [30, 1.1, 4, 5.2]]);
  K.q([4.05, 8, 13.36], [4.75, 8, 13.36], [4.75, 8.05, 13.36], [4.05, 8.05, 13.36], WOOD); K.box(-.4, .4, 7, 8.3, 13.3, 13.4, GLASS, 'sewt'); roof(4.4, -20.5, 13.3, 5.8, 9.8);
  // timber porch over the ticket windows
  K.q([4.4, 2.9, 11.6], [5.9, 2.35, 11.6], [5.9, 2.35, 8], [4.4, 2.9, 8], '#4a3a32'); K.q([5.9, 2.25, 11.6], [4.4, 2.8, 11.6], [4.4, 2.8, 8], [5.9, 2.25, 8], WOOD); for (const z of [8.1, 11.5]) K.beam([4.4, 1.7, z], [5.8, 2.3, z], .12, .12, WOOD);
  for (let i = 0; i < 4; i++) K.box(4.4, 4.48, .2, 2.1, 8.2 + i * .85, 8.9 + i * .85, i % 2 ? '#8fb0c4' : '#dfe3e2', 'esnt');
  K.prism([[-9, -9], [-9, 7], [-4.4, 7], [-4.4, -9]], -4, 6, '#8b5b4b', { top: '#5f564c' });
});
ivy([-8.6, 13.3], [-8.6, 9.6], H, 3.2);
// round tower with a conical tile roof
{
  const x = -5.3, z = 5.2, R = 2.95, n = 16, p = (i, r, y) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; };
  for (let i = 0; i < n; i++) {
    K.q(p(i + 1, R, -4), p(i, R, -4), p(i, R, 0), p(i + 1, R, 0), '#7f6a5e'); for (let j = 0; j < 6; j++) K.q(p(i + 1, R, j * 1.35), p(i, R, j * 1.35), p(i, R, (j + 1) * 1.35), p(i + 1, R, (j + 1) * 1.35), pick(BRICK));
    for (let j = 0; j < 3; j++) { const r = t => lerp(R + .45, .05, t), y = t => lerp(7.95, 10.7, t), a = j / 3, b = (j + 1) / 3; K.q(p(i + 1, r(a), y(a)), p(i, r(a), y(a)), p(i, r(b), y(b)), p(i + 1, r(b), y(b)), pick(TILE)); }
    K.q(p(i, R, 8), p(i + 1, R, 8), p(i + 1, R + .45, 7.93), p(i, R + .45, 7.93), '#5d4438'); if (i > 1 && i < 14) { const h = 1.6 + K.rng() * 2.4, e = 1.6 + K.rng() * 2.4; K.q(p(i + 1, R + .08, -.4), p(i, R + .08, -.4), p(i, R + .12, h), p(i + 1, R + .12, e), pick(IVY)); }
  }
  for (const a of [.35, .95]) for (const y of [2.4, 5.4]) K.in(x + Math.cos(a) * R, y, z + Math.sin(a) * R, Math.PI / 2 - a, () => K.box(-.45, .45, 0, 1.5, -.2, .1, WOOD, 'sewtb'));
  K.cyl(x, z, 10.6, 11, .12, .04, 6, RIDGE);
}
// low wings either side of the gateway
for (const [a, b] of [[-8.6, -3.2], [4.4, 11]]) {
  wall([a, 2.2], [b, 2.2], 0, 3, a < 0 ? [[2.6, 1, .8, 2.2]] : [[3.3, 1.6, .8, 2.2]]); wall([b, -2.2], [a, -2.2], 0, 3, [[(b - a) / 2, 1.8, .1, 2.3]]);
  K.in((a + b) / 2, 0, 0, Math.PI / 2, () => roof(2.2, -(b - a) / 2 + .4, (b - a) / 2 - .4, 3, 4.9)); if (a > 0) ivy([a + .4, 2.2], [b, 2.2], 0, 2.6); ivy([b, -2.2], [a, -2.2], 0, 2.2);
}
// open timber gateway between brick piers, dark boarded gable
K.in(.6, 0, 0, 0, () => {
  const Zf = 2.6, Zb = -3.2; for (const k of [-1, 1]) { const x0 = Math.min(k * 3.8, k * 2.2), x1 = Math.max(k * 3.8, k * 2.2); wall([x0, Zf], [x1, Zf], 0, 3.2); wall([x1, Zb], [x0, Zb], 0, 3.2); k > 0 ? (wall([x1, Zf], [x1, Zb], 0, 3.2), wall([x0, Zb], [x0, Zf], 0, 3.2)) : (wall([x1, Zf], [x1, Zb], 0, 3.2), wall([x0, Zb], [x0, Zf], 0, 3.2)); ivy(k > 0 ? [2.4, Zf] : [-3.8, Zf], k > 0 ? [3.8, Zf] : [-2.4, Zf], 0, 2.8);
    for (const z of [Zf - .1, -.3, Zb + .1]) { K.box(k * 2.05 - .14, k * 2.05 + .14, 0, 4.4, z - .14, z + .14, WOOD, 'nsew'); K.beam([k * 2.05, 3.1, z], [k * .7, 4.3, z], .18, .2, WOOD); } }
  for (const z of [Zf - .1, -.3, Zb + .1]) K.beam([-3.9, 4.35, z], [3.9, 4.35, z], .22, .3, WOOD);
  for (const [z, f] of [[Zf + .1, 1], [Zb - .1, -1]]) { const P = [[-2.8, 4.5, z], [2.8, 4.5, z], [0, 7.1, z]]; K.t(...(f > 0 ? P : P.reverse()), '#35261f'); for (let i = -2; i < 3; i++) K.box(i * .9 - .03, i * .9 + .03, 4.5, 6.9 - Math.abs(i) * .85, Math.min(z, z + f * .05), Math.max(z, z + f * .05), '#4a372d', f > 0 ? 'sew' : 'new'); }
  roof(3.9, Zb, Zf, 3.3, 7.2, .5); K.glow([-.35, 4.15, 0], [.35, 4.15, 0], [.35, 4.15, .7], [-.35, 4.15, .7], '#ffdf9e');
});
// second gabled house on the right
K.in(14.3, .2, 0, 0, () => {
  wall([-3.9, 5], [3.9, 5], 0, 4.6, [[2, 1.1, 1, 2.6, 1], [5.8, 1.1, 1, 2.6, 1]], 3.4); wall([3.9, 5], [3.9, -12], 0, 4.6, [[4, 1.1, 1.6, 3, 1], [9, 1.1, 1.6, 3, 1], [14, 1.1, 1.6, 3, 1]]); wall([3.9, -12], [-3.9, -12], 0, 4.6, [[3.9, 1.2, 2.2, 3.8, 1]], 3.4); wall([-3.9, -12], [-3.9, 5], 0, 4.6, [[3, 2, .4, 2.6], [7, 2, .4, 2.6]]);
  K.box(-.35, .35, 5.4, 6.6, 5, 5.1, GLASS, 'sewt'); roof(3.9, -12, 5, 4.6, 8);
});
ivy([10.4, 5], [13, 5], 0, 2.6);

// ground: forecourt, court and garden strips laid on the sampled terrain
const drape = (plan, y, hex, step = 5) => { const [x0, x1, z0, z1] = plan, n = Math.max(1, Math.round((x1 - x0) / step)), m = Math.max(1, Math.round((z1 - z0) / step)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const P = (u, v) => { const x = lerp(x0, x1, u / n), z = lerp(z0, z1, v / m); return [x, g(x, z) + y, z]; }; K.q(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), hex, .95 + ((i + j) % 2) * .08); } };
drape([-8.4, 13, 2.6, 12], .16, PAVE, 3); drape([-8, -4, 12, 27], .16, PAVE, 4); drape([4, 11, 12, 27], .16, PAVE, 4); drape([-1.6, 2.8, -3.2, 2.6], .14, PAVE, 3);
drape([-8.4, 7.5, -20, -3], .2, '#b8ab92', 4); drape([-17, 4, -30, -20], .2, '#b8ab92', 5); drape([4.6, 7.4, -72, -20], .22, '#aaa08f', 4);
for (const [a, b, hex] of [[-19, -14.5, '#a9977b'], [-13.4, -9.6, LAWN], [-9, -5, '#8c8570'], [-4.2, -.6, '#9c8d78']]) drape([a, b, -70, -36], .2, hex, 5.6);
// clipped hedges framing the long beds
for (const x of [-14, -9.3, -4.7]) for (let i = 0; i < 6; i++) { const z = -69 + i * 5.6; K.beam([x, g(x, z) + .35, z], [x, g(x, z + 5) + .35, z + 5], .55, .7, '#4d6b36', 1, true); }
// yew walk: clipped cones on both sides, planters between them
for (let i = 0; i < 9; i++) for (const k of [-1, 1]) { const z = -36 - i * 3.9, x = 6 + k * 3.1, y = g(x, z), r = 1.25 + K.rng() * .25, h = 3.8 + K.rng() * .9; K.cyl(x, z, y - .3, y + h * .3, r * .95, r, 8, YEW, { cap: false }); K.cyl(x, z, y + h * .3, y + h, r, .12, 8, YEW, { cap: false, k: 1.12 }); if (i % 2 === 0) { const u = 6 + k * 1.75, e = z + 1.9, b = g(u, e); K.box(u - .3, u + .3, b, b + .75, e - .3, e + .3, '#5a3f33', 'nsew'); K.cyl(u, e, b + .7, b + 1.05, .38, .2, 6, pick(['#c86a8c', '#d8c04a', '#7d5fa6'])); } }
// oval lawn with green posts, bollards at the road, lamp
{
  const n = 20, P = (r, i) => { const a = i / n * Math.PI * 2, x = .2 + Math.cos(a) * 4 * r, z = 18 + Math.sin(a) * 6 * r; return [x, g(x, z), z]; }, up = (p, y) => [p[0], p[1] + y, p[2]], o = [.2, g(.2, 18) + .55, 18];
  for (let i = 0; i < n; i++) { K.t(o, up(P(1, i + 1), .3), up(P(1, i), .3), LAWN); K.q(up(P(1, i + 1), -.4), up(P(1, i), -.4), up(P(1, i), .3), up(P(1, i + 1), .3), '#6a7440'); const p = up(P(.96, i), .3), q = up(P(.96, i + 1), .3); if (i % 2 === 0) K.box(p[0] - .04, p[0] + .04, p[1], p[1] + .5, p[2] - .04, p[2] + .04, '#2f5a46', 'nsewt'); K.beam([p[0], p[1] + .42 - (i % 2) * .1, p[2]], [q[0], q[1] + .32 + (i % 2) * .1, q[2]], .03, .03, '#2f5a46'); }
  for (let i = 0; i < 9; i++) { const a = K.rng() * 6.3, r = K.rng() * 1.6, x = .4 + Math.cos(a) * r, z = 15.6 + Math.sin(a) * r, y = g(x, z) + .4; K.cyl(x, z, y, y + .5 + K.rng() * .5, .5, .1, 6, pick(['#8fa05a', '#b9a24a', '#7f8f6a', '#6c7f45'])); }
  for (const x of [-7.6, -5, 5, 7.6, 10.2]) K.cyl(x, 27.6, g(x, 27.6), g(x, 27.6) + .75, .33, .33, 10, '#b3aea3');
  const y = g(-2.6, 10.6); K.cyl(-2.6, 10.6, y, y + 3.6, .08, .05, 6, '#4b5452', { cap: false }); K.cyl(-2.6, 10.6, y + 3.6, y + 4.1, .12, .2, 6, '#e9e4cf'); K.glow([-2.75, y + 3.65, 10.82], [-2.45, y + 3.65, 10.82], [-2.45, y + 4.05, 10.84], [-2.75, y + 4.05, 10.84], '#ffe6ad');
}
// tall evergreens right of the entrance, glasshouse beside the court
for (const [x, z, h] of [[14.5, 13, 8.5], [16.2, 16, 9.4], [14.2, 18.6, 8.8], [16.6, 21, 9], [14.4, 23.6, 8.2]]) { const y = g(x, z); K.cyl(x, z, y - .5, y + h * .45, 1.5, 1.6, 8, '#41603a', { cap: false }); K.cyl(x, z, y + h * .45, y + h, 1.6, .3, 8, '#4a6b40', { k: 1.05 }); }
K.in(-22, g(-19.8, -26), -26, 0, () => { for (const x of [-2, 2]) for (let i = 0; i <= 4; i++) K.box(x - .06, x + .06, -2, 2.6, -6.4 + i * 3.2 - .06, -6.4 + i * 3.2 + .06, '#cfd6d5', 'nsew'); for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const a = -6.4 + i * 3.2, P = [[k * 2.2, 2.5, a], [k * 2.2, 2.5, a + 3.15], [0, 3.5, a + 3.15], [0, 3.5, a]]; K.q(...(k > 0 ? [...P].reverse() : P), '#93a9ae'); K.q(...(k > 0 ? P : [...P].reverse()), '#7f9398', .8); } });
await K.save('arboretum-jade-garden');
