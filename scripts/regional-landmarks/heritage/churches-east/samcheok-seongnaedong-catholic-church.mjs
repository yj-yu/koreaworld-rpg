// Seongnae-dong Catholic Church, Samcheok (1957). Brown roughcast between white piers and mouldings, a square tower with
// a pierced parapet, side pavilions under stepped pediments with a cross, red brown shutters in every arched window.
//   node scripts/regional-landmarks/heritage/churches-east/samcheok-seongnaedong-catholic-church.mjs
import { finish, source } from './parts-finish.mjs';
import { addKoreanPine } from '../../../lib/heritage-park-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { block, belt, box, coping, cornice, disc, fill, pierce, round_, sides, surround } from './parts-walls.mjs';
import { fan, glaze, leaves, louvres, sill } from './parts-openings.mjs';
import { cross, gable, slope } from './parts-roofs.mjs';
import { board, flight, shrub, terrace } from './parts-yard.mjs';

const k = new Kit({ seed: 141, rough: .95 }), W = '#94866f', T = '#eceae4', BASE = '#98a0a6', RED = '#8a4530', ROOF = '#75564c';
const cx = 1.2, h = 5, zb = -4.6, zf = 17.4, eave = 5.3, ridge = 8.3, tone = { frame: '#93492f', glass: '#5a3226', edge: .06 };
const EAVE = [[eave - .75, eave - .55, .1], [eave - .55, eave - .3, .22], [eave - .3, eave, .36]];

// Arched window with its white frame and sill, on a frame f at u.
const arched = (f, u, { w = 1.05, y = 1.75, hh = 2.45, lit = false } = {}) => { const p = round_(u, y, w, hh); surround(f, p, .2, .08, T); glaze(f, p, { ...tone, nv: 2, nh: 5, lit, glass: lit ? '#8a5a3c' : tone.glass }); sill(f, u, y, w + .55, T, { h: .16, out: .16 }); };
const ringed = (f, u, y, r, ry = r) => { const p = disc(u, y, r, 16, ry); surround(f, p, .17, .08, T, { closed: true }); glaze(f, p, { ...tone, nh: 4, nv: 3, edge: 0 }); };
const plinth = (f, a, b, d = .12) => f.box(a, b, -4, .95, 0, d, BASE, { skip: 'nb' });
const pier = (f, u, w, top, d = .2) => { f.box(u - w / 2, u + w / 2, -1, top, 0, d, T, { skip: 'nb', amt: .02 }); f.box(u - w / 2 - .04, u + w / 2 + .04, -1, 1, 0, d + .06, BASE, { skip: 'nb' }); f.box(u - w / 2 - .05, u + w / 2 + .05, top * .74, top * .74 + .12, d, d + .07, T, { skip: 'n' }); };

// ---- nave ------------------------------------------------------------------------------------------------------------
for (const s of [1, -1]) {
  const f = k.at(cx + s * h, (zb + zf) / 2, s * Math.PI / 2), H = (zf - zb) / 2, z = v => -s * (v - (zb + zf) / 2), at = s > 0 ? [15.4, 12.2, 9, 5.8, 2.6, -.6, -3.6] : [15.6, 12.7, 3.9, 1.2, -2.4], A = at.map(v => round_(z(v), 1.75, 1.05, 2.45));
  pierce(f, [[-H, -4], [H, -4], [H, eave], [-H, eave]], A, W, { t: .3 }); at.forEach((v, i) => arched(f, z(v), { lit: i % 2 === 0 })); plinth(f, -H, H);
  for (const v of s > 0 ? [13.8, 10.6, 7.4, 4.2, 1, -2.1] : [14.1, 11.15, 2.5, -.5]) pier(f, z(v), .5, eave - .75); pier(f, z(zf) - s * -.35, .9, eave - .75, .28);
  cornice(f, -H, H, EAVE, T, { ends: '' });
}
gable(k.at(cx, 0), { X: h + .5, z0: zb - 4.6, z1: zf - .2, eave: eave + .03, ridge, hex: ROOF, seam: '#866459', pitch: .7, soffit: '#d9d6ce', fascia: '#5f463e' });
{
  const f = k.at(cx, zf), Y = x => ridge - .1 - Math.abs(x) * (ridge - eave) / h, A = [-3.75, 3.75].map(u => round_(u, 1.75, 1.05, 2.45));
  pierce(f, [[-h, -4], [h, -4], [h, Y(h)], [0, Y(0)], [-h, Y(h)]], A, W); for (const u of [-3.75, 3.75]) { arched(f, u, { lit: u < 0 }); pier(f, Math.sign(u) * (h - .35), .9, eave - .75, .28); } plinth(f, -h, h); for (const s of [-1, 1]) cornice(f, s < 0 ? -h : 2.4, s < 0 ? -2.4 : h, EAVE, T, { ends: s < 0 ? 'w' : 'e' });
  coping(f, [[-h - .45, eave], [0, ridge + .05]], .3, -.3, .3, T); coping(f, [[0, ridge + .05], [h + .45, eave]], .3, -.3, .3, T);
}
// ---- pavilions under a stepped pediment ------------------------------------------------------------------------------
// Body from the wall at x = from out to x = to, zc and half width w. win draws what is in the outer face.
function pavilion(s, from, to, zc, w, top, H, win) {
  const l = Math.abs(to - from), g = k.at(to, zc, s * Math.PI / 2), c = g.v(W, .02);
  pierce(g, [[-w, -4], [w, -4], [w, top], [-w, top]], H, W); win(g); plinth(g, -w, w);
  for (const e of [-1, 1]) { const q = k.at((from + to) / 2, zc - e * s * w, e * s > 0 ? Math.PI : 0); q.poly([[-l / 2, -4, 0], [l / 2, -4, 0], [l / 2, top, 0], [-l / 2, top, 0]], c); plinth(q, -l / 2, l / 2); cornice(q, -l / 2, l / 2, [[top - .5, top - .3, .12], [top - .3, top, .26]], T, { ends: '' }); }
  cornice(g, -w, w, [[top - .5, top - .3, .12], [top - .3, top, .26]], T); for (const e of [-1, 1]) g.box(e * (w + .26) - .1, e * (w + .26) + .1, top - .5, top, -l, .2, T, { skip: 'nb' });
  // Pediment: level shoulders, raking sides, a raised block in the middle with the cross on it.
  const a = w + .16, r = [[-a, top], [-a, top + .42], [-a + .5, top + .42], [-.42, top + 1.5], [.42, top + 1.5], [a - .5, top + .42], [a, top + .42], [a, top]], fc = r.map(([x, y]) => [x, y, .02]);
  g.poly([[-a, top, .02], [a, top, .02], [a, top + .42, .02], [a - .5, top + .42, .02], [.42, top + 1.5, .02], [-.42, top + 1.5, .02], [-a + .5, top + .42, .02], [-a, top + .42, .02]], c); g.poly(fc.map(([x, y]) => [x, y, -.4]), c);
  coping(g, r.slice(1, 4), .24, -.45, .2, T); coping(g, r.slice(4, 7), .24, -.45, .2, T); g.box(-.5, .5, top + 1.42, top + 2.05, -.45, .22, T, { skip: '' }); g.box(-.56, .56, top + 2.05, top + 2.2, -.5, .28, T, { skip: '' }); fill(g, round_(0, top + 1.55, .34, .4), .23, W);
  cross(g, 0, -.12, top + 2.2, 1.05, T, { t: .055, arm: .3, at: .62, clover: true });
  const o = { hex: ROOF, seam: '#866459', pitch: .7, soffit: '#d9d6ce' }, y = top + .25, b = -l - 1.6; slope(g, [[w + .1, y, -.4], [w + .1, y, b], [0, top + 1.5, b], [0, top + 1.5, -.4]], o); slope(g, [[-w - .1, y, b], [-w - .1, y, -.4], [0, top + 1.5, -.4], [0, top + 1.5, b]], o);
}
pavilion(-1, cx - h, -6.9, 8.05, 2.55, 4.75, [-1.15, 1.15].map(u => round_(u, 1.75, 1.05, 2.3)), g => { for (const u of [-1.15, 1.15]) arched(g, u, { hh: 2.3, lit: u > 0 }); pier(g, -2.3, .5, 4.2, .12); pier(g, 2.3, .5, 4.2, .12); });
for (const s of [-1, 1]) pavilion(s, cx + s * h, cx + s * (h + 2.7), -7, 1.95, 4.75, [disc(0, 2.6, .34, 16, .48)], g => { ringed(g, 0, 2.6, .34, .48); fill(g, box(0, .35, .3, .22), .13, '#2a2723'); });
// ---- chancel and low sacristies at the back --------------------------------------------------------------------------
{
  const F = block(k, [cx - h, cx + h], [-13.4, zb], [-4, eave], W, { holes: { n: [disc(0, 3.7, .7, 16)], e: [round_(-.1 + 1.2, 1.75, 1.05, 2.45)], w: [round_(-1.1, 1.75, 1.05, 2.45)] }, skip: 's', top: false });
  ringed(F.n, 0, 3.7, .7); arched(F.e, 1.1); arched(F.w, -1.1); for (const g of [F.e, F.w, F.n]) { plinth(g, -g.half, g.half); cornice(g, -g.half, g.half, EAVE, T, { ends: g === F.n ? 'ew' : '' }); }
  const o = { hex: ROOF, seam: '#866459', pitch: .8, soffit: '#d9d6ce', fascia: '#5f463e' }, y = eave + .03, a = h + .5, q = k.at(cx, 0), b = -13.9, e = zb - 4.5;
  slope(q, [[a, y, e], [a, y, b], [0, ridge, b + 3.4], [0, ridge, e]], o); slope(q, [[-a, y, b], [-a, y, e], [0, ridge, e], [0, ridge, b + 3.4]], o); slope(q, [[a, y, b], [-a, y, b], [0, ridge, b + 3.4], [0, ridge, b + 3.4]], { ...o, pitch: 1.1 });
  for (const s of [-1, 1]) {
    const x = [cx + s * h, cx + s * (h + 4)].sort((p, r) => p - r), side = s < 0 ? 'w' : 'e', G = block(k, x, [-13.6, -8.95], [-4, 3.1], W, { holes: { [side]: [disc(-s * 1.2, 2, .36, 14)], n: [box(0, 1.3, 1.1, 1.2)] }, skip: s < 0 ? 'e' : 'w', topHex: '#8d8a84' });
    ringed(G[side], -s * 1.2, 2, .36); glaze(G.n, box(0, 1.3, 1.1, 1.2), tone); leaves(G[side], s * .9, .35, .95, 2.1, { n: 1, hex: RED, d: -.02 }); for (const g of [G[side], G.n, G.s]) plinth(g, -g.half, g.half, .1); belt(k, x, [-13.6, -8.95], [[3, 3.14, .1], [3.14, 3.34, .22]], T);
  }
}
// ---- tower -----------------------------------------------------------------------------------------------------------
{
  const w = 2.35, zc = 19.2, X = [cx - w, cx + w], Z = [zc - w, zc + w], D = round_(0, .35, 1.75, 3.35), A = round_(0, 10.7, 1.05, 2.5), O = disc(0, 7.7, .52, 18), all = p => ({ s: [p], e: [p], w: [p], n: [p] });
  const sm = round_(0, 1.75, 1.05, 2.45), F = block(k, X, Z, [-4, 5.3], W, { holes: { s: [D], e: [sm], w: [sm] } }), G = block(k, X, Z, [5.3, 9.5], W, { holes: all(O) }), H = block(k, X, Z, [9.5, 14.1], W, { holes: all(A) });
  surround(F.s, D, .24, .12, T); leaves(F.s, 0, .35, 1.75, 2.45, { hex: RED, d: .28, panels: [[.05, .3, 'panel'], [.34, .62, 'panel'], [.66, .95, 'panel']] }); fan(F.s, D, 2.83, { d: .28, spokes: 3, ring: 0, glass: '#7d4a34', frame: RED }); arched(F.e, 0); arched(F.w, 0);
  for (const n of 'senw') { ringed(G[n], 0, 7.7, .52); surround(H[n], A, .2, .09, T); louvres(H[n], A, { hex: RED, back: '#331b14' }); sill(H[n], 0, 10.7, 1.6, T, { h: .16 }); }
  for (const [g, a] of sides(k, w, w, cx, zc)) for (const s of [-1, 1]) for (const [y0, y1, d, wd] of [[-4, .95, .34, 1.1], [.95, 5, .28, 1.02], [5, 9.25, .2, .94], [9.25, 13.6, .12, .84]]) { const e = s * a, i = s * (a - wd); g.box(Math.min(e, i) - (s < 0 ? d : 0), Math.max(e, i) + (s > 0 ? d : 0), y0, y1, 0, d, y0 < 0 ? BASE : T, { skip: 'nb', amt: .015 }); }
  for (const n of 'sew') F[n].box(-1.3, 1.3, -4, .95, 0, .1, BASE, { skip: n === 's' ? 'nbsewt' : 'nb' });
  for (const y of [5.1, 9.3]) belt(k, X, Z, [[y, y + .18, .3], [y + .18, y + .4, .42]], T); belt(k, X, Z, [[13.6, 13.8, .16], [13.8, 14.02, .3], [14.02, 14.25, .46]], T);
  // Pierced parapet: short balusters between a kerb and a rail, solid corner blocks.
  for (const [g, a] of sides(k, w + .12, w + .12, cx, zc)) { g.box(-a, a, 14.25, 14.45, -.26, 0, T, { skip: 'b' }); g.box(-a - .06, a + .06, 15.1, 15.35, -.32, .06, T, { skip: '' }); g.box(-a, -a + .55, 14.45, 15.1, -.3, 0, T, { skip: 'bt' }); g.box(a - .55, a, 14.45, 15.1, -.3, 0, T, { skip: 'bt' }); for (let i = 0; i < 9; i++) { const u = -a + .85 + (2 * a - 1.7) * i / 8; g.box(u - .1, u + .1, 14.45, 15.1, -.22, -.04, T, { skip: 'bt', amt: .01 }); } }
  const R = [cx, 16.35, zc], a = w + .1; for (const [g] of sides(k, 0, 0, cx, zc)) g.poly([[-a, 14.6, a], [a, 14.6, a], [0, R[1], 0]], k.v(ROOF, .06)); k.box(cx - .24, cx + .24, 16, 16.6, zc - .24, zc + .24, T); cross(k, cx, zc, 16.6, 1.75, T, { t: .085, arm: .5, at: .62, clover: true });
  terrace(k, [[cx - 3.4, zc + w - .4], [cx - 3.4, 23.2], [cx + 3.4, 23.2], [cx + 3.4, zc + w - .4]], .35, { deep: 5, top: '#aba69b', side: '#97938a' }); flight(k, cx - 3.4, cx + 3.4, 23.2, .35, -1.45, { hex: '#b3aea3', deep: 4 });
}
board(k, cx - 5.6, 19.6, -.35, -.3); for (let i = 0; i < 4; i++) shrub(k, cx + 6.2, 16 - i * 1.6, -.4, .5, { h: .42, seed: 30 + i });
for (const [x, z, s, q] of [[11.6, 9.5, 1.25, 3], [11, 2, 1.05, 9], [-9.4, 15.5, 1.1, 6]]) addKoreanPine(k.b, { x, y: -.5, z, scale: s, seed: q, detail: 'low' });

await finish(k, {
  id: 'samcheok-seongnaedong-catholic-church', name: '삼척 성내동성당', en: 'Seongnae-dong Catholic Church, Samcheok', gu: '삼척', enGu: 'Samcheok', lat: 37.443932, lon: 129.161763, ry: 2.058, near: 1600, night: .9, town: false,
  footprint: [[-3, 24.4], [-3, 20.5], [-9, 12.5], [-9, 2], [-10, -4], [-10, -14.1], [12, -14.1], [12, -4], [8, 0], [8, 19], [5.4, 24.4]],
  coll: [[cx - h, cx + h, -13.4, zf, 7], [cx - 2.7, cx + 2.7, zf, 21.8, 15], [-6.9, cx - h, 5.5, 10.6, 5], [cx - h - 2.7, cx + h + 2.7, -8.95, -5.05, 5], [cx - h - 4, cx + h + 4, -13.6, -8.95, 3.3]],
  notes: source(141, '79/0001410000000/32') + ': built in 1957, one storey, 404 m2. Position, length and the projecting rooms come from the regional map, whose outline is coarse. Tower, pierced parapet, piers, windows, pediments and colours follow the official photographs, which show the front and the left side. Heights are read off them with the door as scale. The right side, the back and the planting are estimated.',
});
