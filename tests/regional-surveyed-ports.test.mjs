import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { regionalGuide } from '../public/app-ext/regional/guide.js';
import { findPorts } from '../public/app-ext/regional/ports.js';
import { PAGE_BYTES } from '../public/app-ext/regional/indexing.js';
import { romanizeKo as romanize } from '../src/road-name-roman.js';
import { ports } from '../scripts/regional-services/surveyed-ports.mjs';

const bytes = readFileSync('public/app-ext/regional-ports.json');
const page = JSON.parse(bytes);
const args = query => ({ query, signal: new AbortController().signal, romanize, pos: { x: 135280, z: -88908 } });

test('the fishing port survey reproduces a single bounded search page', t => {
  assert.ok(bytes.length <= PAGE_BYTES);
  assert.deepEqual(ports(), page);
  assert.equal(new Set(page.rows.map(([, x, z]) => x + ',' + z)).size, page.rows.length);
  const counties = page.areas.filter(a => a.endsWith('군'));
  const countyRows = page.rows.filter(r => page.areas[r[3]].endsWith('군'));
  assert.ok(counties.length >= 25 && countyRows.length >= 400);
  t.diagnostic(JSON.stringify({ districts: page.areas.length, ports: page.rows.length,
    counties: counties.length, countyRows: countyRows.length, gzip: gzipSync(bytes).length }));
});

test('a port request leaves the existing bus name intact and does not fetch the national catalogue', async t => {
  const reads = [];
  t.mock.method(globalThis, 'fetch', async url => {
    reads.push(url);
    return new Response(readFileSync(url));
  });
  const menu = await regionalGuide('menu', args(''));
  assert.match(menu.head, /data-region=ports>어항 찾기/);
  assert.deepEqual(reads, []);
  const regular = await regionalGuide('names', args('가진항'));
  assert.ok(regular.rows.some(s => s[0] === '가진항입구'));
  assert.ok(reads.every(url => !String(url).includes('regional-ports')));
  const expected = ['가진항', '어항 인근, 강원 고성군, 2017년 조사', 'p', 135280, -88908];
  const fromButton = await regionalGuide('ports', args(''));
  assert.deepEqual(fromButton.rows[0], expected);
  assert.equal(fromButton.rows.length, 14);
  for (const text of ['어항 가진항', '어항 강원 고성군 ㄱㅈㅎ', 'Fishing Port Gajin', '어항']) {
    reads.length = 0;
    const result = await regionalGuide('names', { ...args(text), assetUrl: f => 'https://assets.invalid/' + f });
    assert.deepEqual(reads, [new URL('../public/app-ext/regional-ports.json', import.meta.url)]);
    assert.deepEqual(result.rows[0], expected);
    assert.ok(result.rows.length <= 14);
    assert.match(result.head, /150m/);
    assert.deepEqual(Object.keys(result).sort(), ['head', 'rows']);
  }
});

test('every name is reachable and nearest results agree with a full distance sort', () => {
  for (const [name, x, z, area] of page.rows) {
    const own = findPorts(page, name, { pos: { x, z } });
    assert.deepEqual(own[0].slice(2), ['p', x, z]);
    if (name.includes(' ')) {
      const qualified = findPorts(page, page.areas[area] + ' ' + name, { pos: { x, z } });
      assert.deepEqual(qualified[0], own[0]);
    }
  }
  for (const [, x, z] of page.rows.filter((_, i) => i % 13 === 0)) {
    const metric = ([, u, v]) => (u - x) ** 2 + (v - z) ** 2;
    const nearest = page.rows.toSorted((a, b) => metric(a) - metric(b)).slice(0, 14);
    const actual = findPorts(page, '', { pos: { x, z } });
    assert.deepEqual(actual.map(r => r.slice(3)), nearest.map(r => r.slice(1, 3)));
  }
});

test('reject malformed input, interrupted reads and oversized split transfers', async t => {
  const row = page.rows[0];
  for (const invalid of [['<b>', ...row.slice(1)], [row[0], 0, 0, -1, 2017],
    [row[0], 0, 0, 0, 2001], [row[0], 0, Infinity, 0, 2022]]) {
    assert.throws(() => findPorts({ ...page, rows: [invalid] }, '', args('')));
  }
  const controller = new AbortController();
  t.mock.method(globalThis, 'fetch', async () => new Response(new ReadableStream({
    start(out) {
      out.enqueue(new Uint8Array(PAGE_BYTES));
      out.enqueue(new Uint8Array(1));
      out.close();
    }
  })));
  await assert.rejects(regionalGuide('names', args('어항')), /Oversize/);
  controller.abort();
  await assert.rejects(regionalGuide('names', { ...args('어항'), signal: controller.signal }), { name: 'AbortError' });
});
