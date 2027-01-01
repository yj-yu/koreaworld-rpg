// Daeungjeon of Gaeamsa, Buan (1636): unpainted timber, bracket sets carved as rising lotus flowers, flower lattice doors, a base of five dressed courses.
// Run: node scripts/regional-landmarks/heritage/halls-jeonbuk/buan-gaeamsa-daeungjeon.mjs
import { rect } from '../../../lib/modern-kit.mjs';
import { Kit, C } from '../../gangwon/wonju-hanok.mjs';
import { slope, range, tones, finish } from './parts-site.mjs';
import { terrace, dressed, steps } from './parts-base.mjs';
import { doorBay, wallBay, sideDoor } from './parts-doors.mjs';
import { hall, props } from './parts-frame.mjs';
import { nameBoard } from './parts-boards.mjs';
import { lantern, shrub, stele } from './parts-yard.mjs';

const lat = 35.66286, lon = 126.649811, ry = -3.0066 + Math.PI, G = slope(lat, lon, ry), k = new Kit({ seed: 634, rough: .93 });
const WOOD = '#9a7656', PALE = '#b8946c', DARK = '#77573f';
tones({ soffit: '#e9dcc6', red: '#8a6548', green: DARK, ochre: '#b08b65' });
const bx = [3.9, 4.3, 3.9], bz = [2.6, 3.1, 2.6], X = 6.05, Z = 4.15, base = 1.5, xe = X + 1.7, zb = Z + 1.8, zf = zb + 3.6;
const T = Math.max(G(0, zb + 1) + .1, range(G, -X, X, -Z - 1, Z).hi - base + .1), y = T + base;
// lower terrace of field stones, made when the court was lowered; upper base of five courses of long stones, the old one
terrace(k, { x0: -xe - 1.6, x1: xe + 1.6, z0: -Z - 1.8, z1: zf, top: T, G, opt: { size: .95, deep: 4 }, floor: '#a59a7f' });
terrace(k, { x0: -xe, x1: xe, z0: -Z - 1.7, z1: zb, top: y, G: (x, z) => Math.max(T, G(x, z)), face: dressed(5, { h: .3, block: 1.9, deep: 1, tone: '#aca392' }), floor: '#b3a78f' });

const PETALS = ['#a5917f', '#b09c86', '#978674'], open = 2.35;
const leaves = n => (f, w, a, b) => doorBay(f, w, a, b, { leaves: n, pattern: 'flower', pitch: .225, open, sill: .34, jamb: .22, wood: WOOD, frame: DARK, bar: '#8b7562', paper: '#6d5d55', petals: PETALS, sides: 5, foot: .38, iron: '#2f2b28', plaster: PALE });
const side = (f, w, a, b) => wallBay(f, w, a, b, { panel: '#d3a968', wood: WOOD, rails: [.48], posts: 1 });
const door = (f, w, a, b) => sideDoor(f, w, a, b, { panel: '#d3a968', wood: WOOD, frame: DARK, open: 2.2, lw: 1.05 });
const h = hall(k, {
  bx, bz, y, H: 3.35, r: .36, over: 2.9, rise: 4.9, post: DARK, beam: PALE, plate2: PALE, purlin: WOOD, stone: .16, sides: 8, between: [[2, 2, 2], [1, 1, 1]], dots: '#8d8b85',
  sets: { all: { n: 3, step: .31, th: .26, wood: WOOD, tip: '#c4a37c', arms: '#a27c58', arms2: '#8f6d4e', edge: '#c9ab84', blocks: PALE, cap: WOOD, short: .3, long: .44 }, front: { top: 'phoenix', lotus: '#c7a983', neck: PALE }, side: { rich: false, tongues: 'cut' } },
  panel: { back: '#9c5f50', field: '#c98a76', tie: DARK },
  walls: { s: [leaves(4), leaves(4), leaves(4)], n: [side, side, side], e: [side, side, door], w: [door, side, side] },
  roofOpt: { gable: '#8c4636', rafterCol: DARK, tip: '#b08b65', rafters: .72, rows: 3, split: .45 },
});
nameBoard(k, '大雄寶殿', { y: h.yc - .16, z: h.Z + .3, h: .4, lean: .12, field: '#46392e', rim: '#5a4635', ink: '#e6decb', pad: .1, gap: .2 });
props(k, h, (x, z) => (Math.abs(x) > xe || z > zb ? T : y), { color: '#a9adad' });

const up = steps(k, { z: zb, w: 2.4, y1: y, y0: T, G, rise: .25, rough: false, cheek: true }), down = steps(k, { z: zf, w: 2.8, y1: T, G });
for (const s of [1, -1]) { const x = s * 3.4, z = zf + 3.2; lantern(k, x, z, G(x, z) - .05, 1, false); shrub(k, s * (xe - 1.2), zf - 1.2, T, .75, { hex: '#4f7342', h: .8 }); shrub(k, s * (xe + .5), zf - 1.6, T, .55, { hex: '#64813f' }); }
stele(k, 6.6, zf + 1.5, G(6.6, zf + 1.5), 1.5, .4);

await finish(k, {
  id: 'buan-gaeamsa-daeungjeon', name: '부안 개암사 대웅전', en: 'Daeungjeon Hall of Gaeamsa Temple, Buan', gu: '부안', enGu: 'Buan', lat, lon, ry, code: '12|0002920000000|35',
  footprint: rect(-xe - 1.8, xe + 1.8, -Z - 3.1, zf + 1), coll: [[-xe - 1.6, xe + 1.6, -Z - 1.8, zf, T], [-xe, xe, -Z - 1.7, zb, y], [-X, X, -Z, Z, y + 5], up, down],
  notes: 'Documented: three by three bays, hip and gable roof with props under the hips, rebuilt in 1636, upper base of five regular courses of long stones and a recent lower one of field stones, natural base stones, round posts, bracket sets of three steps with cap blocks cut as lotus leaves, arms carved with lotus flowers and phoenix heads on the front only, plain cut arms at the sides and back, flower lattice doors on the front only. Place, heading and the 18 x 14 m roof follow the mapped outline. From the photographs: bare weathered timber, white plaster between the rafters, red panels between the sets, name board low on the beam, iron door fittings, two lanterns. Estimated: bay widths, heights, number of sets between posts, height of the lower terrace on the slope, carving in detail, strokes of the letters.',
});
