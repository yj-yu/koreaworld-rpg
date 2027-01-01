// 범종 절 표 자동 맞춤(scripts/bake-temple-bell.mjs): 히어로 절이 world-static 에 늘면 손으로 다시 구운 표(public/journey/bell-core.js TEMPLES)가
// 늘 늦었음(lead: 10a64dd05, 0cb41d47e 에서 'bell-core TEMPLES is stale'). 이제 npm run build 가 vite 앞에서 표와 새 절 이름의 영어를 맞춤.
// 1. 지금 표가 world-static 과 같음(--check 와 같은 판정, 쓰지 않음)
// 2. 새 히어로 절(합성): 표가 늘어난다고 알리고, en.json 에 전체 이름 번역이 있으면 'Xxxsa' 를 가져오고 없으면 알림만, 파일은 그대로
// 3. 연결: build 스크립트 맨 앞, 표 머리말이 이 스크립트를 가리킴
// Run: node tests/bake-temple-bell.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bakeTempleBell } from '../scripts/bake-temple-bell.mjs';

const rd = p => fs.readFileSync(p, 'utf8');
const WS = JSON.parse(rd('public/data/world-static.json')), EN = JSON.parse(rd('public/i18n/en.json'));
const quiet = [], log = m => quiet.push(m);
// 1
{
  const r = await bakeTempleBell({ check: true, log });
  assert.equal(r.stale, false, `bell-core TEMPLES in step with world-static (${r.was} vs ${r.n}); run node scripts/bake-temple-bell.mjs`);
  console.log(`[PASS] 1. bell-core TEMPLES in step with world-static: ${r.n} temples`);
}
// 2
{
  const core0 = rd('public/journey/bell-core.js'), en0 = rd('public/i18n/en.json');
  // two hero temples the table lacks, with no English anywhere
  const base = WS.heroLandmarks.find(l => /^jogyesa$/.test(String(l.id)));
  const fakeA = { ...base, id: 'zz-test-temple-a', name: '가상군 가나사 대웅전', lat: base.lat + 0.3, lon: base.lon + 0.3 };
  const fakeB = { ...base, id: 'zz-test-temple-b', name: '가상군 다라사', lat: base.lat + 0.6, lon: base.lon + 0.6 };
  const r = await bakeTempleBell({ check: true, log, heroes: [...WS.heroLandmarks, fakeA, fakeB] });
  assert.equal(r.stale, true); assert.equal(r.n, r.was + 2, 'two new temples found');
  // neither fake has a translated full name: both reported, none invented
  assert.equal(r.add.length, 0); assert.equal(r.noName.length, 2, JSON.stringify(r.noName));
  // with a translated full name the English comes from it: en.json without '무량사' and the Buyeo Muryangsa pagoda hero -> 'Muryangsa'
  const mu = WS.heroLandmarks.find(l => String(l.id) === 'buyeo-muryangsa-pagoda');
  assert.ok(mu && EN[mu.name], 'Muryangsa pagoda hero and its English full name');
  const enNo = JSON.parse(en0); delete enNo['무량사'];
  const r2 = await bakeTempleBell({ check: true, log, enText: JSON.stringify(enNo, null, 2) + '\n' });
  assert.deepEqual(r2.add, [['무량사', 'Muryangsa']], 'English short name taken from the full-name translation');
  // Git on Windows hands the same file over with CR LF: the build stopped there as soon as a new temple needed an English name
  const r3 = await bakeTempleBell({ check: true, log, enText: (JSON.stringify(enNo, null, 2) + '\n').replaceAll('\n', '\r\n') });
  assert.deepEqual(r3.add, r2.add, 'the same with Windows line endings');
  const short = r2.add[0];
  assert.equal(rd('public/journey/bell-core.js'), core0, 'check mode writes nothing'); assert.equal(rd('public/i18n/en.json'), en0);
  console.log(`[PASS] 2. new hero temples are found (+2), English names come only from an existing full-name translation (${short[0]} ${short[1]}), check mode writes nothing`);
}
// 3
{
  const pkg = JSON.parse(rd('package.json'));
  assert.match(pkg.scripts.build, /^node scripts\/bake-temple-bell\.mjs && vite build/, 'build syncs the table before vite');
  assert.match(rd('public/journey/bell-core.js'), /scripts\/bake-temple-bell\.mjs 가 만듦/);
  console.log('[PASS] 3. npm run build syncs the table first; the table header names the script');
}
console.log('=== BAKE TEMPLE BELL TESTS PASSED ===');
