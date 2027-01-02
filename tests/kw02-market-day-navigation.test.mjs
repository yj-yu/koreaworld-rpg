import assert from 'node:assert/strict';
import test from 'node:test';
import { marketClock, replacementWorldTarget, replacementNavigation } from '../public/app-ext/hampyeong-market-day.js';
import { createHampyeongMarketDay } from '../public/traffic-ext/hampyeong-market-day.js';

const origin = { lat: 35.060, lon: 126.500, kx: 91000, kz: 111000 };
const game = { manifest: { origin } };

test('January 12 is a real market-day calendar entry in the Korean clock', () => {
  const clock = marketClock({
    date: new Date('2027-01-12T12:00:00+09:00'),
    day: 12,
    minute: 360
  });
  assert.equal(clock.market, true);
  assert.equal(clock.active, true);
  assert.equal(clock.label, '장날 우회 운행');
});

test('replacement stop converts its surveyed offset into a playable world target', () => {
  const stop = { id: 'hampyeong-market-east', x: 260, z: 40 };
  const target = replacementWorldTarget(game, stop);
  assert.deepEqual(target, {
    x: (35.065 ? (126.516 - origin.lon) * origin.kx + 260 : 0),
    z: (origin.lat - 35.065) * origin.kz + 40,
    lat: origin.lat - ((origin.lat - 35.065) * origin.kz + 40) / origin.kz,
    lon: origin.lon + ((126.516 - origin.lon) * origin.kx + 260) / origin.kx
  });
  assert.ok(target.lat < 35.065);
  assert.ok(target.lon > 126.516);
});

test('selected replacement remains navigable after save and normal recovery clears it', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 360 });
  service.selectReplacement('hampyeong-market-east');
  const saved = service.save();
  const resumed = createHampyeongMarketDay({ day: 1, minute: 0 });
  assert.equal(resumed.restore(saved), true);
  assert.equal(resumed.state.selectedReplacement, 'hampyeong-market-east');
  assert.equal(resumed.routePlan().walking.available, true);
  resumed.tick({ day: 12, minute: 900 });
  assert.equal(resumed.state.selectedReplacement, null);
  assert.equal(resumed.routePlan().active, false);
});

test('late arrival exposes a deterministic next-service fallback instead of boarding', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 1288 });
  service.selectReplacement('hampyeong-market-east');
  const decision = service.boardingDecision({ arrivalMinute: 1288 });
  assert.equal(decision.canBoard, false);
  assert.equal(decision.fallback, 'next-service-day');
});

test('navigation adapter returns a ready action only when the game can move', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 360 });
  service.selectReplacement('hampyeong-market-east');
  let moved = null;
  const playable = {
    ...game,
    safeTeleport: (...args) => { moved = args; return true; }
  };
  const ready = replacementNavigation(playable, service, 'hampyeong-market-east');
  assert.equal(ready.ok, true);
  playable.safeTeleport(ready.target.x, ready.target.z, ready.stop.name, ready.target.lat, ready.target.lon);
  assert.equal(moved[2], '함평시장 동쪽 임시정류장');
  assert.equal(moved[0], ready.target.x);
  assert.equal(moved[1], ready.target.z);
  assert.equal(replacementNavigation(game, service, 'hampyeong-market-east').reason, 'unavailable');
});

test('unknown or cancelled stops never trigger a teleport', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 360 });
  const playable = { ...game, safeTeleport() { throw new Error('must not move'); } };
  assert.equal(replacementNavigation(playable, service, 'missing-stop').ok, false);
  service.selectReplacement('hampyeong-market-east');
  service.cancelSelection();
  assert.equal(replacementNavigation(playable, service, service.state.selectedReplacement).ok, false);
});
