// Boulevard trees (src/props/sidewalk-props-placement.js): the table of road segments a run makes is empty the moment the run ends
// or is given up, and the trees are the same as when the table is left to the browser's clean up.
// Run: node tests/boulevard-tree-table.mjs
import assert from 'node:assert/strict';
import { placeBoulevardTrees } from '../src/props/sidewalk-props-placement.js';

// A street grid with bends: 2,400 segments, so the table grows four times from its first 256 rows.
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
const roads = [];
for (let k = 0; k < 12; k++) for (const across of [false, true]) {
  const pts = [];
  for (let i = 0; i <= 100; i++) { const u = i * 12, v = k * 100 + Math.sin(i / 7 + k) * 6; pts.push(across ? [v, u] : [u, v]); }
  roads.push({ c: 1 + k % 5, w: [0, 24, 16, 12, 8, 6][1 + k % 5], pts, bridge: k === 7 && across, o: k === 3 });
}
const blds = Array.from({ length: 400 }, () => {
  const x0 = rnd() * 1150, z0 = rnd() * 1150, x1 = x0 + 8 + rnd() * 20, z1 = z0 + 8 + rnd() * 20;
  return { pts: [x0, z0, x1, z0, x1, z1, x0, z1], x0, z0, x1, z1 };
});
const args = () => ({ roads, blds, cx: 600, cz: 600, R: 620, max: 5000, heightAt: (x, z) => Math.sin(x / 90) * .5 + z * .001, coverAt: (x, z) => (x + z) % 97 < 3 ? 1 : 0, treeClear: [[300, 300, 40]], avoid: [{ x: 610, z: 590 }] });

// Every Float64Array made while fn runs.
const watch = fn => {
  const T = globalThis.Float64Array, made = [];
  globalThis.Float64Array = new Proxy(T, { construct(t, a) { const r = Reflect.construct(t, a); r.rows = r.length / 9; made.push(r); return r; } });
  try { return [fn(), made]; } finally { globalThis.Float64Array = T; }
};

// The plain reference: without transfer() nothing is emptied, which is the code as it was.
const transfer = ArrayBuffer.prototype.transfer;
assert.equal(typeof transfer, 'function', 'this test needs ArrayBuffer.prototype.transfer (Node 22)');
delete ArrayBuffer.prototype.transfer;
let plain, plainMade;
try { [plain, plainMade] = watch(() => placeBoulevardTrees(args())); } finally { ArrayBuffer.prototype.transfer = transfer; }
assert.ok(plain.length > 300, 'trees placed: ' + plain.length);
assert.ok(plainMade.length >= 5 && plainMade.every(a => a.byteLength > 0), 'the reference keeps its tables: ' + plainMade.length);

const [trees, made] = watch(() => placeBoulevardTrees(args()));
assert.deepEqual(trees, plain);
assert.deepEqual(made.map(a => a.rows), plainMade.map(a => a.rows));
assert.ok(made.every(a => a.byteLength === 0), 'every table is empty after the run');

// In steps, as the streamer runs it (one yield at a time), and given up at every tenth of the way.
const steps = () => { const g = placeBoulevardTrees.steps(args()); let n = 0, r; while (!(r = g.next()).done) n++; return [r.value, n]; };
const [[stepped, count], steppedMade] = watch(steps);
assert.deepEqual(stepped, plain);
assert.ok(count > 100 && steppedMade.every(a => a.byteLength === 0));
for (let tenth = 0; tenth < 10; tenth++) {
  const [, left] = watch(() => { const g = placeBoulevardTrees.steps(args()); for (let i = 0; i < 1 + count * tenth / 10; i++) g.next(); assert.equal(g.return('gone').value, 'gone'); });
  assert.ok(left.length >= 1 && left.every(a => a.byteLength === 0), 'given up at ' + tenth + '/10: ' + left.map(a => a.byteLength));
}
// A run that stops at the limit, and one that fails half way, hand the table back too.
const [few, fewMade] = watch(() => placeBoulevardTrees({ ...args(), max: 20 }));
assert.deepEqual(few, plain.slice(0, 20));
assert.ok(fewMade.every(a => a.byteLength === 0));
let calls = 0;
const [, failedMade] = watch(() => assert.throws(() => placeBoulevardTrees({ ...args(), coverAt: () => { if (++calls > 50) throw new Error('cover'); return 0; } }), /cover/));
assert.ok(failedMade.length >= 5 && failedMade.every(a => a.byteLength === 0));
console.log('[PASS] boulevard trees: ' + plain.length + ' trees the same, ' + made.length + ' segment tables emptied at the end, at the limit, on failure and when given up');
