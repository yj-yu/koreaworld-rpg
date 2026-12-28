// Run with node tests/regional-family-school.mjs. Build the same regional
// households as civic-work.mjs and exercise the actual shared family clock.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { regionPool, regionPlaces } from '../public/npc/regional-citizen.js';
import { hashString } from '../public/npc/core.js';
import { famCitizens, needsSchool } from '../public/god/family.js';
import { setSource } from '../public/lib/civic-kr.js';
import { tileKey } from '../public/lib/civic-kr-core.js';

const read = f => JSON.parse(readFileSync(f, 'utf8'));
const manifest = read('public/chunks/manifest.json'), O = manifest.origin;
const atlas = read('public/data/korea-atlas.json'), zones = read('public/data/school-zones.json');
const templates = read('public/data/npc/templates.json'), jobs = read('public/data/npc/routines.json').jobs;
const cast = read('public/data/npc/seoul-citizens.json').citizens.map(n =>
  jobs[n.uuid] ? { ...n, occupation: jobs[n.uuid] } : n);
const places = regionPlaces(atlas.places.map(([name, , kind, lat, lon]) => ({ name, kind, lat, lon })));
const home = n => {
  const { lat, lon } = n.anchors.home;
  return [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
};
const marker = { lat: 70, lon: 100 };
let homes = 0, students = 0, lookups = 0, empty = 0;
let student, adults, single, border;
for (const [sido, sigungu, lat, lon] of atlas.regions) {
  if (sido === '서울') continue;
  const pool = regionPool(cast, { sido, sigungu, lat, lon }, places, templates, hashString, () => []);
  for (const n of pool) {
    const [x, z] = home(n);
    if (manifest.chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)]) continue;
    const family = famCitizens(n, [], { school: marker });
    const uses = family.some(c => c.anchors.work.lat === marker.lat);
    assert.equal(needsSchool(n), uses, n.uuid);
    homes++;
    if (!family.length) { empty++; single ||= n; }
    else if (!uses) adults ||= n;
    if (!uses) continue;
    students++;
    if (zones.some(([a, b]) => Math.hypot(a - x, b - z) < 1500)) { border ||= n; continue; }
    lookups++;
    student ||= n;
  }
}
assert.ok(homes > 16000 && students > 2000 && lookups < homes / 5);
assert.ok(student && adults && single && border);
console.log('[PASS] Regional family anchors', { homes, empty, students, lookups });

// Supply the real family module and civic loader, but take control of when
// tile requests finish. Individual regional parents are not in N.citizens.
const original = new Map(['document', 'localStorage', 'fetch', 'setInterval'].map(k =>
  [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
const timer = Promise.withResolvers();
const N = { citizens: [], life: {}, hide: new Set() };
try {
  globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {} });
  globalThis.fetch = async url => Response.json(String(url).endsWith('school-zones.json') ? zones : {});
  globalThis.setInterval = (fn, ms) => { assert.equal(ms, 1000); timer.resolve(fn); };
  const { start } = await import('../public/home/famout.js');
  start({ manifest, npc: N });
  const tick = await timer.promise;
  const visit = (n, keep = []) => {
    localStorage['seoulworld-rpg.body.v1'] = JSON.stringify({ by: Object.fromEntries(keep.map(k => [k.uuid, {}])) });
    N.life.n = n;
    tick();
  };
  let requests = 0;
  const [x, z] = home(student), key = tileKey(x, z);
  const source = () => {
    const requested = Promise.withResolvers(), data = Promise.withResolvers();
    setSource(async file => {
      requests++;
      if (file === 'index.json') return { tiles: { [key]: 1 } };
      assert.equal(file, 't_' + key + '.json');
      requested.resolve();
      return data.promise;
    });
    return { requested: requested.promise, reply: data.resolve };
  };
  const child = () => N.citizens.find(c => c.age >= 7 && c.age < 20);
  const first = source();
  visit(single);
  assert.equal(N.citizens.length, 0);
  visit(adults);
  assert.ok(N.citizens.length);
  visit(border);
  assert.equal(child().anchors.work.label, '학교');
  await flush();
  assert.equal(requests, 0);

  // A second visit to the same UUID must not adopt the forgotten answer.
  visit(student);
  await first.requested;
  assert.equal(N.citizens.length, 0);
  visit(single);
  const second = source();
  visit(student);
  await second.requested;
  first.reply({});
  await flush();
  tick();
  assert.equal(N.citizens.length, 0);
  const school = [Math.round(x), Math.round(z)];
  second.reply({ school: school.map(v => v - Math.floor(v / 16000) * 16000) });
  await flush();
  tick();
  assert.equal(child().anchors.work.label, '학교');
  assert.equal(requests, 4);
  const members = N.citizens.slice();
  visit(single, [student]);
  visit(student);
  assert.deepEqual(N.citizens, members);
  assert.equal(requests, 4);

  // Leaving while the parent remains saved must still build their family.
  visit(single);
  const third = source();
  visit(student);
  await third.requested;
  visit(single, [student]);
  third.reply({});
  await flush();
  assert.deepEqual(child().anchors.work, student.anchors.shelter);
  visit(null);
  assert.equal(N.citizens.length, 0);
  assert.equal(requests, 6);
  console.log('[PASS] No unused fetches, forgotten reply ignored, retained parent and fallback preserved');
} finally {
  for (const [key, desc] of original) {
    if (desc) Object.defineProperty(globalThis, key, desc);
    else delete globalThis[key];
  }
}
