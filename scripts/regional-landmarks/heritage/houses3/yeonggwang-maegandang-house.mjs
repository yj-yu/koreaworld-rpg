// Maegandang house at Donggan-ri, Yeonggwang, 1868: head house of a clan at the foot of a hill, turned to the north.
// Documented: guest quarters, school, groom's house and pond round the outer yard, women's quarters and a lower house of 1942 round the inner
// yard behind a middle gate, shrine on the slope behind; the outer gate is a gate of honour with an upper storey, a gate for every day in the
// bay beside it, its board written by a brother of the king. The Encyclopedia of Korean Culture (E0037219) adds the inner yard in the west, the
// outer one in the east, terraces from south to north, a straight women's quarters with wings added on both sides.
// From photographs: upper storey glazed in white frames under a roof with steep corners, house on a terrace of large field stones with a stair
// in the middle, two stores of boards in front of it, a small house of three bays with old board doors, earth walls with tiled caps, lotus pond.
// Mapped: outlines of 13.5 by 6 m (women's quarters) and 12 by 4.6 m (gate range) that share one heading.
import { bush } from '../houses/parts-yard.mjs';
import { railing } from '../houses/parts-floor.mjs';
import { signboard } from '../halls-south/parts-hall.mjs';
import { pond } from '../pavilions/parts-pond.mjs';
import { base, compound, flight, publish, sideGate, yardWall } from '../houses2/parts-site.mjs';
import { palette } from '../houses2/parts-fills.mjs';
import { tree } from '../houses2/parts-garden.mjs';
import { house, hp, store, through, treads } from './parts-house.mjs';
import { upperRoom } from './parts-upper.mjs';

const at = { lat: 35.240775, lon: 126.4744, ry: 2.896 };
const s = compound({ ...at, seed: 234, wood: 'dark', tint: { timber: '#74665a', timberDark: '#4a4038', board: '#776a5d', red: '#7d6a58', greenHi: '#97836d' } }), { k } = s;
const PALE = '#dccfae', q = palette({ wood: '#61554a', white: PALE, dark: '#4d433a', board: '#7a6d60' }), over = PALE, zone = PALE, plain = q.bare({ rails: [0.4] });
const rough = { size: 1.9, row: 0.42, hex: '#8d8575', amt: 0.26, joint: '#4f483e', top: '#ab9a7e', step: '#99917f' }, win = u => q.door({ w: 1.15, h: 1.35, sill: 0.3, cols: 4, rows: 4, ...u });

// ---- gate of honour: upper storey over the middle of the range, the gate for every day on its right ---------------------
const gate = store(s, { x: -18.8, z: 20.5, bx: [2.1, 2.1, 2.7, 2.2, 2.1], D: 2.7, plain, y: 0.25, H: 2.65, zone, rise: 1.45, solid: false, look: { course: 0.95, rear: 1.9, rafters: 1.4, plain: false }, rock: rough, m: [0.5, 0.5, 0.9, 0.9], s: [plain, q.window({ w: 0.8, h: 0.7, sill: 1.3 }), null, null, plain], n: [q.door({ lit: true }), null, null, q.board({ door: true, over }), plain] });
through(s, gate, 3, { fill: plain, top: 2.4 });
{ const f = gate.f, [a, b] = [gate.S.s.P[2], gate.S.s.P[3]], x = (a + b) / 2, up = upperRoom(s, gate, { x, W: 2.7, D: 2.4 }); q.leaves({ n: 2 })(f.at(0, gate.Z - 0.5), a, b, 0.3, 2.7); q.bare()(f.at(a + b, gate.Z - 0.62, Math.PI), a, b, 0.3, 2.7); signboard(f, x, 2.62, gate.Z + 0.12, { w: 1.5, h: 0.5, n: 3, ground: '#20201f' }); s.block(f, a, b, gate.Z - 0.6, gate.Z - 0.4, up.roof.ridge); s.block(f, gate.S.s.P[0], a, -gate.Z, gate.Z, 3); }

// ---- guest quarters of seven bays behind the outer yard, three boards ----------------------------------------------------
const guest = house(s, { x: -22.4, z: 4, y: 0.75, up: 0.5, H: 2.75, zone, bx: Array(7).fill(2.2), bz: [1.2, 2.6, 1.3], over: 1.1, rise: 2.3, look: { lift: 0.48, course: 1.15, rear: 2.4, rafters: 2.2 }, porch: { s: [1, 6] }, spare: true, rock: rough, m: [0.8, 0.8, 1.1, 0.6], steps: { at: 0, w: 2 }, s: [q.board({ door: true, over }), win({ lit: true }), win({ lit: true }), q.leaves(), q.leaves(), win(), win({ lit: true })], n: [plain, q.window({}), plain, plain, plain], e: [plain, q.window({}), null], w: [plain, q.window({}), null] });
[-3.3, 0, 4.4].forEach((x, i) => signboard(guest.f, x, guest.top - 0.52, guest.Z - 1.15, { w: 1.3, h: 0.4, n: 3, ground: i ? '#d8d0ba' : '#2a2724', ink: i ? '#2b2622' : '#e6dfcc' })); treads(guest, [-4.4, 4.4]);

// ---- women's quarters on a terrace of field stones, a store on its left, the lower house of 1942 on its right -------------
const T = 1.05, main = house(s, { x: -3.2, z: 2.7, y: T, up: 0.5, H: 2.7, zone, bx: [1.5, 2.05, 2.05, 2.05, 2.05, 2], bz: [3, 1.3], over: 1, rise: 2, mortar: 's', spare: true, look: { lift: 0.42, course: 0.85, rear: 2.2, rafters: 1.5 }, porch: { s: [1, 4] }, rock: { ...rough, size: 1.4, row: 0.36 }, m: [0.8, 0.8, 1, 0.8], faces: 'se', steps: { at: 0.2, w: 2.2 }, s: [plain, win({ lit: true }), win(), win({ lit: true }), win(), q.board({ door: true, vent: 0.2 })], n: [q.board({ door: true, over }), q.window({}), plain, plain, plain, plain], e: [q.window({}), plain], w: [plain, plain] });
treads(main, [-2.4, 2.8], { d: 0.7 });
store(s, { x: -11.4, z: 8.4, turn: hp, bx: [2.1, 2.1, 2.1, 2.1], D: 2.5, y: 0.3, plain, zone, rock: rough, ends: ['hip', 'hip'], out: [0.9, 0.9], s: [q.board({ door: true, over }), q.board({ vent: 0.35, over }), q.board({ vent: 0.35, over }), q.board({ door: true, over })] });
house(s, { x: 6.2, z: 8.6, turn: -hp, y: 0.3, up: 0.35, H: 2.45, zone, bx: Array(4).fill(2.25), bz: [2.5, 1], over: 0.95, rise: 1.75, spare: true, look: { course: 1.1, rear: 2 }, porch: { s: [1, 2] }, rock: rough, m: [0.5, 0.5, 0.8, 0.5], s: [q.board({ door: true, over }), win({ lit: true }), win(), q.plain()], n: [plain, q.window({})], e: [plain, null], w: [plain, null] });
const mid = store(s, { x: -2.6, z: 16, bx: [2.2, 2.3, 2.2], D: 2.3, plain, y: 0.25, H: 2.35, zone, solid: false, rock: rough, s: [plain, null, plain], n: [q.board({ door: true, over }), null, plain] }); through(s, mid, 1, { fill: plain, top: 2.15 });

// ---- groom's house by the gate, school beside the pond behind the guest quarters -----------------------------------------
store(s, { x: -31.2, z: 13.2, turn: hp, bx: [2.2, 2.2, 2.2], D: 2.4, y: 0.25, plain, zone, rock: rough, s: [q.board({ door: true, over }), q.door({ lit: true }), q.board({ vent: 0.4, over })] });
const school = house(s, { x: -17.6, z: -9.4, y: 0.95, up: 0.5, H: 2.5, zone, bx: [2.2, 2.2, 2.2], bz: [2.3, 1.2], over: 1.1, rise: 2.1, spare: true, look: { lift: 0.5, course: 1.05, rear: 2.3, split: 0.55 }, porch: { s: [0, 2] }, rock: rough, faces: 's', m: [0.8, 0.8, 1, 0.6], steps: { at: 0, w: 1.4 }, s: [q.leaves(), win({ lit: true }), win()], n: [plain, q.window({}), plain], e: [plain, null], w: [q.window({}), null] });
railing(school.f, [[-1.1, school.Z + 0.12], [-school.X - 0.05, school.Z + 0.12], [-school.X - 0.05, school.Z - 1.2]], school.floor, { h: 0.5, gap: 1.2 });
pond(k, [[-31, -12.6], [-23.4, -12.6], [-23.4, -6.4], [-31, -6.4]], { water: 0.08, rim: 0.42, leaves: 12, size: 0.95, stone: '#8f8878', width: 0.4 }); s.block(k, -31.5, -22.9, -13.1, -5.9, 0.42);

// ---- shrine on its terrace: three bays of old board doors, wall and gate -------------------------------------------------
const S = 1.7; base(s, k, -11, 8.6, -21.4, -7.6, S, { faces: 'se', ...rough, size: 2.4, row: 0.56, top: '#8c9560' }); flight(s, k.at(-1.4, -7.6), 1.6, S, 0, { rise: 0.21, hex: rough.step });
const shrine = house(s, { x: -1.4, z: -16.4, y: S + 0.45, ground: S, up: 0.4, H: 2.4, zone, bx: [2, 2.5, 2], bz: [2.4, 1.1], ends: ['gable', 'gable'], out: [0.9, 0.9], over: 1.05, rise: 1.85, look: { lift: 0.4, course: 0.8, rafters: 1.1, rear: 2 }, spare: true, porch: { s: [0, 2] }, rock: rough, faces: 's', m: [0.7, 0.7, 1, 0.5], steps: { at: 0, w: 1.3 }, s: [q.board({ door: true, width: 0.5 })], n: [plain], e: [plain, null], w: [plain, null] });
treads(shrine, [0], { d: 0.75, h: 0.3, L: 1.6, hex: '#8c8f90' });

// ---- walls of earth with tiled caps, trees, azaleas ----------------------------------------------------------------------
const wall = { h: 1.65, body: '#c09a62', stone: '#94866f', coarse: 6, courses: 1, front: -1 }, far = { ...wall, coarse: 14, courses: 0 };
yardWall(s, [[9.4, 16], [1.2, 16]], wall); yardWall(s, [[-6.5, 16], [-11, 16], [-11, 20.5], [-13, 20.5]], wall); yardWall(s, [[-24.7, 20.5], [-33.6, 20.5]], wall); yardWall(s, [[-33.6, 20.5], [-33.6, -14.8], [-11.2, -14.8]], far);
yardWall(s, [[-11.8, 3], [-11.8, -7.4]], { ...far, front: 0 }); yardWall(s, [[9.4, 16], [9.4, -7.4]], { ...far, front: 1 });
yardWall(s, [[-2.4, -8, S], [-10.7, -8, S], [-10.7, -21.1, S], [8.3, -21.1, S], [8.3, -8, S], [-0.4, -8, S]], { ...far, front: 1, h: 1.45 }); sideGate(s, -1.4, -8, 0, S, { w: 1.7, h: 2.15 });
tree(k, 6.4, -4.6, 7, 2.1, { seed: 9 });
for (const [x, z, r, red] of [[-27.4, 16.6, 0.8], [-13.2, 14.6, 0.8, 1], [-14.2, 12.8, 0.7, 1], [-26, 18.6, 0.8], [-6.4, -19, 0.8], [-22, -5.6, 0.7]]) bush(k, x, z, z < -15 ? S : 0, r, { seed: x + 50, ...(red && { shadeHex: '#7d2440', midHex: '#a83456', sunHex: '#c2506f' }) });

await publish(k, {
  id: 'yeonggwang-maegandang-house', name: '영광 매간당 고택', en: 'Maegandang House, Yeonggwang', gu: '영광', enGu: 'Yeonggwang', ...at, code: '18-0002340000000-36', level: 19.9,
  footprint: [[-34.2, -15.4], [-11.4, -15.4], [-11.4, -21.9], [9, -21.9], [10, -7], [10, 16.7], [-10.4, 18], [-10.4, 21.2], [-13, 22.8], [-24.6, 22.8], [-34.2, 21.2]], coll: s.coll,
  notes: {
    documented: 'gate of honour with an upper storey and a gate for every day in the bay beside it, guest quarters, school and groom\'s house round the outer yard, middle gate, women\'s quarters and lower house round the inner yard, shrine on the slope behind, the whole turned to the north. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0037219) adds the inner yard in the west and the outer yard in the east.',
    seen: 'glazed upper storey under steep corners, terrace of large field stones with a stair in the middle, low stores of boards before the house, old board doors, earth walls with tiled caps, lotus pond below a small raised house.',
    estimated: 'seven bays for the guest quarters come from press reports. Two mapped outlines give place and size of women\'s quarters and gate range, the other places follow the text. Heights, bays, levels, the terrace of the shrine; the old board doors are given to the shrine. The strokes on the boards only suggest writing.', left: 'the store behind the women\'s quarters and the tiles with characters.',
  },
});
