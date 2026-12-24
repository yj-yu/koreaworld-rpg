// 시민 옷 철은 실황 체감온도로 (public/avatar/look.js seasonByTemp, 실황 없으면 달)
import assert from 'node:assert/strict';
import { citizenLook, seasonByTemp, seasonOf, TEMP_SEA } from '../public/avatar/look.js';

assert.equal(seasonByTemp(-3), 'w'); assert.equal(seasonByTemp(TEMP_SEA.w), 'm'); assert.equal(seasonByTemp(15), 'm'); assert.equal(seasonByTemp(28), 's');
const c = { uuid: 'u-1', age: 34, sex: 'f' };
const tops = sea => { const s = new Set(); for (let i = 0; i < 300; i++) s.add(citizenLook({ ...c, uuid: 'u' + i }, sea).top); return s; };
// 달을 주면 달 (예전 시험과 같은 값)
assert.deepEqual(citizenLook(c, { month: 1 }), citizenLook(c, { month: 12 }));
// 실황 체감 15도면 12월이라도 겨울옷이 아닌 봄가을 옷
const g0 = globalThis.__game;
globalThis.__game = { weather: { liveOn: true, feelsC: 15 } };
const warmDec = citizenLook(c, {}), mild = citizenLook(c, { month: 4 });
assert.equal(warmDec.top, mild.top, 'mild live day dresses like spring');
globalThis.__game = { weather: { liveOn: false, feelsC: 15 } };
const off = citizenLook(c, {}), monthNow = citizenLook(c, { month: new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1 });
assert.equal(off.top, monthNow.top, 'no live weather: month');
assert.equal(citizenLook(c, { tempC: 30 }).top, citizenLook(c, { month: 7 }).top);
globalThis.__game = g0;
assert.ok(tops({ month: 1 }).size > 2 && seasonOf(1) === 'w');
// 겨울 겉옷 (look.js dress, 추정): 거리 시민은 체감 8도 아래에서 검정 위주 패딩, 코트 색. 어두운 겉옷이 절반을 넘고, 한 색(hex)이 13%를 넘지 않고,
// 살색에 가까운 옷이 없고(avatar-look 시험), 직장인은 패딩과 코트가 반씩이고(예전 몸의 정장 윗옷은 누비지 않고), 봄가을과 여름에는 패딩이 없다
{
  const { isDark, TIGHTS } = await import('../public/avatar/look.js'), { trimFor, PUFFER } = await import('../public/avatar/collection.js');
  const groups = ['office', 'youth', 'senior', 'worker', 'child'], N = 5000, hex = new Map(), trim = { w: {}, m: {}, s: {} };
  let dark = 0;
  for (const [sea, t] of [['w', 0], ['m', 15], ['s', 28]]) for (let i = 0; i < N; i++) {
    const g = groups[i % 5], l = citizenLook({ uuid: 'coat' + i, age: 30, sex: i % 2 ? 'm' : 'f' }, { street: g, formal: g === 'office', tempC: t });
    (trim[sea][g] ||= {})[l.trim || '-'] = ((trim[sea][g] ||= {})[l.trim || '-'] || 0) + 1;
    if (sea === 'w') { hex.set(l.top, (hex.get(l.top) || 0) + 1); if (isDark(l.top)) dark++; assert.ok(!l.formal && /^(puffer|coat)$/.test(l.outer)); }
    else assert.ok(l.trim !== 'puffer' && !l.outer, 'no winter coat in ' + sea);
    assert.deepEqual(l, citizenLook({ uuid: 'coat' + i, age: 30, sex: i % 2 ? 'm' : 'f' }, { street: g, formal: g === 'office', tempC: t }), 'same person, same coat');
  }
  assert.ok(dark / N > .5 && dark / N < .75, 'dark winter coats ' + dark / N);
  assert.ok(Math.max(...hex.values()) / N < .13 && hex.size >= 25, 'one coat colour dominates');
  const share = g => (trim.w[g].puffer || 0) / (N / 5);
  assert.ok(share('youth') > .65 && share('child') > .65 && share('senior') > .5 && share('office') > .45 && share('office') < .65, 'puffer share by group');
  assert.ok(!trim.w.youth.track && !trim.w.youth.argyle && !trim.w.youth.varsity && trim.w.office.check > 0, 'knit patterns hidden under coats');
  assert.equal(trimFor('m-casualhoodie-top', 'puffer'), 'puffer'); assert.equal(trimFor('f-casual-top', 'puffer'), 'puffer'); assert.equal(trimFor('m-suit-top', 'puffer'), '');
  assert.ok(PUFFER.includes('ivory') && PUFFER.includes('ink') && /^#[0-9a-f]{6}$/.test(TIGHTS) && isDark(TIGHTS));
  // 묶어 그리는 옷도 같은 누빔 토막을 쓰고, 패딩 윗옷을 묶음에서 빼지 않는다 (그리기 호출 수)
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
  const ob = rd('avatar/outfit-batch.js'), ws = rd('npc/walk-style.js'), na = rd('npc/npc-avatars.js');
  assert.ok(ob.includes("p.trim!=='puffer'") && ob.includes('${PUFFER}') && ob.includes('uQM'));
  assert.ok(ws.includes('_tgt?vec3(') && ws.includes('_b0==14||_b0==15||_b0==17||_b0==18') && na.includes("av.trim === 'puffer' ? PUFF : PAD") && na.includes('tights:'));
  const { puffOf, padOf, PUFF } = await import('../public/npc/walk-style.js');
  assert.ok(puffOf(-2) === .04 && puffOf(15) === padOf(15) && puffOf(28) === 0 && PUFF.k === 'f');
  // 털모자 (추정): 추운 날에만, 가까운 아바타만. 몫은 해시로 정해 같은 사람이 늘 같다
  const { beanieShare, BEANIE, beanieOf } = await import('../public/npc/walk-style.js');
  assert.ok(beanieShare(10) === 0 && beanieShare(2) === .08 && beanieShare(-8) === .14 && beanieShare(NaN, 1) === .08 && beanieShare(NaN, 7) === 0 && beanieShare(NaN, 4) === 0);
  const lks = []; for (let i = 0; i < 4000; i++) lks.push([-(1000 + i * 37 % 9000), 20000 + i * 7919 % 60000, 30000 + i * 104729 % 50000]);
  BEANIE.value = 0; assert.ok(lks.every(l => beanieOf(l) === null), 'no beanies when warm');
  BEANIE.value = .08; const worn = lks.map(beanieOf).filter(Boolean);
  assert.ok(worn.length > 4000 * .05 && worn.length < 4000 * .11, `beanie share near 8% (${worn.length} of 4000)`);
  assert.ok(worn.every(h => /^#[0-9a-f]{6}$/.test(h)) && new Set(worn).size >= 4 && beanieOf(null) === null);
  assert.equal(beanieOf(lks[0]), beanieOf(lks[0])); BEANIE.value = 0;
  assert.ok(na.includes('hat: beanieOf(a.lk)') && rd('avatar/avatar.js').includes("hat: ['beanie', hat]") && rd('npc/npc.js').includes('BEANIE.value = beanieShare(fc, mo)'));
  // 목도리 (추정): 추운 날, 가까운 아바타, 저사양 제외. 꾸미기 화면 항목이 아니라 makeDouble 옵션으로만 들어간다
  const { scarfShare, SCARF, scarfOf } = await import('../public/npc/walk-style.js');
  assert.ok(scarfShare(10) === 0 && scarfShare(2) === .12 && scarfShare(-8) === .2 && scarfShare(NaN, 2) === .12 && scarfShare(NaN, 5) === 0);
  SCARF.value = 0; assert.ok(lks.every(l => scarfOf(l) === null));
  SCARF.value = .12; BEANIE.value = .08; const sc = lks.map(scarfOf).filter(Boolean), bothN = lks.filter(l => scarfOf(l) && beanieOf(l)).length;
  assert.ok(sc.length > 4000 * .08 && sc.length < 4000 * .16, `scarf share near 12% (${sc.length} of 4000)`);
  assert.ok(bothN < sc.length * .3, 'scarf and beanie are not tied to the same people'); SCARF.value = 0; BEANIE.value = 0;
  assert.ok(na.includes('scarf: low ? null : scarfOf(a.lk)') && rd('avatar/avatar.js').includes("scarf: ['wrap', scarf]") && rd('avatar/avatar-style.js').includes('acc.scarf'));
}
console.log('clothes-weather OK');
