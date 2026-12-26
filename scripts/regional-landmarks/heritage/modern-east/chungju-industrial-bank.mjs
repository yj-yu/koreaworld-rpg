// Former Chungju branch of the Joseon Siksan Bank, 1933: rendered timber frame, slate mansard roof with a dormer on each front, heavy portal
// between tall paired windows under a scalloped band. Shown as on the old photograph, before the render was taken off.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { COVER, hip } from './parts-roofs.mjs';
import { door, frame, sash } from './parts-openings.mjs';
import { core, faces } from './parts-walls.mjs';
import { paving } from './parts-yard.mjs';
import { block, finish } from './parts-site.mjs';

const k = new Kit({ seed: 1933, rough: .86 }), R = '#c3beb0', HI = '#d6d2c6', LOW = '#9d998e', STEEL = '#59615f', X = 6.85, Z = 7.2, top = 7.5;
core(k, X, Z, top, R, { plinth: 1, out: .1, base: LOW });
const F = faces(k, X, Z), [S, E, N, W] = F.map(f => f[1]);
const band = (f, a, b, y0, y1, d, c = HI) => f.box(a, b, y0, y1, 0, d, c, { skip: 'n' });
// Horizontal joints of the render, cornice in three steps, corner piers.
for (const [, f, w] of F) {
  for (let y = 1.5; y < 6.2; y += .5) f.poly([[-w, y, .006], [w, y, .006], [w, y + .025, .006], [-w, y + .025, .006]], '#a9a497');
  band(f, -w - .1, w + .1, 1, 1.12, .14); band(f, -w - .1, w + .1, 6.95, 7.12, .12); band(f, -w - .22, w + .22, 7.12, 7.32, .24); band(f, -w - .34, w + .34, 7.32, 7.5, .36);
}
// Tall window bay: long lower sash, plain panel, upper light, slender piers at both sides.
const bay = (f, x, lit) => {
  const w = 1.12; sash(f, x, 1.45, w, 2.95, { cols: 3, rows: 6, hex: STEEL, border: .06, rail: .5, lit }); sash(f, x, 4.86, w, 1.05, { cols: 3, rows: 2, hex: STEEL, border: .06, rail: 0, lit });
  f.box(x - w / 2, x + w / 2, 4.46, 4.8, 0, .05, LOW, { skip: 'new' }); band(f, x - w / 2 - .14, x + w / 2 + .14, 1.27, 1.39, .16);
  for (const s of [-1, 1]) f.box(x + s * (w / 2 + .16) - .09, x + s * (w / 2 + .16) + .09, 1.12, 6.05, 0, .13, HI, { skip: 'nb' });
};
// Scalloped band: a ledge with a row of rounded drops, as on both photographs.
const scallops = (f, a, b, y = 6.42) => {
  band(f, a - .1, b + .1, y, y + .14, .2); const n = Math.round((b - a) / .36), w = (b - a) / n;
  for (let i = 0; i < n; i++) { const c = a + w * (i + .5), r = w * .42; f.poly([[c - r, y, .15], [c - r, y - .14, .15], [c - r * .55, y - .27, .15], [c + r * .55, y - .27, .15], [c + r, y - .14, .15], [c + r, y, .15]], k.v(HI, .05)); f.poly([[c - r * .55, y - .27, .15], [c - r * .55, y - .27, 0], [c + r * .55, y - .27, 0], [c + r * .55, y - .27, .15]], LOW); }
};
for (const [x, lit] of [[-4.75, 0], [-3.25, 1], [3.25, 0], [4.75, 1]]) bay(S, x, !!lit); scallops(S, -5.5, 5.5);
for (const [i, x] of [-2.5, -.7, 1.1, 2.9, 4.7].entries()) bay(E, x, i === 2); scallops(E, -6.2, 5.5); // side street
for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) bay(W, x, false); scallops(W, -5.4, 5.4); for (const x of [-4.6, 0, 4.6]) sash(N, x, 1.6, 1.3, 1.6, { cols: 3, rows: 4, hex: STEEL }); for (const x of [-4.6, 0, 4.6]) sash(N, x, 4.8, 1.3, 1.1, { cols: 3, rows: 2, hex: STEEL });
// Side entrance near the front corner of the side street.
door(E, -4.75, 1.25, 2.7, { y: .75, hex: '#4d4238', trim: LOW, glaze: .35, rows: 5 }); band(E, -5.65, -3.85, 3.6, 3.85, .5); E.box(-5.55, -3.95, -1, .73, 0, .55, LOW); E.box(-5.55, -3.95, -1, .38, .55, .95, LOW); sash(E, -4.75, 4.86, 1.12, 1.05, { cols: 3, rows: 2, hex: STEEL, rail: 0 });

// Portal: 3.9 m wide block .55 m out with a stepped reveal, door in the middle, three short windows over it.
for (const s of [-1, 1]) { S.box(s * 1.5 - .45, s * 1.5 + .45, -3, 5.05, 0, .55, HI, { skip: 'nb' }); S.box(s * 1 - .1, s * 1 + .1, .7, 4.15, 0, .38, R, { skip: 'nb' }); }
S.box(-1.05, 1.05, 4.15, 5.05, 0, .55, HI, { skip: 'n' }); S.box(-2.08, 2.08, 5.05, 5.25, 0, .68, HI, { skip: 'n' }); S.box(-.5, .5, 4.4, 4.75, .55, .6, LOW, { skip: 'n' });
S.poly([[-.9, .7, .1], [.9, .7, .1], [.9, 4.15, .1], [-.9, 4.15, .1]], '#2c2a27'); door(S.at(0, .1), 0, 1.6, 2.55, { y: .72, hex: '#4d4238', trim: LOW, glaze: .3, rows: 4, lit: true }); sash(S.at(0, .1), 0, 3.42, 1.6, .6, { cols: 4, rows: 1, rail: 0, hex: STEEL, lit: true });
for (const [i, d] of [.6, .95, 1.3, 1.65].entries()) S.box(-1.35 - i * .12, 1.35 + i * .12, -1, .7 - i * .175, i ? d - .35 : 0, d + .1, '#aaa69b', { skip: 'nb' });
for (const x of [-1.25, 0, 1.25]) { sash(S, x, 5.4, .85, .62, { cols: 2, rows: 1, rail: 0, hex: STEEL, border: .06, lit: x === 0 }); }

// Mansard: steep slated skirt, low hipped top, a dormer in the middle of each side.
const lower = hip(k, { X: X + .1, Z: Z + .1, top: top + .1, pitch: 1.55, over: .22, iz: Z - .95, cover: COVER.slate }), upper = hip(k, { X: lower.x - .1, Z: lower.z - .1, top: lower.y - .12, pitch: .22, over: .18, cover: { ...COVER.slate, rows: 3 } });
for (const [f, d] of [[S, 1], [E, 1], [W, 1]]) {
  const D = f.at(0, -.95 * d), y = top + .35; D.box(-.85, .85, y - .3, y + 1.25, -.6, .55, '#8a8578', { skip: 'nb' }); sash(D.at(0, .55), 0, y + .15, 1.25, .85, { cols: 4, rows: 2, rail: 0, hex: HI, lit: f === S });
  D.box(-1.02, 1.02, y + 1.25, y + 1.4, -.75, .74, COVER.slate.ridge, { skip: '' }); frame(D.at(0, .55), -.62, .62, y + .15, y + 1, .08, .08, HI);
}
// Notice case at the corner of the side street, as on the old photograph, and the paved strip in front.
paving(k, -6.9, 6.9, Z + .1, Z + 2.3, .05, { step: 1.1 });
for (const x of [4.3, 6.1]) k.box(x - .05, x + .05, -.5, 2.3, 8.35, 8.45, '#54483c'); k.box(4.2, 6.2, 1.05, 2.15, 8.33, 8.47, '#5f5244', { skip: '' }); k.poly([[4.3, 1.12, 8.48], [6.1, 1.12, 8.48], [6.1, 2.05, 8.48], [4.3, 2.05, 8.48]], '#d8d3c4'); k.box(4.05, 6.35, 2.2, 2.3, 8.1, 8.7, '#463b31', { skip: '' });

await finish(k, { id: 'chungju-industrial-bank', name: '구 조선식산은행 충주지점', en: 'Former Joseon Siksan Bank, Chungju Branch', gu: '충주', lat: 36.970526, lon: 127.934846, ry: -Math.PI / 2, code: '79-683, Chungju',
  footprint: [[-7.6, -8], [7.5, -8], [7.5, 9.7], [-7.6, 9.7]], coll: [block(X, Z, upper.y), [-2.1, 2.1, Z, Z + .6, 5.2], [4.2, 6.2, 8.3, 8.5, 2.3]],
  known: 'branch finished in December 1933, timber frame with rendered walls, mansard roof, tall windows and restrained art deco ornament. Portal, paired windows, scalloped band, cornice and dormers follow the old photograph in the record and the ones of 2017.',
  guess: 'the front faces the street in the west, read from the aerial photograph; heights from proportions, the rear and the north side. The house behind the bank, part of the listed 375 m2, has no mapped outline and is not modelled.' });
