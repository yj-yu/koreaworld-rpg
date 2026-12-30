import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { browseNames, nameSearch } from '../public/app-ext/regional/district/query.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { romanizeKo as romanize } from '../src/road-name-roman.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url)));
const index = read('app-ext/regional-index.json');
const page = hash => read('korea/regional-pages/' + hash + '.json');
const options = query => ({
  query, signal: new AbortController().signal, romanize, pos: { x: 0, z: 0 }
});

test('abbreviated rural landmarks reuse the same name page as the original miss', async () => {
  for (const [query, label, area] of [
    ['봉평초교', '봉평초등학교', '강원 평창군'],
    ['임자고교', '임자고등학교', '전남광주 신안군'],
    ['영양주공APT', '영양주공아파트', '경북 영양군'],
    ['진부시외버스터미날', '진부시외버스터미널', '강원 평창군']
  ]) {
    const requests = [];
    const get = hash => { requests.push(hash); return page(hash); };
    assert.deepEqual((await lookup(index, options(query), get)).rows, []);
    const result = await nameSearch(index, options(query), get);
    assert.equal(requests.length, 2);
    assert.equal(requests[0], requests[1]);
    assert.equal(result.count, 1);
    assert.ok(result.rows.some(row => row[0] === label && index.areas[row[4]] === area));
  }
});

test('province and county restrictions survive alternate spelling', async () => {
  for (const query of ['평창군 / 봉평초교', '평창 봉평초교', '강원 평창군 봉평초교']) {
    let reads = 0;
    const result = await nameSearch(index, options(query), key => { reads++; return page(key); });
    assert.equal(result.count, reads);
    assert.ok(reads <= MAX_PAGES);
    assert.equal(result.rows[0][0], '봉평초등학교');
    assert.ok(result.rows.every(r => index.areas[r[4]] === '강원 평창군'));
  }
  const absent = await nameSearch(index, options('신안 / 봉평초교'), page);
  assert.deepEqual(absent.rows, []);
});

const samePage = { ...index, ko: [['봉', '봉힣', 'both']] };
const id = index.areas.indexOf('강원 평창군');
const school = ['봉평초등학교', 100, 0, 'school', id];

test('literal stops win, expanded names never open a second leaf', async () => {
  const stop = ['봉평초교입구', 200, 0, 'bus', id];
  const args = options('봉평초교');
  const direct = await nameSearch(samePage, args, () => [stop, school]);
  assert.deepEqual(direct.rows, [stop]);
  const separate = { ...index, ko: [['봉평초교', '봉평초교', 1], ['봉평초등', '봉평초등학교', 2]] };
  const result = await nameSearch(separate, args, key => key === 1 ? [] : assert.fail('extra page'));
  assert.deepEqual(result, { rows: [], partial: false, count: 1 });
});

test('a bookmark resumes the expanded result, without retaining the page', async () => {
  const rows = Array.from({ length: 20 }, (_, i) => [school[0], 100 + i, 0, 'school', id]);
  const args = options('평창군 / 봉평초교');
  let reads = 0;
  const get = () => { reads++; return rows; };
  const a = await browseNames(samePage, 'names', args, get);
  assert.ok(!JSON.stringify(a.pager).includes('school'));
  const b = await browseNames(samePage, 'names:next', { ...args, previous: a }, get);
  assert.deepEqual([...a.rows, ...b.rows], rows);
  const again = await browseNames(samePage, 'names:prev', { ...args, previous: b }, get);
  assert.deepEqual(again.rows, a.rows);
  assert.equal(reads, 3);
});

test('cancellation and incomplete literal searches never initiate an alias lookup', async () => {
  const controller = new AbortController();
  const args = options('봉평초교');
  await assert.rejects(nameSearch(samePage, { ...args, signal: controller.signal }, () => {
    controller.abort();
    return [school];
  }), { name: 'AbortError' });
  const catalog = { ...index, ko: Array.from({ length: MAX_PAGES + 1 }, (_, i) => ['봉', '봉힣', i]) };
  const result = await nameSearch(catalog, args, () => [school]);
  assert.equal(result.count, MAX_PAGES);
  assert.equal(result.partial, true);
  assert.deepEqual(result.rows, []);
});
