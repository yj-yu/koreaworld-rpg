// [BLDG-A] V73 shot spots in a parking lot and next to a tree trunk (public/app-ext/shot.js shot; gpu-a shots-1214-l): Cheongju
// 36.63502,127.48869 has no road within the 20 m snap, so the camera stood in a block yard lot among stalls (3.6 m) and yard trees (2.5 m);
// Chuncheon 37.87925,127.7299 stood next to a tree trunk. Trunks have no collider, so shotBlocked never saw them, and the trees and stalls
// are placed while the shot settles. Now after settling: a trunk of the streamer tree pools (trunk material) within SHOT_TRUNK m or a
// handed-over parking stall (scene.userData.aptStalls) within SHOT_STALL m moves the eye: on a stall to the nearest road within 60 m if it
// is clear, else rings of 2 m out to 30 m. On the real worker-built regional chunks and block yards at both spots (harness of
// tests/regional-block-yards.mjs, copied), with shotTrunk, shotLot, shotBlocked and the move-out search taken from the source:
//  1. Cheongju: no class 1 to 5 road within 20 m; the spot counts as on a stall (1.6 m; the nearest yard trunk is 2.5 m away)
//  2. the move-out goes to the nearest road (within 60 m): 2+ m from every yard trunk, 3+ m from every stall, not in a building
//  3. Chuncheon: a trunk 1 m from the snapped spot (the gpu-a view) moves the eye 2+ m from it, off stalls and out of buildings, within
//     30 m; with no trunk there the spot stays (no stall within 3 m)
// Run: node tests/shot-lot-trunk.mjs
import assert from 'node:assert/strict';
import { shotYards, minD, minS } from './helpers/shot-yards.mjs';
import { SHOT_TRUNK, SHOT_STALL } from '../public/app-ext/shot.js';

const { res, ctxFor, near5 } = await shotYards([['cheongju', 36.63502, 127.48869], ['chuncheon', 37.87925, 127.7299]]);
// 1) and 2) Cheongju
{
  const r = res.cheongju, C = ctxFor(r), road20 = near5(r.roads, r.X, r.Z, 20);
  console.log(`[info] Cheongju: ${r.trunks.length} yard trunks, ${r.nStalls} stalls; nearest trunk ${minD(r.trunks, r.X, r.Z).toFixed(2)} m, stall ${minS(r.stalls, r.X, r.Z).toFixed(2)} m; road within 20 m ${!!road20}`);
  assert.ok(!road20, 'no road within the 20 m snap');
  assert.ok(C.shotLot(r.X, r.Z), 'the spot counts as on a stall');
  console.log('[PASS] 1. Cheongju: on a yard stall (yard trunk 2.5 m away), no road to snap to');
  const f = C.search(r.X, r.Z), road60 = near5(r.roads, r.X, r.Z, 60);
  assert.ok(f, 'a free spot');
  const dT = minD(r.trunks, f.x, f.z), dS = minS(r.stalls, f.x, f.z), mv = Math.hypot(f.x - r.X, f.z - r.Z);
  console.log(`[info] Cheongju moved ${mv.toFixed(1)} m (nearest road ${road60 ? Math.hypot(road60.x - r.X, road60.z - r.Z).toFixed(1) : 'none'} m): trunk ${dT.toFixed(2)} m, stall ${dS.toFixed(2)} m, blocked ${C.shotBlocked(f.x, f.z, 2.2)}`);
  assert.ok(road60 && Math.hypot(f.x - road60.x, f.z - road60.z) < 0.01, 'moved to the nearest road');
  assert.ok(dT >= SHOT_TRUNK && dS >= SHOT_STALL && !C.shotBlocked(f.x, f.z, 2.2), 'clear of trunks, stalls and walls');
  console.log(`[PASS] 2. Cheongju: moved ${mv.toFixed(1)} m onto the nearest road, ${dT.toFixed(1)} m from a trunk, ${dS.toFixed(1)} m from a stall`);
}
// 3) Chuncheon
{
  const r = res.chuncheon, s = near5(r.roads, r.X, r.Z, 20), x = s.x, z = s.z, C0 = ctxFor(r);
  console.log(`[info] Chuncheon snapped spot ${x.toFixed(1)},${z.toFixed(1)}: ${r.trunks.length} yard trunks (nearest ${minD(r.trunks, x, z).toFixed(1)} m), stall ${minS(r.stalls, x, z).toFixed(1)} m`);
  assert.ok(!C0.shotTrunk(x, z) && !C0.shotLot(x, z), 'with no trunk near, the spot stays');
  const T = [x + 0.6, z + 0.8], C = ctxFor(r, [T]);
  assert.ok(C.shotTrunk(x, z), 'a trunk 1 m away counts');
  const f = C.search(x, z); assert.ok(f, 'a free spot');
  const d = Math.hypot(f.x - T[0], f.z - T[1]), mv = Math.hypot(f.x - x, f.z - z);
  console.log(`[info] Chuncheon moved ${mv.toFixed(1)} m: trunk ${d.toFixed(2)} m, stall ${minS(r.stalls, f.x, f.z).toFixed(1)} m, blocked ${C.shotBlocked(f.x, f.z, 2.2)}`);
  assert.ok(d >= SHOT_TRUNK && mv <= 30 && !C.shotLot(f.x, f.z) && !C.shotBlocked(f.x, f.z, 2.2), 'moved off the trunk, not onto a stall or into a wall');
  console.log(`[PASS] 3. Chuncheon: a trunk 1 m away moves the eye ${mv.toFixed(1)} m, ${d.toFixed(1)} m from it`);
}
console.log('=== SHOT LOT TRUNK TESTS PASSED ===');
process.exit(0);
