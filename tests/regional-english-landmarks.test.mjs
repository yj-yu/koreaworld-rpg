import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nameSearch, browseNames } from '../public/app-ext/regional/district/query.js';
import { regionalGuide } from '../public/app-ext/regional/guide.js';
import { englishFacility } from '../public/app-ext/regional/place.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { romanizeKo as romanize } from '../src/road-name-roman.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url)));
const index = read('app-ext/regional-index.json');
const args = query => ({ query, romanize, pos: { x: 0, z: 0 }, signal: new AbortController().signal });

test('a translated ending can use the already downloaded romanized name page', async () => {
  for (const [query, name, district] of [
    ['Dokdo Museum', '독도박물관', '경북 울릉군'],
    ['Bongpyeong Elementary School', '봉평초등학교', '강원 평창군'],
    ['Imja High School', '임자고등학교', '전남광주 신안군']
  ]) {
    const hashes = [];
    const get = hash => {
      hashes.push(hash);
      return read('korea/regional-pages/' + hash + '.json');
    };
    const before = await lookup(index, args(query), get);
    assert.deepEqual(before.rows, [], query);
    for (const input of [query, district + ' / ' + query.toUpperCase()]) {
      const result = await nameSearch(index, args(input), get);
      assert.equal(result.count, 1);
      assert.ok(result.rows.some(row => row[0] === name && index.areas[row[4]] === district), input);
    }
    assert.equal(hashes.length, 3);
    assert.equal(new Set(hashes).size, 1);
  }
});

const catalog = { ...index, en: [['a', 'z', 'leaf']] };
const county = index.areas.indexOf('경북 울릉군');
const museum = ['독도박물관', 1, 2, 'museum', county];

test('literal English names win, unknown districts stay empty and no second page is read', async () => {
  const literal = ['Dokdo Museum', 10, 10, 'museum', county];
  const query = args('Dokdo Museum');
  assert.deepEqual((await nameSearch(catalog, query, () => [museum, literal])).rows, [literal]);
  const other = await nameSearch(catalog, args('강원 평창군 / Dokdo Museum'), () => [museum]);
  assert.deepEqual(other.rows, []);
  const split = { ...catalog, en: [['a', 'dokdoc', 'alias'], ['dokdod', 'z', 'literal']] };
  const seen = [];
  const result = await nameSearch(split, query, hash => { seen.push(hash); return []; });
  assert.deepEqual(seen, ['literal']);
  assert.deepEqual(result.rows, []);
});

test('English alias pagination stays scoped and preserves tied names', async () => {
  const pins = Array.from({ length: 18 }, () => [...museum]);
  const options = args('울릉군 / Dokdo Museum');
  let reads = 0;
  const get = () => { reads++; return pins; };
  const first = await browseNames(catalog, 'names', options, get);
  const second = await browseNames(catalog, 'names:next', { ...options, previous: first }, get);
  const back = await browseNames(catalog, 'names:prev', { ...options, previous: second }, get);
  assert.equal(first.rows.length, 14);
  assert.equal(second.rows.length, 4);
  assert.deepEqual(back.rows, first.rows);
  assert.equal(reads, 3);
});

test('regional guide resolves named facilities without extra page requests', async t => {
  const seen = [];
  t.mock.method(globalThis, 'fetch', async url => {
    seen.push(url.pathname);
    return new Response(readFileSync(url));
  });
  for (const [query, name, district] of [
    ['Gyodong Pharmacy', '교동약국', '인천 강화군'],
    ['Namgung Clinic', '남궁의원', '인천 강화군'],
    ['Isarang Dental Clinic', '이사랑치과의원', '인천 강화군'],
    ['Gilsang Korean Medicine Clinic', '길상한의원', '인천 강화군'],
    ['Bora Bookstore', '보라서점', '전남광주 화순군'],
    ['Mallipo Gas Station', '만리포주유소', '충남 태안군'],
    ['Iwon Petrol Station', '이원주유소', '충남 태안군'],
    ['Toseong Rice Cake Mill', '토성떡방앗간', '강원 철원군'],
    ['Seongju-eup Farm Machinery Rental', '성주읍 농기계 임대소', '경북 성주군'],
    ['Pyeonghwa Village', '평화마을', '강원 인제군'],
    ['Hwagang Homestay', '화강민박', '강원 철원군'],
    ['Yeondo Grocery Store', '연도슈퍼', '인천 옹진군'],
    ['Gogu Fishing Spot', '고구낚시터', '인천 강화군'],
    ['Sahangpogu Public Restroom', '사항포구 공중화장실', '인천 옹진군'],
    ['Jangchon Public Toilet', '장촌 공중화장실', '인천 옹진군'],
    ['Daero Auto Repair Shop', '대로자동차공업사', '인천 옹진군'],
    ['Ari Park', '아리공원', '강원 화천군'],
    ['Goam Children’s Park', '고암어린이공원', '충남 홍성군'],
    ['Noam Neighbourhood Park', '노암근린공원', '충북 증평군'],
    ['Imja Tourist Information Centre', '임자 관광안내소', '전남광주 신안군'],
    ['Gaetgol Recreation Forest', '갯골자연휴양림', '강원 인제군'],
    ['Gosan Natural Recreation Forest', '고산자연휴양림', '전북 완주군'],
    ['Seomyeon Community Service Center', '서면행정복지센터', '강원 홍천군'],
    ['Gosan Recreational Forest', '고산자연휴양림', '전북 완주군'],
    ['Geojin Traditional Market', '거진전통시장', '강원 고성군'],
    ['Seohwa Tennis Court', '서화테니스장', '강원 인제군'],
    ['Mansari Village Hall', '만사리 마을회관', '충남 예산군'],
    ['Gyeongcheondae Tourist Information Office', '경천대 관광안내센터', '경북 상주시'],
    ['Balhyo Culture Park', '발효문화공원', '충북 괴산군'],
    ['Cheonjugyo History Park', '천주교역사공원', '충남 홍성군'],
    ['Saenggeuk Pocket Park', '생극소공원', '충북 음성군'],
    ['Hari Waterfront Park', '하리수변공원', '강원 양구군'],
    ['Dumo Sports Park', '두모체육공원', '전남광주 신안군'],
    ['Wasu Market', '와수시장', '강원 철원군'],
    ['Hwagang Cultural Center', '화강문화센터', '강원 철원군'],
    ['Jindohyangto Cultural Hall', '진도향토문화회관', '전남광주 진도군'],
    ['Hail Welfare Center', '하일복지관', '경남 고성군'],
    ['Seomyeon Administrative Welfare Center', '서면행정복지센터', '강원 홍천군'],
    ['Biin Gateball Court', '비인 게이트볼장', '충남 서천군'],
    ['Dambit Swimming Pool', '담빛수영장', '전남광주 담양군'],
    ['Sanneoul Baseball Field', '산너울 야구장', '충남 서천군'],
    ['Onsan Sports Ground', '온산운동장', '울산 울주군'],
    ['Goun Gymnasium', '고운체육관', '경남 함양군'],
    ['Haeje Soccer Field', '해제축구장', '전남광주 무안군'],
    ['Songcheon Park Golf Course', '송천 파크골프장', '경북 영덕군'],
    ['Jinbomunhwa Sports Center', '진보문화체육센터', '경북 청송군'],
    ['Jo-jong  PUBLIC sports CENTER', '조종국민체육센터', '경기 가평군']
  ]) {
    seen.length = 0;
    const { rows } = await regionalGuide('names', args(query));
    assert.ok(rows.some(row => row[0] === name && row[1].includes(district)), query);
    assert.equal(seen.length, 2, query);
    assert.ok(seen[0].endsWith('/regional-index.json'));
    assert.match(seen[1], /\/regional-pages\/[0-9a-f]{20}\.json$/);
  }
});

test('English facility searches keep exact names, categories and district boundaries', async () => {
  const local = index.areas.indexOf('강원 화천군');
  const park = ['아리공원', 7, 8, 'park', local];
  const stop = ['아리공원', 1, 2, 'bus', local];
  const gate = ['아리공원입구', 1, 2, 'park', local];
  const remote = ['아리공원', 2, 3, 'park', county];
  const literal = ['Ari Park', 20, 20, 'park', local];
  const page = [stop, remote, park, gate];
  const search = async (text, rows) => (await nameSearch(catalog, args(text), () => rows)).rows;
  assert.deepEqual(await search('Ari Park', [...page, literal]), [literal]);
  assert.deepEqual(await search('Ari Park', page), [remote, park]);
  assert.deepEqual(await search('Hwacheon County / Ari Park', page), [park]);
  assert.deepEqual(await search('울릉군 / Ari Park', page), [remote]);
  assert.deepEqual(await search('Ari Park', [stop, gate]), []);
  assert.deepEqual(await search('Ari Park', [['Arigongwon', 1, 2, 'park', local]]), []);
});

test('a fuel sign and a public restroom can share an exact registered name', async () => {
  const sign = ['만리포주유소', 60, 80, 'fuel', county];
  const toilet = ['만리포주유소', 0, 0, 'restroom', county];
  const stop = ['만리포주유소', 5, 5, 'bus', county];
  const page = [toilet, stop, sign];
  for (const query of ['Mallipo Gas Station', 'Mallipo Petrol Station']) {
    let reads = 0;
    const found = await nameSearch(catalog, args(query), () => { reads++; return page; });
    assert.deepEqual(found.rows, [sign]);
    assert.equal(reads, 1);
    const absent = await nameSearch(catalog, args(query), () => [toilet, stop]);
    assert.deepEqual(absent.rows, []);
  }
});

test('facility fallback rejects unqualified types and respects cancellation and page boundaries', async () => {
  for (const text of ['Park', 'Sports Park', "Children's Park", 'Traditional Market', 'Public Sports Centre',
    'Natural Recreation Forest', 'Community Service Centre', 'Farm Machinery Rental', 'Dental Clinic',
    'Korean Medicine Clinic', 'Public Restroom', 'Gas Station', 'Rice Cake Mill', '123 Park', 'Ab Park', 'Ari <park>', 'A'.repeat(100) + ' Park']) {
    assert.equal(englishFacility(text, romanize), undefined, text);
  }
  assert.equal(englishFacility('Ari Park'), undefined);
  const split = { ...catalog, en: [['a', 'arih', 'expanded'], ['arii', 'z', 'literal']] };
  const seen = [];
  await nameSearch(split, args('Ari Park'), id => { seen.push(id); return []; });
  assert.deepEqual(seen, ['literal']);
  const ctrl = new AbortController();
  await assert.rejects(nameSearch(catalog, { ...args('Ari Park'), signal: ctrl.signal }, () => {
    ctrl.abort();
    return [];
  }), { name: 'AbortError' });
});

test('facility matches paginate after excluding closer same-name stops', async () => {
  const park = ['아리공원', 7, 8, 'park', county];
  const pins = Array.from({ length: 18 }, () => [...park]);
  const options = args('울릉군 / Ari Park');
  let reads = 0;
  const get = () => { reads++; return [['아리공원', 1, 2, 'bus', county], ...pins]; };
  const first = await browseNames(catalog, 'names', options, get);
  const second = await browseNames(catalog, 'names:next', { ...options, previous: first }, get);
  const back = await browseNames(catalog, 'names:prev', { ...options, previous: second }, get);
  assert.equal(first.rows.length, 14);
  assert.deepEqual([...first.rows, ...second.rows], pins);
  assert.deepEqual(back.rows, first.rows);
  assert.equal(reads, 3);
});
