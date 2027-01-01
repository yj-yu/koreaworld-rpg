import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTerminalPlaces } from '../public/traffic-ext/bus-terminals.js';

const data = file => JSON.parse(readFileSync(new URL('../public/data/bus-terminals/' + file, import.meta.url)));
const index = data('index.json');
const chungnam = data('chungnam.json');
const gangwon = data('gangwon.json');
// Two coach destinations from the shipped tables, each inside exactly one province box.
const taean = Object.freeze({ name: '태안', x: -59566, z: 90821, kind: 'intercity' });
const ganseong = Object.freeze({ name: '간성', x: 131869, z: -90144, kind: 'intercity' });
const settle = () => new Promise(resolve => setImmediate(resolve));

// Leave transport promises controllable even after abort. A response that has
// reached JSON parsing may still resolve, including during the next visit.
function fixture() {
  const calls = [];
  let changes = 0;
  const get = (file, signal) => {
    const { promise, resolve, reject } = Promise.withResolvers();
    calls.push({ file, signal, resolve, reject });
    return promise;
  };
  const places = createTerminalPlaces(get, () => { changes++; });
  const requests = file => calls.filter(r => r.file === file);
  const latest = file => {
    const req = requests(file).at(-1);
    assert.ok(req, 'Missing request for ' + file);
    return req;
  };
  async function enter(list = [taean]) {
    places.tag(list);
    await settle();
    latest('index.json').resolve(index);
    await settle();
  }
  return { places, calls, requests, latest, enter, get changes() { return changes; } };
}

function checkTaean(places) {
  const [row] = places.tag([taean]);
  assert.equal(row.terminal.name, '태안공영버스터미널');
  assert.match(row.words, /태안시외버스터미널/);
  assert.match(row.words, /충남 태안군 태안읍/);
  assert.equal(row.kind, taean.kind);
  assert.deepEqual(places.loaded, ['chungnam']);
}

const timers = new Map();
let serial = 0;
async function retry(delay) {
  assert.equal(timers.size, 1, 'Only the active file should own a timer');
  const [[id, job]] = timers;
  assert.equal(job.delay, delay);
  timers.delete(id);
  job.run();
  await settle();
}

async function recover(file) {
  const f = fixture();
  const { places, calls } = f;
  if (file === 'index.json') places.tag([taean]);
  else await f.enter();
  await settle();
  for (const [i, delay] of [1000, 4000, 16000, 60000, 60000].entries()) {
    const failed = f.latest(file);
    if (i === 2) {
      // Invalid data should never become a URL or a cached destination.
      failed.resolve(file === 'index.json'
        ? { p: [['../wrong', '충남', 1, 1, -60000, 90000, -59000, 91000]] }
        : { c: [], t: [['partial']] });
    } else if (i % 2) failed.reject(new Error('offline'));
    else failed.resolve(null); // read() maps HTTP errors to null
    await settle();
    const count = calls.length;
    for (let n = 0; n < 20; n++) assert.equal(places.tag([taean])[0], taean);
    await settle();
    assert.equal(calls.length, count, 'Repeated tagging must respect backoff');
    assert.equal(f.changes, 0);
    await retry(delay);
    assert.equal(calls.length, count + 1);
    assert.equal(calls.at(-1).file, file);
  }
  if (file === 'index.json') {
    f.latest(file).resolve(index);
    await settle();
  } else assert.equal(f.requests('index.json').length, 1);
  f.latest('chungnam.json').resolve(chungnam);
  await settle();
  checkTaean(places);
  assert.equal(f.changes, 1);
  assert.equal(timers.size, 0);
  places.release();
}

// A parseable page from an interrupted deployment must not poison a visit.
// Use real Chungnam records so even the wrong-location page has the right size.
async function mismatchedPage() {
  const f = fixture();
  await f.enter();
  const misplaced = structuredClone(chungnam);
  misplaced.t[0] = gangwon.t.find(([, , z]) => z < 0);
  assert.ok(misplaced.t[0]);
  for (const [delay, page] of [
    [1000, { c: [], t: [] }],
    [4000, { ...chungnam, t: chungnam.t.slice(1) }],
    [16000, misplaced],
  ]) {
    f.latest('chungnam.json').resolve(page);
    await settle();
    assert.deepEqual(f.places.loaded, []);
    assert.equal(f.changes, 0);
    assert.equal(f.places.tag([taean])[0], taean);
    await retry(delay);
  }
  f.latest('chungnam.json').resolve(chungnam);
  await settle();
  checkTaean(f.places);
  assert.equal(f.changes, 1);
  assert.equal(f.requests('index.json').length, 1);
  f.places.release();
}

async function lateProvince(reject) {
  const f = fixture();
  await f.enter();
  const old = f.latest('chungnam.json');
  f.places.release();
  assert.ok(old.signal.aborted);
  await f.enter();
  const active = f.latest('chungnam.json');
  assert.notEqual(active, old);
  active.resolve(chungnam);
  await settle();
  checkTaean(f.places);
  if (reject) old.reject(new Error('previous journey'));
  else old.resolve({ c: [], t: [] });
  await settle();
  checkTaean(f.places);
  assert.equal(f.requests('chungnam.json').length, 2, 'Old rejection must not evict a live province');
  assert.equal(f.changes, 1, 'Late success must not invalidate the new visit');
  assert.equal(timers.size, 0);
  f.places.release();
}

// Aborting a request need not settle it. Recover independently at both
// levels and ignore its eventual response, including a late rejection.
async function hung(file) {
  const f = fixture();
  if (file === 'index.json') f.places.prefetch([taean]);
  else await f.enter();
  const stale = f.latest(file);
  await retry(6000);
  assert.ok(stale.signal.aborted);
  await retry(1000);
  const active = f.latest(file);
  assert.notEqual(active, stale);
  assert.ok(!active.signal.aborted);
  if (file === 'index.json') {
    stale.resolve({ p: [] });
    await settle();
    active.resolve(index);
    await settle();
  }
  f.latest('chungnam.json').resolve(chungnam);
  await settle();
  if (file !== 'index.json') stale.reject(new Error('late abort'));
  await settle();
  assert.equal(f.changes, 1);
  assert.equal(f.requests(file).length, 2);
  checkTaean(f.places);
  assert.equal(timers.size, 0);
  f.places.release();
}

async function run() {
  await hung('index.json');
  await hung('chungnam.json');
  await recover('index.json');
  await recover('chungnam.json');
  await lateProvince(false);
  await lateProvince(true);

  for (const reject of [false, true]) {
    const f = fixture();
    const { places, calls } = f;
    places.tag([]);
    places.release();
    assert.equal(calls.length, 0);
    places.tag([taean]);
    await settle();
    const old = f.latest('index.json');
    places.tag([]);
    assert.ok(old.signal.aborted);
    places.tag([ganseong]);
    await settle();
    if (reject) old.reject(new Error('previous index'));
    else old.resolve(index);
    await settle();
    places.tag([ganseong]);
    await settle();
    assert.deepEqual(calls.map(c => c.file), ['index.json', 'index.json']);
    assert.deepEqual([...timers.values()].map(t => t.delay), [6000], 'Only the active index deadline remains');
    f.latest('index.json').resolve(index);
    await settle();
    assert.equal(calls.length, 3);
    f.latest('gangwon.json').resolve(gangwon);
    await settle();
    assert.equal(places.tag([ganseong])[0].terminal.name, '간성터미널');
    assert.equal(f.changes, 1);
    places.release();
  }

  // The pending index should follow the latest route, not the original stop.
  {
    const f = fixture();
    f.places.tag([taean]);
    f.places.tag([ganseong]);
    await settle();
    f.latest('index.json').resolve(index);
    await settle();
    assert.deepEqual(f.calls.map(r => r.file), ['index.json', 'gangwon.json']);
    f.places.release();
    f.latest('gangwon.json').resolve(null);
    await settle();
    assert.equal(timers.size, 0);
    assert.equal(f.changes, 0);
  }

  // Routes change while standing at a stop. Keep the loaded destination,
  // cancel the departed one and stop its retries, including on final exit.
  const f = fixture();
  const { places } = f;
  await f.enter([taean, ganseong]);
  f.latest('chungnam.json').resolve(chungnam);
  const old = f.latest('gangwon.json');
  await settle();
  checkTaean(places);
  assert.ok(old.signal.aborted);
  old.resolve(gangwon);
  await settle();
  checkTaean(places);
  assert.equal(f.changes, 1);

  for (const exit of [false, true]) {
    places.tag([taean, ganseong]);
    await settle();
    f.latest('gangwon.json').resolve(null);
    await settle();
    assert.equal(timers.size, 1);
    if (exit) places.release();
    else checkTaean(places);
    assert.equal(timers.size, 0);
    assert.equal(f.requests('chungnam.json').length, 1);
  }
  assert.deepEqual(places.loaded, []);
  assert.equal(f.requests('gangwon.json').length, 3);
  await f.enter();
  f.latest('chungnam.json').resolve(chungnam);
  await settle();
  checkTaean(places);
  places.release();
  assert.deepEqual(places.loaded, []);
}

const original = { setTimeout, clearTimeout };
try {
  globalThis.setTimeout = (run, delay) => {
    timers.set(++serial, { run, delay });
    return serial;
  };
  globalThis.clearTimeout = id => timers.delete(id);
  await mismatchedPage();
  await run();
  assert.equal(timers.size, 0);
} finally {
  Object.assign(globalThis, original);
}
console.log('[PASS] Terminal retries, route changes and repeated visits to Taean and Ganseong');
