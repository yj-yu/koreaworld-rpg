// 신과 몸: 플레이어(신)의 것과 깃든 몸(시민 또는 나의 캐릭터)의 것을 나누는 저장소 (Vite 번들 밖 모듈)
//   신에게 남는 것: 권능, 레벨과 경험치, 성향 검사(Big Five), 인연(도와준 시민), 탐험 기록, 플레이 기록, 화면 설정.
//   몸에 붙는 것: 욕구, 기분, 생활 능력, 인생 목표, 일기, 지갑(돈), 연락처와 메시지, 집, 시민들이 기억하는 관계(호감, 대화), 말벗 기록.
//   몸 id: 'me' = 나의 캐릭터(시민에게 깃들지 않았을 때), 그 밖에는 시민 uuid.
//   다른 모듈과의 약속 (window 이벤트):
//     'koop:body-save' : 몸이 바뀌기 직전. 메모리 상태를 즉시 저장하고, 실패하면 preventDefault()로 전환을 멈춘다.
//     'koop:body' {id, prev, n, fresh, away, at} : 저장소를 새 몸 것으로 바꾼 뒤. 몸 상태를 localStorage 에서 다시 읽는다.
//   설계와 불변식: docs/GOD-BODY.md
import { PAY, PAY_SX, payBand, occPayK, ownWage, legalWage, WAGE_SD } from '../lib/kr-wage.js';
import { earns, UNEMPLOYED, STUDENT, SENIOR_JOB, SENIOR_JOB_PAY } from '../lib/kr-occupation.js';
import { PAY_DOM, isPayDay, daysSincePay, isBenefitDay, daysSinceBenefit } from '../lib/kr-holidays.js';
import { detectRegion, seasonalUtility, housingShareOf } from '../lib/kr-life-economy.js';
import { tenureOf, publicRent } from '../lib/tenure.js';
import { carTax } from '../lib/car-tax.js';
import { holdTax } from '../lib/holding-tax.js';
import { debtOf, monthInterest } from '../lib/household-debt.js';
import { savingsInterest } from '../lib/savings-interest.js';
import { tutoring, TUTOR_IN_SPEND } from '../lib/tutoring.js';
import { feeIn, FEE_IN_SPEND } from '../lib/college-fee.js';
import { renewIn, INS_IN_SPEND } from '../lib/car-insurance.js';
import { selfTax, MONTHS as TAX_MONTHS } from '../lib/self-tax.js';
import { netPay, takeHome, yearEnd, YEAR_END, hiSettle, holBonus, eitc, npOn, NP_AVG_MAN, workPension, oldPension, OLD_PEN_IDLE, OLD_PEN_NONE, propTax, resTax, childAllow, wageK, oldIncK, dispK } from '../lib/kr-paycheck.js';
import { CTC, childCredit, creditAsset } from '../lib/kr-paycheck.js';
import { creditMonth, creditsIn, halfYearly } from '../lib/credit-paydays.js';
import { STORE, selection, selectedBody } from './body-selection.js';
export { STORE, selectedBody };
export const ER_DEBT = 'seoulworld-rpg.er-debt.v1';
const validDebt = v => Number.isSafeInteger(v) && v >= 0;
// 몸에 붙는 저장 키: '*' 는 값 전체, 배열은 그 객체의 필드만 (나머지 필드는 신 것)
export const SCOPE = {
  'seoulworld-rpg.life.v1': '*',
  'seoulworld-rpg.phone.v1': ['ct', 'msgs', 'unread', 'home', 'num', 'fam'],
  'seoulworld.quests.v1': ['won'],
  // 깃들어 일한 시간의 임금(public/npc/life-pay.js)은 다음 월급날 실수령에서 먼저 받은 몫으로 뺀다 (두 번 받지 않게)
  'seoulworld-rpg.wage.v1': '*',
  // 가진 차, 집 계약, 할부, 서울살이 단계 (public/life/own.js)
  'seoulworld-rpg.own.v1': '*',
  'seoulworld-rpg.spend.v1': '*',
  'seoulworld-rpg.spend-month.v1': '*',
  'seoulworld-rpg.kpass.v1': '*',
  'seoulworld-rpg.lotto.v1': '*',
  'seoulsim.nim.key.mem': '*',
  'seoulsim.nim.key.citizen-memory': '*',
  'seoulsim.nim.key.seen': '*',
  'seoulworld-rpg.psy.v1': '*',
  // 시민이 기억하는 '내가 한 일'(태워다 줌, 말벗, 차로 침)과 동네 소문은 그 일을 한 몸의 것이다 (신이 다른 몸으로 가면 모른다)
  'seoulsim.nim.key.deed': '*',
  'seoulsim.nim.key.rep': '*',
  [ER_DEBT]: '*',
};
export const BUDGET = 600000; // 몸 저장 전체 글자 수 상한 (localStorage는 출처마다 약 500만 자. 넘으면 오래된 시민 몸부터 잊는다)
export const KEEP = 12; // 'me' 말고 기억해 두는 시민 몸 수 (오래된 몸은 다음에 깃들 때 새로 시작)
export const AWAY_H = 6; // 이만큼(실제 시간) 떠나 있던 시민 몸은 그동안 스스로 살았으므로 욕구를 다시 맞춘다

const js = s => { try { return s == null ? undefined : JSON.parse(s); } catch { return undefined; } };
const h32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
// 0 ~ 1 사이의 고정된 수. h32 는 이어지는 번호(sim:1, sim:2)에서 고르지 않아 분포를 뽑을 때는 한 번 더 섞는다
const unit = s => { let x = h32(s); x = Math.imul(x ^ x >>> 16, 0x85ebca6b); x = Math.imul(x ^ x >>> 13, 0xc2b2ae35); return ((x ^ x >>> 16) >>> 0) / 2 ** 32; };
/** 사람마다 고정된 표준정규 수 */
const normal = s => Math.sqrt(-2 * Math.log(1 - unit(s))) * Math.cos(2 * Math.PI * unit(s + '|2'));

/** 저장소(Storage 모양)에서 한 키의 몸 몫을 꺼낸다 */
function take(raw, sc) {
  const v = js(raw);
  if (sc === '*') return v;
  const o = {}; if (v && typeof v === 'object') for (const f of sc) if (v[f] !== undefined) o[f] = v[f];
  return o;
}
/** 한 키의 몸 몫을 저장소에 넣는다 (필드 범위면 신 몫 필드는 그대로 둔다) */
function put(ls, key, sc, d) {
  if (sc === '*') { if (d === undefined) ls.removeItem(key); else ls.setItem(key, JSON.stringify(d)); return; }
  const v = js(ls.getItem(key)); const o = v && typeof v === 'object' ? v : {};
  for (const f of sc) { if (d && d[f] !== undefined) o[f] = d[f]; else delete o[f]; }
  ls.setItem(key, JSON.stringify(o));
}

const record = v => v !== null && typeof v === 'object' && !Array.isArray(v);

// Both the offline adapter and the browser need to be able to unpack
// every field. An unknown field here would vanish when d becomes null.
export function bodyFieldsFit(data) {
  return record(data) && Object.entries(data).every(([key, value]) => {
    if (!Object.hasOwn(SCOPE, key)) return false;
    if (key === ER_DEBT) return validDebt(value);
    const scope = SCOPE[key];
    return scope === '*' || record(value) && Object.keys(value).every(field => scope.includes(field));
  });
}

function checkLiveBody(ls) {
  for (const key in SCOPE) {
    const raw = ls.getItem(key);
    if (raw == null) continue;
    const value = js(raw);
    if (value === undefined || key === ER_DEBT && !validDebt(value) || SCOPE[key] !== '*' && !record(value)) throw Error('Invalid live body record');
  }
}

// A missing index is a new player. Never write the read-only fallback
// over a damaged index, another schema or a duplicate active slot.
function writableIndex(raw, to) {
  const s = raw == null ? { v: 1, cur: 'me', by: {} } : js(raw);
  const actor = id => typeof id === 'string' && id.length > 0 && !(id in Object.prototype);
  if (!actor(to) || s?.v !== 1 || !actor(s.cur) || !record(s.by)) throw Error('Invalid body index');
  for (const [id, slot] of Object.entries(s.by)) {
    if (!actor(id) || !record(slot) || !Number.isSafeInteger(slot.t) || slot.t < 0 ||
        (id === s.cur ? slot.d !== null : !bodyFieldsFit(slot.d)))
      throw Error('Incompatible body slot');
  }
  return s;
}

export const load = ls => { const s = js(ls.getItem(STORE)); return s && typeof s === 'object' && s.by ? s : { v: 1, cur: 'me', by: {} }; };
export const cur = ls => load(ls).cur || 'me';

/**
 * 몸 바꾸기 (순수 로직, node 에서 시험): 지금 저장소의 몸 몫을 cur 몸 칸에 넣고, to 몸 칸(없으면 seed)을 저장소에 푼다.
 * 돌려주는 값: { prev, fresh: 처음 깃든 몸인지, away: 떠나 있던 시간(시간 단위) }
 */
export function swap(ls, to, seed, now = Date.now(), settle = null) {
  const s = writableIndex(ls.getItem(STORE), to), prev = s.cur;
  if (prev === to) return { prev, fresh: false, away: 0, same: true };
  const before = {}, out = {};
  for (const k in SCOPE) {
    before[k] = ls.getItem(k);
    out[k] = take(before[k], SCOPE[k]);
    if (k === ER_DEBT && before[k] != null && !validDebt(out[k])) throw Error('Invalid hospital balance');
  }
  s.by[prev] = { ...(s.by[prev] || {}), t: now, d: out };
  const slot = s.by[to], fresh = !slot?.d, away = slot?.t ? (now - slot.t) / 36e5 : 0;
  const d = fresh ? (to === 'me' ? {} : seed?.() || {}) : slot.d;
  if (d[ER_DEBT] !== undefined && !validDebt(d[ER_DEBT])) throw Error('Invalid hospital balance');
  const st = !fresh && away > 0 && settle ? settle(d, away) : null; // 떠나 있던 동안 그 몸이 스스로 산 몫 (지갑)
  s.by[to] = { ...(slot || {}), t: now, d: null }; // 지금 깃든 몸의 진짜 값은 저장소 키들에 있다 (두 곳에 두지 않는다)
  if (fresh) s.by[to].at = now;
  s.cur = to;
  // Keep the player and both sides of this switch, even for equal timestamps.
  const old = Object.keys(s.by).filter(k => k !== 'me' && k !== to && k !== prev)
    .sort((a, b) => (s.by[b].t || 0) - (s.by[a].t || 0));
  // An imported save can have a billing key only in a parked slot.
  // Preserve its scope even if that slot is about to be evicted.
  const billed = Object.values(s.by).some(slot => slot.d?.[ER_DEBT] !== undefined);
  const limit = prev === 'me' ? KEEP : KEEP - 1;
  while (old.length > limit) delete s.by[old.pop()];
  let txt = JSON.stringify(s);
  while (txt.length > BUDGET) {
    if (!old.length) throw Error('Body slot budget exceeded');
    delete s.by[old.pop()];
    txt = JSON.stringify(s);
  }
  // Storage는 키 하나의 쓰기만 보장한다. 몸 목록은 마지막에 확정하고, 실패하면
  // 이미 저장에 성공한 상태를 역순으로 되짚어 할당량 안에서 원문 그대로 복원한다.
  const written = [];
  try {
    for (const k in SCOPE) {
      // Keep a zero once billing exists, so evicting the last inactive
      // patient cannot downgrade a portable save.
      const emptyBill = k === ER_DEBT && d[k] === undefined && billed;
      put(ls, k, SCOPE[k], emptyBill ? 0 : d[k]);
      written.push(k);
    }
    ls.setItem(STORE, txt);
  } catch (error) {
    for (const k of written.reverse()) {
      if (before[k] == null) ls.removeItem(k);
      else ls.setItem(k, before[k]);
    }
    throw error;
  }
  return { prev, fresh, away, settle: st };
}

// ===== 처음 깃드는 시민 몸의 시작값 (그 사람의 실제 관계, 집, 지갑, 직업 능력) =====
// 연령대, 성별 평균 임금 표는 lib/kr-wage.js
export { PAY, PAY_SX, payBand };
const femOf = n => /여/.test(n?.sex || '') ? true : /남/.test(n?.sex || '') ? false : null;
// 직업에서 오는 생활 능력 (life.json skills: cook sing game fit charm know). 경험치 80 = 3레벨, 320 = 5레벨
const SKJ = [[/조리|요리|음식|제과|제빵|바리스타/, 'cook', 320], [/운동|체육|건설|배달|운전|택배|경비|청소|농|어업/, 'fit', 180], [/교사|교수|연구|강사|의사|약사|변호|회계|공학|개발|기술자/, 'know', 320],
  [/판매|영업|상담|서비스|미용|접객|안내/, 'charm', 180], [/가수|음악|연주|배우|방송/, 'sing', 320]];
export function skillsOf(n) {
  const sk = {}, o = n.occupation || '', age = +n.age || 35;
  for (const [re, k, xp] of SKJ) if (re.test(o)) sk[k] = Math.max(sk[k] || 0, xp);
  if (/대학|대학원|석사|박사/.test(n.education_level || '')) sk.know = Math.max(sk.know || 0, 80);
  if (age < 35) sk.game = Math.max(sk.game || 0, 80);
  if (age >= 50) sk.cook = Math.max(sk.cook || 0, 80); // 오래 살림한 사람 (추정)
  return sk;
}
/** 월 소득(만원, 추정): 일하는 사람은 연령대 평균 임금 x 사는 시도의 임금 비(kr-paycheck wageK), 소득 없는 사람은 용돈, 연금 수준 (walletOf 와 같은 기준) */
// 산업별 월평균 소득(만원): 국가데이터처 2024 임금근로일자리 소득(2026-02-23) 산업 대분류 평균, 전체 375. 시민 직업이 KSIC-16 짧은 이름
//   ('제조 사무' 같은 ko-personas 꼴)으로 시작하면 연령대 임금에 (산업 평균 / 375)를 곱한다(연령과 산업을 따로 곱하는 단순화, 추정).
//   기반산업은 농림어업 244, 광업 524, 전기가스 699, 수도하수 411이 섞인 묶음이라 수도하수 값으로 둠(추정)
export const IND_PAY = { 기반산업: 411, 제조: 488, 건설: 324, 도소매: 328, 운수: 355, 음식숙박: 188, 정보통신: 517, 금융: 777, 부동산: 299, 전문서비스: 447, 사업지원: 252, 공공행정: 430, 교육: 418, 보건복지: 276, 여가: 295, 개인서비스: 229 };
export const IND_ALL = 375;
// 농림어업 직업(ko-personas '기반산업 농림어업', 지방 시민 '농림어업 숙련 종사자')은 묶음 값 대신 같은 자료의 농림어업 평균 244
export const IND_AGRI = 244;
export const indPayK = n => { const o = String(n?.occupation || '').split(' '), k = o[0]; return k === '기반산업' && o[1] === '농림어업' || k === '농림어업' || FARM.test(o) ? IND_AGRI / IND_ALL : IND_PAY[k] ? IND_PAY[k] / IND_ALL : 1; };
// 직업의 비(lib/kr-wage.js occPayK). 업종을 아는 사람은 업종 비가 그 일을 이미 나타내고, 가게 사장은 임금이 아니라서 곱하지 않는다. 163회차
export const jobPayK = n => { const o = String(n?.occupation || ''); return SELF.test(o) || IND_PAY[o.split(' ')[0]] ? 1 : occPayK(o, +n.age || 35, femOf(n)); };
export const placeOf = n => n.district || n.districtShort || n.sido || n.anchors?.home?.label || '';
// 혼자 사는 일 없는 25~64세(연금 전)는 가족 용돈 대신 기초생활보장 생계급여 1인 가구 최대액(기준 중위소득 32 %; 2026 820,556원, 2027 875,533원,
//   보건복지부 중앙생활보장위원회). 소득, 재산이 없다고 보고 모두 받는다고 단순화(추정: 실제 수급은 신청과 재산 기준을 거침)
export const LIVELIHOOD = [['2026-01', 820556], ['2027-01', 875533]];
export const livelihoodAt = (t = Date.now()) => { const ym = new Date(t + 9 * 36e5).toISOString().slice(0, 7); return [...LIVELIHOOD].reverse().find(r => ym >= r[0])?.[1] ?? LIVELIHOOD[0][1]; };
// 공무원 보수 지급일: 매월 20일, 토요일, 공휴일이면 그 전날(공무원보수규정 20조). 시민 직업이 공공행정 업종(ko-personas '공공행정 …', 국방 행정 포함)이거나
//   이름에 공무원, 경찰, 소방이 들어가면 20일(kr-holidays benefitDay와 같은 날짜 규칙, 추정: 국공립 교원은 업종 '교육'에 사교육과 섞여 있어 뺌)
export const CIVIL = /^공공행정 |공무원|경찰|소방/;
// 자영업자(가게 사장 등): 연말정산(근로소득), 직장 건강보험료 정산, 회사 명절 상여는 임금 근로자만의 일이라 받지 않는다.
//   자영업자는 5월 종합소득세 신고와 11월 중간예납으로 세금을 낸다(lib/self-tax.js)
// 농림어업 직업(ko-personas '기반산업 농림어업')도 대부분 자기 농사를 짓는 비임금 근로자라 같이 본다: 2025 상반기 지역별고용조사
//   농림어업 취업자 약 1,420천 명 중 임금근로자 90천 명(6 %). 6 % 임금 근로자는 넣지 않음(단순화)
export const FARM = /농림어업|재배원|사육자/;
export const SELF = /사장|자영업|개인사업|농림어업|재배원|사육자/;
// 급여 계산 대상: 어르신 일자리(공익활동) 수당은 근로소득이 아니라 활동 수당이다. 노후 소득과 수당 모두 보험료, 세금, 연말정산, 명절 상여, 근로장려금을 거치지 않는다 (단순화)
const payroll = n => earns(n) && n?.occupation !== SENIOR_JOB;
const wageJob = n => payroll(n) && !SELF.test(n?.occupation || '');
/** 20일에 돈이 들어오는 시민(생계급여 또는 공무원) */
export const pays20 = (n, t = Date.now()) => onLivelihood(n, t) || (earns(n) && CIVIL.test(n?.occupation || ''));
export const onLivelihood = (n, t = Date.now()) => { const age = +n.age || 35; return !n.sim?.wageMan && UNEMPLOYED.test(n.occupation || '') && /혼자/.test(n.family_type || '') && age >= 25 && age < 65 && !npOn(age, t); };
// 주거급여(국토교통부, 기준 중위소득 48 % 이하): 생계급여 받는 사람이 월세면 그 급지 1인 기준임대료를 더 받음(월세가 기준임대료 이상이라고 단순화, 추정).
//   급지: 1 서울, 2 경기, 인천, 3 광역시, 세종, 수도권 밖 특례시(창원), 4 그 밖. 1인 기준임대료 2026 36.9만, 30만, 24.7만, 21.2만, 2027 38.1만, 31.3만, 25.9만, 23.4만 원
export const HOUSING_BEN = [['2026-01', [369000, 300000, 247000, 212000]], ['2027-01', [381000, 313000, 259000, 234000]]];
export const rentTier = (regId, place = '') => /^(seoul|gangnam)$/.test(regId) ? 1 : /^(gyeonggi|incheon)$/.test(regId) ? 2 : /^(busan|daegu|daejeon|gwangju|ulsan|sejong)$/.test(regId) || /창원/.test(place) ? 3 : 4;
export const housingBenAt = (tier, t = Date.now()) => { const ym = new Date(t + 9 * 36e5).toISOString().slice(0, 7); return ([...HOUSING_BEN].reverse().find(r => ym >= r[0]) ?? HOUSING_BEN[0])[1][tier - 1]; };
// 19세 아래 학생은 부모가 생활비를 내고 본인 몫은 용돈만(만원): 초등 저학년(10세 아래) 2, 고학년 3.4, 중학생 4.7, 고등학생 8.5
//   (에듀핀테크 '퍼핀' 부모 송금 분석, 디지털타임스 2023-04-27; 대학내일20대연구소 2025 14~18세 조사는 스스로 번 돈까지 합쳐 남 23만, 여 13.7만이라 안 씀).
//   6세 아래도 저학년 값으로 둠(단순화, 추정)
export const KID_ALLOW = [[10, 2], [13, 3.4], [16, 4.7], [19, 8.5]];
// 19~24세 일 없는 시민(대개 대학생)은 한 달 용돈 51만 원(알바몬 2024-04 대학생 1,181명 조사 평균). 예전 값 40은 어림이었음
export const STUDENT_ALLOW = 51;
// 부모와 같이 사는 용돈 생활자는 집세를 내지 않음(가구 주거비는 부모 몫, 단순화)
const withParents = n => /부모|어머니|아버지/.test(n?.family_type || '');
export function payOf(n, t = Date.now()) {
  const age = +n.age || 35;
  if (n.sim?.wageMan) return SELF.test(n.occupation || '') ? n.sim.wageMan : legalWage(n.sim.wageMan, t); /* 지난해에 만난 직장인도 새해 최저임금은 받는다 */
  if (n.occupation === SENIOR_JOB) return oldIncome(n) + SENIOR_JOB_PAY; /* 어르신 일자리: 노후 소득에 공익활동 수당을 더함 (추정) */
  if (earns(n)) {
    const m = payBand(age, femOf(n)) * wageK(detectRegion(placeOf(n)).id) * indPayK(n) * jobPayK(n);
    return Math.round(n.uuid && !SELF.test(n.occupation || '') ? ownWage(m, normal(n.uuid + '|p9'), undefined, t) : m); /* 같은 일을 해도 회사와 경력에 따라 다르다. 'p9' 는 예순 사람만 뽑아도 통계의 구간에 가까운 자리 (추정) */
  }
  const fam = () => dispK(detectRegion(placeOf(n)).id); /* 가족이 주는 돈은 시도 가계소득 비(kr-paycheck dispK) */
  if (age < 19) return Math.round(KID_ALLOW.find(k => age < k[0])[1] * fam() * 10) / 10;
  if (age < 25 || age < 30 && STUDENT.test(n.occupation || '')) return Math.round(STUDENT_ALLOW * fam()); /* 거리의 대학생은 26세까지 있다 */
  if (age >= 65) return oldIncome(n);
  if (npOn(age, t)) return NP_AVG_MAN;
  if (!onLivelihood(n, t)) return Math.round(60 * fam());
  const place = placeOf(n);
  const rid = detectRegion(place).id, rent = tenureOf(n, rid) === '월세' ? housingBenAt(rentTier(rid, place), t) : 0; /* 점유 형태는 lib/tenure.js(시도, 거처 종류) */
  return Math.round((livelihoodAt(t) + rent) / 1e3) / 10;
}
// 일하지 않는 65세 이상의 생활비 원천(2025 인구주택총조사 표본, 표 21 60세 이상 행에서 본인 일 24.3 % 뺀 나머지 비중):
//   공적연금 10.0, 국가, 지방정부 보조 11.5, 자녀, 부모 도움 6.9, 금융자산, 실물자산 4.8 + 기타(개인연금) 1.6, 배우자 일 8.0, 복합수단 32.9.
//   복합수단은 대개 연금이 끼므로 연금 몫에 넣음(추정). 금액은 payOf 그대로(원천별 금액 자료 없음), 폰 입금 문자 보낸 이만 바뀐다.
export const OLD_SRC = [['pen', 42.9], ['gov', 11.5], ['kid', 6.9], ['asset', 6.4], ['sp', 8.0]];
const noSpouse = n => /^(미혼|사별|이혼)$/.test(n?.marital_status);
const OLD_OTHER = OLD_SRC.filter(([k]) => k !== 'sp');
function drawSource(seed, sources) {
  let u = h32(seed) / 2 ** 32 * sources.reduce((a, b) => a + b[1], 0);
  for (const [k, w] of sources) { if ((u -= w) < 0) return k; }
  return 'pen';
}
export function oldSrc(n) {
  const id = n?.uuid || n?.name || '', src = drawSource('osrc' + id, OLD_SRC);
  // 동거 여부와 송금은 별개다. 배우자가 없는데 배우자가 뽑힌 경우만 나머지 비중으로 다시 고른다.
  return src === 'sp' && noSpouse(n) ? drawSource('osrc-alt' + id, OLD_OTHER) : src;
}
// 일하지 않는 65세 이상의 월 소득(만원): 평균은 예전과 같은 120 x 시도 비(연금 말고 사적이전, 재산소득 몫만, kr-paycheck oldIncK)이고, 그 가운데 연금 몫은
//   사람마다 다르다(2024년 연금통계의 금액 구간, 추정). 연금을 받지 않는 8.8% 는 생활비 원천(oldSrc)이 연금이나 정부 보조가 아닌 사람 가운데서 고른다. 150회차
const NO_PEN_SRC = OLD_PEN_NONE / (OLD_SRC.reduce((a, [k, w]) => a + (k === 'pen' || k === 'gov' ? 0 : w), 0) / OLD_SRC.reduce((a, r) => a + r[1], 0));
export const oldPensionOf = n => { const id = n?.uuid || n?.name, src = oldSrc(n); if (!id) return (1 - OLD_PEN_NONE) * OLD_PEN_IDLE / 1e4; /* 누구인지 모르면 평균 */ return src !== 'pen' && src !== 'gov' && unit('nopen' + id) < NO_PEN_SRC ? 0 : oldPension(unit('pamt' + id), OLD_PEN_IDLE) / 1e4; };
export const oldIncome = n => Math.round(120 * oldIncK(detectRegion(placeOf(n)).id) - (1 - OLD_PEN_NONE) * OLD_PEN_IDLE / 1e4 + oldPensionOf(n));
// ===== 지갑: 월급날과 고정 지출 (단순화, 추정) =====
// 2024 가계동향: 가구 월평균 소비지출 289만원, 평균소비성향 약 69% (2024 4분기 69.0%). 실수령은 lib/kr-paycheck.js netPay
// (4대 보험과 간이세액표 소득세, 그 날 요율). TAKE는 예전 평균 어림(0.85), 다른 모듈 호환용
// 월급날은 lib/kr-holidays.js payDay: 25일, 쉬는 날이면 그 전 평일 (PAYDAY는 기준일)
export const PAYDAY = PAY_DOM, APC = 0.69, HOUSING = 0.13, TAKE = 0.85; // 월급날(흔한 날, 추정), 소비성향, 생활비 중 주거비 몫(매달 1일 자동이체, 추정)
const kd = t => { const d = new Date(t + 9 * 36e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() }; };
// 가구 소비지출(만원/월): 2023 전체 가구 279.2, 1인 가구 163 (통계청 '2024 통계로 보는 1인 가구'), 평균 가구원 2.3명으로
//   가구원 수 탄력성 0.65를 맞추고 2024 전체 가구 289만원으로 올린다. hhSpend(1) 약 169만원, hhSpend(4) 약 415만원
export const hhSpend = fz => 289 * (Math.max(1, fz) / 2.3) ** 0.65 * 1e4;
// 맞벌이: 유배우 가구 중 맞벌이 비율(국가데이터처 지역별고용조사, 가구주 연령). 2025 하반기(2026-06-18 발표): 30대 63.3, 40대 61.3, 60세 이상 32.2, 전체 48.6%.
//   50대는 2025 값이 기사에 없어 2024 하반기 58.0%, 29세 이하는 발표 기사에 없어 추정(50%). 140회차에 2024 값(61.5, 59.2, 60세 이상 추정 33)에서 갱신
// 맞벌이 비율은 부부 가운데 둘 다 일하는 몫이다. 내가 일할 때 배우자도 일할 확률은 이것을 내 성별의 고용률로 나눈 값이라, 아내에게 깃들면 남편은 거의 일하고
//   남편에게 깃들면 아내는 셋에 둘쯤 일한다. 전에는 두 쪽 모두 맞벌이 비율을 그대로 써서 일하는 아내의 셋에 하나는 남편이 놀았다. 167회차.
//   고용률은 경제활동인구조사 2025년 11월(30대, 40대, 50대, 60세 이상, 남과 여). 혼인한 사람만의 값이 아니고, 20대는 추정
export const EMP_SX = [[30, .9, .65], [40, .870, .740], [50, .912, .698], [60, .874, .686], [999, .568, .404]];
// 60 ~ 79세이고 일하지 않는 사람의 배우자가 일할 확률: 같은 값에서 (배우자 성별의 고용률 - 맞벌이) / (1 - 내 성별의 고용률). 80세 이상은 발표 값이 없어 추정
export const SP_IDLE = { m: .19, f: .41 }, SP_OLD80 = 0.1;
export const DUAL = [[30, 0.50], [40, 0.633], [50, 0.613], [60, 0.58], [999, 0.322]];
/** 배우자 (추정): 일하는지(시민마다 고정된 운으로 DUAL 확률), 일하면 다른 성별의 같은 연령대 평균 임금(PAY_SX), 성별을 모르면 평균의 0.8 (가구 안 둘째 소득, 단순화) */
export function spouseOf(n, fam = familyOf(n), t = Date.now()) {
  if (!fam.some(f => f.k === 'sp')) return null;
  const age = +n.age || 35, fem = femOf(n), row = EMP_SX.find(d => age < d[0]), p = DUAL.find(d => age < d[0])[1] / (fem == null ? (row[1] + row[2]) / 2 : row[fem ? 2 : 1]), me = payroll(n); /* 어르신 일자리 활동비는 가구의 벌이가 아니다: 배우자 벌이는 일자리가 없을 때와 같다 */
  /* 내가 일하지 않으면 배우자는 거의 일한다(외벌이 가구의 벌이), 내가 일하면 맞벌이 확률 */
  /* 은퇴한 부부가 있도록, 일하지 않는 60세 이상의 배우자는 SP_IDLE 만큼만 일한다 (139, 167회차).
     일하지 않는 65세 이상 배우자는 이 몸이 일하지 않을 때와 같은 노후 소득(oldIncome)을 자기 몫으로 받는다. 전에는 노령연금 평균 70만원만 받아, 같은 부부라도 누구에게 깃드는지에 따라 벌이가 뒤바뀌었다. 158회차 */
  const u = (h32('dual' + (n.uuid || n.name || age)) % 1000) / 1000, work = me ? u < p : age >= 60 ? u < (age >= 80 ? SP_OLD80 : fem == null ? (SP_IDLE.m + SP_IDLE.f) / 2 : SP_IDLE[fem ? 'f' : 'm']) : true;
  if (!work && age >= 65) return { work, net: oldIncome({ ...n, uuid: 'sp:' + (n.uuid || n.name || ''), occupation: '' }) * 1e4 };
  if (!work) return { work, net: 0 };
  const m = (femOf(n) == null ? PAY.find(q => age < q[0])[1] * (me ? 0.8 : 1) : payBand(age, !femOf(n))) * wageK(detectRegion(placeOf(n)).id); /* 같은 시도 임금 비 */
  /* 직업을 모르는 배우자도 사람마다 월급이 다르다. 폭은 직업까지 퍼진 거리 직장인의 것(WAGE_SD) */
  return { work, net: netPay((n.uuid ? ownWage(m, normal('sp:' + n.uuid), WAGE_SD, t) : m) * 1e4, t, age) };
}
/** 이 몸이 생활비를 대는 몫 (추정): 혼자면 다, 부모와 사는 젊은 사람은 조금,
 *  배우자가 있으면 두 사람 벌이의 비율로 (외벌이면 버는 사람이 거의 다, 벌지 않는 쪽은 용돈만큼) */
export function shareOf(n, fam = familyOf(n), net, t = Date.now(), sp = spouseOf(n, fam, t)) {
  const ks = fam.map(f => f.k), age = +n.age || 35;
  if (!ks.length) return 1;
  if ((ks.includes('mo') || ks.includes('fa')) && age < 40) return 0.25;
  if (ks.includes('sp')) {
    const m = net ?? (payroll(n) ? takeHome(payOf(n, t) * 1e4, t, n.age, SELF.test(n.occupation || '')).net : payOf(n, t) * 1e4);
    return Math.min(0.95, Math.max(0.1, m / (m + (sp?.net || 0))));
  }
  return 0.85;
}
// 게임에서 시민으로 자정을 넘길 때. 현재 잔액을 넘지 않고 100원 단위로 반올림한다.
export function dailyHousing(n, won, now = Date.now()) {
  if (!(Number.isFinite(won) && won > 0)) return 0;
  const mo = monthOf(n, now);
  return Math.min(Math.round(mo.C * mo.housingShare / 30 / 100) * 100, won);
}

/** 자영업자의 종합소득세(lib/self-tax.js). 직장인은 월급에서 이미 떼었으므로 0. self: 'shop' | 'farm' | '' */
function incomeTaxOf(n, fam, sp, gross, pc, month) {
  const o = n.occupation || '';
  if (!pc || !SELF.test(o)) return { set: 0, pay: 0, self: '' };
  const farm = FARM.test(o), people = 1 + (sp && !sp.net ? 1 : 0) + (childAgeOf(n, fam) >= 0 ? 1 : 0);
  return { ...selfTax({ gross, pension: pc.np, health: pc.ins - pc.np, people, exempt: farm, month }), self: farm ? 'farm' : 'shop' };
}
/** 한 달 돈의 흐름(원, 모형 추정): 실수령, 이 몸이 쓰는 생활비(지역 물가, 계절 광열비 반영), 저축. 배우자 벌이(sp)도 함께 */
// 생활비는 소득을 따라가지만 덜 가파르고(소득 1% 에 0.6%), 달마다 다르다. 그래서 버는 돈보다 많이 쓰는 달이 있다. 152회차.
//   2026년 3분기 가계동향조사(국가데이터처): 소비지출 / 처분가능소득 70.4%, 적자 가구 24.0%(소득 하위 20% 는 56.6%). 하위 20% 의 소비성향 132%, 상위 20% 59%.
//   세 값은 서울 거리 시민으로 재어 고른 추정: SPEND_EL 소득 탄력성, SPEND_REF 평균 가구(2.3명)가 hhSpend 만큼 쓰는 소득(만원), SPEND_SD 달마다 다른 정도
export const SPEND_EL = .55, SPEND_REF = 460, SPEND_SD = .4, SPEND_MAX = 2;
/** 가구 소득(원)에 따른 생활비 배율 */
export const spendRate = (income, size) => (Math.max(0, income) / (SPEND_REF * 1e4 * (Math.max(1, size) / 2.3) ** .65)) ** SPEND_EL;
// 월급날부터 다음 월급날까지 같은 달로 본다 (생활비를 월급날에 그만큼 떼어 두므로, 휴일로 당겨지는 며칠까지 넉넉히)
const spendCycle = (n, t) => { const k = kd(t - (pays20(n, t) ? 16 : 21) * 864e5); return k.y * 12 + k.m; };
const spendLuck = (n, cycle) => { const s = 'sp' + (n.uuid || n.name || '') + ':' + cycle, z = Math.sqrt(-2 * Math.log(1 - unit(s))) * Math.cos(2 * Math.PI * unit(s + 'b')); return Math.exp(SPEND_SD * Math.max(-2.5, Math.min(2.5, z)) - SPEND_SD * SPEND_SD / 2); };
// 가구가 모아 둔 돈(저축액, 만원). 전월세 보증금과 집값은 뺀 값이다. 157회차
//   2026년 가계금융복지조사(2026년 3월 말, 가구주 나이별 평균): 29세 이하 3,913, 30대 7,715, 40대 12,028, 전체 11,044
//   50대와 60세 이상은 기사에 없어 평균 자산과 실물자산 비중에서 어림한 추정. STOCK_INC 는 같은 조사의 나이별 가구소득(연, 세전)
//   같은 나이 안의 차이는 추정: 소득 탄력성 STOCK_EL, 로그 표준편차 STOCK_SD (조사의 순자산 평균 / 중앙값 2.05배에서 어림)
export const STOCK = [3913, 7715, 12028, 14350, 10260], STOCK_INC = [4715, 7437, 9619, 9852, 5866], STOCK_EL = .7, STOCK_SD = 1.05;
const STOCK_NET = .7; /* 모형의 실수령을 조사의 세전 가구소득에 맞추는 비율 (서울 거리 시민으로 재어 고른 추정. 모형에는 이자, 임대, 자녀가 주는 돈이 없다) */
/** 같은 나이 가구 평균에 대한 소득의 비. income 은 가구의 한 달 실수령(원) */
const incomeRel = (n, income) => income * 12 / 1e4 / (STOCK_INC[stockRow(n)] * STOCK_NET);
const stockRow = n => Math.max(0, Math.min(4, Math.floor((+n.age || 35) / 10) - 2));
/** 가구가 모아 둔 돈(원, 추정). income 은 가구의 한 달 실수령(원) */
export function stockOf(n, income) {
  const i = stockRow(n), s = 'st' + (n.uuid || n.name || '');
  const z = Math.sqrt(-2 * Math.log(1 - unit(s))) * Math.cos(2 * Math.PI * unit(s + 'b'));
  const r = Math.max(.05, incomeRel(n, income)) ** STOCK_EL;
  return Math.round(STOCK[i] * r * Math.exp(STOCK_SD * Math.max(-2.5, Math.min(2.5, z)) - STOCK_SD * STOCK_SD / 2)) * 1e4;
}
export function monthOf(n, now = null) {
  const t = now ?? Date.now();
  const job = payroll(n), gross = payOf(n, t) * 1e4, pc = job ? takeHome(gross, t, n.age, SELF.test(n.occupation || '')) : null /* 자영업자는 지역가입자 보험료 */, net = pc ? pc.net : gross;
  const fam = familyOf(n), sp = spouseOf(n, fam, t), it = incomeTaxOf(n, fam, sp, gross, pc, now != null ? kd(now).m + 1 : 0); /* it.set: 자영업자가 5월과 11월에 낼 소득세로 떼어 두는 몫. 쓸 수 있는 돈으로 치지 않는다 */
  const reg = detectRegion(placeOf(n));
  const month = now != null ? kd(now).m + 1 : 0;
  const util = month ? seasonalUtility(month, reg.id, fam.length + 1) : { extraWon: 0, season: 'mild', label: '' };
  const pen = job ? workPension(n.age, unit('wpen' + (n.uuid || n.name || ''))) : 0; /* 일하는 60세 이상의 연금: 월급이 아니라 따로 들어오고 보험료, 세금, 장려금 계산에 넣지 않음 (단순화) */
  const share = shareOf(n, fam, net - it.set + pen, t, sp);
  const rawC = (hhSpend(fam.length + 1) * reg.costIdx + util.extraWon) * share;
  const tn = tenureOf(n, reg.id); /* 자가, 전세, 월세, 무상 (시도와 거처 종류로 고정, 추정) */
  const hs = !job && ((+n.age || 35) < 19 || ((+n.age || 35) < 25 && withParents(n))) ? 0 : housingShareOf(reg, tn, publicRent(n, reg.id, tn)); /* 공공임대는 시세보다 싸게(lib/tenure.js PUBLIC_SIDO) */ /* 용돈 받는 아이, 부모와 사는 학생은 주거비를 내지 않음 */
  // 부모와 살거나 용돈, 생계급여로 지내는 몸은 받은 돈 안에서 쓴다. 그 밖은 가구 소득을 따라 쓰고, 모자라는 달은 모아 둔 돈(stockOf)에서. 다달이 줄고 느는 것은 세지 않는 단순화
  const kept = (+n.age || 35) < 25 && !job || (+n.age || 35) < 40 && withParents(n) || onLivelihood(n, t), inc = net - it.set + pen;
  const usual = kept ? Math.min(inc * (job ? APC : 0.95), rawC) : (rawC - util.extraWon * share) * spendRate(inc + (sp?.net || 0), fam.length + 1), rent = Math.min(usual * hs, inc);
  // 자녀의 사교육비(lib/tutoring.js): 평균 가구의 소비지출에 이미 든 몫을 자녀가 있는 집에서 덜고, 학원에 다니는 아이가 있는 집에 그 집의 값을 더한다. 자녀가 있는 집 전체의 평균은 그대로다
  const kids = !kept && fam.some(f => f.k === 'ch'), homeGross = gross + pen + (sp ? sp.net / (sp.work ? .9 : 1) : 0); /* 배우자 세전은 실수령 / 0.9 어림 */
  const tu = kids ? tutoring(childAgeOf(n, fam), homeGross, reg.id, n.uuid || n.name || '') * share : 0, usualRest = usual * (1 - hs) - (kids ? usual * (TUTOR_IN_SPEND + FEE_IN_SPEND) : 0) - (!kept && share >= .5 ? usual * INS_IN_SPEND : 0);
  const C = kept ? usual : Math.min(inc * SPEND_MAX, rent + tu + usualRest * (now != null ? spendLuck(n, spendCycle(n, t)) : 1) + util.extraWon * share); /* 집세와 학원비는 달마다 같고, 나머지와 난방비가 달마다 다르다 */
  const housingShare = kept ? hs : C > 0 ? rent / C : 0;
  // 2월이면 이번 달 월급날 연말정산(환급 +, 추가 납부 -, 해마다 다른 운). 일하는 사람만
  const wj = wageJob(n); /* 자영업자 빼고 */
  const ye = wj && month === YEAR_END.m ? yearEnd(gross, (n.uuid || n.name || '') + ':' + kd(now).y) : 0;
  // 건강보험료 연말정산(kr-paycheck hiSettle): 4월 환급, 또는 4월부터 열 달 나눠 추가 납부. 일하는 사람만
  const hi = wj && month ? hiSettle(gross, n.uuid || n.name || '', kd(now).y, month) : 0;
  // 8월(월급만 있는 가구는 거의 12월과 6월, lib/credit-paydays.js) 월급날에 근로장려금(kr-paycheck eitc): 배우자도 18세 미만 자녀도 없으면 단독, 배우자가 일하지 않거나 한부모면 홑벌이, 둘 다 일하면 맞벌이(배우자 세전은 실수령 / 0.9 어림, 추정)
  //   자녀가 있으면 자녀장려금(childCredit)도 함께. 이때는 재산 요건(creditAsset)을 두 장려금에 같이 본다
  const { ei, cc } = creditsIn(month, creditsOf(n, gross, sp, job && creditMonth(month), childAgeOf(n, fam), tn), halfYearly(wageJob(n), n.uuid || n.name || ''));
  // 설날, 추석 앞 월급날이면 회사에 따라 명절 상여(kr-paycheck holBonus, 추정)
  const hb = wj && month ? holBonus(gross, n.uuid || n.name || '', kd(now).y, month, CIVIL.test(n.occupation || '')) : { won: 0, kind: '' }; /* 공무원은 명절휴가비 */
  // 빌린 돈의 이자(lib/household-debt.js): 가구 살림을 맡은 사람이 달마다 저축에서 낸다
  const home = inc + (sp?.net || 0), debt = share >= .5 && !kept ? debtOf({ age: n.age, tenure: tn, regionId: reg.id, rel: incomeRel(n, home), seed: n.uuid || n.name || '' }) : 0;
  // 자녀의 대학 등록금(lib/college-fee.js): 2월과 8월에 한 학기치를 저축에서 낸다. 생활비에 이미 든 몫은 위에서 덜었다
  const col = month && share >= .5 && kids ? feeIn(month, kidAge(n), homeGross, fam.length + 1, n.uuid || n.name || '') : null;
  // 자동차보험(lib/car-insurance.js): 차가 있는 집이 한 해에 한 번, 저마다 다른 달에 저축에서 낸다. 생활비에 이미 든 몫은 차가 없는 집에서도 덜었다
  const owns = /^local:/.test(n.uuid || ''); /* 내 이름으로 만든 시민은 가진 차의 세금과 보험료를 날마다 낸다 (public/life/own.js) */
  const car = month && share >= .5 && !kept && !owns ? renewIn(reg.id, +n.age || 35, n.uuid || n.name || '', kd(now).y, month) : null;
  // 모아 둔 돈의 이자(lib/savings-interest.js)도 같은 사람의 저축에 쌓인다
  const stock = kept ? 0 : stockOf(n, home);
  return { net, pen, C, tu, save: net + pen - C, debt, li: -monthInterest(debt, home) || 0, si: share >= .5 ? savingsInterest(stock) : 0, stock, sp, region: reg.label, costIdx: reg.costIdx, housingShare, util, gross: pc ? gross : 0, ins: pc?.ins || 0, tax: pc?.tax || 0, ye, hi, hb: hb.won, hbKind: hb.kind, ei, cc, np: !job && npOn(n.age, t), pt: month && share >= .5 ? propTax(tn, reg.rentIdx, n.uuid || n.name || '', month) : 0, rt: month ? resTax(reg.id, month, share >= .5) : 0, ct: month && share >= .5 && !kept && !owns ? carTax(reg.id, n.uuid || n.name || '', kd(now).y, month) : 0 /* 자동차세: 부모와 살거나 용돈, 생계급여로 지내는 몸은 차가 없다고 봄 */, jt: month && share >= .5 && !kept ? holdTax(tn, reg.id, n.uuid || n.name || '', month) : 0 /* 종합부동산세: 생활비가 아니라 저축에서 */, tf: -(col?.pay ?? 0) || 0, tfAid: col?.aid ?? 0, ic: -(car?.pay ?? 0) || 0, it: -it.pay || 0, itPre: month === TAX_MONTHS.prepay, self: it.self, icFee: car?.fee ?? 0, icBack: car?.back ?? 0, rentIdx: reg.rentIdx, regId: reg.id, head: share >= .5, ca: now != null ? caOf(n, fam, reg.id, now) : 0, tenure: tn, pub: publicRent(n, reg.id, tn) }; /* 재산세는 가구 살림을 맡은 사람(head)만 */
}
/** 가구의 한 달 소득(만원, 세전 어림): 마음 모형(npc/psyche.js)이 지갑과 같은 소득을 보게 한다. 부모와 살거나 용돈으로 지내면 부모 소득을 모르므로 0.
 *  마음의 바탕값은 날마다 바뀌지 않고 시작 화면 카드(public/who)에도 구워 두므로, 요율은 정해 둔 날(MIND_T)의 것을 쓴다. 161회차 */
const MIND_T = Date.UTC(2026, 6, 1);
export function homeIncome(n) {
  const age = +n.age || 35, ks = familyOf(n).map(f => f.k);
  if (age < 25 && !payroll(n) || age < 40 && (ks.includes('mo') || ks.includes('fa'))) return 0;
  const m = monthOf(n, MIND_T), sp = m.sp ? m.sp.net / (m.sp.work ? .9 : 1) : 0; /* 배우자 세전은 실수령 / 0.9 어림 (creditsOf와 같음) */
  return Math.round(((m.gross || m.net) + m.pen + sp) / 1e4);
}
// 자녀(familyOf 'ch', 한 명으로 단순화) 나이 어림: 부모 나이에서 그 해의 평균 출산 연령(출생통계: 어머니 1995년 27.9세, 2024년 33.7세, 아버지 31.1세, 36.1세. 사이는 직선, 25세 아래로는 내리지 않음)을
//   빼고 앞뒤 3살(추정). 지갑(아동수당)과 집에 있는 아이(famPerson)가 같은 값을 쓴다. 156회차
const BIRTH_AGE = { mo: [27.9, 33.7], fa: [31.1, 36.1] }, BIRTH_Y = [1995, 2024], NOW_Y = 2026;
export function kidAge(n) {
  const age = +n.age || 35, f = femOf(n), rows = f == null ? [BIRTH_AGE.mo, BIRTH_AGE.fa] : [f ? BIRTH_AGE.mo : BIRTH_AGE.fa], u = unit('kid' + (n.uuid || n.name || ''));
  const mid = rows.reduce((s, [a, b]) => { const k = (b - a) / (BIRTH_Y[1] - BIRTH_Y[0]); return s + (age - a - k * (NOW_Y - BIRTH_Y[0])) / (1 - k); }, 0) / rows.length;
  const a = Math.round(Math.min(mid, age - 25) + u * 6 - 3);
  return a < 0 ? Math.floor(u * 7) % 3 : a; /* 평균보다 일찍 부모가 된 사람: 0 ~ 2살 */
}
/** 스무 살 아래 자녀의 나이, 없거나 다 컸으면 -1 */
export function childAgeOf(n, fam = familyOf(n)) {
  const a = fam.some(f => f.k === 'ch') ? kidAge(n) : -1;
  return a < 20 ? a : -1;
}
const caOf = (n, fam, regId, t) => { const k = kd(t); return childAllow(childAgeOf(n, fam), regId, k.y + '-' + String(k.m + 1).padStart(2, '0'), n.region || n.district || ''); }; /* 시군구로 인구감소지역 우대, 특별 추가분 */
/** 한 해 치 근로장려금과 자녀장려금(원) */
function creditsOf(n, gross, sp, due, kid, tn) {
  if (!due) return { ei: 0, cc: 0 };
  const y = (gross + (sp?.work ? sp.net / 0.9 : 0)) * 12 / 1e4, child = kid >= 0 && kid < CTC.under, kind = sp?.work ? 'dual' : sp || child ? 'one' : 'single';
  const k = child ? creditAsset(tn, n.uuid || n.name || '') : 1, R = v => Math.round(v * k / 1000) * 1000;
  return { ei: R(eitc(y, kind)), cc: R(childCredit(y, kind, kid)) };
}
/** 지갑 시작값(원, 추정): 월급날에서 며칠 지났는지에 따라 이번 달 생활비가 얼마나 남았는지 */
export function walletOf(n, now = Date.now()) {
  const { C } = monthOf(n, now), since = Math.min(31, pays20(n, now) ? daysSinceBenefit(now) : daysSincePay(now)), /* 생계급여와 공무원 보수는 20일에 들어옴 */ r = (h32('w' + n.uuid) % 1000) / 1000;
  return Math.max(1e4, Math.round(C * (0.2 + 0.8 * (1 - since / 31)) * (0.85 + 0.3 * r) / 1e3) * 1e3);
}
// 떠난 시각은 제외하고 돌아온 시각까지 센다. 저장 시각은 밀리초 단위다.
function nextMidnight(now, h) {
  const start = now - Math.round(Math.min(92 * 24, Math.max(0, h)) * 36e5);
  return (Math.floor((start + 9 * 36e5) / 864e5) + 1) * 864e5 - 9 * 36e5;
}

/**
 * KST 자정을 지날 때마다 그 달의 생활비 하루치, 1일에는 주거비도 낸다 (추정).
 * 지급일에는 명세와 같은 월급과 추가 정산액을 쓰고 먼저 받은 임금을 뺀다.
 */
export function settleWallet(n, won, h, now = Date.now(), adv = 0) {
  const first = nextMidnight(now, h);
  let w = Number.isFinite(won) ? won : walletOf(n, now);
  let inc = 0, sav = 0, out = 0, pay = 0, ye = 0;
  let month, mo, early;
  for (let t = first; t <= now; t += 864e5) {
    const { y, m, d } = kd(t);
    const key = y * 12 + m + ':' + spendCycle(n, t);
    if (month !== key) {
      month = key;
      mo = monthOf(n, t);
      early = pays20(n, t);
    }
    const { net, save, C, housingShare } = mo;
    if (early ? isBenefitDay(t) : isPayDay(t)) {
      const extra = mo.ye + mo.hi + mo.hb + mo.ei + mo.cc + mo.pt + mo.rt + mo.ct + mo.ca + mo.pen;
      const advance = Math.min(Math.max(0, adv), net);
      adv -= advance;
      w += net - save + extra - advance;
      inc += net + extra - advance;
      sav += save + mo.jt + mo.tf + mo.ic + mo.it + mo.li + mo.si; // 종합부동산세, 대학 등록금, 자동차보험, 자영업자의 종합소득세, 대출 이자는 모아 둔 돈에서 내고, 예금 이자는 거기에 쌓인다
      if (w < 0) { sav += w; w = 0; } // 추가 납부가 잔액보다 크면 저축에서
      pay++;
      ye += extra;
    }
    const cost = C * (1 - housingShare) / 30 + (d === 1 ? C * housingShare : 0);
    const spent = Math.min(cost, Math.max(0, w));
    w -= spent;
    out += spent;
  }
  const R = x => Math.round(x / 100) * 100;
  return { w: first <= now ? R(w) : w, inc: R(inc), save: R(sav), out: R(out), pay, days: h / 24, ye: R(ye), adv: Math.max(0, Math.round(adv)) };
}
// 함께 사는 가족 (가구 유형 문자열에서, 이름 없이 폰에 저장된 호칭으로). 데이터에 가구원 개인은 없으므로 추정이다
const FAM = [[/배우자/, 'sp'], [/자녀/, 'ch'], [/손자녀/, 'gc'], [/어머니|편부모|부모/, 'mo'], [/아버지|부모/, 'fa'], [/형제자매/, 'sb'], [/친인척/, 'rl']];
export function familyOf(n) {
  const ft = String(n.family_type || '').replace('(한부모)', '').replace('편부모', '어머니'), age = +n.age || 35, f = /여/.test(n.sex), out = [];
  if (/혼자/.test(ft)) return out;
  // 거리 인구는 가구 유형이 크기뿐이다('부부 가구', '3인 가구', ...). 누구와 사는지는 나이로 정한 추정 (138회차):
  //   30세 아래는 부모(4인부터 형제자매도), 그 위는 배우자와 자녀, 5인 이상은 부모나 손주를 더한다.
  const sz = /^부부 가구$/.test(ft) ? 2 : +(ft.match(/^(\d)인(?: 이상)? 가구$/)?.[1] || 0);
  if (sz > 1) {
    // 결혼한 적 없는 사람은 나이가 들어도 부모와, 사별했거나 이혼한 사람은 자녀와 산다 (168회차, 추정)
    const un = n.marital_status === '미혼', young = age < 30 && n.marital_status !== '배우자있음';
    if (un && age >= 60) out.push('sb', ...(sz > 2 ? ['rl'] : []));
    else if (sz === 2) out.push(un || noSpouse(n) && age < 35 ? 'mo' : noSpouse(n) ? 'ch' : 'sp');
    else if (un || young) out.push('mo', 'fa', ...(sz > 3 ? ['sb'] : []));
    else out.push(noSpouse(n) ? (age >= 60 ? 'gc' : 'mo') : 'sp', 'ch', ...(sz > 4 && !noSpouse(n) ? [age >= 60 ? 'gc' : 'mo'] : []));
  }
  for (const [re, k] of FAM) {
    if (k === 'sp' && (noSpouse(n) || /배우자 별거/.test(ft))) continue;
    if (re.test(ft) && !(k === 'ch' && /손자녀/.test(ft) && !/[^손]자녀/.test(ft))) out.push(k);
  }
  if (/부모와 동거/.test(ft) && !out.includes('mo')) out.push('mo', 'fa');
  if (/기타2세대/.test(ft)) out.push(age >= 45 ? 'ch' : 'mo');
  if (/기타3세대/.test(ft)) out.push(...(age >= 60 ? ['ch', 'gc'] : age >= 35 ? ['mo', 'ch'] : ['mo', 'gm']));
  // 폰에 저장된 호칭: 배우자는 내 성별 따라, 부모는 엄마, 아빠 (나이 들면 어머니, 아버지)
  const L = { sp: f ? '남편' : '아내', ch: age >= 55 ? '아들' : '첫째', gc: '손주', mo: age >= 40 ? '어머니' : '엄마', fa: age >= 40 ? '아버지' : '아빠', sb: '동생', rl: age >= 60 ? '조카' : '이모', gm: '할머니' };
  return [...new Set(out)].map(k => ({ k, l: L[k] }));
}
const REL_AFF = { f: 0.55, c: 0.35, n: 0.25 }; // 시민이 이 몸을 대하는 처음 호감 (관계 강도 곱)
const REL_L = { f: '친구', c: '직장 동료', n: '이웃' };
/**
 * 시민 n 의 몸 시작값. ctx: { find(uuid) -> 시민, toXZ(lat, lon) -> [x, z] }
 * 관계(routines.json rel: [uuid, 'f'|'c'|'n', 강도])는 연락처, 시민 쪽 호감, 낯익음으로 들어간다.
 */
export function seedOf(n, ctx = {}, now = Date.now()) {
  const rel = (n.rel || []).map(([u, k, v]) => [u, k, +v || 0.5, ctx.find?.(u)]).filter(r => r[3]);
  const ct = rel.map(([u, k, , o], i) => ({ u, n: o.displayName, l: REL_L[k] || '', at: now - (i + 1) * 864e5, r: k }));
  const mem = {}, seen = {};
  for (const [u, k, v] of rel) { mem[u] = { m: [], a: Math.round((REL_AFF[k] || 0.2) * (0.6 + 0.4 * v) * 100) / 100, c: [], t: now - 864e5 }; seen[u] = [3, now - 864e5]; }
  const hm = n.anchors?.home, xz = hm && ctx.toXZ?.(hm.lat, hm.lon);
  const h = h32('num' + n.uuid);
  return {
    'seoulworld-rpg.life.v1': { sk: skillsOf(n), log: [], est: 1 },
    'seoulworld-rpg.phone.v1': { ct, fam: familyOf(n), msgs: [], unread: 0, home: xz ? { name: hm.label, x: xz[0], z: xz[1], own: 1 } : undefined, num: `010-${1000 + h % 9000}-${1000 + (h >>> 14) % 9000}` },
    'seoulworld.quests.v1': { won: walletOf(n, now) },
    'seoulsim.nim.key.mem': mem,
    'seoulsim.nim.key.seen': seen,
    'seoulworld-rpg.psy.v1': {},
  };
}

// ===== 브라우저 =====
export const billingBody = ls => writableIndex(ls.getItem(STORE), 'me').cur;

/** 몸을 바꾼다. 같은 몸이면 이어하기 키만 맞춘다. n: 시민(또는 'me' 일 때 없음) */
export function switchTo(id, n = null, ctx = {}) {
  const ls = globalThis.localStorage;
  if (!ls) throw Error('Body storage unavailable');
  const index = ls.getItem(STORE);
  const live = writableIndex(index, id).cur, here = selectedBody(ls);
  const same = live === id, rejoin = here && here !== live;
  // Another tab already moved the wallet. This tab can join it without
  // flushing the previous person's cash, room or unpaid receipt onto it.
  if (rejoin) {
    if (!same) throw Error('Body changed in another tab');
    checkLiveBody(ls);
  }
  if (!same) {
    // Check before modules flush their in-memory state over an unreadable
    // save. A mixed record must be able to retain player-owned fields.
    checkLiveBody(ls);
    const event = new CustomEvent('koop:body-save', { cancelable: true });
    dispatchEvent(event);
    if (event.defaultPrevented) throw Error('Could not save the current body');
    if (ls.getItem(STORE) !== index) throw Error('Body changed during save');
    // The flush can itself have left a partial record. Check its result
    // before touching either resume marker or switching owners.
    checkLiveBody(ls);
  }
  // The resume markers must still refer to the old owner during the flush.
  // Undo them after swap has rolled back its own keys, in reverse write order.
  const written = [];
  function mark(key, value) {
    if (!key) return;
    const before = ls.getItem(key);
    if (before === value) return;
    if (value == null) ls.removeItem(key);
    else ls.setItem(key, value);
    written.push([key, before]);
  }
  let r, now;
  try {
    mark(ctx.lifeKey, id === 'me' ? null : id);
    if (id === 'me') mark(ctx.contKey, null);
    if (same && !rejoin) {
      selection.set(ls, id);
      return { prev: id, fresh: false, away: 0, same: true };
    }
    now = Date.now();
    r = rejoin ? { prev: here, fresh: false, away: 0 } : swap(ls, id, () => n && seedOf(n, ctx, now), now, n && id !== 'me' ? (d, h) => {
      if (nextMidnight(now, h) > now) return null;
      const q = d['seoulworld.quests.v1'] ||= {}, wg = d['seoulworld-rpg.wage.v1'];
      const x = settleWallet(n, q.won, h, now, wg?.adv || 0);
      q.won = x.w;
      if (wg?.adv) { d['seoulworld-rpg.wage.v1'] = { ...wg, adv: x.adv }; x.ad = wg.adv - x.adv; }
      return x;
    } : null);
  } catch (error) {
    for (const [key, value] of written.reverse()) {
      if (value == null) ls.removeItem(key);
      else ls.setItem(key, value);
    }
    throw error;
  }
  selection.set(ls, id);
  dispatchEvent(new CustomEvent('koop:body', { detail: { id, prev: r.prev, n, fresh: r.fresh, away: r.away, at: now } }));
  return r;
}
/** 지금 몸 id ('me' 또는 시민 uuid) */
export const current = () => { try { return cur(globalThis.localStorage); } catch { return 'me'; } };
/** 기억된 몸 목록 (메뉴, 시험용) */
export const bodies = () => { try { const s = load(globalThis.localStorage); return Object.entries(s.by).map(([id, b]) => ({ id, t: b.t, at: b.at, cur: id === s.cur })); } catch { return []; } };

// ===== 함께 사는 가족 한 사람 (집 안과 집 밖이 같은 답을 쓰도록 여기 한 곳에) =====
/** 가족 한 사람의 나이, 성별 (가구원 데이터가 없어 이 몸의 나이와 호칭에서 추정) */
export function famPerson(n, k, i) {
  const age = +n.age || 40, fem = /여/.test(n.sex || ''), r = h32((n.uuid || '') + k + i);
  const ag = { sp: age + (r % 5) - 2, mo: age + 27 + r % 6, fa: age + 29 + r % 6, ch: Math.max(3, kidAge(n)) /* 몸 모델은 3살부터 */, gc: 7 + r % 8, sb: Math.max(15, age - 3 - r % 6), rl: age - 25, gm: age + 50 }[k] || age;
  const sx = k === 'sp' ? !fem : k === 'mo' || k === 'gm' || k === 'rl' ? true : k === 'fa' ? false : !!(r & 1);
  return { age: ag, sex: sx ? '여자' : '남자', kid: ag < 13 };
}

