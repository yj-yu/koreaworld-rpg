// Offline edits to the Han river grid. Decode through the browser's path so water is
// classified on the original 10 m DEM, before any dry-bank transitions are applied.
import { fineHeight, quadFlip, quadH } from '../../src/chunk-decode.js';
import { decodeSurfaceTile } from '../../src/streamer.js';
import assert from 'node:assert/strict';

export function coarse(tile, x, z) {
  const { x0, z0, cell, n, heights: h, cover } = tile;
  const a = (x - x0) / cell, b = (z - z0) / cell, i = Math.floor(a), j = Math.floor(b);
  assert(i >= 0 && i < n - 1 && j >= 0 && j < n - 1);
  const k = j * n + i;
  return quadH(h[k], h[k + 1], h[k + n], h[k + n + 1], a - i, b - j, quadFlip(h, cover, k, n));
}
export function surface(tile, x, z) {
  return fineHeight(tile, x, z) ?? coarse(tile, x, z);
}

// A bank tile here has one survey (YDM1 for Yeouido, HBM1 elsewhere)
// and HTM1. Never turn a metre-grid edit into a write of just the 10 m DEM.
export function editBank(bytes) {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tile = decodeSurfaceTile(bytes);
  const { n, heights, cover, fine } = tile;
  const base = 16 + n * n * 3;
  const tag = data.getUint32(base);
  assert(tag === 0x48424d31 || tag === 0x59444d31);
  const words = tag === 0x48424d31 ? 2927 : 2601;
  const span = 4 + words * 2;
  const original = decodeSurfaceTile(bytes.subarray(0, base));
  const edge = base + 6 + data.getUint16(base + 4, true) * span;
  assert.equal(data.getUint32(edge), 0x48544d31);
  const before = heights.slice(), rows = new Map(), count = data.getUint16(edge + 4, true);
  assert.equal(bytes.length, edge + 6 + 4 * count);
  for (let i = edge + 6; i < bytes.length; i += 4) rows.set(data.getUint16(i, true), data.getInt16(i + 2, true));

  // A narrow island can be wholly dry on the metre grid while the
  // 40 m bank filter still colours it as open water. Match dry ground
  // only under complete patches. Never move an exposed 10 m vertex.
  const exposed = new Map();
  function dryCover(i) {
    assert(cover[i] === 3 && original.cover[i] === 3);
    assert(before[i] > 3.55 || tile.wf?.[i] >= .5);
    if (rows.has(i)) return;
    const x = tile.x0 + i % n * tile.cell;
    const z = tile.z0 + Math.floor(i / n) * tile.cell;
    const y = fineHeight(tile, x, z);
    if (!(y > 3.55)) return;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      assert(fineHeight(tile, x + a, z + b) !== undefined);
    }
    heights[i] = y;
    cover[i] = 2;
    exposed.set(i, heights[i]);
  }

  function encode() {
    for (let i = 0; i < before.length; i++) {
      if (!exposed.has(i) && Math.abs(heights[i] - before[i]) < .005) continue;
      // The empty basins of the Ttukseom outdoor pool were read as river.
      // Restore the dry DEM there only if the override itself made the pit.
      if (exposed.has(i)) {
        assert(cover[i] === 2 && heights[i] === exposed.get(i));
      } else if (before[i] <= 3.55) {
        assert(rows.has(i) && original.cover[i] !== 3 && heights[i] === original.heights[i]);
      }
      assert(cover[i] !== 3 && heights[i] > 3.55);
      rows.set(i, Math.round(heights[i] * 100));
    }
    const out = new Uint8Array(base + 6 + fine.size * span + 6 + rows.size * 4);
    const dst = new DataView(out.buffer);
    out.set(bytes.subarray(0, base + 4));
    dst.setUint16(base + 4, fine.size, true);
    let at = base + 6;
    for (const [key, grid] of fine) {
      assert.equal(grid.length, words);
      const ix = Math.round(key / 2048), iz = key - ix * 2048;
      dst.setInt16(at, ix, true);
      dst.setInt16(at + 2, iz, true);
      at += 4;
      for (let j = 0; j < 2601; j++) {
        const d = grid[j] - (j ? grid[j % 51 ? j - 1 : j - 51] : 0);
        out[at + j] = d;
        out[at + j + 2601] = d >> 8;
      }
      at += 5202;
      for (let j = 2601; j < grid.length; j++, at += 2) dst.setInt16(at, grid[j], true);
    }
    dst.setUint32(at, 0x48544d31);
    dst.setUint16(at + 4, rows.size, true);
    at += 6;
    for (const [i, cm] of Array.from(rows).sort(([a], [b]) => a - b)) {
      dst.setUint16(at, i, true);
      dst.setInt16(at + 2, cm, true);
      at += 4;
    }
    assert.equal(at, out.length);
    const result = decodeSurfaceTile(out);
    for (const [key, grid] of fine) assert.deepEqual(result.fine.get(key), grid);
    for (const k of ['heights', 'cover', 'wf']) assert.deepEqual(result[k], tile[k]);
    return out;
  }
  return { original, tile, dryCover, encode };
}
