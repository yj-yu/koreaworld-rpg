import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as settle } from 'node:timers/promises';
import test from 'node:test';
import { createBusBoarding } from '../public/traffic-ext/bus-boarding.js';
import { createBusService } from '../public/traffic-ext/bus-service.js';
import { createCoachReal } from '../public/traffic-ext/coach-real.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url)));
const empty = () => null;

test('warming a closed board reads only the origin and keeps the first displayed fare', async () => {
  const requests = [];
  const board = createCoachReal(async file => {
    requests.push(file);
    return read('data/coach-real/' + file);
  }, () => board.prefetch('고현'));
  for (let i = 0; i < 100; i++) board.prefetch('고현');
  await settle();
  assert.deepEqual(requests, ['index.json', 'gyeongnam.json']);
  const [place] = board.tag([{ from: '고현', name: '김해', kind: 'intercity' }], 600);
  assert.equal(place.real.next, '11:20');
  assert.equal(place.real.fare, 12700);
  board.release();
  assert.deepEqual(board.loaded, []);
});

class Element {
  children = [];
  value = '';
  append(...items) {
    this.children.push(...items);
    for (const item of items) if (typeof item === 'object') item.parentNode = this;
  }
  replaceChildren(...items) { this.children = items; }
  addEventListener(event, fn) { this[event] = fn; }
  blur() {}
  remove() {}
  setAttribute() {}
}

test('a stationary rider can reopen the Gohyeon board to recover a missing Gimhae fare', async t => {
  let time = 0, requests = 0;
  t.mock.method(performance, 'now', () => time);
  t.mock.method(globalThis, 'fetch', async url => {
    if (!url.pathname.includes('/coach-real/')) return { ok: false };
    if (url.pathname.endsWith('/gyeongnam.json') && ++requests === 1) return { ok: false };
    return { ok: true, json: async () => JSON.parse(readFileSync(url)) };
  });
  await Promise.all([import('../public/traffic-ext/bus-terminals.js'), import('../public/traffic-ext/coach-real.js')]);
  globalThis.document = { head: new Element(), body: new Element(), createElement: () => new Element(), getElementById: empty };
  globalThis.addEventListener = globalThis.removeEventListener = empty;
  const routes = [], stop = { b: true, stopS: 20, L: 40, w: 6, sn: '고현' };
  const service = { coach: true, minute: 600, due: () => [],
    places: () => [{ name: '김해', from: '고현', kind: 'intercity', km: 60 }] };
  const api = createBusBoarding({
    st: { mode: 'walk', pos: { x: 0, y: 0, z: 3 } }, now: () => 0,
    rider: empty, trip: empty, night: empty, fleet: () => [], uBusDoor: { value: new Float32Array(12) },
    service: () => service, routes: () => routes, eachNear: (x, z, visit) => visit(stop),
    sample(e, pos, out) { out[2] = 1; }
  });
  t.after(() => {
    api.dispose();
    delete globalThis.document;
    delete globalThis.addEventListener;
    delete globalThis.removeEventListener;
  });
  api.frame(1.1);
  await settle();
  const dest = document.body.children.find(el => el.id === 'bus-bar').children[1].children[1];
  const toggle = () => dest.click({ stopPropagation() {} });
  assert.equal(requests, 1);
  time = 29999;
  toggle();
  time++;
  toggle(); // Closing is not a retry.
  for (let i = 0; i < 100; i++) assert.ok(!api.places[0].real);
  assert.equal(requests, 1);
  toggle();
  await settle();
  assert.equal(requests, 2);
  const text = el => [el.textContent, ...(el.children || []).map(text)].join(' ');
  const visible = text(document.body.children.at(-1));
  assert.match(visible, /11:20/);
  assert.match(visible, /12,700/);
  assert.equal(api.places[0].fare, 12700);
  assert.equal(api.places[0].real.next, '11:20');
  toggle();
  toggle();
  assert.equal(requests, 2);
});

function gohyeonService(loadTimetable) {
  const { origin } = read('chunks/manifest.json');
  const ix = read('bus/coach/index.json');
  const [, x, z] = ix.s.find(([name]) => name === '고현');
  const service = createBusService({ loadTimetable, origin, get: path => path.startsWith('bus/coach/') ? read(path) : [] });
  const tick = real => service.tick({ real, hour: 10, dt: 1, x, z, fleet: [] });
  const plan = async () => {
    // Advance the real plan through the timetable stage, before road snapping.
    const steps = service.planSteps({}, 0, 0, x, z, 1500);
    steps.next();
    steps.next();
    steps.return();
    await settle();
  };
  return { service, tick, plan };
}

test('disabling real timetables drops province boards and cancels unfinished reads', async t => {
  const signals = [];
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    if (url.pathname.endsWith('/gyeongnam.json')) {
      signals.push(signal);
      if (signals.length > 1) return new Promise(resolve =>
        signal.addEventListener('abort', () => resolve({ ok: false }), { once: true }));
    }
    return { ok: true, json: async () => JSON.parse(readFileSync(url)) };
  });
  await import('../public/traffic-ext/coach-real.js');
  const { service, tick, plan } = gohyeonService();
  tick(true);
  await settle();
  await plan();
  await plan();
  await plan();
  assert.equal(signals.length, 1);
  tick(false);
  tick(true);
  await plan();
  assert.equal(signals.length, 2);
  assert.ok(!signals[1].aborted);
  tick(false);
  assert.ok(signals[1].aborted);
  tick(true);
  await plan();
  assert.equal(signals.length, 3);
  service.dispose();
  assert.ok(signals[2].aborted);
});


test('a service retries a failed import only when another active plan asks for real times', async t => {
  let time = 0, attempts = 0, installs = 0, finish;
  t.mock.method(performance, 'now', () => time);
  const loadTimetable = () => {
    if (++attempts === 1) return Promise.reject(Error('offline'));
    return new Promise(resolve => { finish = () => resolve({
      createCoachReal() { installs++; return { sweep() {}, times() {}, release() {} }; }
    }); });
  };
  const { service, tick, plan } = gohyeonService(loadTimetable);
  tick(true);
  await settle();
  await plan();
  time = 14999;
  await plan();
  assert.equal(attempts, 1);
  time++;
  await plan();
  assert.equal(attempts, 2);
  tick(false);
  finish();
  await settle();
  assert.equal(installs, 0);
  tick(true);
  await plan();
  finish();
  await settle();
  assert.equal(installs, 1);
  service.dispose();
});
