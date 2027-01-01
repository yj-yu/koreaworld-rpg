// Nationwide Korean social interaction, neighborhood topics, honorifics & bounded network tests
import assert from 'node:assert/strict';
import {
  emsSurvival,
  greedySites,
  RAMP,
  unpackPts,
  pickSpeechRegister,
  honorificTitle,
  normalizeRegion,
  REGION_TOPICS,
  pickNeighborhoodTopic,
  createSocialNetwork,
} from '../public/social/social-model.js';

// 1) NaN and edge-case resilience in shared social-model helpers
{
  const sNan = emsSurvival({ tAmb: NaN, tEr: NaN, cpr: NaN, app: NaN, awakeDensity: NaN, homeShare: NaN });
  assert.ok(Number.isFinite(sNan) && sNan >= 0 && sNan <= 1, `emsSurvival NaN guard: ${sNan}`);
  const sClamp = emsSurvival({ tAmb: -5, tEr: 10, cpr: 2.5, app: -1, awakeDensity: -3, homeShare: 3 });
  assert.ok(Number.isFinite(sClamp) && sClamp >= 0 && sClamp <= 1, `emsSurvival clamp: ${sClamp}`);

  for (const fn of [RAMP.bad, RAMP.need]) {
    for (const v of [NaN, Infinity, -Infinity, -1, 0, 0.5, 1, 2]) {
      const rgb = fn(v);
      assert.equal(rgb.length, 3);
      assert.ok(rgb.every(c => Number.isFinite(c) && c >= 0 && c <= 255), `RAMP(${v})=${rgb}`);
    }
  }
  assert.deepEqual(unpackPts(null), []);
  assert.deepEqual(unpackPts({}), []);
  assert.deepEqual(greedySites({ k: 0, cands: [[0]] }), []);
  console.log('[PASS] social-model NaN, clamp and empty-input guards');
}

// 2) Authentic Korean speech register (존댓말/해요체/하십시오체 vs 반말) & honorific titles
{
  // Strangers default to haeyo (polite everyday Korean)
  assert.equal(pickSpeechRegister({ speakerAge: 30, listenerAge: 30, closeness: 0 }), 'haeyo');
  assert.equal(pickSpeechRegister({ speakerAge: 55, listenerAge: 28, closeness: 0.1 }), 'haeyo');
  // Large upward age gap -> hapsyo
  assert.equal(pickSpeechRegister({ speakerAge: 25, listenerAge: 70, closeness: 0.2 }), 'hapsyo');
  assert.equal(honorificTitle({ speakerAge: 25, listenerAge: 70, closeness: 0.2 }).ko, '어르신');
  // Formal override -> hapsyo
  assert.equal(pickSpeechRegister({ speakerAge: 30, listenerAge: 30, closeness: 0.9, formal: true }), 'hapsyo');
  // Close same-age peers -> banmal
  assert.equal(pickSpeechRegister({ speakerAge: 28, listenerAge: 29, closeness: 0.85 }), 'banmal');
  assert.equal(honorificTitle({ speakerAge: 28, listenerAge: 29, closeness: 0.85 }).ko, '친구');
  // Never banmal to an older adult stranger
  assert.notEqual(pickSpeechRegister({ speakerAge: 25, listenerAge: 45, closeness: 0.8 }), 'banmal');
  // Close adult to child or two children -> banmal
  assert.equal(pickSpeechRegister({ speakerAge: 35, listenerAge: 10, closeness: 0.7 }), 'banmal');
  assert.equal(pickSpeechRegister({ speakerAge: 12, listenerAge: 13, closeness: 0.5 }), 'banmal');
  // NaN resilience
  assert.equal(pickSpeechRegister({ speakerAge: NaN, listenerAge: NaN, closeness: NaN }), 'haeyo');
  console.log('[PASS] Korean speech register & honorific title rules');
}

// 3) Nationwide neighborhood topics: no Seoul-only leakage in regional cities + context sensitivity
{
  assert.equal(normalizeRegion('부산광역시'), '부산');
  assert.equal(normalizeRegion('강원특별자치도'), '강원');
  assert.equal(normalizeRegion('제주특별자치도'), '제주');
  assert.equal(normalizeRegion('대구광역시 중구'), '대구');

  const regionalCities = ['부산광역시', '대구광역시', '대전광역시', '광주광역시', '제주특별자치도', '강원특별자치도', '울산광역시', '세종특별자치시'];
  for (const reg of regionalCities) {
    for (let seed = 0; seed < 6; seed++) {
      const t = pickNeighborhoodTopic({ region: reg, hour: 15, weather: 'clear', season: 'autumn', speakerAge: 28, listenerAge: 30, closeness: 0.2, seed });
      assert.ok(t.ko && t.en, `${reg} topic has ko and en`);
      assert.ok(!/서울|한강|강남/.test(t.ko), `${reg} chatter must not leak Seoul references: ${t.ko}`);
      assert.ok(!/[\u2013\u2014\u00B7]/.test(t.ko + t.en), 'No forbidden punctuation');
    }
  }

  // Register changes phrasing for the same weather/time/region topic
  const rainHapsyo = pickNeighborhoodTopic({ region: '부산', weather: 'rain', speakerAge: 24, listenerAge: 70, closeness: 0.1, seed: 0 });
  const rainHaeyo = pickNeighborhoodTopic({ region: '부산', weather: 'rain', speakerAge: 30, listenerAge: 32, closeness: 0.2, seed: 0 });
  const rainBanmal = pickNeighborhoodTopic({ region: '부산', weather: 'rain', speakerAge: 28, listenerAge: 28, closeness: 0.9, seed: 0 });
  assert.equal(rainHapsyo.register, 'hapsyo');
  assert.equal(rainHaeyo.register, 'haeyo');
  assert.equal(rainBanmal.register, 'banmal');
  assert.ok(rainHapsyo.ko !== rainHaeyo.ko && rainHaeyo.ko !== rainBanmal.ko, 'Register produces distinct Korean phrasing');

  // Time-of-day and season contextual chatter
  const lunch = pickNeighborhoodTopic({ region: '대전', hour: 12, weather: 'clear', seed: 1 });
  assert.equal(lunch.context, 'time');
  assert.ok(lunch.ko.includes('점심'));
  const autumn = pickNeighborhoodTopic({ region: '강원', hour: 15, weather: 'clear', season: 'autumn', seed: 1 });
  assert.equal(autumn.context, 'season');
  assert.ok(autumn.ko.includes('단풍'));

  // All REGION_TOPICS entries clean of forbidden punctuation
  for (const rows of Object.values(REGION_TOPICS)) {
    for (const row of rows) {
      assert.ok(!/[\u2013\u2014\u00B7]/.test(row.join(' ')), `Clean punctuation in ${row[0]}`);
    }
  }
  console.log('[PASS] Nationwide regional topics, weather/time/season & register phrasing');
}

// 4) Bounded Korean social network, encounters & regional rumor diffusion
{
  const net = createSocialNetwork({ maxNodes: 32, maxEdgesPerNode: 8, maxRumors: 10 });

  // Self-loop and invalid IDs ignored
  assert.equal(net.recordEncounter('a', 'a', { region: '부산' }), 0);
  assert.equal(net.recordEncounter('', 'b', { region: '부산' }), 0);

  // Shared routine places build stronger ties than brief street passings
  const cStreet = net.recordEncounter('b1', 'b2', { region: '부산', now: 1, durationMin: 5, sharedPlace: false });
  const cMarket = net.recordEncounter('b1', 'b3', { region: '부산', now: 1, durationMin: 5, sharedPlace: true });
  assert.ok(cMarket > cStreet, 'Shared place strengthens tie faster');
  assert.equal(net.closenessOf('b1', 'b3'), net.closenessOf('b3', 'b1'), 'Symmetric tie closeness');

  // Build Busan chain b1 <-> b3 <-> b4 and weak cross-region tie b1 <-> s1 (Seoul)
  for (let i = 0; i < 4; i++) {
    net.recordEncounter('b1', 'b3', { region: '부산', now: 2 + i, durationMin: 15, sharedPlace: true });
    net.recordEncounter('b3', 'b4', { region: '부산', now: 2 + i, durationMin: 15, sharedPlace: true });
  }
  net.recordEncounter('b1', 's1', { region: '서울', now: 2, durationMin: 5, sharedPlace: false });
  // Ensure b1 remains in Busan after encounter
  net.recordEncounter('b1', 'b2', { region: '부산', now: 6, durationMin: 10, sharedPlace: true });

  net.seedRumor('busan_fest', 'b1', { region: '부산', topic: 'festival', ko: '불꽃축제가 열려요.', en: 'Fireworks festival is on.', createdAt: 6 });
  net.stepDiffusion({ now: 7, decayPerHour: 0 });
  const r1 = net.getRumor('busan_fest');
  assert.equal(r1.heard.has('b3'), true, 'Busan neighbor hears local rumor at hop 1');
  assert.equal(r1.heard.has('s1'), false, 'Weak cross-region Seoul tie does not immediately receive local Busan rumor');

  net.stepDiffusion({ now: 8, decayPerHour: 0 });
  assert.equal(r1.heard.has('b4'), true, 'Second-hop Busan neighbor hears rumor');
  assert.equal(r1.hops.get('b4'), 2);

  // Decay removes very weak ties without NaN
  net.stepDiffusion({ now: 200, decayPerHour: 0.05 });
  assert.ok(Number.isFinite(net.closenessOf('b1', 'b3')));

  // Strict memory caps under heavy churn
  for (let i = 0; i < 120; i++) {
    net.recordEncounter(`n${i}`, `n${i + 1}`, { region: i % 2 ? '대구' : '제주', now: 300 + i });
    net.recordEncounter('hub', `n${i}`, { region: '대전', now: 300 + i });
    net.seedRumor(`r${i}`, `n${i}`, { region: '광주', createdAt: 300 + i });
  }
  const st = net.stats();
  assert.ok(st.nodes <= 32, `nodes bounded: ${st.nodes} <= 32`);
  assert.ok(st.rumors <= 10, `rumors bounded: ${st.rumors} <= 10`);
  console.log('[PASS] Bounded social network, encounters & regional rumor diffusion', st);
}

console.log('\nALL kr-social-realism unit tests PASSED!');
