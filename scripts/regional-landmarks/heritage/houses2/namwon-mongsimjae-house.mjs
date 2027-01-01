// Mongsimjae at Hogok, Namwon: a house of the later Joseon period on a slope at the west foot of Jirisan.
// Documented: raised gate with one floored bay to the west, two rooms and a floored bay to the east, a lotus pond east of it, a range of 4 bays
// north of the pond that faces west; guest quarters of 5 bays on a high terrace: four rooms, a floored room, eight sided posts, an outer floor
// that reaches past the posts before the third and fourth bay, a raised floor with a railing in the west bay; east of it a middle gate range of
// 3 bays with stone steps to its door; women's quarters on a U plan on higher ground, 6 bays wide, a loft over the hearth at the end of the wing.
// From photographs: terrace of large flat stones about two metres high with a stair cut into it, lattice doors, pale ochre plaster.
// Mapped: the outlines of both main houses fit the text (16 by 8 and 18 by 10 m) and give place and heading.
import { pond } from '../pavilions/parts-pond.mjs';
import { deck, railing } from '../houses/parts-floor.mjs';
import { bush } from '../houses/parts-yard.mjs';
import { signboard } from '../halls-south/parts-hall.mjs';
import { base, compound, flight, publish, yardWall, C } from './parts-site.mjs';
import { wing } from './parts-wing.mjs';
import { palette } from './parts-fills.mjs';
import { gateRange } from './parts-gate.mjs';

const at = { lat: 35.337981, lon: 127.37465, ry: -0.6136 }, hp = Math.PI / 2;
const s = compound({ ...at, seed: 149, wood: 'dark', tint: { timber: '#74604c', timberDark: '#4b3d31', board: '#6c5845', red: '#7a6045', green: '#7a6045' } }), { k } = s;
const PALE = '#d8c49e', WHITE = '#e4decf', zone = PALE, q = palette({ wood: '#5d4a39', white: PALE, dark: '#4a3a2e' }), over = PALE;
const big = { size: 1.05, row: 0.38, hex: '#8d8070', amt: 0.28, joint: '#574e44' }, lattice = o => q.door({ w: 1.5, h: 1.55, cols: 10, rows: 5, ...o });

// ---- guest quarters on the high terrace ------------------------------------------------------------------------------
const gx = -0.5, gz = -4.6, Y = 1.9, guest = wing(s, { x: gx, z: gz, y: Y + 0.15, up: 0.55, H: 2.8, zone, bx: Array(5).fill(2.7), bz: [1.7, 2.6, 1.4], over: 1.15, rise: 2.45, mortar: 's', round: true, posts: 8, look: { lift: 0.5, course: 0.7, rafters: 1 }, porch: { s: [0, 4] },
  s: [q.door({ w: 1.2, h: 1.3, sill: 0.35, cols: 8, rows: 5 }), lattice(), lattice({ lit: true }), lattice({ lit: true }), q.leaves()], n: [q.bare(), q.window({}), q.bare(), q.board({ door: true, over }), q.window({})], w: [q.bare(), q.window({}), null], e: [q.plain(), q.board({ over }), null] });
{ const f = guest.f, a = -guest.X, z = guest.Z, y = guest.floor; deck(f, [a, a + 2.7], [z - 1.4, z + 0.3], y + 0.28, { t: 0.24, gap: 0.8, hex: '#806a53' }); railing(f, [[a, z - 1.4], [a, z + 0.25], [a + 2.7, z + 0.25]], y + 0.28, { h: 0.55, gap: 0.55, c: C.timber, board: '#7a644e' });
  deck(f, [a + 5.45, a + 10.75], [z + 0.16, z + 0.62], y - 0.02, { t: 0.1, along: 'x', gap: 0.24, hex: '#806a53' }); signboard(f, 0, y + 2.05, z - 1.3, { w: 1.2, h: 0.4, n: 3 }); }
base(s, k, gx - 8.3, gx + 7.6, -9, -0.4, Y, { faces: 'sw', ...big }); base(s, k, gx - 7.4, gx + 7.2, -8.4, -0.9, Y + 0.15, { faces: 's', size: 2, row: 0.2 });
{ const x = gx + 2.3; flight(s, k.at(x, -0.4), 1.2, Y, 0, { rise: 0.24, tread: 0.3, hex: '#9b8e7c' }); for (const t of [1, -1]) k.box(x + t * 0.75 - 0.15, x + t * 0.75 + 0.15, -1, Y * 0.55, -0.4, 0.9, '#857867', { amt: 0.15 }); }

// ---- middle gate range with its steps ---------------------------------------------------------------------------------
const mx = 11.3, mid = wing(s, { x: mx, z: -5.2, y: Y, up: 0.05, H: 2.45, zone, bx: [2.5, 2.4, 2.5], bz: [2.5], ends: ['joint', 'gable'], out: [2.2, 0.7], over: 0.95, rise: 1.45, spare: true, solid: false, into: [guest], s: [q.window({}), null, q.board({ vent: 0.3, over })], n: [q.door({ lit: true }), null, q.plain()], e: [q.plain()] });
for (const [a, b] of [[-3.7, -1.2], [1.2, 3.7]]) s.block(mid.f, a, b, -1.25, 1.25, Y + 2.7);
for (const t of [1, -1]) { q.plain()(mid.f.at(t * 1.2, 0, -t * hp), -1.25, 1.25, Y, Y + 2.1); const g = mid.f.at(t * 1.05, 0.7, t > 0 ? Math.PI + 1.35 : -1.35); g.box(0, 1, Y + 0.12, Y + 2.05, -0.04, 0.04, C.board, { skip: 'b', amt: 0.1 }); }
base(s, k, gx + 7.6, 15.9, -9, -3, Y, { faces: 'se', ...big }); flight(s, k.at(mx, -3), 2, Y, 0, { rise: 0.21, tread: 0.38, hex: '#9b8e7c' });

// ---- women's quarters on a U plan, court terrace between its wings ----------------------------------------------------
const ax = 1.8, H0 = 3, body = wing(s, { x: ax, z: -20.2, y: H0, up: 0.45, H: 2.65, zone: WHITE, bx: Array(6).fill(2.65), bz: [2.7, 1.3], ends: ['gable', 'gable'], out: [0.8, 0.8], over: 1.05, rise: 2.05, look: { rafters: 0, course: 0.85 }, porch: { s: [1, 4] }, s: [null, q.door({ w: 1.3, h: 1.6, lit: true }), lattice({ w: 1.7 }), lattice({ w: 1.7 }), q.leaves(), null], n: [q.window({ white: WHITE }), q.bare({ white: WHITE }), q.board({ over: WHITE })], w: [q.plain({ white: WHITE }), q.bare({ white: WHITE })], e: [q.plain({ white: WHITE }), q.bare({ white: WHITE })] });
for (const t of [-1, 1]) { // gable to the yard; in the east the hearth below and a railed loft above it
  const w = wing(s, { x: ax + t * 6.4, z: -16.1, turn: t * hp, y: H0 - 0.2, up: 0.05, H: 3.05, zone: WHITE, bx: [2.1, 2.1], bz: [3], ends: t > 0 ? ['gable', 'joint'] : ['joint', 'gable'], out: t > 0 ? [0.9, 2.6] : [2.6, 0.9], over: 1, rise: 1.6, spare: true, into: [body], s: [q.window({ white: WHITE }), q.plain({ white: WHITE })], n: [q.board({ door: true, over: WHITE }), q.window({ white: WHITE, lit: true })] });
  const g = k.at(ax + t * 6.4, -14), y = H0 - 0.2;
  if (t > 0) { q.dark()(g, -1.4, 1.4, y, y + 1.45); g.box(-1.5, 1.5, y + 1.45, y + 1.6, -0.6, 0.12, C.timber, { skip: 'n' }); railing(g, [[-1.4, 0.05], [1.4, 0.05]], y + 1.6, { h: 0.5, gap: 0.5, c: C.timber }); q.board()(g.at(0, -0.5), -1.4, 1.4, y + 1.6, y + 2.7); }
  else { q.plain({ white: WHITE })(g, -1.4, 1.4, y, y + 1.5); q.window({ white: WHITE, w: 1.1, h: 0.7, sill: 0.3, rails: [] })(g, -1.4, 1.4, y + 1.5, y + 2.7); }
  g.poly([[-1.5, w.plate, 0.02], [1.5, w.plate, 0.02], [0, w.ridge - 0.5, 0.02]], WHITE);
}
base(s, k, -8.8, 14, -14, -9, 2.45, { faces: 'swe', bottom: { s: Y }, ...big, size: 1.5 }); base(s, k, -7.6, 11.4, -23.4, -13.4, H0 - 0.2, { faces: 'swe', bottom: { s: 2.4, w: 1, e: 1.6 }, ...big, size: 1.9, row: 0.5 });
k.box(ax - 1, ax + 1, 2.4, 2.8, -11.9, -10.9, '#a39a8b', { amt: 0.1 }); flight(s, k.at(mx - 0.8, -9), 1.6, 2.45, Y, { rise: 0.19 });

// ---- range of 4 bays facing west, side building, gate range, pond, walls ----------------------------------------------
wing(s, { x: 16.4, z: 4.4, turn: -hp, y: 0.35, up: 0.4, H: 2.4, zone, bx: Array(4).fill(2.4), bz: [2.5], ends: ['gable', 'gable'], out: [0.7, 0.7], over: 0.95, rise: 1.5, spare: true, s: [q.door({}), q.board({ door: true, over }), q.board({ vent: 0.3, over }), q.door({ lit: true })], n: [q.bare()], e: [q.plain()], w: [q.plain()] }); base(s, k, 14.6, 18, -0.9, 9.7, 0.35, { faces: 'ws', size: 1.6 });
wing(s, { x: -12.2, z: -4.4, turn: hp, y: 1.2, up: 0.1, H: 2.4, zone, bx: Array(3).fill(2.5), bz: [2.6], ends: ['gable', 'gable'], out: [0.7, 0.7], over: 0.95, rise: 1.5, spare: true, s: [q.window({}), q.board({ door: true, over }), q.plain()], n: [q.bare()], w: [q.plain()], e: [q.bare()] }); base(s, k, -14.2, gx - 8.3, -8.8, 0, 1.2, { faces: 'swe', ...big, size: 1.6 });
gateRange(s, { x: -3.6, z: 15.6, gate: 2.6, y: 0.2, H: 2.35, tall: 1.05, white: PALE, left: [2.5], right: [2.4, 2.4, 2.4], front: { l: [q.bare({ rails: [0.45] })], r: [q.bare({ rails: [0.45], high: true }), q.bare({ rails: [0.45], high: true }), q.bare({ rails: [0.45] })] }, rear: { l: [q.leaves()], r: [q.leaves(), q.door({ lit: true }), q.door({})] } });
pond(k, [[6.6, 9.4], [12.6, 9.4], [12.6, 13.6], [6.6, 13.6]], { water: 0.08, rim: 0.3, leaves: 12, size: 1.6, stone: '#8f8371', width: 0.4 }); s.block(k, 6.2, 13, 9, 14, 0.3);
const wall = { h: 1.6, body: '#ad9672', stone: '#857a6a', coarse: 2.4, courses: 1, front: -1 };
yardWall(s, [[18.6, 15.6], [5, 15.6]], wall); yardWall(s, [[-7.5, 15.6], [-14.8, 15.6]], wall); yardWall(s, [[-14.8, 15.6, 0], [-14.8, -1, 0], [-14.8, -9, 0.2], [-9.4, -17, 1], [-9.4, -24.8, 1.9]], { ...wall, coarse: 6, courses: 0 }); yardWall(s, [[-9.4, -24.8, 1.9], [14.4, -24.8, 2.9], [18.6, -9.2, 1.2], [18.6, -2, 0.2], [18.6, 15.6, 0]], { ...wall, coarse: 7, courses: 0 });
for (const [x, z, r] of [[-5, 1, 0.6], [gx - 6.9, -0.9, 0.55], [gx - 4.6, -0.85, 0.5], [6.2, -0.95, 0.75], [4.4, 8, 0.9], [13.4, 7.4, 0.7]]) bush(k, x, z, z < 0 ? Y : 0, r, { seed: x + 60, h: r * 0.7 });

await publish(k, {
  id: 'namwon-mongsimjae-house', name: '남원 몽심재 고택', en: 'Mongsimjae House, Namwon', gu: '남원', enGu: 'Namwon', ...at, code: '18-0001490000000-35',
  yard: { level: 113.7, outline: [[-15, -2], [18.8, -2], [18.8, 16.4], [-15, 16.4]], edge: 3, reach: 14 },
  footprint: [[-15.2, -9.2], [-9.8, -17.2], [-9.8, -25.2], [14.8, -25.2], [19, -9.4], [19, 16.4], [-1, 17.6], [-6, 17.6], [-15.2, 16.4]], coll: s.coll,
  notes: {
    documented: 'raised gate with a floored bay on its west side and three bays on its east side, pond and range of four bays east of the yard, guest quarters of five bays on a high terrace with eight sided posts, board with the name in the third bay, outer floor that reaches past the posts, middle gate range of three bays with steps, women\'s quarters behind them on a U plan, hearth below and loft above at the end of the east wing. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0012050) adds the depth of the guest quarters, the raised railed floor of the west bay, six bays for the women\'s quarters and the gable of the west wing.',
    seen: 'terrace of large flat stones with a stair cut into it, lattice doors, pale ochre and white plaster, the stone terrace in the court with a flat stone on it.',
    estimated: 'heights of all terraces, bays in metres, place of gate, pond, side range, side building and walls. The mapped outlines give place and size of both main houses only. The strokes on the board only suggest writing.', left: 'smaller sheds along the west wall.',
  },
});
