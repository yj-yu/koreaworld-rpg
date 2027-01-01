import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { appendChoices, coachGuide } from '../public/app-ext/regional/access/coach.js';
import { choices, directory, ride, ridePoints } from '../public/app-ext/regional/access/coach-data.js';
import { legServices } from '../public/app-ext/regional/access/link-guide.js';
import { insertRide } from '../public/app-ext/regional/access/link-pairs.js';

const read = key => JSON.parse(readFileSync('public/korea/coach-links/' + key + '.json'));
const data = directory(read('index'));
const boards = data.pages.flatMap(([, hash]) => read(hash));
const id = name => data.places.findIndex(place => place[0] === name);
const context = { signal: new AbortController().signal, enN: s => s };

test('Gangneung can return to a different Uijeongbu kerb via Guri without reloading', async t => {
  const from = id('강릉'), to = id('의정부');
  const prior = ['의정부', '시외버스, 추정 위치', 'p', 6776, -19790];
  const stops = [prior, ['강릉역', '기차역', 'p', 169530, -21957]];
  const reads = t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  const board = await coachGuide('coachfrom', '0', { stops, data, near: [{ id: from }] }, context);
  const index = board.access.options.findIndex(q => q.id === to && q.row[0] === 9);
  const detail = await coachGuide('coachto', String(index), board.access, context);
  assert.match(detail.head, /구리.*coachadd/);
  const result = await coachGuide('coachadd', '', detail.access, context);
  assert.deepEqual(result.access.stops, [...stops,
    ['강릉', '시외버스, 추정 위치', 'p', 167746, -20907],
    ['의정부', '시외버스, 추정 위치', 'p', 6799, -19800]]);
  assert.equal(reads.mock.callCount(), 1);
  assert.equal(stops.length, 2);
});

test('inserting a leg at Jumunjin offers a second departure even with two slots free', () => {
  const from = id('주문진'), to = id('고양');
  const rows = boards[from];
  const normal = choices(data, rows, undefined, to)[0];
  const [visited] = ridePoints(data, from, normal);
  const stops = [visited, ['주문진항', '', 'p', 163400, -35351], ['고양시', '', 'p', -16400, -8600]];
  const options = legServices(data, rows, from, to, stops, 1);
  assert.deepEqual(options[0], normal);
  assert.throws(() => insertRide(stops, 1, ridePoints(data, from, normal)), /Repeated/);
  assert.equal(options.length, 2);
  const trip = insertRide(stops, 1, ridePoints(data, from, options[1]));
  assert.equal(trip.length, 5);
  assert.equal(trip[2][3], 162988);
  assert.deepEqual(trip.slice(0, 2), stops.slice(0, 2));
});

test('only a real service of the same kind can replace a blocked option', () => {
  const places = [['A', 0, 0, 5], ['B', 1000, 0, 0]];
  const sample = { places };
  const row = (type, x, end, estimated = 0) => [type, '', x, 0, [[1, end, 0]], estimated];
  const rows = [row(9, 0, 1000), row(9, 10, 1010, 1), row(8, 10, 1000), row(9, 10, 1012), row(9, 20, 1014)];
  const stops = [['B', '시외버스, 추정 위치', 'p', 1002, 0], ['A', '', 'p', 10, 0]];
  const choose = list => appendChoices(sample, rows, 0, list).find(q => q.row[0] === 9);
  assert.equal(choose(stops).row, rows[3]);
  assert.equal(choose([['B', stops[0][1], 'p', 1003, 0], stops[1]]).row, rows[0]);
  const four = [stops[0], ['X', '', 'p', 1, 1], ['Y', '', 'p', 2, 2], stops[1]];
  assert.equal(ride(four, sample, 0, choose(four)).length, 5);
  const full = [...four, ['Z', '', 'p', 3, 3]];
  assert.deepEqual(appendChoices(sample, rows, 0, full), choices(sample, rows));
});

test('an occupied arrival cannot be replaced by another kind or a different destination', () => {
  const sample = { places: [['A', 0, 0, 4], ['B', 1000, 0, 0], ['C', 2000, 0, 0]] };
  const rows = [
    [9, 'first', 0, 0, [[1, 1000, 0]], 0],
    [8, 'express', 0, 0, [[1, 1020, 0]], 0],
    [9, 'other', 0, 0, [[2, 2000, 0]], 0],
    [9, 'near', 0, 0, [[1, 1001, 0]], 0],
  ];
  const stops = [['B', '시외버스, 추정 위치', 'p', 1000, 0], ['A', '', 'p', 0, 0]];
  const options = appendChoices(sample, rows, 0, stops);
  assert.deepEqual(options, choices(sample, rows));
  const blocked = options.find(q => q.id === 1 && q.row[0] === 9);
  assert.throws(() => ride(stops, sample, 0, blocked), /Repeated/);
});
