// House of the painter Yun Du-seo (Gongjae) at Baekpo, Haenam: built about 1670, repaired in 1811.
// Documented: of 48 bays only the main house, the store, a shed and the shrine are left; main house on a U plan under gabled roofs, the
// south end of the store hipped, roofs kept low against the sea wind, plaster or boards after the use of each room.
// From photographs: round grey front posts with an open floor, board shutters with wooden bolts, ochre plaster, a row of low stones before the front.
// The mapped outline is this U, open to the west, with the store in line with its south arm: position, heading and size follow it.
import { bush, stones } from '../houses/parts-yard.mjs';
import { base, compound, publish, sideGate, yardWall, C } from './parts-site.mjs';
import { wing } from './parts-wing.mjs';
import { palette } from './parts-fills.mjs';

const at = { lat: 34.440605, lon: 126.518346, ry: 0.0418 }, hp = Math.PI / 2;
const s = compound({ ...at, seed: 232, wood: 'dark', tint: { timber: '#7b6f61', timberDark: '#4d443a', board: '#857a6c', red: '#6b5a48', green: '#6b5a48' } }), { k } = s;
const OCHRE = '#d6bd90', q = palette({ wood: '#5d5043', white: OCHRE, dark: '#4a3f35', board: '#85796a' }), zone = OCHRE;
/** Board shutters with two bolts over a plastered foot and a small lattice window above. */
const shutters = o => (f, a, b, y, t) => {
  q.bare({ rails: [0.22, 0.68] })(f, a, b, y, t); const lo = y + (t - y) * 0.24, hi = y + (t - y) * 0.66, m = (a + b) / 2;
  q.board()(f.at(0, 0.05), a + 0.05, b - 0.05, lo, hi);
  for (const e of [0.2, 0.8]) f.box(m - 0.6, m + 0.6, lo + (hi - lo) * e - 0.04, lo + (hi - lo) * e + 0.04, 0.06, 0.13, '#736757', { skip: 'n' }); for (const e of [-0.12, 0.12]) f.box(m + e - 0.03, m + e + 0.03, lo + 0.25, lo + 0.62, 0.06, 0.15, '#5f5448', { skip: 'n' });
  if (o) q.window({ w: 0.7, h: 0.34, sill: 0.02, cols: 6, rows: 3, rails: [] })(f, m - 0.5, m + 0.5, hi + 0.06, t);
};
const low = { y: 0.4, up: 0.45, H: 2.55, zone, over: 1.05, rise: 1.75, look: { lift: 0.2, gable: OCHRE } }, B = 2.3;

// ---- main house: body along the east side of the court, an arm at each end ------------------------------------------
const xr = 6.8, body = wing(s, { ...low, x: xr, z: -4.1, turn: -hp, bx: Array(8).fill(2.25), bz: [3.1, 1.3], ends: ['gable', 'gable'], out: [0.75, 1.15], round: true, porch: { s: [2, 5] },
  s: [null, null, q.door({ w: 1.5, h: 1.6, cols: 6, rows: 6 }), q.door({ w: 1.5, h: 1.6, cols: 6, rows: 6, lit: true }), q.leaves(), q.leaves(), null, null],
  n: [q.window({ w: 0.8 }), q.plain(), q.board({ vent: 0.25, over: OCHRE }), q.plain()], e: [q.plain(), q.window({})], w: [q.plain(), q.plain()] });
const reach = xr - 4.6 + 0.4;
wing(s, { ...low, x: 0, z: 2.7, bx: Array(4).fill(B), bz: [3.1, 1.3], ends: ['gable', 'joint'], out: [0.6, reach], round: true, porch: { s: [1, 3] }, into: [body],
  s: [shutters(true), q.leaves(), q.door({ w: 1.4, h: 1.6, lit: true }), q.door({ w: 1.4, h: 1.6 })], n: [q.plain(), q.window({}), q.bare(), q.plain()], w: [q.board({ over: OCHRE }), q.bare()] });
wing(s, { ...low, x: 0, z: -10.2, bx: Array(4).fill(B), bz: [1.3, 3.1], ends: ['hip', 'joint'], out: [1.05, reach], round: true, porch: { s: [0, 3] }, into: [body], rise: 1.75,
  s: [shutters(true), shutters(true), q.door({ w: 1.3, h: 1.6, lit: true }), q.leaves()], n: [q.plain(), q.window({}), q.plain(), q.bare()], w: [q.plain({ high: true }), q.board({ door: true, over: OCHRE })] });

// ---- store in line with the south arm, a passage between them; shed at the north west ------------------------------
const store = wing(s, { ...low, x: -9.9, z: 2.7, up: 0.05, bx: [2.5, 2.5, 2.5], bz: [2.2, 2.2], ends: ['hip', 'gable'], out: [1.05, 0.6], s: [q.board({ over: OCHRE }), q.board({ over: OCHRE }), q.board({ over: OCHRE })], n: [q.board({ door: true, over: OCHRE }), q.board({ door: true, over: OCHRE }), q.board({ vent: 0.3 })], w: [q.board({ over: OCHRE }), q.board({ over: OCHRE })], e: [q.plain(), q.board({ door: true })] });
wing(s, { ...low, x: -13, z: -11.4, y: 0.25, up: 0.05, H: 2.3, bx: [2.3, 2.3], bz: [3.2], rise: 1.6, s: [q.board({ door: true, over: OCHRE }), q.board({ vent: 0.35, over: OCHRE })], e: [q.board({ over: OCHRE })], n: [q.plain()], w: [q.plain()] });
base(s, k, -14.4, -5.4, -0.2, 5.6, 0.4, { faces: 'sw' }); base(s, k, -5.4, 9.6, -0.2, 5.7, 0.4, { faces: 's' }); base(s, k, -5.3, 4.4, -13.1, -7.3, 0.4, { faces: 'sw' }); base(s, k, 4.4, 9.6, -13.8, -0.2, 0.4, { faces: 'w' }); base(s, k, -15.8, -10.2, -13.5, -9.3, 0.25, { faces: 'se' });

// ---- shrine on a terrace in its own wall ----------------------------------------------------------------------------
const sx = 17.2, sz = -3.2, sy = 0.7;
base(s, k, 13.4, 21, -8.4, 2.2, sy, { faces: 'sw' });
wing(s, { x: sx, z: sz - 1.4, y: sy + 0.35, up: 0.3, H: 2.5, bx: [1.75, 1.75, 1.75], bz: [2.3, 1.1], ends: ['gable', 'gable'], out: [0.8, 0.8], over: 1, rise: 2, round: true, zone, porch: { s: [0, 2] }, s: [q.board({ door: true })], n: [q.bare()], e: [q.bare(), null], w: [null, q.bare()], look: { lift: 0.3 } });
base(s, k, sx - 3.2, sx + 3.2, sz - 3.7, sz + 0.9, sy + 0.35, { faces: 's' });
yardWall(s, [[15.9, 2, sy], [13.6, 2, sy], [13.6, -8.2, sy], [20.8, -8.2, sy], [20.8, 2, sy], [18.1, 2, sy]], { h: 1.55, front: -1, foot: 0.95 }); sideGate(s, 17, 2, 0, sy, { w: 1.5 });
for (let i = 0; i < 4; i++) { k.box(16.2, 17.8, -0.6, sy - i * 0.175, 2.6 + i * 0.32, 2.94 + i * 0.32, C.stoneHi, { amt: 0.14, low: 0.75 }); s.block(k, 16.2, 17.8, 2.6 + i * 0.32, 2.94 + i * 0.32, sy - i * 0.175); }

// ---- edge of the yard: a row of low stones, garden wall between house and shrine, shrubs ----------------------------
stones(k, [[-15.6, 9.4, 0], [-8, 9.8, 0], [1.5, 9.6, 0], [10.4, 9.9, 0]], { size: 1.2, h: 0.42 });
yardWall(s, [[10.4, 1.6], [13.3, 1.6]], { h: 1.5 }); for (const [x, z, r] of [[11.8, 3.4, 0.9], [-7.4, -11.2, 0.8], [12, -10, 1.1]]) bush(k, x, z, 0, r, { seed: x + 20 });

await publish(k, {
  id: 'haenam-gongjae-house', name: '해남 공재고택', en: 'Gongjae House, Haenam', gu: '해남', enGu: 'Haenam', ...at, code: '18-0002320000000-36', level: 12.9,
  footprint: [[-16.2, -14.6], [21.6, -14.6], [21.6, 4.4], [11, 4.4], [11, 10.4], [-16.2, 10.4]], coll: s.coll,
  notes: {
    documented: 'main house on a U plan with gabled roofs, store whose south end is hipped, shed and shrine as all that is left of 48 bays, roofs kept low against the sea wind, plaster and boards after the use of the rooms. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0062469) adds 13 bays for the main house, 3 for the store, a rubble base, round front posts and the passage between store and house.',
    seen: 'grey boards and posts, board shutters with bolts, ochre plaster, open floors behind the posts, the low row of stones before the front, the shrine on higher ground behind a wall.',
    estimated: 'the U opens to the west and the store stands in line with its south arm because the mapped outline of 325 square metres does; order of the rooms, heights, place and size of the shed and the shrine, the wall of the shrine and its gate.',
  },
});
