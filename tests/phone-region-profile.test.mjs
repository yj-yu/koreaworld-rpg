import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import * as ECO from '../public/lib/kr-life-economy.js';
import { createDongs } from '../public/app-ext/kr-dongs.js';

// Exercise the actual phone callback without booting the phone's DOM and optional apps.
const src = readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
const callback = src.match(/const curReg = ([\s\S]*?\n  });/)[1];
const unexpected = () => assert.fail('unexpected fallback');
function phone(areaAt, where = unexpected, llNow = unexpected) {
  const context = { ECO, G: { areaAt }, P: { x: 100, z: -200 }, $: where, llNow };
  return runInNewContext(callback, context);
}

test('ambiguous names use the map province before reading any translated display text', () => {
  for (const [sido, gu, dong, profile] of [
    ['강원', '양양군', '서면', 'gangwon'],
    ['강원', '화천군', '상서면', 'gangwon'],
    ['경기', '여주시', '세종대왕면', 'gyeonggi'],
    ['경기', '광주시', '경안동', 'gyeonggi'],
    ['광주', '동구', '충장동', 'gwangju'],
    ['부산', '강서구', '대저1동', 'busan'],
  ]) {
    const current = phone((x, z) => {
      assert.deepEqual([x, z], [100, -200]);
      return { sido, gu, dong };
    });
    assert.equal(current(), ECO.REGIONS[profile]);
  }
});

test('the same phone changes profile across districts and preserves the Seoul premium', () => {
  const area = { sido: '서울', gu: '강남구' };
  const current = phone(() => area);
  for (const gu of ['강남구', '서초구', '송파구', '용산구']) {
    area.gu = gu;
    assert.equal(current(), ECO.REGIONS.gangnam);
  }
  area.gu = '중구';
  assert.equal(current(), ECO.REGIONS.seoul);
  area.sido = '대구';
  assert.equal(current(), ECO.REGIONS.daegu);
});

test('before the index arrives or outside coverage, keep text and coordinate fallbacks', () => {
  const hud = () => ({ textContent: '속초시, 강원' });
  for (const areaAt of [undefined, () => null, () => ({}), () => ({ sido: '미상' })]) {
    assert.equal(phone(areaAt, hud)(), ECO.REGIONS.gangwon);
  }
  assert.equal(phone(() => null, () => ({ textContent: 'Jeju' }), () => ['33.450', '126.520'])(), ECO.REGIONS.jeju);
});

test('every published non-Seoul representative point resolves to its indexed province', () => {
  const data = JSON.parse(readFileSync(new URL('../public/data/kr-dong-points.json', import.meta.url)));
  const points = Buffer.from(data.p, 'base64'), grid = createDongs(data);
  let area;
  const current = phone(() => area);
  const provinces = new Set();
  for (let i = 0; i < points.length; i += 6) {
    area = grid.at(33 + points.readUInt16LE(i) / 10000, 124 + points.readUInt16LE(i + 2) / 8000);
    assert.equal(current().label, area.sido, area.place);
    provinces.add(area.sido);
  }
  assert.deepEqual(provinces, new Set(data.sido.filter(s => s !== '서울')));
});
