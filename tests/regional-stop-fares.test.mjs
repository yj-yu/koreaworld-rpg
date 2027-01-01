import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { createCityInteract } from '../public/interact/city-interact.js';

// Exercise the actual interaction, payment and transfer paths. Keep the
// simulated position in a different province from the stop throughout.
function element() {
  return {
    ownerDocument: globalThis.document, children: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    style: {}, dataset: {}, clientWidth: 360, clientHeight: 480, getContext: () => null,
    appendChild(el) { this.children.push(el); el.parentNode = this; }, append() {}, prepend() {},
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(e => e !== this); },
    set innerHTML(v) { this.children.length = 0; }, get firstChild() { return this.children[0]; },
    addEventListener() {}, setAttribute(k, v) { (this.attrs ||= {})[k] = v; }, querySelectorAll: () => [],
  };
}

test('regional fares use the same district for the sign, card reader and transfer chain', async t => {
  let now = Date.UTC(2026, 11, 9, 3), won = 100000, lookups = 0, requests = 0;
  t.mock.method(Date, 'now', () => now);
  const store = new Map();
  const card = () => JSON.parse(store.get('seoulworld-rpg.kpass.v1'));
  const D = { baseURI: new URL('../public/', import.meta.url).href, defaultView: globalThis, createElement: element,
    body: element(), head: element(), getElementById: () => null, addEventListener() {}, removeEventListener() {} };
  for (const [key, value] of Object.entries({
    document: D, window: globalThis, location: { search: '' }, addEventListener() {}, dispatchEvent() {},
    requestAnimationFrame() {}, cancelAnimationFrame() {}, __game: { hour: 12, weekday: 3 },
    localStorage: { getItem: key => store.get(key), setItem: (key, value) => store.set(key, value) },
    fetch: async url => {
      if (String(url).endsWith('korea-gov.json')) requests++;
      return new Response(readFileSync(url));
    },
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]);
  }
  const n = { age: 34 };
  const traffic = { regional: true, agents: [], riding: null };
  const wallet = { stats: () => ({ won }), addWon(v) { won += v; } };
  const streamer = { nearestRoad: () => null, korea: { detectRegion() { lookups++; return { sido: '경기', sigungu: '수원시' }; } } };
  const ci = await createCityInteract({
    THREE, st: { mode: 'walk', pos: new THREE.Vector3(), yaw: 0, camYaw: 0, camPitch: 0 },
    keys: new Set(), camera: new THREE.PerspectiveCamera(), scene: new THREE.Scene(), velVec: new THREE.Vector3(),
    getPerson: () => new THREE.Group(), heightAt: () => 0, env: { tod: 'noon' }, npc: () => ({ life: { n } }),
    toXZ: (lat, lon) => [(lon - 127) * 88237, (37.5 - lat) * 110950], toLL: () => [37.5, 127],
    toast() {}, quests: async () => wallet, traffic: () => traffic, streamer, coll: { roofAt: () => -Infinity },
  });
  const quote = fareArea => ci.busQuote('100', { fareArea });
  const board = async (fareArea, no, coach = null) => {
    const before = won;
    assert.equal(await ci.busEnter(no, () => true, coach, { fareArea }), true);
    return before - won;
  };
  const alight = () => {
    traffic.riding = {};
    ci.update(.2);
    traffic.riding = null;
    ci.update(.2);
    now += 5 * 6e4;
  };
  // A road shelter carries the original survey point, not the boarding tile.
  const platform = { x: 94649.6, z: -72105.7 };
  traffic.boarding = { fareAreaAt: s => s === platform ? '강원|양구군' : undefined };
  assert.equal(ci.busQuote('100', platform).fare, quote('강원|양구군').fare);
  assert.equal(lookups, 0);
  assert.equal(quote('강원|인제군').fare, 1000);
  assert.equal(quote('강원|양구군').fw, null);
  assert.equal(quote('경북|청송군').fare, 0);
  assert.equal(quote('경남|하동군').fare, 100);
  n.age = 15;
  assert.equal(quote('충남|공주시').fare, 0);
  assert.equal(quote('경기|수원시').fare, 900);
  n.age = 34;
  assert.equal(await board('경남|하동군', '90'), 100);
  assert.equal(card().won, 100);
  assert.equal(card().metro, false);
  assert.equal(lookups, 0);
  assert.equal(requests, 0);
  alight();

  // The stop card can carry a wrapper or the raw stop.
  const labels = el => [el.textContent, ...el.children.flatMap(labels)].join(' ');
  for (const s of [{ name: '읍내', fareArea: '경남|하동군' },
    { name: '읍내', fareArea: '경기|수원시', regionalStop: { fareArea: '경남|하동군' } }]) {
    await ci.run({ kind: 'bus', s, x: 0, z: 0 });
    assert.match(labels(D.body), /누구나 100원/);
    ci.close();
  }

  // Busan forbids reusing an earlier route number even after another line.
  now += 120 * 6e4;
  assert.equal(await board('부산|강서구', '86'), 1550);
  alight();
  assert.equal(await board('부산|강서구', '1'), 0);
  alight();
  assert.equal(await board('부산|강서구', '86'), 1550);
  alight();
  const prior = card();
  assert.equal(await board('경북|청송군', 'coach', { n: 6300 }), 6300);
  assert.deepEqual(card(), prior);
  now = Date.UTC(2026, 11, 31, 15);
  assert.equal(quote('강원|인제군').fare, 0);
  n.age = 10;
  assert.equal(quote('경남|창원시 성산구').fare, 0);
  n.age = 34;
  globalThis.__game.hour = 12;
  traffic.regional = false;
  assert.equal(ci.busQuote('9001', { fareArea: '경북|청송군' }).fare, 3000);
  traffic.regional = true;
  for (const fareArea of [undefined, 7, '미상|청송군', '경북|', '경북|청송군|수원시']) {
    const before = lookups;
    assert.equal(quote(fareArea).fare, 1650);
    assert.equal(lookups - before, 1);
  }
  assert.equal(requests, 1);
});
