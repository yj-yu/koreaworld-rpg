// Alley details and shop outdoor units are laid out in slices (public/props-ext/alley-life.js, shop-ac.js).
// The slices may not change what stands where, and the collider is only touched for what came or went.
import assert from 'node:assert/strict';
import { segGrid, swapExtra } from '../public/props-ext/alley-life.js';
import { frontFace, trackShopFurniture } from '../public/props-ext/shop-ac.js';

// 1. A road table cut to an area answers the same inside it.
{
  let s = 7;
  const r = n => (s = s * 16807 % 2147483647) / 2147483647 * n, ways = [];
  for (let i = 0; i < 300; i++) { const x = r(1500) - 500, z = r(1500) - 500; ways.push({ c: 1 + Math.floor(r(6)), w: 3 + r(20), pts: [[x, z], [x + r(300) - 150, z + r(300) - 150]] }); }
  const of = (a, b) => a || b ? [] : ways, all = segGrid(of, 0, 0), cut = segGrid(of, 0, 0, [-90, -90, 590, 590]);
  for (let i = 0; i < 20000; i++) {
    const x = r(680) - 90, z = r(680) - 90, a = r(6.3);
    assert.equal(cut(x, z, .6), all(x, z, .6));
    assert.equal(cut.crossUpTo(5)(x, z, Math.cos(a), Math.sin(a)), all.crossUpTo(5)(x, z, Math.cos(a), Math.sin(a)));
  }
}
// 2. Only what came or went reaches the collider.
{
  const calls = [], owner = { addExtra: l => calls.push(['+', ...l]), removeExtra: l => calls.push(['-', ...l]) };
  swapExtra(owner, ['a', 'b'], ['b', 'a']);
  assert.deepEqual(calls, []);
  swapExtra(owner, ['a', 'b'], ['b', 'c']);
  assert.deepEqual(calls, [['-', 'a'], ['+', 'c']]);
}
// 3. The nearest wall that opens on a street wins, whatever the order of the outline.
{
  const P = [0, 0, 12, 0, 12, 10, 0, 10], out = (x, z) => x < 0 || x > 12 || z < 0 || z > 10;
  for (let k = 0; k < 4; k++) {
    const Q = [...P.slice(k * 2), ...P.slice(0, k * 2)];
    assert.ok(frontFace(Q, 9, 9, out, out)[5] > .99);
    assert.ok(frontFace(Q, 9, 9, out, (x, z) => x > 14)[4] > .99, 'the next one when that has no street');
  }
}
// 4. Placement stopped by a street that is not built yet goes on from there and ends with the same items. A chunk that has gone stops it.
{
  const saved = new Map(['setInterval', 'clearInterval', '__game', '__koopWork'].map(k => [k, globalThis[k]]));
  try {
    let tick, jobs = [], shown = [], looked = [], cold = 2;
    globalThis.setInterval = f => { tick = f; return 1; };
    globalThis.clearInterval = () => {};
    globalThis.__koopWork = { run: steps => new Promise(done => jobs.push({ steps, done })) };
    const own = [], byChunk = new Map([['0,0', own]]), extra = [];
    const collider = { byChunk, kindAt: () => 0, addExtra: l => extra.push(...l), removeExtra: l => { for (const b of l) extra.splice(extra.indexOf(b), 1); } };
    globalThis.__game = { st: { pos: { x: 250, z: 250 } }, streamer: { collider, isChunkLoaded: () => true, shopsAt: async () => [1, 2, 3] } };
    const layer = trackShopFurniture({ radius: 200, max: 9, draw: v => { shown = v; }, dispose() {},
      * place(g, o, rows) {
        const list = [];
        for (const n of rows) {
          looked.push(n);
          while (n === 2 && cold-- > 0) yield 'cold';
          list.push([250 + n, 0, 250, { n }]);
          yield;
        }
        return list;
      } });
    const rest = () => new Promise(r => setImmediate(r));
    const work = async () => { for (const j of jobs.splice(0)) { let r; do r = j.steps.next(); while (!r.done); j.done(r.value); } await rest(); };
    tick(); await rest();
    for (let i = 0; i < 6 && !shown.length; i++) { tick(); await work(); }
    assert.deepEqual(shown.map(q => q[3].n), [1, 2, 3]);
    assert.deepEqual(looked, [1, 2, 3], 'no shop is looked at twice');
    assert.equal(extra.length, 3);
    byChunk.set('0,0', []); tick(); await rest(); tick();
    assert.equal(jobs.length, 1);
    byChunk.delete('0,0'); looked = []; tick(); await work();
    assert.deepEqual(looked, []);
    assert.deepEqual([shown.length, extra.length], [0, 0]);
    layer.dispose();
  } finally {
    for (const [k, v] of saved) if (v === undefined) delete globalThis[k]; else globalThis[k] = v;
  }
}
console.log('street-layout-slices: PASS');
