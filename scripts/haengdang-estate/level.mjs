#!/usr/bin/env node
/**
 * The ground of 라체르보 푸르지오 써밋 (redevelopment zone Haengdang 7) in metre patches (HBM1 sections of the height tiles, src/survey-surface.js).
 *   The elevation data under the map is that of the building pit. Road view of Kakao Map (July 2026, looked at only) shows the towers on a level platform: some
 *   3 m above the lane in the north, held by a wall with the mouths of the garage in it, 1 to 2 m above the street in the south west behind boulders, falling to the
 *   park in the east. Cars come in at street level at both gates, ramps of the ring drive lead up. In the middle lies a round court sunk into the platform.
 *   Streets and everything outside the zone stay. estimated: LEVEL, FLOOR, every height and slope.
 *   node scripts/haengdang-estate/level.mjs [--check | --lattice]     then resnap-baked-ground, build-bank-heights --write, build-playgrounds
 *   --lattice prints the finished ground one metre apart for scripts/imun-estates/build.py
 */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { decodeSurfaceTile } from '../../src/streamer.js';
import { coarse } from '../lib/han-meter.mjs';

process.chdir(fileURLToPath(new URL('../..', import.meta.url)));
const TILES = ['5_0', '5_1'], TAG = 0x48424d31, { min, max, hypot, floor, atan2, PI } = Math;
export const LEVEL = 27, FLOOR = 24, NORTH = 24.1, SOUTH = 24.6, BOX = [5050, 850, 5400, 1250];
const LOT = JSON.parse(readFileSync('scripts/lib/seoul-new-estates.json')).lots['10,1'][0];
/** Edge of the platform: x, z, metres that the bank beside the side from here to the next corner runs out (1: a wall) */
export const PLATFORM = [[5181, 950.5, 1], [5257, 950.5, 1], [5266.5, 953.5, 1], [5273, 960, 1], [5276.4, 968, 1], [5277.5, 984, 1], [5286, 986, 12], [5286, 1062, 12], [5284, 1082, 1], [5269.5, 1084, 1], [5268.5, 1096, 1], [5265, 1110.5, 1],
  [5213.2, 1110.5, 1], [5213.2, 1158.8, 3], [5195, 1159.2, 4], [5180, 1155.5, 4], [5168, 1149, 4], [5160, 1140, 6], [5157.5, 1130, 7], [5157.5, 986, 1], [5166, 984, 1], [5166.6, 968, 1], [5170.5, 958, 1]];
/** Court: middle and radius, and the side that the winding walk cuts off */
export const COURT = { x: 5217.6, z: 1060.5, r: 22.5 };
const ring = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * PI / 180; return [COURT.x + COURT.r * Math.cos(t), COURT.z + COURT.r * Math.sin(t)]; });
export const MAIN = [...ring(-5.1, -211, 48), [5203, 1068.8], [5208, 1070.8], [5213, 1070.8], [5218, 1068.8], [5223, 1065], [5228.8, 1060.8], [5233.4, 1058.8]];
export const LENS = [...ring(12, 96, 18), [5222, 1078.3], [5229.7, 1070], [5234.7, 1066.7]];
/** Way down along the wall of the court: angles in degrees at the foot and at the head, radius of its middle, half its width */
export const DOWN = { foot: -95, head: -16, r: 19.6, half: 1.8 };
// ways between two levels: x, z, height; half width 3.3 m
const RAMPS = [[[5190, 943.5, 24.1], [5181, 943.5, 24.2], [5172, 947, 24.9], [5166, 954, 25.6], [5162.5, 964, 26.3], [5161.5, 974, 27], [5161.5, 990, 27]], [[5250, 944, 24.1], [5260, 945.5, 24.2], [5269, 950, 24.9], [5275.5, 957, 25.7], [5279.8, 966, 26.5], [5281.5, 974, 27], [5281.5, 990, 27]],
  [[5281, 1072, 27], [5279, 1084, 26.6], [5274, 1096, 25.9], [5267.5, 1108, 25.1], [5260, 1117, 24.6], [5250, 1121, 24.6]]];
const FLATS = [[NORTH, [5170, 939, 5194.5, 935, 5194.5, 920, 5252, 918, 5253, 937, 5264, 942, 5257, 949.3, 5181, 949.3]], [SOUTH, [5214.4, 1111.7, 5262, 1111.7, 5261, 1120, 5254, 1146, 5246, 1164, 5238, 1172, 5214.4, 1170]]];
const clamp = (v, a, b) => max(a, min(b, v)), flat = P => P.flatMap(p => [p[0], p[1]]);
const inside = (x, z, P) => { let hit = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit; return hit; };
const side = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return [hypot(x - ax - dx * t, z - az - dz * t), t]; };
const gap = (x, z, P) => { let d = Infinity; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length; d = min(d, side(x, z, P[i], P[i + 1], P[j], P[j + 1])[0]); } return d; };
const PF = flat(PLATFORM), MF = flat(MAIN), LF = flat(LENS);

/** New height at a point, given the old one */
export function height(x, z, was) {
  if (!inside(x, z, LOT)) return was;
  let y = was;
  for (const [h, P] of FLATS) y = h + (y - h) * (inside(x, z, P) ? 0 : min(1, gap(x, z, P) / 4));
  const up = inside(x, z, PF);
  if (up) y = LEVEL;
  else { let f = 0; PLATFORM.forEach(([ax, az, run], i) => { const [bx, bz] = PLATFORM[(i + 1) % PLATFORM.length]; f = max(f, 1 - side(x, z, ax, az, bx, bz)[0] / run); }); y += (LEVEL - y) * f; }
  for (const R of RAMPS) {
    let best = [Infinity, 0]; for (let i = 0; i + 1 < R.length; i++) { const [d, t] = side(x, z, R[i][0], R[i][1], R[i + 1][0], R[i + 1][1]); if (d < best[0]) best = [d, R[i][2] + (R[i + 1][2] - R[i][2]) * t]; }
    const [d, h] = best; y = h + (y - h) * clamp((d - 3.3) / (up || z > 1090 ? 1 : 4), 0, 1);
  }
  if (inside(x, z, MF)) {
    const a = atan2(z - COURT.z, x - COURT.x) * 180 / PI, r = hypot(x - COURT.x, z - COURT.z), low = gap(x, z, MF) < .6 ? LEVEL : FLOOR; y = low; // one step: the broad wall of the court stands over it
    if (a > DOWN.foot - 8 && a < 12) { const h = FLOOR + (LEVEL - FLOOR) * clamp((a - DOWN.foot) / (DOWN.head - DOWN.foot), 0, 1), d = r - DOWN.r; if (d > -DOWN.half - 1) y = d > -DOWN.half - .5 ? max(h, low) : low; }
  } else if (inside(x, z, LF)) y = LEVEL - .32 * min(4, gap(x, z, LF));
  return y;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const old = {}, raw = {}, check = process.argv.includes('--check'), lattice = process.argv.includes('--lattice');
  for (const k of TILES) {
    const b = readFileSync(`public/chunks/height_${k}.bin`), n = b.readUInt16LE(12), end = 16 + n * n * 3;
    assert.ok(b.length === end || b.readUInt32BE(end) === TAG, 'another survey lies in this tile'); raw[k] = new Uint8Array(b.subarray(0, end)); old[k] = decodeSurfaceTile(raw[k]);
  }
  const tileOf = (x, z) => floor(x / 1000) + '_' + floor(z / 1000), base = (x, z) => coarse(old[tileOf(x, z)], x, z);
  const [x0, z0, x1, z1] = BOX, parts = { '5_0': [], '5_1': [] }, all = [], W = x1 - x0 + 1; let most = 0;
  for (let ix = x0 / 50; ix < x1 / 50; ix++) for (let iz = z0 / 50; iz < z1 / 50; iz++) {
    const h = new Int16Array(2601); let touched = false;
    for (let j = 0; j < 51; j++) for (let i = 0; i < 51; i++) {
      const x = ix * 50 + i, z = iz * 50 + j, was = base(x - (i === 50 ? 1e-6 : 0), z - (j === 50 ? 1e-6 : 0)), y = height(x, z, was);
      if (Math.abs(y - was) > .004) { touched = true; most = max(most, Math.abs(y - was)); } h[j * 51 + i] = Math.round(y * 100); all[(z - z0) * W + x - x0] = h[j * 51 + i];
    }
    if (touched) parts[tileOf(ix * 50 + 1, iz * 50 + 1)].push([ix, iz, h]);
  }
  if (lattice) console.log(JSON.stringify({ box: BOX, h: all }));
  else {
    let open = 0;
    for (const k of TILES) {
      const list = parts[k], size = 5206 + 652, out = Buffer.alloc(raw[k].length + 6 + list.length * size); out.set(raw[k]); let o = raw[k].length; out.writeUInt32BE(TAG, o); out.writeUInt16LE(list.length, o + 4); o += 6;
      for (const [ix, iz, h] of list) { out.writeInt16LE(ix, o); out.writeInt16LE(iz, o + 2); o += 4; for (let j = 0; j < 2601; j++) { const v = h[j] - (j ? h[j % 51 ? j - 1 : j - 51] : 0); out[o + j] = v; out[o + j + 2601] = v >> 8; } o += 5202 + 652; }
      assert.equal(decodeSurfaceTile(new Uint8Array(out)).fine.size, list.length);
      const file = `public/chunks/height_${k}.bin`; if (!readFileSync(file).equals(out)) { open++; if (!check) writeFileSync(file, out); }
      console.log(`[haengdang-estate] height_${k}: ${list.length} patches, ${out.length} bytes`);
    }
    console.log(`[haengdang-estate] largest change ${most.toFixed(2)} m, ${open} tiles ${check ? 'differ' : 'written'}`); if (check && open) process.exit(1);
  }
}
