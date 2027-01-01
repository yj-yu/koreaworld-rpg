// Validate boarding distances against the published game length and every
// ordered passenger call, including reverse trips and intermediate boardings.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as settle } from 'node:timers/promises';
import { joinCoach, coachQuote, remainingCoachCalls } from '../public/traffic-ext/bus-net.js';
import { createBusService } from '../public/traffic-ext/bus-service.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path + '.json', import.meta.url)));
const { origin } = read('chunks/manifest');
const ix = read('bus/coach/index');
const routes = joinCoach(ix, ix.t.map(key => read('bus/coach/t_' + key)));
const service = createBusService({ origin, get: url => url === 'bus/coach/index.json' ? { ...ix, t: [] } : [] });
service.load(0, 0);
await settle();
const edge = { id: 1, stopS: 100, L: 200, pts: [0, 0, 200, 0], cumLen: [0, 200] };
let pairs = 0, reverse = 0, middle = 0;
for (const r of routes.values()) {
  const stops = r.stops.filter(p => !p.via);
  const calls = r.calls.map(id => ix.s[id]);
  const prefix = [0];
  for (let i = 1; i < calls.length; i++) {
    const [, x, z] = calls[i], [, px, pz] = calls[i - 1];
    prefix.push(prefix.at(-1) + Math.hypot(x - px, z - pz));
  }
  for (let start = 0; start < stops.length - 1; start++) {
    const { i, d } = stops[start];
    const call = { e: edge, i, k: 0, d, a: 100 };
    service.passes.length = 0;
    service.passes.push({ id: r.id, r, calls: [call], coach: true, end: false, seq: [edge],
      v: 5, arc: [0], stop: new Map([[edge, call]]) });
    const places = service.places(edge);
    assert.equal(places.length, calls.length - start - 1, r.id);
    const live = start ? null : remainingCoachCalls({ r, d: 0 }, ix);
    for (let end = start + 1; end < calls.length; end++) {
      const [name, x, z] = calls[end];
      const p = places.find(p => p.name === name && p.x === x && p.z === z);
      assert.equal(p.from, calls[start][0]);
      const km = Math.round(r.km * (prefix[end] - prefix[start]) / prefix.at(-1));
      assert.equal(p.km, km, r.id + ' ' + p.from + ' → ' + name);
      if (live) assert.equal(coachQuote(r.kind, p.km).n, coachQuote(r.kind, live[end - 1].km).n);
      pairs++;
      if (start) middle++;
      if (+r.id.slice(6) % 2) reverse++;
    }
  }
}
service.dispose();
assert.ok(pairs > 7500 && reverse && middle);
console.log('[PASS] coach picker fares', { pairs, reverse, middle });
