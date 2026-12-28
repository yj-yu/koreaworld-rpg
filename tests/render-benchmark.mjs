// Hardware timings are for local runs. CI verifies the counters and asynchronous query protocol only.
import assert from 'node:assert/strict';
import * as T from 'three';
import { summarize, gpuTimer } from '../scripts/lib/render-samples.mjs';
import { makePanel } from '../scripts/lib/render-probe.mjs';

const times = Array.from({ length: 100 }, (_, i) => ({
  ms: i === 99 ? 51 : i === 98 ? 34 : 10, cpu: 3, gpu: i < 90 ? 6 : undefined, tris: i ? 100 : 200, calls: 4
}));
const stats = summarize(times);
assert.equal(stats.p95, 10);
assert.equal(stats.p99, 34);
assert.equal(stats.over33, 2);
assert.equal(stats.over50, 1);
assert.equal(stats.low1, 1000 / 51);
assert.equal(stats.fps, 100000 / 1065);
assert.equal(stats.gpuSamples, 90);
assert.equal(stats.gpu50, 6);
assert.equal(stats.triangles, 100);
assert.equal(stats.peakTriangles, 200);
assert.equal(summarize(times.slice(90)).gpu50, null);
assert.throws(() => summarize([]));
assert.throws(() => summarize([{ ...times[0], ms: 0 }]));

for (const [w, h] of [[50, 50], [300, 300]]) {
  const panel = makePanel(T, [w, h], 'MeshStandardMaterial');
  const mesh = panel.scene.children.find(o => o.isInstancedMesh);
  assert.equal(mesh.count * mesh.geometry.index.count / 3, w * h * 200);
  assert.ok(mesh.geometry.index.array instanceof Uint32Array);
  mesh.computeBoundingBox();
  const size = mesh.boundingBox.getSize(new T.Vector3());
  assert.ok(Math.abs(size.x - 1.6) < 1e-5 && Math.abs(size.y - 1.6) < 1e-5);
  panel.dispose();
}

let ready = false, invalid = false, reads = 0, dropped = 0;
const gl = {
  getExtension: () => ({ TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2 }),
  createQuery: () => ({}), beginQuery() {}, endQuery() {}, deleteQuery() { dropped++; },
  QUERY_RESULT_AVAILABLE: 3, QUERY_RESULT: 4, getParameter: () => invalid,
  getQueryParameter(q, p) {
    if (p === 3) return ready;
    assert.equal(p, 4);
    assert.ok(ready && !invalid);
    reads++;
    return 6500000;
  }
};
const timer = gpuTimer(gl), frame = {}, interrupted = {};
timer.begin(frame); timer.end(); timer.poll();
assert.equal(reads, 0);
ready = true;
timer.poll();
assert.equal(frame.gpu, 6.5);
timer.begin(interrupted); timer.end();
invalid = true;
timer.poll();
assert.equal(interrupted.gpu, undefined);
assert.equal(dropped, 2);
assert.equal(reads, 1);
const unsupported = gpuTimer({ getExtension: () => null });
unsupported.begin({}); unsupported.end(); unsupported.poll();
assert.equal(unsupported.supported, false);
console.log('[PASS] Render benchmark frame statistics, fixed coverage and asynchronous GPU measurements');
