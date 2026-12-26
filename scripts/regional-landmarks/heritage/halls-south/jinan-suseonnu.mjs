// Suseonnu, Jinan: a small two storey pavilion wedged into a hollow of a cliff above the Seomjingang headwaters.
// Documented: 1686, two bays by one on both floors, the floors shifted sideways so that only the middle bay stands on the other,
// a tie beam bent upwards, entry through the lower right bay, tiles and double eaves in front, stone slabs and single eaves behind.
// From the photograph: levels of the two railings, plank door with a barred top, white panels, name board, rock on the left that carries
// the upper left bay, fieldstone terraces, a big leaning tree. No mapped outline: sizes are scaled from the door in the photograph.
// Placed at the official point, front turned down the slope of the elevation data (to the south east), as the river view asks for.
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { tube } from '../../../lib/modern-kit.mjs';
import { roof } from '../../gangwon/wonju-hanok.mjs';
import { C, KHS, finish, floor, keep, quad, start } from './parts-site.mjs';
import { tongue } from './parts-brackets.mjs';
import { ridgeBed, signboard } from './parts-hall.mjs';
import { panel, plankDoor } from './parts-doors.mjs';
import { boulder, crag, noise, rough } from './parts-rock.mjs';
import { stoneFace, terrace } from './parts-yard.mjs';

const at = { lat: 35.74592, lon: 127.34427, ry: 0.61 };
const { k, ground } = start({ ...at, seed: 2055, wood: 'painted', tint: { red: '#8d3f36', green: '#2f7468', greenHi: '#3f9384', timber: '#8d3f36', soffit: '#7c8a78' } });
const RED = '#8f3b34', TEAL = '#2f7a6d', WHITE = '#e6e1d5', ROCK = '#8b867c', WARM = '#b0957a', MOSS = '#5f6b42';
const lerp = (a, b, t) => a + (b - a) * t, ease = t => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };

// ---- levels and lines ------------------------------------------------------------------------------------------------
const F = 0.7, D1 = F + 2.05, D2 = F + 2.65, top = F + 4.25, zF = 2.2, zB = -0.2, zM = (zF + zB) / 2;
const xA = -3.9, xB = -0.7, xC = 1.9, xD = 4.1; // column lines: upper floor A to C, lower floor B to D

// ---- cliff -----------------------------------------------------------------------------------------------------------
// One surface from the foot over the brow to the hillside. Where the hollow is, the profile runs back under an overhang.
const plain = [[-7, 4.6], [-2, 4.3], [F, 4], [2.4, 3.7], [4.2, 3.5], [5.8, 3.3], [7.2, 3], [8.3, 2.2], [9.3, 0.4], [9.8, -2.6], [10, -6], [10.4, -9.5]];
const hollow = [[-7, -0.9], [-2, -0.9], [F, -1], [2.4, -1.2], [4.2, -1.3], [5.9, -1], [7.2, 0.6], [7.7, 2.9], [8.6, 3.4], [9.8, 0.2], [10.3, -5], [10.4, -9.5]];
const cliff = (u, v) => {
  const x0 = -10 + 20 * u, x = x0 + rough(x0 * 0.6, v * 9, 4) * 0.35, q = v * (plain.length - 1), i = Math.min(plain.length - 2, Math.floor(q)), t = q - i;
  const h = ease((x0 + 5.7) / 1.3) * ease((6.4 - x0) / 1.3), P = [0, 1].map(a => lerp(lerp(plain[i][a], plain[i + 1][a], t), lerp(hollow[i][a], hollow[i + 1][a], t), h));
  const n = rough(x0 * 0.55, P[0] * 0.5 + v * 2, 2), z = P[1] + n * (h > 0.5 && P[0] < 7 ? 0.35 : 0.8), y = P[0] + rough(x0 * 0.5 + 7, v * 6, 3) * (P[0] > 6 ? 0.55 : 0.2) - 0.05 * Math.abs(x0);
  const edge = ease((10 - Math.abs(x0)) / 2.6) * (v < 1 ? 1 : 0), g = v > 0.2 || edge < 1 ? ground(x, z) - 0.5 : y; // sides and back sink into the hill
  return [x, edge < 1 ? lerp(Math.min(y, g), y, edge) : y, z];
};
crag(k, cliff, 25, 22, (u, v, [x, y, z]) => {
  const inside = Math.abs(x - 0.3) < 5 && y < 7.3 && z < 2.6, streak = noise(x * 1.7, y * 0.35, 8);
  if (v > 0.8 && noise(x, z, 5) > 0.35) return [MOSS, 0.8 + 0.4 * streak];
  return [streak > 0.72 ? WARM : ROCK, (inside ? 0.62 : 0.82) + 0.35 * streak];
}, (u, v, [, y]) => y < -5);
boulder(k, -3.1, F + 0.55, 2.1, 2.1, 1.75, 1.35, WARM, 11, { nu: 11, nv: 6 });
boulder(k, -5.2, F + 0.4, 3.5, 1.5, 1.9, 1.2, ROCK, 12);
boulder(k, 5.9, F + 1.2, 3.1, 1.2, 2.6, 1.3, ROCK, 13);

// ---- lower floor: plastered strip, plank door, dark entry, plastered strip ------------------------------------------
const post = (x, z, y0, y1, c = RED, r = 0.13) => k.cyl(x, z, y0, y1, r, r * 0.93, 7, c, { low: 0.8 });
for (const x of [xB, 0.25, xC, 2.25, 3.55, xD]) k.box(x - 0.09, x + 0.09, F, D1 - 0.2, zF - 0.16, zF + 0.03, RED, { skip: 'nbt' });
const lf = k.at(0, zF - 0.08);
quad(lf, xB, 0.25, F, D1 - 0.2, 0, WHITE); quad(lf, 3.55, xD, F, D1 - 0.2, 0, WHITE); quad(lf, xC, 2.25, F, D1 - 0.2, 0, RED);
plankDoor(lf, 0.34, xC - 0.09, F + 0.12, D1 - 0.25, { n: 2, wood: '#8a4038', bars: 0.24, rails: [0.12, 0.66], z: 0.02 });
k.box(0.3, xD, F, F + 0.12, zF - 0.14, zF + 0.05, RED, { skip: 'nb' });
for (const s of [0, 1]) k.box(s ? 3.42 : 2.34, s ? 3.46 : 2.38, F + 0.1, D1 - 0.2, zF - 1.2, zF - 0.16, TEAL, { skip: 'b' }); // open leaves inside the entry
quad(k, 2.3, 3.5, F, D1, zB, '#1d1a17'); floor(k, xB, xD, zB, zF, F + 0.05, '#4d463c');
for (const [x, s] of [[xB, -1], [xD, 1]]) quad(k.at(x, zM, s * Math.PI / 2), -1.2, 1.2, F, D1 - 0.2, 0, WHITE);

// ---- upper floor -----------------------------------------------------------------------------------------------------
const deck = (x0, x1, y, z1) => { k.box(x0, x1, y - 0.2, y, zB, z1, '#8a6245', { skip: '', low: 0.5 }); k.box(x0 - 0.04, x1 + 0.04, y - 0.26, y - 0.02, z1 - 0.02, z1 + 0.07, RED, { skip: 'n' }); };
deck(xA - 0.25, xB, D2, zF + 0.42); deck(xB, 5.5, D1, zF + 0.42);
// Railing with turned posts, teal cut boards, a hand rail on lotus bearers.
function railing(x0, x1, y) {
  const n = Math.round((x1 - x0) / 0.55), z = zF + 0.4;
  for (const [h, c, t] of [[0.62, RED, 0.07], [0.42, RED, 0.05], [0.05, TEAL, 0.06]]) k.beam([x0, y + h, z], [x1, y + h, z], t, t, c, { ends: 'both' });
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; k.beam([x, y, z], [x, y + 0.66, z + 0.05], 0.06, 0.06, i % 2 ? TEAL : RED, { ends: '', top: false }); if (i < n) quad(k, x + 0.08, x + (x1 - x0) / n - 0.08, y + 0.1, y + 0.3, z, i % 2 ? '#7f9c8d' : '#a9b3a0'); }
}
railing(xA - 0.25, xB - 0.02, D2); railing(xB + 0.02, 5.5, D1);
for (const x of [xA, xB, xC]) for (const z of [zF, zB]) post(x, z, (x === xA ? D2 : D1) - 0.02, top, x === xC ? TEAL : RED);
post(xA + 0.3, zF + 0.2, F + 1.6, D2 - 0.2); // stub that rests on the rock
panel(k.at(0, zF - 0.45), xA, xB, D2, top - 0.15, { t: 'door', n: 4, kind: 'straight', foot: 0.12, side: 0.2, sill: 0.1, top: 0.86, paper: '#ded8c6', leaf: '#6f4a3c', wood: RED, fill: WHITE, lit: true });
quad(k.at(xA, zM, -Math.PI / 2), -1.2, 0.75, D2, top, 0, WHITE); quad(k.at(xB, zM, Math.PI / 2), -0.75, 1.2, D1, top, 0.02, WHITE); quad(k, xB, xC, D1, top, zB + 0.02, '#cfc7b4');
// Scholars at a board game and landscapes are painted inside: a few washes of colour on the back wall.
for (const [x, w, c] of [[-0.3, 0.5, '#8fa58f'], [0.35, 0.6, '#b9a27c'], [1.15, 0.7, '#8b9aa0']]) quad(k, x, x + w, D1 + 0.75, D1 + 1.4, zB + 0.03, c);
// The tie beam over the open bay is bent up like a bow; straight one over the room.
const bow = x => top - 0.34 + 0.3 * Math.sin((x - xB) / (xC - xB) * Math.PI);
for (let i = 0; i < 6; i++) { const a = lerp(xB, xC, i / 6), b = lerp(xB, xC, (i + 1) / 6); k.beam([a, bow(a), zF], [b, bow(b), zF], 0.16, 0.24, TEAL, { ends: '' }); }
k.beam([xA - 0.2, top - 0.12, zF], [xB, top - 0.12, zF], 0.16, 0.24, TEAL, { ends: 'both' });
const plate = top + 0.18; for (const z of [zF, zB]) k.beam([xA - 0.45, plate, z], [xC + 0.35, plate, z], 0.2, 0.22, RED, { ends: 'both', endCol: TEAL });
for (const x of [xA, xB, xC]) tongue(k, x, top + 0.02, zF, 0.5, 0.12, { h: 0.24, c: TEAL, n: 3 });
signboard(k, (xB + xC) / 2 - 0.1, top - 0.02, zF + 0.3, { w: 1.25, h: 0.42, n: 3, tilt: 0.12 });

// ---- roof: tiles in front, stone slabs behind ------------------------------------------------------------------------
const rk = k.at((xA + xC) / 2, zM), EX = (xC - xA) / 2 + 0.5, EZ = 2.3, eave = plate + 0.1, rise = 1.15;
keep(rk, (x, y, z) => z > 0, () => roof(rk, { EX, EZ, eave, rise, kind: 'matbae', plate: plate - 0.05, wallX: EX - 0.5, wallZ: 1.2, lift: 0.1, rows: 3, double: true, rafters: 0.32, pitch: 0.34, gable: '#7a5a48', rafterCol: '#3c8a7c', tip: '#d9d3c0', relief: true }));
ridgeBed(rk, EX, eave + rise, 0.1);
for (let i = 0; i * 0.34 < 2 * EX; i++) rk.cyl(-EX + 0.17 + i * 0.34, EZ + 0.01, eave - 0.03, eave + 0.09, 0.07, 0.07, 6, '#cfccc2', { cap: true }); // white mortar in the tile ends
for (let j = 0; j < 4; j++) { // slabs split from local stone, each course over the next
  let x = -EX; const s0 = 1 - j / 4, s1 = 1 - (j + 1) / 4 - 0.05, Y = s => eave + rise * Math.max(0, s) + 0.05;
  while (x < EX - 0.1) { const e = Math.min(EX, x + 0.4 + rk.rng() * 0.45), o = rk.rng() * 0.05; rk.poly([[e, Y(s1) + 0.05 + o, -EZ * (1 - s1)], [x, Y(s1) + 0.05 + o, -EZ * (1 - s1)], [x + 0.02, Y(s0), -EZ * (1 - s0)], [e - 0.02, Y(s0), -EZ * (1 - s0)]], rk.v('#77736b', 0.2)); rk.poly([[e, Y(s1) - 0.05, -EZ * (1 - s1)], [x, Y(s1) - 0.05, -EZ * (1 - s1)], [x, Y(s1) + 0.05 + o, -EZ * (1 - s1)], [e, Y(s1) + 0.05 + o, -EZ * (1 - s1)]], '#4f4c46'); x = e; }
}
rk.poly([[-EX, eave - 0.12, -EZ], [EX, eave - 0.12, -EZ], [EX, plate + 0.3, -1], [-EX, plate + 0.3, -1]], '#5d4c3b');

// ---- fieldstone terraces, tree ---------------------------------------------------------------------------------------
const rubble = { size: 0.62, row: 0.42, hex: '#a09a8c', amt: 0.26, deep: 8 };
terrace(k, -5.6, 6.6, -0.6, 4.7, F, { bottom: -1.25, faces: 's', top: '#8c8069', ...rubble });
terrace(k, -6.6, 7.4, 4.5, 6.3, -1.2, { bottom: -4.1, faces: 'sew', top: '#76784e', ...rubble });
stoneFace(k, -5.6, -0.6, F, F + 0.42, 4.25, { ...rubble, deep: -F }); floor(k, -5.6, -0.6, 3.4, 4.25, F + 0.42, '#7b7a50'); // low sill wall before the rock
const trunk = [[3.75, F - 0.3, 3.9], [3.6, F + 1.6, 3.95], [3.25, F + 3.8, 4.15], [2.95, F + 6, 4.4], [2.8, F + 8.2, 4.5]];
tube(k.b, trunk.map((p, i) => p), 0.3, '#8d877b', { sides: 8 });
for (const [a, b, r] of [[3, [0.9, F + 9.2, 5], 0.13], [3, [4.9, F + 8.8, 4.6], 0.14], [4, [2.9, F + 10.2, 4.2], 0.18]]) tube(k.b, [trunk[a], b], r, '#857f74', { sides: 5 });
for (const [x, y, z, s, i] of [[0.6, 9.9, 5, 1.7, 1], [2.9, 11.2, 4.2, 2.1, 2], [5.1, 9.8, 4.6, 1.8, 3], [1.9, 10.4, 3.2, 1.5, 4]]) addBlob(k.b, { x, y: F + y, z, rx: s * 1.15, ry: s * 0.7, rz: s, sub: 1, jit: 0.22, seed: 60 + i, shadeHex: '#35502a', midHex: '#507437', sunHex: '#7b9a4a' });

await finish(k, {
  id: 'jinan-suseonnu', name: '진안 수선루', en: 'Suseonnu Pavilion, Jinan', gu: '진안', enGu: 'Jinan', ...at,
  footprint: [[-10, -9.5], [10, -9.5], [10, 4.4], [7.6, 6.6], [-6.8, 6.6], [-10, 4.4]],
  coll: [[-9, 9, -3, 3.4, 9], [-5.6, 6.6, 3.4, 4.7, F + 1], [-6.6, 7.4, 4.7, 6.3, -1.2]],
  notes: `Pavilion modelled from the ${KHS('Treasure 2055, 1123520550000')}: 1686, repaired in 1888 and 1892, set in a natural rock hollow, two bays by one on each floor with only the middle bay above the other, bent tie beam, tiles in front and stone slabs behind. Double eaves in front follow the Jeonbuk Ilbo (jjan.kr, 20200827715514). Door, railings, white panels, colours, rock on the left, terraces and tree are read from the one official photograph. No outline is mapped. Estimated: all sizes (scaled from the door), the exact position on the slope, the heading (down the slope of the elevation data), the shape of the cliff, the back, the interior washes and the strokes on the name board.`,
});
