// Birthplace of the sculptor Kim Jong-yeong, Sodap-dong, Changwon: a tile roofed house of the early 1940s with sliding glass doors.
// Documented: three buildings of one storey (main house, guest house, gate range), 208.03 square metres, storage and a high attic, sliding
// glazed doors, vent windows over the entrances.
// From photographs: the gate range behind a wall of brown field stones, a gate of dark boards, an old zelkova beside it, a flagged path, a stone
// post and a memorial slab; inside dark posts with white panels, hip and gable ends that push into the yard, clipped shrubs.
// Mapped: a block of 18.5 by 11 m (203 square metres) next to the official point gives heading and front line; the plot behind it is empty.
import { C, finish, quad, start } from './parts-site.mjs';
import { hall } from '../halls-south/parts-hall.mjs';
import { path, stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { range } from './parts-range.mjs';
import { deck } from './parts-floor.mjs';
import { cap } from './parts-garden-wall.mjs';
import { bays, glazedBay, panelBay } from './parts-glazed.mjs';
import { bush, oldTree, stele } from './parts-yard.mjs';

const at = { lat: 35.265659, lon: 128.627787, ry: -0.234 };
const { k } = start({ ...at, seed: 200, wood: 'dark', tint: { timber: '#463429', timberDark: '#30241d', board: '#4c392d', red: '#4e3b2f', green: '#4a382d', soffit: '#8f7f68' } });
const WHITE = '#d9d5c9', PINK = '#c9a78c', Y = 0.42, r = 0.12, H = 2.65, base = { y: Y, H, B: 0.22, r, zone: WHITE, over: 1.15, foot: 0.12, square: true, roofing: null, ext: 0.12 };
const glass = o => (f, a, b) => glazedBay(f, a, b, Y + 0.3, Y + H - 0.34, { white: WHITE, frosted: 0.25, ...o }), panels = o => (f, a, b) => panelBay(f, a, b, Y + 0.05, Y + H - 0.34, { white: WHITE, ...o });
const look = { rise: 1.95, lift: 0.36, split: 0.42, rows: 2, course: 0.66, lod: 1, rafters: 1.3, gable: '#8c7a63' };

// ---- main house at the back, with a wing at its left end ------------------------------------------------------------
const mz = -10.4, B = 2.6, m = k.at(-1.2, mz), M = hall(m, { ...base, bx: Array(6).fill(B), bz: [2.5, 2.5] });
bays(M.S.s, r, [null, null, glass({ lit: true }), glass({ n: 4 }), glass({ n: 4 }), panels({ high: true, split: 2 })]);
bays(M.S.n, r, [panels({ high: true }), panels()]); bays(M.S.e, r, [panels({ high: true, lit: true }), glass()]); bays(M.S.w, r, [panels(), panels({ high: true })]);
const big = range(m, { ...look, a: -3 * B - 1.15, b: 3 * B + 1.15, Z: 2.5, over: 1.15, plate: M.plate, rise: 2.2 });
const L = 5.2, w = k.at(-1.2 - 2 * B, mz + 2.5 + L / 2, Math.PI / 2), W = hall(w, { ...base, stone: null, foot: 0, H: H - 0.1, bx: [L / 2, L / 2], bz: [4.1], skipCol: i => i === 2 }); // local x runs back to the main house, local z to the right
bays(W.S.s, r, [glass({ lit: true }), glass()]); bays(W.S.n, r, [panels({ high: true }), panels({ split: 3, high: true })]); bays(W.S.w, r, [(f, a, b) => { panelBay(f, a, b, Y + 0.05, Y + H - 0.44, { white: WHITE, split: 4, rails: [0.3, 0.72] }); }]);
range(w, { ...look, a: -L / 2 - 1.05, b: L / 2 + 1.9, ends: ['hip', 'joint'], end: 1.05, Z: 2.05, over: 1.05, plate: W.plate, rise: 1.7, clip: (x, y) => x < L / 2 - 0.7 || y > big.at(2.5 + L / 2 - x) - 0.05 });

// ---- guest house on the right, open to the yard on its left ---------------------------------------------------------
const gx = 9.1, g = k.at(gx, 0.6, -Math.PI / 2), G = hall(g, { ...base, bx: Array(4).fill(2.55), bz: [2.2, 2.2] }); // local x runs to the front of the site
bays(G.S.s, r, [panels({ high: true }), glass({ n: 4, lit: true }), glass({ n: 4 }), glass({ lit: true })]); bays(G.S.e, r, [glass(), panels({ split: 2, high: true })]);
bays(G.S.n, r, [panels({ high: true }), panels()]); bays(G.S.w, r, [panels(), panels({ high: true })]);
range(g, { ...look, a: -5.1 - 1.15, b: 5.1 + 1.15, Z: 2.2, over: 1.15, plate: G.plate });
for (const [f, a, b, d] of [[m, -B - 0.1, 3 * B - 0.1, 2.5], [g, -5, 5, 2.2]]) { // narrow outer floor before the glass
  deck(f, [a, b], [d + 0.14, d + 0.72], Y + 0.3, { t: 0.1, along: 'x', gap: 0.29, hex: '#6f5a47' }); for (let x = a + 0.3; x < b; x += 1.28) f.box(x - 0.05, x + 0.05, Y - 0.05, Y + 0.2, d + 0.56, d + 0.66, C.timberDark, { skip: 'nbt' });
}

// ---- gate range with its roof above the wall, gate of dark boards ---------------------------------------------------
const q = k.at(-1.6, 12.35), GB = [2.4, 2.3, 2.6, 2.3, 2.4], T = hall(q, { ...base, stone: null, foot: 0, y: 0.12, H: 2.62, bx: GB, bz: [2.7], zone: PINK }), strip = (f, a, b) => quad(f, a, b, 1.7, 2.4, 0, PINK), gp = o => (f, a, b) => panelBay(f, a, b, 0.17, 2.4, { white: PINK, split: 1, rails: [0.5], ...o });
bays(T.S.n, r, [gp({ high: true }), gp({}), null, gp({ high: true, lit: true }), gp({})]); bays(T.S.e, r, [gp({ split: 2 })]); bays(T.S.w, r, [gp({ split: 2 })]); bays(T.S.s, r, [strip, strip, null, strip, strip]); // the garden wall hides the rest
const gate = range(q, { ...look, course: 0.5, rafters: 1, a: -6 - 1, b: 6 + 1, Z: 1.35, over: 1.1, end: 1, plate: T.plate, rise: 1.45, split: 0.5, gable: PINK });
eaveTiles(q, { EX: 7, EZ: gate.EZ, eave: gate.eave, lift: 0.36, split: 0.5 }, { sides: 's', pitch: 0.42 });
const f = q.at(0, 1.35);
for (const s of [1, -1]) { // leaves of three boards with iron plates, side walls of the passage
  const n = 4; for (let i = 0; i < n; i++) { const a = s * (0.02 + 0.27 * i), b = s * (0.02 + 0.27 * (i + 1) - 0.015); f.box(Math.min(a, b), Math.max(a, b), 0.16, 2.2, -0.05, 0.03, f.v('#4d3c31', 0.14), { skip: 'nt', amt: 0 }); }
  for (const y of [0.55, 1.75]) f.box(s > 0 ? 0.05 : -1.05, s > 0 ? 1.05 : -0.05, y - 0.05, y + 0.05, 0.03, 0.07, '#3a2d25', { skip: 'n' });
  f.box(s * 1.16 - 0.08, s * 1.16 + 0.08, 0.1, 2.28, -0.1, 0.12, C.timber, { skip: 'nb' }); panelBay(q.at(-s * 1.18, 0, s * Math.PI / 2), -1.3, 1.3, 0.12, 2.4, { white: PINK, split: 2 });
}
f.box(-1.24, 1.24, 2.2, 2.38, -0.1, 0.14, C.timber, { skip: 'nb' }); f.box(-1.15, 1.15, -0.6, 0.18, -0.16, 0.2, '#8f8a80', { skip: 'nb' });

// ---- wall of brown field stones on both sides of the gate -----------------------------------------------------------
const zw = 13.98, brown = { size: 0.78, row: 0.36, hex: '#7f6d5a', joint: '#8d7a63', amt: 0.26, deep: 3 }, back = (v, a, b, h) => quad(v, a, b, -0.6, h, 0.2, k.v('#837159', 0.05));
for (const [a, b, h] of [[-13.4, -2.9, 2.05], [-0.3, 12.7, 1.95]]) {
  const v = k.at(0, zw); stoneFace(v, a, b, -0.75, h, 0.24, brown); back(k.at(0, zw, Math.PI), -b, -a, h); cap(v, a, b, h + 0.02, { t: 0.46, step: 0.8 });
  for (const [x, s] of [[a, -1], [b, 1]]) { const e = k.at(x, zw, s * Math.PI / 2); stoneFace(e, -0.24, 0.24, -0.75, h, 0, { ...brown, size: 0.5 }); }
}
stoneFace(k.at(12.5, 4.4, Math.PI / 2), -9.5, 9.5, -0.3, 1.9, 0.2, { ...brown, size: 1.6, row: 0.64 }); cap(k.at(12.5, 4.4, Math.PI / 2), -9.5, 9.5, 1.92, { t: 0.44, step: 1.35 }); back(k.at(12.5, 4.4, -Math.PI / 2), -9.5, 9.5, 1.9);

// ---- yard and forecourt: low bases, path, zelkova, stone post, memorial slab, shrubs --------------------------------
const lowBase = { bottom: 0, faces: 'sewn', size: 1.2, row: 0.42, hex: '#9b9382', top: '#a5967d' };
terrace(m, -8.6, 8.6, -3.2, 3.35, Y, { ...lowBase, faces: 'se' }); terrace(k, -9.3, -3.4, mz + 3.3, mz + 2.5 + L + 0.75, Y, { ...lowBase, faces: 'se' }); terrace(g, -5.8, 5.8, -2.9, 3.05, Y, { ...lowBase, faces: 'se' });
path(k, -1.6, 1.7, -6.7, 10.9, 0.05, { irregular: true, step: 1.3, cols: 2, hex: '#a39c8e' }); path(k, -1.6, 2, 14.3, 16.3, z => -0.32, { step: 0.7, cols: 2, hex: '#8f9590' });
oldTree(k, 10.3, 15.25, -0.5, { h: 12.5, r: 4.4, girth: 0.62, bark: '#75685a', seed: 3 });
stele(k, -4.7, 15.2, -0.5, { w: 0.42, h: 2, t: 0.34, hex: '#b9b5aa' }); k.box(-5.05, -4.35, 1.42, 1.62, 14.9, 15.5, '#c2beb3', { skip: '' });
{ const b = k.at(-3.75, 15.15); b.box(-0.62, 0.62, -1, -0.12, -0.34, 0.34, '#aeaaa1'); b.box(-0.5, 0.5, -0.12, 0.08, -0.26, 0.26, '#bbb7ad'); b.poly([[-0.42, 0.08, 0.2], [0.42, 0.08, 0.2], [0.42, 0.62, -0.08], [-0.42, 0.62, -0.08]], '#2c3032'); b.poly([[0.42, 0.08, -0.2], [-0.42, 0.08, -0.2], [-0.42, 0.62, -0.08], [0.42, 0.62, -0.08]], '#9c988f'); for (let i = 0; i < 4; i++) { const y = 0.18 + i * 0.1, z = 0.2 - (y - 0.08) / 0.54 * 0.28 + 0.008; b.poly([[-0.3, y, z], [0.3 - i * 0.05, y, z], [0.3 - i * 0.05, y + 0.03, z - 0.015], [-0.3, y + 0.03, z - 0.015]], '#a9aaa4'); } }
for (const [x, z, s] of [[1.6, -4.6, 0.8], [3.2, -3.2, 0.95], [3.9, 1.4, 0.75], [3.4, 4.4, 0.9], [-4.4, 1.6, 0.85], [-6.2, 3.4, 1.05], [-5, 7.2, 0.8]]) bush(k, x, z, 0, s, { seed: 2 + s * 9, sub: s > 0.88 ? 1 : 0 });

await finish(k, {
  id: 'changwon-kim-jongyeong-house', name: '창원 소답동 김종영 생가', en: 'Birthplace of Kim Jong-yeong, Sodap-dong', gu: '창원', enGu: 'Changwon', ...at,
  yard: { level: 50.35, outline: [[-10.5, -14], [12.6, -14], [12.6, 13.9], [-13, 13.9]], edge: 3, reach: 18 },
  footprint: [[-10.4, -14.4], [13, -14.4], [13, 16], [-13.6, 16], [-13.6, 13], [-10.4, 13]],
  coll: [[-1.2 - 3 * B, -1.2 + 3 * B, mz - 2.5, mz + 2.5, 3], [-8.5, -4.3, mz + 2.5, mz + 2.5 + L, 3], [gx - 2.2, gx + 2.2, -4.5, 5.7, 3], [-7.6, -2.9, 11, 13.7, 2.8], [-0.3, 4.4, 11, 13.7, 2.8], [-13.4, -2.9, 13.7, 14.25, 2.2], [-0.3, 12.7, 13.7, 14.25, 2.1], [12.2, 12.8, -5.1, 13.9, 2.1], [9.7, 10.9, 14.6, 15.8, 5]],
  notes: 'House modelled from the Korea Heritage Service open API (https://www.khs.go.kr), record 79-0002000000000-38: early 1940s, three buildings of one storey (main house, guest house, gate range), 208.03 square metres, sliding glazed doors, vent windows over the entrances. The high attic of the record shows here only as small windows under the eaves. Gate, wall of brown field stones, zelkova, stone post, memorial slab, dark posts with white panels and the shrubs are read from the official photographs. Heading and front line follow the mapped block of 18.5 by 11 m next to the official point, which is taken to be part of this property. Estimated: where the three buildings stand in the yard and how they are divided into bays, heights, all sides that the photographs do not show and the walls to the side.',
});
