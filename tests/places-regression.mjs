// Run with node --test tests/places-regression.mjs. No network or GPU needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import make from '../public/app-ext/search.js';
import { scaffoldContribution } from '../scripts/contrib.mjs';
import { reviewPlace } from '../scripts/lib/place-review.mjs';

const park = { name: '경복궁', region: '서울 종로구', lat: 37.575, lon: 126.9769 };
const empty = { jumpSpots: [], koreaJumpSpots: [], heroLandmarks: [], photoSpots: [] };

test('a decomposed contribution is normalized before sign length checks and English review', () => {
  const nfd = s => s.normalize('NFD');
  const doc = scaffoldContribution({
    ...park, id: 'palace-test', name: nfd('경복궁 국립고궁박물관'), region: nfd(park.region),
    desc: nfd('궁궐 박물관'), contributor: 'example',
  });
  assert.equal(doc.name, '경복궁 국립고궁박물관');
  assert.equal(doc.sign, doc.name);
  assert.equal(doc.description, '궁궐 박물관');
  assert.equal(doc.region, park.region);
  assert.deepEqual(reviewPlace({ ...park, name: nfd(park.name) }, [], empty,
    { '경복궁': 'Gyeongbokgung', '서울 종로구': 'Jongno' }).missing, []);
});

test('review flags an exact member of a nearby combined label without treating every substring as a duplicate', () => {
  const world = {
    ...empty,
    jumpSpots: [['광화문,경복궁', null, 126.9769, 37.5735]],
    heroLandmarks: [
      { ...park, id: 'other', name: '경복궁역, 광화문역', lat: park.lat + .001 },
      { ...park, id: 'far', name: '광화문, 경복궁', lat: park.lat + .01 },
      { ...park, id: 'near', name: '광화문, 경복궁', lat: park.lat + .001 },
      { ...park, id: 'same', name: '경 복 궁', lat: park.lat + .002 },
    ],
  };
  const { matches } = reviewPlace(park, [], world, {});
  assert.deepEqual(matches.map(m => [m.source, m.sameName, m.grouped]), [
    ['heroLandmarks/same', true, false],
    ['heroLandmarks/near', false, true],
    ['jumpSpots', false, true],
  ]);
});

function search(t, pool) {
  // Isolate the public search manager from the renderer and network.
  const doc = { getElementById: () => ({ dataset: { f: '' } }) };
  const win = { __i18n: { en: () => '' } };
  const prior = [globalThis.document, globalThis.window];
  t.after(() => {
    for (const [i, key] of ['document', 'window'].entries()) {
      if (prior[i] === undefined) delete globalThis[key];
      else globalThis[key] = prior[i];
    }
  });
  globalThis.document = doc;
  globalThis.window = win;
  const { createSearchManager } = make({
    getSh: () => ({ ui: { srch: { ids: 'root,input,list,ce,nv,kk,tab' } } }),
    parseExternalMapInput: () => null, rankSearchMatch: (_, q, km) => km,
    romanizeKo: () => '', matchTok: (s, initials, q) => s.includes(q) || initials.includes(q),
    toChoseong: s => s.replaceAll('경복궁', 'ㄱㅂㄱ'),
  });
  const map = { pool };
  const manager = createSearchManager({
    manifest: { origin: { lat: 37, lon: 127, kx: 90000, kz: 111000 }, zones: [] },
    map, bridges: [], st: { pos: { x: 0, z: 0 } },
  });
  return { map, win, suggest: manager.suggest };
}

const pin = { n: '경복궁', s: '종로구', c: 'l', x: 0, z: 0 };
test('both Unicode forms and initials find one nearby pin but preserve distant namesakes', async t => {
  const { suggest } = search(t, [pin, { ...pin, n: pin.n.normalize('NFD'), x: 90 }, { ...pin, x: 420 }]);
  for (const q of [pin.n, pin.n.normalize('NFD'), 'ㄱㅂㄱ', '종로구 경복궁']) {
    assert.deepEqual((await suggest(q)).map(row => row[3]), [0, 420]);
  }
});

test('late English names are searchable without closing the search manager', async t => {
  const { map, win, suggest } = search(t, [pin]);
  assert.equal((await suggest('palace')).length, 0);
  win.__i18n.en = () => 'Palace';
  assert.equal((await suggest('palace')).length, 1);
  map.pool = [{ ...pin, en: 'Café Museum' }];
  map.onExtend();
  for (const q of ['Cafe Museum', 'Café Museum', '종로구 café']) {
    assert.equal((await suggest(q)).length, 1);
  }
});

test('map refreshes read only newly appended places and handle a shorter pool', async t => {
  let reads = 0;
  const pool = [{ ...pin, get en() { reads++; return 'Palace'; } }];
  const { map, suggest } = search(t, pool);
  assert.equal((await suggest('palace')).length, 1);
  pool.push({ ...pin, n: '경포해수욕장', en: 'Gyeongpo Beach', x: 210000 });
  map.onExtend();
  map.onExtend();
  assert.equal((await suggest('beach')).length, 1);
  assert.equal(reads, 1, 'a second refresh must not normalize old names again');
  pool.length = 0;
  pool.push({ ...pin, n: '독도박물관', en: 'Dokdo Museum', x: 390000 });
  map.onExtend();
  assert.equal((await suggest('dokdo')).length, 1);
});
