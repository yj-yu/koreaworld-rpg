// Buge-ri onggi kiln, Gimje, end of the Joseon period: one undivided tunnel vault that climbs the slope, stoked through small holes in
// its sides, under a long slate roof on crooked posts, with the potters' workshop beside it.
//   node scripts/regional-landmarks/heritage/works/gimje-buge-ri-kiln.mjs
import { finishSite, rect, sheet } from '../../../lib/modern-kit.mjs';
import { Kit, bay } from '../../gangwon/wonju-hanok.mjs';
import { KHS, groundGrid, lerp, range } from './parts-site.mjs';
import { archway, brickStack } from './parts-masonry.mjs';
import { jar, lumps, mixHex, vault, vaultEnd, woodpile } from './parts-kiln.mjs';
import { gableRoof, shelter } from './parts-roofs.mjs';
import { strut } from './parts-steel.mjs';

const id = 'gimje-buge-ri-kiln', lat = 35.84028, lon = 126.860989, ry = -.0982; // outline of 26 x 8 m on the map: the kiln roof
const { PI, max, min, abs } = Math, k = new Kit({ seed: 79403, rough: .93, emissive: [.85, .42, .16] });
const g = groundGrid(lat, lon, ry, [-18, 20, -9, 18], 3);

// ---- the kiln: 22.5 m, fire mouth at the low east end ---------------------------------------------------------------------
const E = 11.2, B = E - 22.5, floor = x => g(x, 0) + .12 + (E - x) * .035; // set a little steeper than the smoothed ground
const half = x => 1.02 + .1 * Math.sin(x * .9), crown = x => (1.72 + .07 * lumps(x, 1)) * min(1, .55 + (x - B) * .5);
const clay = (x, t) => mixHex(mixHex('#8d5f41', '#a88c6f', t), '#6d6258', max(0, .35 * lumps(x * .7, t * 3)) + (x > E - 2 ? .3 * t : 0));
vault(k, B, E, { half, crown, floor, tone: clay, nu: 58, nv: 14, round: .82, rough: .045 });
vaultEnd(k, B, -1, { half: half(B), crown: crown(B), floor: floor(B) }, '#8a6248'); vaultEnd(k, E, 1, { half: half(E), crown: crown(E), floor: floor(E) }, '#936a4d');
// red earth heaped against both flanks, eroded and uneven
for (const s of [1, -1]) {
  const at = (x, t) => { const n = lumps(x * .8 + s, t * 2) + .35 * lumps(x * 2.1, t * 6), z = s * lerp(.86, 2.35 + .35 * n, t); return [x, t > .98 ? g(x, z) - .4 : lerp(floor(x) + .95 + .22 * n, g(x, z) - .1, t ** .75), z]; };
  sheet(k.b, (u, v) => k.w(at(lerp(B + .3, E - 1.4, u), s > 0 ? v : 1 - v)), 46, 6, (u, v) => {
    const n = lumps(u * 17, v * 5 + s), t = s > 0 ? v : 1 - v; return mixHex(mixHex('#93694c', '#a5714e', .5 + n), '#7a5a45', .5 * t + .3 * lumps(u * 40, v * 9));
  });
}
const mouth = k.at(E, 0, PI / 2);
archway(mouth, 1.15, 1.2, { y: floor(E) - .05, t: .26, depth: .3, rim: '#a4684a', hole: '#120d0a', n: 10 });
mouth.poly([[-.34, floor(E), .05], [.3, floor(E), .05], [.17, floor(E) + .13, .05], [-.05, floor(E) + .2, .05], [-.2, floor(E) + .1, .05]], '#8a3a16', 2); // embers
for (const [x, z, ny] of [[E - .1, 1.32, 8], [E + .3, 1.45, 5], [E - .15, -1.35, 6]]) brickStack(k, x, z, g(x, z) - .1, { nx: 2, nz: 3, ny, size: [.26, .15, .16], tones: ['#a7674a', '#8f5a42', '#b27a5a', '#6e5144'], loose: .07 });
for (const s of [1, -1]) range(7, i => { // stoking holes, each with its loose stopper beside it
  const x = E - 3 - i * 2.75, z = s * (half(x) * .93), y = floor(x) + .98; archway(k.at(x, z, s > 0 ? 0 : PI), .26, .3, { y, t: .09, depth: .12, rim: '#7e5a45', n: 5 });
  k.box(x + .25, x + .47, y - .06, y + .09, s * 1.1 - .1, s * 1.1 + .1, '#97633f');
});
for (const z of [-.5, 0, .5]) archway(k.at(B, z, -PI / 2), .24, .34, { y: floor(B) + .1, t: .07, depth: .1, rim: '#7d5a48', n: 4 }); // flues at the top end
k.box(B - .95, B - .25, floor(B) - 1.2, floor(B) + 1.5, -.75, .75, '#8d6149'); k.box(B - .8, B - .4, floor(B) + 1.5, floor(B) + 1.52, -.55, .55, '#1b1511');

// ---- small second kiln in front, brick below and clay above --------------------------------------------------------------------
{
  const X = 5.6, Z = 3.05, y = g(X, Z), s = k.at(X, Z, .05), o = { half: x => .95 * min(1, .72 + .28 * (1.5 - x)), crown: x => 1.45 * min(1, .5 + .42 * (x + 1.6)), floor: () => y };
  vault(s, -1.5, 1.35, { ...o, tone: (x, t) => mixHex('#a59a86', '#b3906c', t * 1.4), nu: 14, nv: 12, round: .75, rough: .05 });
  vaultEnd(s, 1.35, 1, { half: o.half(1.35), crown: o.crown(1.35), floor: y, round: .75 }, '#9c8a74'); vaultEnd(s, -1.5, -1, { half: o.half(-1.5), crown: o.crown(-1.5), floor: y, round: .75 }, '#9c8a74');
  archway(s.at(1.35, 0, PI / 2), .55, 1.1, { y: y - .02, t: .13, depth: .14, rim: '#8f8374', n: 8 });
  brickStack(k, X + .4, Z + 1.25, g(X, Z + 1.2), { nx: 5, ny: 3, nz: 1, tones: ['#b9ac96', '#a39783', '#c4b8a2'], loose: .16 });
}

// ---- roof: six lengths of slate that step up the hill -----------------------------------------------------------------------------
const xs = range(8, i => lerp(E + 1.6, B - 1.9, i / 7)).reverse(), base = x => lerp(floor(B), floor(E), (x - B) / 22.5);
shelter(k, xs, { g, ridge: x => base(x) + 3.55, eave: x => base(x) + 2.5, zf: 4.05, zb: 3.9, pf: 3.75, pb: 2.9, r: .085, lean: .1, over: .55, step: .09, frame: '#8a7760', roof: { hex: '#8b8d8b', worn: '#5f625f', under: '#54493c', wave: .4, rows: 3, wear: .45 } });
for (const x of [-6, 1]) strut(k, [x, g(x, 3.75) + .2, 3.75], [x + 1.5, base(x) + 2.2, 3.75], .11, '#75654f');
k.cyl(E - 1.2, -2.55, g(E, -2.5), g(E, -2.5) + .62, .14, .14, 8, '#9a2f2a', { cap: true }); // fire extinguisher by the mouth
woodpile(k, -7.6, g(-7.6, 3.5), 3.5, 3.6, 1.25, .9); woodpile(k, -3.4, g(-3.4, 3.5), 3.5, 2.6, .95, .9);

// ---- workshop: long low mud-walled building below the kiln -------------------------------------------------------------------------
const WX = -1.6, WZ = 9.0, HX = 6.6, HZ = 2.85, w = k.at(WX, WZ, -.037), fy = max(g(WX, WZ + 2.8), g(WX - 3, WZ)) + .15, T = fy + 2.35, WOOD = '#6d5540';
w.box(-HX - .3, HX + .3, fy - 4, fy, -HZ - .3, HZ + .3, '#8c8070');
const faces = ['wall', 'door', 'window', 'open', 'wall', 'window'], wide = 2 * HX / 6;
for (const [a, z, list] of [[0, HZ, faces], [PI, HZ, ['wall', 'window', 'wall', 'door', 'wall', 'wall']]]) list.forEach((t, i) => {
  const q = w.at(0, 0, a).at(-HX + (i + .5) * wide, z);
  if (t === 'open') { for (const s of [-1, 1]) q.poly([[fy, -s], [fy, s], [T, s], [T, -s]].map(([y, d]) => [s * wide / 2, y, d * .8 - .8]), '#8c7354'); q.poly([[-wide / 2, fy, -1.6], [wide / 2, fy, -1.6], [wide / 2, T, -1.6], [-wide / 2, T, -1.6]], '#3b3026'); return; }
  bay(q, t, wide - .1, fy, T, { lod: 1, wood: WOOD, panel: '#b08d64', glow: t === 'window' });
});
for (const s of [1, -1]) for (const z of [-HZ / 2, HZ / 2]) bay(w.at(s * HX, z, s * PI / 2), 'wall', HZ - .1, fy, T, { lod: 1, wood: WOOD, panel: '#a9865e' });
for (let i = 0; i <= 6; i++) for (const z of [-HZ, HZ]) w.box(-HX + i * wide - .08, -HX + i * wide + .08, fy, T, z - .08, z + .08, WOOD);
for (const s of [1, -1]) { const t = [[s * HX, T, HZ], [s * HX, T, -HZ], [s * HX, T + 1.15, 0]]; w.poly(s > 0 ? t : t.reverse(), '#9b7b56'); }
for (const z of [-HZ, HZ]) w.beam([-HX - .3, T, z], [HX + .3, T, z], .16, .18, WOOD, { ends: 'both' });
gableRoof(w, -HX - .55, HX + .55, { yr: T + 1.45, ye: T + .02, zf: HZ + .75, zb: HZ + .75, hex: '#7f8280', worn: '#646663', wave: .42, rows: 2, wear: .3 });
// jars set out to dry along the workshop, and a few wasters by the kiln
range(16, i => { const x = -8.2 + (i % 8) * 1.6 + .3 * k.rng(), z = 13.1 + (i / 8 | 0) * .85, s = .55 + .5 * k.rng(); jar(k, x, z, g(x, z) - .04, s, { lid: i % 3 > 0 }); });
for (const [x, z, s] of [[9.5, 2.9, .7], [10.2, 3.3, .5], [-9.9, -3.2, .6]]) jar(k, x, z, g(x, z) - .03, s, { lid: false, hex: '#7a4d34' });

await finishSite(k.b, {
  id, name: '김제 부거리 옹기가마', en: 'Buge-ri Onggi Kiln, Gimje', gu: '김제', enGu: 'Gimje', lat, lon, ry, town: false, near: 1100, night: .9,
  footprint: [[-13.7, -4.4], [13.4, -4.4], [13.4, 4.6], [6.6, 5.2], [6.6, 14.6], [-9.2, 14.6], [-9.2, 5.2], [-13.7, 4.6]],
  coll: [[B - .9, E + .3, -1.6, 1.6, max(floor(B) + 1.8, 3)], [4, 7, 2.1, 4, 1.2], { pts: rect(WX - HX, WX + HX, WZ - HZ, WZ + HZ), h: T + 1.4 }, [-9.4, -2.1, 2.6, 3.5, g(-5, 3) + 1.2]],
  notes: `Documented (${KHS}79|0004030000000|35): built at the end of the Joseon period in a village of Catholic potters, hand made clay bricks on a natural slope, one long chamber 22.5 m long, 1.0 m wide and 1.6 m high inside, stoked through holes in the sides, with a workshop of 124 m2. `
    + 'The kiln roof follows the 26 x 8 m outline of the map. Estimated from the official photographs: earth flanks, brick front, small second kiln, stepped slate roof on log posts. The workshop has no photograph: it stands on a second mapped outline with a plain mud wall and slate roof. Number of stoking holes, flues, jars and wood are assumed.',
});
