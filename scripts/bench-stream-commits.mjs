// Node-only CPU commit benchmark: real stream requests and worker payloads,
// with no GPU, driver or browser timings in the measured commit region.
import assert from 'node:assert/strict';
import { THREE, S, manifest, overviewBuf, createZeroHitch, xz, tick, fakeRender, replayWorkerJobs } from './stream-test-world.mjs';

replayWorkerJobs();
const nativeNow = performance.now.bind(performance);
const budget = 1.8, frames = 600, speed = 500 / 3.6;
const legs = [[1, 0], [0, -1], [-1, 0]];
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, 1, 30000);
const zh = createZeroHitch({ scene, camera });
const stream = S.createChunkStreamer(scene, manifest, overviewBuf, null, zh);
const pos = new THREE.Vector3(), vel = new THREE.Vector3();
const start = xz(37.5665, 126.978);
pos.set(start.x, S.heightAt(start.x, start.z) + 210, start.z);
const aim = () => {
  camera.position.copy(pos);
  camera.lookAt(pos.x + vel.x, pos.y - 15, pos.z + vel.z);
  camera.updateMatrixWorld();
};
async function settle() {
  for (let i = 0; i < 2000; i++) {
    stream.update(pos, vel, true, camera);
    stream.flushCommits(0);
    fakeRender(scene, stream.root, camera);
    await tick();
    const s = stream.stats();
    if (!s.queued && !s.inFlight && !s.commitQueueLen) return;
  }
  throw Error('stream did not settle');
}
await stream.ensureInitial(pos.x, pos.z);
await settle();
stream.resetPerfCounters();

const stats = [];
let offset = 0, over = 0, max = 0;
const baseMeasure = performance.measure.bind(performance);
performance.now = () => nativeNow() + offset;
performance.measure = (name, options, ...extra) => {
  if (name === 'stream-bench') {
    over++;
    max = Math.max(max, options.end - options.start);
    return;
  }
  return baseMeasure(name, options, ...extra);
};
stream.setSpikeLabel('stream-bench');
try {
  for (const [dx, dz] of legs) {
    const first = stream.committedCount;
    over = max = 0;
    stream.resetPerfCounters();
    vel.set(dx * speed, 0, dz * speed);
    for (let f = 0; f < frames; f++) {
      offset += 1000 / 60;
      pos.addScaledVector(vel, 1 / 60);
      pos.y = S.heightAt(pos.x, pos.z) + 210;
      aim();
      stream.update(pos, vel, false, camera);
      if (f % 4 === 0) fakeRender(scene, stream.root, camera);
      await tick();
    }
    const commits = stream.committedCount - first;
    assert.ok(commits >= 10, 'flight must exercise the commit queue');
    const state = stream.stats().zeroHitch;
    stats.push({ over, commits, maxMs: +(max || state.maxCommitMs).toFixed(3),
      p95Ms: state.p95CommitMs });
  }
} finally {
  performance.now = nativeNow;
  performance.measure = baseMeasure;
  stream.setSpikeLabel(null);
}
await settle();
stream.drainDisposals();
const final = stream.stats();
assert.equal(final.commitQueueLen, 0);
assert.equal(final.zeroHitch.pendingDisposals, 0);
console.log(JSON.stringify({ kmh: speed * 3.6, budget, frames: frames * legs.length, legs: stats,
  overBudgetFrames: stats.reduce((n, leg) => n + leg.over, 0),
  finalChunks: final.totalLoaded, finalTerrain: final.terrainLoaded }, null, 2));
