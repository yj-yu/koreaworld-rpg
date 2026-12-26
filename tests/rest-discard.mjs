// public/lib/geometry-rest.js discard(): a shape thrown away for good gives its numbers back at once and is not read back from disk.
import assert from 'node:assert/strict';
import fs from 'node:fs';
await import('../public/lib/geometry-rest.js');
const R = globalThis.__koopRest;
assert.equal(typeof R.discard, 'function');
const attr = (n, r) => ({ _a: new Float32Array(n), _r: r, _own: null });
const plain = attr(3000), owned = attr(3000, { mine: null, weak: null }), mine = { _a: null, _own: null, _r: { mine: new Float32Array(3000), weak: null } };
const weakArr = new Float32Array(3000), resting = { _a: null, _own: null, _r: { mine: null, weak: new WeakRef(weakArr) } };
const big = new Float32Array(6000), part = { _a: big.subarray(0, 3000), _own: null, _r: null }; // shares a buffer: must stay
const index = attr(600), held = [plain._a, owned._a, mine._r.mine, weakArr, index._a];
R.discard({ attributes: { position: plain, normal: owned, color: mine, uv: resting, shared: part, three: { array: new Float32Array(9) } }, index });
for (const x of held) assert.equal(x.byteLength, 0, 'the numbers left memory');
assert.equal(big.byteLength, 24000, 'an array that shares its buffer is left alone');
for (const a of [owned, mine, resting]) assert.ok(a._r.dead && a._r.mine === null && a._r.weak === null);
// A dead record: the card's buffer is deleted by three at once (false) and nothing is loaded.
const rec = { dead: true, buffer: 7, asleep: true, read: () => { throw new Error('must not be read back'); } };
assert.equal(R.remove({ _r: rec }, 7), false); assert.equal(rec.buffer, null);
R.discard(null); R.discard({});
const py = fs.readFileSync(new URL('../public/app-ext/pyongyang.js', import.meta.url), 'utf8');
assert.ok(py.includes("globalThis.__koopRest?.discard?.(p.mesh.geometry);\n          p.mesh.geometry.dispose();"), 'Pyongyang models are discarded before dispose');
assert.ok(py.includes("for(const a of Object.values(g.attributes))if('_a' in a)a._own=a._a;"), 'and given up when made');
const nw = fs.readFileSync(new URL('../public/app-ext/north-world.js', import.meta.url), 'utf8');
assert.ok(nw.includes('job?.data?.buffer.transfer?.(0);') && nw.includes('if(meta.detailPlanes)buf.transfer?.(0);'), 'fine model files leave with their place');
console.log('[PASS] rest discard: arrays emptied, shared buffers kept, no read back from disk');
