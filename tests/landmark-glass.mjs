// Check the shared glass textures without a browser or a GPU.
import assert from 'node:assert/strict';
import { Texture } from 'three';
import { bindStreetImage, paintGlass, WATER_UV, clearGlassCaps, markSkylineGlass } from '../src/landmarks/glass-paint.js';

const S = 256, before = globalThis.document;
let day, night;
try {
  globalThis.document = { createElement(tag) {
    assert.equal(tag, 'canvas');
    const pixels = new Array(S * S);
    return { pixels, getContext(type, options) {
      assert.equal(type, '2d');
      assert.equal(options.alpha, false);
      return {
        createLinearGradient() { return { addColorStop() {} }; },
        fillRect(x, y, w, h) {
          assert.ok(x >= 0 && y >= 0 && x + w <= S && y + h <= S);
          for (let r = y; r < y + h; r++) pixels.fill(this.fillStyle, r * S + x, r * S + x + w);
        },
      };
    } };
  } };
  [day, night] = paintGlass();
} finally {
  if (before === undefined) delete globalThis.document;
  else globalThis.document = before;
}
for (const img of [day, night]) assert.deepEqual([img.width, img.height], [S, S]);
const black = '#000000', warm = '#ffd28a', cool = '#bfe2ff';
const at = (u, v) => night.pixels[Math.floor((1 - v) * S) * S + Math.floor(u * S)];
assert.equal(night.pixels.filter(c => c === warm).length, 4 * 54 * 42);
assert.equal(night.pixels.filter(c => c === cool).length, 54 * 42);
assert.equal(night.pixels.filter(c => c === black).length, S * S - 5 * 54 * 42);

// Increasing V starts at the ground. Keep a lit pair for two-bay rooms.
const rows = Array.from({ length: 4 }, (_, r) =>
  Array.from({ length: 4 }, (_, c) => at((c + .5) / 4, (r + .5) / 4)));
assert.deepEqual(rows[2].slice(1, 3), [black, black]);
assert.deepEqual(rows[1], [black, black, warm, warm]);
assert.deepEqual(rows[0], [black, warm, black, black]);
for (let i = 0; i < 4; i++) {
  assert.ok(rows[i].some(c => c !== black), 'empty floor');
  assert.ok(rows.some(row => row[i] !== black), 'empty bay');
  const start = 39 * S + i * 64;
  assert.equal(day.pixels[start], '#dbe4ec');
  assert.equal(day.pixels[start + 63], '#6c7c8c');
}

// The conservatory extends farther than the constant UV used on water and rails.
// Guard the three neighbouring panes too, to reduce bleed in the mip chain.
assert.deepEqual(WATER_UV, [96 / S, 217 / S]);
assert.equal(at(...WATER_UV), black);
for (const [x, y] of [[0, 0], [64, 0], [128, 0], [64, 64]]) {
  for (let j = y; j < y + 64; j++) {
    const start = j * S + x;
    assert.ok(night.pixels.slice(start, start + 64).every(c => c === black), 'water spill');
  }
}

// Rotated canopy and soffit separated by a wall and a pitched roof.
const pos = [
  1, 4, 0, 2, 4, 3, -2, 4, 1,
  1, 0, 0, 2, 0, 3, 2, 4, 3,
  1, 4, 0, 1, 4.1, 2, 2, 4, 3,
  1, 0, 0, -2, 0, 1, 2, 0, 3,
];
const tex = Array.from({ length: 24 }, (_, i) => i / 7);
const uv = tex.slice();
const dark = [...WATER_UV, ...WATER_UV, ...WATER_UV];
for (let n = 0; n < 2; n++) {
  clearGlassCaps({ pos, uv });
  assert.deepEqual(uv, [...dark, ...tex.slice(6, 18), ...dark]);
}

// A smaller building uses only the first nine vertices of the previous
// building's workspace. Leave earlier faces, the flat cap and the tail alone.
const face = [0, 0, 4, 0, 4, 3];
const nor = new Array(36).fill(0);
nor[19] = 1;
for (const [tag, wall] of [
  [-4, [-290, 2, -286, 2, -286, 5]],
  [7, [-480, 8, -476, 8, -476, 5]],
]) {
  const panel = { count: 9, nor, uv: [...face, ...face, ...face, ...face] };
  markSkylineGlass(panel, 6, tag, 2, 8);
  assert.deepEqual(panel.uv, [...face, ...wall, ...face, ...face]);
}

// A teleported player can unload the frontage while its bitmap is still
// decoding. Do not overwrite a newer neighbourhood or retain decoded pixels.
const original = { fetch:globalThis.fetch, createImageBitmap:globalThis.createImageBitmap, Image:globalThis.Image };
try {
  const map = { value:null }, first = new Texture(), next = new Texture();
  let closed = 0;
  const bitmap = () => ({ close() { closed++; } });
  const pending = Promise.withResolvers(), entered = Promise.withResolvers();
  globalThis.fetch = async () => ({ ok:true, blob:async () => ({}) });
  globalThis.createImageBitmap = (blob, options) => {
    assert.equal(options.colorSpaceConversion, 'none');
    entered.resolve();
    return pending.promise;
  };
  const wait = bindStreetImage(first, map, 'first');
  await entered.promise;
  first.dispose();
  globalThis.createImageBitmap = bitmap;
  await bindStreetImage(next, map, 'next');
  pending.resolve(bitmap());
  await wait;
  assert.equal(first.image, null);
  assert.equal(next.flipY, false);
  assert.equal(map.value, next);
  assert.equal(closed, 1);
  next.dispose();
  next.dispose();
  assert.equal(closed, 2);
  assert.equal(map.value, null);
  globalThis.createImageBitmap = () => { throw Error('unsupported decoder'); };
  globalThis.Image = class { set src(url) { this.url = url; this.onload(); } };
  const fallback = new Texture();
  await bindStreetImage(fallback, map, 'frontage');
  assert.equal(map.value.image.url, 'frontage');
  map.value = first;
  fallback.dispose();
  assert.equal(map.value, first);
} finally {
  for (const [key, value] of Object.entries(original)) {
    if (value === undefined) delete globalThis[key];
    else globalThis[key] = value;
  }
}
console.log('[PASS] Glass atlas, off-thread facade images, late decode and replacement cleanup');
