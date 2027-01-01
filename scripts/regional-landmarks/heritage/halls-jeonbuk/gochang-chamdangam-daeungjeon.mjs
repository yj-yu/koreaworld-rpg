// Daeungjeon of Chamdangam at Seonunsa, Gochang: 18th century bracket sets on the front, column-head brackets of Goryeo timbers on the back.
// Run: node scripts/regional-landmarks/heritage/halls-jeonbuk/gochang-chamdangam-daeungjeon.mjs
import { rect } from '../../../lib/modern-kit.mjs';
import { Kit, C } from '../../gangwon/wonju-hanok.mjs';
import { slope, range, tones, finish } from './parts-site.mjs';
import { terrace, steps, pavers } from './parts-base.mjs';
import { doorBay, wallBay, sideDoor } from './parts-doors.mjs';
import { hall } from './parts-frame.mjs';
import { nameBoard, verse } from './parts-boards.mjs';
import { pagoda, shrub } from './parts-yard.mjs';

const lat = 35.493051, lon = 126.563787, ry = -2.2457 + Math.PI / 2, G = slope(lat, lon, ry), k = new Kit({ seed: 803, rough: .92 });
const RED = '#8f4f3a', BARE = '#a98a68', OCHRE = '#d8b27c';
tones({ soffit: '#a27f5c', red: '#8a4a36' });
const bx = [3.7, 4.2, 3.7], bz = [2.5, 3, 2.5], X = 5.8, Z = 4, base = .45, zf = Z + 3.2;
const T = Math.max(G(0, zf) + .5, range(G, -X - 1, X + 1, -Z - 1, Z + 1).hi - base), y = T + base;
terrace(k, { x0: -X - 2.4, x1: X + 2, z0: -Z - 1.8, z1: zf, top: T, G, opt: { size: .6 }, floor: '#c9b48c' });
terrace(k, { x0: -X - 1.4, x1: X + 1.4, z0: -Z - 1.5, z1: Z + 1.5, top: y, G: (x, z) => Math.max(T, G(x, z)), opt: { size: .55, deep: 1 }, floor: '#bfb196' });

const lattice = { pattern: 'grid', pitch: .17, open: 2.25, sill: .28, wood: RED, frame: '#7f5a43', bar: '#6e4d39', paper: '#d9cfb4', foot: .5, plaster: OCHRE };
const doors = n => (f, w, a, b) => doorBay(f, w, a, b, { ...lattice, leaves: n, glow: n === 4 });
const wall = (f, w, a, b) => wallBay(f, w, a, b, { panel: OCHRE, wood: RED, rails: [.4, .78], posts: 1 });
const door = (f, w, a, b) => sideDoor(f, w, a, b, { panel: OCHRE, wood: RED, frame: '#d8d0ba', pattern: 'stripe', lw: 1, open: 2.1 });
const h = hall(k, {
  bx, bz, y, H: 3.3, r: .29, kind: 'matbae', over: 2.35, end: 1.8, rise: 4.3, post: RED, beam: '#9a5a42', plate2: '#a0624a', purlin: BARE, dots: null, gableWall: OCHRE, between: [[2, 2, 2], 0, [0, 0, 0]],
  // front: rich sets with upturned tongues; back: heavy arms on the posts only, tongues drooping as in the older work
  sets: { all: { n: 3, step: .29, th: .25, wood: BARE, tip: '#c9ae88', arms: '#9c7d5c', arms2: '#8d7053', edge: '#bfa17a', blocks: BARE, cap: RED }, front: { top: 'cloud', short: .32, long: .47 }, back: { sparse: false, every: 1, tongues: 'down', top: null, short: .55, long: .85 } },
  panel: { back: '#b89368', field: '#cfa876', tie: BARE },
  walls: { s: [doors(3), doors(4), doors(3)], n: [wall, wall, wall], e: [door, wall, wall], w: [wall, wall, door] },
  roofOpt: { gable: '#a9735c', rafterCol: '#94714f', tip: '#b99871', rafters: .55 },
});
nameBoard(k, '大雄殿', { y: h.yb + .1, z: h.Z + 1.05, h: .55, lean: .3, field: '#2c2722', rim: '#6a4a38' });
for (const x of h.xs) verse(k, x, y + .7, y + 2.6, h.Z + .29, { field: '#e6e0d0', ink: '#2b2a28', n: 7 });

const up = steps(k, { z: Z + 1.5, w: 2.2, y1: y, y0: T, G, rise: .2 }), down = steps(k, { z: zf, w: 2.6, y1: T, G });
const px = -3.2, pz = zf + 5.5, ph = pagoda(k, px, pz, G(px, pz), { w: 1.35, n: 2, fall: .72, body: .55, first: 1.1, tone: '#c9c3b4' });
shrub(k, -X - .8, zf + 4.4, G(-X - .8, zf + 4.4) - .1, 1.15, { hex: '#47683a', h: 1.15, sub: 2 }); // round camellia in the yard
pavers(k, 0, Z + 2.4, zf - .4, T);

await finish(k, {
  id: 'gochang-chamdangam-daeungjeon', name: '고창 선운사 참당암 대웅전', en: 'Daeungjeon Hall of Chamdangam Hermitage, Seonunsa Temple, Gochang', gu: '고창', enGu: 'Gochang', lat, lon, ry, code: '12|0008030000000|35',
  footprint: rect(-X - 3.1, X + 2.6, -Z - 4.9, zf + 6.6), coll: [[-X - 2.4, X + 2, -Z - 1.8, zf, T], [-X - 1.4, X + 1.4, -Z - 1.5, Z + 1.5, y], [-X, X, -Z, Z, y + 4.8], up, down, [px - 1.2, px + 1.2, pz - 1.2, pz + 1.2, ph]],
  notes: 'Documented: three by three bays, gable roof, sets on and between the posts at the front in 18th century style, at the back brackets on the posts only, thought to be reused Goryeo timbers. Place and heading follow the mapped outline, which is 17 x 18 m and wider than the hall, probably with its yard walls; the front faces the yard and the falling ground to the south-west. From the photographs: worn red posts, bare brackets, ochre plaster, boarded gables, white verse boards, low field stone terrace, a small stone pagoda and a round shrub in the yard. Estimated: bay widths, heights, number of sets between posts, door lattice, place of the pagoda, strokes of the letters.',
});
