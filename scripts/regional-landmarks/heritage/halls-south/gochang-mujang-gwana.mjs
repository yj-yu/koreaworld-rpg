// Government office of Mujang, Gochang: the guesthouse (Songsajigwan) and the magistrate's hall (Chwibaekdang) behind it.
// Documented: guesthouse with a main hall of 3 bays between wings of 4 bays, 3 bays deep, plain gable roof over the middle, hip and gable at the
// outer ends of the wings, round columns, a stone base 0.8 m high, a second stone work in front with steps carved with tiger and cloud;
// magistrate's hall of 6 by 4 bays with winged brackets, double eaves and a hip and gable roof, standing behind the guesthouse.
// From photographs: red columns, blue green doors, open floored wings with low rails, rounded side stones on the steps, white plastered hall.
// No mapped outline within 100 m. Both stand by the official point of the site, 29 m apart, and face south: estimates.
// The fortress wall with its south gate and barbican runs a good 100 m away and is not part of this model.
import { addBlob, addZelkovaTree } from '../../../lib/heritage-park-kit.mjs';
import { roof } from '../../gangwon/wonju-hanok.mjs';
import { C, KHS, finish, floor, keep, lines, quad, start } from './parts-site.mjs';
import { loft, tongue } from './parts-brackets.mjs';
import { balustrade, hall, hipBed, ridgeBed, signboard } from './parts-hall.mjs';
import { panel } from './parts-doors.mjs';
import { path, steps, terrace } from './parts-yard.mjs';

const at = { lat: 35.419, lon: 126.55723, ry: 0 };
const { k, ground } = start({ ...at, seed: 346, wood: 'painted', tint: { stone: '#a69e90', red: '#8a4a38', greenHi: '#6f9a88' } });
const RED = '#8b3a2c', TEAL = '#3d7566', WHITE = '#e3ddcf', YT = 0.95, Y = YT + 0.8, D = [2.7, 2.9, 2.7];
const half = a => a / Math.round(a / 0.5);

// ---- guesthouse: main hall ------------------------------------------------------------------------------------------
const teal = { t: 'door', n: 4, kind: 'grid', foot: 0.24, top: 0.86, leaf: TEAL, wood: RED, paper: '#7fa294', over: '#6f4a3c', board: '#35695b' };
const closed = { t: 'wall', fill: WHITE, wood: RED, rails: [0.34, 0.68], posts: 1 };
const main = hall(k, {
  bx: [3.7, 4, 3.7], bz: D, y: Y, H: 3.7, B: 0.42, r: 0.23, col: RED, beam: '#7a4a39', zone: '#5f7f70', over: 1.75, end: 0.75, rise: 3.1, foot: 0.28,
  fill: { s: [teal, teal, teal], n: [closed, closed, closed], e: [closed, closed, closed], w: [closed, closed, closed] },
  roofing: { kind: 'matbae', lift: 0.4, rows: 2, lod: 1, rafters: 0.75, pitch: 0.48, gable: '#7a4334' },
});
main.S.s.P.forEach((x, i, P) => {
  tongue(k, x, main.top + 0.1, main.Z, 0.7, 0.2, { w: 0.14, h: 0.26, c: TEAL, n: 3 }); k.box(x - 0.45, x + 0.45, main.top + 0.05, main.top + 0.22, main.Z, main.Z + 0.12, '#a5603f', { skip: 'nt' });
  if (i) loft(k, (x + P[i - 1]) / 2, [[main.Z, main.top + 0.2, 0.5, 0.32], [main.Z + 0.12, main.top + 0.24, 0.34, 0.24]], '#b58a4c');
});
signboard(k, 0, main.top - 0.1, main.Z + 0.6, { w: 2.5, h: 0.85, n: 4, tilt: 0.2, ground: '#2b2622' });

// ---- guesthouse: wings, floored and open to the south, one closed bay next to the main hall -------------------------
const WB = [2.75, 2.75, 2.75, 2.75], WX = main.X + 5.5, WD = [2.4, 2.4, 2.4];
for (const s of [1, -1]) {
  const f = k.at(s * WX, 0.3), w = hall(f, { bx: WB, bz: WD, y: Y, H: 2.85, B: 0.3, r: 0.19, col: RED, beam: '#7a4a39', zone: WHITE, over: 1.5, roofing: null, foot: 0.28, colN: 6,
    fill: { n: [closed, { ...closed, posts: 0 }], [s > 0 ? 'e' : 'w']: [null, closed, null] } });
  const o = { EX: WB[0] * 2 + 1.4, EZ: w.EZ, eave: w.eave, rise: 2.5, lift: 0.45, plate: w.plate, wallX: w.X, wallZ: w.Z, rows: 2, lod: 1, rafters: 0.8, gable: '#7a4334' };
  keep(f, x => x * s > 0, () => roof(f, { ...o, pitch: half(o.EX), kind: 'paljak', split: 0.44 })); hipBed(f, { ...o, split: 0.44 }, [s]);
  keep(f, x => x * s < 0 && x * s > -w.X - 0.1, () => roof(f, { ...o, pitch: half(o.EX), kind: 'matbae', buried: true }));
  ridgeBed(f, o.EX - 0.44 * o.EZ, w.eave + o.rise, o.lift, s > 0 ? { from: 0 } : { to: 0 }); ridgeBed(f, w.X, w.eave + o.rise, 0.25, s > 0 ? { to: 0 } : { from: 0 });
  const FL = Y + 0.42, z = w.Z, X = w.X, cut = s * -(X - 2.75); // floor of three open bays, room beside the main hall
  f.box(-X, X, FL - 0.14, FL, -z, z + 0.1, '#80624a', { skip: 'n', low: 0.5 }); quad(f, -X, X, Y, FL - 0.14, z - 0.35, '#2a211b');
  const [a, b] = [Math.min(cut, -s * X), Math.max(cut, -s * X)];
  panel(f.at(0, z - 2.4), a, b, FL, w.top - 0.3, { ...teal, n: 2, side: 0.3, fill: WHITE }); quad(f.at(cut, 0, s * Math.PI / 2), -z, z - 0.05, FL, w.top, 0, WHITE);
  const run = lines(WB).filter(x => x * s >= cut * s - 0.1).sort((p, q) => p - q);
  run.slice(1).forEach((x, i) => balustrade(f, [run[i] + 0.2, z], [x - 0.2, z], FL, { h: 0.5, low: 0.14, c: RED, board: '#6b4a38', gap: 0.9 }));
  balustrade(f, s > 0 ? [X, z - 0.2] : [-X, -z + 0.2], s > 0 ? [X, -z + 0.2] : [-X, z - 0.2], FL, { h: 0.5, low: 0.14, c: RED, board: '#6b4a38', gap: 1.1 });
  for (const x of w.S.s.P) tongue(f, x, w.top + 0.08, z, 0.45, 0.08, { h: 0.2, c: TEAL });
}

// ---- stone works: base of 0.8 m, garden terrace, steps between rounded side stones ----------------------------------
const EX = WX + 5.5 + 1.1, ZB = main.Z + 1.5, gz = 13.6, foot = ground(0, 14.5);
terrace(k, -EX, EX, -main.Z - 1.2, main.Z + 0.7, Y, { bottom: YT, faces: 'sew', cope: 0.2, size: 1.5, row: 0.6, dressed: true, amt: 0.12, deep: 4 });
terrace(k, -main.X - 0.8, main.X + 0.8, main.Z + 0.6, ZB, Y - 0.01, { bottom: YT, faces: 'sew', cope: 0.2, size: 1.8, row: 0.6, dressed: true, amt: 0.12 });
steps(k.at(0, ZB), 3, Y, YT, { cheek: 'slab', tread: 0.34 });
terrace(k, -EX - 0.6, EX + 0.6, -main.Z - 2.4, gz, YT, { bottom: s => (s === 'w' ? 0.8 : -0.9), faces: 'sew', cope: 0.25, size: 1.9, row: 0.6, dressed: true, amt: 0.16, top: '#7f8a55', deep: 5 });
const low = Math.min(foot, YT - 1.3);
const L = steps(k.at(0, gz), 3.4, YT, low, { cheek: 'round', tread: 0.38, hex: '#b9b0a0' });
for (const s of [1, -1]) for (let i = 0; i < 3; i++) { // cloud scrolls in low relief on the outer faces of the side stones
  const f = k.at(s * 2.02, gz + 0.5 + i * 0.55, s * Math.PI / 2), y = YT - 0.42 - i * 0.2;
  loft(f, 0, [[0, y, 0.42, 0.2], [0.05, y, 0.3, 0.12]], '#c9c1b1'); loft(f, 0.16, [[0, y + 0.13, 0.2, 0.14], [0.06, y + 0.13, 0.12, 0.08]], '#c9c1b1');
}
path(k, 0, 2, ZB + 1.7, gz - 0.5, YT + 0.03, { step: 1.1, hex: '#b5ab98' });

// ---- magistrate's hall behind ---------------------------------------------------------------------------------------
Object.assign(C, { timber: '#6b4a34', red: '#7a563c', greenHi: '#8f6d4c', timberDark: '#463124', redDark: '#4d3627' });
const DX = -6, DZ = -29, gy = ground(DX, DZ), YD = gy + 0.75, dk = k.at(DX, DZ);
const wd = { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.42, side: 0.55, top: 0.8, paper: '#8f7d62', leaf: '#5d402c', fill: WHITE }, wl = { t: 'wall', fill: WHITE, rails: [0.4, 0.78], posts: 1 };
const doors = { t: 'door', n: 2, kind: 'straight', foot: 0.3, side: 0.3, top: 0.82, leaf: '#5d402c', paper: '#cbbd9d', fill: WHITE };
const dh = hall(dk, {
  bx: Array(6).fill(2.6), bz: [2.1, 2.3, 2.3, 1.6], y: YD, H: 3.1, B: 0.42, r: 0.2, zone: WHITE, over: 1.6, rise: 3.1, foot: 0.24, colN: 6,
  fill: { w: [wl, wd, wd, { t: 'open' }], e: [{ t: 'open' }, wd, wd, wl], n: [wl, wd, wl, wl, wd, wl] },
  roofing: { lift: 0.5, split: 0.44, rows: 2, lod: 1, double: true, rafters: 1, pitch: 0.55, gable: WHITE },
});
dh.S.s.P.slice(1).forEach((x, i) => { // front aisle: rooms at both ends, open floored hall of two bays between them
  const f = dk.at(0, dh.Z - 1.6), a = x - 2.6;
  if (i < 2 || i > 3) panel(f, a, x, YD + 0.4, dh.top, doors); else panel(f.at(0, -4.4), a, x, YD + 0.4, dh.top, wl);
});
dk.box(-dh.X, dh.X, YD + 0.26, YD + 0.4, -dh.Z + 0.1, dh.Z - 0.15, '#846448', { skip: 'n', low: 0.5 });
for (const x of dh.S.s.P) tongue(dk, x, dh.top + 0.1, dh.Z, 0.55, 0.14, { h: 0.24, c: C.timber });
signboard(dk, 0, dh.top - 0.1, dh.Z + 0.5, { w: 1.9, h: 0.7, n: 3, tilt: 0.18, ground: '#e0d8c6', ink: '#2b2824' });
terrace(dk, -dh.X - 1.2, dh.X + 1.2, -dh.Z - 1.1, dh.Z + 1.3, YD, { bottom: s => (s === 'e' ? -1 : 0) + gy - 0.4, faces: 'sew', cope: 0.2, size: 1.4, row: 0.45, dressed: true, amt: 0.14 });
for (const x of [-2.6, 2.6]) steps(dk.at(x, dh.Z + 1.3), 1.6, YD, gy - 0.2, { cheek: '' });
floor(dk, -1, 1, dh.Z + 1.4, dh.Z + 1.41, YD - 0.3, C.earth);

// ---- crape myrtles in the front garden, an old zelkova beside the hall ----------------------------------------------
for (const [x, z, s] of [[-13, 9.5, 1.2], [13.5, 9.2, 1.1], [-7.5, 11.2, 0.8]]) {
  for (const a of [0.4, 2.5, 4.6]) { const X = x + Math.cos(a) * s, Z = z + Math.sin(a) * s; k.beam([x, YT - 0.1, z], [X * 0.9 + x * 0.1, YT + 2.7 * s, Z * 0.9 + z * 0.1], 0.14, 0.14, '#a08468', { ends: '' }); addBlob(k.b, { x: X, z: Z, y: YT + 3.2 * s, rx: 1.1 * s, ry: 0.8 * s, rz: 1.1 * s, sub: 1, seed: Math.round(x * 7 + a * 10) + 200, shadeHex: '#43552c', midHex: '#6d6a3c', sunHex: '#b26580' }); }
}
addZelkovaTree(k.b, { x: 11, z: -27, y: ground(11, -27), scale: 1.3, seed: 6, detail: 'low' });

await finish(k, {
  id: 'gochang-mujang-gwana', name: '고창 무장현 관아와 읍성', en: 'Government Office and Walled Town of Mujang-hyeon, Gochang', gu: '고창', enGu: 'Gochang', ...at,
  footprint: [[-EX - 0.8, -11], [-16, -11], [-16, -36], [16, -36], [16, -11], [EX + 0.8, -11], [EX + 0.8, gz + 0.2], [2.4, gz + L + 0.3], [-2.4, gz + L + 0.3], [-EX - 0.8, gz + 0.2]],
  coll: [[-EX, EX, -main.Z - 1.2, main.Z + 0.7, Y + 2.8], [DX - dh.X - 1.2, DX + dh.X + 1.2, DZ - dh.Z - 1.1, DZ + dh.Z + 1.3, YD + 3]],
  notes: `Guesthouse and magistrate's hall of the ${KHS('Historic Site 346, 1333503460000')}, which names both buildings inside the walled town of 1417. Guesthouse: main hall of 3 bays between wings of 4 bays, 3 bays deep, stone base of 80 cm, steps carved with tiger and cloud (Encyclopedia of Korean Culture, encykorea.aks.ac.kr, E0003979), plain eaves and gable roof in the middle. Magistrate's hall: 6 by 4 bays, winged brackets, double eaves, hip and gable roof, first built in 1565 (same source, E0003980). Colours, open wings, rounded side stones and garden are read from the official photographs. Estimated: position and heading of both, because no outline is mapped near the official point, their distance of 29 m, all bay widths and heights, doors, trees, and the strokes on the signboards. The town wall, moat and south gate are not modelled.`,
});
