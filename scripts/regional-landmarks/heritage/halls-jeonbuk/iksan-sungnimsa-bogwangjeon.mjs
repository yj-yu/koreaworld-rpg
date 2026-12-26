// Bogwangjeon of Sungnimsa, Iksan: a small painted gabled hall high over its yard, reached by a long flight of rough steps.
// Run: node scripts/regional-landmarks/heritage/halls-jeonbuk/iksan-sungnimsa-bogwangjeon.mjs
import { rect } from '../../../lib/modern-kit.mjs';
import { Kit, C } from '../../gangwon/wonju-hanok.mjs';
import { slope, range, tones, finish } from './parts-site.mjs';
import { terrace, dressed, steps } from './parts-base.mjs';
import { doorBay, wallBay, sideDoor } from './parts-doors.mjs';
import { hall } from './parts-frame.mjs';
import { nameBoard, verse } from './parts-boards.mjs';
import { lantern, shrub, pagoda } from './parts-yard.mjs';

const lat = 36.08179, lon = 126.91561, ry = -1.1045 + Math.PI / 2, G = slope(lat, lon, ry), k = new Kit({ seed: 1345, rough: .87 });
tones({ soffit: '#6b4a3c', red: '#7b3527', green: '#38685a', greenHi: '#8aa98c', teal: '#3b6374', ochre: '#c88f55' });
const bx = [3.1, 3.3, 3.1], bz = [2.2, 3, 2.2], X = 4.75, Z = 3.7, base = .4, zf = Z + 3.6;
const T = Math.max(G(0, Z + 1), range(G, -X - .5, X + .5, -Z - .6, Z).hi - base), y = T + base;
terrace(k, { x0: -X - 3.4, x1: X + 3.4, z0: -Z - 1.6, z1: zf, top: T, G, opt: { size: .72 }, floor: '#a79c80' });
terrace(k, { x0: -X - 1.3, x1: X + 1.3, z0: -Z - 1.3, z1: Z + 1.5, top: y, G: (x, z) => Math.max(T, G(x, z)), face: dressed(1, { h: .42, deep: 1 }), floor: '#b8ad98' });

const DOOR = '#6f9184', win = n => (f, w, a, b) => doorBay(f, w, a, b, { leaves: n, pattern: 'stripe', pitch: .15, open: 2.1, sill: .3, jamb: .2, wood: C.red, frame: DOOR, bar: '#5a7d70', paper: '#c6c9b4', foot: .45, above: { vent: false }, plaster: '#5d3a2c' });
const side = (f, w, a, b) => wallBay(f, w, a, b, { panel: '#d8c39a', rails: [.45, .8] });
const door = (f, w, a, b) => sideDoor(f, w, a, b, { frame: DOOR, panel: '#d8c39a', lw: .95, open: 2 });
const h = hall(k, {
  bx, bz, y, H: 3.05, r: .24, kind: 'matbae', over: 2.4, end: 1.85, rise: 4.1, band: ['#39705f', C.ochre], paint: ['#d9d3bd', C.teal, C.ochre, C.red], ends: '#d9b06a', between: [[2, 2, 2], 0], gableWall: '#d8c39a', purlin: '#3f6f60',
  sets: { all: { n: 3, step: .29, th: .24, wood: '#8a4d33', tip: '#d49a64', edge: '#b7b58c', short: .29, long: .43 }, front: { top: 'dragon', lotus: '#c98a86' }, back: { rich: false } },
  panel: { back: '#4a2c22', field: '#7f4334', motif: '#d0a25a', tie: '#4c7766' },
  walls: { s: [win(4), win(4), win(4)], n: [side, side, side], e: [door, side, side], w: [side, side, door] },
  roofOpt: { gable: '#8c4030', rafterCol: '#7c3a2b', tip: '#cfae84', rafters: .55 },
});
nameBoard(k, '普光殿', { y: h.yb + .12, z: h.Z + 1.05, h: .62, lean: .3, field: '#191715', ink: '#ddb53f', rim: '#2f2a24' });
for (const x of h.xs) verse(k, x, y + .55, y + 2.55, h.Z + .24, { field: '#1d1c1a', ink: '#e6e1d2', n: 7 });

const up = steps(k, { z: Z + 1.5, w: 2.4, y1: y, y0: T, G, rise: .2 }), down = steps(k, { z: zf, w: 3.6, y1: T, G, rise: .22, tread: .36, tone: '#9d9384' });
const yz = zf + 3.4;
for (const s of [1, -1]) { const x = s * 3.1; lantern(k, x, yz, G(x, yz) - .05, .8, false); for (const [d, e, r] of [[3.4, .9, .7], [5.2, 1.2, .55], [6.7, .8, .5]]) shrub(k, s * d, zf - e, T, r, { hex: e > 1 ? '#6d8b45' : '#4c7039', h: r * .7 }); }
const px = 6.6, pz = zf + 6, ph = pagoda(k, px, pz, G(px, pz), { w: 1, n: 7, fall: .87, body: .5, first: 1 }); // slender seven storey stone pagoda in the yard

await finish(k, {
  id: 'iksan-sungnimsa-bogwangjeon', name: '익산 숭림사 보광전', en: 'Bogwangjeon Hall of Sungnimsa Temple, Iksan', gu: '익산', enGu: 'Iksan', lat, lon, ry, code: '12|0008250000000|35',
  footprint: rect(-X - 3.5, X + 3.5, -Z - 2.8, zf + 7), coll: [[-X - 3.4, X + 3.4, -Z - 1.6, zf, T], [-X - 1.3, X + 1.3, -Z - 1.3, Z + 1.5, y], [-X, X, -Z, Z, y + 4.6], up, down, [px - .9, px + .9, pz - .9, pz + .9, ph]],
  notes: 'Documented: three by three bays, gable roof, bracket sets on and between the posts of the long sides and none at the ends, before the 17th century, brackets carved as lotus and dragons. From the photographs: name board in gold on black, dark verse boards on the posts, four-leaf lattice doors, boarded gables, stone terrace with planting, a wide flight of rough steps, two lanterns, a slender stone pagoda in the yard. Estimated: bay widths and heights, scaled from the frontal photograph, because no outline is mapped; heading, parallel to the nearest mapped temple building and down the slope; height of the terrace; exact place and storeys of the pagoda; strokes of the letters.',
});
