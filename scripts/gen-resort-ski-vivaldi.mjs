// Base of the Vivaldi resort in Hongcheon: tall white condominium slab with a green glass slot, lower gabled block, L shaped
// block under teal roofs, square service hall and the ski house along the foot of the runs.
// Evidence and estimates: contributions/assets/resort-ski-vivaldi.json. Plan points are metres, x east and z south.
import { range, Resort } from './regional-landmarks/gangwon/ski-kit.mjs';

const s = new Resort('resort-ski-vivaldi', { seed: 6455, emissive: [.92, .68, .38] });
const white = '#dcdad2', cream = '#e2d6bd', pink = '#cda88d', stone = '#8f8a80', brown = '#6b4a3a', teal = '#7fb3a4', glassy = ['#1f5a4c', '#2a6d5b', '#19493f', '#357b67'];
const mid = (a, b, t = .5) => a.map((v, i) => v + (b[i] - v) * t), turn = (a, b) => Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
/** Frame on the wall from a to b at fraction t, +z out of the wall. */
const on = (a, b, t, y, fn) => { const m = mid(a, b, t); s.at(m[0], y, m[1], turn(a, b), fn); };
/** Tall slot of green glass between two pylons, rising above the roof line. */
const slot = (w, side, h, top, depth) => {
  for (const [x, u] of [[-w / 2 - side[0] / 2, side[0]], [w / 2 + side[1] / 2, side[1]]]) s.box(x, 0, .9 - depth / 2, u, h + top, depth + 1.8, white, { skip: 'b' });
  s.box(0, h - 5, .9 - depth / 2, w, h + top - 1.2, depth + 1.8, white, { bottom: true });
  const n = 3, m = Math.round((h - 12) / 6); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = -w / 2 + w * i / n, y = 7 + (h - 12) * j / m; s.face([[x + .1, y, 1], [x + w / n - .1, y, 1], [x + w / n - .1, y + (h - 12) / m - .3, 1], [x + .1, y + (h - 12) / m - .3, 1]], glassy[(i * 3 + j * 5) % 4]); }
  s.face([[-w / 2, 0, .45], [w / 2, 0, .45], [w / 2, h, .45], [-w / 2, h, .45]], '#c9d2cc');
};

// tall slab: 20 storeys, flat roof with parapet and end turrets
const slab = [[1, 25], [11, 29], [20, 41], [-15, 85], [-60, 134], [-73, 127], [-78, 119], [-58, 95], [-64, 90], [-25, 44], [-19, 49]], SY = -3, SH = 62;
s.block(slab, { y: SY, skirt: 9, h: SH, ground: 6, floor: 3.1, wall: white, base: stone, trim: '#efece4', bay: 10, lit: .12, short: 14 }); s.flat(slab, SY + SH, { trim: '#e6e4dc', deck: '#6fae9f' });
on([-57.7, 136], [22.3, 43], .56, SY, () => { slot(19, [6, 12], SH, 9, 13); s.glazing(-17, 23, .4, 6.2, 9, 2, { z: 4.6, lit: .4 }); s.box(3, 6.2, 2.4, 44, 7.6, 5.6, '#cfcac0', { bottom: true }); for (const x of [-19, 25]) s.box(x, -6, 2.6, 2.4, 6.3, 5, '#b9b3a7', { top: false }); });
for (const [x, z] of [[-68, 122], [8, 36]]) s.at(x, SY + SH, z, .86, () => s.box(0, 0, 0, 9, 5.5, 8, white));

// lower block of two staggered wings with shallow brown gables and its own glass slot at the joint
const low = [[23, 1], [41, 16], [68, -16], [80, -7], [117, -57], [98, -71], [64, -25], [50, -31]], LY = -5, LH = 37;
s.block(low, { y: LY, skirt: 9, h: LH, ground: 4.6, floor: 3.05, wall: '#d6d5cd', base: stone, trim: '#e9e7df', bay: 9, lit: .12, short: 13 });
for (const [x, z, hx, hz] of [[45.5, -7.5, 21, 11.6], [89, -39, 31, 11.8]]) s.at(x, LY, z, .925, () => s.gable(hx, hz, LH, 4.6, { color: '#8a5a43', trim: '#d9d5ca', wall: '#d6d5cd', pitch: 7, over: 1.4 }));
s.at(77.6, LY, -3.8, .925, () => { slot(5, [2.6, 2.6], LH, 9, 12); s.at(0, 0, -5, Math.PI / 2, () => s.gable(7.4, 5.4, LH + 9, 2.4, { color: '#8a5a43', trim: '#d9d5ca', wall: white, pitch: 6, over: .6, window: false })); });
const annex = [[60, -58], [77, -79], [93, -66], [74, -42]]; s.block(annex, { y: LY, skirt: 9, h: 22, ground: 4.6, floor: 3.3, wall: '#c9cbc2', base: stone, style: 'window', bay: 7, short: 12, piers: false }); s.flat(annex, LY + 22, { deck: '#2f9a72' });

// L shaped block: cream walls, steep teal roofs with rows of gabled dormers, pyramid over the corner
const ell = [[-74, 157], [-121, 210], [-61, 262], [-53, 252], [-104, 208], [-61, 169]], EH = 33;
s.block(ell, { y: 0, skirt: 9, h: EH, ground: 7.5, floor: 3.1, wall: cream, base: pink, trim: '#f2ebdb', style: 'window', bay: 6.7, lit: .15, short: 12 });
for (const [a, b, hz, n, dz] of [[[-109, 201], [-66, 162], 8.4, 5, .8], [[-114, 207.5], [-57, 257], 6.9, 8, .8]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2; on(a, b, .5, EH, () => { s.gable(L, hz, 0, 7.6, { color: teal, trim: '#cfe0d8', wall: cream, pitch: 9, over: .7 }); for (const k of [0, Math.PI]) s.at(0, 0, 0, k, () => range(n, i => s.at(-L + (i + .5) * 2 * L / n, .2, hz * dz + .9, 0, () => s.dormer(0, 4.2, 1.9, hz * .6, { color: teal, wall: cream, trim: '#d8e6df' })))); }); }
s.at(-113, EH, 204, .84, () => { s.box(0, -1, 0, 17, 1.6, 17, cream); for (const k of range(4, i => i)) s.at(0, 0, 0, k * Math.PI / 2, () => s.face([[-9.6, 1.5, 9.6], [9.6, 1.5, 9.6], [0, 12, 0]], teal, { vary: .1 })); });
s.at(-58, -1.5, 193, .84, () => { for (const x of [-6, 6]) for (const z of [-6, 6]) s.box(x, -4, z, .9, 5, .9, cream, { top: false }); s.box(0, 5, 0, 15, 5.8, 15, '#d8e6df', { bottom: true }); for (const k of range(4, i => i)) s.at(0, 0, 0, k * Math.PI / 2, () => s.face([[-7.5, 5.8, 7.5], [7.5, 5.8, 7.5], [0, 8.2, 0]], teal)); });

// square hall behind it: plain walls under a pale ribbed roof with two hatches
const hall = [[-134, 103], [-189, 165], [-136, 212], [-81, 149]], HY = 4;
s.block(hall, { y: HY, skirt: 12, h: 10.5, ground: 4.6, floor: 5, wall: '#cfc7b6', base: stone, style: 'window', bay: 19, lit: .1 }); s.flat(hall, HY + 10.5, { deck: '#b9a68b', trim: '#d8cfbe' });
s.at(-135, HY + 10.5, 157.3, .845, () => { for (const x of [-30, -15, 0, 15, 30]) s.box(x, 0, 0, .7, .35, 80, '#c9b89d'); for (const x of [-6, 8]) s.box(x, 0, 2, 10, 1.6, 8, '#7a7468'); });

// ski house: pink gabled range with arched bays toward the runs, pale metal halls beside it
const KY = -5.5, AX = .87;
const range1 = [[106, 134], [63, 185], [87, 205], [130, 154]], range2 = [[79, 143], [50, 166], [62, 180], [92, 151]];
for (const [p, eave] of [[range1, 8], [range2, 6.5]]) s.block(p, { y: KY, skirt: 7, h: eave, ground: 3.4, floor: 3.6, wall: '#d9a992', base: '#b98d78', trim: '#e9d5c4', style: 'window', bay: 5.6, lit: .3, piers: false });
s.at(96.5, KY, 169.5, AX, () => { s.gable(33.4, 15.6, 8, 6.2, { color: brown, trim: '#8a6a58', wall: '#d9a992', pitch: 8 }); range(9, i => s.at(-29 + i * 7.25, 7.2, 16.4, 0, () => s.dormer(0, 5, 1.2, 8, { color: brown, wall: '#e3bfa9', trim: '#ead9c8', lit: .5 }))); s.box(0, -4, 21, 60, .3, 9, '#a08a76'); s.glazing(-30, 30, .3, 3.2, 12, 1, { z: 15.9, lit: .45 }); });
s.at(71, KY, 161.5, .7, () => { s.gable(20.5, 9, 6.5, 4.6, { color: '#8a5f4c', trim: '#8a6a58', wall: '#d9a992', pitch: 8 }); s.at(0, 0, 0, Math.PI, () => range(6, i => s.at(-17 + i * 6.8, 6, 9.6, 0, () => s.dormer(0, 4, 1, 5, { color: '#8a5f4c', wall: '#e3bfa9', trim: '#ead9c8' })))); });
const metal = [[88, 146], [116, 160], [124, 169], [165, 119], [166, 108], [178, 95], [150, 70]], lodge = [[173, 58], [162, 72], [183, 89], [194, 75]];
s.block(metal, { y: KY, skirt: 7, h: 9, ground: 4.4, floor: 4.2, wall: '#8d7663', base: '#7b6f64', trim: '#d9dbd6', style: 'band', bay: 8, lit: .35, short: 9 }); s.flat(metal, KY + 9, { deck: '#b9bbb3', trim: '#e3e4df' });
s.block(lodge, { y: KY, skirt: 7, h: 12, ground: 5, floor: 3.4, wall: '#bfc1ba', base: '#7b6f64', trim: '#d9dbd6', style: 'band', bay: 8 }); s.flat(lodge, KY + 12, { deck: '#cdd1cc' });
s.at(143, KY + 9, 117, AX, () => s.box(0, 0, 0, 34, .25, 22, '#2f7d4c')); s.at(127, KY + 9, 122, AX, () => s.box(0, 0, 0, 22, 3, 18, '#a7a9a2'));
s.at(147, KY + 9, 107, AX - Math.PI / 2, () => { const p = range(6, i => [Math.cos(Math.PI * i / 5) * 4.4, Math.sin(Math.PI * i / 5) * 2.6]); for (let i = 0; i < 5; i++) s.face([[-21, p[i][1], p[i][0]], [21, p[i][1], p[i][0]], [21, p[i + 1][1], p[i + 1][0]], [-21, p[i + 1][1], p[i + 1][0]]], '#e4dfd4'); for (const k of [-1, 1]) { const f = p.map(([z, y]) => [k * 21, y, z]); s.face(k > 0 ? f.reverse() : f, '#d3cec3'); } });
s.at(103, KY, 141, AX, () => { s.box(0, 0, 0, 5.6, 17, 5.6, '#9db4bd'); s.pane(-1, 1, 10, 14.5, 2.85, .5); s.gable(2.8, 2.8, 17, 4.2, { color: '#a9c0c8', trim: '#dfe6e6', wall: '#9db4bd', over: .5, window: false }); });
await s.save(); console.log(JSON.stringify(s.colliders()));
