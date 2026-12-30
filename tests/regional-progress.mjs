import assert from 'node:assert/strict';
import { planStore } from '../public/journey/regional/plan.js';
import { progressFor, taskFor } from '../public/journey/regional/progress.js';
import { journeySession } from '../public/journey/regional/session.js';

const records = new Map();
const storage = {
  getItem: k => records.get(k) ?? null,
  setItem: (k, v) => records.set(k, v),
  removeItem: k => records.delete(k),
};
const plan = planStore('one', storage);
plan.read();
const stops = [
  { id:'rural:wando', name:'Wando', lat:34.316, lon:126.755 },
  { id:'islands:wando', name:'Port' },
  { id:'islands:cheong', name:'Island' },
  { id:'trails:321-1-2', name:'Walk', suffix:' 1-2' },
];
for (const stop of stops) assert.equal(plan.edit('add', stop.id), 'saved');
const first = progressFor('one', storage);
assert.equal(first.current, null);
assert.equal(first.start([]), false);
assert.equal(first.start(stops.slice(0, 1)), false);
assert.equal(first.start(stops), true);
assert.equal(first.current.stops[0].lat, undefined);
assert.equal(progressFor('two', storage).current, null);
assert.equal(first.arrive('trails', '321-1-2'), 'ignored');
const otherTab = progressFor('one', storage);
const changes = [];
const remove = first.subscribe(run => changes.push(run?.index));
assert.equal(first.arrive('rural', 'wando'), 'advanced');
assert.equal(first.arrive('rural', 'wando'), 'ignored');
assert.equal(otherTab.arrive('rural', 'wando'), 'failed');
assert.equal(otherTab.current.index, 1);
assert.deepEqual(taskFor(first.current).intent, { from:'wando', to:'cheong' });
assert.equal(first.arrive('islands', 'wando'), 'advanced');
remove();
const resumed = progressFor('one', storage);
assert.deepEqual(taskFor(resumed.current).intent, { from:'cheong', via:'wando' });
assert.equal(resumed.arrive('islands', 'cheong'), 'advanced');
assert.deepEqual(taskFor(resumed.current).intent, { key:'321-1-2' });
assert.deepEqual(changes, [1, 2]);

const denied = progressFor('one', { ...storage, setItem() { throw Error('quota'); } });
assert.equal(denied.arrive('trails', '321-1-2'), 'failed');
assert.equal(denied.current.index, 3);

let owner = 'one';
const toasts = [];
const session = journeySession({
  G:{ manifest:{ origin:{} } }, actor:() => owner, t:s => s, toast:s => toasts.push(s),
  progress:() => owner === 'one' ? resumed : progressFor(owner, storage),
});
const old = session.context();
session.reset();
owner = 'two';
assert.equal(old.arrived('trails', '321-1-2'), false);
assert.equal(session.context().isNext('trails', '321-1-2'), false);
assert.equal(resumed.current.index, 3);
session.reset();
owner = 'one';
const active = session.context();
assert.equal(active.isNext('trails', '321-1-2'), true);
assert.equal(active.arrived('trails', '321-1-2'), true);
assert.equal(active.arrived('trails', '321-1-2'), false);
assert.equal(toasts.length, 1);
assert.equal(taskFor(resumed.current), null);
assert.equal(resumed.stop(), true);
assert.equal(progressFor('one', storage).current, null);
assert.deepEqual(plan.read(), stops.map(s => s.id));

assert.equal(resumed.start(stops), true);
assert.equal(plan.edit('remove', 'islands:wando'), 'saved');
assert.equal(resumed.arrive('rural', 'wando'), 'failed');
assert.equal(resumed.current, null);
const record = [...records.keys()].find(k => k.includes('.active.'));
storage.setItem(record, '{"version":2}');
const future = progressFor('one', storage);
assert.equal(future.current, null);
assert.equal(future.start(stops.filter(p => p.id !== 'islands:wando')), false);
assert.equal(storage.getItem(record), '{"version":2}');
console.log('Regional progress: start, resume, transfer, replay, actor and stale storage passed');
