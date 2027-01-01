import assert from 'node:assert/strict';
import { commissions } from '../public/journey/kiln/commissions.js';
import { calendar, villages } from '../public/journey/kiln/village/stories.js';
import { actions, initial, quote, replay, total, ribbons, projects, compareYears } from '../public/journey/kiln/village/year.js';
import { forecast, suggest } from '../public/journey/kiln/village/steward.js';
import { almanac } from '../public/journey/kiln/village/almanac.js';

const row = { x: 45, z: -23, name: 'Workshop' };
const book = { row, orders: commissions(row) };
let checked = 0;
const effects = new Set();

function verify(plan, state, action) {
  const before = JSON.stringify(state);
  const { next, reason, delivery, load } = quote(plan, state, action);
  assert.equal(JSON.stringify(state), before);
  if (!next) {
    assert.ok(reason);
    return;
  }
  checked++;
  effects.add(action);
  assert.equal(next.month * 3 + next.shift, state.month * 3 + state.shift + 1);
  for (const n of [next.clay, next.wood, next.coins, next.water, ...next.wet, ...next.dry, ...next.finished]) {
    assert.ok(Number.isInteger(n) && n >= 0);
  }
  const delivered = next.receipts.reduce((sum, r) => sum + total(plan.requests[r.season]), 0);
  assert.equal(next.fired, next.sold + total(next.finished) + delivered);
  assert.equal(new Set(next.receipts.map(r => r.season)).size, next.receipts.length);
  if (delivery) {
    assert.ok(delivery.month >= delivery.season * 3);
    assert.equal(delivery.timely, delivery.month < (delivery.season + 1) * 3);
    assert.equal(next.coins - state.coins, delivery.timely ? 4 : 2);
  }
  if (load) {
    assert.equal(total(load), Math.min(total(state.dry), state.built.includes('hall') ? 6 : 4));
    assert.ok(load[Number(action.at(-1))]);
    assert.equal(state.wood - next.wood, 2 + Number(plan.weather[state.month] === 'wind') - Number(state.built.includes('flue')));
  }
  if (!next.shift && (plan.weather[state.month] !== 'rain' || next.built.includes('roof'))) assert.equal(total(next.wet), 0);
}

function play(plan, random = 0) {
  let state = initial(plan);
  const turns = [];
  for (let n = 0; n < 36; n++) {
    const { action } = suggest(plan, state);
    assert.ok(quote(plan, state, action).next);
    for (const choice of actions) verify(plan, state, choice);
    let pick = action;
    if (random) {
      const legal = actions.filter(a => quote(plan, state, a).next);
      random = (Math.imul(1664525, random) + 1013904223) >>> 0;
      pick = legal[random % legal.length];
    }
    state = quote(plan, state, pick).next;
    turns.push(pick);
  }
  assert.equal(suggest(plan, state), null);
  for (const choice of actions) assert.equal(quote(plan, state, choice).reason, 'closed');
  assert.deepEqual(replay(plan, turns).state, state);
  assert.equal(replay(plan, turns.concat('rest')), null);
  return { turns, state };
}

for (let seed = 0; seed < 6; seed++) {
  for (let mode = 0; mode < villages.length; mode++) {
    const plan = calendar({ orders: [{ seed }] }, mode);
    const year = play(plan);
    assert.ok(ribbons(plan, year.state).mastered);
    assert.deepEqual(year.state.built.slice().sort(), Object.keys(projects).sort());
    assert.ok(compareYears(plan, year.turns, Array(36).fill('rest')) > 0);
    assert.equal(compareYears(plan, year.turns, year.turns), 0);
    for (let run = 1; run <= 3; run++) play(plan, 100 * seed + mode * 10 + run);
  }
}
assert.deepEqual([...effects].sort(), actions.slice().sort());
const plan = calendar(book, 0);
const first = 'shape' + plan.offset;
const bake = 'fire' + plan.offset;
const start = initial(plan);
assert.equal(forecast(plan, start, [first, bake]), null);
assert.equal(forecast(plan, start, [first, 'dry', bake]).state.fired, 3);
assert.equal(forecast(plan, start, Array(4).fill('rest')), null);
const rain = replay(plan, [...Array(8).fill('rest'), first]).state;
assert.equal(total(rain.wet), 3);
assert.equal(total(rain.dry), 0);
const covered = replay(plan, ['roof', ...Array(7).fill('rest'), first]).state;
assert.equal(total(covered.dry), 3);
const late = replay(plan, [first, 'dry', bake, ...Array(6).fill('rest'), 'deliver']).state;
assert.equal(late.receipts[0].coins, 2);
assert.equal(replay(plan, ['__proto__']), null);
assert.equal(replay(plan, ['sell0']), null);
assert.equal(replay(plan, ['roof', 'roof']), null);

let raw = null;
const storage = { getItem: () => raw, setItem: (_, text) => { raw = text; } };
const log = almanac(book, storage);
assert.ok(log.enqueue(first));
assert.equal(log.enqueue(bake), false);
assert.ok(log.enqueue('dry'));
assert.ok(log.enqueue(bake));
assert.equal(log.enqueue('rest'), false);
assert.equal(log.seek(0), false);
assert.equal(log.current().past.state.fired, 0);
assert.equal(log.current().draft.state.fired, 3);
log.open(1);
assert.deepEqual(log.page.queue, []);
log.open(0);
assert.deepEqual(almanac(book, storage).page.queue, [first, 'dry', bake]);
assert.ok(log.commit());
assert.ok(log.mark());
assert.ok(log.seek(1));
assert.ok(log.enqueue('wood'));
assert.ok(log.commit());
assert.equal(log.seek(3), false);
assert.ok(log.restore('bookmark'));
assert.equal(log.current().past.state.fired, 3);
assert.deepEqual(log.page.bookmark, [first, 'wood']);
for (let i = 0; i < 4; i++) {
  log.open(i);
  log.seek(0);
  for (let n = 0; n < 36; n++) {
    assert.ok(log.enqueue(suggest(log.plan, log.current().draft.state).action));
    if (n % 3 === 2) assert.ok(log.commit());
  }
  const best = log.page.best.slice();
  assert.ok(log.seek(0));
  for (let n = 0; n < 36; n++) {
    assert.ok(log.enqueue('rest'));
    assert.ok(log.commit());
  }
  assert.deepEqual(log.page.best, best);
  assert.ok(log.restore('best'));
  assert.deepEqual(log.page.turns, best);
}
const other = almanac(book, storage);
assert.deepEqual(other.records, log.records);
assert.ok(other.seek(0));
assert.ok(log.seek(5));
assert.equal(log.storageMode, 'stale');
const prior = raw;
for (const patch of [
  data => { data.books[0].turns[0] = 'fire0'; },
  data => { data.books[1].best.pop(); },
  data => { data.books[3].queue = ['deliver']; },
  data => { data.books[3].cursor = -1; },
  data => { data.books[0].bookmark = ['fake']; },
]) {
  const record = JSON.parse(prior);
  patch(record.data);
  raw = JSON.stringify(record);
  const copy = raw;
  const safe = almanac(book, storage);
  assert.equal(safe.storageMode, 'protected');
  safe.enqueue('rest');
  assert.equal(raw, copy);
}
console.log('Village seasons', checked, 'legal transitions, 24 full builds, 72 alternate years');
