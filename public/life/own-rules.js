// 내 캐릭터의 살림 규칙: 차와 집의 값, 할부, 하루에 나가는 돈, 서울살이 열 단계. DOM 없음, node로 시험한다 (tests/own-life.mjs).
//   화면과 저장은 own.js, 몸마다 따로 갖는 규칙은 docs/GOD-BODY.md.
// 값은 모두 추정이라고 화면에 밝힌다. 새 차 값은 2026년 12월에 같은 급 국산차의 2027년형 시작 가격을 만 원대에서 고른 것이다:
//   경차 1,555만, 준중형 세단 2,942만, 준중형 SUV 3,615만, 중형 SUV 3,963만, 대형 세단 4,833만, 전기 SUV 5,290만 원 (신차 견적 사이트 가격표).
//   1톤 탑차는 카고 2,207만 원에 탑 값을 더한 추정. 스쿠터, 픽업, 로드스터는 견줄 표가 없어 어림.
import { carCost, homeCost } from './upkeep.js';
export { homeCost };
/** id: [새 차 값, 취득세 갈래]. 여기에 없는 차(순찰차, 구급차, 택시, 버스, 항공기)는 개인에게 팔지 않는다 */
export const CARS = {
  scooter_125: [4.5e6, 'moto'], kcar_box: [15.5e6, 'kei'], sedan_c: [29.4e6, 'car'], suv_c: [36.1e6, 'car'], suv_mid: [39.6e6, 'car'], sedan_l: [48.3e6, 'car'],
  truck_1t: [27e6, 'truck'], suv_ev: [52.9e6, 'ev'], pickup_ev: [145e6, 'ev'], roadster_open: [120e6, 'ev'], roadster: [280e6, 'ev'],
};
// 취득세(비영업용): 승용 7 %, 화물 5 %, 125cc 이하 이륜차 2 %, 경차 4 %에서 75만 원까지 감면, 전기차 7 %에서 140만 원까지 감면
const TAX = { car: [.07, 0], truck: [.05, 0], moto: [.02, 0], kei: [.04, 75e4], ev: [.07, 140e4] };
// 남는 값의 비율: 준중형 세단 3년 50 ~ 60 %, 5년 약 40 %(2026년 중고차 시세 안내). 막 산 차와 7년 넘은 차는 추정
const KEEP = [[0, .88], [3, .55], [5, .4], [7, .3], [10, .2], [15, .08]];
export const USED_AGE = 7, DEALER = .92;        // 파는 중고차의 차령, 되팔 때 딜러가 쳐주는 비율 (추정)
export const LOAN = { down: .2, months: 36, rate: { new: .065, used: .099 }, jobs: 10 }; // 할부: 앞돈, 개월, 연이율(추정), 일한 횟수로 보는 소득 증빙
export const MONTH = 30, DAY_S = 2160;          // 한 달은 게임 30일. 게임 하루는 36분(시민으로 사는 시계 1시간 90초와 같다)
const cut = (v, u = 10) => Math.floor(v / u + 1e-6) * u, near = (v, u) => Math.round(v / u) * u;

export function residual(age) {
  for (let i = 1; i < KEEP.length; i++) { const [a, p] = KEEP[i - 1], [b, q] = KEEP[i]; if (age <= b) return p + (q - p) * (age - a) / (b - a); }
  return KEEP.at(-1)[1];
}
export const canBuy = id => Object.hasOwn(CARS, id);
/** 살 때의 값: { price 차값, tax 취득세, total, down 할부 앞돈(세금 포함), monthly 월 할부금 } */
export function carOffer(id, used) {
  const [base, kind] = CARS[id], price = used ? near(base * residual(USED_AGE), 1e5) : base, [r, off] = TAX[kind];
  const tax = cut(Math.max(0, price * r - off)), rate = LOAN.rate[used ? 'used' : 'new'] / 12, left = price - near(price * LOAN.down, 1e4);
  return { price, tax, total: price + tax, down: price - left + tax, loan: left, monthly: near(left * rate / (1 - (1 + rate) ** -LOAN.months), 100) };
}
export const ageOf = (car, day) => car.age + (day - car.at) / 365;
/** 지금 팔면 받는 돈과 남은 할부. net 이 0보다 작으면 그만큼 내야 팔 수 있다 */
export function sellOffer(car, day) {
  const price = near(CARS[car.id][0] * residual(ageOf(car, day)) * DEALER, 1e4), debt = car.loan ? debtOf(car.loan) : 0;
  return { price, debt, net: price - debt };
}
const debtOf = l => { const r = l.rate / 12, n = l.left / MONTH; return near(l.m * (1 - (1 + r) ** -n) / r, 100); };

// 서울 월세 (한 달, 원). 원룸: 33㎡ 이하 2026년 6월 평균, 보증금 1,000만 원에 64만 원(부동산 앱 집계).
//   아파트 84㎡: 보증금 1억 원에 270만 원(2026년 신규 계약). 59㎡: 같은 기사의 한 달 부담 238만 3천 원에서 보증금 1억 원의 연 5 % 몫을 뺀 값. 투룸은 추정
export const HOMES = { studio: { m2: 26, dep: 1e7, rent: 64e4 }, villa: { m2: 52, dep: 3e7, rent: 11e5 }, apt59: { m2: 59, dep: 1e8, rent: 197e4 }, apt84: { m2: 84, dep: 1e8, rent: 27e5 } };
export const RANK = { studio: 0, villa: 1, apt59: 2, apt84: 3 };
export const DEP_LOAN = { from: 2e7, big: 5e7, share: [.5, .8], rate: .04 }; // 보증금 대출: 2,000만 원부터 절반, 5,000만 원부터 80 %까지, 이자만 (추정)
/** 중개보수 상한: 환산보증금(보증금 + 월세 x 100, 5천만 원 아래면 x 70)의 0.5 %(20만), 0.4 %(30만), 0.3 % */
export function agentFee(dep, rent) {
  let v = dep + rent * 100; if (v < 5e7) v = dep + rent * 70;
  return cut(v < 5e7 ? Math.min(2e5, v * .005) : v < 1e8 ? Math.min(3e5, v * .004) : v * .003, 1000);
}
/** 이 지역(kr-life-economy REGIONS의 rentIdx, 서울 1, 강남권 1.45)의 집 한 채 */
export function homeOffer(type, rentIdx = 1) {
  const h = HOMES[type], k = rentIdx || 1, dep = Math.max(1e6, near(h.dep * k, 1e6)), rent = near(h.rent * k, 1e4);
  return { type, dep, rent, fee: agentFee(dep, rent) };
}
/** 이사할 때 드는 돈: 지금 집 보증금은 돌려받고, 큰 보증금은 일한 기록이 있으면 대출을 낀다. pay 가 0보다 작으면 남는 돈을 받는다 */
export function moveOffer(own, offer) {
  const back = own.home ? own.home.dep - (own.home.loan || 0) : 0;
  const loan = offer.dep >= DEP_LOAN.from && own.n.job >= LOAN.jobs ? near(Math.min(offer.dep * DEP_LOAN.share[+(offer.dep >= DEP_LOAN.big)], Math.max(0, offer.dep - back)), 1e4) : 0;
  return { ...offer, back, loan, interest: near(loan * DEP_LOAN.rate / 12, 100), pay: offer.dep - loan - back + offer.fee };
}

// ===== 저장 모양 =====
const N0 = () => ({ job: 0, help: 0, race: 0, km: 0, in: 0, gu: [] });
/** 내 캐릭터의 시작: 원룸 하나(보증금과 첫 달 월세는 냈다)와 오토바이 하나 */
export const fresh = () => ({ v: 1, day: 0, s: 0, due: 0, step: 0, cur: 'scooter_125', cars: [{ id: 'scooter_125', age: USED_AGE, at: 0 }],
  home: { type: 'studio', dep: HOMES.studio.dep, rent: HOMES.studio.rent, loan: 0, free: MONTH }, set: 0, n: N0() });
/** 이 판이 나오기 전부터 하던 사람: 몰던 세단과 계약한 집을 그대로 갖고 오토바이를 더 받는다. 집에는 월세를 받지 않는다 */
export function veteran({ home, jobs = 0 } = {}) {
  const o = fresh(); o.old = 1; o.cur = 'sedan_c'; o.cars.unshift({ id: 'sedan_c', age: USED_AGE, at: 0 }); o.n.job = jobs;
  if (home) { o.home = { type: null, dep: HOMES.studio.dep, rent: 0, loan: 0, free: 0 }; o.set = 1; }
  return o;
}
/** 시민의 몸이 처음 무언가를 살 때: 원래 살림(집, 주거비, 타던 세단)은 그 사람 것 그대로 */
export const citizen = () => ({ v: 1, cit: 1, day: 0, s: 0, due: 0, step: 0, cur: 'sedan_c', cars: [{ id: 'sedan_c', age: 5, at: 0 }], home: null, set: 1, n: N0() });
const num = v => Number.isFinite(v) && v >= 0;
/** 망가진 저장은 쓰지 않는다 */
export const valid = o => !!o && o.v === 1 && Array.isArray(o.cars) && o.cars.every(c => canBuy(c?.id) && num(c.age) && num(c.at) && num(c.km ?? 0)) && num(o.day) && num(o.due) && num(o.step) && !!o.n && Array.isArray(o.n.gu)
  && (o.home === null || num(o.home?.dep) && num(o.home.rent));

export const has = (o, id) => !!o.cars.find(c => c.id === id);
/** 차 한 대에 한 해 드는 돈 (upkeep.js carCost). used 를 주면 매장의 차, 아니면 가진 차 */
export const yearly = (id, age) => carCost(id, age, CARS[id][0] * residual(age));
/** 시민이 원래 타던 세단: 보험료와 세금은 그 집 살림(god/body.js monthOf)에서 이미 낸다 */
const theirs = (o, c) => !!o.cit && c.id === 'sedan_c' && c.at === 0 && c.age === 5;
/** 하루에 나갈 돈 (원): { rent 월세와 보증금 이자, home 관리비와 공과금, car 할부, keep 차의 보험, 세금, 정비 }. 한 해 치는 365일로, 한 달 치는 30일로 나눈다. at: homeCost 의 둘째 인자 */
export function daily(o, at) {
  const h = o.home, rent = h ? ((h.free > 0 ? 0 : h.rent) + (h.loan || 0) * DEP_LOAN.rate / 12) / MONTH : 0, u = h ? homeCost(h.type, at) : null;
  const keep = o.cars.reduce((a, c) => { if (theirs(o, c)) return a; const y = yearly(c.id, ageOf(c, o.day)); return a + (y.ins + y.tax + y.fix) / 365 + (c.km || 0) * y.km; }, 0);
  return { rent: near(rent, 10), home: u ? near((u.fee + u.util) / MONTH, 10) : 0, car: near(o.cars.reduce((a, c) => a + (c.loan?.m || 0), 0) / MONTH, 10), keep: near(keep, 10) };
}
/** 내 차로 달린 거리. 그날의 정비비에 들어간다 */
export function drove(o, id, km) { const c = o.cars.find(c => c.id === id); if (c) c.km = +((c.km || 0) + km).toFixed(3); }
/** 하루가 지났다. 지갑에서 낼 돈을 돌려주고, 모자란 몫은 밀린 돈(due)으로 남긴다 */
export function passDay(o, won, at) {
  const d = daily(o, at); o.day++;
  if (o.home?.free > 0) o.home.free--;
  for (const c of o.cars) if (c.loan && --c.loan.left <= 0) delete c.loan;
  for (const c of o.cars) delete c.km;
  o.due += d.rent + d.home + d.car + d.keep;
  const paid = Math.min(o.due, Math.max(0, Math.floor(won || 0))); o.due -= paid;
  return paid;
}
/** 못 사는 까닭: '' 이면 살 수 있다. poor 돈, due 밀린 돈, work 일한 기록, has 이미 있음 */
export function blockCar(o, id, used, loan, won) {
  if (has(o, id)) return 'has';
  if (o.due > 0) return 'due';
  if (loan && o.n.job < LOAN.jobs) return 'work';
  const f = carOffer(id, used); return won < (loan ? f.down : f.total) ? 'poor' : '';
}
export function buyCar(o, id, used, loan) {
  const f = carOffer(id, used), c = { id, age: used ? USED_AGE : 0, at: o.day };
  if (loan) c.loan = { m: f.monthly, left: LOAN.months * MONTH, rate: LOAN.rate[used ? 'used' : 'new'] };
  o.cars.push(c); o.cur = id; if (CARS[id][1] !== 'moto') o.n.car = 1;
  return loan ? f.down : f.total;
}
export function sellCar(o, id) {
  const i = o.cars.findIndex(c => c.id === id), f = sellOffer(o.cars[i], o.day);
  o.cars.splice(i, 1); if (o.cur === id) o.cur = o.cars[0]?.id || null;
  return f.net;
}
export const blockHome = (o, m, won) => o.due > 0 ? 'due' : won < m.pay ? 'poor' : '';
export function moveIn(o, m) { o.home = { type: m.type, dep: m.dep, rent: m.rent, loan: m.loan, free: 0 }; o.set = 1; return m.pay; }

// ===== 서울살이 열 단계: 화면에는 지금 할 하나만 보인다 =====
/** [이름, 할 일, 목표 수, 지금까지(o)] */
export const STEPS = [
  ['첫 벌이', '일 하나 마치기', 1, o => o.n.job],
  ['내 발', '내 오토바이로 3 km 달리기', 3, o => o.n.km],
  ['내 방', '우리 집에 들어가 보기', 1, o => o.n.in],
  ['이웃', '사람들의 소원이나 이야기 3번 돕기', 3, o => o.n.help],
  ['일하는 사람', '일 10번 마치기', 10, o => o.n.job],
  ['서울 구경', '서로 다른 동네 5곳(구, 시, 군) 가 보기', 5, o => o.n.gu.length],
  ['첫 차', '자동차 사기', 1, o => o.n.car || +o.cars.some(c => CARS[c.id][1] !== 'moto')],
  ['첫 완주', '레이싱 한 번 완주하기', 1, o => o.n.race],
  ['이사', '투룸으로 이사하기', 1, o => +(RANK[o.home?.type] >= 1)],
  ['아파트', '아파트로 이사하기', 1, o => +(RANK[o.home?.type] >= 2)],
];
export const STEP_XP = 150;
export const progress = (o, i = o.step) => { const s = STEPS[i]; return s ? { i, name: s[0], what: s[1], goal: s[2], at: Math.min(s[2], s[3](o)), of: STEPS.length } : null; };
/** 끝낸 단계를 넘긴다. 이번에 끝낸 단계 번호들 */
export function advance(o) { const out = []; while (o.step < STEPS.length && STEPS[o.step][3](o) >= STEPS[o.step][2]) out.push(o.step++); return out; }
