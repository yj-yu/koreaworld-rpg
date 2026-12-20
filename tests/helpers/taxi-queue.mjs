import { sampled } from './coverage.mjs';
import assert from 'node:assert/strict';
import * as THREE from 'three';

export const STATIONS = [['busan', 35.11702, 129.04134], ['dongdaegu', 35.88047, 128.62825], ['daejeon', 36.33377, 127.43212], ['gwangju-songjeong', 35.13815, 126.79279]];

// Observe the same slot snapshots as the boarding test. A queue measurement
// finishes after two observed shifts on PRs and nightly or three in a full run.
const shifts = sampled ? 2 : 3;
export function observeQueue(taxiIM, trafficMeta, slotPos) {
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), C = new THREE.Color();
  // generic livery: every drawn rank taxi colour is one of the plain taxi body colours, the agentSpec taxi colours or the per-city
  // traffic-meta taxiPal (scripts/patches/taxi-colours.mjs; no marks), linear as setHex stores them
  const pal = [...trafficMeta.agentSpec.find(r => r[0] === 'taxi')[6], ...Object.values(trafficMeta.taxiPal || {}).flat()].map(h => new THREE.Color().setHex(h));
  let offPal = 0, drawn = 0;
  for (let i = taxiIM.pk0; i < taxiIM.count; i++) { taxiIM.getMatrixAt(i, M); V.setFromMatrixPosition(M); if (V.y < -9000) continue; drawn++; taxiIM.getColorAt(i, C); if (!pal.some(p => Math.abs(p.r - C.r) + Math.abs(p.g - C.g) + Math.abs(p.b - C.b) < 0.02)) offPal++; }
  const checks = [], pend = [];
  function step(k, before, gone) {
    if (checks.length >= shifts) return;
    if (gone >= 0) {
      const now = slotPos();
      const h = before[gone], mem = [];
      for (let i = 0; i < now.length; i++) if (i !== gone && now[i][1] > -9000 && Math.hypot(now[i][0] - h[0], now[i][2] - h[2]) < 45) mem.push([i, now[i][0], now[i][2]]);
      pend.push({ k: k + 150, h, mem });
    }
    for (const p of pend.filter(p => p.k === k)) {
      const now = slotPos(), mv = p.mem.map(([i, x, z]) => Math.hypot(now[i][0] - x, now[i][2] - z));
      const atHead = Math.min(...p.mem.map(([i]) => Math.hypot(now[i][0] - p.h[0], now[i][2] - p.h[2])), Infinity);
      checks.push({ atHead, moved: mv.filter(d => d >= 4 && d <= 8).length, far: mv.filter(d => d > 8).length, n: mv.length });
    }
  }
  function verify(T) {
    console.log(`[info] ${JSON.stringify(T.stats().taxiRanks)}; ${drawn} rank taxis drawn, ${offPal} off the taxi palette; departures checked ${checks.length}: ${checks.map(c => `head spot ${c.atHead.toFixed(1)} m, ${c.moved} of ${c.n} moved one place, ${c.far} further`).join(' | ')}`);
    assert.equal(offPal, 0, 'rank taxis keep the generic taxi palette');
    assert.ok(checks.length >= (sampled ? shifts : 1), 'too few observed queue shifts');
    const good = checks.filter(c => c.atHead < 1.5 && c.moved >= 1 && c.far === 0);
    assert.ok(good.length >= 1 && good.length >= checks.length - 1, `the queue moves up after a departure (${good.length} of ${checks.length})`);
    console.log(`[result] ${good.length} of ${checks.length} departures: next taxi at the head spot ${Math.max(...good.map(c => c.atHead)).toFixed(1)} m, ${good.reduce((s, c) => s + c.moved, 0)} taxis moved one place`);
  }
  return {step, verify, done: () => checks.length >= shifts};
}
