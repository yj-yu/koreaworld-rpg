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

console.log('stream-job-stages: ok');
