import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRailCore } from '../public/journey/rail-core.js';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { unpackLedger } from '../public/journey/rail-ledger-core.js';
import { expeditions } from '../public/journey/rail-expedition-routes.js';
import { question } from '../public/journey/rail-expedition-quiz.js';
import { progress } from '../public/journey/rail-expedition-state.js';
import { openExpedition } from '../public/journey/rail-expedition.js';

// Exercise the actual click handlers. A detached control can still receive
// a queued click, so keep old references and check the live tree separately.
class Element {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.textContent = '';
  }
  appendChild(child) { this.children.push(child); }
  replaceChildren() { this.children = []; }
  setAttribute(key, value) { this[key] = value; }
  focus() {}
  contains(node) { return node === this || this.children.some(c => c.contains(node)); }
  all() { return [this, ...this.children.flatMap(c => c.all())]; }
  close() { this.open = false; }
}

const data = JSON.parse(readFileSync(new URL('../public/journey/rail-ledger.json', import.meta.url)));
const project = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const rail = createRailCore(RAIL_DATA, project, {});
const profiles = unpackLedger(data, rail);
const routes = expeditions(rail, profiles);
const first = routes[0];
const position = {x: 0, z: 0};
const records = new Map();
const store = {
  getItem(key) { return records.get(key) ?? null; },
  setItem(key, value) { records.set(key, String(value)); },
  removeItem(key) { records.delete(key); },
};
globalThis.window = {};
globalThis.document = {createElement: tag => new Element(tag)};
Object.defineProperty(globalThis, 'localStorage', {value: store, configurable: true});

let dialog, root, destination;
function reopen() {
  dialog?.close();
  dialog = new Element('dialog');
  dialog.open = true;
  root = new Element('section');
  dialog.appendChild(root);
  const travel = (x, z, name) => { destination = {x, z, name}; };
  openExpedition(dialog, root, {position, travel}, rail, profiles, () => dialog.close());
}
const control = label => {
  const found = root.all().find(el => el.tag === 'button' && el.textContent === label);
  assert.ok(found, 'Missing control: ' + label);
  return found;
};
const click = label => control(label).onclick();
const contains = text => root.all().some(el => el.textContent.includes(text));
function select(route) {
  const row = root.all().find(el => el.tag === 'article' && el.children[0].textContent === route.ko);
  assert.ok(row, route.ko);
  row.children.find(el => el.tag === 'button').onclick();
}
function move(station) {
  position.x = station.x;
  position.z = station.z;
}

// Travel only requests movement. An old station stamp, a route selection,
// or touching another stop out of sequence cannot answer the first quiz.
const start = first.stops[0];
rail.stamp(start.x, start.z, 100);
const stamps = JSON.stringify(rail.saved);
move(first.stops[1]);
reopen();
select(first);
const puzzle = question(first, 0, profiles, false);
assert.ok(!contains(puzzle.prompt));
click('바로 이동');
assert.deepEqual(destination, {x: start.x, z: start.z, name: start.name});
assert.equal(dialog.open, false);
reopen();
assert.equal(progress(store, first).completed, 0);
move(start);
click('도착 확인');
assert.ok(contains(puzzle.prompt));
click('단서 보기');
assert.ok(contains(puzzle.hint));
const wrong = control(puzzle.choices[(puzzle.answer + 1) % puzzle.choices.length]);
wrong.onclick();
assert.ok(wrong.disabled);
assert.equal(progress(store, first).completed, 0);
move(first.stops[1]);
click(puzzle.choices[puzzle.answer]);
assert.equal(progress(store, first).completed, 0, 'left the station while answering');
assert.ok(!contains(puzzle.prompt));

// Complete the collection by visiting real stations, reloading after one
// answer and confirming that stale answer buttons never grant another visit.
let solved = 0;
for (const [r, route] of routes.entries()) {
  if (r) select(route);
  for (const [i, station] of route.stops.entries()) {
    move(station);
    click('도착 확인');
    const q = question(route, i, profiles, false);
    const answer = control(q.choices[q.answer]);
    answer.onclick();
    const saved = [...records];
    answer.onclick();
    assert.deepEqual([...records], saved);
    assert.ok(contains(q.explanation));
    const state = progress(store, route);
    const last = i + 1 === route.stops.length;
    assert.equal(state.completed, i + 1);
    assert.equal(Boolean(state.badge), last);
    if (++solved === 1) {
      reopen();
      assert.ok(contains('이전 역에서 출발'));
      assert.ok(contains(q.explanation));
    } else click(last ? '획득한 배지 보기' : '다음 역');
  }
  const badge = progress(store, route).badge;
  assert.ok(contains(route.ko + ' 배지'));
  click('탐방 배지함');
  select(route);
  assert.equal(progress(store, route).badge, badge);
  assert.equal(root.all().filter(el => el.tag === 'details').length, route.stops.length);
  click('탐방 배지함');
  assert.equal(contains('명예 차장 칭호를 얻었습니다.'), r === routes.length - 1);
}
assert.equal(JSON.stringify(rail.saved), stamps, 'expeditions must not award unrelated stamps');
click('수첩으로');
assert.equal(dialog.open, false);
console.log('[PASS] Rail expedition play', {solved, badges: routes.length});
