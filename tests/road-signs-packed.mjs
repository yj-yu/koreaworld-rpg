import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { collectSigns, decodeTile, packSigns, TILE } from '../public/props-ext/road-signs/codec.js';
import { createSignTiles } from '../public/props-ext/road-signs/tiles.js';

function visible(tile, px, pz, r) {
  const out = [];
  collectSigns(tile.shields, px, pz, r, out);
  collectSigns(tile.boards, px, pz, r, out);
  return out;
}

function original(tile, px, pz, r) {
  const out = [];
  const add = (x, z, row, board) => {
    const d = (x - px) ** 2 + (z - pz) ** 2;
    if (d < r * r) out.push([d, row, board]);
  };
  for (const s of tile.shields) add(s[0], s[1], s, 0);
  for (const b of tile.boards) add(b.x, b.z, b, 1);
  return out;
}

test('Every sign and its neighbours retain their exact render data and order', () => {
  const read = id => JSON.parse(readFileSync(new URL('../public/data/road-signs/' + id + '.json', import.meta.url)));
  const { tiles } = read('index');
  let shields = 0, boards = 0, checks = 0;
  for (const id of tiles) {
    const rows = read(id);
    const eager = decodeTile(id, rows), packed = packSigns(id, rows);
    shields += rows.s.length;
    boards += rows.b.length;
    function compare(x, z) {
      assert.deepEqual(visible(packed, x, z, 1000), original(eager, x, z, 1000), id);
      checks++;
    }
    for (const [x, z] of eager.shields) compare(x, z);
    for (const { x, z } of eager.boards) compare(x, z);
    const [gx, gz] = id.split('_').map(Number);
    for (const dx of [0, 1]) for (const dz of [0, 1]) compare((gx + dx) * TILE, (gz + dz) * TILE);
  }
  console.log({ tiles: tiles.length, shields, boards, checks });
});

test('Unsorted input, strict 1 km boundaries, repeated positions and advance boards', () => {
  const rows = {
    s: [[20000, 0, 0, 10, 'e10'], [0, 0, 359, 200, 'p1005'], [1, 0, 0, 10, 'n3']],
    b: [[0, 0, 359, 200, '진주IC', '23', '진주;사천', 1], [0, 0, 359, 200, '진주IC', '', '', 0]],
  };
  const tile = packSigns('-1_0', rows);
  const eager = decodeTile('-1_0', rows);
  for (const x of [-1000, 0, 999.99, 1000, 1000.1, 1000.2]) {
    assert.deepEqual(visible(tile, x - TILE, 0, 1000), original(eager, x - TILE, 0, 1000));
  }
  assert.throws(() => packSigns('0_0', { s: [], b: [[0, 0, 360, 10, '', '', '', 0]] }), /Bad road sign/);
});

test('Evicted or disposed tiles never expand a late response', async () => {
  for (const dispose of [false, true]) {
    let answer;
    const wait = new Promise(resolve => { answer = resolve; });
    let opened = 0;
    const cache = createSignTiles(file => file === 'index.json' ? { size: TILE, tiles: ['0_0'] } : wait,
      Date.now, () => { opened++; return {}; });
    const tick = () => new Promise(resolve => setImmediate(resolve));
    cache.near(5000, 5000, 1000, () => {});
    await tick();
    if (dispose) cache.dispose();
    else for (let i = 1; i <= 4; i++) cache.near(i * TILE + 5000, 5000, 1000, () => {});
    answer({ s: [], b: [] });
    await tick();
    assert.equal(opened, 0);
    assert.equal(cache.version, 0);
    cache.dispose();
  }
});
