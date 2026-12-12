// V43 ambulance light bar size (gpu-a shots-1212-y 1: lit but weak at night). Without a shader change (the lit colour and brightness come
//   from the traffic shader), the baked suv_mid "amb" bar (scripts/lib/fleet-bake/models.js) is near roof width (two 0.76 m halves,
//   0.16 m high) and a red / blue pair sits high on the rear corners. Checked on public/models/traffic-pack.fmb: the class 8 light faces
//   (the shader's rule: above 1.5 m, red near (0.6, <0.03, x) or blue near (x, >0.04, 0.55)) cover at least 1.8 m2 (was 0.885), span at
//   least 1.7 m across (was 1.1), red on the left and blue on the right, and include lamps at the rear end.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd();
globalThis.fetch = async u => { const b = fs.readFileSync(path.join(ROOT, 'public', String(u).replace(/^\.?\//, ''))); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const M = await import('../src/fleet/models.js');
await M.loadTrafficPack('models/traffic-pack.fmb');
const g = M.parkedGeometry('suv_mid', 'amb'), p = g.attributes.position, c = g.attributes.color, I = g.index.array;
const red = i => Math.abs(c.getX(i) - 0.6) < 0.03 && c.getY(i) < 0.03, blue = i => Math.abs(c.getZ(i) - 0.55) < 0.03 && c.getX(i) < 0.05 && c.getY(i) > 0.04;
const k8 = i => p.getY(i) > 1.5 && (red(i) || blue(i));
g.computeBoundingBox();
let A = 0, x0 = 9, x1 = -9, zMin = 9, sideOk = true;
for (let t = 0; t < I.length; t += 3) {
  const T = [I[t], I[t + 1], I[t + 2]]; if (!T.every(k8)) continue;
  const v = i => [p.getX(i), p.getY(i), p.getZ(i)], [P, Q, R] = T.map(v), u = Q.map((q, j) => q - P[j]), w = R.map((r, j) => r - P[j]);
  A += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
  for (const i of T) { x0 = Math.min(x0, p.getX(i)); x1 = Math.max(x1, p.getX(i)); zMin = Math.min(zMin, p.getZ(i)); if (p.getX(i) < -0.05 && !red(i) || p.getX(i) > 0.05 && !blue(i)) sideOk = false; }
}
console.log(`[info] class 8 light faces ${A.toFixed(3)} m2, x ${x0.toFixed(2)} to ${x1.toFixed(2)}, rearmost z ${zMin.toFixed(2)} (body back ${g.boundingBox.min.z.toFixed(2)})`);
assert.ok(A >= 1.8, `light area ${A.toFixed(3)} m2`);
assert.ok(x1 - x0 >= 1.7, `bar span ${(x1 - x0).toFixed(2)} m`);
assert.ok(sideOk, 'red on the left, blue on the right');
assert.ok(zMin < g.boundingBox.min.z + 0.3, 'rear lamps');
console.log(`[PASS] ambulance bar size: ${A.toFixed(2)} m2 of light faces over ${(x1 - x0).toFixed(2)} m, rear lamps`);
