import assert from 'node:assert/strict';
import test from 'node:test';
import { createHampyeongMarketDayController } from '../public/traffic-ext/hampyeong-market-day-ui.js';

function storage() {
  const map = new Map();
  return { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), map };
}

test('real calendar day selects the market-day branch and exposes the next market day', () => {
  const c = createHampyeongMarketDayController({ storage: storage(), clock: () => new Date('2027-01-12T10:00:00+09:00') });
  assert.equal(c.state.date.day, 12);
  assert.equal(c.state.market, true);
  assert.equal(c.state.phase, 'market-detour');
  assert.equal(c.state.nextMarketDay, 12);
  assert.equal(c.state.replacements.length, 2);
});

test('selection is saved as a browser payload and restored after a new controller is created', () => {
  const s = storage();
  const first = createHampyeongMarketDayController({ storage: s, clock: () => new Date('2027-01-12T10:00:00+09:00') });
  const picked = first.chooseAndSave('hampyeong-market-east');
  assert.equal(picked.ok, true);
  assert.equal(first.state.selectedReplacement, 'hampyeong-market-east');
  const second = createHampyeongMarketDayController({ storage: s, clock: () => new Date('2027-01-12T10:00:00+09:00') });
  assert.equal(second.restore(), true);
  assert.equal(second.state.selectedReplacement, 'hampyeong-market-east');
  assert.equal(second.state.walking.minutes, 3);
});

test('cancel clears the saved selection contract without awarding a second transfer', () => {
  const s = storage();
  const c = createHampyeongMarketDayController({ storage: s, clock: () => new Date('2027-01-12T10:00:00+09:00') });
  c.chooseAndSave('hampyeong-market-east');
  c.cancel();
  c.save();
  const resumed = createHampyeongMarketDayController({ storage: s, clock: () => new Date('2027-01-12T10:00:00+09:00') });
  assert.equal(resumed.restore(), true);
  assert.equal(resumed.state.selectedReplacement, null);
  assert.equal(resumed.service.awardOnce('market-transfer', { coins: 20 }).awarded, true);
  assert.equal(resumed.service.awardOnce('market-transfer', { coins: 20 }).awarded, false);
});

test('after closure the UI reports normal service and removes temporary choices', () => {
  const c = createHampyeongMarketDayController({
    storage: storage(),
    clock: () => new Date('2027-01-12T05:00:00+09:00'),
    layout: { closure: { start: 300, end: 900 } }
  });
  assert.equal(c.state.active, true);
  c.sync(new Date('2027-01-12T15:01:00+09:00'));
  assert.equal(c.state.active, false);
  assert.equal(c.state.phase, 'normal');
  assert.equal(c.state.replacements.length, 0);
  assert.equal(c.state.selectedReplacement, null);
});

test('non-market calendar day keeps the panel hidden-ready and points at the next market day', () => {
  const c = createHampyeongMarketDayController({ storage: storage(), clock: () => new Date('2027-01-13T10:00:00+09:00') });
  assert.equal(c.state.market, false);
  assert.equal(c.state.nextMarketDay, 17);
  assert.equal(c.state.active, false);
});
