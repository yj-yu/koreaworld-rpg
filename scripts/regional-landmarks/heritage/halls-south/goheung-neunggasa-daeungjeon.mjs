// Daeungjeon of Neunggasa, Goheung: a broad 5 by 3 bay hall that faces north over a flat court.
// Documented: 5 by 3 bays, 57.58 pyeong (190 m2), rebuilt in the middle of the 18th century, dapo brackets of three outer steps,
// carved arms in relief on the plaster between the sets, lotus buds, carved braces at the front column heads.
// From photographs: red columns, blue green doors, plaster strips, faded brackets, a low stone base, a fieldstone path across the court.
// Mapped: eave outline 23 by 17.5 m. The body of 17.6 by 10.8 m follows from it and from the floor area.
import { C, KHS, finish, quad, start } from './parts-site.mjs';
import { arm, bracketRow, cornerTongues, dragon, loft } from './parts-brackets.mjs';
import { hall, signboard } from './parts-hall.mjs';
import { path, steps, terrace } from './parts-yard.mjs';

const at = { lat: 34.638811, lon: 127.414077, ry: -2.9452 };
const { k, ground } = start({ ...at, seed: 1307, wood: 'painted', tint: { stoneHi: '#b5afa2', red: '#8a5a40', greenHi: '#a08a68', green: '#7d5b42' } });
const RED = '#7d3b2f', TEAL = '#527567', Y = 1.05, H = 3.7, B = 1.25;
const bx = [3.2, 3.6, 4, 3.6, 3.2], bz = [3.4, 4, 3.4];

const door = (n, side) => ({ t: 'door', n, kind: 'grid', foot: 0.3, side, top: 0.84, leaf: TEAL, wood: RED, paper: '#93a596', fill: '#ddd6c6', board: '#456a5e' });
const wall = { t: 'wall', fill: '#ddd6c6', wood: RED, rails: [0.3, 0.72], posts: 1 };
const h = hall(k, {
  bx, bz, y: Y, H, B, r: 0.27, col: RED, beam: '#7a4a38', zone: '#cfc6b2', over: 2.65, rise: 4.1, foot: 0.2,
  fill: { s: [door(2, 0.35), door(3, 0.15), door(4, 0), door(3, 0.15), door(2, 0.35)], e: [door(2, 0.4), wall, wall], w: [wall, wall, door(2, 0.4)], n: [wall, wall, door(2, 0.7), wall, wall] },
  roofing: { lift: 0.8, split: 0.47, rows: 4, double: 'all', rafters: 0.7, pitch: 0.48, gable: '#7b5240' },
});

// Three outer steps. Every set ends in a lotus bud, documented for this hall.
const faded = { tongue: ['#a5805c', '#8f9a7c', '#a5805c'], arm: ['#6f8a76', '#9a6a50', '#6f8a76'], block: '#b08a62' };
bracketRow(h.S.s, h.top + 0.1, B - 0.1, { tiers: 3, colors: faded, step: 0.32, up: 0.24, bud: true, seat: '#7a4a38' }, { between: () => 2, ends: false, every: (i, main) => ({ blocks: main ? true : 'front' }) });
for (const n of ['e', 'w']) bracketRow(h.S[n], h.top + 0.1, B - 0.1, { tiers: 3, colors: faded, step: 0.32, up: 0.22, blocks: 'front', seat: '#7a4a38' }, { between: () => 1, ends: false });
bracketRow(h.S.n, h.top + 0.1, B - 0.1, { tiers: 2, colors: faded, step: 0.4, up: 0.2, blocks: false, seat: '#7a4a38' }, { between: () => 1, ends: false });
cornerTongues(k, h.X, h.Z, h.top + 0.1, B - 0.1, { tiers: 3, colors: faded, up: 0.3 });
for (const s of [1, -1]) dragon(k.at(s * h.X, h.Z, s * Math.PI / 4), 0, h.top + 0.15, 0.5, 1.35, '#ab8a63');

// Arms carved in relief on the plaster between the bracket sets.
for (const [i, x] of h.S.s.P.slice(1).entries()) { const w = bx[i]; for (const u of [1 / 6, 1 / 2, 5 / 6]) arm(k, x - w + w * u, h.top + 0.42, h.Z - 0.02, 0.26, '#b9a07a', C.timber, { blocks: false, t: 0.05 }); }
// Carved braces that clasp the front column heads.
for (const x of h.S.s.P) loft(k, x, [[h.Z + 0.24, h.top - 0.85, 0.12, 0.2], [h.Z + 0.33, h.top - 0.55, 0.3, 0.4], [h.Z + 0.36, h.top - 0.15, 0.36, 0.34], [h.Z + 0.6, h.top + 0.02, 0.2, 0.2]], '#6f8a76');
signboard(k, 0, h.top + 0.3, h.Z + 0.95, { w: 2.3, h: 0.9, n: 4, tilt: 0.28 });
// Boards under the beam of the front, painted once.
for (const [i, x] of h.S.s.P.slice(1).entries()) quad(k, x - bx[i] + 0.4, x - 0.4, h.top - 0.26, h.top - 0.08, h.Z + 0.112, i % 2 ? '#6f8a76' : '#8f6a4c');

// ---- base and court -------------------------------------------------------------------------------------------------
const gy = (x, z) => ground(x, z) + 0.08, X = h.X + 1.35, Z = h.Z + 1.35;
terrace(k, -X, X, -Z, Z, Y, { bottom: s => (s === 's' ? 0.05 : s === 'w' ? -1.2 : -0.6), faces: 'senw', cope: 0.2, size: 1.3, row: 0.45, dressed: true, amt: 0.14, top: '#a79a82' });
steps(k.at(0, Z), 3.4, Y, 0.08, { cheek: 'slab' });
path(k, 0, 1.7, Z + 1.9, Z + 13, gy, { irregular: true, step: 0.75, cols: 2, hex: '#b7a98d' });

await finish(k, {
  id: 'goheung-neunggasa-daeungjeon', name: '고흥 능가사 대웅전', en: 'Daeungjeon Hall of Neunggasa Temple, Goheung', gu: '고흥', enGu: 'Goheung', ...at,
  footprint: [[-12, -9], [12, -9], [12, 9], [1.4, 9], [1.4, Z + 13], [-1.4, Z + 13], [-1.4, 9], [-12, 9]], coll: [[-X, X, -Z, Z, Y + H]],
  notes: `Hall modelled from the ${KHS('Treasure 1307, 1123613070000')}: 5 by 3 bays, 57.58 pyeong, middle of the 18th century, dapo brackets of three outer steps, arms carved in relief on the plaster, lotus buds and carved braces at the front column heads. Red columns, blue green doors, plaster and the fieldstone path are read from the official photographs. Position, heading (front to the north) and eave size follow the mapped outline (23 by 17.5 m). Estimated: single bay widths, heights, door leaves, the side and back walls, and the strokes on the signboard.`,
});
