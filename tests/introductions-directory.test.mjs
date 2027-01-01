import test from 'node:test';
import assert from 'node:assert/strict';
import {
  directory, search, activities, itinerary, capacity, extend, routeCode, readRoute, railMode,
} from '../public/god/introductions/directory.js';
import { sections } from '../public/god/introductions/festival.js';

const ports = Object.fromEntries(activities.map(([key]) => [key, { read: () => null }]));
const rows = directory(ports);
const ids = rows => rows.map(e => e.key);
const tasks = rows.filter(e => e.state);

test('one location per mission and per activity, with the case editor under cases', () => {
  assert.equal(railMode('studio'), 'cases');
  assert.equal(railMode('journal'), 'journal');
  assert.equal(activities.length, 18);
  assert.equal(tasks.length, 62);
  assert.deepEqual(ids(tasks), ids(sections.flat()));
  assert.equal(new Set(ids(rows)).size, rows.length);
  for (const e of tasks) {
    assert.equal(e.state, 'new');
    assert.ok(activities.some(([id]) => id === e.mode));
  }
});

test('search handles Hangul initials, both languages and exact chapter numbers', () => {
  const book = itinerary();
  const find = (q, section = 'all') => ids(search(rows, section, q, book));
  assert.deepEqual(find(' ㄱㅁ ㄴㅆㅇ '), ['snow']);
  assert.deepEqual(find('눈 싸 움'), ['snow']);
  assert.deepEqual(find('ＳＮＯＷＢＡＬＬ'), ['snow']);
  assert.equal(find('시민인 척')[0], 'block');
  assert.deepEqual(find('휠체어'), ['street']);
  assert.deepEqual(find('wedding'), ['wedding']);
  assert.deepEqual(find('해금'), ['band']);
  assert.deepEqual(find('남산'), ['dawn']);
  assert.deepEqual(find('이웃 refrain'), ['solo/0']);
  assert.deepEqual(find('#1'), ids(sections[0]));
  assert.deepEqual(find('＃１２'), ids(sections[11]));
  assert.deepEqual(find('#0'), []);
  assert.deepEqual(find('chair', 'missions'), []);
  assert.equal(find('   ', 'activities').length, activities.length);
  assert.equal(find('', 'active').length, 0);
  assert.equal(find('', 'missions').length, tasks.length);
  assert.deepEqual(find('*** <div>'), []);
});

test('recent entries are unique and bounded, stars are independent and invalid keys cannot enter either list', () => {
  const shelf = itinerary();
  for (const row of rows) shelf.visit(row.key);
  shelf.visit('solo/0');
  shelf.visit('solo/0');
  shelf.visit('unknown');
  assert.equal(shelf.recent.length, 8);
  assert.equal(shelf.recent[0], 'solo/0');
  assert.equal(new Set(shelf.recent).size, 8);
  assert.deepEqual(ids(search(rows, 'recent', '', shelf)), shelf.recent);
  assert.ok(shelf.star('snow'));
  assert.ok(shelf.star('solo/0'));
  assert.equal(shelf.star('constructor'), false);
  shelf.starred.length = 0;
  shelf.recent.pop();
  assert.deepEqual(ids(search(rows, 'starred', '', shelf)), ['snow', 'solo/0']);
  shelf.star('snow');
  assert.deepEqual(shelf.starred, ['solo/0']);
  assert.equal(shelf.recent.length, 8);
});

test('route codes only transmit identifiers, reject aliases, duplicates, oversized and non-canonical input', () => {
  for (const row of tasks) assert.deepEqual(readRoute(routeCode([row.key])), [row.key]);
  assert.equal(routeCode(['pair/0', 'solo/0']), 'WALK1-pair.0-solo.0');
  const full = ids(tasks.slice(0, capacity));
  assert.deepEqual(readRoute(routeCode(full)), full);
  for (const invalid of [[], null, {}, ['solo/1', 'solo/1'], ids(tasks.slice(0, 9)), ['studio'], ['snow'], Array(1)]) {
    assert.equal(routeCode(invalid), null);
  }
  for (const bad of ['WALK1-', 'WALK1-solo.0-', 'WALK1-solo.01', 'walk1-solo.0', 'WALK1-solo/0', 'WALK2-crew.0',
    'WALK1-crew.999', 'WALK1-alerts.3-alerts.3', 'WALK1-solo.0\n', '', 'x'.repeat(129), true, []]) {
    assert.equal(readRoute(bad), null);
  }
});

test('route editing supports bounded undo without changing completed or imported games', () => {
  const shelf = itinerary();
  const initial = ['solo/0', 'pair/0'];
  assert.ok(shelf.replace(initial));
  initial.reverse();
  assert.equal(shelf.route[0], 'solo/0');
  assert.equal(shelf.shift('pair/0', 1), false);
  assert.equal(shelf.shift('solo/0', -1), false);
  assert.equal(shelf.shift('pair/0', -2), false);
  assert.ok(shelf.shift('pair/0', -1));
  assert.deepEqual(shelf.route, initial);
  assert.ok(shelf.undo());
  assert.ok(shelf.toggle('pair/0'));
  assert.deepEqual(shelf.route, ['solo/0']);
  assert.ok(shelf.replace(ids(tasks.slice(0, 8))));
  assert.equal(shelf.toggle(tasks[9].key), false);
  for (let i = 0; i < 26; i++) shelf.shift(shelf.route[0], 1);
  for (let i = 0; i < 20; i++) assert.ok(shelf.undo());
  assert.equal(shelf.undo(), false);
});

test('the next stop follows live proof changes, not a cached marker', () => {
  const shelf = itinerary();
  const flags = { started: false, done: false };
  const live = { ...ports, crew: { read: i => (i === 0 && flags.started ? [[], flags.done ? [1] : null] : null) } };
  shelf.replace(['crew/0', 'solo/0']);
  assert.equal(shelf.progress(directory(live)).next.key, 'crew/0');
  flags.started = true;
  assert.deepEqual(ids(search(directory(live), 'active', '', shelf)), ['crew/0']);
  flags.done = true;
  assert.deepEqual(ids(search(directory(live), 'done', '', shelf)), ['crew/0']);
  assert.equal(shelf.progress(directory(live)).done, 1);
  assert.equal(shelf.progress(directory(live)).next.key, 'solo/0');
  flags.done = false;
  assert.equal(shelf.progress(directory(live)).done, 0);
  assert.equal(shelf.progress(directory(live)).next.key, 'crew/0');
});

test('a suggested itinerary respects hand picks, prioritises active work and never pads with completions', () => {
  const changed = rows.map(e => e.key === 'relay/8' ? { ...e, state: 'started' } :
    e.mode === 'crew' && e.state ? { ...e, state: 'done' } : e);
  const chosen = ['solo/0', 'crew/0'];
  const list = extend(changed, chosen);
  assert.deepEqual(list.slice(0, 3), ['solo/0', 'crew/0', 'relay/8']);
  assert.equal(new Set(list).size, capacity);
  assert.ok(list.slice(2).every(k => !k.startsWith('crew/')));
  assert.deepEqual(extend(changed.map(e => ({ ...e, state: 'done' })), chosen), chosen);
  assert.equal(extend(rows, chosen, 1), null);
  assert.equal(extend(rows, ['crew/100']), null);
  assert.deepEqual(extend(rows, [], 2), ['solo/0', 'crew/0']);
});
