// Old Aeyangwon Church (1928) of the leprosy hospital: a two storey hall of squared granite with broad pointed windows, a flat
// roofed side block with a concrete porch, and on the north-east corner a tall tower with a shingled spire and four pinnacles.
//   node scripts/regional-landmarks/heritage/stations/yeosu-old-aeyangwon-church.mjs
import { addKoreanPine } from '../../../lib/heritage-park-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { block as body, box, cornice, disc, near, pointed, rubble, surround } from '../churches-east/parts-walls.mjs';
import { fan, glaze, leaves, louvres } from '../churches-east/parts-openings.mjs';
import { cross, gable, spire } from '../churches-east/parts-roofs.mjs';
import { clipped, handrail, shrub, terrace } from '../churches-east/parts-yard.mjs';
import { cap } from '../churches2/parts-tower.mjs';
import { fanUnit } from '../industry/parts-cladding.mjs';
import { block, publish, range } from './parts-site.mjs';

const k = new Kit({ seed: 32, rough: .94 }), { PI } = Math;
// Long side with the tower at +z, north end at +x. Hall x -18..17.6, z -7.6..2.4.
const HX = [-18, 17.6], HZ = [-7.6, 2.4], EAVE = 7.7, RISE = 1.35, BX = [-15.6, -9.2], BZ = [2.4, 7.4], BH = 6.9, T = { x: 15.6, X: 2.15, z: 2.75, Z: 2.15, h: 16.4 };
const TONES = ['#a7a398', '#98948a', '#b4b0a5', '#8b877e', '#9f9b8e'], LIGHT = ['#b6b2a6', '#a5a196', '#c0bcb0', '#999589'], MORTAR = '#c3bfb3', CONCRETE = '#c6c4ba', WHITE = '#e6e6e0', RED = '#6b4338', GLASS = '#33302f';

terrace(k, [[-18.8, -8.4], [-18.8, 11.5], [18.6, 11.5], [18.6, -8.4]], .05, { deep: 3.5, top: '#a9a69d', side: '#8a867b', rim: '#b5b2a8' });
const mid = h => (h[0][0] + h[1][0]) / 2, stones = (f, P, H, o = {}) => rubble(f, P, H, { tones: TONES, h: .6, w: 1.12, d: .06, gap: .03, y0: 0, ...o });
// Narrow sash with a stone lintel; broad pointed window with a green fan light, stones set round its arch.
const narrow = (f, H, lit = 3) => H.forEach((h, i) => { const on = i % lit === 1; glaze(f, h, { frame: '#cfcabd', glass: on ? '#a38f6c' : GLASS, nv: 2, nh: 2, d: .24, lit: on, bar: .055, edge: .08 }); f.box(mid(h) - .62, mid(h) + .62, h[0][1] - .16, h[0][1], 0, .12, CONCRETE, { skip: 'n' }); });
const broad = (f, H, sp, lit) => H.forEach((h, i) => { glaze(f, h, { frame: WHITE, glass: RED, nv: 4, nh: 1, rows: [.33], d: .26, bar: .07, edge: .1, lit: i % 2 === lit }); fan(f, h, sp, { d: .24, glass: '#7fae9d', frame: WHITE, spokes: 3, lit: i % 2 !== lit, ring: 0 }); surround(f, h, .3, .09, '#a39f93'); f.box(mid(h) - 1.45, mid(h) + 1.45, h[0][1] - .18, h[0][1], 0, .14, CONCRETE, { skip: 'n' }); });
const wide = u => pointed(u, 3.75, 2.55, 2.95, { k: .8 }), SP = 5.05;

// ---- hall: five broad windows a side, sashes and doors below, low gables with a coping ----------------------------------------------------------
{
  const XM = (HX[0] + HX[1]) / 2, HALF = (HX[1] - HX[0]) / 2, UF = [-7, -3.4, .2, 3.8, 7.4, 11].map(u => u - XM), front = UF.map(wide), low = [-3.4, .2, 3.8, 7.4, 11].map(u => box(u - XM, .95, 1.05, 1.9)), D = box(-7.6 - XM, .1, 1.35, 2.35), back = [-14.5, -10.2, -5.9, -1.6, 2.7, 7, 11.3].map(wide), blow = [-14.5, -10.2, -1.6, 2.7, 7, 11.3].map(u => box(u, .95, 1.05, 1.9)), bd = box(-5.9, .1, 1.3, 2.3);
  const end = [-2.6, 0, 2.6].flatMap(u => [box(u, 4.1, .85, 2.35), box(u, 1, .85, 1.7)]), F = body(k, HX, HZ, [-3, EAVE], MORTAR, { holes: { s: [...front, ...low, D], n: [...back, ...blow, bd], e: end, w: end }, t: .4, top: false });
  for (const [s, H] of Object.entries({ s: [...front, ...low, D], n: [...back, ...blow, bd], e: end, w: end })) {
    const f = F[s], h = f.half; stones(f, box(0, 0, 2 * h, EAVE), H, s === 'n' ? { h: .75, w: 1.8 } : {});
    if (near(h, 5)) { f.poly([[-h, EAVE, 0], [h, EAVE, 0], [0, EAVE + RISE, 0]], MORTAR); stones(f, [[-h, EAVE], [h, EAVE], [0, EAVE + RISE]], [], { y0: EAVE }); narrow(f, H, 4); for (const m of [-1, 1]) f.beam([0, EAVE + RISE + .15, -.12], [m * (h + .3), EAVE + .12, -.12], .5, .3, CONCRETE, { ends: 'q' }); }
    else { broad(f, s === 's' ? front : back, SP, s === 's' ? 0 : 1); narrow(f, s === 's' ? low : blow); cornice(f, -h, h, [[EAVE - .5, EAVE - .32, .08], [EAVE - .32, EAVE, .34]], CONCRETE, { ends: '' }); f.box(-h, h, 3.28, 3.4, 0, .05, '#a9a599', { skip: 'n' }); }
  }
  const d = { d: .28, n: 1, hex: '#d9d6cb', panels: [[.04, .44, 'glass'], [.5, .96, 'glass']], glass: '#4a2f2a' }; leaves(F.s, mid(D), .1, 1.35, 2.35, d); surround(F.s, D, .14, .06, '#cfccc1'); leaves(F.n, -5.9, .1, 1.3, 2.3, { ...d, n: 2 });
  gable(k.at(XM, -2.6, PI / 2), { X: 5.3, z0: -HALF + .1, z1: HALF - .1, eave: EAVE + .02, ridge: EAVE + RISE, hex: '#7d8586', seam: '#6c7475', pitch: 1.5, rise: .035, t: .1, soffit: CONCRETE, fascia: CONCRETE });
  range(9, i => { const u = -13 + i * 3.1; if (i % 4 === 2) F.n.box(u + 1.9, u + 2, .1, EAVE - .5, .06, .16, '#b8b6ac', { skip: 'nb' }); });
}
// ---- flat roofed side block and the concrete porch in the corner -------------------------------------------------------------------------------------
{
  const w = [-1.35, 1.1].flatMap(u => [box(u, 1.05, .85, 2.05), box(u, 4.15, .85, 1.95)]), e = [box(.3, 4.15, .75, 1.95)], F = body(k, BX, BZ, [-3, BH], MORTAR, { holes: { s: w, e, w: [box(0, 1.05, .85, 2.05), box(0, 4.15, .85, 1.95)] }, skip: 'n', topHex: '#8f8d86', t: .32 });
  stones(F.s, box(0, 0, 2 * F.s.half, BH), w, { h: .52, w: .84 }); stones(F.e, box(0, 0, 5, BH), e, { h: .52, w: .84 }); const g = [box(0, 1.05, .85, 2.05), box(0, 4.15, .85, 1.95)]; stones(F.w, box(0, 0, 5, BH), g, { h: .52, w: .84 }); narrow(F.s, w); narrow(F.e, e); narrow(F.w, g);
  for (const f of [F.s, F.e, F.w]) f.box(-f.half - .02, f.half + .02, BH, BH + .14, -.3, .05, '#8e8b80', { skip: 'b' });
  const x0 = BX[1], x1 = x0 + 5.2, z1 = 6.6; k.box(x0, x1, 3.05, 3.5, 2.4, z1, CONCRETE, { skip: 'nw' }); k.poly([[x0, 3.049, 2.4], [x1, 3.049, 2.4], [x1, 3.049, z1], [x0, 3.049, z1]], '#b0aca0'); k.box(x1 - .55, x1 - .2, -1, 3.05, z1 - .55, z1 - .2, '#cbc8bd', { skip: 'b' }); k.box(x0, x1, -1, .1, 2.4, z1, '#b3b0a6', { skip: 'b' });
  k.box(x0 + .02, x0 + .1, .1, 3.05, 4.6, 4.7, '#8d8b84', { skip: 'b' }); k.box(-7.4, -7.1, 3.02, 3.05, 4.2, 4.5, '#efe3bf', { bucket: 2, skip: 't' }); handrail(k, [[x1 + .5, .05, 7.1], [x1 + 4.4, .05, 7.1]], { h: .95, hex: '#d5d6d2', step: 1.9 }); fanUnit(k, x1 + 3.6, 2.9, { w: 1, h: .85 });
}
// ---- tower: door storey, pointed windows, round openings, scalloped parapet, spire --------------------------------------------------------------------------
{
  const { x, X, z, Z, h } = T, xs = [x - X, x + X], zs = [z - Z, z + Z], WIN = pointed(0, 5, 1.45, 2.15, { k: .75 }), EYE = disc(0, 12.6, .5, 14), F = body(k, xs, zs, [-3, h], MORTAR, { holes: { s: [WIN, EYE], e: [WIN, EYE], n: [EYE], w: [EYE] }, t: .4, topHex: '#8f8d86' });
  for (const s of 'senw') {
    const f = F[s], low = s === 'n' || s === 'w' ? EAVE - .6 : 0, H = low ? [EYE] : [WIN, EYE]; stones(f, box(0, low, 2 * X, h - low), H, { tones: LIGHT, h: .55, w: .95, y0: low });
    louvres(f, EYE, { hex: '#6d6f6c', d: .3, step: .2 }); surround(f, EYE, .16, .08, '#a8a498', { closed: true }); if (low) continue;
    glaze(f, WIN, { frame: WHITE, glass: '#4b3a35', nv: 3, nh: 2, rows: [.55], d: .28, lit: s === 's', bar: .06 }); surround(f, WIN, .22, .08, '#a8a498'); f.box(-.9, .9, 4.84, 5, 0, .13, CONCRETE, { skip: 'n' });
  }
  cap(k, xs, zs, 7.35, [[.22, .1]], '#a8a498'); cap(k, xs, zs, 10.7, [[.2, .09]], '#a8a498'); const y = cap(k, xs, zs, h - .25, [[.22, .12], [.16, .22]], WHITE);
  for (const f of Object.values(F)) { // parapet: high at the corners, one wave in the middle
    const W = X + .2, top = u => y + .5 + .42 * Math.abs(u / W) ** 3 + .3 * Math.max(0, 1 - Math.abs(u) / .75) ** .6, us = Array.from({ length: 13 }, (_, i) => -W + 2 * W * i / 12);
    for (let i = 0; i < 12; i++) { const [a, b] = [us[i], us[i + 1]]; f.poly([[a, y, .2], [b, y, .2], [b, top(b), .2], [a, top(a), .2]], WHITE); f.poly([[b, y, -.05], [a, y, -.05], [a, top(a), -.05], [b, top(b), -.05]], '#cfcfc8'); f.poly([[a, top(a), .2], [b, top(b), .2], [b, top(b), -.05], [a, top(a), -.05]], WHITE); }
  }
  for (const a of [-1, 1]) for (const c of [-1, 1]) { const px = x + a * (X - .02), pz = z + c * (Z - .02); k.box(px - .2, px + .2, y, y + 1.05, pz - .2, pz + .2, WHITE, { skip: 'b' }); spire(k, px, pz, y + 1.05, 1.7, .17, { n: 6, hex: '#46403c' }); }
  k.cyl(x, z, y, y + .7, 1.75, 1.72, 8, '#5a5049'); spire(k, x, z, y + .65, 11.6, 1.62, { n: 8, hex: '#5a4b42', flare: 1.1, bands: 11 }); const top = y + 12.1; k.cyl(x, z, top - .3, top + .15, .16, .1, 6, '#cfd1cf'); cross(k, x, z, top, 2.1, '#d9dbd9', { t: .06 });
}
// ---- white entrance porch in front of the tower, its slab running on along the north end ------------------------------------------------------------------------
{
  const z0 = T.z + T.Z, z1 = 8, x0 = 13, x1 = 18.2, f = k.at((x0 + x1) / 2, z1), w = (x1 - x0) / 2, V = box(-1.2, 1.25, 1.35, .75), D = box(.85, .1, .95, 2.15);
  const F = body(k, [x0, x1], [z0, z1], [-2, 2.75], WHITE, { holes: { s: [V, D] }, skip: 'n', t: .18 }); glaze(F.s, V, { frame: '#8f8f8a', nv: 2, nh: 1, d: .12, lit: true, glass: '#8d8468' }); leaves(F.s, .85, .1, .95, 2.15, { d: .12, n: 1, hex: '#8d8a83', panels: [[.05, .45, 'panel'], [.5, .95, 'glass']] });
  F.w.box(-1, 1, 1.35, 2.1, 0, .03, '#4b5355', { skip: 'n' }); k.box(x0 - .25, x1 + .4, 2.75, 3.4, z0, z1 + .4, CONCRETE, { skip: '' }); f.box(-w - .1, w + .1, .05, .3, 0, .04, '#b9bcc4', { skip: 'n' });
  // sloping slab and side wall towards the west, over the ramp to the north door
  const S = [[z0, 3.4, 2.8], [-3.6, 2.15, 1.75]], a = 17.65, b = 18.55; k.poly([[a, S[0][1], S[0][0]], [b, S[0][1], S[0][0]], [b, S[1][1], S[1][0]], [a, S[1][1], S[1][0]]], CONCRETE); k.poly([[b, S[0][2], S[0][0]], [b, S[1][2], S[1][0]], [b, S[1][1], S[1][0]], [b, S[0][1], S[0][0]]], '#d3d1c8'); k.poly([[a, S[1][2], S[1][0]], [b, S[1][2], S[1][0]], [b, S[0][2], S[0][0]], [a, S[0][2], S[0][0]]], '#a5a298'); k.poly([[b, S[1][2], S[1][0]], [a, S[1][2], S[1][0]], [a, S[1][1], S[1][0]], [b, S[1][1], S[1][0]]], CONCRETE);
  k.box(b - .16, b, -2, .95, -3.6, z0, '#8f8d86', { skip: 'b' }); for (const z of [-3.5, -.8, 2]) k.box(b - .16, b, .95, 2.75 - (z0 - z) * .12, z - .08, z + .08, CONCRETE, { skip: 'bt' });
}
// ---- trees -----------------------------------------------------------------------------------------------------------------------------------------------------------
addKoreanPine(k.b, { x: -4.6, z: 10.2, y: 0, scale: 1.15, seed: 21, detail: 'low' }); addKoreanPine(k.b, { x: 4.4, z: 10.4, y: 0, scale: 1.25, seed: 33, detail: 'low' }); addKoreanPine(k.b, { x: -17.2, z: 9.6, y: 0, scale: 1.2, seed: 8, detail: 'low' });
clipped(k, 9.6, 9.8, .05, 2.6, { pads: 3, r: 1, seed: 4 }); for (const [x, z, r] of [[7, 4.2, .6], [8.4, 4.1, .5], [10.6, 4.3, .65], [2.2, 4, .5]]) shrub(k, x, z, .05, r, { h: r * .8, seed: 40 + (x | 0) });

await publish(k, {
  id: 'yeosu-old-aeyangwon-church', name: '여수 구 애양원교회', en: 'Old Aeyangwon Church', gu: '여수', enGu: 'Yeosu', lat: 34.839976, lon: 127.629559, ry: 1.582, town: false, near: 1700,
  yard: { level: 25, outline: [[-18.8, -8.4], [18.6, -8.4], [18.6, 11.5], [-18.8, 11.5]], edge: 5, reach: 24 },
  footprint: [[-18.9, -8.4], [18.6, -8.4], [18.6, 11.5], [-18.9, 11.5]],
  coll: [[...HX, ...HZ, EAVE + .6], [...BX, ...BZ, BH], block(T.X, T.Z, T.h + 1, T.x, T.z), [12.9, 18.4, 4.9, 8.2, 3.4], [18.35, 18.6, -3.6, 4.9, 2], block(.22, .22, 3, BX[1] + 4.82, 6.22), [-18.8, 18.6, -8.4, 11.5, .05]],
  code: '79/0000320000000/36',
  documented: 'masonry church of 1928, two storeys, 602 m2, built by western missionaries. The squared granite walls, broad pointed windows with green fan lights, the flat roofed side block with the concrete porch, the corner tower with round openings, white scalloped parapet, pinnacles and dark spire, and the white entrance porch follow the two official photographs.',
  estimated: 'length, depth and heading come from the mapped outline of 36 x 15.5 m. The photographs do not say which way the tower stands: north-east, towards the road, is concluded from the outline, the road and the light. The west side and south end, all heights (tower 17 m, top of the cross 31 m) and the covered ramp along the north end are assumed or read by eye.',
});
