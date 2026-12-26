// Old classroom building of Jukhyang primary school, Okcheon, 1936: one long range of red painted weatherboards under a plain metal roof,
// white windows in threes, a lean-to over the gable entrance, pruned pines in front.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { COVER, gable, gutter, pent } from './parts-roofs.mjs';
import { door, louvre, sash } from './parts-openings.mjs';
import { boards, core, faces } from './parts-walls.mjs';
import { cloudPine, paving, planter, shrub } from './parts-yard.mjs';
import { block, finish } from './parts-site.mjs';

const k = new Kit({ seed: 1936, rough: .82 }), half = Math.PI / 2, RED = '#8f3f30', TRIM = '#7a3428', X = 14.7, Z = 4.45, top = 3.55, WHITE = '#e6e5dc';
const ROOF = { ...COVER.tin, lo: '#8b9890', hi: '#a3afa6', ridge: '#7d8a82', edge: '#6e3327', under: '#a06a55', step: .5, round: .1 };
core(k, X, Z, top, RED, { plinth: .45, base: '#b9b3a7' });
const F = faces(k, X, Z), [S, E, N, W] = F.map(f => f[1]), peak = top + .5 * Z;
for (const [s, f, w] of F) {
  const end = s === 'e' || s === 'w';
  boards(f, .45, top, w, { hex: RED, h: .19, amt: .09 }); if (end) boards(f, top, peak - .05, y => w - (y - top) / .5, { hex: RED, h: .19, amt: .09 });
  for (const u of [-w + .07, w - .07]) f.box(u - .08, u + .08, .45, top, 0, .07, TRIM, { skip: 'nbt' });
  f.box(-w, w, .42, .52, 0, .09, TRIM, { skip: 'ne' });
}
// Four classrooms: threes of tall windows, an entrance with a small hood between the second and third room and one near the right end.
const threes = (f, x, lit) => { for (const d of [-1.35, 0, 1.35]) sash(f, x + d, 1.12, 1.2, 1.75, { cols: 3, rows: 4, hex: WHITE, border: .07, rail: .5, lit }); f.box(x - 2.2, x + 2.2, .94, 1.04, 0, .15, TRIM, { skip: 'n' }); f.box(x - 2.2, x + 2.2, 2.96, 3.06, 0, .12, TRIM, { skip: 'n' }); };
for (const [i, x] of [-12, -7, -2, 5.2].entries()) threes(S, x, i === 1); for (const [i, x] of [-12, -7, -2, 3, 8].entries()) threes(N, x, i === 3); sash(N, 12.6, 1.4, 1.2, 1.2, { cols: 3, rows: 3, hex: WHITE });
for (const [x, w] of [[1.6, 1.5], [10.2, 1.8]]) { door(S, x, w, 2.25, { y: .47, hex: '#d9d8ce', trim: WHITE, glaze: .42, lit: x > 5 }); S.box(x - w / 2 - .3, x + w / 2 + .3, -1.5, .46, 0, .9, '#cfcabd'); S.box(x - w / 2 - .3, x + w / 2 + .3, -1.5, .24, .9, 1.25, '#c4bfb2'); pent(S.at(x, 0), -w / 2 - .35, w / 2 + .35, 2.95, 3.15, .8, { cover: ROOF }); }
sash(S, 13, 1.12, 1.2, 1.75, { cols: 3, rows: 4, hex: WHITE, sill: TRIM });

// Gable end on the right: deep lean-to roof on posts over the entrance, low boarded screen, vent and sign board above it.
const L = E.at(-.2, 0); pent(L, -3.4, 3.4, 2.75, 3.6, 2.3, { cover: ROOF }); for (const x of [-3.2, 0, 3.2]) L.box(x - .08, x + .08, -1.5, 2.75, 2, 2.16, TRIM, { skip: 'nb' });
L.beam([-3.3, 2.66, 2.08], [3.3, 2.66, 2.08], .12, .16, TRIM, { ends: 'both' }); for (const x of [-3.2, 3.2]) L.beam([x, 2.7, 0], [x, 2.66, 2.08], .1, .14, TRIM);
door(L, 0, 1.9, 2.2, { y: .2, hex: '#d9d8ce', trim: WHITE, glaze: .45 }); L.box(-3.5, 3.5, -1.5, .2, 0, 2.5, '#bfb9ac');
for (const x of [-2.4, 2.4]) sash(L, x, 1.15, 1, 1.3, { cols: 3, rows: 3, hex: WHITE }); boards(L.at(1.75, 2.06), .2, 1.15, 1.4, { hex: RED }); boards(L.at(1.75, 2.04, Math.PI), .2, 1.15, 1.4, { hex: RED });
louvre(E, 0, 4.35, .8, .55, { hex: TRIM }); louvre(W, 0, 4.35, .8, .55, { hex: TRIM }); for (const x of [-2.4, 0, 2.4]) sash(W, x, 1.12, 1.2, 1.5, { cols: 3, rows: 4, hex: WHITE });
const r = gable(k, { X, Z, top, pitch: .5, over: .6, end: .55, cover: ROOF, board: '#6e2f24' });
for (const [f, p] of [[S, [-14.4, 7.8, 14.4]], [N, [-14.4, 0, 14.4]]]) gutter(f, -X - .5, X + .5, r.eave, .6, p, { hex: '#7b3a2d', wall: 0 });

// Red kerbed beds along the front, pines and round shrubs, light paved forecourt.
for (const [a, b] of [[-14.6, .5], [2.8, 8.8], [11.6, 14.6]]) planter(k, a, b, Z + .9, Z + 3, .42, { hex: '#b4604c' });
paving(k, .5, 2.8, Z + .9, Z + 4.4, .06, { step: 1.1, hex: '#c9b39c' }); paving(k, 8.8, 11.6, Z + .9, Z + 4.4, .06, { step: 1.1, hex: '#c9b39c' });
[[-13, 3], [-8.6, 3.4], [-4.2, 2.9], [5.4, 3.5], [13.2, 3.1]].forEach(([x, h], i) => cloudPine(k, x, Z + 1.95, h, { seed: i + 1, y: .36 }));
[[-11, .55], [-6.4, .5], [-2, .6], [-.4, .45], [3.6, .5], [7.6, .6]].forEach(([x, s], i) => shrub(k, x, Z + 2.1, s, { y: .36, seed: i, hex: i % 3 ? '#61793c' : '#7d7a3a' }));

await finish(k, { id: 'okcheon-jukhyang-school', name: '옥천 죽향초등학교 구 교사', en: 'Old School Building of Jukhyang Elementary School, Okcheon', gu: '옥천', lat: 36.313128, lon: 127.578077, ry: -1.8899, code: '79-57, Okcheon',
  footprint: [[-15.4, -5.3], [17.7, -5.3], [17.7, 5.4], [15.2, 9], [-15.2, 9]], coll: [block(X, Z, r.y), [X, 17.1, -3.3, 3.7, .2], [-14.6, .5, 5.35, 7.45, .45], [2.8, 8.8, 5.35, 7.45, .45], [11.6, 14.6, 5.35, 7.45, .45]],
  known: 'school building of 1936, one storey, 264.46 m2 (the mapped outline is 30 x 9.5 m), kept much as built. Red weatherboards, white windows, metal gable roof, lean-to at the gable end, kerbed beds and pines follow the photograph.',
  guess: 'heights, the number and spacing of windows and doors, the rear and the far gable. The photograph shows only one corner; the front is taken to face the school yard.' });
