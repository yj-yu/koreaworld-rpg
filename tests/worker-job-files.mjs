// The tile worker empties the files of a job when the job ends (src/chunk-worker.js). They are copies the page made for that job,
// and left alone they wait in every worker for its next big clean up: in a 45 s flight on a phone's settings the workers held
// 328 MB at the highest without this and 281 MB with it (2027-01-02, one run each; 267 and 192 MB on 2026-12-26).
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/chunk-worker.js', import.meta.url), 'utf8');
const at = src.indexOf("self.postMessage({ type: 'built', id, key, ...res }, tr);"), end = src.indexOf('\n};', at), tail = src.slice(at, end);
assert.ok(at > 0 && end > at, 'the message handler ends after the answer');
// After the try, so that a failed job gives its files back as well, and only in a real worker: there a message is always this
// worker's own copy, while a test may hand the same file to two jobs.
assert.match(tail, /\n  \}\n(?:  \/\/.*\n)*  self\.WorkerGlobalScope && Object\.values\(m\)\.flat\(\)\.map\(b => b\?\.transfer\?\.\(0\)\);$/, 'every file of the job is emptied after the answer or the error has gone');
// What that line does to a message: buffers at the top and in lists are emptied, everything else is left as it is.
{
  const m = { type: 'build', id: 1, key: 'k', buffer: new ArrayBuffer(64), demBuf: new ArrayBuffer(32), extraDemBufs: [new ArrayBuffer(16), null], nbBufs: [new ArrayBuffer(8)],
    arch: new Uint8Array(4), low: [1, 2], hd: { paint: new Float32Array(2) }, walls: null, xw: undefined };
  Object.values(m).flat().map(b => b?.transfer?.(0));
  assert.deepEqual([m.buffer, m.demBuf, m.extraDemBufs[0], m.nbBufs[0]].map(b => b.byteLength), [0, 0, 0, 0]);
  assert.equal(m.arch.byteLength, 4); assert.equal(m.hd.paint.byteLength, 8); assert.deepEqual(m.low, [1, 2]);
}
// The page must hand over copies, never a file that it keeps: a kept one would be read again for the next level of detail.
const st = fs.readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8');
assert.match(st, /const own = patched \|\| raw\.slice\(0\)/, 'the page sends a copy of the tile file');
assert.match(st, /const dc = dr \? dr\.slice\(0\) : null, ex = tiles\.filter\(Boolean\)\.map\(x => x\.slice\(0\)\);/, 'copies of the terrain files');
assert.match(st, /const nb = neighbours\.map\(x => x\.slice\(0\)\)/, 'and copies of the neighbours');
console.log('[PASS] worker job files: emptied at the end of a job, only in a real worker, and the page sends copies');
