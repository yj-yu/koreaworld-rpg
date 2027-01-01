import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BONGYANG } from '../public/app-ext/regional/access/bongyang-guide.js';
import { BOARDING_BUFFER, afterMissed, bongyangNightGuide, serviceRows } from '../public/app-ext/regional/access/bongyang-night.js';

const source = JSON.parse(readFileSync('data/transit/regional-trains.json'));
const game = JSON.parse(readFileSync('public/data/regional-trains.json'));
const byName = new Map(game.stations.map(([name, x, z]) => [name, [name, x, z]]));
const fromIndex = source.stations.findIndex(([name]) => name === BONGYANG.name);
const places = source.stations.filter(([, , , en]) => en !== BONGYANG.en)
  .map(([name]) => byName.get(name));
const ids = new Map(places.map((place, id) => [place[0], id]));
const rail = {
  v: 1,
  from: [BONGYANG.name, '기차역', 'p', BONGYANG.x, BONGYANG.z],
  places,
  trips: source.trains.flatMap(([type, number, mask, , stops]) => {
    const at = stops.findIndex(([id]) => id === fromIndex);
    if (at < 0 || at === stops.length - 1) return [];
    return [[mask, type, number, stops[at][2], ...stops.slice(at + 1)
      .flatMap(([id, arrival]) => [ids.get(source.stations[id][0]), arrival])]];
  }),
};
const anchor = [BONGYANG.name, '기차역', 'p', BONGYANG.x, BONGYANG.z];
const context = { signal: { aborted: false }, enN: name => name, kept: [] };
const state = { base: { head: '', rows: [] }, stops: [anchor], rail };

test('봉양 막차 보드는 선택 시각 이후 편과 다음 날 첫 편을 이어 준다', () => {
  const rows = serviceRows(rail, 1, 23 * 60 + 30);
  assert.ok(rows.length > 0);
  assert.ok(rows.every((row, i) => !i || row.absolute >= rows[i - 1].absolute));
  assert.ok(rows.every(row => row.departure >= 23 * 60 + 30 + BOARDING_BUFFER || row.serviceDay === 2));
  assert.ok(rows.some(row => row.serviceDay === 2), '다음 날 보충 편');
  assert.ok(rows.every(row => row.via.length >= 0));
});

test('놓친 열차 대안은 선택한 편 이후로만 생성한다', () => {
  const rows = serviceRows(rail, 1, 18 * 60);
  const alternatives = afterMissed(rail, rows[0], 1, 18 * 60);
  assert.ok(alternatives.length > 0);
  assert.ok(alternatives.every(row => row.absolute > rows[0].absolute + BOARDING_BUFFER));
  assert.notEqual(alternatives[0].number, rows[0].number);
});

test('봉양역 화면에서 대안 선택이 일정 화면으로 연결된다', async () => {
  const board = await bongyangNightGuide('bongyangnight', undefined, state, context);
  assert.match(board.head, /봉양 막차/);
  assert.equal(board.access.mode, 'board');
  assert.ok(board.access.rows.length > 0);

  const missed = await bongyangNightGuide('bongyangmiss', '0', board.access, context);
  assert.equal(missed.access.mode, 'missed');
  assert.match(missed.head, /대체 일정/);
  assert.ok(missed.access.rows.length > 0);

  const chosen = await bongyangNightGuide('bongyangadd', '0', missed.access, context);
  assert.equal(chosen.access.stops.length, 2);
  assert.equal(chosen.access.stops[1][1], '기차역');
  assert.equal(chosen.access.stops[1][0], missed.access.rows[0].destination);
});
