import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { directory, calculate, plan } from '../public/phone/intermodal/load.js';
import { gameTime, create } from '../public/phone/intermodal/app.js';
import { clock, picker, stationList } from '../public/phone/intermodal/views.js';

assert.deepEqual(gameTime('2026-12-27T15:00Z', 0), { weekday: 0, minute: 0 });
assert.deepEqual(gameTime('2026-12-27T14:59Z', null), { weekday: 6, minute: 1439 });
// Match the clock displayed by the phone, including sub-hour boundaries.
for (let minute = 0; minute < 1440; minute++) {
  const hour = minute / 60;
  assert.equal(gameTime(0, hour).minute, Math.floor(hour * 60));
}
assert.equal(gameTime(0, -0.25).minute, 1425);
assert.equal(gameTime(0, 24).minute, 0);
assert.equal(clock(1465), '+1 00:25');

const files = [];
globalThis.fetch = async (url, { signal }) => {
  signal?.throwIfAborted();
  assert.match(url.pathname, /public\/data\/intermodal\//);
  files.push(url.pathname.split('/').pop());
  return new Response(await readFile(url));
};

const data = await directory();
const { base } = data.modes[1];
const rail = name => data.stops.findIndex(([n], id) => id >= base && n === name);
const from = rail('강릉'), to = rail('부산');
const query = { from, to, weekday: 6, minute: 510, mode: 'any', transfers: 2, maxWalk: 750 };
assert.deepEqual(files, ['directory.json']);
const board = await calculate(data, { ...query, mode: 'rail', id: from, board: true });
assert.ok(board.items.length);
assert.deepEqual(files.splice(0), ['directory.json', 'rail.bin']);
const controller = new AbortController();
const { journeys } = await plan(data, query, controller.signal);
assert.deepEqual(files.splice(0).sort(), ['coach.bin', 'rail.bin']);
assert.equal(journeys[0].legs[0].from, from);
assert.equal(journeys[0].legs.at(-1).to, to);

let worker, disposed = 0;
globalThis.Worker = class {
  constructor(url, options) {
    assert.equal(options.type, 'module');
    assert.ok(url.pathname.endsWith('/worker.js'));
    worker = this;
  }
  postMessage(message) { this.message = message; }
  terminate() { disposed++; }
};
const pending = plan(data, query, controller.signal);
assert.equal(worker.message.query, query);
controller.abort();
await assert.rejects(pending, { name: 'AbortError' });
assert.equal(disposed, 1);
const signal = new AbortController().signal;
const answer = plan(data, query, signal);
worker.onmessage({ data: { journeys: { journeys, options: [] } } });
assert.equal((await answer).journeys, journeys);
const error = plan(data, query, signal);
worker.onmessage({ data: { error: 'Network' } });
await assert.rejects(error, /Network/);
assert.equal(disposed, 3);
const legacy = plan(data, query, signal);
worker.onerror({ preventDefault() {} });
assert.deepEqual((await legacy).journeys, journeys);
assert.equal(disposed, 4);

const ui = {
  nm: s => s, P: { x: 169530, z: -21957 },
  match: (t, q) => t.includes(q), norm: t => t.trim(),
  esc: s => s.replaceAll('<', '&lt;'), note: s => s,
};
const list = stationList(data, ui);
assert.equal(list[from].meters, 0);
const selected = picker(list, { pick: 'to', from, text: '부산역', count: 12 }, ui);
assert.ok(selected.includes('data-stop="' + to + '"'));
assert.ok(!selected.includes('data-stop="' + from + '"'));

// Opening the app loads the directory only. Closing during the first fetch
// must not replace the next app or report an error after the phone closes.
let aborted = 0, draws = 0;
globalThis.fetch = async (url, options) => new Promise((resolve, reject) => {
  assert.ok(url.pathname.endsWith('/directory.json'));
  options.signal.addEventListener('abort', () => {
    aborted++;
    reject(options.signal.reason);
  });
});
const app = create({ ...ui, active: () => true, m: s => s,
  refresh: () => { draws++; }, view: { querySelector: () => null } });
app.render();
await Promise.resolve();
app.cancel();
await new Promise(resolve => setImmediate(resolve));
assert.equal(draws, 1);
assert.equal(aborted, 1);
console.log('[PASS] intermodal app, service-day clock, station picker and worker lifecycle');
