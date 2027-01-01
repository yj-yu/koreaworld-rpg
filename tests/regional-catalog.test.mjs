import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { romanizeKo } from '../src/road-name-roman.js';
import { labels } from '../public/app-ext/regional/guide.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { MAX_ROWS, MAX_PAGES, PAGE_BYTES, compact, boxDistance } from '../public/app-ext/regional/indexing.js';

const raw = readFileSync(new URL('../public/app-ext/regional-index.json', import.meta.url));
const catalog = JSON.parse(raw);
const root = new URL('../public/korea/regional-pages/', import.meta.url);
const read = hash => readFileSync(new URL(hash + '.json', root), 'utf8').replaceAll('\r\n', '\n');
const key = row => JSON.stringify(row);

test('all pages are reachable, bounded, and content addressed', () => {
  assert.ok(raw.length <= 65536);
  assert.equal(catalog.version, 1);
  assert.deepEqual(Object.keys(catalog.nearby).sort(), Object.keys(labels).sort());
  const alternate = JSON.parse(readFileSync(new URL('../public/app-ext/regional-initials.json', import.meta.url)));
  const hashes = new Set(alternate.initials.map(leaf => leaf.at(-1)));
  for (const table of [catalog.ko, catalog.en, ...Object.values(catalog.nearby)]) {
    for (const leaf of table) hashes.add(leaf.at(-1));
  }
  for (const [, , hash] of catalog.districts) hashes.add(hash);
  const walking = JSON.parse(readFileSync(new URL('../public/app-ext/regional/walking-index.json', import.meta.url)));
  for (const [, overrides] of Object.values(walking.groups)) {
    for (const value of Object.values(overrides)) if (typeof value === 'string') hashes.add(value);
  }
  const play = JSON.parse(readFileSync(new URL('../public/app-ext/regional/play-index.json', import.meta.url)));
  function addPlay(node) {
    if (typeof node === 'string') hashes.add(node);
    else { addPlay(node[2]); addPlay(node[3]); }
  }
  addPlay(play.tree);
  assert.equal(readdirSync(root).length, hashes.size);
  for (const hash of hashes) {
    assert.match(hash, /^[a-f0-9]{20}$/);
    const text = read(hash);
    assert.equal(createHash('sha256').update(text).digest('hex').slice(0, 20), hash);
    assert.ok(Buffer.byteLength(text) <= PAGE_BYTES);
    assert.ok(JSON.parse(text).length <= MAX_ROWS);
  }
});

test('every destination has consistent spatial, Hangul and Latin indexes', () => {
  const all = new Set();
  for (const [kind, leaves] of Object.entries(catalog.nearby)) {
    for (const leaf of leaves) {
      for (const row of JSON.parse(read(leaf.at(-1)))) {
        const [, x, z, type] = row;
        assert.equal(type, kind);
        assert.equal(boxDistance(leaf, { x, z }), 0);
        assert.ok(!all.has(key(row)));
        all.add(key(row));
      }
    }
  }
  assert.ok(all.size > 100000);
  // Both spatial categories are required. Each name index has exactly one
  // entry per reviewed pair, with no exception for other namesakes.
  const pairs = [
    ['보석사', 43889, 167728, '충남 금산군', 'temple', 'attraction'],
    ['부석사', -49907, 95704, '충남 서산시', 'temple', 'monument'],
    ['경주 계림', 197683, 192418, '경북 경주시', 'heritage', 'monument'],
    ['속초 조양동 유적', 142320, -68975, '강원 속초시', 'heritage', 'monument']
  ].map(([name, x, z, area, ...kinds]) => kinds.map(kind => {
    const district = catalog.areas.indexOf(area);
    assert.ok(district >= 0);
    const row = key([name, x, z, kind, district]);
    assert.ok(all.has(row), row);
    return row;
  }));
  for (const [table, latin] of [[catalog.en, true], [catalog.ko, false]]) {
    const remaining = new Set(all);
    let previous = '';
    for (const [start, end, hash] of table) {
      const rows = JSON.parse(read(hash));
      for (const row of rows) {
        const name = compact(latin ? romanizeKo(row[0]) : row[0]);
        assert.ok(remaining.delete(key(row)));
        assert.ok(name >= previous);
        assert.ok(name >= start && name <= end);
        previous = name;
      }
    }
    for (const [primary, other] of pairs) {
      assert.ok(!remaining.has(primary), primary);
      assert.ok(remaining.delete(other), other);
    }
    for (const row of remaining) {
      const name = JSON.parse(row)[0];
      assert.ok(latin ? !compact(romanizeKo(name)) : !/[가-힣]/.test(name));
    }
  }
});

test('island, mountain and inland searches respect the page budget', async t => {
  const samples = [
    ['Hongdo', -157557, 319651], ['Ulleung', 346308, 8914],
    ['Gapa', -62482, 487882], ['Deogyusan', 67800, 189000],
    ['Taebaek', 179400, 44500], ['Namhae', 80900, 302800]
  ];
  let maxBytes = 0, partial = 0, queries = 0;
  for (const [area, x, z] of samples) {
    const pos = { x, z };
    for (const kind of Object.keys(labels)) {
      let bytes = 0;
      const result = await lookup(catalog, {
        pos, kind, query: '', romanize: romanizeKo, signal: new AbortController().signal
      }, async hash => {
        const text = read(hash);
        bytes += Buffer.byteLength(text);
        return JSON.parse(text);
      });
      queries++;
      if (result.partial) partial++;
      maxBytes = Math.max(maxBytes, bytes);
      assert.ok(result.count <= MAX_PAGES);
      assert.ok(result.rows.length > 0 && result.rows.length <= 14, area + ' ' + kind);
      const distances = result.rows.map(([, a, b]) => Math.hypot(a - x, b - z));
      assert.deepEqual(distances, distances.slice().sort((a, b) => a - b));
      if (area === 'Hongdo' && kind === 'school') assert.match(result.rows[0][0], /홍도분교장/);
    }
  }
  t.diagnostic(JSON.stringify({ queries, maxBytes, partial, catalogBytes: raw.length }));
});
