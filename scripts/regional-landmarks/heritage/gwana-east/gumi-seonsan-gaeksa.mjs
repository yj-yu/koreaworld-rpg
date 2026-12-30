// Guesthouse of Seonsan in Gumi: a closed hall of 5 by 4 bays under a hip and gable roof, known for its carved creatures: ghost faces
// between the front columns, dogs and elephants on the sides, lions on the ridge. Mapped: 22 by 13 m, taken as the outline of the eaves.
import { headRow, lotusBoard } from '../gwana-west/parts-heads.mjs';
import { rangeHall } from '../gwana-west/parts-frame.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { signboard } from '../halls-south/parts-hall.mjs';
import { steps, terrace } from '../halls-south/parts-yard.mjs';
import { beast, mask, ridgeLion } from './parts-beasts.mjs';
import { brick } from './parts-brick.mjs';
import { fence, pier } from './parts-fence.mjs';
import { flight, publish, start } from './parts-site.mjs';

const at = { lat: 36.242786, lon: 128.299178, ry: 0.1105 };
const WOOD = '#6b3a2b', DARK = '#4f2c22', WHITE = '#ece9e1';
const { k } = start({ ...at, seed: 221, wood: 'painted', tint: { timber: WOOD, red: '#6a4030', redDark: '#40251d', greenHi: '#8a6d55', green: '#5b3a2c', soffit: '#9b8d78', stoneHi: '#bdb7aa', board: DARK } });
const Y = 0.3, B = 3.72, D = 2.45, X = 2.5 * B, Z = 2 * D;
const pal = { seat: '#5d3427', wing: '#6e4434', wing2: '#7d5340', arm: '#65392b', block: '#8b6149', beam: '#5d3529' };

// ---- frame, white panels in a timber grid over a foot of red brick -----------------------------------------------------------
const wall = { t: 'wall', fill: WHITE, wood: DARK, rails: [0.4, 0.78], posts: 0 }, split = { ...wall, posts: 1 };
const h = rangeHall(k, { bx: Array(5).fill(B), bz: Array(4).fill(D), y: Y, H: 3.35, B: 0.72, r: 0.23, col: WOOD, beam: DARK, plateCol: '#5a3327', zone: WHITE, foot: 0.12, colN: 9,
  fill: { s: [wall, wall, null, wall, wall], e: [wall], n: [split, wall, split, wall, split], w: [wall] } }, { over: 1.72, rise: 3.5, lift: 0.62, split: 0.46, double: true, gable: WHITE, tiles: 'sew', tileHex: '#a9aaa6' });
for (const [s, F] of Object.entries(h.S)) F.P.slice(1).forEach((x, i) => { if (s !== 's' || i !== 2) brick(F.f.at(0, F.d + 0.03), F.P[i] + 0.2, x - 0.2, Y - 0.05, Y + 0.62, { fine: s === 's' }); });

// ---- entrance in the middle bay, boarded doors with lattice panes, dark board above it ------------------------------------------
const mid = k.at(0, Z);
panel(mid, -B / 2 + 0.2, B / 2 - 0.2, Y + 0.02, h.top - 0.34, { t: 'door', n: 4, kind: 'grid', foot: 0.36, sill: 0.14, side: 0.32, top: 0.76, leaf: '#74412f', wood: DARK, paper: '#cfc6b2', fill: WHITE, lit: true });
signboard(k, 0, h.top - 0.62, Z + 0.36, { w: 1.4, h: 0.5, n: 3, ground: '#8d3527', ink: '#dcc58c', frame: '#4b2219', tilt: 0.2 });

// ---- heads on the columns, carved boards between them ---------------------------------------------------------------------------
headRow(k, h, { pal, sides: 'sew', reach: 0.52 }); headRow(k, h, { pal, sides: 'n', wings: 1, fine: false, reach: 0.36, corners: [] });
const zone = h.plate - h.top, between = (F, draw) => F.P.slice(1).forEach((x, i) => draw((x + F.P[i]) / 2, i));
between(h.S.s, (x, i) => { mask(k, x, h.top + 0.02, Z + 0.12, i === 2 ? 0.66 : 0.6, { hex: i % 2 ? '#7a4a36' : '#6d3a2c' }); for (const s of [-1, 1]) lotusBoard(k, x + s * 0.92, Z, h.top + 0.04, zone * 0.72, { hex: '#7d4d39', w: 0.3 }); });
for (const [s, dir] of [['e', -1], ['w', 1]]) between(h.S[s], (x, i) => { const kind = (i + (dir > 0 ? 0 : 1)) % 2 ? 'elephant' : 'dog'; beast(h.S[s].f, kind, x, h.top + 0.04, X + 0.12, kind === 'dog' ? 0.56 : 0.6, { hex: kind === 'dog' ? '#8a6146' : '#75695f', dir }); });
between(h.S.n, x => lotusBoard(h.S.n.f, x, Z, h.top + 0.02, zone - 0.04, { hex: '#7d4d39' }));

// ---- lions on the ridge: one at each end, three between them ----------------------------------------------------------------------
const GX = h.X + 1.72 - 0.46 * h.EZ;
for (const u of [-0.97, -0.5, 0, 0.5, 0.97]) ridgeLion(k.at(u * GX, 0, u < -0.6 ? -Math.PI / 2 : u > 0.6 ? Math.PI / 2 : 0), h.ridge + 0.4 + u * u * 0.34, { s: Math.abs(u) > 0.6 ? 0.74 : 0.56 });

// ---- low base of dressed stone, wall with an iron lattice towards the street, granite posts of the gate -------------------------------
const EX = X + 1.15, EZ = Z + 1.2, zf = EZ + 2.4, XF = X + 1.9;
terrace(k, -EX, EX, -EZ, EZ, Y, { faces: 'sewn', size: 1.3, row: 0.3, dressed: true, hex: '#b8b2a5', top: '#b4aea2', amt: 0.1 });
steps(k.at(0, EZ), 2.8, Y, 0, { cheek: '', rise: 0.15, hex: '#c3bdb0' });
const run = (a, b) => { k.box(a, b, -1.5, 0.62, zf - 0.11, zf + 0.11, '#e4e1d9', { low: 0.8 }); fence(k, [[a, zf], [b, zf]], 0.62, { h: 0.72, foot: 0.05, hex: '#6a3a2d', field: 1.05, bar: 0.035 }); };
for (const s of [-1, 1]) {
  const P = [3.05, 5.9, 8.6, XF].map(x => x * s); P.forEach((x, i) => { if (i) { pier(k, x, zf, 0, { w: 0.3, h: 1.5, hex: '#8f4331', cap: null }); run(Math.min(x, P[i - 1]) + 0.15, Math.max(x, P[i - 1]) - 0.15); } });
  for (const x of [1.75, 3.05]) pier(k, x * s, zf, 0, { w: x > 2 ? 0.5 : 0.46, h: x > 2 ? 1.75 : 1.65, hex: '#cbc5b8', cap: '#d5d0c5', out: 0.02 });
  const f = k.at(1.52 * s, zf, s > 0 ? Math.PI - 1.15 : 1.15); // leaves of white bars, half open inwards
  for (const y of [0.15, 0.8, 1.45]) f.box(0, 1.42, y, y + 0.05, -0.02, 0.02, '#e3e3df', { skip: '' });
  for (let i = 0; i <= 10; i++) f.box(0.142 * i - 0.014, 0.142 * i + 0.014, 0.1, 1.55, -0.014, 0.014, '#e3e3df', { skip: 'tb' });
  fence(k, [[1.98 * s, zf], [2.8 * s, zf]].sort((a, b) => a[0] - b[0]), 0, { h: 1.5, kind: 'bars', hex: '#e3e3df', foot: 0.12 });
}

await publish(k, {
  id: 'gumi-seonsan-gaeksa', name: '선산객사', en: 'Seonsan Guesthouse, Gumi', gu: '구미', enGu: 'Gumi', ...at, code: '21-0002210000000-37', level: 53.4,
  footprint: [[-XF - 0.3, -EZ - 0.4], [XF + 0.3, -EZ - 0.4], [XF + 0.3, zf + 0.5], [-XF - 0.3, zf + 0.5]],
  coll: [[-EX, EX, -EZ, EZ, Y], [-X - 0.2, X + 0.2, -Z - 0.2, Z + 0.2, h.top], ...flight(0, 2.8, EZ, Y, 0, 2, 0.32), ...[-1, 1].map(s => [Math.min(1.5 * s, XF * s), Math.max(1.5 * s, XF * s), zf - 0.2, zf + 0.2, 1.4])],
  notes: {
    documented: 'one storey of 5 by 4 bays under a hip and gable roof, an entrance in the middle bay of the front, carved boards between the columns with ghost faces on the front and dogs and elephants on the sides, lions on top of the roof; the township office used it from 1914 to 1984.',
    seen: 'white panels between dark red brown timbers, a red brick foot, layered ikgong heads under deep eaves with two rows of rafters, a small red board over the entrance, a white wall with lattice and granite gate posts on the street side.',
    estimated: 'bay widths from the mapped outline (22 by 13 m, read as the eaves), heights, the design and order of the carved creatures (the photographs are too distant to copy them), which bays hold a dog or an elephant, the characters on the board, the rear side, the depth and the even level of the front yard.',
    left: 'the office buildings and the car park behind.',
  },
});
