// Aircraft shelter at the foot of the hills of Sangnam, Miryang, about 1940: a flat concrete vault cast over a mound of earth covered with straw
// sacks, open to the plain, its tail sinking into the slope. Farmers closed the mouth with plastered walls and use it as a store.
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { infill, segment, shell } from './parts-vault.mjs';
import { frame, louvre } from './parts-openings.mjs';
import { finish, groundOf } from './parts-site.mjs';

const { PI, cos, max, min, sin } = Math, lat = 35.452411, lon = 128.747927, ry = PI - .2332, G = groundOf(lat, lon, ry), FLOOR = -.35;
const K = new Kit({ seed: 1940, rough: .95 }), k = K.at(0, 0, 0, FLOOR), z1 = 6.5, z0 = -6.5, fall = v => { const t = max(0, (v - .4) / .6); return t * t * (3 - 2 * t); };
const span = v => 6.8 - 1.5 * fall(v), rise = v => 3.1 - 1.15 * fall(v), mouth = segment(6.8, 3.1);
// Weathered top: dark streaks down both sides, moss and earth towards the tail and the feet.
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const tone = (u, v) => mix(mix('#9b9384', '#6b675d', .5 + .5 * sin(u * 61 + sin(v * 9) * 1.4)), '#646b43', min(.75, max(0, .9 * v - .35 + .35 * Math.abs(2 * u - 1) ** 3 + .18 * sin(u * 37 + v * 23))));
shell(k, { z0, z1, span, rise, tone });
// Thick lip over the mouth with the joints of its boards.
for (let i = 0; i < 24; i++) { const [a, b] = [i, i + 1].map(j => 2 * j / 24 - 1), A = segment(6.8, 3.1), B = segment(7.14, 3.44), P = [[...A.at(a), z1 + .16], [...A.at(b), z1 + .16], [...B.at(b), z1 + .16], [...B.at(a), z1 + .16]], back = p => [p[0], p[1], z1 - .5];
  k.poly(P, k.v('#857f73', .1)); k.poly([P[3], P[2], back(P[2]), back(P[3])], k.v('#79756a', .1)); k.poly([P[1], P[0], back(P[0]), back(P[1])], '#5f5b53'); }
// Prints of the straw sacks on the inside, seen under the lip.
for (let i = 1; i < 26; i++) for (let j = 0; j < 2; j++) { const s = segment(6.78, 3.07), [x, y] = s.at(2 * i / 26 - 1), [X, Y] = s.at(2 * (i + .82) / 26 - 1), a = z1 - .06 - j * .6, b = a - .52; k.poly([[X, Y, a], [x, y, a], [x, y, b], [X, Y, b]], k.v(j % 2 ? '#7f7a6e' : '#8b8577', .12)); }

// Mouth, 1.2 m behind the lip: plastered panels, concrete posts, dark openings, as on the photograph taken from the field.
const zw = z1 - 1.25, WHITE = '#d3d0c4', GREY = '#a5a196', wall = (a, b, y = 0, hex = WHITE, o) => infill(k, mouth, a, b, y, zw, hex, o);
wall(-6.7, -5.1, 0, GREY); wall(-4.5, -3.75, 0, GREY, { n: 2 }); wall(-3.75, -1.3, 0); wall(1.3, 2.05, 0, GREY, { n: 2 }); wall(2.05, 3.4, 0, WHITE, { n: 2, cap: 1.05 }); wall(2.05, 3.4, 2.1); wall(3.4, 6.7, 0);
wall(-1.3, 1.3, 2.35, GREY); wall(-5.1, -4.5, 1.9, GREY, { n: 2 });
k.box(-6.4, 6.4, 0, .02, z0 + 1, zw, '#4c463c', { skip: 'b' }); k.poly([[-6.3, 0, zw - 3.2], [6.3, 0, zw - 3.2], [5.2, 1.6, zw - 3.2], [2.6, 2.75, zw - 3.2], [-2.6, 2.75, zw - 3.2], [-5.2, 1.6, zw - 3.2]], '#23211e');
const M = k.at(0, zw); M.poly([[-2.95, 1.2, .012], [-2.05, 1.2, .012], [-2.05, 1.85, .012], [-2.95, 1.85, .012]], '#2a2926'); frame(M, -2.95, -2.05, 1.2, 1.85, .07, .06, '#8d897e'); louvre(M, 4.45, .95, .55, .5, { hex: '#77736a' });
for (const x of [-1.3, 0, 1.3]) M.box(x - .09, x + .09, 0, 2.42, -.12, .06, x ? '#8d8a80' : '#6a5744', { skip: 'nb' }); M.box(-1.3, 1.3, 2.28, 2.42, -.1, .1, '#7b7468', { skip: 'n' }); M.box(2.05, 3.4, 1, 1.1, 0, .1, GREY, { skip: 'n' });
const leaf = M.at(-1.2, .02, -1.1); leaf.box(0, 1.1, .05, 2.2, -.03, .03, '#77604a', { skip: 'b' }); for (const y of [.35, 1.1, 1.85]) leaf.box(.02, 1.08, y - .06, y + .06, .03, .06, '#5f4c3a', { skip: 'nb' });

// Levelled strip in front, stacked crates, poles, a tarpaulin over a heap at the left.
k.box(-7, 7, -3.4, 0, zw, 8.2, '#81745a', { skip: 'b' });
for (let i = 0; i < 9; i++) { const x = -3.6 + i * 1.02 + (i > 3 ? .8 : 0); if (x > -1.4 && x < 1.3) continue; for (let j = 0; j < 1 + i % 2; j++) k.box(x - .4, x + .4, j * .3, j * .3 + .28, 5.85, 6.45, ['#a99a7c', '#8fa0a3', '#b8b2a2'][(i + j) % 3], { amt: .1 }); }
for (let i = 0; i < 5; i++) k.beam([4.9 + i * .1, .08 + (i % 2) * .09, 7], [6.6, .1 + (i % 2) * .09, 7.35 - i * .08], .08, .08, '#8c7a60', { ends: 'both' });
addBlob(K.b, { x: -6.2, y: FLOOR + .3, z: 7.1, rx: 1.15, ry: .75, rz: .7, hex: '#4f7fa6', jit: .2, sub: 1, seed: 4 });
// Grass on the shell and brush along its feet on the real slope.
const tuft = (f, x, y, z, h, hex) => { for (let i = 0; i < 4; i++) { const a = i * PI / 4 + x, c = cos(a) * h * .13, s = sin(a) * h * .13, l = (f.rng() - .5) * h * 1.1; for (const d of [1, -1]) f.poly([[x - c * d, y - .05, z - s * d], [x + c * d, y - .05, z + s * d], [x + l, y + h * (.7 + f.rng() * .4), z + (f.rng() - .5) * h]], f.v(hex, .2)); } };
for (let i = 0; i < 46; i++) { const v = .02 + .95 * Math.sqrt(K.rng()), t = (K.rng() - .5) * 1.7, [x, y] = segment(span(v) + .25, rise(v) + .25).at(t); tuft(k, x, y, z1 + (z0 - z1) * v, .22 + K.rng() * .35, i % 3 ? '#8a8f58' : '#a89a66'); }
for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = 6 - 13.5 * (i / 26), x = s * (span(min(1, max(0, (z1 - z) / 13))) + .75 + K.rng() * .5); tuft(K, x, G(x, z), z, .5 + K.rng() * .5, '#7f8a4c'); }
for (const [x, z, r] of [[-7.4, 1.5, .8], [7.6, 3.2, .75], [7.4, -2.4, 1], [-6.9, -4.6, 1.05], [-2.6, -7.2, 1], [3.4, -7.3, 1.15]]) addBlob(K.b, { x, y: G(x, z) + r * .45, z, rx: r, ry: r * .75, rz: r, hex: '#5b6b39', jit: .22, sub: 1, seed: Math.round(r * 40 + x) });

await finish(K, { id: 'miryang-aircraft-shelter', name: '밀양 구 비행기 격납고', en: 'Former Aircraft Hangar, Miryang', gu: '밀양', lat, lon, ry, town: false, night: .6, code: '79-206, Miryang',
  footprint: [[-8, -7.6], [8, -7.6], [8, 8.4], [-8, 8.4]], coll: [{ pts: [[-7, 6.6], [7, 6.6], [7, 0], [5.6, z0], [-5.6, z0], [-7, 0]], h: FLOOR + 3.3 }],
  known: 'reinforced concrete vault of about 1940, one of two that remain, 176.8 m2 each. The Korean heritage wiki of the Academy of Korean Studies (https://dh.aks.ac.kr/~heritage/wiki ) gives an arch of 13.6 m, a length of 13 m, a height of 3 to 3.1 m, a slab of 25 cm and prints of straw sacks inside. The walled mouth, lip and overgrown top follow the photographs.',
  guess: 'the position. The official point (35.44295, 128.75057) lies on a wooded hillside at 100 m, while the photographs show fields, so the model stands on the mapped outline of 15 x 13 m next to the point of the wiki (35.45274, 128.74801). That the outline is the shelter follows from its size only. The front is taken to look downhill to the plain; the lower tail and the later walls are read from photographs of both shelters. The second one, about a village away, is not modelled.' });
