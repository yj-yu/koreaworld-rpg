import assert from 'node:assert/strict';
import { journeySession, handsetDate, travelMode } from '../public/journey/regional/session.js';
import { addEntry, readLog, nearby } from '../public/journey/regional/log.js';

const data = new Map();
const store = {
  getItem: key => data.get(key),
  setItem: (key, value) => data.set(key, value),
};
const wando = { lat:34.316, lon:126.755 };
const origin = { ...wando, kx:90000, kz:111000 };
const st = { mode:'walk', pos:{ x:0, z:0 } };
const G = { manifest:{ origin }, st, clockH: () => 8.5 };
const effect = [];
let resolve;
const session = journeySession({
  G, actor: () => 'A', t: s => s,
  record: (owner, kind, name, pos, key) => addEntry(owner, kind, name, pos, store, Date.now(), key),
  close: () => effect.push('closed'), toast: s => effect.push(s),
  setNav: p => effect.push(p),
  safeTeleport: (...args) => new Promise(done => { resolve = done; effect.push(args); }),
});
const ctx = session.context();
assert.deepEqual(ctx.position(), wando);
assert.equal(ctx.now().getHours(), 8);
assert.equal(ctx.now().getMinutes(), 30);
for (const [hour, day, h] of [[14, 31, 23], [15, 1, 0]]) {
  const d = handsetDate(null, Date.UTC(2026, 11, 31, hour));
  assert.equal(d.getDate(), day);
  assert.equal(d.getHours(), h);
}
assert.equal(ctx.mode(), 'foot');
assert.equal(travelMode({ ...st, bike:true }), 'cycle');
assert.equal(travelMode({ ...st, bike:true, swimP:{on:true} }), 'other');
assert.equal(travelMode({ mode:'drive' }), 'drive');
assert.equal(travelMode({ mode:'fly' }), 'other');
assert.equal(ctx.navigate(NaN, origin.lon, 'Wharf'), false);
assert.equal(ctx.navigate(origin.lat - 1, origin.lon + 1, 'Wharf'), true);
assert.deepEqual(effect.splice(0), [{ x:90000, z:111000, name:'Wharf' }, 'closed']);

let ticks = 0;
const stop = ctx.track(() => assert.fail('replaced listener'));
ctx.track(() => ticks++);
stop();
session.tick();
assert.equal(ticks, 1);
const ride = () => ctx.go(wando.lat, wando.lon, 'Wharf');
const delayed = ride();
assert.equal(ctx.mode(), 'other');
assert.equal(await ride(), false);
session.tick();
assert.equal(ticks, 1);
session.reset();
resolve();
assert.equal(await delayed, false);
assert.equal(effect.length, 1);
assert.equal(ctx.current(), false);
assert.equal(ctx.stamp('islands', 'A'), false);
assert.equal(await ride(), false);
session.tick();
assert.equal(ticks, 1);
const next = session.context();
const fail = next.go(wando.lat, wando.lon, 'Wharf');
resolve(false);
assert.equal(await fail, false);
assert.ok(!effect.includes('closed'));
const success = next.go(wando.lat, wando.lon, 'Wharf');
resolve();
assert.equal(await success, true);
assert.equal(effect.at(-1), 'closed');
assert.equal(next.stamp('islands', 'Wando'), true);
assert.equal(next.stamp('islands', 'Wando'), true);
assert.equal(readLog('A', store).length, 1);
assert.deepEqual(readLog('B', store), []);
assert.equal(addEntry('A', 'money', 'X', null, store), false);
for (let i = 0; i < 60; i++) addEntry('B', 'trails', 'trail' + i, null, store);
assert.equal(readLog('B', store).length, 48);
addEntry('A', 'rural', 'Goheung', {lat:34.61, lon:127.28}, store);
assert.deepEqual(nearby(readLog('A', store), wando).map(r => r.metres), [0]);
const key = data.keys().next().value;
data.set(key, '{"version":2}');
assert.equal(readLog('A', store), null);
assert.equal(next.stamp('rural', 'Unknown'), false);
assert.equal(data.get(key), '{"version":2}');
assert.equal(addEntry('A', 'islands', 'A', wando, { getItem() { throw Error(); } }), false);
console.log('[PASS] regional activity session, clock, cancellation and travel history');
