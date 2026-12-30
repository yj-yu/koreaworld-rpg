// Stall diagnostics for chunk and DEM jobs: a held commit reports its real
// stage and age, cleared jobs leave nothing behind, and a replacement job for
// the same key starts fresh instead of inheriting the old job's stage.
import assert from 'node:assert/strict';
import { jobStages } from '../src/streamer.js';

let t = 0;
const inFl = new Map(), tInFl = new Map();
const st = jobStages(inFl, tInFl, () => t);
const row = k => st.list().find(r => r.k === k);

// DEM job handed to the commit queue and held there for 45 s.
tInFl.set('d1', 7);
assert.equal(row('d1').stage, 'queued');
st.dem('d1', 7, 'dem'); t += 500;
st.dem('d1', 7, 'mesh'); t += 500;
st.dem('d1', 7, 'commit'); t += 45000;
assert.deepEqual(row('d1'), { k: 'd1', dem: 1, stage: 'commit', sec: 45 });

// A stale token cannot overwrite the live job's stage.
st.dem('d1', 6, 'mesh');
assert.equal(row('d1').stage, 'commit');

// Clearing a job leaves no stage data behind.
for (let i = 0; i < 96; i++) { tInFl.set('c' + i, i); st.dem('c' + i, i, 'mesh'); }
assert.equal(st.size, 97);
for (const k of [...tInFl.keys()]) { tInFl.delete(k); st.drop(k); }
assert.equal(st.size, 0);
assert.equal(st.list().length, 0);

// Replacement for the same key: the old stage is not reported for the new token.
tInFl.set('d2', 1); st.dem('d2', 1, 'commit');
tInFl.set('d2', 2);
assert.equal(row('d2').stage, 'queued');
assert.equal(row('d2').sec, null);
st.dem('d2', 2, 'dem'); t += 2000;
assert.equal(row('d2').stage, 'dem');
assert.equal(row('d2').sec, 2);

// Chunk jobs: stage follows the live token only.
inFl.set('k1', { lod: 0, tok: 3, imm: true });
assert.equal(row('k1').stage, 'queued');
st.chunk('k1', 3, 'fetch'); t += 1500;
st.chunk('k1', 2, 'commit');
assert.deepEqual(row('k1'), { k: 'k1', lod: 0, imm: true, stage: 'fetch', sec: 1.5 });
inFl.set('k1', { lod: 1, tok: 4 });
assert.equal(row('k1').stage, 'queued');

// At 1000 km/h the prediction point is almost 700 m ahead. A tile in
// range of that point can still be outside the area a commit will keep.
// Hold the position still: the worker must stay idle until we get closer.
const { THREE, S, manifest, overviewBuf, createZeroHitch, fakeRender } = await import('../scripts/stream-test-world.mjs');
for (const [key, dem, x, z] of [['6,0', false, 700, 250], ['3,0', true, 450, 500]]) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const world = { ...manifest, chunks: dem ? {} : { [key]: manifest.chunks[key] },
    terrain: { ...manifest.terrain, tiles: dem ? [key] : [] } };
  const stream = S.createChunkStreamer(scene, world, overviewBuf, null, createZeroHitch({ scene, camera }));
  stream.setQuality('high');
  const pos = new THREE.Vector3(x, 300, z), vel = new THREE.Vector3(1000 / 3.6, 0, 0);
  for (const advance of [0, 49, 50]) {
    pos.x = x + advance;
    camera.position.copy(pos);
    camera.updateMatrixWorld();
    stream.update(pos, vel, true, camera);
    fakeRender(scene, stream.root, camera);
    const requested = stream.inFlight().some(r => r.k === key);
    assert.equal(requested, advance === 50, 'flight lookahead at ' + key + ', advanced ' + advance);
  }
}

console.log('stream-job-stages: ok');
