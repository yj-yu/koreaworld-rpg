// Head house of the general Yi Sam (Baegilheon), Nonsan: built with money the king granted after 1728, partly rebuilt after a fire in 1908.
// Documented: main house and guest quarters joined to a closed square that faces south on sloping ground, gate range facing east,
// shrine above the house to the east; 16.94 by 17.91 m, 7 by 7.5 bays, ridges in four parts of different height; an open hall two bays wide.
// From photographs: a terrace of rough field stones under the guest quarters, an open corner floor with a railing, white panels between
// dark posts, plain leaves beside the doors, white mortar at the ends of the eave tiles, a big ginkgo beside the house.
// Mapped: the square with its court (175 square metres) and the shrine, both used for position and heading.
import { bush, oldTree } from '../houses/parts-yard.mjs';
import { railing } from '../houses/parts-floor.mjs';
import { base, compound, flight, publish, sideGate, yardWall, C } from './parts-site.mjs';
import { wing } from './parts-wing.mjs';
import { palette } from './parts-fills.mjs';
import { gateRange } from './parts-gate.mjs';

const at = { lat: 36.279139, lon: 127.151589, ry: -0.2115 }, hp = Math.PI / 2;
const s = compound({ ...at, seed: 273, wood: 'dark', tint: { timber: '#5a4535', timberDark: '#3c2e24', board: '#67503d', red: '#a9794a', green: '#8f6740', soffit: '#b58c5c' } }), { k } = s;
const WHITE = '#e4dfd2', q = palette({ wood: '#4c3a2d', white: WHITE, dark: '#3d3027' }), zone = WHITE, Y = 1.75, rough = { size: 0.75, row: 0.35, hex: '#a8977f', amt: 0.3, joint: '#6a5f52' };

// ---- the square: main house at the back, guest quarters in front, a wing on each side of the court -------------------
const main = wing(s, { x: -8.85, z: 0.15, y: Y + 0.2, up: 0.45, H: 2.65, zone, bx: [2.1, 2.15, 2.15, 2.15, 2.15, 2.4], bz: [2.9], ends: ['gable', 'gable'], out: [0.95, 0.95], over: 1, rise: 2.05, look: { rafters: 0 }, s: [q.bare(), q.door({ lit: true }), null, null, q.door({}), q.bare()], n: [q.window({}), q.board(), q.board(), q.window({}), q.bare(), q.bare()], e: [q.window({ high: true })], w: [q.plain()] });
const gx = -8.2, gz = 12.6, doors = o => q.door({ w: 1.15, h: 1.65, ear: 0.42, ...o });
const guest = wing(s, { x: gx, z: gz, y: Y, up: 0.6, H: 2.75, zone, over: 1.1, rise: 1.95, mortar: 'sw', bx: Array(7).fill(2.06), bz: [2.6, 1.45], porch: { s: [0, 6] }, look: { lift: 0.46, course: 0.5, rafters: 0.7 },
  s: [null, null, q.leaves(), doors({ lit: true }), doors({}), q.leaves(), doors({})], n: [q.board({ door: true }), q.bare(), q.bare(), q.window({}), q.bare(), q.bare(), q.bare()], w: [null, null], e: [q.window({ w: 1.2, h: 1.1 }), null] });
{ // open hall of two bays at the west corner: floor to the back wall, railing round the corner
  const f = guest.f, a = -guest.X, b = a + 4.12, y = guest.floor; f.poly([[a, y, 0.6], [b, y, 0.6], [b, y, -guest.Z], [a, y, -guest.Z]], '#7d6149');
  railing(f, [[a - 0.08, -guest.Z], [a - 0.08, guest.Z + 0.1], [b, guest.Z + 0.1]], y, { h: 0.55, gap: 0.5, c: C.timber, board: '#8a6d50' });
  q.bare()(f.at(b, 0, -hp), -guest.Z, guest.Z - 1.45, y, y + 2); q.plain()(f.at(0, -guest.Z + 0.06), a, b, y, y + 2);
}
for (const [x, D, t] of [[-3.2, 2.12, hp], [-14.15, 2.5, -hp]]) { // both wings end in the slopes of the two houses
  const z = 6.1, L = 9;
  wing(s, { x, z, turn: t, y: Y, up: 0.1, H: 2.15, zone, bx: Array(4).fill(L / 4), bz: [D], ends: ['joint', 'joint'], out: [1.9, 1.9], over: 0.9, rise: 1.3, into: [main, guest], spare: true,
    s: t > 0 ? [q.window({ lit: true }), q.plain(), q.board({ door: true, over: WHITE }), q.plain()] : [q.board({ vent: 0.3, over: WHITE }), q.plain(), q.board({ vent: 0.3, over: WHITE }), q.plain()], n: [q.board({ over: WHITE }), q.bare(), q.bare(), q.window({})] });
}
base(s, k, -16.6, 0.2, 8, 15.9, Y, { faces: 'swe', ...rough }); base(s, k, -16.6, 0.2, -2.7, 8, Y, { faces: 'we', ...rough, size: 2, row: 0.6 }); flight(s, k.at(-5.4, 15.9), 1.5, Y, 0, { rise: 0.22 });
k.box(-15.2, -1.9, Y, Y + 0.2, 1.6, 2.3, '#a99c87', { skip: 'bn' }); s.block(k, -15.2, -1.9, 1.6, 2.3, Y + 0.2);

// ---- gate range facing east beside the guest quarters ---------------------------------------------------------------
gateRange(s, { x: 9.4, z: 9.2, turn: hp, left: [2.3, 2.3], right: [2.4], gate: 2.6, y: 0.15, H: 2.3, tall: 0.85, white: '#d3b98d', front: { l: [q.board({ over: '#d3b98d' }), q.window({ white: '#d3b98d' })], r: [q.board({ vent: 0.35, over: '#d3b98d' })] }, rear: { l: [q.board({ door: true, over: '#d3b98d' })], r: [q.door({ white: '#d3b98d', lit: true }), q.plain({ white: '#d3b98d' })] } });

// ---- shrine on the slope behind, on its mapped place, with its wall and small gate -----------------------------------
const h = k.at(2, -14.4, 0.62), sy = 2.5;
base(s, h, -4.6, 4.6, -3.8, 4.4, sy, { bottom: { s: 0.6, w: 0.8, e: 0.6 }, faces: 'swe', ...rough, size: 1.7, row: 0.65 });
wing(s, { x: 2 - 0.8 * Math.sin(0.62), z: -14.4 - 0.8 * Math.cos(0.62), turn: 0.62, y: sy + 0.3, up: 0.25, H: 2.4, zone, bx: [1.8, 1.8, 1.8], bz: [2.2, 1], ends: ['gable', 'gable'], out: [0.8, 0.8], over: 0.95, rise: 1.8, spare: true, round: true, porch: { s: [0, 2] }, s: [q.board({ door: true })], n: [q.bare()], e: [q.bare(), null], w: [null, q.bare()] });
const w = (x, z, y = sy) => { const p = h.w([x, 0, z]); return [p[0], p[2], y]; };
yardWall(s, [w(-1, 4.2), w(-4.4, 4.2), w(-4.4, -3.6), w(4.4, -3.6), w(4.4, 4.2), w(1, 4.2)], { h: 1.45, front: -1, foot: 0.8, courses: 0, coarse: 3 });
{ const g = h.w([0, 0, 4.2]); sideGate(s, g[0], g[2], 0.62, sy, { w: 1.5, h: 1.95 }); } flight(s, h.at(0, 4.4), 1.5, sy, 0.8, { rise: 0.21 });

// ---- walls along the yard, low court wall before the room of the daughter in law, ginkgo, shrubs ---------------------
yardWall(s, [[9.4, 3.2, 0], [9.4, -1.5, 0.3], [6.6, -8.4, 1.6]], { h: 1.6, front: -1, coarse: 4, courses: 1 }); yardWall(s, [[-18.4, 15, 0], [-18.4, -3.2, 1.2], [-6.5, -7.6, 1.6]], { h: 1.6, front: -1, courses: 0, coarse: 3.6 });
yardWall(s, [[1.6, -0.6, 0.6], [1.6, 3.4, 0.4], [0.3, 3.4, 0.4]], { h: 1.3, front: 1, courses: 0, coarse: 3 });
oldTree(k, 3.4, 18, -0.2, { h: 11, r: 3.4, girth: 0.5, bark: '#7b6b58', seed: 4, shadeHex: '#8c7420', midHex: '#c79d2c', sunHex: '#e6bf45' });
for (const [x, z, r] of [[-11, 17.2, 0.7], [-1.2, 17.2, 0.75]]) bush(k, x, z, 0, r, { seed: x + 30 });

await publish(k, {
  id: 'nonsan-baegilheon-house', name: '논산 백일헌 종택', en: 'Baegilheon Head House, Nonsan', gu: '논산', enGu: 'Nonsan', ...at, code: '18-0002730000000-34', level: 30.5, reach: 16,
  footprint: [[-19, -4], [-6.5, -8.4], [-3.4, -16], [1, -19.6], [7.4, -16.4], [10.8, 0], [10.8, 16], [7, 18.2], [-19, 18.2]], coll: s.coll,
  notes: {
    documented: 'house of women and house of men joined to a closed square that faces south, gate range that faces east, shrine above the house on the east side, a house on sloping ground. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0044561) adds 16.94 by 17.91 m, 7 bays across the front, one part 2.12 m deep, a floor 0.93 m over the base (0.6 m here), ridges in parts of different height, a small walled court before one room, a fire in 1908.',
    seen: 'terrace of rough stones with steps, open hall with a railing at the west corner, white panels and plain door leaves, mortar at the eave tiles, ochre gate range, ginkgo.',
    estimated: 'the split of the mapped square into four ranges, their bays and heights, position and length of the gate range, walls, the shrine beyond its mapped place. The raised gate follows guide texts of the house, no photograph here shows it.', left: 'the rebuilt washrooms behind the house.',
  },
});
