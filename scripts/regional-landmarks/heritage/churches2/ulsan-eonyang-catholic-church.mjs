// Eonyang Catholic Church and priests' house, Ulsan (1936), begun under the priest Emile Beaudevin: grey granite blocks laid
// in courses, a buttressed tower with triple belfry lights and a white spire, a tall hall with round lights above arched
// ones, and below it on the slope the stone house with three dormers, a verandah and brick chimneys.
//   node scripts/regional-landmarks/heritage/churches2/ulsan-eonyang-catholic-church.mjs
import { finish, source } from '../churches-east/parts-finish.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { box, buttress, disc, round_, rubble } from '../churches-east/parts-walls.mjs';
import { gable } from '../churches-east/parts-roofs.mjs';
import { flight, handrail, shrub, terrace } from '../churches-east/parts-yard.mjs';
import { archDoor, wall } from './parts-openings.mjs';
import { cap, cross, pinnacle, spire, stage } from './parts-tower.mjs';
import { priestsHouse } from './parts-stone-house.mjs';

const k = new Kit({ seed: 103, rough: .92 }).at(0, 0, 0, .9), BED = '#b3aea2', GRANITE = ['#96938a', '#a09c92', '#8b887f', '#a8a398', '#918d83'], CUT = '#b7b3a7', ROOF = '#8b9a94';
const HW = 5.75, ZB = -15.3, ZF = 10.7, EAVE = 7.4, RIDGE = 10.9, BASE = -6;
const blocks = (from, h = .7, w = 1.6) => (f, holes, P) => rubble(f, P.map(([u, y]) => [u, Math.max(y, from)]), holes, { h, w, tones: GRANITE, d: .04, gap: .022 });
const light = { trim: CUT, tw: .16, td: .08, frame: '#6a4a38', glass: '#3f4a4c', warm: '#a8823f', nv: 2, nh: 3, edge: 0, sillHex: CUT };
const stone = (f, P, H, o, from = -1.2, w) => { wall(f, P, H, BED, { ...light, ...o }); blocks(from, .7, w)(f, H, P); };

// ---- hall: six bays, arched light below and round light above, thin piers, moulded eave ---------------------------------------
for (const s of [1, -1]) {
  const f = k.at(s * HW, (ZB + ZF) / 2, s * Math.PI / 2), L = (ZF - ZB) / 2, n = 6, bay = 2 * L / n, us = Array.from({ length: n }, (_, i) => -L + bay * (i + .5)), H = us.flatMap(u => [round_(u, 1.6, 1.15, 2.8, { n: 6 }), disc(u, 5.75, .5, 8)]);
  stone(f, box(0, BASE, 2 * L, EAVE - BASE), H, { lit: 3, td: .045, flat: true }, s > 0 ? -1.7 : -.8, 2.1);
  for (let i = 0; i <= n; i++) buttress(f, Math.max(-L + .3, Math.min(L - .3, -L + bay * i)), .6, [[BASE, 4.6, .34]], CUT, { slope: .5 });
  f.box(-L, L, .5, .74, 0, .12, CUT, { skip: 'n' }); f.box(-L, L, EAVE - .45, EAVE - .22, 0, .14, CUT, { skip: 'n' }); f.box(-L, L, EAVE - .22, EAVE, 0, .26, CUT, { skip: 'n' });
}
gable(k, { X: HW + .5, z0: ZB - .3, z1: ZF + .25, eave: EAVE, ridge: RIDGE, hex: ROOF, seam: '#9aa8a2', pitch: 1.7, soffit: '#cfcdc5', fascia: '#6f7c77', t: .16 });
{ // front shoulders beside the tower: a small door with a light above on each side
  const f = k.at(0, ZF), P = [[-HW, BASE], [HW, BASE], [HW, EAVE], [0, RIDGE - .1], [-HW, EAVE]], D = [-4.15, 4.15].map(u => round_(u, .1, 1.1, 2.4, { n: 6 })), U = [-4.15, 4.15].map(u => round_(u, 4.4, .8, 1.7, { n: 6 }));
  wall(f, P, [...D, ...U], BED, { lit: 0, kind: 'none', tw: 0, sillHex: null, nv: 1, nh: 1, frame: '#4a342a', glass: '#4a342a' }); blocks(0)(f, [...D, ...U], P);
  for (const H of D) archDoor(f, H, 1.8, { d: .2, n: 1, hex: '#5e4031', trim: CUT, tw: .16, spokes: 1 }); for (const H of U) { const u = (H[0][0] + H[1][0]) / 2; f.box(u - .6, u + .6, 4.25, 4.4, 0, .13, CUT, { skip: 'n' }); f.box(u - .025, u + .025, 4.4, 6, -.2, -.12, '#8b8f8c', { skip: 'nbt' }); }
  for (const s of [-1, 1]) f.box(s * (HW - .3) - .3, s * (HW - .3) + .3, BASE, 6.6, 0, .28, CUT, { skip: 'nb' });
}
{ // three arched lights above the altar as the photograph of the inside shows
  const f = k.at(0, ZB, Math.PI), P = [[-HW, BASE], [HW, BASE], [HW, EAVE], [0, RIDGE - .1], [-HW, EAVE]], H = [-2.6, 0, 2.6].map((u, i) => round_(u, 3.6, 1, i === 1 ? 3.1 : 2.6, { n: 6 })); stone(f, P, H, { lit: 1 }, -.2, 2.1); for (const s of [-1, 1]) f.box(s * (HW - .3) - .3, s * (HW - .3) + .3, BASE, 6.6, 0, .28, CUT, { skip: 'nb' });
}
// ---- tower: diagonal weight in stepped corner buttresses, doorway, twin lights, round light, triple belfry -----------------------
{
  const w = 2.3, X = [-w, w], Z = [ZF, 15.3], zc = (Z[0] + Z[1]) / 2, D = round_(0, .1, 1.85, 3.5), skin = (y0, y1) => (f, h) => blocks(Math.max(y0, 0), .68, 1.5)(f, h, box(0, y0, 2 * f.half, y1 - y0)), twin = [-.62, .62].map(u => round_(u, 6, .78, 2.35, { n: 6 }));
  const F = stage(k, X, Z, [BASE, 9.1], BED, { skip: 'n', t: .45, skin: skin(BASE, 9.1), sets: [{ on: 's', P: D, bare: 1 }, ...twin.map(P => ({ on: 'sew', P, ...light, lit: 1 })), { on: 'ew', P: round_(0, 1.6, .9, 2.4), ...light, lit: 0 }] });
  archDoor(F.s, D, 2.35, { d: .42, hex: '#6d3a2b', trim: CUT, tw: .26, td: .12, head: '#b98a48', headLit: true, panels: [[.05, .3, 'panel'], [.36, .94, 'glass']] });
  let y = cap(k, X, Z, 9.1, [[.18, .1], [.14, .22]], CUT); const M = stage(k, X, Z, [y, 12], BED, { skin: skin(y, 12), sets: [{ on: 'sew', P: disc(0, 10.75, .68, 14), ...light, nh: 2, tw: .24, td: .1, lit: 0 }] }); y = cap(k, X, Z, 12, [[.16, .1], [.12, .2]], CUT);
  const T = stage(k, X, Z, [y, 15.6], BED, { top: true, skin: skin(y, 15.6), sets: [-.98, 0, .98].map(u => ({ on: 'senw', P: round_(u, y + .45, .66, 2.35, { n: 6 }), trim: CUT, tw: .12, td: .025, flat: true, kind: 'louvre', slat: '#6b665d', step: .4, sillHex: null })) });
  for (const f of Object.values(T)) f.box(-1.55, 1.55, y + .3, y + .45, 0, .14, CUT, { skip: 'n' });
  for (const s of 'sew') for (const m of [-1, 1]) buttress(F[s], m * (F[s].half - .36), .72, [[BASE, 4.9, .62], [5.2, 8.7, .38]], CUT, { slope: .45 }); for (const f of [...Object.values(M), ...Object.values(T)]) for (const m of [-1, 1]) f.box(m * (f.half - .3) - .3 - .06, m * (f.half - .3) + .3 + .06, f === M.s || Object.values(M).includes(f) ? 9.42 : y, Object.values(M).includes(f) ? 12 : 15.6, 0, .13, CUT, { skip: 'nb' });
  y = cap(k, X, Z, 15.6, [[.16, .16], [.16, .3]], CUT); for (const s of [-1, 1]) for (const v of [-1, 1]) pinnacle(k, s * 2.05, zc + v * 2.05, y, { w: .62, h: .8, tip: .55, hex: CUT }); for (const f of Object.values(T)) f.box(-1.5, 1.5, y, y + .42, -.35, .05, CUT);
  spire(k, 0, zc, y, 7, 1.75, { n: 8, hex: '#dfe2e2', flare: 1.1, bands: 3 }); cross(k, 0, zc, y + 6.9, 1.6, '#e6e8e8', { ball: .12, t: .055 });
}
// ---- ground: grass terrace in front, steps, shrubs, drive to the house --------------------------------------------------------------
terrace(k, [[-7.4, ZF - 1], [-7.4, 18.4], [7.4, 18.4], [7.4, ZF - 1]], .05, { deep: 6.5, top: '#728a4c', side: '#8d887c', rim: '#a7a296' }); k.poly([[-1.6, .07, 18.4], [1.6, .07, 18.4], [1.6, .07, 15.3], [-1.6, .07, 15.3]], '#b5b0a4');
{ const e = flight(k, -1.6, 1.6, 18.4, .05, -3.6, { hex: '#a9a599', cheek: .3, deep: 2.5, rise: .175, tread: .3 }); for (const x of [-1.75, 1.75]) handrail(k, [[x, .2, 18.4], [x, -3.45, e]], { hex: '#8f9391', step: 2.6, mid: false }); }
for (const [x, z, r] of [[-3.6, 16.2, .8], [3.7, 16.4, .85], [-6.2, 14, .7], [6.2, 13.2, .7], [-5.8, 17.2, .6], [5.6, 17.4, .6]]) shrub(k, x, z, .05, r, { h: r * .85, seed: 60 + ((x * 3) | 0), hex: '#41603a' });
priestsHouse(k.at(22.7, -5.15, 0, -1.4), { L: 12.6, D: 8.6, stone: GRANITE, bed: BED, cut: CUT });

await finish(k, {
  id: 'ulsan-eonyang-catholic-church', name: '울산 언양성당과 사제관', en: "Eonyang Catholic Church and Priests' House, Ulsan", gu: '울주', enGu: 'Ulju', lat: 35.569831, lon: 129.114865, ry: -.013, near: 1700, night: 1, town: false,
  yard: { level: 100.35, outline: [[-5.5, -10], [5.5, -10], [5.5, 14], [-5.5, 14]], edge: 0, reach: 11 },
  footprint: [[-7.6, -15.9], [14, -15.9], [14, -11.2], [29.6, -11.2], [29.6, 1], [14, 1], [7.6, 4], [7.6, 19], [2, 19], [2, 25], [-2, 25], [-2, 19], [-7.6, 19]], coll: [[-HW, HW, ZB, ZF, 10], [-7.4, 7.4, ZF - 1, 18.4, .95], [-2.3, 2.3, ZF, 15.3, 16], [16.4, 29, -9.5, -.8, 5.5]],
  notes: source(103, '79/0001030000000/26') + ': first Catholic church of the Ulsan area, begun in 1928 and blessed in 1936 under the priest Emile Beaudevin, church of two storeys with 410.94 m2 and the house of the priests with 107.8 m2, the old corrugated roof since replaced by panels. Plans 31 x 12 m and 13 x 11.5 m from the regional map. Granite courses, tower, triple belfry lights, white spire, round lights over arched ones, the blue roof, dormers, chimneys and lean-to of the house follow the official photographs. Heights are read off the photographs. The side doors, the far sides of both buildings, the verandah and the steps in front are estimated.',
});
