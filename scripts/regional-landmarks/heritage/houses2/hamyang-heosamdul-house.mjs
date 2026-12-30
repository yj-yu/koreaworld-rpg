// Heo Sam-dul house at Anui, Hamyang, 1918: a rich farmer's house whose kitchen lies in the folded corner of the women's quarters.
// Documented: gate facing north, guest quarters on a T plan facing east with raised railed floors, outer range of 4 by 2 bays on their
// right, inner range of 6 bays with a way through on their left, store of 2 bays, women's quarters on an L plan whose corner is folded once,
// wings of 4 and 3 bays, a square kitchen in the fold with its door drawn forward.
// From photographs: raised gate between low ranges with barred windows, garden walls that lead to it, pink and ochre plaster, a gable
// over the raised corner room, narrow outer floors on short posts, white mortar at the eave tiles.
// Mapped: a building of 13.5 by 7.5 m next to the official point is the size of the outer range; it gives place and heading.
import { deck, railing, stilts } from '../houses/parts-floor.mjs';
import { bush } from '../houses/parts-yard.mjs';
import { base, compound, publish, yardWall, C } from './parts-site.mjs';
import { wing } from './parts-wing.mjs';
import { palette } from './parts-fills.mjs';
import { cut, mitre } from './parts-fold.mjs';
import { gateRange } from './parts-gate.mjs';

const at = { lat: 35.630346, lon: 127.810782, ry: 1.165 }, hp = Math.PI / 2, T8 = Math.tan(Math.PI / 8);
const s = compound({ ...at, seed: 207, wood: 'dark', tint: { timber: '#7d5a3f', timberDark: '#50392a', board: '#725139', red: '#80593b', green: '#80593b' } }), { k } = s;
const OCHRE = '#cfa473', PINK = '#d8ab90', q = palette({ wood: '#60442f', white: OCHRE, dark: '#50392a', board: '#76553a' }), p = palette({ wood: '#60442f', white: PINK, dark: '#50392a', board: '#76553a' }), zone = OCHRE, over = OCHRE;
const lattice = o => q.door({ w: 1.25, h: 1.6, cols: 6, rows: 4, ...o });

// ---- guest quarters: seven bays, the raised room at the right end reaches forward ------------------------------------
const Y = 0.4, b = 2.35, gx = -3.35, guest = wing(s, { x: gx, z: 0, y: Y, up: 0.5, H: 2.95, zone, bx: Array(7).fill(b), bz: [2.6, 1.4], over: 1.15, rise: 2.15, mortar: 's', round: true, look: { lift: 0.5, rafters: 1.2, gable: '#8c6a4c' }, porch: { s: [0, 4] },
  s: [lattice({ lit: true }), lattice(), lattice({ lit: true }), q.leaves(), q.leaves(), null, null], n: [q.bare(), q.bare(), q.leaves(), q.leaves(), q.bare(), q.window({}), q.bare()], w: [q.window({}), null], e: [q.bare(), null] });
{ // the floor of the first bay stands higher than that of the second, a railing runs before both
  const f = guest.f, a = -guest.X, z = guest.Z, y = guest.floor;
  deck(f, [a, a + b], [z - 1.4, z + 0.45], y + 0.5, { t: 0.2, gap: 0.8 }); deck(f, [a + b, a + 2 * b], [z - 1.4, z + 0.45], y + 0.22, { t: 0.2, gap: 0.8 });
  railing(f, [[a, z - 1.4], [a, z + 0.4], [a + b, z + 0.4]], y + 0.5, { h: 0.52, gap: 1, c: C.timber, board: '#8a6749' }); railing(f, [[a + b, z + 0.4], [a + 2 * b, z + 0.4]], y + 0.22, { h: 0.52, gap: 1, c: C.timber, board: '#8a6749' });
}
/** Glazed lattice from post to post above the raised floor, open space with short posts below it. */
const raised = o => (f, a, c, y, t) => { q.dark()(f.at(0, -0.6), a, c, y, y + 0.95); q.door({ w: c - a - 0.2, h: 1.5, sill: 0.1, cols: 8, rows: 3, ...o })(f, a, c, y + 1.05, t); };
const rx = gx + 2.5 * b, zf = 5, W = 2 * b, nose = wing(s, { x: rx, z: zf - 1.5, turn: hp, y: Y, up: 1.05, H: 2.95, zone, bx: [3], bz: [b, b], ends: ['hip', 'joint'], out: [1.05, 3.6], over: 1.1, rise: 2.1, mortar: 'w', round: true, into: [guest], look: { lift: 0.5, course: 0.85, rafters: 1.3, gable: '#a98561' }, s: [raised({ lit: true })], w: [raised({}), raised({ lit: true })], n: [raised({})] });
{ const y = nose.floor, o = 0.6, l = rx - W / 2, r = rx + W / 2; deck(k, [l - o, r + o], [zf + 0.05, zf + o], y, { t: 0.13, along: 'x', gap: 0.27 }); for (const [u, v] of [[l - o, l - 0.05], [r + 0.05, r + o]]) deck(k, [u, v], [2.4, zf + 0.05], y, { t: 0.13, gap: 0.27 });
  railing(k, [[l - o + 0.05, 2.5], [l - o + 0.05, zf + o - 0.05], [r + o - 0.05, zf + o - 0.05], [r + o - 0.05, 2.5]], y, { h: 0.52, gap: 1, c: C.timber, board: '#8a6749' }); stilts(k, [[l - 0.5, zf + 0.5], [rx, zf + 0.5], [r + 0.5, zf + 0.5]], y - 0.12, () => Y, { r: 0.09, square: true, stone: null }); }
base(s, k, gx - 9, 5.8, -2.9, 2.75, Y, { faces: 'sw', size: 1.4 }); base(s, k, rx - W / 2 - 0.9, 5.8, 2.75, zf + 0.9, Y, { faces: 'swe', size: 1.4 });

// ---- outer range on its mapped place, inner range with a way through, store ------------------------------------------
wing(s, { x: 12.6, z: 0.3, y: 0.35, up: 0.4, H: 2.6, zone: PINK, bx: Array(4).fill(2.8), bz: [2.7, 2.8], over: 1.05, rise: 2.3, spare: true, look: { lift: 0.42 }, s: [p.bare(), p.door({ w: 1.6, h: 1.6, cols: 6, rows: 4, lit: true }), p.bare(), p.board({ door: true, over: PINK })], n: [p.bare(), p.window({})], e: [p.window({}), p.bare()], w: [p.bare(), p.window({})] });
deck(k, [8, 12.3], [3.2, 3.95], 0.85, { t: 0.13, gap: 0.3, hex: '#8a6749', edges: 'sew' }); stilts(k, [[8.3, 3.8], [12, 3.8]], 0.73, () => 0.35, { r: 0.07, square: true, stone: null }); base(s, k, 6.4, 18.9, -3.1, 4.3, 0.35, { faces: 'swe', size: 1.1, hex: '#8f887c', size: 1.8 });
const ix = -14.4, L = 2.4, inner = wing(s, { x: ix, z: -11.4, turn: hp, y: 0.3, up: 0.05, H: 2.45, zone, bx: Array(6).fill(L), bz: [2.6], ends: ['gable', 'gable'], out: [0.7, 0.7], over: 0.95, rise: 1.5, spare: true, solid: false, s: [null, q.board({ door: true, over }), q.board({ vent: 0.3, over }), q.door({ lit: true }), q.board({ door: true, over }), q.plain()], n: [q.bare(), q.bare(), q.bare({ high: true }), q.bare(), q.bare(), null], e: [q.plain()], w: [q.plain()] });
s.block(inner.f, -2 * L, 3 * L, -1.3, 1.3, 2.9); q.plain()(inner.f.at(-2 * L, 0, -hp), -1.3, 1.3, 0.3, 2.4); base(s, k, ix - 1.9, ix + 1.9, -19, -3.8, 0.3, { faces: 'e', size: 1.7 });
wing(s, { x: -10.4, z: -22.6, y: 0.35, up: 0.1, H: 2.4, zone, bx: [2.5, 2.5], bz: [2.6], ends: ['gable', 'gable'], out: [0.7, 0.7], over: 0.95, rise: 1.5, spare: true, look: { course: 1.2 }, s: [q.board({ door: true, over }), q.board({ door: true, over })], n: [q.bare()], e: [q.plain()], w: [q.plain()] });

// ---- women's quarters: wings of three and four bays, the kitchen in the fold between them ----------------------------
const Z = 2.5, x1 = 3, z1 = -24.54, x2 = 8.5, z2 = z1 + 5.5, H = 0.55, wide = Z * T8, eaves = { y: H, up: 0.5, H: 2.75, zone, over: 1.1, rise: 2.2, spare: true, look: { lift: 0.4 } }, slant = d => [Math.cos(Math.PI / 8), d * Math.sin(Math.PI / 8)];
const wa = 8, wb = 10, la = x1 - wide - wa / 2, lb = z2 + wide + wb / 2, reach = 1.7 + wide;
const side = k.at(la, z1), arm = cut(side, [[...slant(1), (x1 - la) * Math.cos(Math.PI / 8)]], () => wing(s, { ...eaves, x: la, z: z1, bx: Array(3).fill(wa / 3), bz: [3.6, 1.4], ends: ['hip', 'joint'], out: [1.1, reach + 0.5], porch: { s: [0, 2] }, s: [q.leaves(), lattice(), lattice({ lit: true })], n: [q.bare(), q.window({})], w: [q.window({}), null] }));
cut(k.at(x2, lb, -hp), [[-Math.cos(Math.PI / 8), Math.sin(Math.PI / 8), (lb - z2) * Math.cos(Math.PI / 8)]], () => wing(s, { ...eaves, x: x2, z: lb, turn: -hp, bx: Array(4).fill(wb / 4), bz: [3.6, 1.4], ends: ['joint', 'hip'], out: [reach + 0.5, 1.1], porch: { s: [0, 3] }, s: [lattice({ lit: true }), q.leaves(), q.leaves(), lattice()], n: [q.bare()], e: [q.window({}), null] }));
const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2, half = 5.5 / Math.SQRT2, kit = 2 * (half - wide), f = k.at(mx, mz, -hp / 2);
cut(f, [[...slant(1), half * Math.cos(Math.PI / 8)], [-Math.cos(Math.PI / 8), Math.sin(Math.PI / 8), half * Math.cos(Math.PI / 8)]], () => wing(s, { ...eaves, x: mx, z: mz, turn: -hp / 2, bx: [kit * 0.27, kit * 0.46, kit * 0.27], bz: [3.8, 1.2], ends: ['joint', 'joint'], out: [reach + 1, reach + 1], s: [null, null, null] }));
q.board({ door: true, vent: 0.2, over })(f.at(0, 2.2), -kit * 0.23, kit * 0.23, H + 0.05, H + 2.4); for (const t of [1, -1]) { q.board({ vent: 0.3, over })(f.at(0, 1.3), t > 0 ? kit * 0.23 : -kit / 2 - 0.9, t > 0 ? kit / 2 + 0.9 : -kit * 0.23, H + 0.05, H + 2.4); q.bare()(f.at(t * kit * 0.23, 0, t * hp), t > 0 ? -2.2 : 1.3, t > 0 ? -1.3 : 2.2, H, H + 2.4); }
q.plain({ split: 4 })(f.at(0, 0, Math.PI).at(0, Z), -half - wide, half + wide, H, H + 2.75); q.bare()(k.at(0, z1, Math.PI).at(0, Z), -x1 - wide, -x1 + wide, H, H + 2.75); q.bare()(k.at(x2, 0, hp).at(0, Z), -z2 - wide, -z2 + wide, H, H + 2.75);
mitre(k, x1, z1, Math.PI - Math.PI / 8, arm.roof); mitre(k, x2, z2, hp + Math.PI / 8, arm.roof);
base(s, k, la - 5, x1 - wide, z1 - 3, z1 + 3.2, H, { faces: 'swe', size: 1.7 }); base(s, k, x2 - 3.2, x2 + 3, z2 + wide, lb + 6, H, { faces: 'swe', size: 1.7 }); base(s, f, -half - 1.6, half + 1.6, -3, 2.9, H - 0.01, { faces: 's', size: 1.7 });

// ---- gate facing north with its ranges, garden walls before it, walls round the yards, well and jars ------------------
const gz = 14.5, gateX = 17;
gateRange(s, { x: gateX, z: gz, turn: hp, gate: 2.7, y: 0.15, H: 2.3, tall: 0.95, top: 'hip', white: OCHRE, look: { course: 1.1 }, left: [2.4, 2.4], right: [2.4, 2.4, 2.4], front: { l: [q.bare({ rails: [0.5], high: true })], r: [q.bare({ rails: [0.5], high: true })] }, rear: { l: [q.board({ door: true, over }), q.bare()], r: [q.board({ door: true, over }), q.bare()] } });
const wall = { h: 1.6, body: '#c39a68', stone: '#988c79', front: 1, coarse: 2.6 }, far = { ...wall, coarse: 9, courses: 0 };
yardWall(s, [[18.6, gz + 2.7], [22.2, gz + 3.6]], { ...wall, front: -1 }); yardWall(s, [[18.6, gz - 2.7], [23.2, gz - 3.4]], wall);
yardWall(s, [[17, gz + 6.4], [17, gz + 9], [-17.2, gz + 9]], { ...wall, coarse: 5, front: -1 }); yardWall(s, [[-17.2, gz + 9], [-17.2, -28.6], [15.5, -28.6]], { ...far, front: 1 }); yardWall(s, [[15.5, -28.6], [15.5, -4], [19.6, -4], [19.6, 4.6], [17, 5.6]], { ...far, front: 1 });
for (const [x, z, r] of [[-13.6, 4.6, 1.1], [-9, 20.6, 0.9], [6.6, 6.2, 0.8]]) bush(k, x, z, 0, r, { seed: x + 70 });

await publish(k, {
  id: 'hamyang-heosamdul-house', name: '함양 허삼둘 고택', en: 'Heo Sam-dul House, Hamyang', gu: '함양', enGu: 'Hamyang', ...at, code: '18-0002070000000-38', level: 200.7,
  footprint: [[-17.6, -29], [15.9, -29], [15.9, -4.4], [20, -4.4], [20, 9.6], [23.6, 10.6], [23, 18.6], [18.8, 24], [-17.6, 24]], coll: s.coll,
  notes: {
    documented: 'north facing gate, guest quarters on a T plan with railed raised floors, outer range on their right, inner range, store and women\'s quarters round a court, the L plan with its corner folded once, equal wings, the kitchen in the fold with its door drawn forward. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0062211) adds the bays (7 for the guest quarters, 4 by 2 for the outer range, 6 for the inner range, 2 for the store, 4 and 3 for the wings), the kitchen of about 4.8 m square, the steps between the raised floors and the sides on which the ranges lie.',
    seen: 'raised gate with barred windows beside it and garden walls that lead to it, gable over the raised corner room, pink and ochre plaster, outer floor on short posts, mortar at the eave tiles.',
    estimated: 'the outer range is set on a mapped building of its size next to the official point, all other houses are placed from the text; bay widths, heights, distances, place of the gate and walls.', left: 'the back rooms of the guest quarters that make the stem of the T longer to the rear.',
  },
});
