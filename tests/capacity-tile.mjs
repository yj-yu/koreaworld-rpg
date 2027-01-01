// node --test tests/capacity-tile.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { inflateRawSync } from 'node:zlib';
import { decodeKCap, packedKCap } from '../public/npc/capacity-tile.js';

function fixture(slots) {
  const ab = new ArrayBuffer(8 + slots.length * 16);
  const view = new DataView(ab);
  view.setUint32(0, 0x5041434b, true);
  view.setUint16(4, slots.length, true);
  for (const [i, slot] of slots.entries()) {
    const off = 8 + i * 16;
    view.setUint16(off, slot, true);
    view.setUint32(off + 2, 0xffffffff - slot, true);
    view.setUint32(off + 6, 0x87654321 + slot, true);
    view.setUint16(off + 10, 65535 - slot, true);
    view.setUint16(off + 12, slot, true);
    view.setUint16(off + 14, slot + 1, true);
  }
  return ab;
}

const expected = slot => [0xffffffff - slot, 0x87654321 + slot, 65535 - slot, slot, slot + 1];
const spread = count => Array.from({ length: count }, (_, i) => Math.floor(i * 1023 / (count - 1)));

test('tiny, sparse and dense paths preserve unsigned columns and absent slots', () => {
  for (const n of [0, 2, 7, 8, 32, 63, 64, 1024]) {
    const slots = spread(n);
    const tile = packedKCap(fixture(slots));
    assert.equal(tile.size, n);
    const valid = new Set(slots);
    const scratch = [0, 0, 0, 0, 0];
    for (let slot = 0; slot < 1024; slot++) {
      const row = tile.get(slot, scratch);
      if (valid.has(slot)) {
        assert.deepEqual(row, expected(slot));
        if (!(tile instanceof Map)) assert.equal(row, scratch);
      } else assert.equal(row, undefined);
    }
    const first = tile.get(0);
    tile.get(1023, scratch);
    if (n) assert.deepEqual(first, expected(0));
  }
});

test('sparse scan stops at a gap, row boundary or final cell', () => {
  const slots = [1, 3, 4, 5, 31, 32, 35, 39, 42, 992];
  const ab = fixture(slots), tile = packedKCap(ab);
  const map = decodeKCap(ab);
  assert.ok(map instanceof Map);
  assert.deepEqual([...map.keys()], slots);
  for (const slot of [0, 2, 6, 30, 33, 43, 63, 64, 991, 993, 1023]) {
    assert.equal(tile.get(slot), undefined);
  }
  for (const slot of slots) assert.deepEqual(tile.get(slot), expected(slot));
  map.get(992)[0] = 0;
  assert.deepEqual(tile.get(992), expected(992));
});

test('truncated and malformed payloads cannot alias a valid packed row', () => {
  const valid = fixture(spread(64));
  const wrongMagic = valid.slice(0);
  new DataView(wrongMagic).setUint32(0, 0);
  const excessive = valid.slice(0);
  new DataView(excessive).setUint16(4, 1025, true);
  for (const ab of [valid.slice(0, 7), valid.slice(0, -1), wrongMagic, excessive,
    fixture([0, 0]), fixture([0, 1, 2, 3, 4, 5, 6, 1024])]) {
    for (const decode of [packedKCap, decodeKCap]) {
      const tile = decode(ab);
      assert.equal(tile.size, 0);
      assert.equal(tile.get(0), undefined);
    }
  }
});

test('all published slots match the Map API and fit the per-tile buffer limit', () => {
  const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
  const index = JSON.parse(read('data/npc/korea-capacity.json'));
  const scratch = [0, 0, 0, 0, 0];
  let cells = 0;
  for (let i = 0; i < index.tiles.length; i += 2) {
    const key = index.tiles[i] + '_' + index.tiles[i + 1];
    const data = inflateRawSync(read('korea/cp_' + key + '.bin'));
    const ab = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    const legacy = decodeKCap(ab), packed = packedKCap(ab);
    assert.equal(packed.size, legacy.size, key);
    if (legacy.size >= 8) {
      assert.equal(packed.view.buffer, ab);
      assert.ok(packed.offsets.byteLength <= (legacy.size < 64 ? 64 : 2048));
    }
    for (let slot = 0; slot < 1024; slot++) {
      const row = packed.get(slot, scratch);
      const old = legacy.get(slot);
      if (old) {
        for (let k = 0; k < 5; k++) assert.equal(row[k], old[k]);
        cells++;
      } else assert.equal(row, undefined);
    }
  }
  assert.equal(cells, index.chunks);
});
