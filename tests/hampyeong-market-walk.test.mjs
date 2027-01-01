import assert from 'node:assert/strict';
import test from 'node:test';
import { createHampyeongMarketDay } from '../public/traffic-ext/hampyeong-market-day.js';

test('walking transfer is an explicit state machine and reward is idempotent', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 360 });
  assert.equal(service.beginWalking('hampyeong-market-east', 360).started, true);
  assert.equal(service.state.walk.status, 'walking');
  assert.equal(service.arriveWalking({ distanceM: 80, minute: 362 }).completed, false);
  const first = service.arriveWalking({ distanceM: 20, minute: 363 });
  assert.equal(first.completed, true);
  assert.equal(first.reward.awarded, true);
  assert.equal(service.arriveWalking({ distanceM: 20, minute: 364 }).completed, false);
  assert.equal(service.awardOnce('market-walk:hampyeong-market-east', { coins: 20 }).awarded, false);
});

test('walking state survives reload and is cleared on route recovery', () => {
  const first = createHampyeongMarketDay({ day: 17, minute: 410 });
  first.beginWalking('hampyeong-terminal-west', 410);
  const restored = createHampyeongMarketDay({ day: 17, minute: 420 });
  assert.equal(restored.restore(first.save()), true);
  assert.equal(restored.state.walk.status, 'walking');
  restored.tick({ day: 18, minute: 301 });
  assert.equal(restored.state.phase, 'normal');
  assert.equal(restored.state.walk.status, 'idle');
});
