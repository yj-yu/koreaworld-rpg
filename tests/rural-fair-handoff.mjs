import assert from 'node:assert/strict';
import { clock } from '../public/journey/rural/daily.js';
import { blank, execute, radius, valid } from '../public/journey/rural/ledger.js';
import { distance, regions, route } from '../public/journey/rural/places.js';
import { handoffPoint } from '../public/journey/rural/fair-handoff.js';

// Synthetic physical centres are deliberately outside the original 170 m
// area. No separate market file or theme should be needed for this replay.
const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 };
const loc = (x, z) => ({ lat: origin.lat - z / origin.kz, lon: origin.lon + x / origin.kx });
const marker = (stop, sido, metres) => ({
  name: stop.name, sido, days: stop.digits,
  x: (stop.lon - origin.lon) * origin.kx + metres, z: (origin.lat - stop.lat) * origin.kz,
});
const issue = (state, env, type, extra) => execute(state, {
  ...extra, type, actor: env.actor, day: env.day, rev: state.rev,
}, env);
const pickup = (region, crop, env, channel = 'fair') => {
  const result = issue(blank(), { ...env, position: regions[region] }, 'take', {
    region, crop, centre: region === 'jeju' ? 21 : 0, channel, quantity: 1,
  });
  assert(!result.error, result.error);
  return JSON.parse(JSON.stringify(result.state));
};

for (const [region, crop, province, offset] of [
  ['tongyeong', 'oyster', '경남', 6600],
  ['cheongsong', 'apple', '경북', 400],
  ['wando', 'kelp', '전남', 800],
]) {
  const stop = route(region, 'fair').at(-1);
  const date = 10 + stop.digits[0];
  const base = { ...clock(new Date(2026, 10, date, 10)), actor: 'owner', mode: 'foot' };
  const state = pickup(region, crop, base);
  const market = marker(stop, province, offset);
  const position = loc(market.x + 20, market.z);
  const env = { ...base, position };
  assert(distance(position, stop) > radius);
  assert.equal(issue(state, env, 'handoff', { market, position: stop }).error, 'away');
  const legacy = issue(state, { ...base, position: stop }, 'handoff');
  assert(legacy.earned > 0);

  let queries = 0;
  const service = {
    today(x, z, day, reach) {
      queries++;
      assert(Math.abs(x - market.x - 20) < .001 && Math.abs(z - market.z) < .001);
      assert.equal(day, date);
      assert.equal(reach, radius);
      return market;
    },
    near() { assert.fail('do not load stall geometry'); },
    open() { assert.fail('do not inspect traders'); },
  };
  const game = { manifest: { origin }, scene: { userData: { fiveDays: service } } };
  game.self = game;
  env.game = game;
  assert.deepEqual(issue(state, { ...env, position: stop }, 'handoff'), legacy);
  assert.equal(queries, 0);
  const shown = handoffPoint(stop, env, radius);
  assert.equal(shown.name, stop.name);
  assert(distance(shown, position) < radius);
  const result = issue(state, env, 'handoff');
  assert.equal(queries, 2);
  assert.deepEqual(result, legacy);
  assert(valid(JSON.parse(JSON.stringify(result.state))));
  assert.equal(issue(result.state, env, 'handoff').error, 'empty');
  assert.equal(issue(state, { ...env, hour: 16 }, 'handoff').error, 'closed');
  assert.equal(issue(state, { ...env, mode: 'other' }, 'handoff').error, 'mode');
  // Re-read the live world after drawing. A stale marker or a matching
  // date digit alone is not evidence of the same destination.
  for (const change of [{ name: '다른 장' }, { sido: '강원' }, { days: [date % 10] },
    { days: [1, 6] }, { x: NaN }, { z: '0' }, { x: market.x + 500 }]) {
    service.today = () => ({ ...market, ...change });
    assert.equal(issue(state, env, 'handoff').error, 'away');
  }
  service.today = () => { throw Error('theme detached'); };
  assert.equal(issue(state, env, 'handoff').error, 'away');
  delete game.scene.userData.fiveDays;
  assert.equal(issue(state, env, 'handoff').error, 'away');
}

// Two towns can have a similarly named market. Do not silently move a
// Sunchang consignment to Suncheon, or change its market days.
const sunchang = route('gimje', 'fair').at(-1);
assert.equal(sunchang.name, '순창 아랫장');
const physical = marker(sunchang, '전남', 900);
physical.name = '순천 아랫장';
const game = { manifest: { origin }, scene: { userData: { fiveDays: { today: () => physical } } } };
const env = { ...clock(new Date(2027, 3, 12, 10)), actor: 'a', mode: 'drive',
  position: loc(physical.x, physical.z), game };
assert.equal(issue(pickup('gimje', 'rice', env), env, 'handoff').error, 'away');
let calls = 0;
game.scene.userData.fiveDays.today = () => { calls++; return physical; };
assert.equal(issue(pickup('jeju', 'tangerine', env), env, 'handoff').error, 'away');
assert.equal(issue(pickup('gimje', 'rice', env, 'wholesale'), env, 'handoff').error, 'away');
assert.equal(calls, 0);
console.log('Fair handoff compatibility, original settlement and live location checks passed.');
