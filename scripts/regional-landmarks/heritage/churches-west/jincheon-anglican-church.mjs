// Jincheon Anglican Church, 1923: basilica under a tiled hanok roof, brick below and plaster above, crosses in the gable, moved to a terrace on the hill.
// Run: node scripts/regional-landmarks/heritage/churches-west/jincheon-anglican-church.mjs
import { finishSite, flat, prism, rect } from '../../../lib/modern-kit.mjs';
import { C, Kit, roof } from '../../gangwon/wonju-hanok.mjs';
import { boulders, flight, shrub, statue, yard } from './parts-stone.mjs';
import { frameWall, wallCross } from './parts-timber.mjs';

const k = new Kit({ seed: 1923, rough: .86, emissive: [.8, .58, .3] }), b = k.b, side = Math.PI / 2;
const WOOD = '#46302a', BRICK = '#96543f', PLASTER = '#a9694c', ROSE = '#b08a7c', PALE = '#d9cbc2', FOOT = '#cdbfb4', DOOR = '#4e3028', EARTH = '#a08e66';
const L = 1.4, F = L + .42, X = 4.75, Z = 9.75, H = 3.05, Y1 = F + H;

// ---- terrace: earth shoulder over a wall of big blocks, stone steps at the right of the front ----------------------------
yard(b, [[-8.4, 14.6], [7.2, 14.6], [7.2, -11.6], [-8.4, -11.6]], L - .06, 7, EARTH, '#8f7f5e');
const BLUE = ['#8e938f', '#9c9f98', '#7d827f', '#a89f8d', '#8a8577', '#b0aa9b'];
boulders(b, [[-9.7, -11.6, -4.4], [-9.7, 2, -4.9], [-9.4, 16, -5.2], [-3, 16.2, -3.9], [2.3, 16.2, -2.4]], 0, L - .95, { size: 1.4, tones: BLUE }); boulders(b, [[4.3, 16.2, -1.4], [9.6, 16, .2]], 0, L - .6, { size: 1, tones: BLUE });
const shoulder = (p, q, r, s) => k.poly([[p[0], L - .95, p[1]], [q[0], L - .95, q[1]], [r[0], L - .06, r[1]], [s[0], L - .06, s[1]]], '#948258');
shoulder([-9.4, 16], [2.3, 16.2], [2.3, 14.6], [-8.4, 14.6]); shoulder([-9.7, -11.6], [-9.4, 16], [-8.4, 14.6], [-8.4, -11.6]); shoulder([4.3, 16.2], [9.6, 16], [7.2, 14.6], [4.3, 14.6]);
flight(b, 3.3, 14.3, 2, L - .06, -1.7, { n: 15, tread: .34, hex: '#a7a293', dark: '#79766b', deep: 3 });
for (const s of [-1, 1]) k.beam([3.3 + s * 1.12, L + .1, 14.2], [3.3 + s * 1.12, -1.6, 19.4], .24, .5, BLUE[1], { ends: 'both' });

// ---- frame: four bays at the front, eight along the sides ----------------------------------------------------------------
prism(b, rect(-X - .12, X + .12, -Z - .12, Z + .12), L - .4, F, FOOT); prism(b, rect(-X + .14, X - .14, -Z + .14, Z - .14), F, Y1, '#33291f', { top: false });
const xs = Array.from({ length: 5 }, (_, i) => -X + 2 * X * i / 4), zs = Array.from({ length: 9 }, (_, i) => -Z + 2 * Z * i / 8), M = 1.32, T = 2.55;
const windowBay = (hex, low, lit) => [[0, 1, .05, M, 'brick', { hex: low, joint: low === BRICK ? '#7b4434' : '#98766a' }], [0, .24, M, H, 'panel', { hex }], [.76, 1, M, H, 'panel', { hex }], [.24, .76, M, T, 'window', { cols: 3, rows: 4, lit, bar: '#5d4238' }], [.24, .76, T, H, 'panel', { hex }]];
const doorBay = m => [[0, 1, 2.25, H, 'panel', { hex: PLASTER }], ...[[m ? 0 : .72, m ? .28 : 1], [m ? .84 : 0, m ? 1 : .16]].map(([u, v]) => [u, v, .05, 2.25, 'brick', { hex: BRICK, joint: '#7b4434' }]), [m ? .28 : .16, m ? .84 : .72, .05, 2.25, 'door', { hex: DOOR, cols: 2, bar: '#6b4637' }]];
const opt = { wood: WOOD, post: .24, plate: .3 };
frameWall(k.at(0, Z), xs, F, Y1, [doorBay(true), windowBay(PLASTER, BRICK, true), windowBay(PLASTER, BRICK, false), doorBay(false)], opt);
frameWall(k.at(0, -Z, Math.PI), xs, F, Y1, [0, 1, 2, 3].map(i => (i % 3 ? [[0, 1, .05, M, 'brick', { hex: ROSE, joint: '#98766a' }], [0, 1, M, H, 'panel', { hex: ROSE }]] : windowBay(ROSE, ROSE, i === 0))), opt);
for (const s of [1, -1]) frameWall(k.at(s * X, 0, s * side), zs, F, Y1, zs.slice(1).map((_, i) => windowBay(ROSE, ROSE, i % 3 === 1)), { ...opt, ends: [false, false] });
const steps = u => { k.box(u - .8, u + .8, L - .2, L + .2, Z + .1, Z + .85, '#a7a293'); }; steps(-X + 1.35); steps(X - 1.35);

// ---- tiled roof with two rows of rafters, pale gable with three crosses ---------------------------------------------------
const EX = Z + 1.5, EZ = X + 1.5, split = .44, rise = 3.75, eave = Y1 + .22, pitch = s => eave + rise * (.62 * s + .38 * s * s);
Object.assign(C, { red: '#5a3d32', redDark: '#4a332b', green: '#4a332b', ochre: '#e2dccf', soffit: '#a08a78' }); // bare dark timber in place of temple colours
roof(k.at(0, 0, side), { EX, EZ, eave, rise, split, lift: .55, plate: Y1 + .1, wallX: Z, wallZ: X, pitch: .45, rows: 2, rafters: .5, double: 'all', lod: 1, rafterCol: '#4a332b', tip: '#e2dccf', gable: PALE });
for (const r of [0, Math.PI]) { const g = k.at(0, 0, r).at(0, EX - split * EZ - .43), y = pitch(split) + .28; wallCross(g, 0, y, 1.35, '#49302a', .055); for (const s of [-1, 1]) wallCross(g, s * 1.15, y + .05, .72, '#49302a', .04); }

// ---- the figure of Christ above the terrace at the right, planting -------------------------------------------------------
prism(b, [[9.3, 1.9], [14.3, 1.9], [13.2, -2.2], [10.4, -2.2]], -2, 4.3, '#cfccc4'); prism(b, rect(10.6, 13, -1.4, 1), 4.3, 4.9, '#d8d5cd'); statue(b, 11.8, 4.9, -.2, 4.4, { hex: '#e3e2dd', arms: 'wide' });
flat(b, rect(-1.2, 1.2, Z + .3, 14.3), L - .03, '#b2a47f');
for (const [x, z, r, h] of [[-7.2, 12.8, .7, .8], [6.2, -9.6, .9, 1.1], [-7.3, -8, .8, .9]]) shrub(b, x, L - .1, z, r, h, z + 30, '#6d6f3f');

await finishSite(b, { id: 'jincheon-anglican-church', name: '대한성공회 진천성당', en: 'Jincheon Anglican Church', gu: '진천', enGu: 'Jincheon', lat: 36.843213, lon: 127.442848, ry: -2.763, night: .9, town: false,
  footprint: [[-9.9, -11.8], [8.8, -11.8], [14.6, -2.6], [14.6, 2.4], [9.8, 16.4], [-9.9, 16.4]], coll: [[-X, X, -Z, Z, 8.6], [-8.6, 7.2, -11.6, 14.4, L], [9.4, 14.2, -2.2, 1.9, 9]],
  notes: 'Korea Heritage Service open API (https://www.khs.go.kr), record 79-0000080000000: 1923, hanok church with a basilica plan, four bays at the front and eight along the sides, 205 m2, entrances in the gable front. Plan and heading from the mapped outline of 9.5 x 19.5 m. Terrace, steps, colours and the figure of Christ follow the official photograph of the present place, not the older one with yellow plaster. Estimated: which end is the front today (from the hill behind it), heights, the back wall.' });
