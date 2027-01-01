// Residence of the director of the former Sorokdo Rehabilitation Center (1934): a long brick house of one storey under low tiled roofs,
// with a white porch, a gabled end, a many sided bay of windows looking out to the sea, and a two storey guest house joined to it.
//   node scripts/regional-landmarks/heritage/sorok/goheung-sorokdo-directors-residence.mjs
import { addKoreanPine } from '../../../lib/heritage-park-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { belt } from '../churches-east/parts-walls.mjs';
import { board, boulders, shrub } from '../churches-east/parts-yard.mjs';
import { chimney } from '../churches2/parts-brickwork.mjs';
import { COVER, hip, slope } from '../modern-east/parts-roofs.mjs';
import { publish, range } from '../stations/parts-site.mjs';
import { slabRoof } from './parts-concrete.mjs';
import { body, bricks, door, pediment, row, win } from './parts-fabric.mjs';
import { ballTree } from './parts-grounds.mjs';
import { bayWindow } from './parts-bay.mjs';

const k = new Kit({ seed: 1934, rough: .9 });
const TONES = ['#8f4334', '#87402f', '#964a3a', '#813c2e', '#9a4b38', '#8b4132'], RED = '#8b4132', WHITE = '#e4e3dc', CON = '#a59f94', MAROON = '#4c2f2f', FL = .35;
const TILE = { ...COVER.tile, rows: 4, step: .34, lo: '#4e4c4a', hi: '#74716c', ridge: '#3e3c3b', under: '#8d8577', edge: '#5b4038' };
const skin = bricks(TONES), pane = { tw: .06, td: .05, trim: MAROON, frame: MAROON, glass: '#2f383b', warm: '#8f7a52', nv: 4, nh: 1, sillHex: WHITE, sillW: .3, sillOut: .14, d: .16, bar: .07 };
// White hoods lie over the windows of the entrance side.
const hoods = (f, H) => H.filter(h => h.o && h[1][0] - h[0][0] > 1).forEach(h => f.box(h[0][0] - .22, h[1][0] + .22, h[2][1] + .1, h[2][1] + .3, 0, .42, WHITE, { skip: 'n' }));
const plinth = F => { for (const s of Object.keys(F)) F[s].box(-F[s].half - .04, F[s].half + .04, -4, FL, 0, .06, CON, { skip: 'nb' }); };

// ---- long house: x -7.6..12, z -3.8..4.6, gabled at the right end, hipped at the left one -------------------------------------------------------------------------
const H = { x0: -7.6, x1: 12, z0: -3.8, z1: 4.6, h: 3.1 }, ZM = (H.z0 + H.z1) / 2, D = (H.z1 - H.z0) / 2, XM = (H.x0 + H.x1) / 2, PITCH = .46;
{
  const front = [win(-6.2, 1, 1.5, 1.35, { ...pane, nv: 3 }), win(-3, 1, 1.5, 1.35, { ...pane, nv: 3 }), win(3.6, 1, 2, 1.35, pane), win(7.6, 1, 2, 1.35, pane)], rear = row([-5.4, -2.2], .95, 2, 1.45, pane), end = [win(0, 1, 2.6, 1.4, { ...pane, nv: 5 })];
  const F = body(k, [H.x0, H.x1], [H.z0, H.z1], [-4, H.h], RED, { holes: { s: [...front, door(.6, FL, 1.5, 2.15, { n: 2, hex: '#4a332c', panels: [[.05, .4, 'panel'], [.46, .94, 'grid']], glass: '#56514a', lit: true })], n: [...rear, door(.8, FL, 1.8, 2.1, { n: 3, hex: MAROON, panels: [[.03, .95, 'glass']], stile: .07 })], e: end }, skin, skip: 'w', glow: 3 });
  delete F.w; plinth(F); hoods(F.s, front); hoods(F.e, end);
  // Gable at the right end, white boards along its rake and across its foot.
  const g = F.e, top = H.h + .17 + D * PITCH; pediment(g, D, H.h, top - .12, RED, { skin }); g.box(-.18, .18, H.h + .5, H.h + 1.15, 0, .06, WHITE, { skip: 'n' });
  const r = k.at(XM, ZM), X = XM - H.x0 + .1, o = .75, y = H.h + .17 - PITCH * o, z = D + o, x1 = X + .55, ix = X + o - z + .1, x0 = -X - o, Y = top; // main roof: ridge along x
  slope(r, [x0, y, z], [x1, y, z], [-ix, Y, 0], [x1, Y, 0], TILE); slope(r, [x1, y, -z], [x0, y, -z], [x1, Y, 0], [-ix, Y, 0], TILE); slope(r, [x0, y, -z], [x0, y, z], [-ix, Y, 0], [-ix, Y, 0], TILE);
  for (const m of [-1, 1]) { r.beam([x1 - .05, Y - .14, 0], [x1 - .05, y - .1, m * z], .12, .36, WHITE, { ends: 'q' }); r.beam([-ix, Y + .08, 0], [x0, y + .08, m * z], .24, .22, TILE.ridge, { ends: 'both', under: false }); r.beam([x1 - .25, Y + .06, 0], [x1 - .25, y + .1, m * z], .26, .16, TILE.ridge, { ends: 'q', under: false }); }
  r.beam([-ix, Y + .12, 0], [x1, Y + .12, 0], .32, .34, TILE.ridge, { ends: 'both', under: false });
  belt(k, [H.x0, H.x1], [H.z0, H.z1], [[H.h - .22, H.h - .1, .42]], MAROON);
  // A lower hip crosses the front beside the gable, over the reception room.
  const c = k.at(7.6, 0), w = 2.9, zf = H.z1 + .35 + o, Yc = y + PITCH * (w + .2), zi = zf - (w + .2), back = ZM + (Y - Yc) / PITCH;
  slope(c, [w + .2, y + .06, zf], [w + .2, y + .06, zi - .02], [0, Yc, zi], [0, Yc, zi - .02], { ...TILE, rows: 3 }); slope(c, [-w - .2, y + .06, zi - .02], [-w - .2, y + .06, zf], [0, Yc, zi - .02], [0, Yc, zi], { ...TILE, rows: 3 }); slope(c, [-w - .2, y + .06, zf], [w + .2, y + .06, zf], [0, Yc, zi], [0, Yc, zi], { ...TILE, rows: 3 });
  for (const m of [-1, 1]) { c.beam([0, Yc + .06, zi], [m * (w + .2), y + .12, zf], .22, .2, TILE.ridge, { ends: 'both', under: false }); c.poly(m > 0 ? [[w + .2, y + .06, zi], [0, y + PITCH * (z - (zi - ZM)), zi], [0, Yc, zi]] : [[0, y, zi], [-w - .2, y + .06, zi], [0, Yc, zi]], TILE.lo); } c.beam([0, Yc + .08, zi], [0, Yc + .08, back], .24, .24, TILE.ridge, { ends: 'both', under: false });
  k.at(7.6, H.z1).box(-2.5, 2.5, y - .02, y + .06, 0, .9, MAROON, { skip: 'n' });
  chimney(k, 1.6, H.z0 + 1.1, H.h, 5.7, .95, .6, { tones: TONES }, { cope: CON, pots: 1 }); chimney(k, -5.6, H.z1 - 1, H.h, 4.9, .6, .6, { tones: TONES }, { cope: CON, pots: 0 });
}
// ---- white porch: a flat slab on a rendered side wall and a post -----------------------------------------------------------------------------------------------------------
{
  const z = H.z1, z1 = z + 2.2; slabRoof(k, [-1.5, 2.9], [z, z1 + .25], 2.75, 2.86, .32, { hex: WHITE }); k.box(-1.35, -1.13, -4, 2.75, z, z1, WHITE, { skip: 'bt' }); k.box(2.42, 2.64, -4, 2.75, z1 - .24, z1 - .02, WHITE, { skip: 'bt' });
  k.box(-1.35, 2.7, -4, .22, z, z1, '#b4afa3'); k.box(-.4, 1.6, -.5, FL, z, z + .5, '#c1bcb0'); k.box(.5, .75, 2.7, 2.75, z + 1, z + 1.25, '#efe3bf', { bucket: 2, skip: 't' }); k.box(-1.13, -.4, .22, .75, z + .02, z + .5, '#c9b99a');
}
// ---- the bay towards the sea, then the terrace before the living room -------------------------------------------------------------------------------------------------------
bayWindow(k.at(7.4, H.z0, Math.PI), { r: 3.1, depth: 1.9, floor: FL, sill: 1.05, head: 2.75, brick: skin, base: RED, band: WHITE, frame: MAROON, roof: TILE, top: H.h + 1.35, faces: 6 });
k.box(-7.2, 3.2, -4, .2, H.z0 - 2.2, H.z0, '#a8a196', { skip: 'b' }); range(8, i => k.box(-7 + i * 1.28, -5.86 + i * 1.28, .2, .215, H.z0 - 2.1, H.z0 - .1, i % 2 ? '#b0a99d' : '#a39c90', { skip: 'b' }));
// ---- guest house of two storeys on the left, joined by a short passage ------------------------------------------------------------------------------------------------------
{
  const xs = [-14.4, -8.9], zs = [-6.3, -.1], h = 6, up = { ...pane, nv: 3 }, W = y => row([-1.35, 1.35], y, 1.6, 1.4, up), F = body(k, xs, zs, [-4, h], RED, { holes: { s: [...W(1), ...W(4.05)], n: [win(0, .95, 3.6, 1.55, { ...pane, nv: 6 }), win(0, 4, 3.6, 1.5, { ...pane, nv: 6 })], w: [win(-1.4, 1, 1.4, 1.35, up), win(1.4, 1, 1.4, 1.35, up), win(0, 4.05, 2.4, 1.4, pane)], e: [win(1.4, 4.05, 1.2, 1.2, { ...pane, nv: 2 })] }, skin, glow: 4 });
  plinth(F); for (const s of 'snw') { hoods(F[s], F[s] === F.s ? [...W(1)] : []); F[s].box(-F[s].half - .03, F[s].half + .03, 3.2, 3.36, 0, .07, '#b9b1a3', { skip: 'n' }); }
  belt(k, xs, zs, [[h - .2, h - .08, .45]], MAROON); hip(k.at(-11.65, -3.2), { X: 2.75, Z: 3.1, top: h, pitch: .42, over: .7, iz: 0, cover: TILE });
  const P = body(k, [-8.9, H.x0 + .05], [-3.6, -.6], [-4, 2.75], RED, { holes: { s: [win(0, 1, .8, 1.2, { ...pane, nv: 1 })], n: [win(0, 1, .8, 1.2, { ...pane, nv: 1 })] }, skin, skip: 'ew', glow: 0 }); P.s.box(-.8, .8, 2.6, 2.75, 0, .3, WHITE, { skip: 'n' });
  slabRoof(k, [-9, H.x0], [-3.9, -.3], 2.75, 2.85, .2, { hex: WHITE });
}
// ---- garden on both sides of the gravel drive -----------------------------------------------------------------------------------------------------------------------------------
for (const [x, z, r, h] of [[5.4, 6.7, .8, .75], [6.9, 7.2, .95, .8], [8.6, 6.9, .8, .7], [10.2, 7.3, .9, .85], [11.8, 6.6, .85, .8], [13.3, 5.2, .9, .9], [13.4, 3, .8, .7], [13.3, .8, .9, .85], [-10.3, 1.1, .7, .7], [-12.4, 1.2, .8, .75]]) shrub(k, x, z, .02, r, { h, hex: '#4c7038', seed: 9 + Math.round(x * 3) });
ballTree(k, 4, 6, 0, 2.7, .95, { rings: [4, 3, 3], seed: 4 }); ballTree(k, -3.1, 5.9, 0, 2.3, .85, { rings: [4, 3], seed: 9 }); ballTree(k, 13.6, -2.4, 0, 2.6, 1.1, { rings: [4, 3], seed: 2 });
boulders(k, [[4.6, 8.1, 0], [8.8, 8.3, 0], [13.6, 7.6, 0]], { h: .28, size: .8 }); addKoreanPine(k.b, { x: 13.6, z: -5.8, y: -.3, scale: 1.45, seed: 12, detail: 'low' }); board(k, -7.2, 6.6, 0, .2);

await publish(k, {
  id: 'goheung-sorokdo-directors-residence', name: '고흥 구 소록도갱생원 원장 관사', en: 'Former Director\'s Residence, Sorokdo, Goheung', gu: '고흥', enGu: 'Goheung', lat: 34.514936, lon: 127.13239, ry: -2.4412, town: false,
  yard: { level: 24.2, outline: [[-14.6, -6.6], [13.6, -6.6], [13.6, 7], [-14.6, 7]], edge: .5, reach: 7 },
  footprint: [[-15, -7], [14.6, -7], [14.6, 8], [4, 8.4], [3.2, 7.2], [-8, 7.2], [-15, 2.2]],
  coll: [[H.x0, H.x1, H.z0, H.z1, 4.8], [-14.4, -8.9, -6.3, -.1, 7], [-8.9, H.x0, -3.6, -.6, 3], [4.6, 10.2, H.z0 - 1.8, H.z0, 3.4], [-1.35, 2.7, H.z1, H.z1 + 2.2, .22], [-.4, 1.6, H.z1, H.z1 + .5, FL], [-7.2, 3.2, H.z0 - 2.2, H.z0, .2]],
  code: '79/0000750000000/36',
  documented: 'residence of 1934 of the director who commanded the hospital, on a rise with a view of the sea: a house of one storey and a guest house of two storeys joined by a passage; 388.3 m2 with its annexes. Its comfort stood in sharp contrast to the hardship of the patients. Red brick, white hoods and gable boards, the white porch, dark framed windows, the many sided bay with its white band, low tiled roofs and the clipped garden by the gravel drive follow the official photographs.',
  estimated: 'the mapped outline of 219 m2 gives position, heading and size, and is read as house and guest house; the separate annexes are not mapped and left out. Where the bay sits on the side of the sea, the heights, the rear and the guest house are read from two photographs or assumed. The fireplace and the interior are not shown.',
});
