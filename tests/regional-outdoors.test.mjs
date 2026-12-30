import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { outdoorRows } from '../scripts/regional-services/outdoors.mjs';
import { unpackSites } from '../scripts/regional-services/monuments.mjs';
import { labels, toRow } from '../public/app-ext/regional/place.js';
import { openDirectory } from '../public/app-ext/regional/district/directory.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';

const json = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url)));

test('dated categories keep a visible warning and do not expose contact details', () => {
  for (const [kind, file] of [['fishery', 'fishing'], ['restroom', 'restrooms']]) {
    const data = json('data/places/regional-' + file + '.json');
    const rows = [...outdoorRows(kind, data)];
    assert.ok(rows.length > (kind === 'fishery' ? 450 : 12000));
    assert.match(data.dates[0], /^2017-/);
    assert.match(data.dates[1], /^2020-/);
    const { name, x, z } = rows[0];
    const [, text] = toRow([name, x, z, kind], { [kind]: 'dataPortal' });
    assert.match(text, /2017~2020/);
    for (const change of [
      { license: 'unknown' }, { terms: '' }, { dates: ['2017-02-29', '2020-01-01'] },
      { dates: data.dates.toReversed() }, { rows: [[name, 0, 0]] },
      { rows: [['<b>표시</b>', 35, 127]] }, { rows: [[name, 35, 127, 'extra']] }
    ]) assert.throws(() => [...outdoorRows(kind, { ...data, ...change })]);
  }
});

test('heritage tiles restore negative coordinates and preserve safe qualifiers', () => {
  const index = { v: 1, tile: 16000, kinds: ['house'], classes: ['보물'] };
  const row = [0, 0.2, 15999.8, '고택<안채>', 0];
  const [point] = unpackSites('-1_-1', [row], index);
  assert.equal(point.name, '고택(안채)');
  assert.ok(Math.abs(point.z + 0.2) < 1e-8);
  assert.equal(point.x, -15999.8);
  assert.throws(() => [...unpackSites('../1', [row], index)]);
  assert.throws(() => [...unpackSites('0_0', [[0, -1, 0, '고택', 0]], index)]);
  assert.throws(() => [...unpackSites('0_0', [[1, 0, 0, '고택', 0]], index)]);
});

test('district browse reaches island and inland destinations without requesting other provinces', async () => {
  const index = json('public/app-ext/regional-index.json');
  const options = { labels, signal: new AbortController().signal, pos: { x: 0, z: 0 } };
  for (const [area, kind, match] of [
    ['대구 군위군', 'rail', /^군위역$/],
    ['대구 군위군', 'monument', /석굴/],
    ['경북 울릉군', 'restroom', /./],
    ['충북 증평군', 'restroom', /./],
    ['인천 옹진군', 'fishery', /./]
  ]) {
    const id = index.areas.indexOf(area);
    const province = index.districts.findIndex(([name]) => area.startsWith(name + ' '));
    const reads = [];
    const io = {
      loadIndex: async () => index, lookup,
      loadPage: async hash => {
        reads.push(hash);
        return json('public/korea/regional-pages/' + hash + '.json');
      }
    };
    const { result } = await openDirectory('district:' + province + ':' + id + ':' + kind, options, io);
    assert.equal(reads[0], index.districts[province][2]);
    assert.ok(reads.length <= MAX_PAGES + 1);
    assert.ok(result.rows.some(row => match.test(row[0])), area + ' ' + kind);
    assert.ok(result.rows.every(row => row[4] === id && row[3] === kind));
  }
});
