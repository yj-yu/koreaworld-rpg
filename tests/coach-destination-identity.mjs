import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as settle } from 'node:timers/promises';
import { joinCoach } from '../public/traffic-ext/bus-net.js';
import { createBusService } from '../public/traffic-ext/bus-service.js';
import { createBusBoarding } from '../public/traffic-ext/bus-boarding.js';
import { createPicker } from '../public/traffic-ext/coach-picker.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path + '.json', import.meta.url)));
const { origin } = read('chunks/manifest');
const ix = read('bus/coach/index');
const routes = joinCoach(ix, ix.t.map(key => read('bus/coach/t_' + key)));
const service = createBusService({ origin, get: url => url === 'bus/coach/index.json' ? { ...ix, t: [] } : [] });
service.load(0, 0);
await settle();

// Include reverse runs. Find every origin where one name could designate
// two coordinates. The fixture only replaces the local road geometry.
const byOrigin = new Map();
for (const r of routes.values()) {
  for (const id of r.calls.slice(0, -1)) {
    if (!byOrigin.has(id)) byOrigin.set(id, []);
    byOrigin.get(id).push(r);
  }
}
const separations = new Set(), taein = [], split = [], edge = { id: 1, stopS: 100, L: 200, pts: [0, 0, 200, 0], cumLen: [0, 200] };
let paired = 0, checks = 0;
for (const [from, trips] of byOrigin) {
  const seen = new Map(), duplicates = new Map();
  for (const r of trips) for (const id of r.calls.slice(r.calls.indexOf(from) + 1)) {
    const [name, x, z] = ix.s[id];
    if (!seen.has(name)) seen.set(name, id);
    const other = seen.get(name);
    if (other === id) continue;
    const d = Math.hypot(x - ix.s[other][1], z - ix.s[other][2]);
    assert.ok(d <= 1110 || d >= 6390, 'review separation threshold for ' + name);
    duplicates.set(name, d);
  }
  if (!duplicates.size) continue;
  service.passes.length = 0;
  for (const r of trips) {
    const { i, d } = r.stops.filter(p => !p.via)[r.calls.indexOf(from)];
    const call = { e: edge, i, k: 0, d, a: 100 };
    service.passes.push({ id: r.id, r, calls: [call], coach: true, end: false, seq: [edge],
      v: 5, arc: [0], stop: new Map([[edge, call]]) });
  }
  const places = service.places(edge);
  for (const [name, d] of duplicates) {
    const options = places.filter(p => p.name === name);
    if (d <= 1110) {
      assert.equal(options.length, 1);
      if (name === '태인') {
        assert.equal(d, 0);
        taein.push(ix.s[from][0]);
        const [place] = options;
        service.select(name, place);
        for (const pass of service.passes) {
          const downstream = pass.r.calls.slice(pass.r.calls.indexOf(from) + 1);
          assert.equal(service.goesTo(pass), downstream.some(i => ix.s[i][0] === name));
          checks++;
        }
        service.wish = '';
      }
      paired++;
      continue;
    }
    assert.equal(options.length, 2);
    separations.add(Math.round(d));
    split.push(ix.s[from][0] + '→' + name);
    for (const place of options) {
      service.select(name, place);
      service.tick({ hour: 9, real: true, want: edge, x: 0, z: 0, dt: .5, fleet: [], spare: () => false });
      assert.equal(service.wish, name);
      assert.deepEqual(service.target, { x: place.x, z: place.z });
      const eligible = new Set();
      for (const pass of service.passes) {
        const downstream = pass.r.calls.slice(pass.r.calls.indexOf(from) + 1);
        const matches = downstream.some(i => ix.s[i][1] === place.x && ix.s[i][2] === place.z);
        if (matches) eligible.add(pass);
        assert.equal(service.goesTo(pass), matches, pass.id + ' → ' + JSON.stringify(place));
        checks++;
      }
      for (const { pass } of service.due(edge)) assert.ok(eligible.has(pass));
    }
    service.wish = name;
    assert.equal(service.target, null, 'legacy name-only selection clears the point');
    for (const p of options) {
      assert.ok(service.passes.some(pass => service.goesTo(pass) && pass.r.calls.some(id => ix.s[id][1] === p.x)));
    }
    service.wish = '';
  }
}
assert.deepEqual(split.sort(), ['장계→안성', '장수→안성', '광주→안성', '대전→안성'].sort());
assert.deepEqual(taein.sort(), ['전주', '완산동'].sort());
assert.ok(paired > 20 && checks > 100);
console.log({ split, paired, checks, separations });

// Click the other homonym in the actual picker, then simulate the wrong
// service surviving a replan. Never skip to its namesake endpoint.
class Element {
  children = [];
  append(...items) { this.children.push(...items); }
  setAttribute() {}
  remove() {}
}
globalThis.document = { head: new Element(), body: new Element(), createElement: () => new Element(), getElementById: () => null };
globalThis.addEventListener = globalThis.removeEventListener = () => {};
const options = ix.s.filter(([name]) => name === '안성').map(([name, x, z]) => ({ name, x, z, kind: 'intercity', fare: 1000, km: 10 }));
const [a, b] = options;
const picker = createPicker({ tr: s => s, place: s => s, pick: service.select });
service.select(a.name, a);
picker.toggle(options, service.wish, service.target);
const [first, second] = document.body.children.at(-1).children[3].children.map(li => li.children[0]);
assert.equal(first.className, 'on');
assert.equal(second.className, '');
second.onclick();
assert.deepEqual(service.target, { x: b.x, z: b.z });
let line = [a], landed;
service.line = () => line;
globalThis.__game = { safeTeleport(x, z) { landed = [x, z]; } };
const api = createBusBoarding({ st: { pos: {} }, service: () => service, rider: () => ({ kind: 'coach' }), drop() {} });
assert.equal(await api.fly(), false);
assert.equal(landed, undefined);
line = [b];
assert.equal(await api.fly(), true);
assert.deepEqual(landed, [b.x, b.z]);
assert.equal(service.wish, '');
assert.equal(service.target, null);
api.dispose();
service.dispose();
