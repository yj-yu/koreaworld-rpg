import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planTiles } from '../public/app-ext/regional/access/local-cells.js';
import { findLocal } from '../public/app-ext/regional/access/local-search.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const grid = read('app-ext/regional/bus-cells.json');
const stop = (name, x, z) => [name, '버스 정류장, 추정 위치', 'p', x, z];
const school = stop('화계초등학교', 76752, -15783);
const depot = stop('영월교통차고지', 130342, 43645);

// Each destination is still on the outward leg. Turning early sent riders
// to a different platform or made them walk from a preceding stop.
for (const [a, b, hops, routes] of [
  [stop('홍천터미널', 79534, -13591), school, 11, ['80']],
  [stop('홍천터미널', 79430, -13601), school, 11, ['80-1', '81', '82']],
  [depot, stop('어은골입구', 128995, 50607), 48, ['영월~조전리']],
  [depot, stop('모운동', 144704, 47554), 43, ['영월~주문리']],
]) {
  const ctx = { signal: new AbortController().signal, assetUrl: path => path, readTile: async file => read(file) };
  const { rides } = await findLocal(a, b, ctx, planTiles(grid, a, b));
  for (const no of routes) {
    assert.ok(rides.some(r => r.no === no && r.hops === hops && r.access === 0), no + ' to ' + b[0]);
  }
}
