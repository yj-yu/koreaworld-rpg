// Mansan house at Chunyang, Bonghwa, built in 1878: gate range of 11 bays, house on a closed square, study, detached guest hall.
// Documented: main house on a square plan entered from the side, study of 2 by 1 bays under a hipped roof, detached hall (Chilryuheon) of 4 by 2
// bays with an outer floor, gate range of 11 bays with a raised gate.
// From photographs: five bays with an open hall on the left, fret lattices between white panels, an ochre bay on the right, curved tiles
// stacked like scales under the floors, dark panelled leaves on the left side, name boards, a round flower bed rimmed with tiles.
// Mapped: a block of 22 by 15.5 m for the square and a long building of 17 by 5 m where the gate range stands; the front faces east.
import { signboard } from '../halls-south/parts-hall.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { bush } from '../houses/parts-yard.mjs';
import { base, compound, flight, publish, sideGate, yardWall, C } from './parts-site.mjs';
import { wing } from './parts-wing.mjs';
import { palette, tileScreen } from './parts-fills.mjs';
import { gateRange } from './parts-gate.mjs';
import { bench, jar, tileBed } from './parts-garden.mjs';

const at = { lat: 36.940651, lon: 128.913491, ry: Math.PI / 2 }, hp = Math.PI / 2;
const s = compound({ ...at, seed: 279, wood: 'dark', tint: { timber: '#4d3f35', timberDark: '#352b24', board: '#544539', red: '#6d543f', green: '#6d543f', soffit: '#a48e6d' } }), { k } = s;
const WHITE = '#e9e6dd', OCHRE = '#c9ab7e', zone = WHITE, q = palette({ wood: '#453930', white: WHITE, dark: '#3d332b' }), o = palette({ wood: '#453930', white: OCHRE, dark: '#3d332b' });
const fretDoor = u => q.door({ kind: 'fret', w: 1.25, h: 1.5, sill: 0.12, ear: 0.6, blank: '#f0eee6', ...u });

// ---- the square: guest quarters in front, women's quarters at the back, a wing on each side of the court ------------
const cx = -4.65, W = 13.3, Y = 0.85;
const guest = wing(s, { x: cx, z: -2.85, y: Y, up: 0.6, H: 2.85, bx: Array(5).fill(W / 5), bz: [2.3, 2.3, 1.5], zone, over: 1.15, rise: 2.5, mortar: 's', look: { lift: 0.5, rafters: 1.1, gable: '#8d7d68' }, porch: { s: [0, 3] }, under: tileScreen,
  s: [q.door({ w: 1.2, h: 1.7, ear: 0.55 }), null, fretDoor({ lit: true }), fretDoor(), o.door({ w: 1.1, h: 0.95, sill: 0.95, rails: [0.32], cols: 8, rows: 3 })],
  w: [q.leaves({ n: 3 }), q.leaves({ n: 3 }), null], e: [o.bare(), o.window({}), o.bare()] });
{ // open hall in the second bay, narrow floor along the left side, name boards
  const f = guest.f, x = -W / 2 + W / 5, y = guest.floor, F = f.at(0, 0, -hp); f.poly([[x, y, 1.55], [x + W / 5, y, 1.55], [x + W / 5, y, -guest.Z], [x, y, -guest.Z]], '#6f5a47'); q.leaves()(f.at(0, -0.7), x, x + W / 5, y, y + 2.1);
  for (const d of [x, x + W / 5]) q.bare()(f.at(d, 0, d === x ? hp : -hp), d === x ? -1.55 : -0.7, d === x ? 0.7 : 1.55, y, y + 2.1);
  deck(F, [-guest.Z, guest.Z - 1.5], [W / 2 + 0.05, W / 2 + 0.85], y, { t: 0.12, along: 'x', gap: 0.27, hex: '#6b5746' }); tileScreen(F.at(0, W / 2 + 0.7), -guest.Z, guest.Z - 1.5, Y, y - 0.12);
  signboard(f, x + W / 10, y + 2.12, guest.Z + 0.13, { w: 1.15, h: 0.4, n: 3, ground: '#d9d2bf', ink: '#2a2623' }); signboard(f, 0.5, y + 1.92, guest.Z - 1.38, { w: 1.5, h: 0.34, n: 4, ground: '#d9d2bf', ink: '#2a2623' });
}
const inner = wing(s, { x: cx, z: -17.6, y: 0.7, up: 0.5, H: 2.65, bx: Array(5).fill(W / 5), bz: [2.7, 1.4], zone, over: 1, rise: 2.1, spare: true, porch: { s: [1, 3] }, s: [q.plain(), q.door({ w: 1.3, lit: true }), q.leaves(), q.leaves(), q.plain()], n: [q.bare()], w: [q.window({}), q.plain()], e: [q.board({ door: true, over: WHITE }), q.bare()] });
for (const [x, D, t, side] of [[-9.95, 2.7, -hp, [q.board({ door: true, over: WHITE }), q.plain(), q.window({}), q.board({ vent: 0.3, over: WHITE })]], [0.6, 2.8, hp, [q.window({}), q.plain(), q.board({ door: true, over: WHITE }), q.plain()]]])
  wing(s, { x, z: -10.65, turn: t, y: 0.5, up: 0.05, H: 2.35, zone, bx: Array(4).fill(2.35), bz: [D], ends: ['joint', 'joint'], out: [2, 2], over: 0.95, rise: 1.45, spare: true, into: [guest, inner], s: side, n: [q.bare(), q.board({ over: WHITE }), q.bare(), q.bare()] });
base(s, k, -12.4, 3.1, -7.2, 1.5, Y, { faces: 'sew', size: 1, row: 0.42, hex: '#8d897f' }); base(s, k, -12.4, 3.1, -20.5, -7.2, 0.5, { faces: 'ew', size: 1.7, row: 0.5 });
flight(s, k.at(cx - W / 5, 1.5), 1.5, Y, 0, { rise: 0.21 }); k.box(cx - 0.2, cx + 1.8, Y - 0.1, Y + 0.24, 0.65, 1.15, C.stoneHi, { amt: 0.1 });

// ---- gate range of 11 bays along the lane ---------------------------------------------------------------------------
const b = 2.16;
gateRange(s, { x: cx - 1.2, z: 18.3, gate: 2.6, y: 0.15, H: 2.35, tall: 0.95, white: OCHRE, left: Array(5).fill(b), right: Array(5).fill(b), front: { l: [o.bare({ rails: [0.5] }), o.bare({ rails: [0.5], high: true })], r: [o.bare({ rails: [0.5], high: true }), o.bare({ rails: [0.5] })] }, rear: { l: [o.door({ lit: true, cols: 4, rows: 4 }), o.board({ over: OCHRE }), o.bare(), o.board({ over: OCHRE }), o.bare()], r: [o.bare(), o.board({ door: true, over: OCHRE }), o.bare(), o.board({ over: OCHRE }), o.bare()] } });

// ---- study on the left of the yard, detached hall on the right in its own wall --------------------------------------
wing(s, { x: -17, z: 7.2, turn: hp, y: 0.4, up: 0.45, H: 2.45, bx: [2.4, 2.4], bz: [2.4, 1], zone, over: 0.95, rise: 1.75, spare: true, look: { split: 0.9, course: 1.1 }, porch: { s: [0, 1] }, s: [q.door({ lit: true }), q.door({})], n: [q.window({}), q.bare()], e: [q.bare(), null], w: [q.window({}), null] }); base(s, k, -19.4, -14.7, 4.1, 10.3, 0.4, { faces: 'esn' });
const hx = 13.6, hall = wing(s, { x: hx, z: -1.6, y: 0.55, up: 0.5, H: 2.7, bx: Array(4).fill(2.45), bz: [2.5, 2.3, 1.2], zone, over: 1.1, rise: 2.3, round: true, spare: true, look: { lift: 0.45, course: 0.85 }, porch: { s: [0, 3] }, s: [q.door({ kind: 'fret', w: 1.7, h: 1.75, lit: true }), q.door({ kind: 'fret', w: 1.7, h: 1.75 }), q.leaves(), q.leaves()], n: [q.board({ over: WHITE }), q.bare()], e: [q.leaves(), q.leaves(), null], w: [q.window({}), q.bare(), null] });
base(s, k, 7.8, 19.4, -5.4, 2.4, 0.55, { faces: 'sw', hex: '#8d897f', size: 1.5, row: 0.5 }); flight(s, k.at(hx, 2.4), 1.4, 0.55, 0); signboard(hall.f, 0, hall.floor + 2.05, hall.Z + 0.1, { w: 1.3, h: 0.42, n: 3 });
const mud = { h: 1.5, body: '#b89a70', stone: '#8d8272' };
yardWall(s, [[5.5, 6.6], [5.5, -6.6], [20.3, -6.6], [20.3, 18.3], [6.1, 18.3]], { ...mud, front: -1, coarse: 4, courses: 0 }); yardWall(s, [[5.5, 16.9], [5.5, 9.1]], { ...mud, front: -1 }); sideGate(s, 5.5, 7.8, -hp, 0, { w: 1.6 });
yardWall(s, [[-18.3, 18.3], [-20.4, 18.3], [-20.4, -21.8], [5.5, -21.8], [5.5, -6.6]], { ...mud, front: -1, coarse: 8, courses: 0 });

// ---- yard: round bed rimmed with tiles, jars, bench, shrubs ----------------------------------------------------------
tileBed(k, 0.4, 8.6, 1.7); jar(k, 0.1, 8.9, 0.3, 0.36); jar(k, 1.1, 8.3, 0.3, 0.3); bench(k, -9.4, 8.2, 2.6, 1.5); 
for (const [x, z, r] of [[-12.6, 2.9, 0.8], [2.4, 2.8, 0.75], [17.6, 8.8, 1], [9.4, 12, 0.9]]) bush(k, x, z, 0, r, { seed: x + 40 });

await publish(k, {
  id: 'bonghwa-mansan-house', name: '봉화 만산고택', en: 'Mansan House, Bonghwa', gu: '봉화', enGu: 'Bonghwa', ...at, code: '18-0002790000000-37', level: 324.5,
  footprint: [[-20.8, -22.2], [6, -22.2], [6, -7.2], [20.8, -7.2], [20.8, 19], [-1, 20.8], [-11, 20.8], [-20.8, 19]], coll: s.coll,
  notes: {
    documented: 'main house on a closed square, study, detached hall and gate range of 11 bays, built in 1878. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0077309) adds the study of 2 by 1 bays under a hipped roof and the detached hall of 4 by 2 bays with an outer floor.',
    seen: 'guest quarters of five bays with an open hall, fret lattices between white leaves, ochre right bay, panelled leaves on the left side, scales of roof tiles under the floors, name boards, round bed rimmed with tiles, bench, stone base with steps.',
    estimated: 'the front faces east because the mapped long building stands on that side next to the end of the lane; it is mapped 17 m long, eleven bays make 24 m here. Study on the left and detached hall on the right follow the heritage wiki (dh.aks.ac.kr), their distance is a guess, as are all heights, the rear and court sides and the walls. Strokes on the name boards only suggest writing.',
  },
});
