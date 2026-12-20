// 12차 비평: 알바가 실제 노동 규칙을 따른다 (public/economy/job-rules.js, economy.js 연결)
//   15세 미만 금지, 18세 미만 밤 10시~아침 6시 금지, 19세 미만 청소년 고용금지업소 금지,
//   4시간에 쉬는 시간 30분(무급, 시계는 4.5시간), 고용보험료 0.9% (65세 이상 제외)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const R = await import('../public/economy/job-rules.js');

assert.equal(R.barred(12, '동네분식', 14, 4), 'child');
assert.equal(R.barred(14, '동네분식', 14, 4), 'child');
assert.equal(R.barred(15, '동네분식', 14, 4), '');
assert.equal(R.barred(17, '동네분식', 17, 4), '', '17:00 to 21:30 ends before 22:00');
assert.equal(R.barred(17, '동네분식', 18, 4), 'night', '18:00 to 22:30 runs past 22:00');
assert.equal(R.barred(17, '새벽빵집', 5, 4), 'night');
assert.equal(R.barred(18, '동네분식', 20, 4), '', '18 year olds may work at night');
for (const n of ['별빛 코인노래방', '스타PC방', '한잔포차', '을지로 호프', '강남모텔', '달빛 이자카야', '재즈 바']) { assert.equal(R.barred(18, n, 14, 4), 'venue', n); assert.equal(R.barred(19, n, 14, 4), '', n); }
for (const n of ['김밥천국', '바른치킨', '바다횟집', '바나나우유카페', '올리브영']) assert.equal(R.barred(16, n, 14, 4), '', n);
assert.equal(R.barred(undefined, '한잔포차', 23, 4), '', 'the god body has no age: treated as an adult');
assert.equal(R.breakMin(4), 30); assert.equal(R.breakMin(3), 0); assert.equal(R.breakMin(8), 60); assert.equal(R.span(4), 4.5);
assert.equal(R.insurance(41280, 30), 370, '0.9% of 4 hours at the 2026 minimum wage, won below 10 dropped');
assert.equal(R.insurance(41280, 70), 0);

const eco = fs.readFileSync('public/economy/economy.js', 'utf8');
assert.match(eco, /const bar = jobBar\(o, me\);\s*if \(bar\) return toast/);
assert.match(eco, /jobBar\(job, me\)/, 'checked again at the shop door');
assert.match(eco, /pay = gross - ins; G\.quests\?\.addWon\?\.\(pay\)/);
assert.match(eco, /JR\.span\(job\.hours\) \* 60 - done/);
assert.match(eco, /p\[Math\.floor\(clk\(\) \+ JR\.span\(o\.hours\) - \.01\) % 24\] >= \.1/, 'the shop must stay open through the break too');
console.log('[PASS] part time labour rules: no work under 15, no night work under 18, no banned venues under 19, 30 min break on 4 hours (4.5 h on the clock), employment insurance 370 won on 41,280 won');

// 13차: 근무 1분 동안 손님이 그 가게 손님 곡선만큼 오고 메뉴판에서 주문한다 (public/economy/job-shift.js)
{
  const S = await import('../public/economy/job-shift.js');
  const J = JSON.parse(fs.readFileSync('public/data/city-interact.json', 'utf8')), menu = J.board.food;
  const FOOD = [.05, .03, .02, .01, .01, .02, .06, .15, .25, .3, .4, .7, 1, .8, .45, .4, .45, .7, .95, .9, .7, .45, .25, .12]; // economy.js HOURS.FOOD
  const plan = h0 => S.planShift({ seed: '혜화칼국수:1', h0, hours: 4, breakMin: 30, busyAt: h => FOOD[Math.floor(h) % 24], menu });
  const lunch = plan(11), dawn = plan(6.5);
  assert.ok(lunch.length > dawn.length && lunch.length >= 4 && lunch.length <= 7, `lunch ${lunch.length} dawn ${dawn.length}`);
  assert.equal(dawn.length >= S.MIN_N, true, 'a quiet shift still has a customer or two');
  assert.deepEqual(plan(11), lunch, 'same shop and day, same customers');
  for (const p of [lunch, dawn]) {
    for (let i = 0; i < p.length; i++) {
      const c = p[i];
      assert.ok(c.t >= 0 && c.t + S.WAIT_S <= 60 + 1e-6, 'inside the minute ' + c.t);
      if (i) assert.ok(c.t >= p[i - 1].t + S.WAIT_S, 'one customer at a time');
      const brk = [2 / 4.5 * 60, 2.5 / 4.5 * 60]; assert.ok(c.t + S.WAIT_S <= brk[0] + 1.01 || c.t >= brk[1] - 1e-6, 'nobody during the break ' + c.t);
      assert.ok(menu.some(m => m[0] === c.item && m[1] === c.price && c.price > 0), 'a real menu row ' + c.item);
    }
  }
  assert.equal(S.planShift({ seed: 'x', h0: 14, hours: 4, breakMin: 30, busyAt: () => .5, menu: [] })[0].item, '', 'no menu: just the till');
  assert.equal(S.grade(5, 6), 'good'); assert.equal(S.grade(3, 6), 'ok'); assert.equal(S.grade(2, 6), 'bad'); assert.equal(S.grade(0, 0), 'ok');
  assert.equal(S.recall({ d: 100, g: 'good' }, 120), 'again'); assert.equal(S.recall({ d: 100, g: 'good' }, 140), '');
  assert.equal(S.recall({ d: 100, g: 'bad' }, 103), 'no'); assert.equal(S.recall({ d: 100, g: 'bad' }, 107), ''); assert.equal(S.recall(null, 1), '');
  // 카드: 1 키나 단추로 한 번만 받는다
  const mk = () => { const el = { style: { setProperty() {} }, setAttribute() {}, remove() { el.isConnected = false; }, isConnected: true, getClientRects: () => [1], querySelector: () => el.btn, btn: {} }; return el; };
  let made; const D = { getElementById: id => (id === 'job-order' ? null : 1), createElement: () => (made = mk()), body: { appendChild() {} }, head: { appendChild() {} }, activeElement: null };
  const ls = []; globalThis.addEventListener = (k, f) => ls.push(f); globalThis.removeEventListener = (k, f) => ls.splice(ls.indexOf(f), 1);
  let n = 0; S.orderCard(D, { head: 'h', item: '칼국수', price: '10,000원', verb: '주문 받기' }, () => n++);
  assert.match(made.innerHTML, /칼국수/); assert.match(made.innerHTML, /<kbd>1<\/kbd>/);
  const ev = code => ({ code, preventDefault() {}, stopImmediatePropagation() {} });
  ls[0](ev('Digit2')); assert.equal(n, 0); ls[0](ev('Digit1')); assert.equal(n, 1); assert.equal(ls.length, 0, 'key handler removed after serving');
  made.btn.onclick(); assert.equal(n, 1, 'served once');
  const order = { head: '손님 2/4', time: '12:15', item: '계산해 주세요', verb: '계산하기' };
  S.orderCard(D, order, () => n++);
  const previous = made;
  S.orderCard(D, order, () => n++);
  assert.equal(previous.isConnected, false);
  assert.equal(ls.length, 1, 'one live customer at a time');
  previous.btn.onclick();
  D.activeElement = { isContentEditable: true };
  ls[0](ev('Digit1'));
  D.activeElement = null;
  assert.equal(n, 1, 'editing text or pressing a stale button cannot serve an order');
  made.btn.onclick();
  assert.equal(n, 2, 'payment accepted');
  S.orderCard(D, { ...order, ms: 0 }, () => n++);
  made.btn.onclick();
  assert.equal(n, 2, 'expired order cannot be served');
  assert.equal(ls.length, 0);
  assert.match(eco, /stepShift\(job, el\)/); assert.match(eco, /rc === 'no' \|\|/);
  console.log(`[PASS] shift work: ${lunch.length} customers on an 11:00 noodle shop shift, ${dawn.length} at 06:30, real menu rows, one at a time, none during the break; the shop remembers good and bad shifts`);
}

// 14차: 멀티플레이(시계가 현실 시각)에서는 근무도 실제 시간으로. 떠나면 일한 분만큼 받는다
{
  const S = await import('../public/economy/job-shift.js');
  assert.equal(S.paidHours(30 * 60, 4, 30), .5); assert.equal(S.paidHours(2 * 3600, 4, 30), 2);
  assert.equal(S.paidHours(2.25 * 3600, 4, 30), 2, 'the break is not paid'); assert.equal(S.paidHours(3 * 3600, 4, 30), 2.5);
  assert.equal(S.paidHours(9 * 3600, 4, 30), 4, 'never more than the agreed hours');
  const live = S.planShift({ seed: 'x:1', h0: 11, hours: 4, breakMin: 30, secs: 4.5 * 3600, perHour: S.LIVE_PER_HOUR, busyAt: () => .8, menu: [['칼국수', 10000]] });
  assert.ok(live.length >= 30 && live.length <= 4 * S.LIVE_PER_HOUR, 'real time shift customers ' + live.length);
  for (let i = 1; i < live.length; i++) assert.ok(live[i].t - live[i - 1].t >= S.WAIT_S);
  assert.ok(live.every(c => c.t < 2 * 3600 || c.t >= 2.5 * 3600 - 1e-6), 'none during the real 30 minute break');
  assert.ok(Math.abs(live[5].h - (11 + live[5].t / 3600)) < 1e-6, 'the card shows the real time of day');
  assert.match(eco, /job\.rt = liveNow\(\); job\.total = job\.rt \? JR\.span\(job\.hours\) \* 3600 : 60/);
  assert.match(eco, /if \(d > 60\) \{ if \(job\.rt\) return endShift\(el\);/);
  assert.match(eco, /if \(!job\.rt\) \{ const done = /, 'no clock jump in multiplayer');
  console.log(`[PASS] multiplayer shift in real time: ${live.length} customers over 4.5 real hours at a busy shop, paid by the minute on leaving, break unpaid`);
}
