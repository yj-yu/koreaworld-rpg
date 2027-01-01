// Imdang-dong Catholic Church, Gangneung (1955): pale cement front of the churches built in Gangwon after the war, a square
// tower that steps in twice under four corner points and a gabled spire, pairs of pointed lights between buttresses.
//   node scripts/regional-landmarks/heritage/churches2/gangneung-imdang-catholic-church.mjs
import { finish, source } from '../churches-east/parts-finish.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { box, buttress, coping, fill, pointed, surround } from '../churches-east/parts-walls.mjs';
import { gable } from '../churches-east/parts-roofs.mjs';
import { board, boulders, clipped, flight, shrub, terrace } from '../churches-east/parts-yard.mjs';
import { archDoor, wall } from './parts-openings.mjs';
import { cap, corners, cross, gableOn, pinnacle, spire, stage } from './parts-tower.mjs';

const k = new Kit({ seed: 457, rough: .88 }), W = '#d5d4cc', T = '#e9e8e1', FOOT = '#a9a69c', LEAD = '#5d666b', DARK = '#4a5257', OAK = '#c08a34';
const HW = 4.25, ZB = -13.9, ZF = 10.6, FL = .45, EAVE = 5.5, RIDGE = 9.2, BASE = -3, light = { trim: T, tw: .1, td: .05, frame: '#e6e4dc', glass: '#3a4752', warm: '#9a7a58', nv: 1, nh: 5, edge: .05, bar: .035, sillHex: null };
const stain = (f, H, i) => H.forEach((P, j) => { const u = (P[0][0] + P[1][0]) / 2; for (let n = 0; n < 4; n++) f.poly([[u - .2, P[0][1] + .15 + n * .52, -.17], [u + .2, P[0][1] + .15 + n * .52, -.17], [u + .2, P[0][1] + .5 + n * .52, -.17], [u - .2, P[0][1] + .5 + n * .52, -.17]], ['#8e3b34', '#c9a24a', '#37628c', '#4f8263'][(n + i + j) % 4], (i + j) % 2 ? 2 : 1); }); // coloured glass seen in the photograph of the inside

// ---- sides: six bays of twin lights under one hood, stepped buttresses ----------------------------------------------------
for (const s of [1, -1]) {
  const f = k.at(s * HW, (ZB + ZF) / 2, s * Math.PI / 2), L = (ZF - ZB) / 2, n = 6, bay = 2 * L / n, at = i => -L + bay * (i + .5), H = [], pair = i => [-.48, .48].map(d => pointed(at(i) + d, FL + 1.25, .62, 2.6, { n: 4 }));
  for (let i = 0; i < n; i++) H.push(...pair(i)); wall(f, box(0, BASE, 2 * L, EAVE - BASE), H, W, { ...light, lit: 0 });
  for (let i = 0; i < n; i++) { stain(f, pair(i), i); surround(f, pointed(at(i), FL + 1.25, 1.84, 3.3, { n: 5 }), .13, .09, T); f.box(at(i) - 1.15, at(i) + 1.15, FL + 1.1, FL + 1.25, 0, .16, T, { skip: 'n' }); }
  for (let i = 1; i < n; i++) buttress(f, -L + bay * i, .48, [[BASE, 2.7, .75], [3, 4.55, .42]], W, { slope: .4, cap: T });
  f.box(-L, L, BASE, FL, 0, .1, FOOT, { skip: 'nb' }); f.box(-L, L, EAVE - .32, EAVE - .12, 0, .16, T, { skip: 'n' }); f.box(-L, L, EAVE - .5, EAVE - .32, 0, .08, T, { skip: 'nt' });
}
gable(k, { X: HW + .4, z0: ZB - .1, z1: ZF - .3, eave: EAVE - .02, ridge: RIDGE, hex: LEAD, seam: '#717b80', pitch: .8, soffit: '#cfcdc5', fascia: DARK, t: .12 });
{ // rear: pointed lights on both sides of the altar as the photograph of the inside shows
  const f = k.at(0, ZB, Math.PI), P = [[-HW, BASE], [HW, BASE], [HW, EAVE + .15], [0, RIDGE + .3], [-HW, EAVE + .15]], H = [-2.45, 2.45].flatMap(u => [-.42, .42].map(d => pointed(u + d, FL + 1.6, .6, 2.1, { n: 4 }))); wall(f, P, H, W, { ...light, lit: 0 }); stain(f, H, 1);
  coping(f, P.slice(2).reverse(), .18, -.3, .12, T); f.box(-HW, HW, BASE, FL, 0, .1, FOOT, { skip: 'nb' }); f.box(-.09, .09, 6.1, 7.7, 0, .07, T, { skip: 'n' }); f.box(-.45, .45, 7.05, 7.23, 0, .07, T, { skip: 'n' });
}
{ // front gable behind the tower, its shoulders carried by diagonal piers with tall points
  const f = k.at(0, ZF), P = [[-HW - .1, BASE], [HW + .1, BASE], [HW + .1, EAVE + .2], [0, RIDGE + .4], [-HW - .1, EAVE + .2]], H = [-3.05, 3.05].map(u => pointed(u, FL + 1.25, .72, 2.5));
  wall(f, P, H, W, { ...light, lit: 2, nh: 5 }); coping(f, P.slice(2).reverse(), .2, -.35, .14, T); const g = f.at(0, -.3, Math.PI); g.poly([[-HW, EAVE - .2, 0], [HW, EAVE - .2, 0], [HW, EAVE + .2, 0], [0, RIDGE + .4, 0], [-HW, EAVE + .2, 0]], W);
  for (const s of [-1, 1]) { const x = s * (HW + .1); k.box(x - .42, x + .42, BASE, 6.1, ZF - .5, ZF + .42, W, { skip: 'b' }); for (const y of [2.6, 4.7]) k.box(x - .5, x + .5, y, y + .16, ZF - .58, ZF + .5, T, { skip: '' }); pinnacle(k, x, ZF - .04, 6.1, { w: .72, h: .55, tip: 2, hex: T, tipHex: W, n: 8, ball: .1 }); }
}
// ---- tower ---------------------------------------------------------------------------------------------------------------------
{
  const zc = ZF + 1.55, sq = w => [[-w, w], [zc - w, zc + w]], D = pointed(0, FL, 1.7, 3.35), M = pointed(0, 6.35, 1.05, 2.45);
  let [X, Z] = sq(1.95); const F = stage(k, X, Z, [BASE, 5.3], W, { skip: 'n', t: .4, sets: [{ on: 's', P: D, bare: 1 }, { on: 'ew', P: pointed(0, FL + 1.35, .7, 2.2), ...light, lit: 0 }] }); corners(F, BASE, 5.05, .62, .22, W, 'sew');
  archDoor(F.s, D, 2.15, { d: .38, hex: OAK, trim: T, tw: .22, td: .12, head: '#a8742c', spokes: 3, panels: [[.05, .28, 'panel'], [.33, .62, 'x'], [.67, .95, 'panel']] }); surround(F.s, pointed(0, FL, 2.3, 3.9), .1, .06, T); for (const s of 'sew') F[s].box(-F[s].half - .2, F[s].half + .2, BASE, FL, 0, .3, FOOT, { skip: 'nb' });
  let y = cap(k, X, Z, 5.3, [[.14, .16], [.14, .28]], T); [X, Z] = sq(1.85);
  const G = stage(k, X, Z, [y, 9.55], W, { sets: [{ on: 'sew', P: M, ...light, nv: 2, nh: 4, tw: .16, td: .08, lit: 1, sillHex: T }] }); corners(G, y, 9.4, .5, .16, W); y = cap(k, X, Z, 9.55, [[.14, .14], [.14, .26]], T); [X, Z] = sq(1.72);
  const B = stage(k, X, Z, [y, 13.6], W, { top: true, sets: [{ on: 'senw', P: pointed(0, y + .55, 1.15, 2.75), trim: T, tw: .17, td: .09, kind: 'louvre', slat: '#59626a', sillHex: T }] }); corners(B, y, 13.45, .46, .15, W);
  for (const f of Object.values(B)) for (let i = 0; i < 5; i++) f.box(-.98 + i * .49 - .1, -.98 + i * .49 + .1, 13.2, 13.42, 0, .1, T, { skip: 'n' }); // small blocks under the cornice
  y = cap(k, X, Z, 13.6, [[.14, .16], [.16, .3], [.12, .4]], T);
  for (const s of [-1, 1]) for (const v of [-1, 1]) pinnacle(k, s * 1.6, zc + v * 1.6, y, { w: .62, h: .75, tip: 1.15, hex: LEAD, tipHex: DARK, n: 8, ball: .08 });
  const c = stage(k.at(0, zc), [-1.05, 1.05], [-1.05, 1.05], [y, y + .95], LEAD, { t: 0 }); for (const f of Object.values(c)) { gableOn(f, 0, y + .95, 1.7, 1.15, .75, LEAD, { roof: DARK, over: .08, thick: .08 }); fill(f, pointed(0, y + .3, .6, 1.25), .02, '#2f363a'); surround(f, pointed(0, y + .3, .6, 1.25), .08, .04, '#7d878c'); }
  spire(k, 0, zc, y + .95, 4.3, 1.1, { n: 8, hex: LEAD, flare: 1.02, bands: 4 }); cross(k, 0, zc, y + 5.2, 1.5, '#d7dadb', { t: .06, arm: .45, ball: .11, clover: true });
}
// ---- forecourt with the pines and boulders of the corner -------------------------------------------------------------------------
terrace(k, [[-6.4, ZF - .4], [-6.4, 18.6], [6.4, 18.6], [6.4, ZF - .4]], .5, { deep: 2.2, top: '#aba69a', side: '#8f897d', rim: '#bdb8ab' }); flight(k, -2.2, 2.2, 18.6, .5, .4, { hex: '#b3aea2', n: 1 });
for (const s of [-1, 1]) { boulders(k, [[s * 2.9, 18.3, .5], [s * 6.2, 18.3, .5], [s * 6.2, 13, .5]], { h: .4, size: .9 }); clipped(k, s * 4.9, 16.4, .5, 6.2 + s * .5, { seed: 30 + s, pads: 5, r: 1.25, hex: '#4a6240' }); shrub(k, s * 3.4, 17.3, .5, .55, { seed: 44 + s }); shrub(k, s * 5.2, 14.2, .5, .6, { seed: 47 + s }); }
board(k, 3, 15, .5, -.2);

await finish(k, {
  id: 'gangneung-imdang-catholic-church', name: '강릉 임당동성당', en: 'Imdang-dong Catholic Church, Gangneung', gu: '강릉', enGu: 'Gangneung', lat: 37.754508, lon: 128.892257, ry: -1.1166, near: 1600, night: 1,
  footprint: [[-5.2, -14.4], [5.2, -14.4], [5.2, 10], [6.5, 10], [6.5, 19], [-6.5, 19], [-6.5, 10], [-5.2, 10]], coll: [[-HW - .1, HW + .1, ZB, ZF, 8], [-1.95, 1.95, ZF, ZF + 3.5, 14]],
  notes: source(457, '79/0004570000000/32') + ': church of 1955, named by the record as typical of the Catholic churches of Gangwon in the 1950s for its pointed belfry, roof ornaments, pointed windows and buttresses. Plan 28.5 x 8.5 m from the regional map. Tower stages, corner points, gabled spire, twin lights, buttresses, yellow door and the pines in front follow the official photographs. Heights are read off the photographs. Number of bays, the rear, the order of the coloured panes and the small mouldings are estimated.',
});
