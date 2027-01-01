// Ponds of the palaces: soil under water, level banks, islands and bridges a person can walk over, stone and earth that look the right way
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';
import { PONDS, STEP, deck, inside, soil, world } from '../public/palaces/pond-plan.js';
import { createPonds, ears, strip } from '../public/palaces/ponds.js';

const { lm } = await loadLandmarks(new ChunkCollider(), m => PONDS.some(p => p.land === m.id), heightAt);
const foot = (x, z) => Math.max(heightAt(x, z), lm.platformAt(x, z)), area = l => Math.abs(l.reduce((t, [x, z], i) => { const [p, q] = l.at(i - 1); return t + p * z - x * q; }, 0) / 2);
// The decks reach a little over the bank
const onBridge = (p, x, z) => p.bridges.some(b => { const [ax, az] = world(p, b.a), [bx, bz] = world(p, b.b), l = Math.hypot(bx - ax, bz - az); return Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / l < b.w / 2 + .1; });
for (const p of PONDS) {
  const { pts, rim, dry, wet } = soil(p);
  for (const [x, z, h] of wet) assert.ok(Math.abs(heightAt(x, z) - h) < .06, `${p.id}: the soil at ${x}, ${z} differs from the plan, run paint-palace-grounds`);
  for (const q of dry) assert.ok(Math.abs(heightAt(...q) - p.bank) < .06, `${p.id}: edge of the soil at ${q}`);
  // Nowhere inside the bank does soil show above the water, and all round it a person stands on level ground
  const X = rim.map(q => q[0]), Z = rim.map(q => q[1]);
  for (let x = Math.min(...X) + .3; x < Math.max(...X); x += 1.7) for (let z = Math.min(...Z) + .3; z < Math.max(...Z); z += 1.7) {
    if (!inside(rim, x, z)) continue;
    if (inside(pts, x, z)) assert.ok(heightAt(x, z) < p.water, `${p.id}: soil above the water at ${x}, ${z}`);
    else if (!onBridge(p, x, z)) assert.ok(Math.abs(foot(x, z) - p.bank) < .1, `${p.id}: ${foot(x, z).toFixed(2)} on the bank at ${x}, ${z}`);
  }
  const out = strip(rim, pts), all = [...rim, ...pts];
  let sum = 0; for (let i = 0; i < out.length; i += 3) sum += area([all[out[i]], all[out[i + 1]], all[out[i + 2]]]);
  assert.ok(Math.abs(sum - area(rim) + area(pts)) < .1, `${p.id}: holes or doubles in the earth, ${sum} m2`);
  // The water of a bent pond covers it once, without a hole, and looks up
  if (p.bent) {
    const cut = ears(pts); let water = 0;
    for (let i = 0; i < cut.length; i += 3) {
      const [a, b, c] = cut.slice(i, i + 3).map(k => pts[k]), up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
      assert.ok(up > 0 && inside(pts, (a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3), `${p.id}: water that looks down or lies on the bank`); water += up / 2;
    }
    assert.ok(Math.abs(water - area(pts)) < .1 && cut.length === (pts.length - 2) * 3, `${p.id}: holes or doubles in the water, ${water} m2`);
  }
  // Over each bridge from the bank to the island without a step higher than a stair
  for (const b of p.bridges) {
    const [ax, az] = world(p, b.a), [bx, bz] = world(p, b.b), l = Math.hypot(bx - ax, bz - az);
    let last = null;
    for (let s = l + 3; s > -1.5; s -= .1) {
      const t = s / l, y = foot(ax + (bx - ax) * t, az + (bz - az) * t);
      if (last !== null) assert.ok(Math.abs(y - last) < .3, `${p.id}: a step of ${(y - last).toFixed(2)} at ${s.toFixed(1)} m of a bridge`);
      if (t > .02 && t < .98) assert.ok(Math.abs(y - deck(p, b, t)) < .12, `${p.id}: feet ${y.toFixed(2)} on a deck of ${deck(p, b, t).toFixed(2)}`);
      last = y;
    }
  }
}

// Stone and earth: weight, and every face looks the way it is lit
const pen = new Proxy({}, { get: () => () => {}, set: () => true });
globalThis.document ??= {}; document.createElement = () => ({ getContext: () => pen });
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Vector3(), count = {};
for (const land of ['palace-gyeongbokgung', 'palace-huwon', 'palace-changgyeonggung', 'palace-jongmyo', 'palace-deoksugung']) for (const { name, geometry: { index: I, attributes: { position: P, normal: N } } } of createPonds(THREE, new THREE.Scene(), PONDS.filter(p => p.land === land)).group.children) {
  count[land + ' ' + name] = I.count / 3;
  for (let i = 0; i < I.count; i += 3) { A.fromBufferAttribute(P, I.getX(i)); B.fromBufferAttribute(P, I.getX(i + 1)).sub(A); C.fromBufferAttribute(P, I.getX(i + 2)).sub(A); assert.ok(B.cross(C).dot(M.fromBufferAttribute(N, I.getX(i))) > 0, `${name}: face ${i / 3} is turned`); }
}
for (const [name, n] of Object.entries(count)) assert.ok(n < (/earth/.test(name) ? 250 : 15000), JSON.stringify(count));
const { fence } = createPonds(THREE, new THREE.Scene(), PONDS);
// No rail stands across a bridge
for (const p of PONDS) for (const b of p.bridges) for (let t = 0; t <= 1; t += .02) {
  const [ax, az] = world(p, b.a), [bx, bz] = world(p, b.b), x = ax + (bx - ax) * t, z = az + (bz - az) * t;
  assert.ok(!fence.some(({ pts: q }) => inside([[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]]], x, z)), `${p.id}: a rail across a bridge`);
}
console.log(`[PASS] ${PONDS.length} palace ponds, triangles`, JSON.stringify(count));
