import { block, tube, lathe, PAINT, STEEL, DECK } from './boat-geometry.js';
import { part, rect, seats, partition, solidBlock, ROOM, GLOSS, TUBE } from './boat-cabin.js';

// Class references, not deck plans: wide seating on Korea Pride
// https://www.kefship.com/m/sub03/0303.php and El Dorado Express
// https://www.daezer.com/departure/departure-charge.html, stacked berths
// on Queen Jenuvia https://www.seaferry.co.kr/bbs/board.php?bo_table=b503.
// All measurements, layouts and colours are estimates within the existing
// 46 m hull. Keep its gangways, stairs, passage widths and port clearances.
const vessels = new Map([
  ['baengnyeong', { room: 'wide', band: [0.04, 0.12, 0.31], trim: [0.94, 0.53, 0.06], cloth: [0.23, 0.11, 0.08], pitch: 1.55 }],
  ['ulleung', { room: 'wide', band: [0.03, 0.13, 0.24], trim: [0.81, 0.14, 0.03], cloth: [0.1, 0.19, 0.3], pitch: 1.32 }],
  ['jeju', { room: 'bunks', band: [0.04, 0.09, 0.24], trim: [0.69, 0.06, 0.03], cloth: [0.12, 0.24, 0.32] }],
  ['ulleung2', { room: 'bunks', band: [0.04, 0.21, 0.36], trim: [0.97, 0.45, 0.03], cloth: [0.45, 0.22, 0.1] }],
  ['jangbong', { room: 'floor', band: [0.06, 0.23, 0.43], trim: [0.06, 0.39, 0.62], cloth: [0.06, 0.27, 0.36] }],
  ['yeondo', { room: 'floor', band: [0.06, 0.22, 0.19], trim: [0.95, 0.32, 0.04], cloth: [0.12, 0.28, 0.22] }],
  ['jawol', { room: 'saloon', band: [0.08, 0.16, 0.31], trim: [0.04, 0.52, 0.59], cloth: [0.13, 0.28, 0.4] }],
]);
export const vesselFor = id => vessels.get(id);
const steel = [0.52, 0.57, 0.58], cream = [0.9, 0.88, 0.81], black = [0.025, 0.034, 0.04];

export function bridgeControls(G) {
  const hub = [0, 9.32, 8.99];
  const rim = a => [0.26 * Math.cos(a), hub[1] + 0.25 * Math.sin(a), hub[2] + 0.06 * Math.sin(a)];
  tube(G, [hub, [0, 9.18, 9.32]], 0.046, steel, STEEL, 8);
  lathe(G, hub, [[0.055, -0.045], [0.083, -0.025], [0.083, 0.036]], black, GLOSS, { axis: 'z', n: 10 });
  tube(G, Array.from({ length: 25 }, (_, i) => rim(i * Math.PI / 12)), 0.021, black, GLOSS);
  for (let i = 0; i < 3; i++) tube(G, [hub, rim(i * Math.PI * 2 / 3 - Math.PI / 2)], 0.018, steel, STEEL);
  tube(G, [rim(1.45), rim(1.69)], 0.023, [1, 0.67, 0.08], GLOSS);
  for (const x of [0.59, 0.72]) {
    block(G, x, 9.21, 9.29, 0.1, 0.07, 0.29, steel, STEEL);
    tube(G, [[x, 9.27, 9.29], [x, 9.49, 9.23]], 0.017, black, GLOSS);
    block(G, x, 9.46, 9.23, 0.11, 0.065, 0.08, [0.68, 0.08, 0.045], GLOSS);
  }
  // Range rings, heading line and echoes on the radar to port.
  for (const r of [0.07, 0.14]) {
    const ring = Array.from({ length: 17 }, (_, i) => [-1.7 + r * Math.cos(i * Math.PI / 8), 9.455 + r * Math.sin(i * Math.PI / 8), 9.548]);
    tube(G, ring, 0.003, [0.33, 0.84, 0.45], TUBE);
  }
  tube(G, [[-1.7, 9.455, 9.544], [-1.65, 9.59, 9.544]], 0.005, cream, TUBE);
  for (const [x, y] of [[-1.79, 9.49], [-1.63, 9.4], [-1.71, 9.53]]) block(G, x, y, 9.54, 0.024, 0.012, 0.008, [1, 0.9, 0.22], TUBE);
}

// Outside fittings stay within the current solid boundaries or above headroom.
export function fittings(G, S, v) {
  if (v.room === 'floor') {
    // Stowed vehicle apron between the two staircases, with paired lift rods.
    solidBlock(G, S, 0, 3.0, -22.55, 4.7, 2.42, 0.16, steel, STEEL);
    for (let i = -5; i <= 5; i++) block(G, i * 0.43, 3.05, -22.68, 0.08, 2.35, 0.16, v.band, PAINT);
    for (const s of [-1, 1]) {
      block(G, s * 2.26, 3, -22.55, 0.16, 2.55, 0.31, v.trim, PAINT);
      tube(G, [[s * 2.29, 3.06, -21.83], [s * 2.29, 5.18, -22.44]], 0.06, steel, STEEL);
    }
  } else if (v.room === 'bunks') {
    // Aft sunshade on the promenade, clear of both outside companionways.
    for (const s of [-1, 1]) for (const z of [-16.5, -13.8]) {
      const x = s * 4.06;
      solidBlock(G, S, x, 5.83, z, 0.09, 2.34, 0.09, cream, PAINT);
    }
    S.push(part(rect(-4.2, 4.2, -16.775, -13.525), 8.17, 8.25));
    block(G, 0, 8.17, -15.15, 8.4, 0.08, 3.25, cream, DECK);
    for (const s of [-1, 1]) block(G, s * 4.19, 8.01, -15.15, 0.06, 0.22, 3.25, v.trim, PAINT);
  } else {
    for (const s of [-1, 1]) {
      // Raked bridge brow and side flash under the lower saloon windows.
      tube(G, [[s * 3.96, 10.43, 7.5], [s * 3.96, 10.43, 9.81], [s * 2.7, 10.43, 11.16], [0, 10.43, 11.16]], 0.08, v.band, PAINT);
      tube(G, [[s * 4.56, 3.68, -15.9], [s * 4.56, 3.68, -9.3], [s * 4.56, 3.46, -7.6]], 0.074, v.trim, PAINT);
    }
  }
}

export function upperRoom(G, S, v, s, y) {
  if (!v || v.room === 'floor') return false;
  if (v.room === 'bunks') {
    // Two cubicles opening onto a through aisle, paired bunks at each end.
    for (const z of [-9.91, -6.45, -2.99]) partition(G, S, s * 0.81, z, s * 3.82, z, y, 8.03);
    for (const z of [-8.18, -4.72]) {
      partition(G, S, s * 0.81, z - 1.73, s * 0.81, z + 1.73, y, 8.03, { gap: [1.18, 2.28] });
      for (const d of [-1, 1]) {
        const a = z + d * 1.23;
        block(G, s * 2.73, y, a, 2, 0.36, 0.86, v.band, ROOM);
        const x = s * 2.73;
        S.push(part(rect(x - 1, x + 1, a - 0.43, a + 0.43), y, y + 1.68, { in: true }));
        for (const h of [y + 0.36, y + 1.29]) {
          block(G, s * 2.73, h, a, 2, 0.13, 0.86, cream, ROOM);
          block(G, s * 3.48, h + 0.13, a, 0.36, 0.08, 0.56, cream, ROOM);
          block(G, s * 2.29, h + 0.13, a, 1.08, 0.05, 0.84, v.cloth, ROOM);
        }
        for (const post of [1.78, 3.66]) block(G, s * post, y, a - d * 0.4, 0.05, 1.68, 0.05, steel, STEEL);
        block(G, s * 3.05, y + 1.62, a - d * 0.4, 1.23, 0.06, 0.05, steel, STEEL);
        for (let i = 0; i < 4; i++) block(G, s * 1.78, y + 0.35 * (i + 1), a, 0.06, 0.034, 0.8, steel, STEEL);
      }
    }
  } else {
    const wide = v.room === 'wide';
    for (let z = -9.36; z < -3.12; z += v.pitch ?? 1.05) {
      seats(G, S, s * 2.51, y, z, wide ? 2 : 4, 1, { pitch: wide ? 0.82 : 0.56, col: v.cloth });
      if (wide) {
        for (const x of [2.1, 2.92]) solidBlock(G, S, s * x, y, z + 0.47, 0.59, 0.32, 0.35, v.cloth);
      }
    }
  }
  return true;
}
