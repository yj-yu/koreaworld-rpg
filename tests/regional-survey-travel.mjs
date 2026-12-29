import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { surveyLoader } from '../public/traffic-ext/survey-loader.js';
import { createSignalPacks } from '../public/traffic-ext/signal-survey/packs.js';
import { createLimitPacks } from '../public/traffic-ext/speed-survey/packs.js';

for (const [region, create] of [['signals', createSignalPacks], ['speed', createLimitPacks]]) {
  const dir = new URL('../public/data/regional-' + region + '/', import.meta.url);
  const index = JSON.parse(readFileSync(new URL('index.json', dir)));
  const ids = index.tiles.slice(0, 24);
  const visit = (packs, id, time) => {
    const [x, z] = id.split('_').map(v => (Number(v) + 0.5) * 16000);
    return packs.ready(x, z, time);
  };
  const read = file => {
    const b = readFileSync(new URL(file, dir));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  };

  // The list is still on the wire when the player moves across several regions.
  let answer, lists = 0, bytes = 0;
  const files = [];
  const packs = create(file => {
    if (file === 'index.json') {
      lists++;
      return new Promise(resolve => { answer = resolve; });
    }
    files.push(file);
    const buffer = read(file);
    bytes += buffer.byteLength;
    return buffer;
  });
  for (const id of ids) {
    visit(packs, id, 0);
    await flush();
  }
  assert.equal(lists, 1);
  assert.equal(packs.size, 4);
  assert.equal(visit(packs, ids.at(-1), 2), true);
  answer(index);
  await flush();
  console.log(region, files.length, 'tiles fetched,', bytes, 'bytes');
  assert.deepEqual(files.sort(), ids.slice(-4).map(id => id + '.bin').sort());
  assert.equal(packs.late(), true);
  for (const id of ids.slice(-4)) assert.equal(visit(packs, id, 3), true);
  assert.equal(packs.late(), false);
}

// Evict a tile while its response is in flight.
// The old payload must never reach the decoder.
{
  const tiles = new Map(), responses = [], decoded = [];
  const load = surveyLoader(tiles, file => file === 'index.json'
    ? { tiles: ['1_2', '2_2'] } : new Promise(resolve => responses.push(resolve)),
    (id, data) => { decoded.push(id); return data; });
  load('1_2', 0);
  await flush();
  tiles.clear();
  const current = load('2_2', 1);
  await flush();
  responses[1]('new');
  responses[0]('old');
  await flush();
  assert.deepEqual(decoded, ['2_2']);
  assert.equal(current.data, 'new');
}
