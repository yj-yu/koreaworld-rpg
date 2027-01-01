import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { signAtlas } from '../public/airports/lounge.js';
import { airports } from '../public/airports/layout.js';

// Same text on a runway and on a blue board needs two distinct cells.
// The direction signs and destination posters can be shared by both halls.
const saved = globalThis.document;
const painted = [];
const noop = () => {};
const context = new Proxy({
  fillText(text, x, y) { painted.push([text, x, y]); },
  measureText: () => ({ width: 128 })
}, { get: (o, key) => o[key] ?? noop });
try {
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  const field = airports.find(f => f.code === 'PUS');
  const { label, lightbox, finishSigns } = signAtlas(field);
  const points = x => [[x,0,0], [x,0,1], [x,1,1], [x,1,0]];
  label('09', points(0));
  for (const x of [1, 4]) {
    label('09', points(x), true);
    lightbox(points(x + 1));
    label('Exit', points(x + 2), true);
  }
  const { geometry, material } = finishSigns(T);
  const { width, height } = material.map.image;
  assert.deepEqual([width, height], [1024, 256], 'four distinct cells occupy two rows');
  assert.equal(painted.filter(([s]) => s === 'Exit').length, 1);
  assert.equal(painted.filter(([s]) => s === '09').length, 2);
  assert.equal(painted.filter(([s]) => s === 'PUS').length, 1);
  assert.equal(geometry.index.count, 7 * 6);
  const { position, uv } = geometry.attributes;
  const face = n => uv.array.slice(8 * n, 8 * (n + 1));
  assert.notDeepEqual(face(0), face(1));
  for (let n = 0; n < 7; n++) {
    assert.equal(position.getX(4 * n), n, 'preserve submission order');
    if (n > 3) assert.deepEqual(face(n), face(n - 3));
    const [u, v, end, , , top] = face(n);
    assert.equal((end - u) * width, n ? 508 : 134);
    assert.equal((top - v) * height, 124);
    assert.ok(u >= 0 && v >= 0 && end <= 1 && top <= 1);
  }
  geometry.dispose();
  material.map.dispose();
  material.dispose();
} finally { globalThis.document = saved; }
console.log('Airport runway, terminal and city poster atlas sharing passed');
