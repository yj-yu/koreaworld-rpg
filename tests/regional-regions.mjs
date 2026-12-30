import assert from 'node:assert/strict';
import { regionFor } from '../public/npc/regions.js';

const centres = [
  ['busan', 35.1, 129.03], ['daegu', 35.87, 128.6],
  ['incheon', 37.47, 126.62], ['gwangju', 35.15, 126.91],
  ['daejeon', 36.35, 127.38], ['ulsan', 35.54, 129.33],
  ['sejong', 36.5, 127.26], ['suwon', 37.28, 127.01],
  ['gangneung', 37.76, 128.9], ['cheongju', 36.64, 127.49],
  ['gongju', 36.46, 127.12], ['jeonju', 35.82, 127.15],
  ['mokpo', 34.79, 126.39], ['andong', 36.57, 128.73],
  ['tongyeong', 34.84, 128.42], ['jeju', 33.5, 126.53],
];
const packs = centres.map(([id, lat, lon]) => {
  const pack = regionFor(lat, lon);
  assert.equal(pack?.id, id);
  assert.ok(Object.isFrozen(pack));
  assert.equal(regionFor(lat + .001, lon), pack);
  return pack;
});
for (const key of ['name', 'work', 'opening', 'reply', 'food', 'errand']) {
  assert.ok(packs.every(pack => typeof pack[key] === 'string' && pack[key].trim()));
  assert.equal(new Set(packs.map(pack => pack[key])).size, centres.length);
}
for (const position of [
  [37.566, 126.978], [37.5, 126.83], [37.45, 127.05], [37.3, 126.5],
  [129.03, 35.1], [NaN, 126.53], [33.5, Infinity], [null, null], [],
]) assert.equal(regionFor(...position), null);
