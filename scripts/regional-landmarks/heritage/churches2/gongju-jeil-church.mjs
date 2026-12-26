// Gongju Jeil Church (1931, repaired after the war in 1956): red brick over a half basement of rubble, a front like a small
// castle with stepped battlements, wide steps up to a glazed porch arch, a tower with pale tiled corners and a green spire.
//   node scripts/regional-landmarks/heritage/churches2/gongju-jeil-church.mjs
import { finish, source } from '../churches-east/parts-finish.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { box, coping, pierce, round_, rubble } from '../churches-east/parts-walls.mjs';
import { slope } from '../churches-east/parts-roofs.mjs';
import { flight, handrail, pot } from '../churches-east/parts-yard.mjs';
import { brickWall, chimney, headers } from './parts-brickwork.mjs';
import { dress, sash } from './parts-openings.mjs';
import { cap, corners, cross, merlons, plate, spire, stage } from './parts-tower.mjs';

const k = new Kit({ seed: 472, rough: .9 }), B = { tones: ['#8a3a30', '#904037', '#84372e', '#8c3e34', '#873c33'], line: '#9c5a4e' }, STONE = ['#9a9080', '#8a8172', '#a89d8b', '#7f776a', '#b0a693'], SILL = '#d6d2c8', GREEN = '#3f7a5c', TILE = '#d8cfb4';
const HW = 6.2, ZB = -12.7, ZF = 11.2, FL = 2.5, EAVE = 7.3, RIDGE = 10.3, BASE = -3.4, win = { trim: SILL, tw: 0, frame: '#e4e2dc', glass: '#45525a', nv: 2, nh: 3, sillHex: SILL, sillW: .45, sillOut: .16 };

// ---- long sides ---------------------------------------------------------------------------------------------------------
for (const s of [1, -1]) {
  const f = k.at(s * HW, (ZB + ZF) / 2, s * Math.PI / 2), L = (ZF - ZB) / 2, n = 8, bay = 2 * L / n, us = Array.from({ length: n }, (_, i) => -L + bay * (i + .5)), gate = s < 0 ? 0 : -1;
  const H = us.map((u, i) => (i === gate ? round_(u, FL, 1.05, 2.5) : round_(u, FL + 1, 1.05, 2.75, { n: 7 }))), low = us.map(u => box(u, .55, 1.25, 1.05));
  brickWall(f, box(0, FL - .35, 2 * L, EAVE - FL + .35), H, B, { ...win, dressed: false }); dress(f, H.filter((_, i) => i !== gate), win); us.forEach((u, i) => headers(f, u, 1.05, FL + (i === gate ? 2.5 : 3.75), B, { n: 6 }));
  pierce(f, box(0, BASE, 2 * L, FL - .35 - BASE), low, '#a79e8e', { t: .3 }); rubble(f, box(0, BASE, 2 * L, FL - .35 - BASE), low, { h: .46, w: .85, tones: STONE, y0: -.7, d: .045 }); sash(f, us.map(u => [u, .55, 1.25, 1.05]), { ...win, nh: 1, sillW: .2, lit: 3 });
  f.box(-L, L, FL - .42, FL - .28, 0, .1, B.tones[1], { skip: 'nb' }); f.box(-L, L, FL - .28, FL - .16, 0, .05, B.tones[2], { skip: 'nb' });
  f.box(-L, L, EAVE - .5, EAVE - .32, 0, .09, B.tones[1], { skip: 'n' }); f.box(-L, L, EAVE - .32, EAVE - .1, 0, .17, B.tones[3], { skip: 'n' });
  f.box(-L - .1, L, EAVE - .12, EAVE + .1, .3, .5, GREEN, { skip: '' }); for (const u of [-L + .2, bay, L - .35]) f.box(u - .06, u + .06, -.6, EAVE - .1, .03, .16, GREEN, { skip: 'b' }); // gutter and downpipes
  if (gate === 0) { // back door under its awning, reached by steps along the wall
    const u = us[0]; f.poly([[u - .52, FL, -.2], [u + .52, FL, -.2], [u + .52, FL + 2.3, -.2], [u - .52, FL + 2.3, -.2]], '#dfe6e0'); f.box(u + .3, u + .38, FL + 1, FL + 1.12, -.2, -.1, '#9a9a94');
    f.poly([[u - .95, FL + 2.25, 1.1], [u + .95, FL + 2.25, 1.1], [u + .95, FL + 2.95, .02], [u - .95, FL + 2.95, .02]], '#23604a'); f.poly([[u - .95, FL + 2, 1.1], [u + .95, FL + 2, 1.1], [u + .95, FL + 2.25, 1.1], [u - .95, FL + 2.25, 1.1]], '#1d5340'); for (const m of [-1, 1]) { const T = [[u + m * .95, FL + 2, 1.1], [u + m * .95, FL + 2.25, .02], [u + m * .95, FL + 2.95, .02], [u + m * .95, FL + 2.25, 1.1]]; f.poly(m > 0 ? T : T.reverse(), '#1d5340'); }
    f.box(u - .8, u + .8, BASE, FL, 0, 1.2, '#a49e92', { skip: 'nb' }); const g = f.at(u + .8, .6, Math.PI / 2), e = flight(g, -.6, .6, 0, FL, -.1, { hex: '#a49e92' }); handrail(g, [[-.55, FL, 0], [-.55, -.1, e]], { hex: '#dcdcd6' }); handrail(f, [[u - .75, FL, 1.15], [u + .8, FL, 1.15]], { hex: '#dcdcd6' });
  }
}
for (const [x, z, y] of [[HW - .1, 3.4, 10.2], [HW - .1, -7.2, 8.9], [-HW + .1, -2.4, 8.9]]) chimney(k, x, z, EAVE - .4, y, .95, .6, B);

// ---- roof and the rear gable with its swept outline and three tall lights ---------------------------------------------------
{
  const X = HW + .32, yE = EAVE + .02, z0 = ZB + .2, z1 = ZF - .2, o = { hex: '#4b6a5b', seam: '#5e7f6e', pitch: 1, t: .12, soffit: '#c9c6bc', fascia: GREEN };
  slope(k, [[X, yE, z1], [X, yE, z0], [0, RIDGE, z0], [0, RIDGE, z1]], o); slope(k, [[-X, yE, z0], [-X, yE, z1], [0, RIDGE, z1], [0, RIDGE, z0]], o);
  const f = k.at(0, ZB, Math.PI), top = [[-HW, 7.55], [-5.3, 7.65], [-3.9, 8.55], [-2.3, 9.75], [-1, 10.65], [0, 10.85], [1, 10.65], [2.3, 9.75], [3.9, 8.55], [5.3, 7.65], [HW, 7.55]], P = [[-HW, FL - .35], [HW, FL - .35], ...[...top].reverse()], T = [-1.75, 0, 1.75].map(u => round_(u, FL + .75, .95, 5.1)), H = [-4.4, 4.4].map(u => round_(u, FL + 1, 1.05, 2.4));
  brickWall(f, P, [...T, ...H], B, { dressed: false }); dress(f, T, { ...win, nv: 1, nh: 5, frame: '#4a4744', glass: '#5a6a72', warm: '#7e8f86', lit: 1, sillHex: B.tones[2] }); dress(f, H, win); for (const u of [-1.75, 0, 1.75]) headers(f, u, .95, FL + 5.85, B); for (const u of [-4.4, 4.4]) headers(f, u, 1.05, FL + 3.4, B);
  const Q = box(0, BASE, 2 * HW, FL - .35 - BASE); pierce(f, Q, [], '#a79e8e', { t: 0 }); rubble(f, Q, [], { h: .46, w: .95, tones: STONE, y0: -.4, d: .045 }); f.box(-HW, HW, FL - .42, FL - .28, 0, .1, B.tones[1], { skip: 'nb' });
  coping(f, top, .14, -.4, .1, GREEN); const g = f.at(0, -.36, Math.PI); g.poly([[HW, 7.2, 0], ...top.slice().reverse().map(([u, y]) => [u, y, 0]), [-HW, 7.2, 0]].map(([u, y, z]) => [u, y, z]), B.tones[2]);
}
// ---- front: two wings with stepped battlements, the porch in the middle -------------------------------------------------------
{
  const f = k.at(0, ZF), H = [-4.75, 4.75].map(u => round_(u, FL + 1.75, .95, 1.75)), L = [-4.75, 4.75].map(u => round_(u, -.1, 1.15, 1.9)), Y = 8.15;
  brickWall(f, box(0, FL - .35, 2 * HW, Y - FL + .35), H, B, { ...win, sillW: .25 }); for (const u of [-4.75, 4.75]) headers(f, u, .95, FL + 3.5, B);
  const Q = box(0, BASE, 2 * HW, FL - .35 - BASE); pierce(f, Q, L, '#a79e8e', { t: .3 }); rubble(f, Q, L, { h: .46, w: .85, tones: STONE, y0: -1, d: .045 }); for (const P of L) { f.poly(P.map(([u, y]) => [u, y, -.28]), '#3e3a36'); headers(f, (P[0][0] + P[1][0]) / 2, 1.15, 1.8, { tones: ['#d6d2c8', '#cbc6ba', '#dedad0', '#c4bfb2', '#d2cdc1'] }, { n: 6, t: .18 }); }
  for (const s of [-1, 1]) { const u0 = s > 0 ? 3.35 : -HW, u1 = s > 0 ? HW : -3.35; merlons(f, u0, u1, Y, 4, { h: .42, share: .5, th: .35, hex: B.tones[1], cope: '#a39a8c' }); f.box(u0, u1, Y - .35, Y - .2, 0, .08, B.tones[1], { skip: 'n' }); k.box(s * HW - .36 * (s > 0), s * HW + .36 * (s < 0), EAVE - .3, Y, ZF - 1.4, ZF - .3, B.tones[0]); }
  const g = f.at(0, -.35, Math.PI); g.poly([[-HW, EAVE - .4, 0], [HW, EAVE - .4, 0], [HW, Y, 0], [-HW, Y, 0]], B.tones[2]); f.poly([[-HW, Y, 0], [HW, Y, 0], [HW, Y, -.35], [-HW, Y, -.35]], '#a39a8c');
}
{ // porch of 1979: brick arch with glazed doors, coloured lights in its sides, higher battlement
  const w = 3.4, Z = [ZF, ZF + 1.55], Y = 9.15, A = round_(0, FL, 3.5, 3.75), F = stage(k, [-w, w], Z, [BASE, Y], B.tones[0], { skip: 'n', t: .45, top: true, sets: [{ on: 's', P: A, bare: 1 }] }), f = F.s;
  brickWall(f, box(0, FL - .3, 2 * w, Y - FL + .3), [A], B, { t: .5, dressed: false }); for (const [t, d, n] of [[.32, .05, 12], [.62, .02, 14]]) headers(f, 0, 3.5, FL + 3.75, B, { t, d, n });
  f.poly(A.map(([u, y]) => [u, y, -.42]), '#7d8b84', 2); for (const u of [-1.7, -.85, 0, .85, 1.7]) f.box(u - .04, u + .04, FL, FL + 2, -.42, -.34, '#c9cbc8', { skip: 'nbt' }); f.box(-1.75, 1.75, FL + 1.98, FL + 2.12, -.42, -.32, '#c9cbc8', { skip: 'n' });
  for (const u of [-1.27, -.42, .42, 1.27]) f.poly([[u - .38, FL + .06, -.4], [u + .38, FL + .06, -.4], [u + .38, FL + 1.95, -.4], [u - .38, FL + 1.95, -.4]], '#27333a', 1);
  for (let i = 1; i < 8; i++) { const a = Math.PI * i / 8, c = Math.cos(a), s = Math.sin(a); f.poly([[c * .5 - .03 * s, FL + 2.1 + s * .5 + .03 * c, -.38], [c * .5 + .03 * s, FL + 2.1 + s * .5 - .03 * c, -.38], [c * 1.62 + .03 * s, FL + 2.1 + s * 1.5 - .03 * c, -.38], [c * 1.62 - .03 * s, FL + 2.1 + s * 1.5 + .03 * c, -.38]], '#3f4a4c'); }
  for (const m of [-1, 1]) f.box(m * 2.95 - .3, m * 2.95 + .3, FL, Y - .55, 0, .14, B.tones[3], { skip: 'nb' }); f.box(-w, w, Y - .5, Y - .3, 0, .16, B.tones[1], { skip: 'n' }); plate(f, 0, Y - 1.2, 1.5, .42, { n: 6 });
  for (const s of 'ew') { const g = F[s], P = round_(0, FL + .9, .8, 2.6); g.poly(P.map(([u, y]) => [u, y, .02]), '#6d8f98', 2); for (let i = 0; i < 9; i++) g.poly([[-.36 + (i % 3) * .25, FL + 1 + ((i / 3) | 0) * .62 + (i % 2) * .1, .03], [-.14 + (i % 3) * .25, FL + 1.1 + ((i / 3) | 0) * .62, .03], [-.16 + (i % 3) * .25, FL + 1.5 + ((i / 3) | 0) * .62, .03], [-.38 + (i % 3) * .25, FL + 1.38 + ((i / 3) | 0) * .62, .03]], ['#b5523f', '#d8b04e', '#3f6fa0', '#5f8f6a'][(i * 3) % 4], 2); headers(g, 0, .8, FL + 3.5, B, { n: 6 }); }
  for (const s of [-1, 1]) merlons(f, s > 0 ? 2.05 : -w, s > 0 ? w : -2.05, Y, 2, { h: .5, share: .62, th: .32, hex: B.tones[1], cope: '#a39a8c' }); for (const s of 'ew') merlons(F[s], -.77, .77, Y, 2, { h: .5, share: .6, th: .32, hex: B.tones[1], cope: '#a39a8c' });
  // Tower: a low foot and one tall storey, both with corners in pale tiles.
  const T0 = [9.1, 12.45], X0 = [-1.95, 1.95], G = stage(k, X0, T0, [8, 10.75], B.tones[0], {}); for (const g of Object.values(G)) brickWall(g, box(0, 9, 2 * g.half, 1.75), [], B, { t: 0 }); corners(G, 8, 10.75, .42, .07, TILE);
  const y = cap(k, X0, T0, 10.75, [[.1, .1]], SILL), T1 = [9.4, 12.15], X1 = [-1.6, 1.6], C = round_(0, y + .75, .8, 1.65), N = [-.78, .78].map(u => box(u, y + .75, .4, 1.3)), S = stage(k, X1, T1, [y, 13.6], B.tones[0], { top: true, skin: (q, h) => brickWall(q, box(0, y, 2 * q.half, 13.6 - y), h, B, { t: 0, dressed: false }), sets: [{ on: 'senw', P: C, ...win, trim: '#e4e2dc', tw: .08, td: .04, nh: 3, lit: 1 }, ...N.map(P => ({ on: 'senw', P, ...win, nv: 2, nh: 4, bar: .03, edge: .04, sillW: .1, lit: 0 }))] });
  corners(S, y, 13.45, .36, .07, TILE); for (const q of Object.values(S)) for (const u of [-.55, 0, .55]) q.box(u - .13, u + .13, y + .22, y + .45, 0, .03, ['#c8bfa2', '#7fa396', '#c8bfa2'][Math.round(u / .55) + 1], { skip: 'nb' });
  const c = cap(k, X1, T1, 13.6, [[.14, .1], [.12, .18]], '#a88f7e'); for (const q of Object.values(S)) merlons(q, -q.half, q.half, c, 4, { h: .32, share: .5, th: .22, hex: B.tones[1], cope: '#a39a8c' });
  spire(k, 0, 10.775, c, 3.5, .95, { n: 4, hex: '#2f5a49', flare: 1.1, bands: 4 }); cross(k, 0, 10.775, c + 3.4, 1.9, '#dfe2e2', { t: .06, arm: .55, ball: .1 });
}
// ---- steps with brick posts, the landing and the side flight down to the half basement ------------------------------------------
{
  const z = ZF + 1.55, y0 = -.85, e = flight(k, -2.75, 2.75, z + .9, FL, y0, { hex: '#a29c91', rise: .168, tread: .3 }); k.box(-3.4, 3.4, BASE, FL, z, z + .9, '#a29c91', { skip: 'nb' });
  for (const s of [-1, 1]) { const x = s * 3; for (let i = 0; i < 4; i++) { const t = i / 4, y = FL - (FL - y0) * t, a = z + .9 + (e - z - .9) * t, c = z + .9 + (e - z - .9) * (i + 1) / 4; k.box(x - .24, x + .24, BASE, y + .35, a, c, B.tones[i % 3], { skip: 'b' }); k.box(x - .28, x + .28, y + .35, y + .45, a - .03, c + .03, '#c9c4b8', { skip: '' }); }
    k.box(x - .36, x + .36, BASE, y0 + 1.15, e, e + .7, B.tones[1]); k.box(x - .42, x + .42, y0 + 1.15, y0 + 1.3, e - .06, e + .76, '#c9c4b8', { skip: '' }); pot(k, x, e + .35, y0 + 1.3, .7); handrail(k, [[s * 2.6, FL, z + 1], [s * 2.6, y0, e]], { hex: '#dcdcd6', step: 2.2 }); }
  const g = k.at(3.4, z - .05, Math.PI / 2); flight(g, -.75, .75, 0, FL, -.55, { hex: '#9d978b', tread: .27 }); handrail(g, [[-.7, FL, 0], [-.7, -.55, 4.9]], { hex: '#e2e2dc', step: 1.6, mid: false });
}
await finish(k, {
  id: 'gongju-jeil-church', name: '공주 제일교회', en: 'Gongju Jeil Church', gu: '공주', enGu: 'Gongju', lat: 36.450974, lon: 127.122509, ry: 2.802, near: 1500, night: 1,
  footprint: [[-6.4, -12.9], [6.4, -12.9], [6.4, 13], [3.6, 13], [3.6, 19.8], [-3.6, 19.8], [-3.6, 13], [-6.4, 13]], coll: [[-HW, HW, ZB + .45, ZF, 9], [-3.4, 3.4, ZF, ZF + 1.55, 9.6], [-3.4, 3.4, ZF + 1.55, ZF + 5.4, 1.4]],
  notes: source(472, '79/0004720000000/34') + ': Methodist church of 1931, badly damaged in the war and repaired with its walls and chimneys kept. The Heritage Wiki of the Academy of Korean Studies (https://dh.aks.ac.kr/~heritage/wiki) adds that the tower moved to the middle of the front in 1956 and that the porch and its stained glass date from 1979. Plan 25.5 x 12.5 m from the regional map. Battlements, arch, tiled tower corners, green spire, swept rear gable, rubble half basement and steps follow the official photographs. Heights are read off the photographs. That the front looks north is inferred from the neighbours in the photographs. Bays along the sides, chimney places, the steps at the back door, the roof and the pattern of the coloured glass are estimated, the name board has no real letters.',
});
