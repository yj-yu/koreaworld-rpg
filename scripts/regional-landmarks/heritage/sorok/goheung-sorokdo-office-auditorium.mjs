// Office building (1935) and auditorium (1937) of the former Sorokdo Rehabilitation Center, from where the patients held on the island
// were watched and ruled: a two storey office whose front is now faced with pink tiles, a low brick wing behind it, and a covered brick
// passage to the hall with its tall windows, thick piers, air vents under the floor and hipped tile roof.
//   node scripts/regional-landmarks/heritage/sorok/goheung-sorokdo-office-auditorium.mjs
import { addKoreanPine } from '../../../lib/heritage-park-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { belt, cornice, joints, round_ } from '../churches-east/parts-walls.mjs';
import { fan, louvres } from '../churches-east/parts-openings.mjs';
import { board, flight, shrub } from '../churches-east/parts-yard.mjs';
import { chimney } from '../churches2/parts-brickwork.mjs';
import { ringArch } from '../industry/parts-brick.mjs';
import { COVER, hip, slope } from '../modern-east/parts-roofs.mjs';
import { publish } from '../stations/parts-site.mjs';
import { slabRoof, stainedEdge } from './parts-concrete.mjs';
import { body, bricks, centres, door, piers, row, win } from './parts-fabric.mjs';

const k = new Kit({ seed: 1935, rough: .9 }), { PI } = Math;
const TONES = ['#8a4a3c', '#824537', '#904f40', '#7d4236', '#94533f', '#864839'], RED = '#864839', PINK = '#cf9d9c', CON = '#a9a498', WHITE = '#dfded5', EAVES = '#c9c5b8';
const MOSS = { ...COVER.tile, rows: 4, step: .36, lo: '#5a5c4c', hi: '#7f7f68', ridge: '#55564a', under: '#b9b3a3', edge: '#c2bdae' };
const skin = bricks(TONES), pane = { tw: 0, frame: WHITE, glass: '#3c484b', warm: '#8f8464', sillHex: CON, sillW: .2, sillOut: .1, d: .2, bar: .045, edge: .08 };
// A boxed eave under a hipped roof.
const eave = (x0, x1, z0, z1, y, o) => belt(k, [x0, x1], [z0, z1], [[y - .2, y - .04, o]], EAVES);

// ---- office: two storeys, front +z in pink tiles -----------------------------------------------------------------------------------------------------------
const M = { X: 16.9, z0: -2.6, z1: 7.9, h: 7.5 };
{
  const U = centres(9, 3.6), wide = { ...pane, tw: .1, td: .05, trim: '#e6d8d4', nv: 4, nh: 1, rows: [.68], frame: '#d4d6d3', sillHex: '#d9c9c5' }, up = row(U, 4.65, 2.3, 1.65, wide), low = row(U.filter(Boolean), 1.15, 2.3, 1.75, wide);
  const side = [...row([-2.6, 2.6], 4.65, 1.8, 1.65, { ...wide, nv: 3 }), ...row([-2.6, 2.6], 1.15, 1.8, 1.75, { ...wide, nv: 3 })];
  const F = body(k, [-M.X, M.X], [M.z0, M.z1], [-5, M.h], PINK, { holes: { s: [...up, ...low, door(0, .35, 2.6, 2.45, { n: 4, hex: '#8c9496', panels: [[.04, .95, 'glass']], stile: .07, handle: '#c9ccce', lit: true, glass: '#8d8a72' })], e: side, w: side, n: row(U.filter(u => Math.abs(u) > 1), 5, 1.5, 1.2, { ...pane, nv: 2, nh: 1 }) }, glow: 5 });
  joints(F.s, [[-M.X, .5], [M.X, .5], [M.X, M.h - .4], [-M.X, M.h - .4]], [...up, ...low, door(0, .35, 2.6, 2.6)], { h: .6, w: 1.5, hex: '#b98583', t: .018, y0: .5 });
  for (const s of 'sew') { const f = F[s]; f.box(-f.half - .05, f.half + .05, -5, .5, 0, .06, CON, { skip: 'nb' }); f.box(-f.half, f.half, 3.75, 3.95, 0, .07, '#dcb3b1', { skip: 'nwe' }); }
  piers(F.s, [-M.X + .3, -5.4, 5.4, M.X - .3], .5, .5, M.h - .3, .1, [PINK]);
  slabRoof(k, [-M.X - .35, M.X + .35], [M.z0 - .3, M.z1 + .35], M.h - .02, M.h + .1, .62, { hex: '#c7b3ae' }); stainedEdge(k.at(0, M.z1 + .35), M.X + .35, M.h - .02, M.h + .6, '#c7b3ae', { step: .9 });
  slabRoof(k, [-2.7, 2.7], [M.z1, M.z1 + 2.3], 3.05, 3.2, .4, { hex: '#d3b5b2' }); for (const m of [-1, 1]) k.box(m * 2.3 - .17, m * 2.3 + .17, -1, 3.05, M.z1 + 1.75, M.z1 + 2.1, PINK, { skip: 'bt' }); k.box(-2.6, 2.6, -2, .35, M.z1, M.z1 + 2.2, CON); k.box(-2.6, 2.6, -2, .17, M.z1 + 2.2, M.z1 + 2.55, CON); k.box(-.5, .5, 3.0, 3.05, M.z1 + .9, M.z1 + 1.3, '#efe3bf', { bucket: 2, skip: 't' });
}
// ---- low brick wing along the back of the office -------------------------------------------------------------------------------------------------------------
{
  const zb = -7.9, H = 3.1, zc = (zb + M.z0) / 2, D = (M.z0 - zb) / 2, F = body(k, [-M.X, M.X], [zb, M.z0], [-5, H], RED, { holes: { n: [...row([-14, -10.2, -6.4, 4.2, 8, 11.8], 1.15, 1.9, 1.35, { ...pane, nv: 4, nh: 1, rows: [.6] }), door(15.2, .3, 1, 2.3, { n: 1, hex: '#c9c5b6' })], e: [win(0, 1.15, 1.9, 1.35, { ...pane, nv: 4, nh: 2 })], w: [win(0, 1.15, 1.9, 1.35, { ...pane, nv: 4, nh: 2 })] }, skin, skip: 's', glow: 4 });
  for (const s of 'new') F[s].box(-F[s].half - .04, F[s].half + .04, -5, .35, 0, .05, CON, { skip: 'nb' });
  // Half hipped: it leans on the back wall of the office.
  const o = .6, y = H + .02, Y = H + 1.75, a = M.X + o, b = zb - o, t = M.z0 - .02, i = 3.6; slope(k, [a, y, b], [-a, y, b], [a - i, Y, t], [-a + i, Y, t], MOSS); slope(k, [a, y, t], [a, y, b], [a - i, Y, t], [a - i, Y, t], MOSS); slope(k, [-a, y, b], [-a, y, t], [-a + i, Y, t], [-a + i, Y, t], MOSS);
  eave(-M.X, M.X, zc - D, zc + D - .02, H + .1, o - .05); for (const m of [-1, 1]) k.beam([m * (a - i), Y + .06, t], [m * a, y + .08, b], .3, .22, MOSS.ridge, { ends: 'both', under: false });
}
// ---- passage from the wing to the hall, with a side door in the east -------------------------------------------------------------------------------------------
{
  const xs = [1.4, 4.6], zs = [-13.1, -7.9], H = 2.75, F = body(k, xs, zs, [-5, H], RED, { holes: { w: [door(-1.55, .35, .95, 2.05, { n: 1, hex: '#e2e2da', panels: [[.05, .3, 'panel'], [.36, .95, 'grid']] }), win(1.1, 1.2, 1.5, 1.05, { ...pane, nv: 3, nh: 2 })], e: [win(0, 1.2, 2.2, 1.05, { ...pane, nv: 4, nh: 2 })] }, skin, skip: 'sn', glow: 2 });
  const xm = 3, Y = H + 1.05, e = 2.15; for (const s of [-1, 1]) { const P = [[xm + s * e, H - .04, -7.4], [xm + s * e, H - .04, -13.1], [xm, Y, -7.4], [xm, Y, -13.1]]; slope(k, ...(s > 0 ? P : [P[1], P[0], P[3], P[2]]), MOSS); } k.beam([xm, Y + .08, -6.6], [xm, Y + .08, -13.1], .3, .24, MOSS.ridge, { ends: '' });
  for (const s of 'ew') F[s].box(-2.6, 2.6, H - .2, H, 0, .5, EAVES, { skip: 'n' }); F.w.box(-2.2, -.9, -2, .33, 0, .8, CON); F.w.box(-2.3, -.8, -2, .16, .8, 1.15, CON);
}
// ---- auditorium: tall windows between thick piers, seen from the yard in the south -------------------------------------------------------------------------------
const A = { x0: -2.9, x1: 17.1, z0: -24, z1: -13.1, h: 5.3 };
{
  const { x0, x1, z0, z1, h } = A, FL = .95, tall = u => win(u, 1.35, 1.95, 3.05, { ...pane, nv: 4, nh: 4, sillHex: '#cfcabd' }), W = [-7.6, 2.6, 6.9].map(tall), DU = -4.1, head = Object.assign(round_(DU, FL + 2.2, 1.5, .78, { n: 10 }), { leaf: null, spot: [] });
  const F = body(k, [x0, x1], [z0, z1], [-5, h], RED, { holes: { n: [...W, tall(-.9), door(DU, FL, 1.5, 2.2, { n: 2, hex: '#d9d8ce', panels: [[.05, .38, 'panel'], [.44, .95, 'grid']] }), head], s: [...[-7.6, -3.4].map(tall), ...[4.2, 7.8].map(tall)], e: [-2.7, 2.7].map(tall), w: [tall(-2.7)] }, skin, foot: .8, glow: 3, t: .32 });
  fan(F.n, head, FL + 2.2, { d: .22, frame: WHITE, glass: '#8f8464', spokes: 4 }); ringArch(F.n, DU, FL + 2.2, .75, .78, { t: .26, n: 11, tones: TONES });
  for (const s of 'senw') {
    const f = F[s], w = f.half; f.box(-w - .1, w + .1, -5, .8, 0, .12, CON, { skip: 'nb' }); f.box(-w - .06, w + .06, .8, .92, 0, .09, '#bdb8ab', { skip: 'n' }); cornice(f, -w, w, [[h - .5, h - .36, .06], [h - .36, h - .2, .12]], TONES[1], { ends: '' });
    const at = s === 'n' ? [-9.45, -5.6, -2.6, .85, 4.75, 9.45] : s === 's' ? [-9.45, -5.5, 6, 9.45] : [-w + .5, 0, w - .5]; piers(f, at, .85, .92, h - .5, .2, TONES);
    const V = s === 'n' ? [-7.6, -.9, 2.6, 6.9] : s === 's' ? [-7.6, -3.4, 5.1] : [-2.7, 2.7]; for (const u of V) { f.box(u - .36, u + .36, .28, .58, .12, .15, '#c5c1b4', { skip: 'n' }); louvres(f.at(u, .16), [[-.29, .33], [.29, .33], [.29, .53], [-.29, .53]], { d: .02, step: .07, back: '#2c2a28', hex: '#6f6c64' }); }
  }
  // Free standing pier at the east end, and the roof.
  F.w.box(F.w.half - 1.5, F.w.half - .4, -2, 4.4, .2, 1, TONES[2], { skip: 'nb' }); F.w.box(F.w.half - 1.6, F.w.half - .3, 4.4, 4.6, .2, 1.1, CON, { skip: 'nb' });
  const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2; eave(x0, x1, z0, z1, h + .06, .72); hip(k.at(xm, zm), { X: (x1 - x0) / 2, Z: (z1 - z0) / 2, top: h, pitch: .4, over: .8, cover: { ...MOSS, rows: 5 } });
  chimney(k, xm + 1, z0 + .9, h, 7.6, .85, .7, { tones: TONES }, { cope: CON, pots: 1 }); chimney(k, x1 - 1.3, z0 + 1.6, h, 7.1, .7, .6, { tones: TONES }, { cope: CON, pots: 0 });
  flight(k.at(xm - DU, z0 - .12, PI), -1.35, 1.35, .9, FL, .02, { rise: .16, hex: CON, cheek: .22 }); k.box(xm - DU - 1.55, xm - DU + 1.55, -2, FL, z0 - 1.02, z0, CON); k.at(xm - DU, z0, PI).box(-1.1, 1.1, FL + 3.35, FL + 3.5, 0, .8, CON, { skip: 'n' });
}
// ---- pines and a cedar in the yard, bushes ---------------------------------------------------------------------------------------------------------------------
[[-3.2, -10.6, 1.7, 4], [-6.4, -11.8, 1.9, 9]].forEach(([x, z, scale, seed]) => addKoreanPine(k.b, { x, z, y: -.1, scale, seed, detail: 'low' }));
addKoreanPine(k.b, { x: 2.6, z: -26, y: -.1, scale: 1.7, seed: 21, detail: 'low' });
for (const [x, z, r] of [[-12, 9.2, .8], [-8.4, 9.1, .7], [8.4, 9.1, .8], [12.4, 9.2, .7], [15.4, -25.2, .9], [-1.4, -25, .7]]) shrub(k, x, z, 0, r, { seed: 8 + Math.round(x) });
board(k, 5, 10.6, 0, .1);

const STEPS = Array.from({ length: 6 }, (_, i) => [9.75, 12.45, A.z0 - 1.02 - (i + 1) * .32, A.z0 - 1.02 - i * .32, .95 - .155 * (i + 1)]); // floors of the steps before the hall
await publish(k, {
  id: 'goheung-sorokdo-office-auditorium', name: '고흥 구 소록도갱생원 사무본관과 강당', en: 'Former Sorokdo Rehabilitation Center Office and Auditorium, Goheung', gu: '고흥', enGu: 'Goheung', lat: 34.515477, lon: 127.130842, ry: -2.6139, town: false,
  yard: { level: 30.6, outline: [[-17, -8], [-3, -13], [-3, -26], [17, -26], [17, 10], [-17, 10]], edge: 1.5, reach: 9 },
  footprint: [[-17.4, -8.6], [-7.5, -8.6], [-7.5, -13], [-3.8, -13.5], [-3.8, -26.8], [17.9, -26.8], [17.9, -8.6], [17.4, -8.6], [17.4, 10.8], [-17.4, 10.8]],
  coll: [[-M.X, M.X, M.z0, M.z1, 8], [-M.X, M.X, -7.9, M.z0, 4], [1.4, 4.6, -13.1, -7.9, 3.4], [A.x0, A.x1, A.z0, A.z1, 6.5], [-2.6, 2.6, M.z1, M.z1 + 2.2, .35], [-2.6, 2.6, M.z1 + 2.2, M.z1 + 2.55, .17], [.6, 1.4, -9.9, -8.6, .33], [9.65, 12.75, A.z0 - 1.02, A.z0, .95], ...STEPS],
  code: '79/0000680000000/36',
  documented: 'the place from which patients isolated on the island under Japanese rule were managed and watched, a witness to the violation of their rights; office of 1935 in red brick, its front later covered with pink tiles, auditorium of 1937 added behind it and joined by a passage, with rectangular vents between its piers that air the space under the floor; 1,307.6 m2 in all. The hall with tall sashes, arched light over the door, thick piers, chimneys and hipped tile roof, the passage with its side door and the low wing with mossy tiles follow the official photographs.',
  estimated: 'the photographs do not show the pink front, so its two storeys, windows, canopy and flat roof are plain assumptions, as are all heights. Only the office is mapped, as a rectangle of 34 by 16 m. The hall (20 by 11 m) stands on the open ground south of it: the space, the road in the north and the recorded area speak for this place, but no map confirms it. The interiors are not shown.',
});
