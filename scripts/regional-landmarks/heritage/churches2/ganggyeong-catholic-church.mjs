// Ganggyeong Catholic Church (1961), drawn and supervised by the priest Emile Beaudevin: a white hall under one steep red
// roof carried by pointed arch frames, a wide plain gable with a slim tower in its middle, four gablets and a red spire.
//   node scripts/regional-landmarks/heritage/churches2/ganggyeong-catholic-church.mjs
import { finish, source } from '../churches-east/parts-finish.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { box, buttress, coping, pointed } from '../churches-east/parts-walls.mjs';
import { slope } from '../churches-east/parts-roofs.mjs';
import { board, flight, pot, terrace } from '../churches-east/parts-yard.mjs';
import { archDoor, wall } from './parts-openings.mjs';
import { cap, cross, gableOn, stage } from './parts-tower.mjs';

const k = new Kit({ seed: 650, rough: .88 }), W = '#e6e3da', T = '#f1efe8', FOOT = '#b9b4a8', RED = '#9c3f3a', RIB = '#b1534c', EDGE = '#7c312e', BROWN = '#5a3d2e';
const HW = 8.7, ZB = -17.2, ZF = 16.2, EAVE = 4.1, RIDGE = 11.4, BASE = -3, PITCH = (RIDGE - EAVE) / HW, up = x => RIDGE - Math.abs(x) * PITCH;
const plain = { trim: T, tw: 0, frame: '#6f6a62', glass: '#3a454b', sillHex: T, sillOut: .1 };

// ---- long sides: seven bays between slender buttresses that carry the arch frames inside --------------------------------
for (const s of [1, -1]) {
  const f = k.at(s * HW, (ZB + ZF) / 2, s * Math.PI / 2), L = (ZF - ZB) / 2, bay = 2 * L / 8, H = Array.from({ length: 8 }, (_, i) => box(-L + bay * (i + .5), 1.35, 1.35, 1.9));
  const gate = s < 0 ? 6 : 1, D = box(-L + bay * (gate + .5), .1, 1.4, 2.3), win = H.filter((_, i) => i !== gate); // side door, estimated
  wall(f, box(0, BASE, 2 * L, EAVE - BASE), win.concat([D]), W, { ...plain, kind: 'none', nv: 1, nh: 1, lit: 0, sillHex: null, frame: BROWN, glass: BROWN });
  win.forEach((P, i) => { const u = (P[0][0] + P[1][0]) / 2; f.box(u - .78, u + .78, 1.23, 1.35, -.05, .12, T, { skip: 'n' }); f.poly([[P[0][0], 1.35, -.2], [P[1][0], 1.35, -.2], [P[2][0], P[2][1], -.2], [P[3][0], P[3][1], -.2]], i % 2 ? '#8a7350' : '#3a454b', i % 2 ? 2 : 1); for (const x of [-.22, .22]) f.box(u + x - .03, u + x + .03, 1.35, 3.25, -.2, -.15, '#d9d7cf', { skip: 'nbtew' }); f.box(P[0][0], P[1][0], 2.5, 2.57, -.2, -.14, '#d9d7cf', { skip: 'nbew' }); });
  { const u = (D[0][0] + D[1][0]) / 2; f.box(u - 1, u + 1, 2.55, 2.67, 0, .9, T, { skip: 'n' }); f.box(u - .9, u + .9, -.6, .1, 0, 1, FOOT, { skip: 'nb' }); f.box(u - .02, u + .02, .1, 2.4, -.2, -.16, '#2f2019', { skip: 'nbt' }); f.box(u + .1, u + .15, 1, 1.35, -.2, -.1, '#c0a060', { skip: 'nb' }); }
  for (let i = 1; i < 8; i++) buttress(f, -L + bay * i, .42, [[BASE, 3.1, .5]], W, { slope: .5, cap: T });
  f.box(-L, L, BASE, .32, 0, .06, FOOT, { skip: 'nb' });
}
// ---- roof ---------------------------------------------------------------------------------------------------------------
const roof = { hex: RED, seam: RIB, pitch: .85, soffit: '#d8d5cb', fascia: EDGE, t: .13 }, X = HW + .55, yE = up(X);
slope(k, [[X, yE, ZF - .28], [X, yE, ZB - .3], [0, RIDGE, ZB - .3], [0, RIDGE, ZF - .28]], roof); slope(k, [[-X, yE, ZB - .3], [-X, yE, ZF - .28], [0, RIDGE, ZF - .28], [0, RIDGE, ZB - .3]], roof);
k.beam([0, RIDGE + .05, ZB - .3], [0, RIDGE + .05, ZF - .3], .34, .12, EDGE, { ends: 'both', under: false });
for (const s of [-1, 1]) { k.box(s * (X + .02) - .08, s * (X + .02) + .08, yE - .2, yE - .06, ZB - .3, ZF - .3, '#d7d5cd'); for (const z of [ZB + .5, ZF - 5]) k.box(s * (HW + .1) - .05, s * (HW + .1) + .05, 0, yE - .15, z - .05, z + .05, '#d7d5cd', { skip: 'bt' }); }

// ---- the gable: thick wall above the roof line, a door on each side of the tower and slits that climb with the slope ------
const rake = [[-HW - .45, EAVE - .1], [-HW + .1, EAVE + .62], [0, RIDGE + .55], [HW - .1, EAVE + .62], [HW + .45, EAVE - .1]];
{
  const f = k.at(0, ZF), P = [[-HW - .45, BASE], [HW + .45, BASE], ...[...rake].reverse()], D = [-4.9, 4.9].map(u => pointed(u, .15, 1.25, 2.6)), S = [[-3.45, 4.5, 2.6], [3.45, 4.5, 2.6], [-6.4, 2.6, 1.7], [6.4, 2.6, 1.7]].map(([u, y, h]) => box(u, y, .42, h));
  wall(f, P, S, W, { ...plain, t: .3, nv: 1, nh: 4, edge: .04, bar: .04, sillW: .12, lit: 2, d: .26 });
  for (const H of D) { const [a, b] = H; f.box(a[0] - .35, b[0] + .35, -.7, .15, 0, .75, FOOT, { skip: 'nb' }); archDoor(f, H, 1.75, { d: -.05, hex: BROWN, n: 1, trim: T, tw: .16, td: .09, spokes: 0, head: '#4a3427' }); }
  coping(f, rake, .16, -.45, .1, T); f.box(-HW - .45, HW + .45, BASE, .3, 0, .06, FOOT, { skip: 'nb' });
  const g = f.at(0, -.42, Math.PI); g.poly([[-HW - .45, EAVE - .1, 0], [HW + .45, EAVE - .1, 0], [HW - .1, EAVE + .62, 0], [0, RIDGE + .55, 0], [-HW + .1, EAVE + .62, 0]], W);
  for (const s of [-1, 1]) { const e = f.at(s * (HW + .45), -.21, s * Math.PI / 2); e.poly([[-.21, BASE, 0], [.21, BASE, 0], [.21, EAVE - .1, 0], [-.21, EAVE - .1, 0]], W); }
}
{ // chancel end with the pointed window seen above the altar
  const f = k.at(0, ZB, Math.PI), H = [pointed(0, 6.2, 1.5, 2.3), box(-5.2, 1.35, 1.35, 1.9), box(5.2, 1.35, 1.35, 1.9)]; wall(f, [[-HW, BASE], [HW, BASE], [HW, EAVE], [0, RIDGE - .1], [-HW, EAVE]], H, W, { ...plain, nh: 3, lit: 1, warm: '#8f8a58' }); f.box(-HW, HW, BASE, .32, 0, .06, FOOT, { skip: 'nb' });
}
// ---- tower: shaft with a deep pointed doorway, slits one above the other, belfry with gablets, spire ----------------------
{
  const w = 1.95, Xt = [-w, w], Z = [ZF - 1.9, ZF + 1.75], zc = (Z[0] + Z[1]) / 2, D = pointed(0, .15, 1.75, 3.1), slit = (u, y, h) => box(u, y, .4, h);
  const F = stage(k, Xt, Z, [BASE, 13.2], W, { skip: 'n', t: .32, sets: [{ on: 's', P: D, bare: 1 }, ...[[0, 5, 2.1], [0, 8.6, 2.4]].map(([u, y, h], i) => ({ on: 's', P: slit(u, y, h), ...plain, nv: 1, nh: 4, edge: .04, bar: .04, sillW: .12, lit: i })), { on: 'ew', P: slit(-.35, 9.6, 1.9), ...plain, nv: 1, nh: 3, edge: .04, sillW: .12, lit: 0 }] });
  archDoor(F.s, D, 2.1, { d: .3, hex: BROWN, trim: T, tw: .2, td: .08, head: '#8a7350', headLit: true, spokes: 3, panels: [[.05, .3, 'panel'], [.35, .95, 'glass']] });
  k.poly([[w, 9, Z[0]], [-w, 9, Z[0]], [-w, 13.2, Z[0]], [w, 13.2, Z[0]]], W);
  for (const s of [-1, 1]) { F.s.box(s * w - .22, s * w + .22, BASE, 12.4, -.24, .2, T, { skip: 'b' }); F.s.poly([[s * w - .22, 12.4, .2], [s * w + .22, 12.4, .2], [s * w, 13.1, -.05]], T); }
  F.s.box(-w - .22, w + .22, BASE, .35, 0, .26, FOOT, { skip: 'nb' });
  let y = cap(k, Xt, Z, 13.2, [[.14, .1]], T); const top = y + 3.35, B = pointed(0, y + .55, 1.1, 2.5), G = stage(k, Xt, Z, [y, top], W, { t: .4, top: true, sets: [{ on: 'senw', P: B, trim: T, tw: .14, td: .06, kind: 'louvre', slat: '#4e4a45', sillOut: .1 }] });
  const cy = top + 1.55, h = 7.2, tip = [0, cy + h, zc], hx = w + .12, hz = (Z[1] - Z[0]) / 2 + .12, P = [[-hx, zc + hz], [hx, zc + hz], [hx, zc - hz], [-hx, zc - hz]];
  for (const s of 'senw') gableOn(G[s], 0, top, 2 * G[s].half, 1.75, .5, W, { roof: EDGE, over: .12, thick: .12 });
  // Spire: eight faces that rise from the four corners and from the points of the gablets.
  const mid = [[0, top + 1.8, zc + hz], [hx, top + 1.8, zc], [0, top + 1.8, zc - hz], [-hx, top + 1.8, zc]];
  P.forEach(([x, z], i) => { const c = [x, top - .05, z], a = mid[(i + 3) % 4], b = mid[i]; for (const [Q, m] of [[[a, c, tip], .95], [[c, b, tip], 1.06]]) k.poly(Q, k.v(RED, .02).map(v => v * m)); k.beam(c, [tip[0], tip[1] - .2, tip[2]], .07, .07, EDGE, { ends: '' }); });
  k.cyl(0, zc, cy + h - .45, cy + h + .1, .14, .07, 6, EDGE); cross(k, 0, zc, cy + h, 1.7, '#d8d6cf', { t: .055, arm: .42 });
}
terrace(k, [[-6.4, ZF - .2], [-6.4, ZF + 2.7], [6.4, ZF + 2.7], [6.4, ZF - .2]], .12, { deep: 2, top: '#aaa69c', side: FOOT, rim: '#c4c0b5' }); flight(k, -1.5, 1.5, ZF + 1.75, .15, .12, { hex: '#b5b0a4', n: 1 });
for (const x of [-3.2, 3.2, -6, 6]) pot(k, x, ZF + 1.1, .12, .9); board(k, 7.6, ZF + 2.2, 0, -.2);

await finish(k, {
  id: 'ganggyeong-catholic-church', name: '강경성당', en: 'Ganggyeong Catholic Church', gu: '논산', enGu: 'Nonsan', lat: 36.160841, lon: 127.016695, ry: -1.0067, near: 1600, night: 1,
  footprint: [[-9.6, -18.2], [9.6, -18.2], [9.6, 19.1], [-9.6, 19.1]], coll: [[-HW, HW, ZB, ZF, 9], [-1.95, 1.95, ZF, ZF + 1.75, 13]],
  notes: source(650, '79/0006500000000/34') + ': church of 1961 designed and supervised by the priest Beaudevin, with pointed arch frames inside in place of the usual structure, 639 m2. Plan 36 x 19 m from the regional map. The wide gable, tower with slits, belfry with gablets, red spire and red roof follow the official photographs. Heights are read off the photographs. The number of bays, the right side, the chancel end, the side doors and the pots are estimated.',
});
