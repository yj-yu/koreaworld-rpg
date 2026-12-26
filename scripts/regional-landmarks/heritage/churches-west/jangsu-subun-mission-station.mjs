// Subun mission station of Jangsu Catholic Church, 1920s: basilica in a timber frame, white panels, red sheet roof with its gable to the front.
// Run: node scripts/regional-landmarks/heritage/churches-west/jangsu-subun-mission-station.mjs
import { finishSite, prism, rect } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { facing } from './parts-wall.mjs';
import { boulders, flight, shrub, yard } from './parts-stone.mjs';
import { frameWall, gabledHip, wallCross } from './parts-timber.mjs';

const k = new Kit({ seed: 1913, rough: .84, emissive: [.8, .6, .34] }), b = k.b;
const WOOD = '#8a4326', WHITE = '#ebe9e2', RED = ['#b5463a', '#b04338', '#b9493d'], CEMENT = '#a8a49a', SLAB = '#b4ada0';
const L = 1.35, F = L + .42, X = 4.65, Z = 7.4, H = 2.75, Y1 = F + H, side = Math.PI / 2;

// ---- platform of cement on the slope, yard before the front -------------------------------------------------------------
prism(b, rect(-X - 1.25, X + 1.3, -Z - 1.1, Z + 1.5), -5, L, CEMENT, { roofHex: SLAB });
prism(b, rect(-X - 1.32, X + 1.37, -Z - 1.17, Z + 1.57), L - .14, L - .02, '#99958b', { bottom: true });
yard(b, [[-X - 1.4, Z + 7], [X + 2.6, Z + 7], [X + 2.6, Z + 1.4], [-X - 1.4, Z + 1.4]], L - .5, 6, '#b3aa97', '#857d6c');
flight(b, -.1, Z + 1.5, 2.4, L - .02, L - .5, { n: 2, tread: .4, deep: .3, hex: SLAB });
prism(b, rect(-1.25, 1.15, Z + .1, Z + .75), L, L + .2, SLAB); prism(b, rect(-1, .9, Z + .1, Z + .42), L + .2, L + .38, '#a39c8f');
boulders(b, [[X + 2.6, Z + 7, -1.6], [X + 2.6, Z + 1.4, -1.6]], 0, L - .5, { size: .8 });

// ---- walls: cement foot with vents, white panels, windows between narrow panels ------------------------------------------
prism(b, rect(-X + .03, X - .03, -Z + .03, Z - .03), L - .2, F, '#a39f97', { top: false });
prism(b, rect(-X + .12, X - .12, -Z + .12, Z - .12), F, Y1, '#3a332d', { top: false });
const low = [0, 1, .05, .98, 'panel'], sash = (u, v, o) => [u, v, .98, 2.1, 'window', { cols: 4, rows: 3, bar: '#55392c', ...o }];
const windowBay = lit => [low, [0, .2, .98, 2.1, 'panel'], sash(.2, .8, { lit }), [.8, 1, .98, 2.1, 'panel'], [0, 1, 2.1, H, 'panel']];
const doorBay = [[0, .42, .05, .98, 'panel'], [0, .42, .98, 2.1, 'window', { cols: 2, rows: 3, bar: '#55392c' }], [.42, 1, .05, 2.1, 'door', { hex: '#4c2f25', cols: 2, bar: '#3b241c' }], [0, 1, 2.1, H, 'panel']];
const frontDoor = [[0, .2, .05, .98, 'panel'], [0, .2, .98, 2.1, 'panel'], [.8, 1, .05, .98, 'panel'], [.8, 1, .98, 2.1, 'panel'], [.2, .8, .05, 2.1, 'door', { hex: '#2f2623', cols: 2, bar: '#46352d' }], [.2, .8, 2.1, H - .12, 'window', { cols: 5, rows: 2, lit: true }], [0, .2, 2.1, H, 'panel'], [.8, 1, 2.1, H, 'panel']];
const opt = { wood: WOOD, hex: WHITE, post: .2 }, front = [-X, -1.62, 1.62, X], long = Array.from({ length: 7 }, (_, i) => -Z + 2 * Z * i / 6);
frameWall(k.at(0, Z), front, F, Y1, [windowBay(false), frontDoor, windowBay(true)], opt);
frameWall(k.at(0, -Z, Math.PI), front, F, Y1, [windowBay(false), windowBay(true), windowBay(false)], opt);
for (const s of [1, -1]) frameWall(k.at(s * X, 0, s * side), long, F, Y1, long.slice(1).map((_, i) => ((s > 0 ? i : 5 - i) === 2 ? doorBay : windowBay(i % 3 === 0))), { ...opt, ends: [false, false] });
for (const [r, half, d] of [[0, X, Z], [Math.PI, X, Z], [side, Z, X], [-side, Z, X]]) {
  const f = k.at(0, 0, r); for (let u = -half + .8; u < half - .3; u += 1.65) f.box(u, u + .17, L + .13, L + .27, d - .02, d - .01, '#2d2a27', { skip: 'newtb' });
}

// ---- roof -------------------------------------------------------------------------------------------------------------
const roof = k.at(0, 0, side), R = gabledHip(roof, { EX: Z + 1.15, EZ: X + 1.15, eave: Y1 + .02, rise: 2.95, split: .56, lift: .16, sag: .18, skin: 'sheet', tones: RED, wallX: Z, wallZ: X, plate: Y1, soffit: '#77513a', rafter: '#8a5334', tip: '#ddd6c6',
  step: .52, inset: .42, gable: '#ad4237', barge: '#a33c32', ridge: { hex: '#a5392f', cap: '#a5392f', w: .22, h: .18, crest: true } });
wallCross(k.at(0, R.gableX), 0, R.gableY + .32, .85, '#e3ddd2', .035);

// ---- the hill side: rough boulders above the path beside the wall, a spring pipe post, shrubs -----------------------------
boulders(b, [[-X - 2.9, Z + .5], [-X - 2.3, -1], [-X - 2.3, -Z - 1]], 1.2, L + 1.35, { size: 1, tones: ['#7f827f', '#8c8e89', '#71756f', '#9a9a92', '#686c66'], lean: .3 });
facing(b, [[-X - 2.2, L + 1.3, -Z - 1], [-X - 2.2, L + 1.3, -1], [-X - 5.2, L + 1.9, -1], [-X - 5.2, L + 1.9, -Z - 1]], '#6f7a4a', [0, 1, 0]); facing(b, [[-X - 2.2, L + 1.3, -1], [-X - 2.8, L + 1.3, Z + .5], [-X - 5.2, L + 1.9, Z + .5], [-X - 5.2, L + 1.9, -1]], '#75804e', [0, 1, 0]);
facing(b, [[-X - 2.8, L + 1.3, Z + .5], [-X - 5.2, L + 1.9, Z + .5], [-X - 5.2, -3, Z + .5], [-X - 2.8, -3, Z + .5]], '#6b6a55', [0, 0, 1]);
facing(b, [[-X - 2.2, L + 1.3, -Z - 1], [-X - 5.2, L + 1.9, -Z - 1], [-X - 5.2, -3, -Z - 1], [-X - 2.2, -3, -Z - 1]], '#6b6a55', [0, 0, -1]); facing(b, [[-X - 5.2, L + 1.9, -Z - 1], [-X - 5.2, L + 1.9, Z + .5], [-X - 5.2, -3, Z + .5], [-X - 5.2, -3, -Z - 1]], '#6b6a55', [-1, 0, 0]);
for (const [x, z, r, h] of [[-8.8, 5.6, .8, 1], [-9, 1.5, 1, 1.3], [-8.7, -4.5, 1.1, 1.2]]) shrub(b, x, L + 1.4, z, r, h, z + 9, '#56703a');

await finishSite(b, { id: 'jangsu-subun-mission-station', name: '장수성당 수분공소', en: 'Subun Mission Station, Jangsu Catholic Church', gu: '장수', enGu: 'Jangsu', lat: 35.59058, lon: 127.49974, ry: .2, night: .9, town: false,
  footprint: [[-9.9, -9.2], [6.6, -9.2], [7.4, 14.6], [-6.2, 14.6], [-9.9, 8.2]], coll: [[-X, X, -Z, Z, 7.2], [-X - 1.25, X + 1.3, -Z - 1.1, Z + 1.5, L], [-9.8, -X - 2.3, -Z - 1, Z + .5, L + 1.4]],
  notes: 'Korea Heritage Service open API (https://www.khs.go.kr), record 79-0001890000000: hanok church of the 1920s in a village of Catholic refugees, three bays wide and six bays long, nave and aisles divided by two rows of posts, 137 m2. The map has no outline here: the plan of 9.3 x 14.8 m follows from bays and area. Heading estimated from the contour of the slope and the two official photographs, which also give colours, openings and roof. Heights are estimates.' });
