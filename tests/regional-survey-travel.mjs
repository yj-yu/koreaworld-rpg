import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { surveyLoader, createSignalPacks } from '../public/traffic-ext/signal-survey/packs.js';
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

  // Both a hung list and a hung tile get another chance on a later graph
  // query, without timers, duplicate requests or blocking the estimate.
  for (const stalled of ['index.json', ids[0] + '.bin']) {
    let attempts = 0, stale, finish;
    const retry = create((file, signal) => {
      if (file === stalled && ++attempts === 1) {
        stale = signal;
        return new Promise(resolve => { finish = resolve; });
      }
      return file === 'index.json' ? index : read(file);
    });
    visit(retry, ids[0], 0);
    await flush();
    for (let t = 1; t < 15; t++) assert.equal(visit(retry, ids[0], t), true);
    assert.equal(attempts, 1);
    assert.equal(stale.aborted, false);
    assert.equal(visit(retry, ids[0], 15), true);
    assert.equal(stale.aborted, true);
    await flush();
    assert.equal(attempts, 2);
    assert.equal(retry.late(), true);
    finish(null);
    await flush();
    assert.equal(visit(retry, ids[0], 45), true);
    await flush();
    assert.equal(attempts, 2);
    assert.equal(retry.late(), false);
  }
}

// Evict a tile while its response is in flight.
// The old payload must never reach the decoder.
{
  const tiles = new Map(), responses = [], decoded = [];
  const load = surveyLoader(tiles, (file, signal) => file === 'index.json'
    ? { tiles: ['1_2', '2_2'] } : new Promise(resolve => responses.push({ resolve, signal })),
    (id, data) => { decoded.push(id); return data; });
  load('1_2', 0);
  await flush();
  for (const id of ['3_2', '4_2', '5_2']) load(id, 1);
  const current = load('2_2', 1);
  load.prune();
  assert.equal(responses[0].signal.aborted, true);
  await flush();
  responses[1].resolve('new');
  responses[0].resolve('old');
  await flush();
  assert.deepEqual(decoded, ['2_2']);
  assert.equal(current.data, 'new');
}
