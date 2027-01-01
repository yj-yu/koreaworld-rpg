// Mock each network leg and track only the 3.2 second weather deadline.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';

globalThis.document ??= { createElement: () => ({
  getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} })
}) };
const saved = { fetch, setTimeout, clearTimeout };
const deadlines = new Set();
globalThis.setTimeout = (fn, ms, ...args) => {
  if (ms !== 3200) return saved.setTimeout(fn, ms, ...args);
  deadlines.add(fn);
  return fn;
};
globalThis.clearTimeout = id => {
  if (typeof id === 'function') deadlines.delete(id);
  else saved.clearTimeout(id);
};

const origin = { lat: 37.8, lon: 128.9, kx: 88200, kz: 111000 };
const create = () => createWeatherSystem({ scene: new THREE.Scene(), origin, autoFetch: false });
const coast = new THREE.Vector3();
const inland = new THREE.Vector3(-17000, 0, 135000);
const island = new THREE.Vector3(-200000, 0, 505000);
const fresh = async () => ({ ok: true, json: async () => ({ current: { weather_code: 0, temperature_2m: 25 } }) });
const aborts = [];
const blocked = (url, { signal }) => new Promise((resolve, reject) => {
  signal.addEventListener('abort', () => {
    aborts.push(url);
    reject(signal.reason);
  }, { once: true });
});

try {
  const w = create();
  globalThis.fetch = blocked;
  const first = w.liveTick(coast);
  assert.equal(deadlines.size, 1);
  let requests = 0;
  globalThis.fetch = url => { requests++; return fresh(url); };
  const moved = w.liveTick(island);
  assert.equal(aborts.length, 3, 'all three stale requests aborted before returning');
  assert.equal(deadlines.size, 0);
  w.liveTick(inland);
  await Promise.all([first, moved]);
  assert.equal(requests, 3, 'rapid travel coalesces to one new batch');
  assert.equal(w.liveData.lat, 36.6);
  assert.equal(w.liveData.lon, 128.7);
  assert.equal(deadlines.size, 0);

  const old = w.syncLiveWeather(blocked, [37.8, 128.9]);
  const current = w.syncLiveWeather(fresh, [33.3, 126.6]);
  assert.equal(aborts.length, 6);
  assert.equal(deadlines.size, 1, 'only the new deadline remains');
  await Promise.all([old, current]);
  assert.equal(w.liveData.lat, 33.3);
  assert.equal(deadlines.size, 0);
  w.dispose();

  const departing = create();
  globalThis.fetch = blocked;
  const dropped = departing.liveTick(coast);
  departing.dispose();
  assert.equal(aborts.length, 9);
  assert.equal(deadlines.size, 0);
  await dropped;
  assert.equal(departing.liveData.live, false);
  assert.equal(departing.liveTick(inland), null);

  // No abort handling at all. The obsolete transport never settles.
  const ignored = create();
  globalThis.fetch = () => new Promise(() => {});
  const stuck = ignored.liveTick(coast);
  globalThis.fetch = fresh;
  await ignored.liveTick(inland);
  await stuck;
  assert.equal(ignored.liveData.lat, 36.6);
  assert.equal(deadlines.size, 0);
  ignored.dispose();

  // A direct sync takes priority over an obsolete automatic retry.
  const mixed = create();
  const waiting = mixed.liveTick(coast);
  mixed.liveTick(island);
  globalThis.fetch = fresh;
  await mixed.syncLiveWeather(fresh, [36.6, 128.7]);
  await waiting;
  assert.equal(mixed.liveData.lat, 36.6);
  assert.equal(deadlines.size, 0);
  mixed.dispose();

  // A slow optional sea lookup may time out without losing the forecast.
  const partial = create();
  globalThis.fetch = (url, options) => url.includes('marine-api') ? blocked(url, options) : fresh(url);
  const forecast = partial.liveTick(inland);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(deadlines.size, 1);
  const [expire] = deadlines;
  expire();
  await forecast;
  assert.equal(partial.liveData.tempLive, 25);
  assert.equal(partial.liveData.sst, null);
  assert.equal(deadlines.size, 0);
  partial.dispose();
} finally {
  Object.assign(globalThis, saved);
}
console.log('[OK] weather deadlines cleared immediately for travel, replacement and disposal');
