// Former Janghang rice store, Seocheon: one hall under three parallel gables, reinforced concrete posts with spreading heads showing in
// the wall between corrugated sheets, a dark band at the eaves, boxed porches of the present cultural centre.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { rect } from '../../../lib/modern-kit.mjs';
import { range } from '../works/parts-site.mjs';
import { COVER } from '../modern-east/parts-roofs.mjs';
import { line, pitched } from './parts-gables.mjs';
import { boxPorch, corrugated, drain, fanUnit, grille, headedPost } from './parts-cladding.mjs';
import { finish, onEdge } from './parts-site.mjs';

const { PI } = Math, k = new Kit({ seed: 591, rough: .7 });
const at = onEdge(36.008281, 126.695775, [-19.4, 10.3], [16.5, 13.4]), X = at.w / 2, D = 27, BAY = at.w / 3, EAVE = 5.3, PEAK = 8.55;
const SHEET = '#676e65', BAND = '#25282a', FOOT = '#9c8468', DARK = { ...COVER.tin, step: .55, rows: 1, round: .3, lo: '#373c42', hi: '#454b52', ridge: '#24272a', under: '#565a58', edge: BAND, rw: .5, rh: .1 };
const gables = [-BAY, 0, BAY], post = 4.55, base = .85;

// Body: brick and rubble foot, inner core behind the sheets, corrugated sheets between the posts, band at the height of the eaves.
k.box(-X, X, -3, base, -D, 0, FOOT, { skip: 'bt', amt: .04, low: .8 });
const front = k, back = k.at(0, -D, PI), right = k.at(X, -D / 2, PI / 2), left = k.at(-X, -D / 2, -PI / 2);
const doors = new Map([[front, gables.map(g => [g - .4, 3.2])], [right, [[-8.6, 2.6], [.2, 3], [8.8, 2.4]]], [left, [[4.5, 2.6]]], [back, [[-BAY, 2.6]]]]);
function wall(f, half, roofLine) {
  const n = Math.round(half * 2 / 2.95), step = half * 2 / n;
  range(n, i => {
    const a = -half + i * step, b = a + step; corrugated(f, a, b, base, EAVE - .02, { hex: SHEET });
    // Two courses of old brick show above the ground where the render has fallen.
    f.box(a + .5, a + 1.7, .25 + (i % 3) * .12, .5 + (i % 3) * .12, 0, .012, '#8a6148', { skip: 'nbt', amt: .16 });
  });
  range(n + 1, i => { const x = Math.max(-half + .24, Math.min(half - .24, -half + i * step)); headedPost(f, x, post, { head: i && i < n ? 1.05 : .5, hex: i % 2 ? '#a0937f' : '#8f8778' }); });
  f.box(-half, half, base - .02, base + .1, 0, .07, '#4b4a45', { skip: 'nb' }); f.box(-half - .1, half + .1, EAVE - .5, EAVE + .06, 0, .13, BAND, { skip: 'n', amt: .02 });
  if (roofLine) for (const g of gables) corrugated(f, g - BAY / 2, g + BAY / 2, EAVE, x => roofLine(x - g) - .1, { hex: '#61685f', z: .02 });
}
const profile = line([-BAY / 2, EAVE + .1], [0, PEAK], [BAY / 2, EAVE + .1]);
wall(front, X, profile); wall(back, X, profile); wall(right, D / 2); wall(left, D / 2);
for (const [f, list] of doors) for (const [x, w] of list) boxPorch(f, x, w, 2.75, 1.5, { leaves: w > 3 ? 4 : 2, lit: f === front || f === right });

// Three roofs side by side: valleys with box gutters, verges boarded in black, ridges with a flat vent.
gables.forEach((g, i) => {
  const side = s => (Math.abs(g + s * BAY / 2) > X - .1 ? [s * (BAY / 2 + .5), EAVE - .15] : [s * BAY / 2, EAVE + .1]);
  pitched(k.at(g, 0), { L: side(-1), R: [0, PEAK], E: side(1), zf: .45, zb: -D - .45, cover: DARK, barge: BAND, board: .5, thick: .12 });
  k.at(g, -D / 2).box(-.32, .32, PEAK + .06, PEAK + .3, -D / 2 + 1.5, D / 2 - 1.5, '#2c3034', { skip: 'b' });
  if (i) { k.box(g - BAY / 2 - .22, g - BAY / 2 + .22, EAVE + .02, EAVE + .16, -D - .4, .4, '#1d2022', { skip: 'b' }); for (const f of [front, back]) drain(f, (f === front ? 1 : -1) * (g - BAY / 2), EAVE + .1, .3); }
});
for (const [f, xs] of [[right, [-D / 2 + .5, -4.4, 4.6, D / 2 - .5]], [left, [-D / 2 + .5, -4.4, 4.6, D / 2 - .5]]]) { f.beam([-D / 2 - .4, EAVE - .2, .55], [D / 2 + .4, EAVE - .2, .55], .15, .13, BAND, { ends: 'both' }); for (const x of xs) drain(f, x, EAVE - .2, .5); }

// Fittings of today: grilles, fan units, a switch box, notice board by the first door.
grille(right, 3, 3.1, .75, .85); grille(right, -5.6, 3.1, .75, .85); grille(back, 6, 3, .9, .7);
for (const x of [11.4, -2.6]) fanUnit(right, x, .1); fanUnit(right, 5.4, .1, { w: .8, h: 1.7, hex: '#7f929b' }); for (const x of [-3, -1.8, 4]) fanUnit(back, x, .1);
front.box(BAY + 2.6, BAY + 3.2, 1.35, 2.15, .09, .15, '#8c6a45', { skip: 'n' }); front.poly([[BAY + 2.65, 1.4, .155], [BAY + 3.15, 1.4, .155], [BAY + 3.15, 2.1, .155], [BAY + 2.65, 2.1, .155]], '#ded9cb');
// Paved strip with a kerb along the front.
k.box(-X - .6, X + .6, -1.5, .06, .02, 2.6, '#a5a196', { skip: 'nb' }); k.box(-X - .6, X + .6, -1.5, .12, 2.6, 2.8, '#c2beb3', { skip: 'b' });

await finish(k, { id: 'seocheon-janghang-rice-store', name: '서천 구 장항미곡창고', en: 'Former Janghang Rice Store, Seocheon', gu: '서천', lat: at.lat, lon: at.lon, ry: at.ry, code: '79-591, Seocheon',
  footprint: rect(-X - .6, X + .6, -D - .5, 2.8), coll: [[-X, X, -D, 0, 8], ...gables.map(g => [g - 2.2, g + 1.4, 0, 1.4, 3])], near: 1600,
  known: 'store for the rice shipped from Janghang harbour, 1,010 m2, unusual reinforced concrete posts that carry timber trusses joined along the hall. Three gables to the road, posts with spreading heads between corrugated sheets, black band, boxed porches and downpipes follow the photographs of the repaired building.',
  guess: 'plan from the mapped outline (972 m2, 36 x 27 m). Eaves, ridge height, the spacing of the posts and the openings of the rear and west walls are estimates.' });
