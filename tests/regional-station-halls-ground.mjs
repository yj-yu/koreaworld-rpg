// [BLDG-C] gpu-a shots-1215-b Yeosu Expo (ex0 90 deg, 34.7530,127.7460): a dark board floated in the sky. It was the station-halls
// board and canopy, built while heightAt still gave the coarse terrain (about 22.5 m there, the near ground is 5 m) and not rebuilt
// until a 250 m move. The module now samples the ground it used (front edge point and hall centre) every PROBE_MS and rebuilds on a
// change over PROBE_DY m.
//  1. groundMoved: true only past PROBE_DY, a non-finite height counts as 0 (as the build's H does)
//  2. buildHalls 여수엑스포 returns its probes (front point and centre) with the heights it used
//  3. createStationHalls with the ground going 22.5 m -> 5 m: the board is first over 22.5 m; once the probe interval passes, the
//     update rebuilds and the board sits on the canopy over the real ground (5 + CAN_Y + 0.7 .. 5 + CAN_Y + 2.3 m), and the canopy
//     columns stand on it; with the ground unchanged no further rebuild happens
// Run: node tests/regional-station-halls-ground.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';

const J = JSON.parse(fs.readFileSync('public/props-ext/station-halls.json', 'utf8'));
const SH = await import('../public/props-ext/station-halls.js');
const row = J.s.find(r => r[0] === '여수엑스포');
assert.ok(row, '여수엑스포 hall in station-halls.json');
const [, cx, cz] = row;

// 1)
{
  assert.equal(SH.groundMoved([[0, 0, 5]], () => 5.4), false, 'within PROBE_DY');
  assert.equal(SH.groundMoved([[0, 0, 5]], () => 5 + SH.PROBE_DY + 0.1), true, 'past PROBE_DY');
  assert.equal(SH.groundMoved([[0, 0, 0]], () => NaN), false, 'NaN counts as 0, as in the build');
  assert.equal(SH.groundMoved([[0, 0, 22.5]], () => NaN), true, 'NaN after a real height is a change');
  assert.equal(SH.groundMoved([], () => 1), false);
  console.log('[PASS] 1. groundMoved: PROBE_DY threshold, non-finite as 0');
}

// board vertices: C_BOARD colour (0.10, 0.17, 0.30); the station board stands on the canopy (ground + CAN_Y + 0.7 .. + 2.3), the taxi
//   rank board is ground + 2.5 .. 3.1: split at ground + 4
const boardYs = (P, C) => { const ys = []; for (let i = 0; i < P.length / 3; i++) if (Math.abs(C[3 * i] - 0.10) < 0.01 && Math.abs(C[3 * i + 2] - 0.30) < 0.01 && Math.hypot(P[3 * i] - cx, P[3 * i + 2] - cz) < 80) ys.push(P[3 * i + 1]); return ys; };
// 2)
{
  const b = SH.buildHalls(THREE, [row], cx, cz, () => 7);
  assert.equal(b.probes.length, 2, 'front point and centre');
  assert.ok(b.probes.every(p => p[2] === 7), 'probes carry the heights the build used');
  assert.ok(Math.hypot(b.probes[1][0] - cx, b.probes[1][1] - cz) < 1e-6, 'second probe at the hall centre');
  const ys = boardYs(b.P, b.C), st = ys.filter(y => y > 7 + 4), tx = ys.filter(y => y <= 7 + 4);
  assert.ok(st.length && Math.min(...st) >= 7 + SH.CAN_Y + 0.69 && Math.max(...st) <= 7 + SH.CAN_Y + 2.31, `station board over the canopy at ground 7: ${Math.min(...st)}..${Math.max(...st)}`);
  assert.ok(tx.every(y => y >= 7 + 2.49 && y <= 7 + 3.11), 'taxi rank board 2.5 to 3.1 m over the ground');
  console.log('[PASS] 2. buildHalls 여수엑스포: probes at the front point and centre, board over the canopy');
}

// 3)
{
  let t = 0, ground = 22.5, builds = 0;
  const perf = globalThis.performance, origFetch = globalThis.fetch, origWin = globalThis.window, intervals = [];
  Object.defineProperty(globalThis, 'performance', { value: { now: () => t }, configurable: true, writable: true });
  globalThis.window = { __game: { streamer: { collider: { extra: [], addExtra(l) { this.extra.push(...l); } } } } };
  const origSI = globalThis.setInterval;
  globalThis.setInterval = (f, ms) => { intervals.push(f); return 0; };
  globalThis.fetch = async u => { const s = String(u); if (s.endsWith('station-halls.json')) return { json: async () => J }; return { json: async () => ({ heroLandmarks: [] }) }; };
  const scene = { kids: [], add(m) { this.kids.push(m); builds++; } };
  try {
    const api = SH.createStationHalls({ THREE }, scene, () => ground);
    for (let i = 0; i < 20 && builds === 0; i++) { await new Promise(r => setTimeout(r, 5)); api.update(cx, cz); }
    assert.equal(builds, 1, 'first build');
    const yA = boardYs(api.mesh.geometry.attributes.position.array, api.mesh.geometry.attributes.color.array);
    assert.ok(Math.min(...yA.filter(y => y > 22.5 + 4)) >= 22.5 + SH.CAN_Y && yA.every(y => y >= 22.5 + 2.49), `first boards over the coarse ground: ${Math.min(...yA).toFixed(1)}`);
    ground = 5;
    t += 100; api.update(cx, cz);
    assert.equal(builds, 1, 'no rebuild before the probe interval');
    t += SH.PROBE_MS + 1; api.update(cx, cz);
    assert.equal(builds, 2, 'rebuilt once the ground moved');
    const yB = boardYs(api.mesh.geometry.attributes.position.array, api.mesh.geometry.attributes.color.array);
    const sB = yB.filter(y => y > 5 + 4), lo = Math.min(...sB), hi = Math.max(...sB);
    assert.ok(yB.filter(y => y <= 5 + 4).every(y => y >= 5 + 2.49 && y <= 5 + 3.11), 'taxi rank board on the real ground');
    assert.ok(lo >= 5 + SH.CAN_Y + 0.69 && hi <= 5 + SH.CAN_Y + 2.31, `board on the canopy over the real ground: ${lo.toFixed(2)}..${hi.toFixed(2)}`);
    // canopy (C_CAN 0.86) at ground + CAN_Y .. + 0.6 (it stood at the coarse 22.5 m before)
    const P = api.mesh.geometry.attributes.position.array, Cc = api.mesh.geometry.attributes.color.array, cy = [];
    for (let i = 0; i < P.length / 3; i++) if (Math.abs(Cc[3 * i] - 0.86) < 0.005 && Math.abs(Cc[3 * i + 2] - 0.84) < 0.005 && Math.hypot(P[3 * i] - cx, P[3 * i + 2] - cz) < 80) cy.push(P[3 * i + 1]);
    assert.ok(cy.length && Math.min(...cy) >= 5 + SH.CAN_Y - 0.01 && Math.max(...cy) <= 5 + SH.CAN_Y + 0.61, `canopy over the real ground: ${Math.min(...cy)}..${Math.max(...cy)}`);
    t += SH.PROBE_MS + 1; api.update(cx, cz); t += SH.PROBE_MS + 1; api.update(cx, cz);
    assert.equal(builds, 2, 'steady ground: no further rebuild');
    assert.equal(window.__game.streamer.collider.extra.length, api.mesh ? window.__game.streamer.collider.extra.length : 0);
    api.dispose();
    console.log(`[PASS] 3. ground 22.5 m -> 5 m: rebuilt after ${SH.PROBE_MS} ms, board ${lo.toFixed(1)}..${hi.toFixed(1)} m (was ${Math.min(...yA).toFixed(1)}), no rebuild on steady ground`);
  } finally {
    Object.defineProperty(globalThis, 'performance', { value: perf, configurable: true, writable: true });
    globalThis.fetch = origFetch; globalThis.setInterval = origSI; if (origWin === undefined) delete globalThis.window; else globalThis.window = origWin;
  }
}
console.log('=== REGIONAL STATION HALLS GROUND TESTS PASSED ===');
