// Daeseongjeon, shrine hall of the county school of Anseong, rebuilt between 1630 and 1660: five bays with an open aisle along the front, gabled.
// Nothing is mapped. The hall stands on the official point and takes the heading of the gate pavilion Punghwaru (../pavilions), 39 m lower on the slope.
import { loft, tongue } from '../halls-south/parts-brackets.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { wall } from '../../gangwon/wonju-hanok.mjs';
import { bush } from '../houses/parts-yard.mjs';
import { tallStone } from '../gwana-west/parts-base.mjs';
import { C, floor, posts, publish, quad, start, stair } from './parts-site.mjs';
import { gabled } from './parts-hall.mjs';
import { gate3 } from './parts-gate.mjs';
import { board } from './parts-names.mjs';
import { shift, yard } from './parts-yard.mjs';

const at = { lat: 37.014068, lon: 127.276493, ry: -0.15 };
const RED = '#a34334', DEEP = '#7b3026', OCHRE = '#cbb173', GREEN = '#5d9279', PALE = '#a9bda6', CLOUD = '#7d9a86';
const { k } = start({ ...at, seed: 2091, wood: 'painted', tint: { timber: RED, timberDark: DEEP, red: '#8fb09a', redDark: '#8c3a2d', green: GREEN, greenHi: '#c4573d', soffit: '#c9c8b4', board: '#9c4335', plaster: OCHRE, stoneHi: '#c2b8a4' } });
const Y0 = 1.7, Y = Y0 + 1.25, bx = [2.65, 2.75, 3, 2.75, 2.65], bz = [2.7, 2.6, 1.65], r = 0.22;

// ---- frame, roof, wind boards whose lower edge swings up towards the eaves -------------------------------------------------------------------------------
const h = gabled(k, { bx, bz, y: Y, H: 3.35, B: 0.52, r, col: RED, beam: GREEN, plateCol: '#7ea08c', zone: '#d9cfae', foot: 0.02, stone: null, colN: 10, inner: [[1, 2], [2, 2], [3, 2], [4, 2]] },
  { out: 1.5, over: 1.8, rise: 3.2, lift: 0.36, double: true, rafters: 0.44, course: 0.42, rearCourse: 0.7, boards: '#9c4335', drop: t => 0.12 + 1.05 * (1 - Math.abs(t) ** 3.2), tip: '#c4573d', tiles: 'sn' });
for (const s of 'sn') for (const x of h.S[s].P) tallStone(h.S[s].f, x, h.Z, Y - 0.06, Y + 0.34, { r: 0.4, hex: '#a3957f', n: 6 });
for (const [s, z] of [1, -1].flatMap(q => [[q, bz[0] - h.Z], [q, h.Z - bz[2]]])) tallStone(k, s * h.X, z, Y - 0.06, Y + 0.3, { r: 0.36, hex: '#a3957f', n: 6 });

// ---- column heads: a cloud shaped board with a red rim on every column, the cap of the aisle beam over it, struts between ----------------------------------------
const CLOUDS = [[0, 0.02], [0.5, -0.02], [0.72, 0.12], [0.6, 0.26], [0.86, 0.34], [0.8, 0.52], [0.52, 0.5], [0.42, 0.62], [0, 0.62]];
function cloud(f, x, d, y, fine) {
  for (const [w, g, c] of [[0.075, 0, '#c4573d'], [0.082, 0.045, CLOUD]]) for (const q of [1, -1]) { // rim and painted field on both sides
    const P = CLOUDS.map(([u, v]) => [x + q * w, y - 0.14 + g + v * (1 - 2 * g), d + u * (1 - g * 1.4)]); f.poly(q > 0 ? [...P].reverse() : P, c);
  }
  CLOUDS.slice(1, 7).forEach(([u, v], i) => { const [a, b] = CLOUDS[i]; f.poly([[x + 0.075, y - 0.14 + b, d + a], [x - 0.075, y - 0.14 + b, d + a], [x - 0.075, y - 0.14 + v, d + u], [x + 0.075, y - 0.14 + v, d + u]].reverse(), '#c4573d'); });
  loft(f, x, [[d - 0.05, y + 0.42, 0.26, 0.24], [d + 0.4, y + 0.42, 0.24, 0.22], [d + 0.56, y + 0.4, 0.2, 0.14]], PALE);
  if (fine) for (const u of [-0.3, 0.3]) loft(f, x + u, [[d + 0.02, y + 0.36, 0.16, 0.16], [d + 0.3, y + 0.36, 0.16, 0.16]], '#c4573d');
}
h.S.s.P.forEach(x => cloud(k, x, h.Z, h.top, true)); h.S.n.P.forEach(x => tongue(h.S.n.f, x, h.top + 0.2, h.Z, 0.62, 0.2, { w: 0.13, h: 0.24, c: GREEN, n: 3 }));
for (const s of 'sn') h.S[s].P.slice(1).forEach((x, i) => { const m = (x + h.S[s].P[i]) / 2; h.S[s].f.box(m - 0.24, m + 0.24, h.top, h.top + 0.34, h.Z - 0.02, h.Z + 0.08, CLOUD, { skip: 'nb' }); });

// ---- front wall behind the aisle, aisle beams, ochre walls, tile laid fire walls at the ends --------------------------------------------------------------------
const zi = h.Z - bz[2], inner = k.at(0, zi), up = h.top - 0.12, leaf = '#7f9c84', paper = '#e6e2d2';
const grille = { t: 'window', n: 1, kind: 'grid', foot: 0, sill: 0.4, top: 0.74, side: 0.2, leaf, wood: RED, fill: OCHRE, below: OCHRE, paper };
const single = { t: 'door', n: 1, kind: 'grid', foot: 0.24, sill: 0.1, top: 0.76, side: 0.62, leaf, board: '#8fae95', wood: RED, fill: '#ddd3b0', over: '#ddd3b0', paper };
const middle = { ...single, n: 2, side: 0.28, lit: true };
h.S.s.P.slice(1).forEach((x, i) => panel(inner, h.S.s.P[i] + r * 0.8, x - r * 0.8, Y + 0.1, up, [grille, single, middle, single, grille][i]));
k.beam([-h.X, up + 0.12, zi], [h.X, up + 0.12, zi], 0.22, 0.32, GREEN, { ends: '' }); quad(inner, -h.X, h.X, up + 0.26, h.plate + 0.4, 0, '#d9cfae'); quad(k, -h.X, h.X, Y, Y + 0.16, zi + 0.05, '#c2b8a4');
for (const x of h.S.s.P) { k.beam([x, h.top + 0.42, zi - 0.1], [x, h.top + 0.42, h.Z], 0.24, 0.3, PALE, { ends: '' }); if (Math.abs(x) > h.X - 0.1) k.box(x - 0.09, x + 0.09, Y + 1.75, Y + 1.9, zi, h.Z, RED, { skip: '' }); }
const plain = { t: 'wall', fill: OCHRE, wood: RED, rails: [0.42, 0.8] };
h.S.n.P.slice(1).forEach((x, i) => panel(h.S.n.f.at(0, h.Z), h.S.n.P[i] + r * 0.8, x - r * 0.8, Y + 0.1, h.top - 0.34, plain));
for (const s of [1, -1]) {
  const f = k.at(s * h.X, 0, s * Math.PI / 2), a = s > 0 ? -zi : -h.Z, b = s > 0 ? h.Z : zi, high = Y + 2.15;
  quad(f, a, b, high, h.top - 0.3, 0, OCHRE); f.box(a, b, Y - 0.02, high, -0.05, 0.16, '#cdb98f', { skip: 'n' });
  for (let i = 0, n = 13; i < n; i++) quad(f, a + 0.1, b - 0.1, Y + 0.16 + (high - Y - 0.24) * i / n, Y + 0.23 + (high - Y - 0.24) * i / n, 0.166, f.v('#a98f68', 0.12));
  const m = s * (h.Z - bz[0]); f.box(m - 0.12, m + 0.12, high, h.top - 0.2, -0.05, 0.1, RED, { skip: 'nb' });
}
board(k, '大成殿', { y: h.top - 0.5, z: h.Z + 0.62, size: 0.66, lean: 0.2, rim: '#8b8570', ground: '#262321', ink: '#e6d9ae' });

// ---- terrace of long stones with three flights and clipped shrubs, drain and stone bank behind ----------------------------------------------------------------------
const TX = h.X + 1.6, T1 = h.Z + 1.65, back = -h.Z - 1.15, stones = { size: 1.25, row: 0.42, hex: '#ab9f8a', dressed: true, amt: 0.2 };
terrace(k, -TX, TX, back, T1, Y, { bottom: Y0, faces: 'sew', ...stones, cope: 0.18, copeHex: '#c4baa6', top: '#cfc8b8', deep: 0 });
const flights = [-4.5, 0, 4.5].flatMap(x => stair(k, { x, z: T1 + 0.04, w: x ? 1.35 : 1.6, y1: Y, y0: Y0, rise: 0.25, tread: 0.32, hex: '#aca08c', deep: 0.3 }));
[-6.6, -2.7, -1.9, 2.2, 6.7, -7.6].forEach((x, i) => bush(k, x, T1 + 0.75, Y0, 0.55, { h: 0.45 + 0.1 * (i % 2), seed: i + 3 }));
const X = 11, B = back - 0.9; quad(k, -TX, TX, Y0, Y - 0.5, back - 0.02, C.stoneDark); floor(k, -X, X, B, back, Y - 0.5, '#6f6c66');
stoneFace(k.at(0, B), -X, X, Y - 0.5, Y + 0.95, 0, { size: 0.9, row: 0.46, hex: '#9d917d', amt: 0.24, deep: 0 }); floor(k, -X, X, B - 1.9, B, Y + 0.95, '#7f9650');
wall(k, [[-X, B - 1.8, Y + 0.95], [X, B - 1.8, Y + 0.95]], { h: 1.4, seg: 7, body: OCHRE, deep: 7 });

// ---- inner gate opposite, walls round the court -------------------------------------------------------------------------------------------------------------------
const ZG = 15.2, end = ZG + 1.35;
const court = yard(k, { x0: -X, x1: X, z0: B - 1.8, z1: end, y: Y0, walls: 'sew', size: 1.2, row: 0.48, hex: '#a3957f', top: '#cfc3a6', body: OCHRE, h: 1.6, seg: 7, deep: 6, gaps: { s: [[-3.65, 3.65]] } });
const G = gate3(k.at(0, ZG, 0, Y0), { w: 2.5, s: 2.05, D: 2, H: 2.4, open: [1], wood: RED, beam: GREEN, leaf: '#8e3b2e', over: 0.85, out: 0.7, rise: 1.3, course: 0.5, rafters: 0.7, rafterCol: '#8fb09a', tip: '#c4573d', gable: '#9c4335', wall: OCHRE, rearDoors: false, rails: [0.5] });
const down = stair(k, { x: 0, z: end, w: 5.4, y1: Y0, y0: 0, rise: 0.21, tread: 0.36, hex: '#aca08c' });

await publish(k, {
  id: 'anseong-hyanggyo-daeseongjeon', name: '안성향교 대성전', en: 'Daeseongjeon Shrine, Anseong County School', gu: '안성', enGu: 'Anseong', ...at, code: '12-0020910000000-31', level: 73.3, reach: 9,
  footprint: [[-X - 0.4, B - 2.3], [X + 0.4, B - 2.3], [X + 0.4, end + 0.3], [2.9, end + 0.3], [2.9, end + 3], [-2.9, end + 3], [-2.9, end + 0.3], [-X - 0.4, end + 0.3]],
  coll: [...court, ...flights, ...down, [-TX, TX, back, T1, Y], [-X, X, B, back, Y - 0.5], [-X, X, B - 2.05, B, Y + 0.95], [-X, X, B - 2.05, B - 1.55, Y + 2.3], [-h.X - 0.15, h.X + 0.15, -h.Z - 0.1, zi, h.top], ...posts(h.S.s.P.map(x => [x, h.Z]), h.top, 0.24), ...shift(G.coll, 0, ZG, Y0)],
  notes: {
    documented: 'five bays wide with an open aisle along the front and a gabled roof.',
    seen: 'red columns on tall rough stones, ochre walls, fire walls of thin tiles laid in mortar on both sides, red wind boards whose lower edge swings up to the eaves, green rafters with red ends in two rows, cloud shaped boards with a red rim on the columns, lattice doors in the three middle bays and windows in the end bays, the name board, a terrace of long stones with three flights and shrubs, the drain and the stone bank with a tiled wall behind.',
    estimated: 'place and heading (no outline is mapped; the heading is that of the gate pavilion of the same school), bay widths, depth of three bays, all heights, the inner gate, of which one picture shows only the rafters, walls round the court.',
    left: 'the bent beams inside that the record describes, side halls and lecture hall. The gate pavilion Punghwaru is a model of its own.',
  },
});
