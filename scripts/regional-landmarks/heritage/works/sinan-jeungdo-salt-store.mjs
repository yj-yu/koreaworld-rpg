// Stone salt store of Jeungdo, Sinan, 1953: a long single-storey shed of quarry rubble under a low gabled roof, today a salt museum.
//   node scripts/regional-landmarks/heritage/works/sinan-jeungdo-salt-store.mjs
import { finishSite, rect } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { KHS, groundGrid, lerp, range } from './parts-site.mjs';
import { rubble } from './parts-masonry.mjs';
import { sheetRoof } from './parts-roofs.mjs';
import { strut } from './parts-steel.mjs';

// The front is the north-east gable with the museum door. Photographs show the road on the south-east long side (local -x).
const id = 'sinan-jeungdo-salt-store', lat = 34.996314, lon = 126.175498, ry = 2.3317;
const { PI, abs, min, sin, cos } = Math, yard = new Kit({ seed: 79361, rough: .92, emissive: [.8, .66, .4] });
const FLOOR = 1.2, k = yard.at(0, 0, 0, FLOOR); // the ground climbs 5 m from the back corner to the front: the long walls sink into it
const HX = 9.75, HZ = 26.75, EAVE = 3.1, TOP = 6.35, g = groundGrid(lat, lon, ry, [-18, 18, -34, 44], 4), slope = (TOP - EAVE) / HX;
const gable = x => TOP - .12 - abs(x) * slope, STONES = ['#77736c', '#8a857b', '#67645e', '#948c7e', '#7e7466', '#6f706e'], SEAM = '#b3ae9f';

// ---- four walls of rubble in pale mortar, base following the ground ------------------------------------------------------------
const foot = (x, z) => g(x, z) - FLOOR - .25, wall = (q, a, c, low, high, o = {}) => rubble(q, a, c, low, high, { size: .62, stones: STONES, mortar: SEAM, gap: .07, ...o });
const low = foot(-4.2, -HZ - .5) + .3, red = [-1.0, .9, low, low + 2.2];
wall(k.at(0, HZ), -HX, HX, x => foot(x, HZ), gable);
wall(k.at(0, -HZ, PI), -HX, HX, x => foot(-x, -HZ), gable, { holes: [[red[0] + 4.2, red[1] + 4.2, red[2], red[3]]] });
for (const s of [1, -1]) { // windows only on the yard side, high under the eave
  const q = k.at(s * HX, 0, s * PI / 2), holes = s > 0 ? range(6, i => [-22.4 + i * 8.2, -21.2 + i * 8.2, 1.55, 2.45]) : [];
  wall(q, -HZ, HZ, x => foot(s * HX, -s * x), EAVE, { holes });
  for (const [a, c, y0, y1] of holes) {
    q.poly([[a, y0, -.3], [c, y0, -.3], [c, y1, -.3], [a, y1, -.3]], '#a9bcc0', 2);
    q.box(a - .12, c + .12, y1, y1 + .16, -.3, .07, '#8f897c', { skip: 'nt' }); q.box(a - .1, c + .1, y0 - .12, y0, -.3, .1, '#a19a8b', { skip: 'n' });
    for (const x of [a, c]) q.box(x - .05, x + .05, y0, y1, -.3, .02, '#6b665c', { skip: 'ntb' });
    q.box((a + c) / 2 - .03, (a + c) / 2 + .03, y0, y1, -.3, -.24, '#54483a', { skip: 'ntb' });
  }
}
for (const [a, c, z0, z1] of [[-HX, HX, HZ - .4, HZ], [-HX, HX, -HZ, -HZ + .4], [-HX, -HX + .4, -HZ, HZ], [HX - .4, HX, -HZ, HZ]]) k.box(a + .02, c - .02, -6, -.15, z0 + (z0 === -HZ && z1 < 0 ? .3 : .02), z1 - .02, '#6f6a60', { skip: 'bt' });
for (const sx of [-1, 1]) for (const sz of [-1, 1]) range(11, i => { // larger squared stones bind the corners
  const y = -2.08 + i * .47, l = i % 2 ? .8 : .45, m = i % 2 ? .45 : .8; k.box(min(sx * (HX + .07), sx * (HX - l)), Math.max(sx * (HX + .07), sx * (HX - l)), y, y + .43, min(sz * (HZ + .07), sz * (HZ - m)), Math.max(sz * (HZ + .07), sz * (HZ - m)), STONES[(i * 5 + sx + 2) % 6], { skip: '' });
});

// ---- roof of dark sheet, pale timber verge boards and eave boards ------------------------------------------------------------------
const OX = .55, OZ = .6, X = HX + OX, Z = HZ + OZ, ye = EAVE - OX * slope + .1, yr = TOP + .1;
for (const s of [1, -1]) {
  sheetRoof(k, [[s * X, ye, s * Z], [s * X, ye, -s * Z], [0, yr, -s * Z], [0, yr, s * Z]], { hex: '#3c4046', worn: '#4c5157', under: '#5f5648', wave: .62, rows: 2, thick: .1, wear: .2, sheet: 4 });
  for (const e of [1, -1]) k.beam([0, yr - .13, e * (Z + .02)], [s * (X + .02), ye - .13, e * (Z + .02)], .07, .27, '#a8927a', { ends: 'q' });
  k.box(s * X - .03 + (s > 0 ? 0 : -.05), s * X + .03 + (s > 0 ? .05 : 0), ye - .27, ye - .02, -Z, Z, '#94806a', { skip: '' });
  range(28, i => k.box(min(s * (HX + .03), s * (X - .08)), Math.max(s * (HX + .03), s * (X - .08)), ye - .2, ye - .07, -25.6 + i * 1.9, -25.48 + i * 1.9, '#7c6b56', { skip: 'tb' }));
}
k.box(-.22, .22, yr - .02, yr + .06, -Z, Z, '#33373c', { skip: 'b' });

// ---- museum front: white porch box, sheet of white wall with a mammoth, stacks of salt crystals, stone yard -------------------------
const WHITE = '#e9e9e4', py = 2.95, gate = g(.1, HZ + 2) + .08, p = yard.at(0, 0, 0, gate);
p.box(-1.7, 1.9, -1, py, HZ, HZ + 1.9, WHITE, { skip: 'nbs' }); p.box(-1.7, -.75, -1, py, HZ + 1.88, HZ + 1.9, WHITE, { skip: 'nb' }); p.box(.95, 1.9, -1, py, HZ + 1.88, HZ + 1.9, WHITE, { skip: 'nb' }); p.box(-.75, .95, 2.2, py, HZ + 1.88, HZ + 1.9, WHITE, { skip: 'n' });
p.box(-1.7, 3.1, py, py + .55, HZ + .05, HZ + .5, '#c9cbc5');
p.poly([[-.75, 0, HZ + 1.3], [.95, 0, HZ + 1.3], [.95, 2.2, HZ + 1.3], [-.75, 2.2, HZ + 1.3]], '#7d8b8c', 2);
for (const x of [-.72, .1, .9]) p.box(x - .04, x + .04, 0, 2.2, HZ + 1.28, HZ + 1.36, '#3f4547'); p.box(-.75, .95, 2.1, 2.2, HZ + 1.28, HZ + 1.4, '#3f4547', { skip: '' });
for (const [x, s] of [[-.75, 1], [.95, -1]]) { const q = [[x, 0, HZ + 1.88], [x, 0, HZ + 1.3], [x, 2.2, HZ + 1.3], [x, 2.2, HZ + 1.88]]; p.poly(s > 0 ? q : q.reverse(), '#cfd0cb'); }
p.box(-.75, .95, -1, .02, HZ + 1.3, HZ + 1.95, '#b9b9b3', { skip: 'nbew' }); p.box(1.2, 1.75, 1.35, 2.1, HZ + 1.9, HZ + 1.95, '#2f6fa0');
{
  const w = yard.at(4.4, HZ + 6.6, .18, g(4.4, HZ + 6.6)); w.box(-3.4, 3.4, -2, 4.3, -.14, .14, WHITE);
  // silhouette, one side profile walking to the right: body, head, trunk, legs, tusk
  const S = [[[-1.75, 1.7], [-1.55, 1.3], [.9, 1.35], [1.15, 1.9], [1.0, 2.9], [.35, 3.05], [-.6, 2.75], [-1.45, 2.45]], [[.85, 1.75], [1.75, 1.75], [2.0, 2.3], [1.8, 3.05], [1.35, 3.3], [.9, 2.95]], [[1.62, 1.8], [1.6, 1.1], [1.75, .6], [2.0, .5], [1.92, .95], [2.0, 1.6], [1.98, 2.1]],
    [[-1.7, 1.75], [-1.75, .45], [-1.25, .45], [-1.15, 1.4]], [[-1.05, 1.4], [-.95, .5], [-.55, .5], [-.55, 1.4]], [[.1, 1.4], [.15, .45], [.6, .45], [.65, 1.4]], [[.72, 1.5], [.95, .5], [1.35, .5], [1.2, 1.6]], [[-1.75, 2.1], [-1.98, 1.4], [-1.86, 1.38], [-1.6, 1.8]]];
  for (const p of S) { w.poly(p.map(([x, y]) => [x, y, .15]), '#4d5450'); w.poly(p.map(([x, y]) => [x, y, -.15]).reverse(), '#4d5450'); }
  const T = [[1.7, 1.8], [2.25, 1.35], [2.65, 1.6], [2.7, 2.15]]; range(3, i => w.beam([...T[i], .17], [...T[i + 1], .17], .05, .1, '#8d918a', { ends: 'both' }));
}
for (const [x, z, n] of [[-4.6, HZ + 2.6, 6], [-3.5, HZ + 3.2, 8]]) range(n, i => { // columns of blocks like salt crystals, each turned a little
  const q = yard.at(x, z, i * .35, g(x, z)), y = i * .56 + .1, r = .3; q.cyl(0, 0, y, y + .27, .1, r, 4, i % 4 === 2 ? '#3a4a86' : '#eceeee'); q.cyl(0, 0, y + .27, y + .54, r, .1, 4, i % 4 === 2 ? '#3a4a86' : '#f3f4f3', { cap: i === n - 1 });
  if (!i) q.box(-.35, .35, -2.5, .1, -.35, .35, '#9b988f');
});
for (let z = HZ + .6; z < HZ + 9.6; z += .95) for (let x = -7.6; x < 8; x += 1.15) { // flat stones set in grass
  const j = () => (k.rng() - .5) * .26, a = x + j(), c = a + .72 + k.rng() * .3, e = z + j(), f = e + .55 + k.rng() * .28;
  if ((x > -2.6 && x < 2 && z < HZ + 2.1) || k.rng() < .12) continue;
  yard.poly([[a, f + j() * .4], [(a + c) / 2, f + .1], [c, f + j() * .4], [c + j() * .3, e], [a + j() * .3, e]].map(([u, v]) => [u, g(u, v) + .06, v]), yard.v(['#a59d8f', '#8f887b', '#b2aa9b', '#97948d'][k.rng() * 4 | 0], .08));
}

// ---- back gable: red double door under a thin canopy; poles and brackets of the old line ---------------------------------------------------
{
  const q = k.at(0, -HZ, PI).at(4.2, 0); q.poly([[red[0], low, -.25], [red[1], low, -.25], [red[1], low + 2.2, -.25], [red[0], low + 2.2, -.25]], '#8a3730');
  for (const x of [red[0] + .04, -.05, red[1] - .04]) q.box(x - .05, x + .05, low, low + 2.2, -.25, -.17, '#6c2a25'); for (const y of [low + .7, low + 1.5]) q.box(red[0], red[1], y, y + .1, -.25, -.19, '#7a302a');
  for (const [x, s] of [[red[0], 1], [red[1], -1]]) { const w = [[x, low, .02], [x, low, -.25], [x, low + 2.2, -.25], [x, low + 2.2, .02]]; q.poly(s > 0 ? w : w.reverse(), '#5f5a51'); }
  q.box(-1.7, 1.6, low + 2.25, low + 2.34, 0, 1.1, '#8b8375', { skip: 'n' }); for (const x of [-1.5, 1.4]) strut(q, [x, low + 1.7, .02], [x, low + 2.25, .95], .06, '#6d6357');
  q.box(-1.2, 1.1, low - 3, low, 0, 1.0, '#8d887d');
}

await finishSite(yard.b, {
  id, name: '신안 증도 석조소금창고', en: 'Stone Salt Store of Jeungdo, Sinan', gu: '신안', enGu: 'Sinan', lat, lon, ry, town: false, near: 1300,
  footprint: [[-HX - .5, -HZ - .7], [HX + .5, -HZ - .7], [HX + .5, HZ + 2], [8.2, HZ + 9.6], [-7.8, HZ + 9.6], [-HX - .5, HZ + 2]],
  coll: [[-HX, HX, -HZ, HZ, 6.2], [-1.7, 1.9, HZ, HZ + 1.2, gate + py], { pts: [[1.1, HZ + 6.95], [7.75, HZ + 5.75], [7.8, HZ + 6.1], [1.15, HZ + 7.3]], h: g(4.4, HZ + 6.6) + 4.3 }, [-4.9, -3.2, HZ + 2.3, HZ + 3.5, g(-4, HZ + 3) + 4]],
  notes: `Documented (${KHS}79|0003610000000|36): built in 1953 for the salt works with stone blasted in a local quarry, one storey, 991.74 m2, later a store for materials, opened as the Salt Museum in July 2007 with its walls kept. `
    + 'Plan and heading follow the mapped outline of 54 x 20 m; which gable is the front was read from the road beside it in the official photographs. Estimated from them: heights, roof pitch, porch, white wall with a simplified mammoth, crystal columns, stone yard, red back door, floor level on the sloping ground. Windows on the yard side are an assumption, that side is not pictured.',
});
