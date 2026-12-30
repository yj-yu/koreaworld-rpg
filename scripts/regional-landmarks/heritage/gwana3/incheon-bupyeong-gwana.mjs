// The one hall left of the offices of Bupyeong, moved to a corner of the primary school and cut down to a straight range of 6 by 2 bays in 1968, with the square
// pond Yogeunji before it. Neither is mapped: the hall stands at the official point beside the street that runs behind it, which gives the heading.
import { addWillowTree } from '../../../lib/heritage-park-kit.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { bush, oldTree } from '../houses/parts-yard.mjs';
import { yardWall } from '../houses2/parts-site.mjs';
import { fence } from '../gwana-east/parts-fence.mjs';
import { characters } from './parts-names.mjs';
import { office, run } from './parts-office.mjs';
import { squarePond, stepStones } from './parts-stone.mjs';
import { floor, open, publish, quad } from './parts-site.mjs';

const at = { lat: 37.542053, lon: 126.724453, ry: -0.882 };
const RED = '#7b2f28', GREEN = '#2f8f78', DEEP = '#2b6a58', OCHRE = '#d9ab5a';
const s = await open({ ...at, seed: 373, wood: 'painted', tint: { timber: RED, red: '#2f6d5a', redDark: '#4a2a22', green: DEEP, greenHi: '#d8d2bd', soffit: '#6f8f7c', stone: '#bfa680', stoneHi: '#c9b591', board: '#7b3a2e' } }), { k } = s;

// ==== hall: no brackets, a round purlin over the lintel, small painted boards on it ============================================================
const YW = 0.95, Y = 1.45, bx = [2.25, 2.65, 2.65, 2.65, 2.65, 2.25], h = office(k, { bx, bz: [2.2, 2.2], y: Y, H: 2.75, B: 0.42, r: 0.19, col: RED, beam: DEEP, plateCol: '#35776a', zone: DEEP, foot: 0.16, square: false, colN: 9 },
  { over: 1.25, rise: 2.15, lift: 0.5, split: 0.42, gable: '#c9a05a', tiles: 'sew', tileHex: '#bdb3a2', course: 0.38, rearCourse: 0.9, rafters: 0.5, rows: 2 }, { crest: 0.42 });
const front = k.at(0, h.Z), P = h.S.s.P, up = h.top - 0.34, F = Y + 0.3;
P.slice(1).forEach((b, i) => {
  const a = P[i] + 0.17, e = b - 0.17, end = i === 0 || i === 5, side = i ? [a + 0.62, e] : [a, e - 0.62], [p, q] = end ? side : [a, e];
  panel(front, p, q, F - 0.02, up, { t: 'door', n: end ? 2 : 4, kind: 'grid', foot: 0.17, sill: 0.08, top: 0.84, leaf: GREEN, wood: RED, paper: '#7fa79a', board: '#2a8069', over: end ? OCHRE : '#2f7a66', lit: i === 4 });
  if (end) { const [u, v] = i ? [a, p] : [q, e]; quad(front, u, v, F, up, 0, OCHRE); quad(front, u + 0.1, v - 0.1, F + 0.18, F + (up - F) * 0.8, 0.012, '#8a5a2e'); quad(front, u + 0.13, v - 0.13, F + 0.21, F + (up - F) * 0.8 - 0.03, 0.02, OCHRE); front.box(a, e, F + (up - F) * 0.84, F + (up - F) * 0.88, 0, 0.07, RED, { skip: 'new' }); }
  for (const t of [0.3, 0.7]) { const x = P[i] + (b - P[i]) * t, y = h.top + 0.03; front.poly([[x - 0.17, y, 0.05], [x + 0.17, y, 0.05], [x + 0.22, y + 0.28, 0.05], [x, y + 0.38, 0.05], [x - 0.22, y + 0.28, 0.05]], '#a8482f'); quad(front, x - 0.07, x + 0.07, y + 0.08, y + 0.24, 0.06, '#e0b13f'); }
});
const wall = { t: 'wall', fill: OCHRE, wood: RED, rails: [0.4, 0.8], posts: 1 };
for (const c of 'ewn') run(h.S[c].f.at(0, h.S[c].d), h.S[c].P, Y, up, [wall], 0.16);
quad(front, -h.X, h.X, Y - 0.05, F, 0.03, '#c3a878'); // stones between the feet of the posts

// three courses of long stones, the upper ones drawn back, and a row of stones to step up from
for (const [i, out] of [[0, 1.5], [1, 1.2], [2, 0.9]]) {
  const top = YW + (Y - YW) * (i + 1) / 3, X = h.X + out, Z = h.Z + out;
  for (const [f, L, d] of [[k, X, Z], [k.at(0, 0, Math.PI / 2), Z, X], [k.at(0, 0, -Math.PI / 2), Z, X]]) { stoneFace(f, -L, L, top - 0.17, top, d, { size: 2, row: 0.17, dressed: true, hex: '#c2a67e', deep: 0.2 - top, amt: 0.16 }); floor(f, -L, L, d - 0.32, d, top, '#cdb48c'); }
}
floor(k, -h.X - 0.95, h.X + 0.95, -h.Z - 0.6, h.Z + 0.95, Y - 0.005, '#bfa884');
stepStones(k, [-3.6, -1, 1.7, 4.3], h.Z + 0.42, Y, { w: 1.9, d: 0.5, h: 0.14, hex: '#c9ac80' });
s.solid(k, -h.X - 1.5, h.X + 1.5, -h.Z - 0.7, h.Z + 1.5, YW + 0.17); s.solid(k, -h.X - 0.9, h.X + 0.9, -h.Z - 0.7, h.Z + 0.9, Y); s.solid(k, -h.X - 0.2, h.X + 0.2, -h.Z - 0.2, h.Z + 0.14, h.top);

// ==== raised ground of the hall, its granite wall towards the pond with the stone that names it ==============================================
const X0 = -10.6, X1 = 10.6, ZW = h.Z + 3.4, Z0 = -h.Z - 1.15;
terrace(k, X0, X1, Z0, ZW, YW, { faces: 'sew', size: 1.5, row: 0.32, dressed: true, hex: '#c4bcab', top: '#8b8a56', cope: 0.16, copeHex: '#cfc8b9', amt: 0.08 }); s.solid(k, X0, X1, Z0, ZW, YW);
{ const f = k.at(1.6, ZW); f.box(-0.95, 0.95, 0.3, 0.86, 0, 0.09, '#c3a57e', { skip: 'n' }); characters(f, '浴恩池', 0, 0.39, 0.1, 0.38, '#6b5338', { gap: 0.35 }); }

// ==== pond: grown over with weed, a round thicket in the middle, a slab that reaches in from the right =====================================
const px0 = -7.2, px1 = 7, pz1 = ZW + 13.4, W = 0.24;
squarePond(k, px0, px1, ZW, pz1, { water: W, rim: 0.62, hex: '#66743a', stone: '#c7c2b6', weed: ['#7d8a3c', '#5d7038', '#8f9446'] });
s.solid(k, px0, px1, ZW, pz1, W); for (const [a, b, c, d] of [[px0 - 0.4, px0, ZW, pz1 + 0.4], [px1, px1 + 0.4, ZW, pz1 + 0.4], [px0, px1, pz1, pz1 + 0.4]]) s.solid(k, a, b, c, d, 0.62);
for (const [x, z, r, q] of [[-0.6, 6.9, 2.3, 3], [1.1, 6, 1.7, 4], [-1.9, 7.9, 1.6, 5]]) bush(k, x, ZW + z, W - 0.4, r, { h: r * 0.72, seed: q, midHex: '#55702f', sunHex: '#7a9142' });
k.box(3.9, px1 + 0.5, 0.62, 0.76, ZW + 4.6, ZW + 5.2, '#c9c6bd', { skip: '' }); s.solid(k, 3.9, px1 + 0.5, ZW + 4.6, ZW + 5.2, 0.76);

// ==== round it: a clipped juniper at the left, a willow at the right, wall to the school, fence to the sports field ==========================
oldTree(k, -9.1, ZW - 1.3, YW, { h: 6, r: 1.7, girth: 0.2, seed: 8, shadeHex: '#4a5c22', midHex: '#6f8230', sunHex: '#8d9c40' });
addWillowTree(k.b, { x: 9.2, z: ZW + 3, y: 0, scale: 1.15, seed: 6, detail: 'low' }); s.solid(k, 8.8, 9.6, ZW + 2.6, ZW + 3.4, 3);
yardWall(s, [[X0 + 0.2, ZW + 0.2, 0], [X0 + 0.2, pz1 + 1.9, 0]], { h: 1.7, coarse: 3, courses: 1, body: '#cfcabd' });
fence(k, [[X0 + 0.4, pz1 + 1.9], [px1 + 1.2, pz1 + 1.9]], 0, { h: 1.35, kind: 'bars', hex: '#dfe5ea', foot: 0.3, gap: 0.42, field: 2.4 }); s.solid(k, X0 + 0.4, px1 + 1.2, pz1 + 1.8, pz1 + 2, 1.6);

await publish(k, {
  id: 'incheon-bupyeong-gwana', name: '부평도호부 관아', en: 'Bupyeong Dohobu Government Office, Incheon', gu: '인천 계양구', enGu: 'Gyeyang-gu, Incheon', ...at, code: '21-0000020000000-23', level: 37.4, reach: 10,
  footprint: [[X0 - 0.2, Z0 - 0.1], [X1 + 0.2, Z0 - 0.1], [X1 + 0.2, pz1 + 2.2], [X0 - 0.2, pz1 + 2.2]], coll: s.coll,
  notes: {
    documented: 'a hall of 6 by 2 bays without brackets under a hip and gable roof, round posts, a base of three courses of long dressed stones, and the square pond Yogeunji lined with dressed stone; the hall lost its wing and its high base when it was moved in 1968.',
    seen: 'green lattice leaves, four in each middle bay and two beside a yellow strip in the end bays, red posts, painted boards over the lintels, pale round eave tiles, yellow ends, the wall below the hall with the name of the pond cut in a stone, weed on the water, a thicket in the middle, a willow and a clipped tree, the wall and the fence of the school.',
    estimated: 'the place and heading (not mapped: beside the street behind it, at the official point), all sizes and heights, the rear of the hall, how far the pond reaches, the shape of the trees.',
    left: 'the big ginkgo and the garden further to the right. The ground of the game cannot be dug, so the pond lies a little above it and the hall stands higher than its street.',
  },
});
