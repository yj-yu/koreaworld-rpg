// 신과 몸 분리 (public/god/body.js): 깃들기와 돌아오기에서 몸 상태와 신 상태가 섞이지 않는지 본다.
import assert from 'node:assert/strict';
import { logSpend, recentSpend, monthSpend, SPEND } from '../public/lib/spend-log.js';
import { swap, switchTo, seedOf, walletOf, skillsOf, SCOPE, ER_DEBT, STORE, load, KEEP } from '../public/god/body.js';

class Mem { constructor() { this.m = new Map(); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
const J = (ls, k) => JSON.parse(ls.getItem(k));
const ls = new Mem();
const LIFE = 'seoulworld-rpg.life.v1', PH = 'seoulworld-rpg.phone.v1', QK = 'seoulworld.quests.v1', MEM = 'seoulsim.nim.key.mem';

// 나의 캐릭터: 욕구, 돈, 연락처, 집 + 신의 것(경험치, 탐험, 폰 설정)
ls.setItem(LIFE, JSON.stringify({ n: { hun: 11 }, sk: { cook: 999 } }));
ls.setItem(PH, JSON.stringify({ ct: [{ u: 'x', n: '가' }], home: { name: '내 집', x: 1, z: 2 }, wall: 3, shots: [1, 2] }));
ls.setItem(QK, JSON.stringify({ xp: 500, won: 77000, visited: { a: 1 } }));
ls.setItem(MEM, JSON.stringify({ x: { a: 0.9, m: [], c: [] } }));

const JOURNAL = 'seoulsim.nim.key.citizen-memory';
ls.setItem(JOURNAL, JSON.stringify({ version:1, people:[{ id:'x', place:'Seoul' }] }));
const A = { uuid: 'aaaa', displayName: '김가람', age: 44, occupation: '조리사', education_level: '4년제 대학교', anchors: { home: { lat: 37.5, lon: 127, label: '마포구 망원동' } }, rel: [['bbbb', 'f', 0.9], ['cccc', 'c', 0.5], ['gone', 'n', 0.5]] };
const people = { bbbb: { displayName: '이보라' }, cccc: { displayName: '박철' } };
const ctx = { find: u => people[u], toXZ: (la, lo) => [lo * 10, la * 10] };

// 1) 처음 깃들기: 시민 몸의 시작값이 풀리고, 신의 것은 그대로
let r = swap(ls, A.uuid, () => seedOf(A, ctx, 1e12), 1e12);
assert.equal(r.fresh, true); assert.equal(r.prev, 'me');
assert.equal(J(ls, JOURNAL), null);
assert.equal(J(ls, QK).xp, 500, '경험치는 신의 것'); assert.deepEqual(J(ls, QK).visited, { a: 1 }, '탐험 기록은 신의 것');
assert.equal(J(ls, QK).won, walletOf(A, 1e12), '지갑은 시민 몸의 것');
assert.equal(J(ls, PH).wall, 3, '폰 배경은 신의 설정'); assert.equal(J(ls, PH).shots.length, 2, '사진은 신의 것');
assert.deepEqual(J(ls, PH).ct.map(c => [c.u, c.r]), [['bbbb', 'f'], ['cccc', 'c']], '연락처는 그 시민의 실제 관계 (못 찾는 사람은 뺀다)');
assert.equal(J(ls, PH).home.name, '마포구 망원동', '집은 그 시민의 집');
assert.ok(J(ls, MEM).bbbb.a > J(ls, MEM).cccc.a && J(ls, MEM).cccc.a > 0, '친구가 동료보다 더 반긴다');
assert.equal(J(ls, MEM).x, undefined, '나의 캐릭터와 친했던 시민이 이 몸을 알아보지 않는다');
assert.equal(J(ls, LIFE).n, undefined, '욕구는 새로 (psyche 시작값은 npc-ui가 넣는다)');
assert.ok(J(ls, LIFE).sk.cook >= 320 && J(ls, LIFE).sk.cook !== 999, '능력은 그 시민의 직업에서');

// 2) 시민 몸에서 돈을 쓰고 욕구가 바뀐 뒤 돌아오기: 나의 캐릭터 것이 그대로 돌아온다
const q = J(ls, QK); q.won -= 5000; q.xp += 40; ls.setItem(QK, JSON.stringify(q));
ls.setItem(LIFE, JSON.stringify({ ...J(ls, LIFE), n: { hun: 55 } }));
r = swap(ls, 'me', null, 1e12 + 36e5);
assert.equal(r.fresh, false);
assert.equal(J(ls, JOURNAL).people[0].place, 'Seoul');
assert.equal(J(ls, QK).won, 77000, '나의 지갑'); assert.equal(J(ls, QK).xp, 540, '시민 몸으로 번 경험치도 신에게 남는다');
assert.equal(J(ls, LIFE).n.hun, 11); assert.equal(J(ls, LIFE).sk.cook, 999);
assert.equal(J(ls, PH).home.name, '내 집'); assert.equal(J(ls, PH).ct[0].u, 'x'); assert.equal(J(ls, MEM).x.a, 0.9);

// 3) 같은 시민에게 다시: 떠날 때 그대로 (fresh 아님), 떠나 있던 시간
r = swap(ls, A.uuid, () => { throw Error('다시 깃들 때 seed 하면 안 된다'); }, 1e12 + 3 * 36e5);
assert.equal(r.fresh, false); assert.equal(Math.round(r.away), 2);
assert.equal(J(ls, LIFE).n.hun, 55); assert.equal(J(ls, QK).won, walletOf(A, 1e12) - 5000);

// 4) 같은 몸으로 바꾸기는 아무것도 하지 않는다
assert.equal(swap(ls, A.uuid, null).same, true);

// 5) 오래된 시민 몸은 KEEP 개까지만, 'me' 는 늘 남는다
for (let i = 0; i < KEEP + 5; i++) swap(ls, 'u' + i, () => ({}), 2e12 + i);
const s = load(ls);
assert.ok(s.by.me, 'me 는 지우지 않는다'); assert.ok(Object.keys(s.by).length <= KEEP + 2);
assert.equal(s.cur, 'u' + (KEEP + 4));
// 한 몸의 값은 한 곳에만: 지금 몸 칸은 비워 두고 저장 키에 둔다
assert.equal(s.by[s.cur].d, null);
assert.ok(STORE && Object.keys(SCOPE).length === 16);
assert.equal(SCOPE[ER_DEBT], '*');
{
  const clinic = new Mem();
  // The old shared balance has no patient ID. Claim it once for the
  // current actor, then two different balances must survive a round trip.
  swap(clinic, A.uuid, null, 1);
  assert.equal(clinic.getItem(ER_DEBT), null);
  clinic.setItem('seoulworld-rpg.er-debt.v1', '100000');
  swap(clinic, 'bbbb', null, 2);
  assert.equal(J(clinic, ER_DEBT), 0);
  clinic.setItem(ER_DEBT, '20000');
  swap(clinic, A.uuid, null, 3);
  assert.equal(J(clinic, ER_DEBT), 100000);
  clinic.setItem(ER_DEBT, '0');
  swap(clinic, 'bbbb', null, 4);
  assert.equal(J(clinic, ER_DEBT), 20000);
  swap(clinic, A.uuid, null, 5);
  assert.equal(J(clinic, ER_DEBT), 0);
  for (let i = 0; i < KEEP + 5; i++) swap(clinic, 'other' + i, null, 6 + i);
  assert.ok(!load(clinic).by.bbbb);
  assert.equal(J(clinic, ER_DEBT), 0);
  for (const raw of ['-10', '1.5', 'null', '"20"', 'bad', '9007199254740992']) {
    clinic.setItem(ER_DEBT, raw);
    const before = new Map(clinic.m);
    assert.throws(() => swap(clinic, 'me'), /balance/);
    assert.deepEqual(clinic.m, before);
  }
}
assert.equal(SCOPE[SPEND.monthKey], '*');
assert.equal(SCOPE[SPEND.key], '*');
assert.equal(SCOPE[SPEND.monthKey], '*');
// 구버전 몸 저장에는 결제 기록이 없다. 기존 기록은 지금 몸에 두고, 다른 몸에는 복사하지 않는다.
{
  const k = new Mem();
  swap(k, 'b', () => ({}), 1);
  swap(k, 'a', () => ({}), 2);
  logSpend('🍚', '진우리참치', 11000, 3, k);
  assert.deepEqual(monthSpend(3, k), {m:'1970-01', by:{'🍚':11000}, n:1});
  swap(k, 'b', null, 4);
  assert.equal(monthSpend(4, k).n, 0);
  assert.deepEqual(recentSpend(8, k), []);
  assert.equal(monthSpend(4, k).n, 0);
  logSpend('☕', '메가MGC커피', 3500, 5, k);
  swap(k, 'new', () => ({}), 6);
  assert.equal(monthSpend(6, k).n, 0);
  assert.deepEqual(recentSpend(8, k), []);
  assert.equal(monthSpend(6, k).n, 0);
  swap(k, 'a', null, 7);
  assert.deepEqual(monthSpend(7, k), {m:'1970-01', by:{'🍚':11000}, n:1});
  assert.deepEqual(recentSpend(8, k), [[3, '🍚', '진우리참치', 11000]]);
  swap(k, 'b', null, 8);
  assert.deepEqual(monthSpend(8, k), {m:'1970-01', by:{'☕':3500}, n:1});
  assert.deepEqual(monthSpend(Date.UTC(1970,1,1), k).prev, {m:'1970-01',won:3500,n:1});
  assert.deepEqual(recentSpend(8, k), [[5, '☕', '메가MGC커피', 3500]]);
}
assert.equal(SCOPE['seoulsim.nim.key.citizen-memory'], '*');

// A receipt rollup belongs to the same actor, including the previous
// KST month. Switching away archives it without relying on the last 20 rows.
{
  const db = new Mem(), dec = Date.UTC(2026,11,31,14,30), jan = dec + 36e5;
  for (let i = 0; i < 21; i++) logSpend('A','shop',100,dec+i,db);
  swap(db, 'peer', () => ({}), dec+100);
  assert.equal(monthSpend(dec,db).n,0);
  logSpend('B','other',1700,dec+110,db);
  swap(db, 'me', null, jan);
  assert.deepEqual(monthSpend(jan,db).prev,{ m:'2026-12', won:2100, n:21 });
  logSpend('C','store',300,jan,db);
  swap(db, 'peer', null, jan+1);
  assert.deepEqual(monthSpend(jan,db),{ m:'2027-01', by:{}, n:0, prev:{ m:'2026-12', won:1700, n:1 } });
  swap(db, 'me', null, jan+2);
  assert.equal(monthSpend(jan,db).by.C,300);
}

// 6) 지갑, 능력 추정의 범위
// 대학생의 지갑은 용돈 받은 날(24일) 한 달 용돈 51만 원을 넘지 않고, 보름쯤 지나면 절반 아래다. 날짜를 고정하지 않으면 매달 24일부터 13일까지 실패한다
{ const w = d => walletOf({ uuid: 'z', age: 22, occupation: '대학생' }, Date.parse(d + 'T12:00:00+09:00')); assert.ok(w('2026-12-24') <= 510000 && w('2026-12-24') > 4e5); assert.ok(w('2026-12-15') <= 260000 && w('2026-12-23') < w('2026-12-15')); }
{ let s = 0; for (let i = 0; i < 400; i++) { const w = walletOf({ uuid: 'z' + i, age: 45, occupation: '사무원', family_type: '혼자 거주' }); assert.ok(w >= 1e5 && w <= 7e6, '1인 가구 직장인의 생활비 통장 ' + w); s += w; } assert.ok(s / 400 >= 3e5 && s / 400 <= 2.4e6, '평균 ' + s / 400); }
{ const { monthOf, hhSpend } = await import('../public/god/body.js');
  assert.ok(Math.abs(hhSpend(1) / 1e4 - 168) < 3, '1인 가구 소비지출 (2023 163만원을 2024로)');
  const one = monthOf({ age: 41, occupation: '사무원', family_type: '혼자 거주' }), fam = monthOf({ age: 41, occupation: '사무원', family_type: '배우자,자녀와 거주' });
  assert.ok(one.C <= fam.C, '혼자 사는 사람이 가족 가구보다 더 쓰지 않는다');
  /* 맞벌이: 확률은 연령대 비율, 맞벌이면 배우자와 나눠서 외벌이보다 덜 낸다, 벌지 않는 쪽은 용돈만큼 */
  let dual = 0, dC = 0, sC = 0, nd = 0, ns = 0;
  for (let i = 0; i < 2000; i++) { const m = monthOf({ uuid: 'u' + i, age: 41, occupation: '사무원', family_type: '배우자,자녀와 거주' }); if (m.sp.work) { dual++; dC += m.C; nd++; } else { sC += m.C; ns++; } }
  assert.ok(Math.abs(dual / 2000 - .613 / ((.912 + .698) / 2)) < 0.04, '일하는 40대(성별 모름)의 배우자가 일하는 비율 ' + dual / 2000);
  assert.ok(dC / nd < sC / ns, '맞벌이 가구의 한 사람은 외벌이 가장보다 생활비를 덜 낸다');
  const hm = monthOf({ uuid: 'h', age: 41, occupation: '주부', family_type: '배우자,자녀와 거주' });
  assert.ok(hm.sp.work && hm.C < 6e5, '벌지 않는 배우자 몸은 가구 생활비를 다 내지 않는다');
  assert.equal(one.sp, null); }
assert.deepEqual(Object.keys(skillsOf({ age: 40, occupation: '사무 보조원' })), []);
console.log('god-body: ok');

// 7) 가족(가구 유형 추정)과 떠나 있던 동안의 지갑
const { familyOf, settleWallet } = await import('../public/god/body.js');
const fam = (ft, age, sex = '남자') => familyOf({ family_type: ft, age, sex }).map(x => x.l).join(',');
// 거리 인구의 가구 유형은 크기뿐이다: 누구와 사는지는 나이로 정한다 (추정)
assert.equal(fam('1인 가구', 40), '');
assert.equal(fam('부부 가구', 40), '아내');
assert.equal(fam('부부 가구', 40, '여자'), '남편');
assert.equal(fam('3인 가구', 10), '엄마,아빠');
assert.equal(fam('4인 가구', 22), '엄마,아빠,동생');
assert.equal(fam('3인 가구', 45), '아내,첫째');
assert.equal(fam('5인 이상 가구', 45), '아내,첫째,어머니');
assert.equal(fam('5인 이상 가구', 70, '여자'), '남편,아들,손주');
assert.equal(familyOf({ family_type: '부부 가구', age: 50, sex: '남자', marital_status: '이혼' }).map(x => x.k).join(','), 'ch', '배우자가 없는 2인 가구는 자녀와');
{ /* 혼인 상태를 아는 거리 시민: 미혼은 부모와, 결혼한 20대는 배우자와 */
  const ks = (family_type, age, marital_status) => familyOf({ family_type, age, sex: '남자', marital_status }).map(x => x.k).join(',');
  assert.equal(ks('2인 가구', 38, '미혼'), 'mo'); assert.equal(ks('4인 가구', 38, '미혼'), 'mo,fa,sb'); assert.equal(ks('3인 가구', 28, '배우자있음'), 'sp,ch');
  assert.equal(ks('3인 가구', 45, '이혼'), 'mo,ch'); assert.equal(ks('3인 가구', 75, '사별'), 'gc,ch'); assert.ok(!/mo|fa/.test(ks('3인 가구', 66, '미혼')));
}
assert.equal(fam('혼자 거주', 30), '');
assert.equal(fam('자녀와 거주 (한부모)', 51, '여자'), '첫째', '한부모를 부모로 읽지 않는다');
assert.equal(fam('배우자,자녀와 거주', 41), '아내,첫째');
assert.equal(fam('배우자와 거주', 70, '여자'), '남편');
assert.equal(fam('부모와 동거', 26), '엄마,아빠');
assert.equal(fam('손자녀와 거주', 77, '여자'), '손주', '손자녀를 자녀로 세지 않는다');
const C = { uuid: 'w1', age: 45, occupation: '사무원' };
const day = (m, d) => Date.UTC(2026, m, d, 3); // KST 정오
const noPay = settleWallet(C, 500000, 48, day(10, 12));
assert.equal(noPay.pay, 0); assert.equal(noPay.inc, 0); assert.ok(noPay.out > 0 && noPay.w < 500000, '월급날이 없으면 생활비만 나간다');
const pay = settleWallet(C, 100000, 72, day(10, 26));
assert.equal(pay.pay, 1, '25일을 지나면 월급이 한 번'); assert.ok(pay.w > 100000 && pay.save > 0 && pay.inc > pay.save);
const broke = settleWallet(C, 1000, 24 * 10, day(10, 12));
assert.equal(broke.w, 0, '바닥나면 더 쓰지 않는다'); assert.ok(broke.out <= 1000 + 1);
assert.ok(walletOf(C, day(10, 26)) > walletOf(C, day(10, 23)), '월급 직후 지갑이 월급 직전보다 두둑하다');
// A payday at the start belongs to the previous interval. The return instant
// belongs to this one, even if the player only went away for a minute.
{
  const { monthOf, payOf, onLivelihood, spouseOf, pays20 } = await import('../public/god/body.js');
  const { netPay } = await import('../public/lib/kr-paycheck.js');
  const midnight = (y, m, d) => Date.UTC(y, m - 1, d, -9);
  const t = midnight(2026, 11, 25);
  const round = n => Math.round(n / 100) * 100;
  for (const h of [0, 0.5, 23.5, 24, 48]) {
    const r = settleWallet(C, 500037, h, t + h * 36e5, 43000);
    assert.equal(r.pay, 0);
    assert.equal(r.adv, 43000);
    if (h < 24) assert.equal(r.w, 500037, 'no rounding between midnights');
  }
  assert.equal(settleWallet(C, 1e6, 1 / 36e5, t).pay, 1, 'one millisecond crossing');
  assert.equal(settleWallet(C, 1e6, 24, t - 1).pay, 0);
  const capped = settleWallet(C, 1e7, 92 * 24, t + 92 * 864e5);
  assert.equal(capped.pay, 3, 'exclude the payday exactly 92 days ago');
  const longer = settleWallet(C, 1e7, 365 * 24, t + 92 * 864e5);
  assert.equal(longer.w, capped.w);
  assert.equal(longer.inc, capped.inc);

  const solo = { age: 44, occupation: '무직', family_type: '혼자 거주', district: '서울 마포구', housing_type: '월세' };
  const dec = midnight(2026, 12, 18), jan = midnight(2027, 1, 20);
  assert.equal(payOf(solo, dec), 119);
  assert.equal(payOf(solo, jan), 125.7);
  const r = settleWallet(solo, 1e7, (jan - dec) / 36e5 + 0.25, jan);
  assert.equal(r.pay, 2, 'the December benefit moved to Friday, January pays on the 20th');
  assert.equal(r.inc, 1190000 + 1257000, 'both years use their own benefit amount');
  const a = monthOf(solo, dec), b = monthOf(solo, jan);
  const living = (m, days) => m.C * (1 - m.housingShare) / 30 * days;
  assert.equal(r.out, round(living(a, 14) + living(b, 20) + b.C * b.housingShare), 'rent once on the first');
  const older = { ...solo, age: 63 };
  for (const fn of [pays20, onLivelihood]) {
    assert.equal(fn(older, midnight(2027, 12, 31)), false);
    assert.equal(fn(older, midnight(2028, 1, 1)), true);
  }

  const spouse = { age: 44, family_type: '배우자와 거주', occupation: '주부', district: '서울 마포구' };
  const family = familyOf(spouse);
  assert.notEqual(spouseOf(spouse, family, dec).net, spouseOf(spouse, family, jan).net);
  for (const date of [dec, jan]) {
    assert.deepEqual(monthOf(spouse, date).sp, spouseOf(spouse, family, date));
    const p = monthOf(C, date);
    assert.equal(p.net, netPay(p.gross, date, C.age));
  }
  const civil = { ...C, occupation: '경찰공무원' };
  const mo = monthOf(civil, jan);
  assert.ok(mo.hb > 0);
  const cs = settleWallet(civil, 1e6, 0.25, jan);
  assert.equal(cs.pay, 1);
  assert.equal(cs.ye, round(mo.hi + mo.hb + mo.ct));
  assert.equal(cs.inc, round(mo.net + mo.hi + mo.hb + mo.ct));
}
console.log('god-body family and wallet: ok');

// 8) 가족 시민 (family.js): 이름, 일과, 집에 있는 시간이 한 가지 일과에서
{
  const F = await import('../public/god/family.js');
  const fs = await import('node:fs');
  const C = JSON.parse(fs.readFileSync(new URL('../public/data/npc/seoul-citizens.json', import.meta.url))).citizens;
  const R = JSON.parse(fs.readFileSync(new URL('../public/data/npc/routines.json', import.meta.url)));
  for (const c of C) { c.plan = c.planW = R.plans?.[c.uuid]; c.planR = R.plansRest?.[c.uuid]; }
  const n = { uuid: 'tst', displayName: '김승익', age: 41, sex: '남자', family_type: '배우자,자녀와 거주', anchors: { home: { lat: 37.59, lon: 126.96, label: '집' }, shelter: { lat: 37.58, lon: 126.96, label: '역' }, leisure: { lat: 37.58, lon: 126.97, label: '공원' } } };
  // '배우자 별거'는 동거 가족이 아니다. 자녀는 집과 생활비 계산에 남긴다.
  const apart = { ...n, marital_status: '배우자있음', family_type: '자녀와 거주 (배우자 별거)' };
  assert.deepEqual(F.famCitizens(apart, C).map(c => c.fam.k), ['ch']);
  const { monthOf } = await import('../public/god/body.js');
  assert.equal(monthOf(apart).sp, null);
  assert.deepEqual(familyOf({ ...n, marital_status: '사별' }).map(f => f.k), ['ch'], '이전 가족 표기보다 혼인 상태 우선');
  const L = F.famCitizens(n, C), L2 = F.famCitizens(n, [...C, ...L]);
  assert.equal(L.length, 2);
  assert.deepEqual(L.map(c => c.displayName), L2.map(c => c.displayName), '가족 시민이 섞인 목록으로 다시 만들어도 같은 사람');
  const [sp, ch] = L;
  assert.ok(sp.displayName[0] !== '김', '배우자는 다른 성');
  assert.equal(ch.displayName[0], '김', '아이는 아버지 성');
  assert.ok(ch.age < 13 && ch.occupation === '학생' && ch.anchors.home.lat === 37.59, '아이는 같은 집에서 학교에 다닌다');
  assert.ok(!F.famHomeAt(ch, 10) && F.famHomeAt(ch, 22) && F.famHomeAt(ch, 3), '아이는 오전에 학교, 밤에 집');
  const w = F.homeWins(ch); assert.ok(w.length === 2 && w[0][0] === 0 && w[1][1] === 24, '집에 있는 시간대 둘 (밤, 저녁)');
  const rest = F.famCitizens(n, C, { rest: true })[1]; assert.ok(F.famHomeAt(rest, 9) && !F.famHomeAt(rest, 11), '쉬는 날 아이는 아침 집, 오전 공원');
  const mom = F.famCitizens({ ...n, uuid: 'tst2', displayName: '박지영', sex: '여자' }, C)[1]; assert.equal(mom.displayName[0], F.famCitizens({ ...n, uuid: 'tst2', displayName: '박지영', sex: '여자' }, C)[0].displayName[0], '엄마 몸의 아이는 남편 성');
  assert.ok(sp.rel.some(r => r[0] === ch.uuid) && ch.rel.some(r => r[0] === n.uuid), '가족끼리, 그리고 그 몸과 아는 사이');
  /* 자기 마음: 거리 시민과 같은 psyche 모형이 가족 시민에도 돈다 (성격은 그 사람 uuid에서, 일과에서 근로, 통근 시간) */
  const PS = await import('../public/npc/psyche.js'), P = JSON.parse(fs.readFileSync(new URL('../public/data/npc/psyche.json', import.meta.url)));
  const d = PS.fromNpc(sp), pr = PS.profile(P, d);
  assert.ok(Number.isFinite(pr.ls) && pr.b5?.length === 5 || Number.isFinite(pr.ls), '배우자 시민의 마음 상태');
  assert.notDeepEqual(PS.bigFive(P, PS.hashStr(sp.uuid), sp.age, 1), PS.bigFive(P, PS.hashStr(ch.uuid), sp.age, 1), '사람마다 다른 성격');
  console.log('god-body family citizens: ok');
}

// Refuse to consume a slot if this client would silently drop part of it.
{
  const db = new Mem();
  db.setItem(QK, '{"won":4321,"xp":11}');
  db.setItem(PH, '{"wall":3,"ct":[]}');
  const slot = d => ({ t: 1, d });
  const active = slot(null), peer = slot({ [QK]: { won: 2300 } });
  const index = by => ({ v: 1, cur: 'me', by });
  for (const bad of ['{', { ...index({ me:active, peer }), v:2 }, index([]),
    index({ me:peer }), index({ peer:active }), index({ peer:slot([]) }), index({ peer:{ ...peer,t:-1 } }),
    index({ peer:slot({ futureKey:42 }) }), index({ peer:slot({ [PH]:{ futureField:true } }) })]) {
    db.setItem(STORE, typeof bad === 'string' ? bad : JSON.stringify(bad));
    const before = new Map(db.m);
    assert.throws(() => swap(db, 'peer', null, 2));
    assert.deepEqual(db.m, before);
  }
  db.setItem(STORE, JSON.stringify({ ...index({ me:active, peer:{ ...peer, extra:9 } }), future:1 }));
  swap(db, 'peer', null, 2);
  assert.deepEqual(J(db,QK), { won:2300, xp:11 });
  assert.equal(J(db,STORE).future,1);
  assert.equal(J(db,STORE).by.peer.extra,9);
  swap(db, 'me', null, 3);
  assert.deepEqual(J(db,QK), { won:4321, xp:11 });
}

// 9) 내가 한 일(시민의 기억)과 동네 소문은 몸의 것, 몸 저장에는 크기 상한
{
  const { BUDGET } = await import('../public/god/body.js');
  const L2 = new Mem(), DEED = 'seoulsim.nim.key.deed', REP = 'seoulsim.nim.key.rep';
  L2.setItem(DEED, JSON.stringify({ u1: ['x', '', 1] })); L2.setItem(REP, JSON.stringify({ 마포구: { k: 'x', t: 1 } }));
  swap(L2, 'p1', () => ({}), 1e12);
  assert.equal(L2.getItem(DEED), null, '새 몸은 내가 차로 친 일을 모른다'); assert.equal(L2.getItem(REP), null, '새 몸에는 동네 소문이 없다');
  swap(L2, 'me', null, 1e12 + 1);
  assert.deepEqual(J(L2, DEED), { u1: ['x', '', 1] }, '돌아오면 내 몸의 기억이 그대로');
  /* 큰 몸 저장: 상한을 넘으면 오래된 시민 몸부터 잊는다 */
  const L3 = new Mem(), big = 'ㄱ'.repeat(150000);
  for (let i = 0; i < 6; i++) { L3.setItem('seoulworld-rpg.psy.v1', JSON.stringify({ b: big })); swap(L3, 'q' + i, () => ({ 'seoulworld-rpg.psy.v1': { b: big } }), 1e12 + i * 10); }
  const S3 = L3.getItem(STORE);
  assert.ok(S3.length <= BUDGET, '몸 저장 크기 ' + S3.length);
  assert.ok(J(L3, STORE).by.me && J(L3, STORE).by.q5, '나와 지금 몸은 남는다');
  // A single record can exceed the budget even after all old slots
  // are evicted. Don't forget the outgoing owner to make the index fit.
  for (const who of ['me','resident']) {
    const db = new Mem();
    if (who !== 'me') swap(db, who, () => ({}), 1);
    db.setItem(MEM, JSON.stringify({ journal:'a'.repeat(BUDGET) }));
    const before = new Map(db.m);
    assert.throws(() => swap(db, 'next', () => ({}), 2), /budget/);
    assert.deepEqual(db.m, before);
  }
  console.log('god-body deeds and budget: ok');
}

// 10) 중간 키 또는 마지막 몸 목록을 쓰다 실패해도 원래 몸과 지갑을 그대로 유지한다.
{
  class Limited extends Mem {
    limit = Infinity;
    error = new DOMException('Storage full', 'QuotaExceededError');
    size() { return [...this.m].reduce((sum, [key, value]) => sum + key.length + value.length, 0); }
    setItem(k, v) {
      const old = this.getItem(k);
      if (this.size() + v.length + (old == null ? k.length : -old.length) > this.limit) {
        this.failed = k;
        throw this.error;
      }
      super.setItem(k, v);
    }
  }
  for (const failAt of [QK, STORE]) {
    const db = new Limited();
    swap(db, 'first', () => ({}), 1e12);
    db.setItem(LIFE, JSON.stringify({ log: ['a'.repeat(400)] }));
    db.setItem(PH, '{ "home": "first", "wall": 7 }');
    db.setItem(QK, '{ "won": 30, "xp": 5 }');
    db.setItem('seoulsim.nim.key.deed', 'unparsed');
    const before = new Map(db.m);
    db.limit = db.size();
    // 기존 일기를 지운 자리에 새 메시지가 들어간다. 일기부터 복원하면 다시 용량을 넘는다.
    const seed = () => ({
      [PH]: { home: 'next', msgs: ['b'.repeat(300)] },
      [QK]: { won: failAt === QK ? '9'.repeat(200) : 90000 },
      [MEM]: { friend: 1 },
    });
    assert.throws(() => swap(db, 'next', seed, 1e12 + 1), e => e === db.error);
    assert.equal(db.failed, failAt);
    assert.deepEqual(db.m, before);
    assert.equal(load(db).cur, 'first');
    db.limit = Infinity;
    assert.equal(swap(db, 'next', seed, 1e12 + 2).fresh, true);
    swap(db, 'first', null, 1e12 + 3);
    assert.equal(J(db, PH).home, 'first');
    assert.equal(J(db, QK).won, 30);
  }
  console.log('god-body storage rollback: ok');
}

// Switching back to the player must also restore the exact resume markers on
// failure. A failed checkpoint must not dispatch a reload for the new owner.
{
  const db = new Mem(), events = new EventTarget(), ctx = { lifeKey:'test.owner', contKey:'test.resume' };
  const originals = ['localStorage', 'dispatchEvent'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  const switches = [], checkpoints = [];
  events.addEventListener('koop:body', e => switches.push(e.detail.id));
  events.addEventListener('koop:body-save', () => checkpoints.push(db.getItem(ctx.lifeKey)));
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable:true, value:db });
    Object.defineProperty(globalThis, 'dispatchEvent', { configurable:true, value:events.dispatchEvent.bind(events) });
    switchTo(A.uuid, A, ctx);
    db.setItem(ctx.contKey, '{ "u": "aaaa", "h": 13.5 }');
    // Detect damaged records before the save event can overwrite them.
    for (const [key, value] of [[STORE,'{'], [PH,'[]'], [MEM,'{']]) {
      const old = db.getItem(key);
      db.setItem(key, value);
      const snapshot = new Map(db.m);
      assert.throws(() => switchTo('me', null, ctx));
      assert.deepEqual(db.m, snapshot);
      if (old === null) db.removeItem(key); else db.setItem(key, old);
    }
    assert.deepEqual(checkpoints, [null]);
    const before = new Map(db.m);
    events.addEventListener('koop:body-save', event => event.preventDefault(), { once:true });
    assert.throws(() => switchTo('me', null, ctx), /current body/);
    assert.deepEqual(db.m, before);
    assert.deepEqual(checkpoints, [null, A.uuid]);
    for (const [method, key] of [['removeItem',ctx.contKey], ['setItem',STORE]]) {
      const original = db[method];
      db[method] = function (k, ...args) {
        if (k === key) throw new DOMException('Storage full', 'QuotaExceededError');
        return original.call(this, k, ...args);
      };
      assert.throws(() => switchTo('me', null, ctx), { name:'QuotaExceededError' });
      db[method] = original;
      assert.deepEqual(db.m, before);
      assert.deepEqual(switches, [A.uuid]);
    }
    assert.equal(switchTo(A.uuid, A, ctx).same, true);
    assert.equal(checkpoints.length, 4);
    // A flush handler can also leave an unreadable record after the
    // initial check. Keep its contents and both resume markers untouched.
    const amount = db.getItem(QK), partial = '{"won":';
    events.addEventListener('koop:body-save', () => db.setItem(QK, partial), { once:true });
    const interrupted = new Map(db.m).set(QK, partial);
    assert.throws(() => switchTo('me', null, ctx), /Invalid live body/);
    assert.deepEqual(db.m, interrupted);
    assert.deepEqual(switches, [A.uuid]);
    if (amount == null) db.removeItem(QK); else db.setItem(QK, amount);
    const newer = JSON.stringify({ ...J(db, STORE), revision:42 });
    events.addEventListener('koop:body-save', () => db.setItem(STORE, newer), { once:true });
    assert.throws(() => switchTo('me', null, ctx), /changed during save/);
    assert.equal(db.getItem(STORE),newer);
    assert.equal(db.getItem(ctx.lifeKey),A.uuid);
    assert.deepEqual(switches,[A.uuid]);
    switchTo('me', null, ctx);
    assert.deepEqual(switches, [A.uuid, 'me']);
    assert.equal(db.getItem(ctx.lifeKey), null);
    assert.equal(db.getItem(ctx.contKey), null);
    assert.equal(load(db).cur, 'me');

    // A second tab activated A while this tab still held the player's
    // wallet. Never dispatch a checkpoint against that other wallet.
    swap(db, A.uuid);
    const otherTab = new Map(db.m), n = checkpoints.length;
    assert.throws(() => switchTo('third'), /another tab/);
    assert.deepEqual(db.m, otherTab);
    assert.equal(checkpoints.length, n);
    const joined = switchTo(A.uuid, A, ctx);
    assert.equal(joined.prev, 'me');
    assert.equal(!!joined.same, false);
    assert.deepEqual(switches, [A.uuid, 'me', A.uuid]);
    assert.equal(switchTo(A.uuid, A, ctx).same, true);
    assert.equal(switches.length, 3);
    assert.equal(checkpoints.length, n);
    switchTo('me', null, ctx);

    const realNow = Date.now;
    const wage = 'seoulworld-rpg.wage.v1', midnight = Date.UTC(2026, 10, 25, -9);
    let now = midnight - 10 * 60000;
    try {
      Date.now = () => now;
      switchTo(C.uuid, C, ctx);
      db.setItem(QK, JSON.stringify({ won: 523431 }));
      db.setItem(wage, JSON.stringify({ adv: 41000, paid: { slot: [[9, 10]] } }));
      switchTo('me', null, ctx);
      now += 25 * 60000;
      let switchedAt;
      events.addEventListener('koop:body', e => { switchedAt = e.detail.at; }, { once: true });
      const back = switchTo(C.uuid, C, ctx);
      assert.equal(switchedAt, now);
      assert.equal(back.settle.pay, 1, '23:50 to 00:15 crosses payday');
      assert.equal(back.settle.ad, 41000);
      assert.deepEqual(J(db, wage), { adv: 0, paid: { slot: [[9, 10]] } });
      const balance = J(db, QK).won;
      switchTo('me', null, ctx);
      now += 3 * 36e5;
      assert.equal(switchTo(C.uuid, C, ctx).settle, null);
      assert.equal(J(db, QK).won, balance, 'no second settlement or rounding');
    } finally { Date.now = realNow; }
  } finally {
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
  console.log('god-body checkpoint and resume rollback: ok');
}

// 일하지 않는 65세 이상의 배우자는 SP_IDLE 만큼만 일하고, 일하지 않으면 이 몸과 같은 분포의 노후 소득을 받는다 (추정). 65세 아래는 예전대로다.
{
  const { spouseOf, SP_IDLE, SP_OLD80, payOf } = await import('../public/god/body.js');
  const t = Date.UTC(2027, 4, 12), mk = (i, age) => ({ uuid: 'sp-old-' + i, age, sex: i % 2 ? '여자' : '남자', occupation: '무직', family_type: '배우자와 거주', district: '서울-마포구' });
  const share = age => { let w = 0; for (let i = 0; i < 2000; i++) w += spouseOf(mk(i, age), undefined, t).work ? 1 : 0; return w / 2000; };
  assert.ok(Math.abs(share(72) - (SP_IDLE.m + SP_IDLE.f) / 2) < .04, 'spouses of retired people in their seventies working: ' + share(72));
  assert.ok(Math.abs(share(84) - SP_OLD80) < .03, 'spouses at 84 working: ' + share(84));
  assert.equal(share(50), 1, 'a non-working 50 year old keeps a working spouse');
  const idle = Array.from({ length: 2000 }, (_, i) => spouseOf(mk(i, 72), undefined, t)).filter(s => !s.work), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const own = mean(Array.from({ length: 2000 }, (_, i) => payOf(mk(i, 72), t) * 1e4));
  assert.ok(Math.abs(mean(idle.map(s => s.net)) / own - 1) < .06, 'retired couples: the same income on average whichever of the two you live as');
  assert.ok(new Set(idle.map(s => s.net)).size > 20, 'and it differs from person to person');
  console.log('god-body senior spouses: ok');
}

// 맞벌이 비율은 2025 하반기 지역별고용조사 값(30대 63.3, 40대 61.3, 60세 이상 32.2%)이다.
{
  const { DUAL, spouseOf } = await import('../public/god/body.js');
  assert.deepEqual(DUAL.map(d => d[1]), [0.5, 0.633, 0.613, 0.58, 0.322]);
  const t = Date.UTC(2027, 4, 12), share = age => { let w = 0; for (let i = 0; i < 2000; i++) w += spouseOf({ uuid: 'dual-' + i, age, sex: '남자', occupation: '사무원', family_type: '배우자와 거주', district: '서울-마포구' }, undefined, t).work ? 1 : 0; return w / 2000; };
  assert.ok(Math.abs(share(35) - .633 / .87) < .035 && Math.abs(share(62) - .322 / .568) < .035, 'working spouses of working men: ' + share(35) + ' at 35, ' + share(62) + ' at 62');
}

// 일하는 60세 이상은 월급과 따로 연금을 받는다 (2024년 연금통계: 60 ~ 64세 취업자 47.0%, 101.8만 원; 65세 이상 82.7만 원)
{
  const { workPension } = await import('../public/lib/kr-paycheck.js'), { monthOf, settleWallet } = await import('../public/god/body.js');
  const t = Date.parse('2026-12-24T12:00:00+09:00'), one = (age, i, occupation = '사무원') => ({ uuid: 'wp' + i, age, sex: '남자', occupation, family_type: '1인 가구' });
  assert.equal(workPension(59, 0), 0); assert.equal(workPension(62, .46), 1018000); assert.equal(workPension(62, .48), 0); assert.ok(workPension(70, .9) > 2e6); assert.equal(workPension(70, .95), 0);
  for (const [age, share, won] of [[55, 0, 0], [62, .47, 1018000], [67, .912, 827000]]) {
    let k = 0, sum = 0;
    for (let i = 0; i < 2000; i++) {
      const m = monthOf(one(age, i), t), y = monthOf(one(age, i), Date.parse('2027-02-10T12:00:00+09:00'));
      assert.ok(age >= 65 || m.pen === 0 || m.pen === won); if (m.pen) { k++; sum += m.pen; }
      assert.ok(Math.abs(m.net + m.pen - m.C - m.save) < 1, 'wages and pension are spent or saved');
      assert.ok(m.C <= (m.net + m.pen) * 2 + 1 && y.gross === m.gross, 'the pension is not part of the wage');
    }
    assert.ok(Math.abs(k / 2000 - share) < .03, `working at ${age}: ${k / 20}% draw a pension`);
    if (won) assert.ok(Math.abs(sum / k / won - 1) < .06, `mean pension at ${age}: ${sum / k}`);
  }
  const p = Array.from({ length: 50 }, (_, i) => one(67, i)).find(n => monthOf(n, t).pen), m = monthOf(p, t), s = settleWallet(p, 0, 24, t);
  assert.ok(s.pay === 1 && Math.abs(s.inc - m.net - m.pen - (m.ye + m.hi + m.hb + m.ei + m.pt + m.rt + m.ca)) < 200, 'payday brings both: ' + JSON.stringify(s));
  assert.equal(monthOf(one(67, 1, '은퇴'), t).pen, 0, 'people without a job keep the old rule');
  console.log('god-body pension while working: ok');
}

// 65세 이상의 연금은 사람마다 다르다 (2024년 연금통계: 평균 73.7만, 중앙값 49.7만 원, 200만 원 이상 6.3%, 받지 않는 사람 8.8%)
{
  const { oldPensionOf, oldIncome, oldSrc } = await import('../public/god/body.js'), { oldPension } = await import('../public/lib/kr-paycheck.js');
  const tab = Array.from({ length: 1000 }, (_, i) => oldPension((i + .5) / 1000) / 1e4), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  assert.ok(Math.abs(mean(tab) - 73.7) < .5 && Math.abs(tab[500] - 49.7) < .5, `table mean ${mean(tab)}, median ${tab[500]}`);
  for (const [lo, hi, share] of [[0, 25, 3.6], [25, 50, 46.7], [50, 100, 33.8], [100, 200, 9.5], [200, 999, 6.3]]) assert.ok(Math.abs(tab.filter(v => v >= lo && v < hi).length / 10 - share) < .3, `${lo} to ${hi}`);
  const old = Array.from({ length: 4000 }, (_, i) => ({ uuid: 'op' + i, age: 72, occupation: '은퇴' })), p = old.map(oldPensionOf), inc = old.map(oldIncome).sort((a, b) => a - b);
  assert.ok(Math.abs(p.filter(v => !v).length / 40 - 8.8) < 1.5, 'without a pension ' + p.filter(v => !v).length / 40);
  assert.ok(old.every((n, i) => p[i] || !['pen', 'gov'].includes(oldSrc(n))), 'people living on a pension draw one');
  assert.ok(Math.abs(mean(inc) - 120) < 4 && inc[2000] < 105 && inc[0] > 40, `income mean ${mean(inc)}, median ${inc[2000]}`);
  assert.equal(oldIncome({ age: 72 }), 120, 'an unknown person has the average');
  console.log('god-body old age income spread: ok');
}

// 생활비는 소득을 따라가고 달마다 달라서, 버는 돈보다 많이 쓰는 집이 있다 (2026년 3분기 가계동향조사: 적자 가구 24.0%, 소득 하위 20% 는 56.6%, 평균 소비성향 70.4%)
{
  const { monthOf, settleWallet } = await import('../public/god/body.js'), t = Date.parse('2026-09-12T12:00:00+09:00');
  const one = (i, man) => ({ uuid: 'sp' + i, age: 45, occupation: '사무원', family_type: '혼자 거주', districtShort: '마포구', sim: { wageMan: man } });
  const at = man => { let dip = 0, c = 0, inc = 0; for (let i = 0; i < 1500; i++) { const m = monthOf(one(i, man), t); dip += m.save < 0; c += m.C; inc += m.net; assert.ok(Math.abs(m.net - m.C - m.save) < 1 && m.housingShare >= 0 && m.housingShare <= 1); } return { dip: dip / 1500, apc: c / inc }; };
  const lo = at(220), mid = at(370), hi = at(900);
  assert.ok(lo.dip > mid.dip && mid.dip > hi.dip && hi.dip < .1 && lo.dip > .2, JSON.stringify([lo, mid, hi]));
  assert.ok(lo.apc > mid.apc && mid.apc > hi.apc && hi.apc > .35, 'the share spent falls with income');
  const p = one(7, 370), a = monthOf(p, t), b = monthOf(p, t + 40 * 864e5);
  assert.notEqual(a.C, b.C); assert.ok(Math.abs(a.C * a.housingShare - b.C * b.housingShare) < 1, 'rent does not change from month to month');
  // 월급날에 떼어 둔 생활비로 다음 월급날까지 산다: 적자인 달에도 지갑이 비지 않는다
  let empty = 0, dips = 0;
  for (let i = 0; i < 300; i++) { const q = one(i, 300), pay = Date.parse('2026-08-26T12:00:00+09:00'), s = settleWallet(q, 0, 24 * 3, pay), e = settleWallet(q, s.w, 24 * 27, pay + 27 * 864e5); if (s.save < 0) dips++; if (e.w <= 0) empty++; }
  assert.ok(dips > 30, 'some months draw on savings'); assert.ok(empty < 30, empty + ' of 300 wallets run dry before payday');
  for (const [age, occupation, family_type] of [[21, '대학생', '부모와 동거'], [10, '초등학생', '부모와 동거']]) { const m = monthOf({ uuid: 'k', age, occupation, family_type }, t); assert.ok(m.save >= 0, 'children and students live within their allowance'); }
  console.log('months in the red: wage 220', lo.dip.toFixed(2), '370', mid.dip.toFixed(2), '900', hi.dip.toFixed(2), '| dry wallets', empty, 'of 300');
}

// 식구의 가구 유형은 그 식구 자리의 말이다: 7살 아이가 '배우자, 자녀랑 같이' 산다고 말하지 않는다
{
  const F = await import('../public/god/family.js'), an = { home: { lat: 37.55, lon: 126.9, label: '서울 마포구' } };
  const of = (age, family_type, k, sex = '여자') => F.famCitizens({ uuid: 'kt' + age, displayName: '김하나', sex, age, occupation: '사무원', family_type, anchors: an }, []).find(c => c.fam.k === k)?.family_type;
  assert.equal(of(42, '배우자,자녀와 거주', 'ch'), '부모와 동거'); assert.equal(of(42, '배우자,자녀와 거주', 'sp'), '배우자,자녀와 거주');
  assert.equal(of(42, '자녀와 거주 (한부모)', 'ch'), '어머니와 동거'); assert.equal(of(42, '자녀와 거주 (한부모)', 'ch', '남자'), '아버지와 동거');
  assert.equal(of(24, '부모와 동거', 'mo'), '배우자,자녀와 거주'); assert.equal(of(24, '어머니와 동거', 'mo'), '자녀와 거주 (한부모)');
  assert.equal(of(70, '손자녀와 거주', 'gc'), '조부모와 동거'); assert.equal(of(24, '4인 가구', 'mo'), '4인 가구');
}

// 지갑(아동수당)이 아는 아이와 집에 있는 아이는 같은 나이다. 학교에 가기 전 아이는 혼자 학교에 가지 않는다
{
  const { childAgeOf, famPerson, kidAge } = await import('../public/god/body.js'), F = await import('../public/god/family.js');
  const an = { home: { lat: 37.55, lon: 126.9, label: '서울 마포구' }, shelter: { lat: 37.551, lon: 126.9, label: '합정역' } }, by = {};
  for (let i = 0; i < 1600; i++) {
    const n = { uuid: 'ka' + i, displayName: '김하나', sex: i % 2 ? '여자' : '남자', age: 30 + i % 40, occupation: '사무원', family_type: '배우자,자녀와 거주', anchors: an }, a = childAgeOf(n), p = famPerson(n, 'ch', 1).age;
    assert.ok(a < 0 ? p >= 20 : p === Math.max(3, a), `parent ${n.age}: ${a}, at home ${p}`);
    if (n.sex === '여자') (by[n.age] ||= []).push(n.age - kidAge(n));
    if (i < 160) { const c = F.famCitizens(n, []).find(c => c.fam.k === 'ch'), out = c.plan?.some(r => r[3] !== 'home'); if (c.age < 7) assert.ok(!out && c.occupation === '어린이'); else if (c.age < 20) assert.ok(c.planW.some(r => r[3] !== 'home') && c.occupation === '학생'); }
  }
  const at = g => by[g].reduce((s, v) => s + v, 0) / by[g].length;
  assert.ok(Math.abs(at(41) - 32.5) < 1.5 && Math.abs(at(59) - 28) < 1.5, `mothers were ${at(41).toFixed(1)} (now 41) and ${at(59).toFixed(1)} (now 59) at birth`);
}
// 가구가 모아 둔 돈: 나이별 평균이 조사와 비슷하고, 소득을 따라가고, 달이 바뀌어도 같다. 받은 돈 안에서 사는 사람은 0
{
  const { stockOf, STOCK, STOCK_INC, monthOf } = await import('../public/god/body.js');
  for (let i = 0; i < 5; i++) {
    const age = 25 + i * 10, pay = STOCK_INC[i] * .7 * 1e4 / 12;
    let s = 0; for (let k = 0; k < 4000; k++) s += stockOf({ uuid: 'stock' + k, age }, pay) / 1e4;
    assert.ok(Math.abs(s / 4000 / STOCK[i] - 1) < .1, `savings at ${age}: ${(s / 4000).toFixed(0)} vs ${STOCK[i]}`);
  }
  const n = { uuid: 'stock-a', age: 45, occupation: '사무원', family_type: '배우자와 거주' };
  assert.ok(stockOf(n, 6e6) > stockOf(n, 3e6));
  const a = monthOf(n, Date.UTC(2026, 6, 12)).stock;
  assert.ok(a > 0 && a === monthOf(n, Date.UTC(2026, 9, 12)).stock, 'savings do not jump between months');
  assert.equal(monthOf({ uuid: 'stock-b', age: 15, occupation: '학생', family_type: '부모와 동거' }, Date.UTC(2026, 6, 12)).stock, 0);
}
// 마음 모형(psyche.js)은 지갑과 같은 가구 소득을 본다. 부모 소득을 모르는 사람은 0 (연령대 중앙값)
{
  const { homeIncome, monthOf } = await import('../public/god/body.js'), { fromNpc } = await import('../public/npc/psyche.js');
  for (let i = 0; i < 200; i++) {
    const n = { uuid: 'hi' + i, age: 30 + i % 50, sex: i % 2 ? '여자' : '남자', occupation: i % 3 ? '사무원' : '무직', family_type: i % 4 ? '배우자와 거주' : '혼자 거주', district: '서울-마포구' };
    const m = monthOf(n, Date.UTC(2026, 6, 1)), h = fromNpc(n).inc;
    assert.ok(h > 0 && h === homeIncome(n) && h * 1e4 >= m.net + m.pen + (m.sp?.net || 0) - 1e4, 'household income ' + h);
  }
  assert.equal(homeIncome({ uuid: 'hi-k', age: 22, occupation: '학생', family_type: '혼자 거주' }), 0);
  assert.equal(homeIncome({ uuid: 'hi-p', age: 28, occupation: '사무원', family_type: '부모와 동거' }), 0);
}
// 배우자의 월급도 사람마다 다르고 평균은 그대로다. 166회차.
{
  const { spouseOf, familyOf } = await import('../public/god/body.js'), base = { age: 35, sex: '남자', occupation: '총무 사무원', family_type: '배우자와 거주', district: '마포구' };
  const t = Date.UTC(2026, 6, 1), nets = [];
  for (let i = 0; i < 3000; i++) { const n = { ...base, uuid: 'spp' + i }, s = spouseOf(n, familyOf(n), t); if (s.work) nets.push(s.net); assert.deepEqual(s, spouseOf(n, familyOf(n), t)); if (!s.work) assert.equal(s.net, 0); }
  const avg = nets.reduce((a, b) => a + b) / nets.length, one = [...Array(20)].map((_, i) => spouseOf({ ...base, name: 'k' + i }, familyOf(base), t)).find(s => s.work).net;
  assert.ok(new Set(nets).size > 200, 'spouses earn different pay'); assert.ok(Math.abs(avg / one - 1) < .06, 'mean kept ' + Math.round(avg) + ' ' + one);
}
// 맞벌이 부부의 몫은 남편에게 깃들든 아내에게 깃들든 같다: 내 성별의 고용률 x 배우자가 일할 확률 = 맞벌이 비율. 167회차.
{
  const { DUAL, EMP_SX, spouseOf } = await import('../public/god/body.js'), t = Date.UTC(2026, 6, 1);
  for (const age of [35, 45, 55]) {
    const dual = DUAL.find(d => age < d[0])[1], row = EMP_SX.find(d => age < d[0]), both = ['남자', '여자'].map((sex, j) => {
      let w = 0; for (let i = 0; i < 3000; i++) w += spouseOf({ uuid: 'bo' + i, age, sex, occupation: '사무원', family_type: '배우자와 거주', district: '마포구' }, undefined, t).work; return w / 3000 * row[j + 1]; });
    assert.ok(both.every(v => Math.abs(v - dual) < .03), 'couples both working at ' + age + ': ' + both.map(v => v.toFixed(3)) + ' against ' + dual);
  }
}
