// Daeungjeon of Songgwangsa, Wanju: a once two-storey hall cut down to one, so its posts are tall and painted panels fill the wall over the doors.
// Run: node scripts/regional-landmarks/heritage/halls-jeonbuk/wanju-songgwangsa-daeungjeon.mjs
import { rect } from '../../../lib/modern-kit.mjs';
import { Kit, C } from '../../gangwon/wonju-hanok.mjs';
import { slope, range, tones, finish } from './parts-site.mjs';
import { terrace, dressed, steps } from './parts-base.mjs';
import { doorBay, wallBay, sideDoor } from './parts-doors.mjs';
import { hall, props } from './parts-frame.mjs';
import { nameBoard, verse } from './parts-boards.mjs';
import { lantern, shrub } from './parts-yard.mjs';

const lat = 35.88577, lon = 127.24175, ry = .72, G = slope(lat, lon, ry), k = new Kit({ seed: 1636, rough: .86 });
tones({ soffit: '#8a4a3c', red: '#7a3428', green: '#3d6a5c', greenHi: '#7fa08a', teal: '#3f6272', ochre: '#c98f56' });
const bx = [3.2, 3.2, 2.6, 3.2, 3.2], bz = [2.7, 3.5, 2.7], X = 7.7, Z = 4.45, base = .42;
const T = range(G, -X - 1.6, X + 1.6, -Z - 1.4, Z + 1.6).hi - .12, y = T + base;
terrace(k, { x0: -X - 1.7, x1: X + 1.7, z0: -Z - 1.6, z1: Z + 1.8, top: y, G, face: dressed(2, { h: .4, block: 2 }), floor: '#b3aa9a' });

const DOOR = '#2f8f7c', mural = { murals: 3, ground: '#d2cbe0', border: '#7a3428' };
const front = (f, w, a, b) => doorBay(f, w, a, b, { leaves: 2, pattern: 'stripe', pitch: .13, open: 2.55, sill: .22, frame: DOOR, bar: '#2a7a6b', paper: '#8fb9a4', foot: .7, panel: '#d7cfa8', wood: C.red, above: mural });
const mid = (f, w, a, b) => doorBay(f, w, a, b, { leaves: 2, pattern: 'stripe', pitch: .13, open: 2.55, sill: .22, frame: DOOR, bar: '#2a7a6b', paper: '#8fb9a4', foot: .7, panel: '#d7cfa8', wood: C.red, above: { ...mural, murals: 2 } });
const side = (f, w, a, b) => wallBay(f, w, a, b, { panel: '#d8c9a6', rails: [.6], posts: 1 });
const door = (f, w, a, b) => sideDoor(f, w, a, b, { frame: DOOR, open: 2.4, lw: 1.05, panel: '#d8c9a6' });
const h = hall(k, {
  bx, bz, y, H: 4.55, r: .25, over: 2.45, rise: 4.5, band: ['#39705f', C.ochre], paint: [C.ochre, C.teal, '#d8d2c0', C.red], ends: '#d9b06a', between: [[1, 1, 1, 1, 1], [1, 1, 1]],
  sets: { all: { n: 3, step: .3, th: .24, wood: '#a8704d', tip: '#d9a87a', edge: '#b9b48e' }, front: { top: 'phoenix' }, side: { rich: false } }, panel: { back: '#6b3a30', field: '#8c5a48', motif: '#d6b06c', tie: '#4d7d6c' },
  walls: { s: [front, front, mid, front, front], n: [side, side, side, side, side], e: [side, side, door], w: [door, side, side] },
  roofOpt: { gable: '#9b3a2c', rafterCol: '#8a4636', tip: '#c9b98a', rafters: .66, rows: 3, split: .44 },
});
// long dark board of the prince's own hand across the whole middle bay, 大雄殿 from the right
nameBoard(k, '大雄殿', { y: h.yb + .02, z: h.Z + 1.12, h: .82, lean: .3, rim: '#8f3c28', gap: .16 });
for (const x of h.xs) verse(k, x, y + .75, y + 3.1, h.Z + .25, { field: '#2a2f3a' });
props(k, h, () => y - .02 - base, { color: '#8a3b2c' });

const up = steps(k, { z: Z + 1.8, w: 2.9, y1: y, G, rough: false, cheek: false, rise: .17 });
for (const s of [1, -1]) { const x = s * 5.2, z = Z + 5.4; lantern(k, x, z, G(x, z) - .05, 1.15, false); shrub(k, s * 8.4, Z + 3.4, G(s * 8.4, Z + 3.4), .55); shrub(k, s * 7.1, Z + 3, G(s * 7.1, Z + 3), .4, { hex: '#6b8a45' }); }

await finish(k, {
  id: 'wanju-songgwangsa-daeungjeon', name: '완주 송광사 대웅전', en: 'Daeungjeon Hall of Songgwangsa Temple, Wanju', gu: '완주', enGu: 'Wanju', lat, lon, ry, code: '12|0012430000000|35',
  footprint: rect(-X - 2.6, X + 2.6, -Z - 2.6, Z + 6.4), coll: [[-X - 1.7, X + 1.7, -Z - 1.6, Z + 1.8, y], [-X, X, -Z, Z, y + 6], up, ...[1, -1].map(s => [s * 5.2 - .5, s * 5.2 + .5, Z + 4.9, Z + 5.9, G(s * 5.2, Z + 5.4) + 2.4])],
  notes: 'Documented: five by three bays, hip and gable roof, bracket sets on and between the posts, middle bay narrower than the others, paintings on the wall above the doors, name board 大雄殿 written by Prince Uichang, rebuilt in 1636 and 1857. One low course (two here, to follow the slope) of long stones, natural base stones, two leaves in every front bay and thin props under the hips (https://encykorea.aks.ac.kr/Article/E0039006). Two stone lanterns in front as in the photographs. Estimated: bay widths and heights, scaled from the frontal photograph against the doors, because no outline is mapped; heading, taken from the line of the gates (official points of Geumgangmun and Iljumun); colours, subjects of the paintings, strokes of the letters.',
});
