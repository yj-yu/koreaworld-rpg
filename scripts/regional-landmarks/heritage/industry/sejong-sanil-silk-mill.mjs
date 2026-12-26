// Former Sanil silk mill, Jochiwon: two saw teeth of a filature of about 1927, clay plaster between thin posts, tiled roofs, a lean-to
// along the west gables and a small gabled annexe. The taller side of the second tooth carries the high windows to the north.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { rect } from '../../../lib/modern-kit.mjs';
import { range } from '../works/parts-site.mjs';
import { strut } from '../works/parts-steel.mjs';
import { COVER, slope } from '../modern-east/parts-roofs.mjs';
import { door, sash } from '../modern-east/parts-openings.mjs';
import { gableWall, line, panel, pitched } from './parts-gables.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { block, finish, onEdge } from './parts-site.mjs';

const { PI } = Math, k = new Kit({ seed: 754, rough: .92 }), CLAY = '#c4a274', PALE = '#d3c19c', POST = '#5d4b3b', STONE = '#8c857a';
const tile = { ...COVER.tile, lo: '#4d453d', hi: '#6e655a', ridge: '#3b352f', step: .34, under: '#54442f', edge: '#46382b' };
const HALF = 6.25, LONG = 17.6; // half width north to south, length of the listed hall
// The model origin is the middle of the west front: x runs to the south, z to the west.
const T1 = { L: [-6.95, 3.12], R: [-2.1, 5.75], E: [2, 3.3] }, T2 = { L: [1.55, 5], R: [3.7, 6.05], E: [6.95, 3.35] };
const roof1 = line(T1.L, T1.R, T1.E), roof2 = line(T2.L, T2.R, T2.E);

// ---- walls: plinth, clay plaster in frames, windows in pairs of sliding sashes -------------------------------------------------
k.box(-HALF - .06, HALF + .06, -3, .32, -LONG, .06, STONE, { skip: 'b' });
const studs = (f, xs, y0, high) => xs.forEach(x => f.box(x - .06, x + .06, y0, high(x), 0, .035, POST, { skip: 'nbt', amt: .15 }));
gableWall(k, -HALF, 1.9, .3, roof1, T1.R[0], CLAY);
const back2 = k.at(0, -1.3); gableWall(back2, 1.75, HALF, .3, roof2, T2.R[0], CLAY);
k.poly([[HALF, .3, 0], [HALF, .3, -1.3], [HALF, 3, -1.3], [HALF, 3, 0]], CLAY);
const north = k.at(-HALF, -LONG / 2, -PI / 2), south = k.at(HALF, -LONG / 2, PI / 2), run = LONG / 2;
for (const [f, side] of [[north, 0], [south, 1]]) {
  panel(f, -run, run, .3, 3.2, side ? PALE : CLAY); studs(f, range(13, i => -run + .08 + i * (LONG - .16) / 12), .3, () => 3.15);
  f.box(-run, run, 1.02, 1.12, 0, .03, POST, { skip: 'new' });
  for (const u of [-6.6, -2.2, 2.2, 6.6]) sash(f, u + (side ? .7 : 0), 1.18, 1.75, 1.2, { cols: 4, rows: 3, hex: '#8b7a63', border: .06, rail: 0, lit: u === 2.2 });
}
door(south.at(-4.6, 0), 0, 1.6, 2.25, { y: .3, hex: '#6d5943', trim: POST });

// ---- roofs -----------------------------------------------------------------------------------------------------------------
pitched(k, { ...T1, zf: .55, zb: -LONG, cover: tile, barge: '#4d3f33', ends: 'f' });
pitched(k, { ...T2, zf: -.75, zb: -LONG, cover: tile, barge: '#4d3f33', ends: 'f' });
// High windows of the second tooth, looking north over the first roof, from the valley up to its eave.
const light = k.at(1.78, -LONG / 2 - .65, -PI / 2), lr = run - .65;
panel(light, -lr, lr, 3.1, 4.95, '#6d5b45');
for (const i of range(8, n => n)) sash(light, -lr + (i + .5) * lr / 4, 3.95, lr / 4 - .28, .8, { cols: 4, rows: 2, hex: '#7a6a55', border: .06, rail: 0, lit: i % 3 === 1 });
const flip = t => { const m = ([x, y]) => [-x, y]; return line(m(t.E), m(t.R), m(t.L)); }, rear = k.at(0, -LONG, PI); // gables above the hall behind
gableWall(rear, -1.9, HALF, 3, flip(T1), -T1.R[0], CLAY); gableWall(rear, -HALF, -1.75, 3, flip(T2), -T2.R[0], CLAY);
k.box(1.45, 1.95, 3.3, 3.42, -LONG, -.8, '#4c4a45', { skip: 'b' }); // lead gutter in the valley
// Finials on both ridges and tiles laid down the edge of the front verges.
for (const [t, z] of [[T1, .55], [T2, -.75]]) { const [x, y] = t.R; k.box(x - .17, x + .17, y - .05, y + .3, z - .2, z + .06, tile.ridge); for (const q of [t.L, t.E]) k.beam([x, y + .12, z - .12], [q[0], q[1] + .12, z - .12], .24, .14, tile.ridge, { ends: 'q', under: false }); }

// ---- lean-to along the west gables: old tiles over thin posts, its wall set forward ------------------------------------------------
const W = k.at(0, 2.1), low = '#cdb68e', lean = { ...tile, lo: '#584c40', hi: '#7a6b5a', rows: 2, step: .27 };
k.box(-6.3, 2.1, -3, .25, 0, 2.14, STONE, { skip: 'bn' });
panel(W, -6.25, 2.1, .25, 2.55, low); studs(W, [-6.19, -4.25, -3.7, -2.05, -.95, -.35, 1.25, 2.04], .25, () => 2.5);
W.box(-6.25, 2.1, 2.42, 2.55, 0, .06, POST, { skip: 'nb' }); W.box(-3.7, -2.05, 1.2, 1.28, 0, .05, POST, { skip: 'new' });
for (const x of [-2.88, .45]) { sash(W, x, 1.42, 1.5, 1, { cols: 4, rows: 3, hex: '#5b4c3e', border: .06, rail: 0, glass: '#23282a' }); W.poly([[x + .02, 1.45, .06], [x + .72, 1.45, .06], [x + .72, 2.4, .06], [x + .02, 2.4, .06]], '#b9b7ab'); for (const y of [1.75, 2.08]) W.box(x, x + .74, y - .015, y + .015, .05, .075, '#6c5e4e', { skip: 'nb' }); }
for (const [x, s] of [[-6.25, -1], [2.1, 1]]) { const q = [[x, .25, 0], [x, .25, 2.1], [x, 2.55, 2.1], [x, 3.3, 0]]; k.poly(s < 0 ? q : q.reverse(), low); }
slope(k, [-6.95, 2.5, 2.75], [2.35, 2.5, 2.75], [-6.95, 3.42, .02], [2.35, 3.42, .02], lean, { t: .1 });
for (const x of range(18, i => -6.8 + i * .53)) k.beam([x, 2.5, 1.9], [x, 2.35, 2.68], .06, .08, '#5a4a3a', { ends: 'q', top: false });
// Cracks and the damp foot of the plaster.
for (const [x, y, w, h] of [[-5.6, .3, 1.1, .55], [-1.7, .3, .7, .4], [1.3, .3, .7, .7]]) W.poly([[x, y, .008], [x + w, y, .008], [x + w * .8, y + h * .7, .008], [x + w * .3, y + h, .008]], '#a98f69');

// ---- gabled annexe on the right, its ridge towards the front ----------------------------------------------------------------------
const A = k.at(4.25, 2.7), AL = [-2.15, 2.75], AR = [.15, 4.05], AE = [2.2, 2.85], ar = line(AL, AR, AE);
k.box(2.4, 6.15, -3, .25, -1.3, 2.74, STONE, { skip: 'b' });
gableWall(A, -1.85, 1.9, .25, x => Math.min(ar(x), 3.05), AR[0], low, { drop: .02 }); studs(A, [-1.79, -.9, -.05, .85, 1.84], .25, () => 2.85);
// Broken gable: brick infill and rafters show where the plaster has gone.
gableWall(A, -1.75, 1.8, 2.9, ar, AR[0], '#74503d'); A.box(-1.85, 1.9, 2.85, 3, 0, .08, POST, { skip: 'nb' });
for (const [x, y] of [[-1, 3.05], [-.55, 3.2], [0, 3.05], [.5, 3.25], [.95, 3.05], [.1, 3.45]]) A.box(x - .19, x + .19, y, y + .13, 0, .03, '#96644a', { skip: 'nb', amt: .2 });
A.beam([.9, 1.6, .06], [1.4, 2.75, .06], .06, .1, POST); door(A, -.48, .8, 1.95, { y: .25, n: 1, hex: '#7c6a52', trim: POST });
for (const [x, s] of [[2.4, -1], [6.15, 1]]) { const f = k.at(x, .7, s * PI / 2); panel(f, -2, 2, .25, 2.85, low); studs(f, [-1.9, -.6, .7, 1.9], .25, () => 2.8); }
pitched(A, { L: AL, R: AR, E: AE, zf: .5, zb: -4.4, cover: lean, barge: '#5b4838', ends: 'f', thick: .1 });

// ---- the long hall behind on the same outline, plainly rebuilt for the art centre ---------------------------------------------------
const H = k.at(0, -LONG), hr = { L: [-6.75, 3.75], R: [0, 6.2], E: [6.75, 3.75] }, ZINC = { ...COVER.tin, lo: '#4b5053', hi: '#5b6164', ridge: '#3b4043', under: '#5c5a55', edge: '#34383a' }, D = 22.7;
H.box(-HALF, HALF, -3, 3.85, -D, .02, '#8e6248', { skip: 'btn', low: .85 }); H.at(0, -D, PI).box(-HALF, HALF, -3, 3.85, -.1, 0, '#8e6248', { skip: 'btnew' });
gableWall(H.at(0, -D, PI), -HALF, HALF, 3.8, line(hr.L, hr.R, hr.E), 0, '#7d5540'); gableWall(H.at(0, .02), -HALF, HALF, 3.8, line(hr.L, hr.R, hr.E), 0, '#7d5540');
pitched(H, { ...hr, zf: .35, zb: -D - .3, cover: ZINC, barge: '#34383a', board: .3 });
for (const s of [-1, 1]) { const f = H.at(s * HALF, -D / 2, s * PI / 2); for (const u of range(6, i => -9 + i * 3.6)) { sash(f, u, .5, 2.2, 2.7, { cols: 3, rows: 2, hex: '#2f3335', border: .05, rail: 0, lit: u > 0 && u < 4 }); f.box(u + 1.62, u + 1.98, -.2, 3.7, 0, .14, '#7a523e', { skip: 'nbt' }); } }

// Wire fence of the plot in front, weeds along it.
const F = range(7, i => -7.6 + i * 2.5);
F.forEach((x, i) => { strut(k, [x, -1.5, 4.6], [x, 1.9, 4.6], .08, '#5d5f5c'); if (i < 6 && i !== 4) for (const y of [.15, .75, 1.3, 1.8]) for (const s of [1, -1]) { const q = [[x, y, 4.6], [x + 2.5, y, 4.6], [x + 2.5, y + .025, 4.6], [x, y + .025, 4.6]]; k.poly(s > 0 ? q : q.reverse(), '#8a8d89'); } });
for (const [x, z, r] of [[-7.4, 1.4, .8], [-7.8, -2.5, 1], [-7.7, -6, .7], [-4.6, 3.6, .45], [-1.2, 3.8, .4]]) shrub(k, x, z, r, { y: -r * .3, hex: '#8a7a4c', sub: r > .7 ? 1 : 0, seed: r * 10 | 0 });

const at = onEdge(36.597881, 127.299695, [-15.9, -4.1], [-14.2, 8.3]);
await finish(k, { id: 'sejong-sanil-silk-mill', name: '세종 구 산일제사 공장', en: 'Former Sanil Silk Mill, Sejong', gu: '세종특별자치시', lat: at.lat, lon: at.lon, ry: at.ry, code: '79-754, Sejong',
  footprint: rect(-6.4, 6.4, -40.7, 3.3), coll: [block(HALF, 20.2, 5, 0, -20.2), block(4.2, 1.05, 3, -2.1, 1.05), block(1.9, 1.35, 3.6, 4.25, 1.35)], near: 1500,
  known: 'silk reeling hall of about 1927, 220 m2, saw tooth roof with high windows on the north, school of the Jochiwon girls during the war. Clay plaster with thin posts, two gables of unequal slope, tiled lean-to with two sliding windows and the damaged annexe follow the photograph taken before the repair.',
  guess: 'the mapped outline (40 x 12.5 m) is longer than the listed hall, which is taken as its western 17.6 m. The rest is drawn as a plain hall of the present art centre. That the photographed gables face west, the heights and the size of the high windows are estimates.' });
