// Wondong Cathedral, Wonju (1954). Long hall of washed terrazzo render scored like stone, a buttressed tower in the
// middle of the front that ends in a small dome, blue grey doors under a coloured fan light, a garden along the right side.
//   node scripts/regional-landmarks/heritage/churches-east/wonju-wondong-cathedral.mjs
import { lathe } from '../../../lib/modern-kit.mjs';
import { finish, source } from './parts-finish.mjs';
import { addKoreanPine } from '../../../lib/heritage-park-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { block, belt, box, buttress, coping, cornice, disc, joints, pierce, round_, sides, surround } from './parts-walls.mjs';
import { fan, glaze, leaves, louvres, plaque, sill } from './parts-openings.mjs';
import { cross, gable } from './parts-roofs.mjs';
import { boulders, clipped, shrub, statue, terrace, flight } from './parts-yard.mjs';

const k = new Kit({ seed: 139, rough: .9 }), W = '#c9c0ae', T = '#d6cebe', LO = '#a89f8e', J = '#978e7d', ROOF = '#858b90', BLUE = '#a9b9cd';
const X = 6.7, Z0 = -17.7, ZF = 14.6, eave = 6.5, ridge = 10.1, y0 = .4, N = 9, step = (ZF - Z0) / N, tone = { frame: '#5a4a3f', glass: '#3a4247' };
const yAt = x => ridge - .25 - Math.abs(x) * (ridge - eave) / (X + .45);

// ---- long walls: nine bays, arched windows between flat piers -------------------------------------------------------
for (const s of [1, -1]) {
  const f = k.at(s * X, (Z0 + ZF) / 2, s * Math.PI / 2), h = (ZF - Z0) / 2, U = Array.from({ length: N }, (_, i) => -h + step * (i + .5)), A = U.map(u => round_(u, 1.75, 1.15, 2.75)), door = s > 0 ? 6 : -1;
  if (door >= 0) A[door] = round_(U[door], y0, 1.5, 3.2);
  const P = [[-h, -3.5], [h, -3.5], [h, eave], [-h, eave]]; pierce(f, P, A, W, { t: .38 });
  joints(f, P, A.map((p, i) => (i === door ? round_(U[i], y0 - .2, 2, 3.65) : round_(U[i], 1.6, 1.5, 3.1))), { h: .56, w: 1.18, y0: 1, y1: 5.7, hex: J, upright: false });
  A.forEach((p, i) => { surround(f, p, .17, .07, T); if (i === door) { leaves(f, U[i], y0, 1.5, 2.4, { hex: BLUE, d: .34, panels: [[.08, .45, 'x'], [.52, .92, 'grid']] }); fan(f, p, y0 + 2.42, { d: .34, spokes: 3, glass: '#7b5a50' }); flight(f.at(U[i], 0), -1, 1, 0, y0, -.8, { hex: '#b0a999' }); return; }
    glaze(f, p, { ...tone, nv: 2, nh: 4, lit: i % 3 === 0, glass: i % 3 ? tone.glass : '#6b4f42' }); sill(f, U[i], 1.75, 1.55, T); });
  for (let i = 0; i <= N; i++) { const u = -h + step * i, e = i === 0 || i === N; f.box(u - (e ? .5 : .26), u + (e ? .5 : .26), -1, 5.75, 0, e ? .3 : .2, T, { skip: 'nb' }); if (!e && i % 3 === 0) f.box(u + .32, u + .42, .1, 5.9, .04, .14, '#6b6f70', { skip: 'nb' }); }
  f.box(-h, h, -3.5, .95, 0, .13, LO, { skip: 'nb' }); cornice(f, -h, h, [[5.7, 5.95, .2], [5.95, 6.2, .32], [6.2, 6.5, .45]], T, { ends: '' });
}
gable(k, { X: X + .62, z0: Z0 - .3, z1: ZF - .35, eave: eave + .02, ridge: ridge + .12, hex: ROOF, seam: '#949a9f', pitch: .85, soffit: '#b5ad9d', fascia: '#6c7175' });
// Rear gable. No photograph shows it: two plain windows and a round one are estimated.
{ const f = k.at(0, Z0, Math.PI), A = [round_(-3.4, 2, 1.1, 2.6), round_(3.4, 2, 1.1, 2.6), disc(0, 6.6, .6)], P = [[-X, -3.5], [X, -3.5], [X, eave], [0, ridge], [-X, eave]]; pierce(f, P, A, W); joints(f, P, A, { h: .56, hex: J, upright: false, y0: 1 }); A.forEach((p, i) => { surround(f, p, .16, .06, T, { closed: i === 2 }); glaze(f, p, tone); }); f.box(-X, X, -3.5, .95, 0, .13, LO, { skip: 'nb' }); }
// ---- front of the hall on both sides of the tower -------------------------------------------------------------------
{
  const f = k.at(0, ZF), sm = [-1, 1].map(s => s * 4.95), A = [...sm.map(u => round_(u, y0, 1.35, 2.95)), ...sm.map(u => round_(u, 4.75, .8, 1.35))], P = [[-X, -3.5], [X, -3.5], [X, yAt(X)], [0, ridge - .2], [-X, yAt(X)]];
  pierce(f, P, A, W, { t: .4 }); joints(f, P, [...sm.map(u => round_(u, -1, 1.95, 4.75)), ...sm.map(u => round_(u, 4.5, 1.15, 1.8))], { h: .56, w: 1.05, y0: 1, hex: J });
  sm.forEach((u, i) => { surround(f, A[i], .3, .1, T); leaves(f, u, y0, 1.35, 2.15, { n: 1, hex: '#5d4a3b', d: .36, panels: [[.06, .55, 'panel'], [.6, .95, 'panel']], handle: '#8e8a80' }); fan(f, A[i], y0 + 2.2, { d: .36, spokes: 3, ring: 0, glass: '#6a5a4c', frame: '#5d4a3b' }); surround(f, A[i + 2], .16, .07, T); glaze(f, A[i + 2], { ...tone, nh: 3 }); sill(f, u, 4.75, 1.2, T); });
  for (const s of [-1, 1]) { const b = f.at(0, 0); buttress(b, s * (X - .15), .95, [[-3, 3.4, .75], [3.4, 5.6, .42]], W, { slope: .5, cap: T }); f.box(s * (X - .15) - .62, s * (X - .15) + .62, 6.05, 6.55, -.1, .62, T, { skip: 'n' }); f.box(s * (X - .15) - .5, s * (X - .15) + .5, 5.75, 6.05, 0, .45, T, { skip: 'nt' }); }
  for (const s of [-1, 1]) { const L = [[-X - .5, 6.55], [-2.6, yAt(2.6) + .25]]; coping(f, s < 0 ? L : L.map(([x, y]) => [-x, y]).reverse(), .26, -.45, .32, T); }
}
// ---- tower: door stage, window stage, round window stage, belfry, drum and dome --------------------------------------
{
  const zc = 15.25, w = 2.6, zz = [zc - w, zc + w], S = [[-3.5, 8.7], [8.7, 13.2], [13.2, 16.5]], H = [round_(0, y0, 2.35, 3.75), round_(0, 9.75, .95, 2.35), disc(0, 14.8, .62, 18)];
  const at = [{ s: [H[0]] }, { s: [H[1]], e: [H[1]], w: [H[1]] }, { s: [H[2]], e: [H[2]], w: [H[2]], n: [H[2]] }], F = S.map((y, i) => { const v = w - i * .12; return block(k, [-v, v], [zc - v, zc + v], y, W, { holes: at[i], t: i ? .35 : .55, topHex: T }); });
  const keep = [[round_(0, -1, 3.5, 5.85), box(0, 6.6, 2.35, 1.25)], [round_(0, 9.4, 1.5, 3.1)], [disc(0, 14.8, .95, 14)]];
  F.forEach((G, i) => { for (const n of 'sew') joints(G[n], box(0, S[i][0], G[n].half * 2, S[i][1] - S[i][0]), i || n === 's' ? keep[i] : [], { h: .56, w: 1.1, y0: i ? S[i][0] : 1, hex: J, upright: n === 's' }); });
  const f = F[0].s; surround(f, H[0], .32, .04, W); surround(f, round_(0, y0, 2.95, 4.05), .26, .16, T); fan(f, H[0], y0 + 2.45, { d: .5, spokes: 5, glass: '#94553d', frame: BLUE });
  leaves(f, 0, y0, 2.35, 2.42, { hex: BLUE, d: .5, panels: [[.08, .46, 'x'], [.53, .93, 'grid']], glass: '#23282c', handle: '#a8794a', stile: .13 }); plaque(f, 0, 6.75, 2, .95, '#c4bba8', { d: .05, rim: T });
  for (const n of 'sew') { surround(F[1][n], H[1], .2, .09, T); glaze(F[1][n], H[1], { ...tone, nv: 2, nh: 4, frame: '#d7d9d6', glass: '#76838c' }); sill(F[1][n], 0, 9.75, 1.6, T, { h: .16 }); F[1][n].box(-.3, .3, 9.35, 9.6, 0, .12, T, { skip: 'n' }); }
  for (const n of 'sewn') { surround(F[2][n], H[2], .2, .1, T, { closed: true }); louvres(F[2][n], H[2], { hex: '#6d6a62' }); }
  // Slabs at the corners, drawn back twice on the way up.
  for (const [g, h] of sides(k, w, w, 0, zc)) for (const s of [-1, 1]) buttress(g, s * (h - .42), .92, [[-3.5, 8.3, .62], [8.3, 12.7, .36], [12.7, 15.9, .12]], W, { slope: .55, cap: T });
  belt(k, [-w, w], zz, [[8.6, 8.76, .12], [8.76, 8.95, .24]], T); belt(k, [-w + .12, w - .12], [zz[0] + .12, zz[1] - .12], [[13.05, 13.2, .1], [13.2, 13.36, .2]], T);
  belt(k, [-w + .24, w - .24], [zz[0] + .24, zz[1] - .24], [[16, 16.2, .12], [16.2, 16.45, .3], [16.45, 16.75, .46]], T);
  for (const [g, h] of sides(k, w - .24, w - .24, 0, zc)) for (let i = 0; i < 11; i++) { const u = -h + 2 * h * (i + .5) / 11; g.box(u - .09, u + .09, 16.02, 16.2, .1, .28, T, { skip: 'nbt' }); }
  const v = 2.08, B = round_(0, 17.3, .8, 1.25), G = block(k, [-v, v], [zc - v, zc + v], [16.75, 19.3], W, { holes: { s: [B], e: [B], w: [B], n: [B] } });
  for (const g of Object.values(G)) { louvres(g, B, { hex: '#5f5d56' }); surround(g, B, .15, .07, T); joints(g, box(0, 16.75, v * 2, 2.5), [round_(0, 17, 1.15, 1.8)], { h: .56, w: 1.1, y0: 16.75, hex: J }); }
  belt(k, [-v, v], [zc - v, zc + v], [[19, 19.15, .12], [19.15, 19.4, .3]], T);
  lathe(k.b, 0, zc, [[1.85, 19.4], [1.85, 20.05], [2, 20.1], [2, 20.28], [1.78, 20.34], [1.68, 20.9], [1.38, 21.45], [.9, 21.85], [.35, 22.05], [.3, 22.12], [.3, 22.45], [.4, 22.5], [.12, 22.75], [0, 22.8]], (b) => (b === 0 ? W : b < 4 ? T : b < 9 ? '#b9b4a8' : T), { sides: 20 });
  cross(k, 0, zc, 22.75, 1.15, '#5a5c5c');
}
// ---- forecourt and garden -------------------------------------------------------------------------------------------
terrace(k, [[-6.2, ZF - .5], [-6.2, 20.2], [6.2, 20.2], [6.2, ZF - .5]], y0, { deep: 4, top: '#bdb5a6', side: '#a39b8c' }); flight(k, -6.2, 6.2, 20.2, y0, -.35, { hex: '#c0b8a9', deep: 3 });
{
  const g = k.at(X + 4.2, -1.5), n = 14, r = i => { const a = i / n * 2 * Math.PI; return [2.7 * Math.cos(a), 6.2 * Math.sin(a), -.35]; }; boulders(g, Array.from({ length: n + 1 }, (_, i) => r(n - i)), { h: .35, size: .95 });
  k.poly(Array.from({ length: n }, (_, i) => r(n - i)).map(([x, z]) => [x + X + 4.2, .1, z - 1.5]), '#6d7a48');
  statue(g, -.6, 0, .1, { h: 1.35, base: .7, w: .7 }); for (const z of [-.95, .95]) { g.cyl(-1.1, z, -.2, 2.4, .13, .1, 5, '#5a4636'); shrub(g, -1.1, z * 1.05, 1.1, .62, { h: 1.3, seed: 21 + z }); } shrub(g, -1.1, 0, 2.5, 1.15, { h: .85, seed: 24 });
  clipped(g, -.9, 3.6, .1, 3.2, { seed: 5, pads: 4 }); clipped(g, -.8, -3.1, .1, 3, { seed: 8, pads: 4 }); for (let i = 0; i < 9; i++) shrub(g, 1.2 + .5 * Math.cos(i * 2), -4.6 + i * 1.15, .05, .42, { h: .3, seed: 60 + i, hex: i % 3 ? '#4d6b3d' : '#a8566a' });
  addKoreanPine(k.b, { x: X + 4, y: -.1, z: -10.6, scale: .85, seed: 12, detail: 'low' });
}
await finish(k, {
  id: 'wonju-wondong-cathedral', name: '원주 원동성당', en: 'Wondong Cathedral, Wonju', gu: '원주', enGu: 'Wonju', lat: 37.345458, lon: 127.952754, ry: .564, near: 1700, night: .9,
  footprint: [[-7.7, -18.2], [7.7, -18.2], [7.7, -11], [13.6, -11], [13.6, 5], [7.7, 5], [7.7, 21.5], [-7.7, 21.5]], coll: [[-X, X, Z0, ZF, 9], [-3.1, 3.1, ZF, 18.45, 19], [X + 1.5, X + 6.9, -7.7, 4.7, .9]],
  notes: source(139, '79/0001390000000/32') + ': rebuilt in 1954, long rectangular hall, bell tower in the middle of the front with a domed top, walls of washed artificial stone with scored joints. Plan 15 x 36 m from the regional map. Doors, windows, tower stages, garden and statue follow the official photographs, the heights are read off them with the door as scale. The number of side bays, the rear wall and the side door are estimated.',
});
