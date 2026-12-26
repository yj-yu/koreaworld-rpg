// The small map keeps its own list of the landmarks in the collider's extra list. Whatever is added, taken out, moved up or
// put in another order, the picture must have exactly the landmarks near the player, and landmarks far away must not repaint it.
import assert from 'node:assert/strict';
globalThis.document = { createElement: () => ({ getContext: () => ({}) }) };
globalThis.OffscreenCanvas = class {};
let job;
globalThis.Worker = class {
  postMessage(data) {
    job = { data, finish: () => this.onmessage({ data: {} }) };
  }
  terminate() {}
};
const { makeMiniBase } = await import('../src/map-base.js');

let seed = 11;
const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
const none = [];
const collider = { extra: [], byChunk: new Map() };
const base = makeMiniBase({ roadsOfChunk: () => none, collider }, { road: [], rw: [] }, () => null, () => true, () => {});
const box = (x, z, more) => ({ pts: new Float32Array([x, z, x + 9, z, x + 9, z + 9, x, z + 9]), x0: x, x1: x + 9, z0: z, z1: z + 9, top: 5, ...more });
const hall = (x, z) => box(x, z, { _landmark: true, ...(rnd(5) ? {} : { low: 3 }) });
const X = 4000, Z = 7000, PPM = 1, REACH = 100; // the painter draws this many metres past the edge of the map
let shown = '';
// Paints the map and says if a new picture was asked for.
const paint = (x = X, z = Z) => {
  job = null;
  base.paint(ctx, x, z, PPM, 185, false);
  if (!job) return false;
  shown = job.data.tiles.map((t) => [...t]).flat();
  job.finish();
  return true;
};
const outlines = (list, near) =>
  list
    .filter((b) => b._landmark && b.low == null && Math.max(Math.abs(b.x0 - X), Math.abs(b.z0 - Z)) < near)
    .map((b) => [...b.pts].join())
    .sort();
const drawn = () => {
  const out = [];
  for (let i = 0; i < shown.length; i += 3 + shown[i + 2]) out.push(shown.slice(i + 7, i + 3 + shown[i + 2]).join());
  return out.sort();
};
const check = (what) => {
  const all = drawn();
  for (const p of outlines(collider.extra, 185 + REACH)) assert.ok(all.includes(p), what + ': a landmark is missing');
  const known = new Set(outlines(collider.extra, 185 + REACH + 60));
  for (const p of all) assert.ok(known.has(p), what + ': a landmark that is gone or far away');
  assert.equal(new Set(all).size, all.length);
};

const near = () => [X + rnd(500) - 250, Z + rnd(500) - 250];
for (let i = 0; i < 300; i++) collider.extra.push(i % 3 ? box(...near()) : hall(...near()));
assert.ok(paint());
check('start');
let quiet = 0;
for (let i = 0; i < 400; i++) {
  const list = collider.extra, k = rnd(8), at = rnd(list.length);
  if (k === 0) list.push(hall(...near()));
  if (k === 1) for (let n = 0; n < 9; n++) list.push(box(...near()));
  if (k === 2) list.splice(at, 1);
  if (k === 3) collider.extra = list.filter((b, n) => n % 40 !== at % 40);
  if (k === 4) list.splice(at, 1), list.push(hall(...near())); // the length stays the same
  if (k === 5) for (const b of list) { b.top += 2; if (b.low != null) b.low += 2; }
  if (k === 6) list.push(list.shift(), hall(...near())), list.reverse();
  if (k === 7) { let n = 0; for (const b of list) if (rnd(30)) list[n++] = b; list.length = n; }
  if (!paint()) quiet++;
  check('step ' + i + ' kind ' + k);
}
assert.ok(quiet > 50, 'props and heights do not repaint the map');

// Landmarks of other towns come and go without a new picture, and are there on arrival.
const away = hall(X + 9000, Z);
delete away.low;
collider.extra.push(away);
assert.equal(paint(), false, 'a landmark far away');
assert.ok(paint(X + 9000, Z));
assert.deepEqual(drawn(), [[...away.pts].join()]);
// The worker has the snapshot, so moving back releases only the
// previous packed copy. It must not empty the physics outlines.
const packed = job.data.tiles.at(-1);
const initial = [...away.pts];
assert.ok(packed.byteLength);
assert.ok(paint());
check('back home');
assert.equal(packed.byteLength, 0);
assert.deepEqual([...away.pts], initial);
assert.ok(paint(X + 9000, Z));
const final = job.data.tiles.at(-1);
assert.deepEqual(drawn(), [initial.join()]);
base.dispose();
assert.equal(final.byteLength, 0);
assert.deepEqual([...away.pts], initial);
console.log('[PASS] Small map landmarks: 400 list edits, same-length swaps, reordering, heights and far towns');
