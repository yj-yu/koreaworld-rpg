import assert from 'node:assert/strict';
import { journeySession, handsetDate, travelMode } from '../public/journey/regional/session.js';
import { addEntry, readLog, nearby } from '../public/journey/regional/log.js';
import { clock } from '../public/journey/rural/daily.js';
import { blank, execute } from '../public/journey/rural/ledger.js';
import { weekPlan } from '../public/journey/rural/week-plan.js';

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
// A spring-forward on the device can skip midnight or part of an hour.
// The game's KST pickup slots remain consecutive even in those time zones.
const originalTZ = process.env.TZ;
try {
  for (const [zone, date, start, end] of [
    ['America/Santiago', '2026-09-06', 0, 60],
    ['America/New_York', '2027-03-14', 120, 180],
    ['Australia/Lord_Howe', '2027-10-03', 120, 150],
    ['Asia/Seoul', '2028-03-01', 0, 60],
  ]) {
    process.env.TZ = zone;
    const midnight = Date.parse(date + 'T00:00:00+09:00');
    const day = Math.floor((midnight + 9 * 3600000) / 86400000);
    const previous = clock(handsetDate(null, midnight - 60000));
    assert.equal(previous.day, day - 1);
    assert.equal(previous.hour * 60 + previous.minute, 1439);
    for (let minute = start; minute <= end; minute += 15) {
      const live = handsetDate(null, midnight + minute * 60000);
      const simulated = handsetDate(minute / 60, midnight);
      const env = { ...clock(live), mode: 'drive', actor: 'driver' };
      assert.equal(env.day, day);
      assert.equal(env.hour * 60 + env.minute, minute, zone);
      assert.deepEqual(clock(simulated), clock(live));
      const [year, month, dom] = date.split('-').map(Number);
      assert.equal(live.getTime(), new Date(year, month - 1, dom, 0, minute).getTime());
      const choice = { region: 'jeju', crop: 'tangerine', centre: 39, channel: 'island' };
      const [row] = weekPlan(blank(), env, choice, minute / 15);
      assert.equal(row.past, false);
      assert.ok(row.bill?.eligible);
      const pin = { type: 'pin', rev: 0, actor: env.actor, day, plan: row.plan };
      assert.deepEqual(execute(blank(), pin, env).state?.plan, row.plan);
    }
  }
} finally {
  if (originalTZ === undefined) delete process.env.TZ;
  else process.env.TZ = originalTZ;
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
