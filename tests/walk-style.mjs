// 걸음걸이 개성(public/npc/walk-style.js): 스타일 번호 인코딩, 사람마다 고르는 비율, 버릇과 소지품의 몫을 브라우저 없이 확인한다.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { STYLES, STY, styPose, pickStyle, canAnswerPasserby, streetConversation, phoneShare, crowdPerson, nearPose, strideOf, paceOf, switchOk, pushesStroller, seatPhoneOn, pullsTrolley, seatCross, shopBag, smokes, smokeRate, smokeBeat, sleeveShare, longSleeve, SLEEVE, coupleHold, PAD, padOf, MASK, maskShare, masked, grpPace, crossOk, takeoutCup, crossLook, HOME_CARE, careK } from '../public/npc/walk-style.js';

// styPose를 푸는 식 (walk-style.js 설명, PC판): 스타일 번호, 섞는 중인 직전 스타일과 무게
const parts = y => { const u = (y - Math.floor(y + .5)) / .38 * 64, a = (u - Math.floor(u)) * 16, b = (a - Math.floor(a)) * 16; return [a, b, (b - Math.floor(b)) * 8].map(v => Math.floor(v)); };
const styOf = y => parts(y)[0] & 15, styBlend = y => { const [, p, w] = parts(y); return [p & 15, w / 7]; };

// 1. 인코딩: 자세 경계(0.5)와 번호가 그대로 남는다
for (let s = 0; s < 16; s++) for (const q of [0, .2, .49, .4999, .5, .51, .8, .99]) for (const mode of [-1, 0, 1, 2]) {
  const y = mode + .38 * styPose(q, s), f = y - Math.floor(y + .5), back = f / .38;
  assert.equal(styOf(y), s, `style ${s} q ${q} mode ${mode}`);
  assert.equal(back >= .5, q >= .5, `posture side q ${q}`);
  assert.ok(Math.abs(back - q) < 1 / 32, `posture q ${q}`);
  assert.equal(Math.floor(y + .5), mode, 'gait mode intact');
}

// 1b. 직전 스타일과 섞는 무게도 같은 자리에 담긴다 (float32로 저장해도)
for (const mode of [-2, -1, 0, 1, 2]) for (const q of [0, .3, .5, .97]) for (const [s2, p2, w] of [[3, 9, 1], [15, 0, .5], [5, 14, .14], [7, 7, .8], [2, 6, 0]]) {
  const y = Math.fround(mode + .38 * styPose(q, s2, p2, w)), [bp, bw] = styBlend(y);
  assert.equal(styOf(y), s2, 'style with blend');
  assert.equal(Math.floor(y + .5), mode);
  if (w > 0 && p2 !== s2) { assert.equal(bp, p2, `prev ${p2} got ${bp}`); assert.ok(Math.abs(bw - w) < .08, `blend ${w} got ${bw}`); } else assert.equal(bw, 0);
  assert.equal((y - Math.floor(y + .5)) / .38 >= .5, q >= .5);
}

// 2. 고르기: 서울 시민 표본에서 휴대폰 비율이 관찰값(건너는 중 16.4%, 기다리는 중 20.5%) 근처, 나이 기울기, 추위에 주머니
const citizens = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json')).citizens;
const count = (ctx, pick = () => true) => {
  const n = new Map(); let total = 0;
  for (const [i, c] of citizens.entries()) {
    if (!pick(c)) continue;
    for (let t = 0; t < 400; t += 40) {
      const s = pickStyle({ seed: i * 2654435761, age: c.age, male: c.sex === '남자', b5: [0, 0, 0, 0, 0], activity: 'commute_transit' }, { tempC: 12, hour: 15, t, ...ctx });
      n.set(s, (n.get(s) || 0) + 1); total++;
    }
  }
  return k => (n.get(k) || 0) / total;
};
const adults = count({}, c => c.age >= 13), phone = adults(STY.call) + adults(STY.screen);
assert.ok(phone > .13 && phone < .24, 'phone share ' + phone);
const young = count({}, c => c.age >= 20 && c.age < 30), old = count({}, c => c.age >= 60);
assert.ok(young(STY.screen) + young(STY.call) > 2 * (old(STY.screen) + old(STY.call)), 'young use phones more');
assert.ok(old(STY.call) > old(STY.screen), 'older people mostly call');
assert.ok(young(STY.screen) > young(STY.call), 'younger people mostly read');
const cold = count({ tempC: -6 }, c => c.age >= 13), warm = count({ tempC: 24 }, c => c.age >= 13);
assert.ok(cold(STY.pocket) > .15 && warm(STY.pocket) === 0, 'pockets in the cold ' + cold(STY.pocket));
assert.ok(count({ rain: true }, c => c.age >= 13)(STY.screen) < adults(STY.screen), 'fewer phones in the rain');
const focused = count({ conversation: true }, c => c.age >= 13);
assert.equal(focused(STY.screen) + focused(STY.call), 0, 'do not reach for a phone during a conversation');
{
  const a = { ws: STY.screen, talkT: 5 }, b = { ws: STY.screen, talkT: 5 };
  const lunch = { seed: 8, age: 28, activity: 'lunch_local' };
  const pose = () => pickStyle(lunch, { hour: 12.5, t: 4, conversation: streetConversation(a) });
  a.w = b;
  assert.equal(streetConversation(a), false, 'a one-sided cue is not a street conversation');
  assert.equal(pose(), STY.screen);
  b.w = a;
  assert.ok([a,b].every(canAnswerPasserby) && [a,b].every(streetConversation));
  assert.ok(![STY.screen, STY.call].includes(pose()), 'put the screen away for the reply');
  for (const caller of [a,b]) {
    caller.ws = STY.call;
    assert.ok(!canAnswerPasserby(caller) && ![a,b].some(streetConversation));
    caller.ws = STY.screen;
    caller.gesture = 'phone';
    assert.ok(!canAnswerPasserby(caller) && ![a,b].some(streetConversation));
    caller.gesture = 'none';
  }
  b.talkT = 0;
  assert.ok(![a,b].some(streetConversation), 'a stale partner must not block phone use');
  assert.equal(pose(), STY.screen, 'resume the original lunch break without changing the plan');
  a._wt = { focus: true };
  assert.ok(streetConversation(a) && !canAnswerPasserby(a));
  a.ws = STY.call;
  assert.equal(streetConversation(a), false, 'a passing exchange cannot displace a call');
}
assert.ok(phoneShare(25) > phoneShare(65));
assert.ok(count({ rain: true }, c => c.age >= 13 && c.age < 75)(STY.brisk) > .7 && count({ rain: true, umbrella: true }, c => c.age >= 13 && c.age < 75)(STY.brisk) < .4, 'caught in the rain without an umbrella, people hurry');
// 같은 사람, 같은 시각이면 같은 선택
const p = { seed: 77, age: 41, male: true, b5: [.2, .1, .5, 0, 0], activity: 'park_leisure' };
assert.equal(pickStyle(p, { t: 90, hour: 7 }), pickStyle(p, { t: 90, hour: 7 }));
assert.equal(pickStyle({ seed: 5, age: 8 }), STY.kid);
assert.notEqual(pickStyle({ seed: 5, age: 70, cane: true }, { tempC: -10 }), STY.pocket, 'cane hand stays on the cane');
// 원거리 군중 사람
const cp = crowdPerson('kr-senior-m', 123);
assert.ok(cp.age > 60 && cp.male && cp.cane);
assert.ok(nearPose(STY.power, .25).a && nearPose(STY.plain, .25) === null);

// 3. 보폭과 속도, 팔짱 끼는 원형, 스타일을 바꿔도 되는 때
for (let s = 0; s < 16; s++) assert.ok(Math.abs(strideOf(s) * 1 - STYLES[s][6]) < 1e-9 && paceOf(s) <= 1 && paceOf(s) > .8);
assert.ok(!crossOk('kr-office-m') && !crossOk('kr-senior-m') && !crossOk(undefined) && crossOk('kr-youth-m'), 'hands full, no crossed arms');
let okShare = 0; for (let i = 0; i < 1000; i++) okShare += switchOk(i / 1000);
assert.ok(okShare > 200 && okShare < 260 && switchOk(.25) && switchOk(.75) && !switchOk(0) && !switchOk(.5), 'two windows per cycle ' + okShare);
assert.ok(switchOk(.0, false), 'standing switches at once');

// 4. 걸음 밖 개성: 서 있을 때 버릇이 성격을 따른다 (불안 높으면 자기 접촉, 외향이면 두리번, 성실하면 시계)
const { idleCue } = await import('../public/npc/gait.js');
const cues = (b5, { occ, md, tempC, hour = 15 } = {}) => {
  const n = {}; let t = 0, waits = 0;
  for (let p = 0; p < 300; p++) {
    const a = { hs0: p * 7919 + 1, wt: 30, b5, md, activity: 'shopping', npc: { age: 35, occupation: occ } };
    for (let i = 0; i < 40; i++) { a.restIn = 0; const k = idleCue(a, .1, false, false, hour, tempC); if (k !== 'none') { n[k] = (n[k] || 0) + 1; t++; waits += a.restIn; } }
  }
  const f = k => (n[k] || 0) / t;
  return { self: f('neck') + f('scratch') + f('sleeve'), look: f('look') + f('hips'), watch: f('watch'), gap: waits / t, f };
};
const calm = cues([0, 0, 0, 0, -1.5]), anx = cues([0, 0, 0, 0, 1.5]), intro = cues([0, 0, -1.5, 0, 0]), extra = cues([0, 0, 1.5, 0, 0]), cons = cues([0, 1.5, 0, 0, 0]);
assert.ok(anx.self > calm.self + .12 && anx.gap < calm.gap, 'anxious people touch themselves more and fidget sooner ' + JSON.stringify([anx, calm]));
assert.ok(extra.look > intro.look + .1 && extra.gap < intro.gap, 'extraverts look around more');
assert.ok(cons.watch > cues([0, -1.5, 0, 0, 0]).watch + .05, 'conscientious people check the time');
const z5 = [0, 0, 0, 0, 0], desk = cues(z5, { occ: '총무 사무원' }), manual = cues(z5, { occ: '건설 단순 종사원' }), sad = cues(z5, { md: 0 }), happy = cues(z5, { md: 3 });
assert.ok(desk.f('neck') + desk.f('watch') > manual.f('neck') + manual.f('watch') + .08, 'desk workers roll the neck and check the time');
assert.ok(manual.f('stretch') + manual.f('hips') > desk.f('stretch') + desk.f('hips') + .05, 'manual workers stretch their back');
assert.ok(sad.f('breathe') > happy.f('breathe') + .06 && sad.look < happy.look, 'low mood sighs and looks around less');
const freezing = cues(z5, { tempC: -8 }), mild = cues(z5, { tempC: 15 });
{ const morn = cues(z5, { hour: 7 }), late = cues(z5, { hour: 23.5 }), mid = cues(z5, { hour: 11 }); assert.ok(morn.f('yawn') > 3 * mid.f('yawn') && late.f('yawn') > 3 * mid.f('yawn') && morn.f('yawn') > .05, 'sleepy hours yawn more ' + [morn.f('yawn'), late.f('yawn'), mid.f('yawn')]); }
assert.ok(freezing.f('rub') + freezing.f('warm') > .3 && mild.f('rub') + mild.f('warm') === 0, 'cold hands get rubbed and warmed ' + (freezing.f('rub') + freezing.f('warm')));
// 유모차: 28~42세 낮 산책 인구의 4% 안팎, 출퇴근, 비, 밤, 다른 나이는 0
{
  let n = 0, k = 0;
  for (let i = 0; i < 20000; i++) { const sd = (Math.imul(i + 1, 2654435761) >>> 0); n++; k += pushesStroller(sd, 33, 14, false, 'park_leisure') ? 1 : 0; }
  assert.ok(k / n > .025 && k / n < .055, 'stroller share ' + k / n);
  // 시도 아이 비(region-ages.js ageK): 세종은 서울의 2배쯤, 모르는 시도는 서울과 같음
  let sj = 0, se = 0, un = 0; for (let i = 0; i < 20000; i++) { const sd = (Math.imul(i + 1, 2654435761) >>> 0); sj += pushesStroller(sd, 33, 14, false, 'park_leisure', '세종') ? 1 : 0; se += pushesStroller(sd, 33, 14, false, 'park_leisure', '서울') ? 1 : 0; un += pushesStroller(sd, 33, 14, false, 'park_leisure', null) ? 1 : 0; }
  assert.equal(Object.keys(HOME_CARE).length, 17); assert.equal(careK('서울'), 1); assert.equal(careK(null), 1); assert.ok(careK('제주') < .8 && careK('인천') > 1, 'home care');
  { let jj = 0, ss = 0; for (let i = 0; i < 40000; i++) { const sd = (Math.imul(i + 7, 2654435761) >>> 0); jj += pushesStroller(sd, 33, 14, false, 'park_leisure', '강원') ? 1 : 0; ss += pushesStroller(sd, 33, 14, false, 'park_leisure', '부산') ? 1 : 0; }
    assert.ok(Math.abs(jj / ss - (9.1 * 42.9) / (9.2 * 49.8)) < .12, 'stroller care ' + [jj, ss]); }
  assert.ok(se === k && un === k && sj / k > 1.6 && sj / k < 2.1, 'stroller sido ' + [sj, se, k]);
  for (let i = 0; i < 4000; i++) { const sd = (Math.imul(i + 1, 2654435761) >>> 0);
    assert.ok(!pushesStroller(sd, 33, 8, false, 'commute_transit') && !pushesStroller(sd, 33, 14, true, 'park_leisure') && !pushesStroller(sd, 33, 21, false, 'park_leisure') && !pushesStroller(sd, 60, 14, false, 'park_leisure') && !pushesStroller(sd, 15, 14, false, 'park_leisure'), 'no stroller off hours, rain, commute, other ages'); }
}
// 앉아서 휴대폰: 젊은 층이 노인보다 오래 본다, 시간 몫이 표와 맞는다
{
  const share = age => { let k = 0, n = 0; for (let i = 0; i < 400; i++) for (let t = 0; t < 300; t += 7) { n++; k += seatPhoneOn(Math.imul(i + 1, 2654435761) >>> 0, age, t) ? 1 : 0; } return k / n; };
  const y = share(24), o = share(75);
  assert.ok(Math.abs(y - .65) < .05 && Math.abs(o - .12) < .04 && y > o, 'seat phone shares ' + y + ' ' + o);
}
// 장바구니 끌개: 60세 이상 장보는 여자 30% 안팎, 남자는 적게, 시장 골목은 더 많이, 다른 활동, 비, 밤, 젊은 층은 0
{
  const share = (female, market) => { let k = 0; for (let i = 0; i < 20000; i++) k += pullsTrolley(Math.imul(i + 1, 2654435761) >>> 0, 72, female, 11, false, 'errand_shop', market) ? 1 : 0; return k / 20000; };
  const f = share(true, false), m = share(false, false), fm = share(true, true);
  assert.ok(Math.abs(f - .3) < .03 && m < .12 && fm > f, 'trolley shares ' + f + ' ' + m + ' ' + fm);
  for (let i = 0; i < 2000; i++) { const sd = Math.imul(i + 1, 2654435761) >>> 0; assert.ok(!pullsTrolley(sd, 72, true, 11, true, 'errand_shop', true) && !pullsTrolley(sd, 72, true, 21, false, 'errand_shop', true) && !pullsTrolley(sd, 40, true, 11, false, 'errand_shop', true) && !pullsTrolley(sd, 72, true, 11, false, 'commute_transit', false)); }
}
// 다리 꼬기: 여자가 남자보다 많이, 노인과 아이는 적게, 위 다리는 오른쪽이 조금 많다
{
  const share = (age, f) => { let k = 0, r = 0, n = 0; for (let i = 0; i < 400; i++) for (let t = 0; t < 270; t += 7) { n++; const x = seatCross(Math.imul(i + 1, 2654435761) >>> 0, age, f, t); k += x ? 1 : 0; r += x === 2 ? 1 : 0; } return [k / n, r / Math.max(1, k)]; };
  const [w, wr] = share(35, true), [m] = share(35, false), [o] = share(78, true), [c] = share(8, false);
  assert.ok(Math.abs(w - .45) < .05 && Math.abs(m - .3) < .05 && o < .2 && c < .1 && wr > .5 && wr < .7, 'leg crossing shares ' + [w, m, o, c, wr]);
}
// 장 본 봉지: 시장은 55% 안팎이 비닐봉지(검정이 많음), 시장 밖 장보기는 30% 안팎이 장바구니, 비, 밤, 다른 활동은 0
{
  const kinds = (act, market) => { const n = [0, 0, 0, 0]; for (let i = 0; i < 20000; i++) n[shopBag(Math.imul(i + 1, 2654435761) >>> 0, act, market, 11, false)]++; return n.map(x => x / 20000); };
  const m = kinds('errand_shop', true), e = kinds('errand_shop', false), w = kinds('commute_transit', false);
  assert.ok(Math.abs(1 - m[0] - .55) < .03 && m[1] > m[2] && m[3] === 0 && Math.abs(e[3] - .3) < .03 && e[1] + e[2] === 0 && w[0] === 1, 'shop bag shares ' + m + ' ' + e);
  for (let i = 0; i < 2000; i++) { const sd = Math.imul(i + 1, 2654435761) >>> 0; assert.ok(!shopBag(sd, 'errand_shop', true, 11, true) && !shopBag(sd, 'errand_shop', true, 22, false)); }
}
// 흡연: 40대 남자 31.4 %, 여자 5.0 %(국민건강영양조사 2025 잠정 궐련), 미성년 0. 11초 주기로 손이 입에 갔다가 내려오고, 연기는 그 뒤 2초
{
  let m = 0, f = 0, y = 0; for (let i = 0; i < 20000; i++) { const sd = Math.imul(i + 1, 2654435761) >>> 0; m += smokes(sd, 40, true) ? 1 : 0; f += smokes(sd, 40, false) ? 1 : 0; y += smokes(sd, 17, true) ? 1 : 0; }
  assert.ok(Math.abs(m / 2e4 - .314) < .02 && Math.abs(f / 2e4 - .05) < .01 && y === 0, 'smoking shares ' + [m, f, y]);
  // 나이(국민건강영양조사 2025): 50대 남자가 가장 높고 70세 이상은 절반쯤. 시도(지역사회건강조사 2025): 충남 > 서울 > 세종, 모르면 전국
  assert.ok(smokeRate(55, true) > smokeRate(25, true) && smokeRate(75, true) < smokeRate(55, true) * .5 && smokeRate(17, true) === 0);
  assert.ok(smokeRate(40, true, '충남') > smokeRate(40, true, '서울') && smokeRate(40, true, '서울') > smokeRate(40, true, '세종') && smokeRate(40, true, null) === smokeRate(40, true));
  let cn = 0, se = 0; for (let i = 0; i < 2e4; i++) { const sd = Math.imul(i + 1, 2654435761) >>> 0; cn += smokes(sd, 55, true, '충남') ? 1 : 0; se += smokes(sd, 55, true, '세종') ? 1 : 0; }
  assert.ok(Math.abs(cn / 2e4 - .344 * 19.8 / 16.7) < .02 && Math.abs(se / 2e4 - .344 * 12.4 / 16.7) < .02, 'sido smoking ' + [cn, se]);
  const up = smokeBeat(1)[0], down = smokeBeat(5)[0], puff = smokeBeat(3)[1];
  assert.ok(up === 1 && down === 0 && puff > .4 && puff < .6 && smokeBeat(1)[1] < 0 && smokeBeat(-10)[0] >= 0, 'smoke beat ' + [up, down, puff]);
}
// 긴소매: 체감 8도 아래 모두, 간절기 85%, 여름 12%. 사람마다 정해진 해시로 고른다
{
  assert.ok(sleeveShare(-3) === 1 && sleeveShare(15) === .85 && sleeveShare(28) === .12 && sleeveShare(NaN, 12) === 1 && sleeveShare(NaN, 7) === .12, 'sleeve share');
  const share = v => { SLEEVE.value = v; let k = 0; for (let i = 0; i < 20000; i++) { const h = Math.imul(i + 1, 2654435761) >>> 0; k += longSleeve([(h & 0xffffff) * (i & 1 ? -1 : 1), 0, (Math.imul(h, 0x9e3779b1) >>> 8) * (i & 2 ? -1 : 1)]) ? 1 : 0; } return k / 20000; };
  const m = share(.85), s = share(.12), w = share(1); SLEEVE.value = 1;
  assert.ok(Math.abs(m - .85) < .03 && Math.abs(s - .12) < .03 && w === 1 && !longSleeve(null), 'long sleeve hash ' + [m, s, w]);
  assert.ok(maskShare(-2, 12) === .1 && maskShare(25, 7) === .05 && Math.abs(maskShare(-2, 12, 2) - .3) < 1e-9 && Math.abs(maskShare(-2, 12, 3) - .45) < 1e-9, "mask share");
  { MASK.value = .1; let k = 0; for (let i = 0; i < 20000; i++) { const h = Math.imul(i + 1, 2654435761) >>> 0; k += masked([h & 0xffffff, Math.imul(h, 0x85ebca6b) >>> 8, 0]) ? 1 : 0; } assert.ok(Math.abs(k / 2e4 - .1) < .02, 'mask hash share ' + k / 2e4); }
  assert.ok(padOf(-2) === .022 && padOf(15) === .006 && padOf(28) === 0 && padOf(NaN, 1) === .022, 'winter padding');
}
// 연인 손잡기: 젊은 남녀 쌍의 45%가 연인, 그중 시간의 65% 동안 손을 잡는다. 같은 성, 나이 차 큰 쌍, 출퇴근은 0
{
  let k = 0, n = 0; for (let i = 0; i < 4000; i++) for (let t = 0; t < 160; t += 9) { n++; k += coupleHold(Math.imul(i + 1, 2654435761) >>> 0, Math.imul(i + 7, 40503) >>> 0, 27, 29, true, false, 'social_chat', t) ? 1 : 0; }
  assert.ok(Math.abs(k / n - .45 * .65) < .03, 'couple hold share ' + k / n);
  for (let i = 0; i < 500; i++) { const a = Math.imul(i + 1, 2654435761) >>> 0, b = Math.imul(i + 3, 97) >>> 0; assert.ok(!coupleHold(a, b, 27, 29, true, true, 'social_chat', 5) && !coupleHold(a, b, 22, 38, true, false, 'social_chat', 5) && !coupleHold(a, b, 27, 29, true, false, 'commute_transit', 5) && !coupleHold(a, b, 52, 50, true, false, 'park_leisure', 5)); }
}
console.log('[PASS] walk styles: encoding, phone share', phone.toFixed(3), 'cold pockets', cold(STY.pocket).toFixed(3));
console.log('  idle habits self-touch anxious/calm', anx.self.toFixed(2), calm.self.toFixed(2), 'look extra/intro', extra.look.toFixed(2), intro.look.toFixed(2));

// 일행 걸음: 혼자 1, 둘 3% 남짓, 셋 7% 남짓 느리게 (Moussaid 2010 맞춤식)
assert.ok(grpPace(0) === 1 && Math.abs(grpPace(1) - 1.18 / 1.22) < 1e-9 && grpPace(2) < grpPace(1) && grpPace(2) > .92 && grpPace(9) === grpPace(5), 'group pace');

// 테이크아웃 컵: 점심 뒤 직장인이 가장 많고, 비, 아이, 노인, 밤에는 없다. 추운 철에도 아이스가 꽤 된다
{
  const share = (act, h, cold = false, age = 35) => { let k = 0, ice = 0; for (let i = 0; i < 20000; i++) { const c = takeoutCup(Math.imul(i + 1, 2654435761) >>> 0, act, h, false, age, cold); if (c) k++; if (c === 4) ice++; } return [k / 2e4, ice / Math.max(1, k)]; };
  const [lunch] = share('work_focus', 13), [morn] = share('commute_transit', 8.5), [cafe] = share('cafe_break', 16), [other] = share('errand_shop', 16), [, iceW] = share('cafe_break', 16, true), [, iceS] = share('cafe_break', 16, false);
  assert.ok(Math.abs(lunch - .3) < .02 && Math.abs(morn - .15) < .02 && Math.abs(cafe - .45) < .02 && other < .06, 'takeout cup shares ' + [lunch, morn, cafe, other]);
  assert.ok(iceW > .33 && iceW < .47 && iceS > .7, 'iced share ' + [iceW, iceS]);
  assert.ok(!takeoutCup(5, 'cafe_break', 13, true, 35) && !takeoutCup(5, 'cafe_break', 13, false, 12) && !takeoutCup(5, 'cafe_break', 23, false, 35), 'no cups in rain, for kids, at night');
}
// 쉬어 가는 어르신: 멈춘 뒤 첫 버릇은 숨 고르기나 허리에 손, 한 번만
{ const a = { hs0: 7, wt: 8, restCue: 1, restIn: 0, npc: { age: 80 } }; const k = idleCue(a, .1, false, false, 14); assert.ok((k === 'breathe' || k === 'hips') && !a.restCue, 'senior rest cue ' + k); }
// 건너기 전 좌우 살피기: 아이 > 어르신 > 어른 > 화면 보며 걷는 사람, 사람마다 같은 버릇
{ const sh = (age, sc) => { let n = 0; for (let i = 0; i < 4000; i++) n += crossLook(i * 7919, age, sc); return n / 4000; };
  const k = sh(9), o = sh(70), a = sh(35), s = sh(35, true);
  assert.ok(k > .8 && o > .55 && o < .65 && a > .35 && a < .45 && s < .17 && crossLook(42, 35) === crossLook(42, 35), 'cross look shares ' + [k, o, a, s]);
  const src = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
  assert.ok(src.includes('a.lrT = crossLook(') && src.includes('if (a._red) { a._red = 0; a.wt = .4 + ((((g && !g.ab ? g : a).hs0)') && /lr < 1\.35 && !a\.sit\) ht = lr < \.7 \? \.95 : -\.85/.test(src), 'npc.js looks left then right on stepping off'); }
// 신호 기다리는 동안 휴대폰 몫 1.25배 (16.4% 건너는 중 대 20.5% 기다리는 중)
{ let w = 0, m = 0; for (let i = 0; i < 6000; i++) { const p = { seed: i * 2654435761 >>> 0, age: 30, male: i & 1, b5: [0, 0, 0, 0, 0], mood: 2, activity: 'errand_shop' }, ph = s => s === STY.call || s === STY.screen;
    m += ph(pickStyle(p, { t: 100 })); w += ph(pickStyle(p, { t: 100, wait: true })); }
  assert.ok(w / m > 1.15 && w / m < 1.35, 'waiting phone ratio ' + w / m);
  assert.ok(fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8').includes('wait: !!(a.xg && a.wt > 0)'), 'npc.js passes wait'); }
// 낮은 해 손 차양: 맑은 날 해 높이 3~18도, 해 쪽으로 걸을 때만. 손은 이마 앞(shV)
{ const src = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
  assert.ok(src.includes('el > .05 && el < .31') && src.includes('sin(a.yaw) * sunLow[0] + cos(a.yaw) * sunLow[1] > .82'), 'npc.js sun visor gate');
}
