// Jipyeong brewery, Yangpyeong: plaster between red brown posts under a clay tile roof along the street, and behind it the tall
// dark brewing hall whose gable and vents stand over the front roof. A willow grows at the kerb.
import { addWillowTree } from '../../../lib/heritage-park-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { COVER, gable, hip, rafters } from './parts-roofs.mjs';
import { door, louvre, sash } from './parts-openings.mjs';
import { core, courses, faces, timbers, triangle } from './parts-walls.mjs';
import { jar } from './parts-yard.mjs';
import { finish } from './parts-site.mjs';

const k = new Kit({ seed: 1925, rough: .84 }), WOOD = '#6b3527', PLASTER = '#ddd8cb', BLACK = '#33383b', top = 3.15;
const METAL = { ...COVER.tin, lo: '#3a3f42', hi: '#4b5154', ridge: '#24282a', edge: '#24282a', under: '#5f5a50', step: .8 };
const half = Math.PI / 2;

// Street range: 21.4 x 5.6 m, posts every 1.8 m or so, small paned windows, a tall green door left of the middle.
const F = k.at(.8, 5.5), X = 10.7, Z = 2.8, P = Array.from({ length: 13 }, (_, i) => -X + 2 * X * i / 12), mid = i => (P[i] + P[i + 1]) / 2, S = F.at(0, Z);
core(F, X, Z, top, PLASTER, { plinth: .35, base: '#a5a094' });
for (const [s, f, w] of faces(F, X, Z)) timbers(f, s === 's' ? P : [-w, 0, w], s === 's' ? [.42, 2.3, top - .1] : [.42, 1.5, top - .1], .35, top, { hex: WOOD, half: w, w: .17, gaps: s === 's' ? [1, 3].map(i => [mid(i) - .75, mid(i) + .75]) : s === 'e' ? [[.6, 2]] : [] });
door(S, mid(3), 1.35, 2.25, { hex: '#24483c', trim: '#1d3a31', n: 1, y: .1 }); S.box(mid(3) - .7, mid(3) + .7, -1, .1, 0, .8, '#a8a396');
for (const [i, lit] of [[4, 1], [6, 0], [8, 0], [10, 1]]) sash(S, mid(i), 1.15, 1.25, 1.05, { cols: 4, rows: 3, hex: WOOD, rail: 0, lit: !!lit });
// Sheet panels between the posts.
for (const i of [5, 7]) for (let j = 0; j < 3; j++) { const a = mid(i) - .75 + j * .5; S.poly([[a, .55, .025], [a + .47, .55, .025], [a + .47, 2.18, .025], [a, 2.18, .025]], k.v('#9a9d98', .05)); }
door(S, mid(1), 1.3, 2.1, { hex: '#8f9490', trim: '#73797a', n: 2, y: .12 });
door(F.at(X, 0, half), 1.3, 1.2, 2.1, { hex: '#5b4433', n: 1, y: .1 }); sash(F.at(-X, 0, -half), -1.3, 1.6, .9, .55, { cols: 3, rows: 1, rail: 0, hex: WOOD });
const front = hip(F, { X, Z, top, pitch: .47, over: .85, iz: 1.35 }), fr = gable(F, { X: front.x - .3, Z: front.z, top: front.y - .17, pitch: .55, over: 0, end: .3 });
for (const s of [-1, 1]) triangle(F.at(s * (front.x - .3), 0, s * half), front.z, front.y - .1, fr.y - .05, '#cfc8b8');
rafters(S, -X, X, 0, top, .85, .47, { step: .45, hex: '#6d5240' });

// Brewing hall: 21.4 x 11 m, low mud brick walls outside, the middle carried up to a second roof with its own vents.
const H = k.at(.8, -2.7), hx = 10.7, hz = 5.4, low = 3; core(H, hx, hz, low, PLASTER, { plinth: .35, base: '#a5a094' });
for (const [s, f, w] of faces(H, hx, hz)) {
  if (s === 's') continue;
  const n = s === 'n' ? 8 : 4;
  courses(f, -w + .1, w - .1, .4, 1.45, { w: .42, h: .21 }); timbers(f, Array.from({ length: n + 1 }, (_, i) => -w + 2 * w * i / n), [1.5, low - .1], .35, low, { hex: WOOD, half: w, gaps: s === 'n' ? [[2.75, 5.15]] : [] });
  for (const u of s === 'n' ? [-6.7, -1.35, 6.7] : [-1.4]) louvre(f, u, 1.75, 1.3, .8, { hex: WOOD });
}
door(H.at(0, -hz, Math.PI), 3.95, 2.2, 2.4, { hex: '#5f655f', y: .1 });
const skirt = hip(H, { X: hx, Z: hz, top: low, pitch: .36, over: .6, iz: 3.3, cover: METAL });
gable(H.at(6.75, 0), { X: 1.8, Z: 3.3, top: skirt.y - .17, pitch: .36, over: 0, end: 0, cover: METAL }); triangle(H.at(8.52, 0, half), 3.3, skirt.y - .05, skirt.y + 1.15, BLACK);
const T = H.at(-1.75, 0), tx = 6.75, tz = 3.3, y0 = 3.5, y1 = 6.1;
core(T, tx, tz, y1, BLACK, { plinth: y0, deep: -2.9, out: 0, base: BLACK });
const main = gable(T, { X: tx, Z: tz, top: y1, pitch: .5, over: .75, end: .55 });
for (const [s, f, w] of faces(T, tx, tz)) {
  const n = Math.round(w * 2 / .42), end = s === 'e' || s === 'w', h = u => (end ? y1 + .02 + .5 * (w - Math.abs(u)) : y1); // standing seam cladding up into the gables
  if (end) triangle(f, w, y1 - .01, main.y - .1, BLACK);
  for (let i = 0; i <= n; i++) { const u = -w + 2 * w * i / n; f.box(u - .025, u + .025, y0, h(u), 0, .045, '#454b4e', { skip: 'nbt' }); }
  if (end) louvre(f, 0, 6.15, 1.1, .7, { hex: '#50575a' });
  else for (const u of [-4.6, -1.5, 1.5, 4.6]) sash(f, u, 4.95, 1.7, .75, { cols: 5, rows: 1, rail: 0, hex: '#596063', lit: u === 1.5 });
}
// Boiler chimney, willow with a stone ring at the kerb, jars at the left end.
k.cyl(9.2, -6.2, 2.5, 7.2, .24, .2, 8, '#8e8b84', { cap: true }); k.cyl(9.2, -6.2, 7.2, 7.32, .32, .32, 8, '#6f6c66', { cap: true });
addWillowTree(k.b, { x: 4.2, z: 9.9, scale: .98, seed: 25, detail: 'low' }); k.cyl(4.2, 9.9, -1, .16, .95, .9, 8, '#a39d90', { cap: true });
for (const [x, z, s] of [[-9.4, 9, .8], [-8.5, 9.05, .7], [-9, 9.7, .62]]) jar(k, x, z, s);

await finish(k, { id: 'yangpyeong-jipyeong-brewery', name: '양평 지평양조장', en: 'Jipyeong Brewery, Yangpyeong', gu: '양평', lat: 37.474775, lon: 127.635337, ry: -.3068, code: '79-594, Yangpyeong',
  footprint: [[-11.6, -9.4], [12.6, -9.4], [12.6, 9.6], [-11.6, 9.6]], coll: [[-9.9, 11.5, -8.1, 8.3, fr.y], [3.8, 4.6, 9.5, 10.3, 4]],
  known: 'one building of 427.7 m2 on the mapped outline (23 x 18.5 m), Korean frame joined with a Japanese one over a wide hall, high windows for ventilation, mud brick in part of the outer wall. The plaster and post front, clay tiles, dark raised hall and the willow follow the photograph.',
  guess: 'the division of the plan, all heights, the side and rear walls, the chimney and the jars.' });
