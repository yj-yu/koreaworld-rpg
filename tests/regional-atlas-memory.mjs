import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { firstAtlas } from '../src/first-atlas.js';
import { koreaStreamDeps } from '../src/korea-stream-deps.js';
import { packTerraces } from '../public/app-ext/catalogue-layers.js';
import make from '../public/app-ext/korea-stream.js';

const raw = readFileSync(new URL('../public/data/korea-atlas.json', import.meta.url));
const bytes = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const original = JSON.parse(raw);
const deps = koreaStreamDeps();
const { terracePads, keepRims } = make(deps);
assert.equal(deps.firstAtlas, firstAtlas);
const atlas = firstAtlas(bytes);
assert.equal(firstAtlas(bytes), atlas);
assert.notEqual(firstAtlas(bytes.slice()), atlas, 'retries with fresh bytes cannot inherit an old catalogue');
const damaged = new TextEncoder().encode('bad');
assert.throws(() => firstAtlas(damaged), SyntaxError);
damaged.set(new TextEncoder().encode('[1]'));
assert.deepEqual(firstAtlas(damaged), [1], 'parse failures are not cached');

// Prefetch may resolve before or after the streamer. Both need the same layer lists.
globalThis.document = { querySelector: () => null, baseURI: new URL('../public/', import.meta.url).href };
const { streetTiles } = await import('../public/app-ext/first-files.js');
async function prefetch() {
  const urls = [];
  const [x, z] = atlas.rTiles;
  let reads = 0;
  await streetTiles({ chunks: {} }, x * 32, z * 32, {
    chunkKey: () => 'outside', hd: Promise.resolve({ hdChunk() {} }),
    ahead(url) {
      urls.push(url);
      if (url === 'data/korea-atlas.json') return bytes;
    },
    firstAtlas(data) {
      reads++;
      assert.equal(firstAtlas(data), atlas);
      return atlas;
    },
  });
  assert.equal(reads, 1);
  assert.ok(urls.includes('korea/r_' + x + '_' + z + '.bin'));
  assert.equal(urls.filter(u => u === 'data/korea-atlas.json').length, 1);
  return urls;
}

const urls = await prefetch();
const pads = atlas.cfg.pads, source = original.cfg.pads;
packTerraces(pads);
assert.deepEqual(await prefetch(), urls);
const tiles = new Set(), rims = new Set();
let pairs = 0;
for (const [i, [x, z, , cells]] of pads.entries()) {
  const rawCells = source[i][3];
  if (rawCells.length) assert.ok(cells instanceof Int16Array);
  assert.deepEqual([...cells], rawCells.flat());
  pairs += rawCells.length;
  tiles.add([x, z].join());
  if (pads[i][7] != null && !pads[i][9]) {
    for (let a = x - 1; a <= x + 1; a++)
      for (let b = z - 1; b <= z + 1; b++) rims.add([a, b].join());
  }
}
assert.ok(pairs && tiles.size && rims.size);

const n = 105;
const base = Float32Array.from({ length: n * n }, (_, i) => i % 113 + .25);
for (const tile of tiles) {
  const [x, z] = tile.split(',').map(Number);
  for (const mixed of [false, true]) {
    const cover = Uint8Array.from(base, (_, i) => mixed && i % 7 === 0 ? 3 : 0);
    const missing = Uint8Array.from(base, (_, i) => mixed && i % 5 === 0 ? 1 : 0);
    const apply = rows => {
      const h = base.slice(), c = cover.slice();
      terracePads(x, z, h, c, missing, rows);
      return [h, c];
    };
    assert.deepEqual(apply(pads), apply(source), 'height and cover ' + tile);
  }
}
for (const tile of rims) {
  const [x, z] = tile.split(',').map(Number);
  const apply = rows => {
    const cut = new Float32Array(n * n);
    for (let i = 0; i < n; i++) {
      cut[i] = cut[(n - 1) * n + i] = cut[i * n] = cut[i * n + n - 1] = cut[i * n + i] = 1;
    }
    keepRims(x, z, n, rows, cut);
    return cut;
  };
  assert.deepEqual(apply(pads), apply(source), 'boundary fade ' + tile);
}

const unusual = [[[32768, 1]], [[0, -32769]], [[1, 2.5]], [[0, 3, 4]], [[0, 2 ** 32]], [[1, -3], [2, 1.5]]];
const rows = unusual.map(cells => [0, 0, 0, cells]);
packTerraces(rows);
rows.forEach((row, i) => assert.equal(row[3], unusual[i], 'no partial conversion or truncation'));
console.log('Shared atlas, exact terraces:', pairs, 'cells,', tiles.size, 'tiles,', rims.size, 'rim tiles');
