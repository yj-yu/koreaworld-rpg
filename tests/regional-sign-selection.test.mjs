import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localBoards } from '../public/phone/transit/catalog.js';

test('nearest eight retain equal-distance boarding sides and the radius boundary', async () => {
  const signs = Array.from({ length: 15 }, (_, i) =>
    [i % 2 ? -6000 : 6000, 8000, 0, 0, '터미널', 'stop' + i, [i]]);
  signs.push([6001, 8000, 0, 0, 'outside']);
  const load = async key => key.startsWith('data/') ? { k: [0, 0] } : signs;
  const rows = await localBoards({ x: 0, z: 0 }, load);
  assert.deepEqual(rows.map(([s]) => s.ref), signs.slice(0,8).map(row => row[5]));
  assert.ok(rows.every(([s,d],i) => d === 1000 && s.routes[0] === i));
  assert.deepEqual(await localBoards({ x: 0, z: 0 }, load, 999.99), []);
});

test('two full tiles and a late closer platform agree with a stable full sort', async () => {
  const tiles = [[],[]];
  for (let i = 0; i < 1000; i++) {
    const x = i % 2 ? -1 : 1;
    tiles[i % 2].push([x * (1000 - i), i % 11, 0, 0, '마을입구', String(i)]);
  }
  const load = async key => key.startsWith('data/') ? { k: [0,0,-1,0] } :
    tiles[key.includes('bs_-1') ? 1 : 0];
  for (const x of [-81.8, 0, 5.7, 40, 77.3]) {
    const expected = tiles.flat().map(row => [row[5], (row[0]/10-x)**2 + (row[1]/10)**2])
      .sort((a,b) => a[1]-b[1]).slice(0,8);
    const actual = await localBoards({ x, z: 0 }, load);
    assert.deepEqual(actual.map(([s,d]) => [s.ref,d]), expected.map(([id,d]) => [id,Math.sqrt(d)]));
  }
});
