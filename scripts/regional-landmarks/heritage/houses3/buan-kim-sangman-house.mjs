// House of Kim Sang-man at Julpo, Buan: a rich house of 1895 and 1903 whose ranges all lie under straw.
// Documented: women's quarters, guest quarters and shed of 1895, inner guest quarters and store of 1903, gate range rebuilt in 1984, together
// round a square yard. The Encyclopedia of Korean Culture (E0024334) gives women's quarters of six and a half bays facing west with two kitchen
// bays in the south, a wide hall, guest quarters of 4 bays facing south, a shed of 5 bays between both whose west bay is a way through, inner
// guest quarters of 3 bays facing west with floors in front and behind, a store of 5 bays along the lane facing east, a gate range of 5 bays.
// From photographs: thick grey straw, squared posts, white panels over a strip of red clay, barred slits under the eaves, a low terrace of
// earth edged with stone, a vine on posts, a stone mortar, a screen wall under its own straw.
// Mapped: an outline of 7 by 18 m has the size of the women's quarters with its eaves and gives place and heading.
import { bush } from '../houses/parts-yard.mjs';
import { compound, publish, sideGate, yardWall, C } from '../houses2/parts-site.mjs';
import { palette } from '../houses2/parts-fills.mjs';
import { jar } from '../houses2/parts-garden.mjs';
import { house, hp, through, tiers, treads } from './parts-house.mjs';
import { straw, strawWing } from './parts-straw.mjs';

const at = { lat: 35.590115, lon: 126.679735, ry: -0.65 };
const s = compound({ ...at, seed: 151, wood: 'dark', tint: { timber: '#6d5341', timberDark: '#49372b', board: '#76593f', red: '#7d5d42', greenHi: '#96745a' } }), { k } = s;
const WHITE = '#e6e3da', CLAY = '#b0714a', OCHRE = '#c79f6d', q = palette({ wood: '#5d4636', white: WHITE, dark: '#574132', board: '#785b42' }), o = palette({ wood: '#5d4636', white: OCHRE, dark: '#574132', board: '#785b42' });
const bars = u => q.door({ w: 1.25, h: 1.5, cols: 8, rows: 3, ...u }), clay = tiers([[0.24, CLAY], [0.3, WHITE], [0.26, WHITE], [0.2, 0, 'bars']]), low = tiers([[0.24, CLAY], [0.76, WHITE]], { split: 2 }), mud = tiers([[0.4, OCHRE], [0.6, OCHRE]]);
const rock = { size: 1.7, row: 0.4, hex: '#9b8c78', top: '#ad7f5a', step: '#a89a86' }, thatched = { build: strawWing, over: 1.1, rock };

// ---- women's quarters: kitchen on the right, two rooms, the wide hall, side room with a half bay ----------------------
const main = house(s, { ...thatched, x: 0, z: 0, turn: -hp, y: 0.42, up: 0.45, H: 2.55, bx: [1.3, 2.4, 3, 2.35, 2.35, 2.3, 2.3], bz: [1, 2.7, 1.3], zone: WHITE, porch: { s: [0, 4] }, thatch: { h: 1.9 }, m: [0.9, 0.9, 1.7, 0.8],
  s: [q.plain(), bars({ lit: true }), q.door({ w: 2.5, h: 1.85, cols: 16, rows: 5 }), bars({ lit: true }), bars(), q.board({ door: true, over: WHITE }), clay], n: [clay, q.window({}), low, q.window({}), q.leaves(), low, low], e: [clay, clay, clay], w: [low, q.window({}), null] });
treads(main, [-4.6, 0, 2.6]); k.cyl(-4.05, 7.1, 0.38, 0.85, 0.36, 0.42, 8, '#8f887c', { cap: true });

// ---- shed between the yards, its west bay the way to the guest quarters, both seen in one photograph -------------------
const shed = house(s, { ...thatched, x: -11.4, z: -10.4, y: 0.25, up: 0.05, H: 2.25, bx: [1.9, 2.3, 2.3, 2.3, 2.3], bz: [2.6], zone: OCHRE, solid: false, m: [0.5, 0.5, 0.8, 0.5], s: [null, o.board({ door: true, over: OCHRE }), o.board({ vent: 0.3, over: OCHRE }), o.board({ door: true, over: OCHRE }), mud], n: [mud, mud, mud, mud, null], e: [mud], w: [mud] });
through(s, shed, 0, { fill: mud, top: 2.1 });

// ---- guest quarters of four bays, two rows of rooms behind an outer floor ----------------------------------------------
const guest = house(s, { ...thatched, x: -11, z: -21, y: 0.42, up: 0.45, H: 2.5, bx: [2.4, 2.4, 2.4, 2.4], bz: [2, 2.1, 1.3], zone: WHITE, porch: { s: [0, 3] }, thatch: { h: 1.95 }, m: [0.9, 0.9, 1.6, 0.6], s: [bars(), bars({ lit: true }), bars({ lit: true }), q.leaves()], n: [low, q.window({}), q.window({}), low], e: [low, q.window({}), null], w: [low, q.window({}), null] });
treads(guest, [-1.2, 1.2]);

// ---- inner guest quarters of three bays: floor between two solid ends, doors before a hearth on the right ---------------
const inner = house(s, { ...thatched, x: 0.9, z: -16.6, turn: -hp, y: 0.42, up: 0.45, H: 2.45, bx: [2.5, 2.5, 2.5], bz: [1, 2.5, 1.2], zone: WHITE, porch: { s: [0, 2], n: [0, 2] }, thatch: { h: 1.75 }, m: [0.7, 0.8, 1.3, 0.6], s: [bars(), bars({ lit: true }), q.door({ w: 0.9, h: 1.5, cols: 6, rows: 3 })], n: [q.leaves(), low, q.window({})], e: [null, low, low], w: [low, low, null] });
treads(inner, [-0.6, 1.6], { L: 1.3 });

// ---- store along the lane, gate range beside it ------------------------------------------------------------------------
house(s, { ...thatched, x: -21.8, z: 3.6, turn: hp, y: 0.25, up: 0.05, H: 2.3, bx: Array(5).fill(2.35), bz: [2.7], zone: OCHRE, m: [0.4, 0.4, 0.8, 0.3], s: [o.board({ door: true, over: OCHRE }), o.board({ vent: 0.3, over: OCHRE }), o.board({ door: true, over: OCHRE }), o.board({ vent: 0.3, over: OCHRE }), mud], n: [mud, mud, tiers([[0.4, OCHRE], [0.35, OCHRE], [0.25, 0, 'bars']])], e: [mud], w: [mud] });
const gate = house(s, { ...thatched, x: -21.8, z: -12.6, turn: -hp, y: 0.2, up: 0.05, H: 2.5, bx: [2.1, 2.1, 2.5, 2.1, 2.1], bz: [2.6], zone: OCHRE, solid: false, m: [0.3, 0.3, 0.5, 0.5], s: [mud, mud, null, mud, mud], n: [o.window({ lit: true }), o.board({ door: true, over: OCHRE }), null, o.window({}), mud], e: [mud], w: [mud] });
through(s, gate, 2, { fill: mud, top: 2.35 });

// ---- walls, the screen under straw before the way to the inner yard, vine, bench of jars -------------------------------
const wall = { h: 1.6, body: '#b98d61', stone: '#91836f', coarse: 4, courses: 1, front: -1 }, far = { ...wall, coarse: 9, courses: 0 };
yardWall(s, [[5, 7.6], [3.3, 10.3], [-23.4, 10.3]], wall); yardWall(s, [[-23.4, -18.4], [-23.4, -25], [5, -25], [5, 7.6]], far);
yardWall(s, [[-4.7, -10.6], [-2.6, -10.6]], { ...far, front: 0, coarse: 3 }); sideGate(s, -1.6, -10.6, 0, 0, { w: 1.5, h: 2.1 }); yardWall(s, [[-0.6, -10.6], [5, -10.6]], far);
{ const f = k.at(-18.6, -6.2, hp); for (const t of [1, -1]) mud(f.at(0, 0, t > 0 ? 0 : Math.PI).at(0, 0.14), -1.5, 1.5, -0.4, 1.55); for (const x of [-1.5, 1.5]) f.box(x - 0.1, x + 0.1, -0.4, 1.65, -0.16, 0.16, C.timber, { skip: 'tb' }); straw(f, { X: 1.5, Z: 0.14, y: 1.45, over: 0.45, h: 0.35, t: 0.22, rafters: 0, step: 1 }); s.block(f, -1.6, 1.6, -0.16, 0.16, 1.9); }
for (const x of [-16, -13.4, -10.8]) for (const z of [-4.6, -2.8]) { k.box(x - 0.06, x + 0.06, -0.2, 1.9, z - 0.06, z + 0.06, '#8d8577', { skip: 'tb' }); bush(k, x, z, 1.6, 0.75, { h: 0.34, seed: x + z + 70, sub: 0 }); }
for (const z of [-4.6, -2.8]) k.box(-16.4, -10.4, 1.88, 1.98, z - 0.05, z + 0.05, '#8d8577', { skip: 'b' });
k.box(-1.8, 2.6, -0.4, 0.22, -9.8, -8.9, '#9b8c78', { amt: 0.14 }); for (let i = 0; i < 6; i++) jar(k, -1.4 + i * 0.72, -9.35, 0.24, 0.24 + 0.07 * (i % 3));
for (const [x, z, r] of [[-17.4, 8.6, 0.9], [-6.2, 9, 0.7], [-19.6, -22.6, 1], [-4, -23.2, 0.8]]) bush(k, x, z, 0, r, { seed: x + 40 });

await publish(k, {
  id: 'buan-kim-sangman-house', name: '부안 김상만 고택', en: 'Kim Sang-man House, Buan', gu: '부안', enGu: 'Buan', ...at, code: '18-0001500000000-35', level: 8.4,
  footprint: [[-24.4, -25.6], [5.6, -25.6], [5.6, 7.8], [3.6, 11], [-24.4, 11]], coll: s.coll,
  notes: {
    documented: 'women\'s quarters, guest quarters, inner guest quarters, store, shed and rebuilt gate range round a square yard, all under straw on well squared timber. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0024334) adds the bays of every range, the way each one faces, the kitchen in the south, the wide hall, the way through the west bay of the shed and the two rooms on each side of the gate.',
    seen: 'white panels over red clay, barred slits under the eaves, terraces of earth edged with stone, stones to step on, vine on posts, stone mortar, screen wall under straw.',
    estimated: 'the map has one outline of 7 by 18 m that fits the women\'s quarters and gives place and heading. The places of the other ranges follow the text, those of gate and guest quarters are a guess, as are heights, bays in metres and the walls.', left: 'the statue in the yard, the lattice of ropes over the straw.',
  },
});
