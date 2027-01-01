import assert from 'node:assert/strict';
import test from 'node:test';
import { districtDirectory } from '../scripts/regional-services/districts.mjs';
import { districtGuide } from '../public/app-ext/regional/district/guide.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { labels } from '../public/app-ext/regional/place.js';

function fixture() {
  const areas = ['', '강원 고성군', '경남 고성군', '경남 남해군', '세종시'];
  const compiler = districtDirectory(areas);
  const pages = new Map();
  const put = rows => {
    const key = String(pages.size).padStart(20, '0');
    pages.set(key, rows);
    return key;
  };
  const table = [];
  const leaf = rows => {
    compiler.add('school', table.length, rows);
    table.push([0, 0, 2000, 2000, put(rows)]);
  };
  leaf([['미지정', 0, 0, 'school', 0], ['가학교', 1, 1, 'school', 1],
    ['나학교', 2, 2, 'school', 1], ['다학교', 1000, 1000, 'school', 2]]);
  leaf([['라학교', 100, 100, 'school', 2]]);
  for (let i = 0; i < 6; i++) leaf([['마학교' + i, i, i, 'school', 3]]);
  const index = { areas, districts: compiler.finish(put), nearby: { school: table }, sources: { school: 'koies' } };
  const visits = [];
  const io = {
    loadIndex: async () => { visits.push('catalog'); return index; },
    loadPage: async hash => { visits.push(hash); return pages.get(hash); },
    lookup
  };
  const controller = new AbortController();
  const options = { enN: name => name, labels, pos: { x: 0, z: 0 }, signal: controller.signal };
  const browse = async key => {
    const next = await districtGuide('district:' + key, options, io);
    options.previous = next;
    return next;
  };
  return { browse, visits, controller, io, index, pages };
}

test('province and district menus show assigned totals without requesting spatial pages', async () => {
  const { browse, visits } = fixture();
  const start = await browse('open');
  assert.match(start.head, /강원 \(2\)/);
  assert.match(start.head, /경남 \(8\)/);
  assert.match(start.head, /세종시 \(0\)/);
  assert.deepEqual(visits, ['catalog']);
  assert.match((await browse('1')).head, /고성군 \(2\)/);
  assert.match((await browse('1:2')).head, /학교 \(2\)/);
  assert.equal(visits.length, 2);
  await browse('0');
  assert.equal(visits.length, 3);
});

test('mixed spatial leaves return only the chosen county, with nearby results first', async () => {
  const { browse, visits } = fixture();
  const result = await browse('1:2:school');
  assert.deepEqual(result.rows.map(row => row[0]), ['라학교', '다학교']);
  assert.match(result.rows[0][1], /경남 고성군/);
  assert.match(result.head, /data-region="district:1:2"/);
  assert.match(result.head, /access:choose/);
  assert.equal(visits.length, 4);
  const remaining = await browse('0:1:school');
  assert.deepEqual(remaining.rows.map(row => row[0]), ['가학교', '나학교']);
  assert.equal(visits.length, 6);
});

test('an explicit partial notice accompanies the three-page limit', async () => {
  const { browse, visits } = fixture();
  const result = await browse('1:3:school');
  assert.equal(visits.length, 5);
  assert.equal(result.rows.length, 3);
  assert.match(result.head, /3\/6/);
  assert.match(result.head, /일부 지역/);
});

test('a district may not read another province, a missing kind, or a bad page', async () => {
  const { browse, pages, index } = fixture();
  await assert.rejects(browse('1:1'), /Unknown district/);
  await assert.rejects(browse('1:2:bus'), /Unknown category/);
  await assert.rejects(browse('1:2:school:extra'), /Bad district/);
  const rows = pages.get(index.districts[1][2]);
  rows[0][2][0][2].push(99999);
  await assert.rejects(browse('1:2:school'), /Invalid district category/);
});

test('a cancelled province response cannot trigger spatial requests', async () => {
  const { browse, visits, controller, io } = fixture();
  const load = io.loadPage;
  io.loadPage = async hash => { controller.abort(); return load(hash); };
  await assert.rejects(browse('1:2:school'), { name: 'AbortError' });
  assert.equal(visits.length, 2);
});

test('county paging works without newer WebView built-ins', async () => {
  const { browse } = fixture();
  const at = Array.prototype.at, own = Object.hasOwn;
  try {
    Array.prototype.at = Object.hasOwn = undefined;
    const start = await browse('1:3:school');
    const next = await browse('next');
    const back = await browse('prev');
    assert.notDeepEqual(next.rows, start.rows);
    assert.deepEqual(back.rows, start.rows);
    assert.match(back.head, /남해군/);
  } finally {
    Array.prototype.at = at;
    Object.hasOwn = own;
  }
});
