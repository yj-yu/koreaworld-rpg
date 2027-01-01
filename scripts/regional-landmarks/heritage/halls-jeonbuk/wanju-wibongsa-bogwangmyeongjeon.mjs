// Bogwangmyeongjeon of Wibongsa, Wanju: three wide bays under a hip and gable roof, fully painted, on field stone terraces.
// Run: node scripts/regional-landmarks/heritage/halls-jeonbuk/wanju-wibongsa-bogwangmyeongjeon.mjs
import { rect } from '../../../lib/modern-kit.mjs';
import { Kit, C } from '../../gangwon/wonju-hanok.mjs';
import { slope, range, tones, finish } from './parts-site.mjs';
import { terrace, steps } from './parts-base.mjs';
import { doorBay, wallBay, sideDoor } from './parts-doors.mjs';
import { hall, props } from './parts-frame.mjs';
import { nameBoard } from './parts-boards.mjs';
import { shrub } from './parts-yard.mjs';

const lat = 35.910494, lon = 127.256788, ry = -2.663 + Math.PI, G = slope(lat, lon, ry), k = new Kit({ seed: 1828, rough: .86 });
tones({ soffit: '#5e7f74', red: '#86382c', green: '#2f7a62', greenHi: '#8fc0a2', teal: '#38808c', ochre: '#cf9a4e' });
const bx = [3.9, 4.5, 3.9], bz = [2.8, 3.6, 2.8], X = 6.15, Z = 4.6, base = .6;
const T = Math.max(G(0, Z + 4) + .1, range(G, -X - 1.4, X + 1.4, -Z - 1, Z + 1.4).hi - base), y = T + base, zf = Z + 5.2;
// yard wall of field stones with a planted ledge, then the low base of the hall
terrace(k, { x0: -X - 3.7, x1: X + 3.7, z0: -Z - 2, z1: zf, top: T, G, opt: { size: .8, deep: 4 }, floor: '#cfc8b8' });
terrace(k, { x0: -X - 1.6, x1: X + 1.6, z0: -Z - 1.6, z1: Z + 1.8, top: y, G: () => T, opt: { size: .55, deep: 1 }, floor: '#cbc4b4' });

const DOOR = '#3f9a80', leafs = n => (f, w, a, b) => doorBay(f, w, a, b, { leaves: n, pattern: 'grid', pitch: .2, open: 2.5, sill: .28, frame: DOOR, bar: '#2f7d66', paper: '#5d8f80', foot: .62, wood: C.red, plaster: '#c9a75a', above: {} });
const side = (f, w, a, b) => wallBay(f, w, a, b, { panel: '#d9b65f', rails: [.5], posts: 1 });
const door = (f, w, a, b) => sideDoor(f, w, a, b, { frame: DOOR, pattern: 'grid', pitch: .2, open: 2.3, panel: '#d9b65f', lw: 1.1 });
const h = hall(k, {
  bx, bz, y, H: 3.45, r: .3, over: 2.85, rise: 4.75, band: ['#2f7a62', '#d8d0b8'], paint: ['#d8d0b8', C.red, C.teal, C.ochre], ends: '#e0c27a', between: [[2, 2, 2], [1, 1, 1]], plate2: '#4d8f7c', purlin: '#a8452f',
  sets: { all: { n: 3, step: .32, th: .26, wood: '#bf7a4e', tip: '#e6e0cf', short: .33, long: .47 }, front: { top: 'cloud' }, side: { rich: false } },
  panel: { back: '#2f6a58', field: '#dcae3c', tie: '#d9a46a' },
  walls: { s: [leafs(3), leafs(4), leafs(3)], n: [side, side, side], e: [side, side, door], w: [door, side, side] },
  roofOpt: { gable: '#a24a35', rafterCol: '#3f8a72', tip: '#e9cfd0', rafters: .6, rows: 3, split: .47 },
});
nameBoard(k, '普光明殿', { y: h.yb + .06, z: h.Z + 1.2, h: .55, ink: '#d8a94e', field: '#25211d', rim: '#4a6d5c', lean: .32 });
props(k, h, () => T, { color: '#8a5a44' });

const up = steps(k, { z: Z + 1.8, w: 3, y1: y, y0: T, G, rise: .2 }), down = steps(k, { z: zf, w: 3.4, y1: T, G, rise: .2 });
for (let i = 0; i < 9; i++) { const x = -X - 2.9 + i * (2 * X + 5.8) / 8; if (Math.abs(x) > 2.2) shrub(k, x, zf - .8, T, .4 + .2 * k.rng(), { hex: i % 2 ? '#56803f' : '#6d8f47' }); }

await finish(k, {
  id: 'wanju-wibongsa-bogwangmyeongjeon', name: '완주 위봉사 보광명전', en: 'Bogwangmyeongjeon Hall of Wibongsa Temple, Wanju', gu: '완주', enGu: 'Wanju', lat, lon, ry, code: '12|0006080000000|35',
  footprint: rect(-X - 3.8, X + 3.8, -Z - 3.6, zf + 1), coll: [[-X - 3.7, X + 3.7, -Z - 2, zf, T], [-X - 1.6, X + 1.6, -Z - 1.6, Z + 1.8, y], [-X, X, -Z, Z, y + 5], up, down],
  notes: 'Documented: three by three bays, hip and gable roof, bracket sets on and between the posts, about the 17th century, name board of 1828. Place, heading and the 18.5 x 15 m roof follow the mapped outline. From the photographs: green lattice doors with square mesh, yellow panels between the bracket sets, thin props under the hips, field stone terraces with planting. Estimated: bay widths, heights, number of sets between posts, height of the terrace on the slope, strokes of the letters.',
});
