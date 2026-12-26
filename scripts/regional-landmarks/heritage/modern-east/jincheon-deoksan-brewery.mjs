// Deoksan brewery, Jincheon, 1930: tarred weatherboards, sheet metal roof in two tiers with a row of high vents between them,
// a gabled porch off centre and the row of arborvitae that shades the west front.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { COVER, gable, gutter, hip } from './parts-roofs.mjs';
import { door, louvre, sash } from './parts-openings.mjs';
import { boards, core, faces, timbers, triangle } from './parts-walls.mjs';
import { arborvitae, paving, planter, shrub } from './parts-yard.mjs';
import { block, finish } from './parts-site.mjs';

const k = new Kit({ seed: 1930, rough: .86 }), X = 8.1, Z = 6.85, top = 3.5, TAR = '#553e31', TRIM = '#2f4a3f', PALE = '#dcd8cb';
core(k, X, Z, top, TAR, { plinth: .42 });
for (const [s, f, w] of faces(k, X, Z)) {
  boards(f, .42, top, w, { hex: TAR });
  const posts = s === 's' ? [-w, -4.4, 3.8, w] : Array.from({ length: 6 }, (_, i) => -w + 2 * w * i / 5);
  timbers(f, posts, [1.02], .42, top, { hex: '#3a2a22', w: .13, d: .08, half: w, gaps: s === 's' ? [[-3.4, -1.2]] : s === 'n' ? [[-1.45, 1.45]] : [] });
  f.box(-w, w, top - .18, top - .04, 0, .07, '#3a2a22', { skip: 'new' });
}
const S = k.at(0, Z), N = k.at(0, -Z, Math.PI), E = k.at(X, 0, Math.PI / 2), W = k.at(-X, 0, -Math.PI / 2);
// Large windows behind white wooden grilles, as on the front.
for (const [x, lit] of [[-6.1, 0], [1.6, 1], [5.9, 0]]) sash(S, x, 1.15, 1.5, 1.7, { cols: 4, rows: 4, hex: PALE, bars: 9, lit: !!lit, sill: PALE });
for (const f of [E, W]) for (const x of [-5.45, 0, 5.45]) sash(f, x, 1.3, 1.3, 1.3, { cols: 4, rows: 3, hex: PALE });
for (const x of [-6.4, 6.4]) sash(N, x, 1.3, 1.6, 1.3, { cols: 4, rows: 3, hex: PALE }); door(N, 0, 2.6, 2.5, { y: .1, hex: '#51685c', trim: TRIM });

// Porch: posts, gable towards the yard, pale double door with a glazed top light.
const px = -2.3, P = k.at(px, Z + .85, Math.PI / 2);
door(S, px, 1.9, 2.2, { y: .16, hex: '#cfd0c8', trim: TRIM, n: 2 }); sash(S, px, 2.52, 1.9, .42, { cols: 4, rows: 1, rail: 0, hex: TRIM, lit: true });
for (const s of [-1, 1]) { k.box(px + s * 1.7 - .08, px + s * 1.7 + .08, .1, 3, Z + 1.55, Z + 1.71, TRIM); k.beam([px + s * 1.7, 2.3, Z + 1.63], [px + s * 1.15, 2.95, Z + 1.63], .08, .1, TRIM); }
k.beam([px - 1.85, 3.02, Z + 1.63], [px + 1.85, 3.02, Z + 1.63], .14, .18, TRIM, { ends: 'both' });
gable(P, { X: .85, Z: 1.7, top: 3.1, pitch: .42, over: .35, end: .25, cover: COVER.tin, board: TRIM });
boards(k.at(px, Z + 1.66), 3.1, 3.8, y => 1.7 - (y - 3.1) / .42, { hex: '#8f9a8c', h: .14 });

// Lower roof on all four sides, the vent storey, then the hip and gable roof on top.
const low = hip(k, { X, Z, top, pitch: .45, over: .8, iz: 3.7, cover: COVER.tin }), vx = low.x - .35, vz = low.z - .35, vy = low.y + 1.05;
core(k, vx, vz, vy, TAR, { plinth: low.y - .1, out: 0, deep: -low.y + .6, base: TAR });
for (const [, f, w] of faces(k, vx, vz)) { const n = Math.round(w * 2 / 1.5); boards(f, low.y - .2, vy, w, { hex: TAR }); for (let i = 0; i < n; i++) louvre(f, -w + 2 * w * (i + .5) / n, low.y + .2, 1.05, .6, { hex: i % 3 ? '#6a5648' : PALE }); }
const up = hip(k, { X: vx, Z: vz, top: vy, pitch: .45, over: .65, iz: 1.75, cover: COVER.tin }), gx = up.x - .3;
const roof = gable(k, { X: gx, Z: up.z, top: up.y - .17, pitch: .55, over: 0, end: .3, cover: COVER.tin });
for (const [r, s] of [[Math.PI / 2, 1], [-Math.PI / 2, -1]]) { const g = k.at(s * gx, 0, r); triangle(g, up.z, up.y - .1, roof.y - .06, '#54433a'); louvre(g, 0, up.y + .1, .9, .42, { hex: '#6a5648' }); }
for (const [, f, w] of faces(k, X + .8, Z + .8)) gutter(f, -w, w, low.eave, 0, [-w + 1, w - 1], { wall: -.8 });

// Kerbed beds with a hedge, the paved way in between them, and the tree row.
for (const [a, b] of [[-8.6, px - 1.5], [px + 1.5, 8.6]]) { planter(k, a, b, 8.7, 10.2, .5); const n = Math.round((b - a) / .62); for (let i = 0; i < n; i++) shrub(k, a + (b - a) * (i + .5) / n, 9.85, .48, { y: .42, h: .36, hex: '#74703f', seed: i + 3 }); }
paving(k, px - 1.45, px + 1.45, Z, 10.2, .1, { step: .95 });
[[-7.6, 7.4], [-5.2, 6.8], [.3, 7.1], [2.5, 7.8], [5, 7], [7.7, 7.5]].forEach(([x, h], i) => arborvitae(k, x, 9.25, h, { y: .4, seed: i + 1, r: 1.05, clear: h * .4, tone: { hex: '#5b6540', shadeHex: '#3e4a30', sunHex: '#80804f' } }));

await finish(k, { id: 'jincheon-deoksan-brewery', name: '진천 덕산양조장', en: 'Deoksan Brewery, Jincheon', gu: '진천', lat: 36.908263, lon: 127.508646, ry: -1.6322, code: '79-58, Jincheon',
  footprint: [[-9, -7.9], [9, -7.9], [9, 10.3], [-9, 10.3]], coll: [block(X, Z, roof.y), block((px + 7.1) / 2, .75, .5, (px - 10.1) / 2, 9.45), block((7.1 - px) / 2, .75, .5, (px + 10.1) / 2, 9.45)],
  known: 'single storey timber brewery of 1930, hip and gable sheet metal roof, high windows for ventilation, weatherboards, 347.1 m2. The front with white grilles, gabled porch and trees follows the photograph.',
  guess: 'the mapped outline at the official point (17.5 x 15 m) is taken as the main hall, the rest of the listed area is not modelled; heights, the vent storey, the sides and the rear.' });
