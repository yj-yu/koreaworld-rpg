// Guesthouse of Sunchang, 1759: the closed hall of the royal tablet (3 by 3 bays) and the open east hall (5 by 2 bays) under two tiled roofs in line.
// Mapped: one outline of 34 by 12.5 m (eaves) in the grounds of the primary school. The open hall stands on its east side.
import { deodar } from '../schools-east/parts-trees.mjs';
import { spearFence, notice } from '../industry/parts-fence.mjs';
import { signboard } from '../halls-south/parts-hall.mjs';
import { path, steps, terrace } from '../halls-south/parts-yard.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { floor, publish, start } from './parts-site.mjs';
import { headRow } from './parts-heads.mjs';
import { apron } from './parts-base.mjs';
import { openRoof, rangeHall } from './parts-frame.mjs';

const at = { lat: 35.374822, lon: 127.138551, ry: 0.0736 };
const RED = '#8f3527', GREEN = '#3f7a5c', DEEP = '#2f5d49', LEAF = '#4a8f68', PINK = '#c4705a';
const { k } = start({ ...at, seed: 48, wood: 'painted', tint: { red: '#9a4a30', greenHi: '#5fa07c', soffit: '#6f9a7a', timber: RED, stone: '#b3aca0' } });
const Y = 0.26, over = 1.72, bay = 3.72, mid = 3.95, X0 = -(5 * bay + 3 * mid) / 2, joint = X0 + 3 * mid;
const pal = { seat: DEEP, wing: LEAF, wing2: '#4a7f8c', arm: PINK, block: '#c9a24f', beam: '#b4573f' };
const heads = { pal, between: 1, board: { hex: '#5b9a86', heart: '#b8503c' }, wings: 2, reach: 0.52 };
const frame = { y: Y, H: 3.45, B: 0.56, col: RED, beam: GREEN, plateCol: '#7c4a34', foot: 0.12, colN: 10 };

// ---- hall of the royal tablet: boarded walls, lattice doors under red slats, brick floor ------------------------------
const boards = { t: 'plank', n: 3, sill: 0.1, top: 0.82, leaf: '#8b4130', wood: RED, over: '#a5573f', rails: [0.5] };
const slats = { t: 'plank', n: 2, sill: 0.12, top: 0.98, leaf: '#93402f', wood: RED, over: '#a5573f', rails: [0.08, 0.4, 0.66], bars: 0.34 };
const west = k.at(X0 + 1.5 * mid, 0), W = rangeHall(west, { ...frame, bx: [mid, mid, mid], bz: [3, 3, 3], r: 0.23, zone: '#b8674a', fill: { s: [boards, slats, boards], w: [boards, boards, boards], n: [boards, boards, boards] } },
  { ends: ['hip', 'gable'], out: [over, 0.75], over, rise: 3.25, up: 0.16, lift: 0.45, double: true, rafters: 0.64, gable: '#8b3a2c', tiles: 'sw' });
headRow(west, W, { ...heads, sides: 's', corners: [] });
headRow(west, W, { ...heads, fine: false, sides: 'nw', corners: [[-1, 1], [-1, -1]] });
const kerb = { hex: '#bdb6aa', proud: 0.13 };
apron(W.S.s, Y, Y + 0.42, { ...kerb, skip: [1] }); apron(W.S.w, Y, Y + 0.42, kerb); apron(W.S.n, Y, Y + 0.42, kerb);
signboard(west, 0, W.top - 0.05, W.Z + 0.75, { w: 2.3, h: 0.8, n: 4, tilt: 0.22 });

// ---- east hall, open on three sides: boarded floor behind a low granite kerb and a red sill ---------------------------
const east = k.at(joint + 2.5 * bay, 0), E = rangeHall(east, { ...frame, bx: Array(5).fill(bay), bz: [4.5, 4.5], r: 0.24, zone: '#c08a5c', skipCol: i => !i },
  { ends: ['joint', 'hip'], out: [0.4, over], over, rise: 3.05, lift: 0.5, double: true, rafters: 0.64, gable: '#8b3a2c', tiles: 'se' });
headRow(east, E, { ...heads, sides: 'sne', corners: [[1, 1], [1, -1]] });
for (const s of 'sne') apron(E.S[s], Y, Y + 0.4, { hex: '#c9c4ba', sill: RED, high: 0.17, course: 1.2, holes: 0 });
deck(east, [-E.X, E.X], [-E.Z, E.Z], Y + 0.5, { hex: '#8a6a50', edges: '', along: 'x', gap: 0.5, under: false });
openRoof(east, E, { x0: -E.X, frames: [-1.5, -0.5, 0.5, 1.5].map(i => i * bay), wood: '#6f8f6d', carved: '#4f8a72', plaster: '#d8cdb4' });
{ // partition to the tablet hall: red posts and boards, one pair of lattice doors
  const f = k.at(joint + 0.02, 0, Math.PI / 2);
  for (const [a, b, c] of [[-4.5, -1.5, '#8b4130'], [1.5, 4.5, '#8b4130']]) f.box(a, b, Y, E.top, -0.05, 0.04, c, { skip: 'newtb' });
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) f.box(s > 0 ? 0.75 * i : -0.75 * (i + 1), s > 0 ? 0.75 * (i + 1) : -0.75 * i, Y + 0.5, E.top - 0.7, 0, 0.07, i ? '#7f3a2b' : '#8d4634', { skip: 'nb' });
  f.box(-1.5, 1.5, E.top - 0.7, E.top, -0.02, 0.05, '#a5573f', { skip: 'newtb' });
}

// ---- low base with a paved walk, steps, lawn behind a knee high iron railing, old conifers ----------------------------
const EX = -X0 + 1.35, EZ = 5.9;
terrace(k, -EX, EX, -EZ, EZ, Y, { bottom: 0, faces: 'sewn', cope: 0.16, size: 1.6, row: 0.3, dressed: true, top: '#c3b9a6', amt: 0.1 });
steps(k.at(west.m[0], W.Z + 0.3, 0), 1.7, Y + 0.42, Y, { cheek: '', tread: 0.3, rise: 0.21 });
path(k, 0, 1.5, EZ + 0.1, 12.4, 0.05, { step: 1.1, hex: '#c0b8aa', cols: 1 });
for (const s of [1, -1]) floor(k, s > 0 ? 0.9 : -EX - 1.6, s > 0 ? EX + 1.6 : -0.9, EZ + 0.05, 12.2, 0.03, '#76904c');
const rail = { h: 0.55, post: 3, bar: 0.5, hex: '#4a4d49' }, gx = EX + 1.7;
spearFence(k, [[-gx, 12.3], [-0.95, 12.3]], rail); spearFence(k, [[0.95, 12.3], [gx, 12.3], [gx, 6.2]], rail);
notice(k, -4.6, 10.9, 0, { w: 1.2, h: 0.9, foot: 0.7 });
deodar(k.b, 10.5, -9.6, 12.5, { r: 3.6, seed: 5, tiers: 8, n: 8 }); deodar(k.b, -3, -10, 10.5, { r: 3.1, seed: 9, tiers: 7, n: 8 });

await publish(k, {
  id: 'sunchang-gaeksa', name: '순창객사', en: 'Sunchang Guesthouse', gu: '순창', enGu: 'Sunchang', ...at, code: '21-0000480000000-35',
  level: 90.9,
  footprint: [[-gx, -7], [gx, -7], [gx, 12.5], [-gx, 12.5]],
  coll: [[-EX, EX, -EZ, EZ, Y], [X0 - 0.2, joint, -4.6, 4.6, W.top], [joint, -X0 + 0.2, -4.6, 4.6, Y + 0.5], [west.m[0] - 0.85, west.m[0] + 0.85, 4.7, 5.15, Y + 0.21], ...[-1, 1].flatMap(s => E.S.s.P.slice(1).map(x => [joint + 2.5 * bay + x - 0.24, joint + 2.5 * bay + x + 0.24, s * 4.5 - 0.24, s * 4.5 + 0.24, E.top]))],
  notes: {
    documented: 'the two surviving halls of 1759, the tablet hall of 3 by 3 bays and the east hall of 5 by 2 bays, each with a hip and gable roof.',
    seen: 'red columns, green painted beams, carved heads and lotus boards, red gables, the open east hall behind a low stone kerb, boarded walls of the tablet hall, a signboard under its eaves, the lawn with a low iron railing and old conifers.',
    estimated: 'which boards and doors fill the walls of the tablet hall, bay widths (fitted to the mapped outline of 34 by 12.5 m), heights, the roof frame, rear side, the strokes on the signboard and the places of the trees.',
    left: 'the lost west hall, gates and side rooms, and the brick floor inside.',
  },
});
