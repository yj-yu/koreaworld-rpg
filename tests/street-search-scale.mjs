import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { streetGraph, findWay } from '../public/nav/street-graph.js';

test('single street zero, shared cells and distant coordinates keep separate ordered buckets', () => {
  const road = (i, j, offset = 0) => [3, 8, i * 200 + 10, j * 200 + 10 + offset, i * 200 + 90, j * 200 + 10 + offset];
  const rows = [road(0, 0), road(-1, 0), road(-1, 0, 20), road(-1, 0, 40),
    road(1, -32768), road(-1, 32768), road(0, -1)];
  const { lines } = streetGraph([{ roads: rows }]);
  const ids = (x, z, r = 0) => {
    const result = [];
    lines.near(x, z, r, i => result.push(i));
    return result;
  };
  assert.deepEqual(ids(0, 0), [0]);
  assert.deepEqual(ids(-1, 50), [1, 2, 3]);
  assert.deepEqual(ids(0, 0, 1), [1, 2, 3, 6, 0]);
  assert.deepEqual(ids(200, -32768 * 200), [4]);
  assert.deepEqual(ids(-200, 32768 * 200), [5]);
});

test('equal priority paths across 2,401 intersections preserve every turn', () => {
  const roads = [];
  for (let i = 0; i <= 48; i++) {
    const east = [3, 8], south = [3, 8];
    for (let j = 0; j <= 48; j++) {
      east.push(j * 50, i * 50);
      south.push(i * 50, j * 50);
    }
    roads.push(east, south);
  }
  const graph = streetGraph([{ roads }]);
  for (const mode of ['walk', 'drive']) {
    const { pts, len, end } = findWay(graph, [2, 0], [2397, 2400], { mode });
    assert.equal(len, 4795);
    assert.equal(end, 0);
    // With equal child scores the original queue advances the left child.
    const turns = pts.slice(1).map(([x], i) => x === pts[i][0] ? 'S' : 'E').join('');
    assert.equal(turns, 'ES' + 'SE'.repeat(47));
  }
});

test('Busan pack and national atlas preserve the long partial approach in both modes', async () => {
  const file = path => readFileSync(new URL('../public/' + path, import.meta.url));
  const { roads } = JSON.parse(file('data/korea-atlas.json'));
  let way;
  globalThis.fetch = async () => new Response(file('korea/r_11_16.bin'));
  globalThis.self = { postMessage(message) { way = message.way; } };
  await import('../public/nav/street-route-worker.js');
  let end = 0;
  const ends = Uint32Array.from(roads, row => end += row.length);
  await self.onmessage({ data: { base: [{ flat: Float32Array.from(roads.flat()), ends, regional: true, reach: 600 }] } });
  for (const [mode, metres, mid] of [
    ['drive', 25825.65, [184283.6, 268330.3]],
    ['walk', 26362.86, [183531.3, 268066.4]],
  ]) {
    way = null;
    await self.onmessage({ data: {
      from: [176750, 257000], to: [191250, 271500], options: { mode },
      local: { flat: new Float32Array(), ends: new Uint32Array() },
      tiles: [[11, 16, 'korea/r_11_16.bin']],
    } });
    // Each correction of a road in Busan moves these by a few metres. Another route would be off by hundreds.
    assert.ok(Math.abs(way.len - metres) < 60, `${mode}: ${way.len} m`);
    assert.ok(Math.abs(way.end - 1629.50) < 20, `${mode}: ends ${way.end} m away`);
    const [x, z] = way.pts[way.pts.length >> 1];
    assert.ok(Math.hypot(x - mid[0], z - mid[1]) < 300, `${mode}: halfway at ${x}, ${z}`);
  }
});
