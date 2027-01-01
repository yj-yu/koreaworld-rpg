// 시민 마음 모형 (psyche): 성격 5요인, 삶의 만족, 외로움, 사회적 고립, 스트레스, 시간 빈곤, 대인 신뢰, 오늘의 정서.
// 한 사람의 값은 id와 생활 조건(나이, 성별, 가구, 소득, 일하는 시간, 통근, 아는 사람 수)에서 결정적으로 나온다.
// 연령대별 절편은 research/seoulsim/psyche-fit.mjs가 통계청과 질병관리청 공표 수치에 맞춰 구운 것이고(public/data/npc/psyche.json),
// 기울기(성격과 소득의 효과)는 메타분석 문헌값이다. 개인 값은 모두 추정이며 실제 사람을 측정한 것이 아니다.
// 근거와 검증 표: docs/research/PSYCHE.md. 메인 번들 밖 모듈이라 처음 말을 걸거나 상황판을 열 때만 받는다.
// 정(情), 눈치 지표는 문화심리학 개념을 대화 색깔에 쓰는 해석 지표이며 측정 척도가 아니다.

import { earns } from '../lib/kr-occupation.js';
import { isRestDay } from '../lib/kr-holidays.js';
import { homeIncome } from '../god/body.js';
export { isRestDay };
const h32 = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
export const hashStr = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const U = (id, k) => (h32(id, k) + 0.5) / 4294967296;
const Z = (id, k) => Math.sqrt(-2 * Math.log(U(id, k))) * Math.cos(2 * Math.PI * U(id, k + 7919));
const sig = x => 1 / (1 + Math.exp(-x));
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export const B5 = ['O', 'C', 'E', 'A', 'N'];

// 연령대 칸: 삶의 만족, 고립은 5칸(19~29, 30대, 40대, 50대, 60+), 스트레스는 4칸(19~29, 30대, 40대, 50+)
export const band5 = a => a < 30 ? 0 : a < 40 ? 1 : a < 50 ? 2 : a < 60 ? 3 : 4;
export const band4 = a => Math.min(3, band5(a));

/** 성격 5요인 z 점수 [O, C, E, A, N]. 나이와 성별에 따른 평균 이동(문헌값, P.b5)에 개인 몫을 더한다. */
export function bigFive(P, id, age, sx) {
  const d = (cl(age, 18, 80) - 40) / 10, old = Math.max(0, age - 60) / 10;
  return B5.map((k, i) => { const m = P.b5[k]; return m.age * d + (m.old || 0) * old + (sx ? m.sex : 0) + Z(id, 11 + i); });
}

/**
 * 한 사람의 마음 상태 (오늘과 무관한 바탕값).
 * d: { id, age, sx(0 남, 1 여), emp(일함), fz(가구원 수), inc(가구 월소득 만원, 없으면 연령대 중앙값), workH(주 근로 시간), commH(하루 통근 시간), ties(아는 사람 수) }
 */
export function profile(P, d) {
  const { id, age, sx } = d, b = bigFive(P, id, age, sx), [O, C, E, A, N] = b, F = P.fit, K = P.beta;
  const inc = d.inc > 0 ? d.inc : P.incMed[band5(age)], li = Math.log2(inc / 400), alone = d.fz === 1 ? 1 : 0, ties = Math.min(6, d.ties ?? 2);
  const workH = d.workH || 0, commH = d.commH || 0;
  const iso = U(id, 101) < sig(F.iso[band5(age)] + K.iso.N * N + K.iso.E * E + K.iso.A * A + K.iso.alone * alone + K.iso.ties * ties + K.iso.inc * li);
  const pl = sig(F.lonely + K.lonely.N * N + K.lonely.E * E + K.lonely.alone * alone + K.lonely.iso * iso + K.lonely.ties * ties);
  const lonely = U(id, 102) < pl;
  const care = sx && age >= 30 && age < 50 && d.fz >= 3 ? 1 : 0;
  const ps = sig(F.stress[band4(age)] + (sx ? (Array.isArray(F.stressF) ? F.stressF[band4(age)] : F.stressF) : 0) + K.stress.N * N + K.stress.long * (workH > 52) + K.stress.comm * (commH > 1.5) + K.stress.inc * li + K.stress.care * care);
  const stress = U(id, 103) < ps;
  const lsRaw = F.ls[band5(age)] + K.ls.N * N + K.ls.E * E + K.ls.C * C + K.ls.A * A + K.ls.O * O + K.ls.inc * li + K.ls.iso * iso + K.ls.alone * alone + K.ls.e * Z(id, 104);
  const ls = Math.round(cl(lsRaw, 0, 10) * 10) / 10;
  const trust = U(id, 105) < sig(F.trust + K.trust.A * A + K.trust.E * E + K.trust.N * N + K.trust.iso * iso);
  // 스트레스 원인: 질병관리청 2024 원인 분포를 역할, 나이, 성별로 나눈 근사 (추정)
  const src = !stress ? null : age < 25 && !d.emp ? 'study' : care && U(id, 106) < 0.45 ? 'family' : age >= 65 && U(id, 106) < 0.5 ? 'health' : d.emp && U(id, 107) < (sx ? 0.45 : 0.6) ? 'work' : 'money';
  // 시간 빈곤: 일하는 사람의 평일 자유 시간이 보정 표본 중앙값의 60% 미만(상대 기준, Bardasi and Wodon 2010)
  // 평일 자유 시간: 24시간 - 필수 시간(수면, 식사, 개인 관리 11.5시간, 생활시간조사 근사) - 일 - 통근 - 집안일(가구 크기로 추정)
  const chores = 0.6 + (d.fz >= 3 ? (sx ? 1.6 : 0.6) : 0.3);
  const free = Math.round(cl(24 - 11.5 - workH / 5 - commH - chores, 0, 12.5) * 10) / 10;
  // 해석 지표 (0~100): 정 지향, 눈치 민감도. 측정치가 아니라 대화 색깔에만 쓴다.
  const jeong = Math.round(cl(50 + 10 * (0.55 * A + 0.25 * E + 0.25 * (cl(age, 20, 80) - 45) / 15 + 0.2 * (d.fz >= 2) - 0.3 * iso), 0, 100));
  const nunchi = Math.round(cl(50 + 10 * (0.45 * A + 0.3 * C + 0.3 * N - 0.2 * E), 0, 100));
  return { b5: b, ls, lonely, pLonely: pl, iso, stress, pStress: ps, src, trust, free, emp: !!d.emp, timePoor: d.emp ? free < P.timePoorH : false, jeong, nunchi, inc: Math.round(inc), estimated: true };
}

/**
 * 오늘의 정서 (0~10): 긍정 정서, 부정 정서와 오늘 한 줄 상황.
 * c: { day(정수), rain, weekend, relief(오늘 플레이어가 말벗이 되어 줌), friend(여러 날 찾아온 플레이어 단골), heat(체감 33도 이상), dust(미세먼지 나쁨 이상) }
 * 무더위는 긍정 정서를 낮추고 부정 정서를 조금 올린다(Noelke et al. 2016), 대기오염도 하루 행복을 낮춘다(Zheng et al. 2019). 크기는 추정(beta.aff.heat, dust)
 */
export function today(P, p, id, c = {}) {
  const [, , E, , N] = p.b5, K = P.beta.aff, F = P.fit, day = c.day | 0, e1 = Z(h32(id, day), 201), e2 = Z(h32(id, day), 202);
  const lonelyNow = p.lonely && !c.relief && !c.friend;
  const li = Math.log2(Math.max(1, p.inc || 400) / 400); // 가구 소득 효과 (Kahneman and Deaton 2010, Killingsworth et al. 2023), 기울기는 공표 소득별 정서에 맞춤
  const pa = cl(F.pa + K.paE * E + K.paN * N + K.paLs * (p.ls - 6.4) + (K.paInc || 0) * li + (c.rain ? K.rain : 0) + (c.heat ? K.heat || 0 : 0) + (c.dust ? K.dust || 0 : 0) + (c.weekend ? K.weekend : 0) + (c.relief ? K.relief : 0) + K.dayPa * e1, 0, 10);
  const na = cl(F.na + K.naN * N + (K.naInc || 0) * li + K.naStress * p.stress + K.naLonely * lonelyNow + (c.heat ? K.naHeat || 0 : 0) + (c.relief ? -K.relief : 0) + K.dayNa * e2, 0, 10);
  const v = pa - na, mood = v >= 4.5 ? 3 : v >= 2.5 ? 2 : v >= 0.5 ? 1 : 0;
  const sit = lonelyNow && na >= F.na - 0.3 ? 'lonely' : c.relief && p.lonely ? 'relief' : p.stress && na >= F.na ? 'st_' + p.src : c.heat && pa < F.pa ? 'hot' : c.dust && pa < F.pa ? 'dusty' : p.timePoor && na >= F.na - 0.5 ? 'busy' : p.ls >= 8 ? 'good' : p.ls <= 4.5 ? 'low' : mood >= 2 ? 'fine' : 'ok';
  return { pa: Math.round(pa * 10) / 10, na: Math.round(na * 10) / 10, mood, emoji: P.emoji[mood], sit };
}

/** 게임 속 시민(npc 객체)에서 마음 모형 입력을 만든다 (sim 시민은 일과표와 업종 월급, 이름 있는 시민은 나이와 직업). */
export function fromNpc(n) {
  const s = n.sim || {}, age = +n.age || 35, sx = /여/.test(n.sex) ? 1 : 0;
  // 이름 있는 시민은 처음 만난 날과 무관하게 평일 일과를 쓴다. sim은 말투를 빌린 시민의 planW가 섞일 수 있다.
  const plan = !n.sim && n.planW?.length ? n.planW : n.plan || [];
  const ft = String(n.family_type || ''), m = ft.match(/(\d)인/), fz = /혼자|1인/.test(ft) ? 1 : /부부|^배우자와/.test(ft) ? 2 : m ? +m[1] : ft ? 3 : 2;
  const dur = (k, f = () => 1) => plan.reduce((a, r) => a + (r[2] === k && f(r) ? r[1] - r[0] : 0), 0), wd = dur('work_focus');
  const ro = s.role, kid = ro === 1 || ro === 2 || age < 20, emp = !kid && (ro != null ? ro === 0 || ro === 5 || ro === 6 : earns(n));
  const w = s.wageMan || 0;
  // 지갑과 같은 가구 소득(god/body.js). 부모와 사는 사람은 부모 소득을 몰라 번 돈에 0.6을 더한 어림, 그것도 없으면 0(연령대 중앙값)
  const inc = kid ? 0 : homeIncome(n) || (emp && w ? w * (fz >= 2 ? 1.6 : 1) : 0);
  return { id: hashStr(n.uuid), age, sx, emp, fz, inc, workH: emp ? Math.min(70, wd * 5) : 0, commH: dur('commute_transit', r => r[0] < 10.5 || r[0] >= 15.5), /* 점심 이동은 통근에서 뺀다 */ ties: (n.ties || []).length + (n.rel || []).length || 2 };
}

// 왜 힘든가: 모형이 이 사람의 외로움, 스트레스, 시간 빈곤을 높게 잡은 입력 (위 profile의 항과 같은 기준). 화면에는 최대 n개.
export function why(P, p, d, n = 2) {
  const out = [], care = d.sx && d.age >= 30 && d.age < 50 && d.fz >= 3;
  if (p.lonely || p.iso) { if (d.fz === 1) out.push('혼자 삶'); if (p.iso) out.push('자주 연락하는 사람이 거의 없음'); }
  if (d.workH > 52) out.push('주 52시간 넘게 일함');
  if (d.commH > 1.5) out.push('출퇴근 하루 1시간 반 넘게');
  if (p.stress && care) out.push('집에서 챙길 식구가 많음');
  if (p.inc < (P.incMed?.[band5(d.age)] || 300) * 0.6) out.push('소득이 또래보다 낮은 편');
  if (p.timePoor && !(d.workH > 52)) out.push('평일에 자기 시간이 거의 없음');
  if (p.lonely && !p.iso && (d.ties ?? 2) <= 3) out.push('가까운 사람이 적음');
  if ((p.lonely || p.stress) && p.b5[4] > 0.5) out.push('걱정이 많은 성격');
  if ((p.lonely || p.stress) && p.b5[2] < -0.5) out.push('먼저 연락하는 게 어려운 성격');
  return out.slice(0, n);
}

// ===== 게임 연결: 시민별 캐시, 오늘 상태, 말벗 기록(localStorage), 표본 집계 =====
const PK = 'seoulworld-rpg.psy.v1';
export const kday = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCFullYear() * 1e4 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
export function mount(P, o = {}) {
  const day = o.day || kday, rain = o.rain || (() => false), wk = () => isRestDay(); // 토, 일, 공휴일 (KST)
  // 무더위(체감 33도 이상), 미세먼지 나쁨 이상(실황, 또는 평년 날씨의 climPm 추정 PM2.5 36 또는 PM10 81 이상, 환경부 등급): 날씨 상태(__game.weather)에서
  const heat = o.heat || (() => globalThis.__game?.weather?.feelsC >= 33), dust = o.dust || (() => { const W = globalThis.__game?.weather, L = W?.liveData; return !!(W?.liveOn || W?.climOn) && (L?.pm25 >= 36 || L?.pm10 >= 81); });
  const store = o.store || (() => { try { return globalThis.localStorage; } catch { return null; } })();
  let R = {}; const read = () => { try { R = JSON.parse(store?.getItem(PK) || '{}') || {}; } catch { R = {}; } }; read();
  // 말벗 기록은 몸의 관계다 (public/god/body.js): 다른 몸으로 바뀌면 그 몸의 기록을 다시 읽는다
  if (!o.store) globalThis.addEventListener?.('koop:body', read);
  const save = () => { const k = Object.keys(R); if (k.length > 600) for (const x of k.slice(0, k.length - 600)) delete R[x]; try { store?.setItem(PK, JSON.stringify(R)); } catch {} };
  const cache = new Map();
  const prof = n => { let p = cache.get(n.uuid); if (!p) { if (cache.size > 4000) cache.clear(); cache.set(n.uuid, p = profile(P, fromNpc(n))); } return p; };
  const rel = n => { const r = R[n.uuid]; return { relief: !!r && r[0] === day(), friend: !!r && r[1] >= 3, visits: r?.[1] || 0 }; };
  const state = (n, c = {}) => { const p = prof(n), r = rel(n); return { p, r, t: today(P, p, hashStr(n.uuid), { day: day(), rain: rain(), heat: heat(), dust: dust(), weekend: wk(), ...r, ...c }) }; };
  // 말벗: 외롭거나 고립된 시민과 이야기하면 하루 한 번 기록한다. 외로운 시민은 그날 외로움이 풀린다.
  // 서로 다른 3일째에 단골이 된다(그 시민에게 플레이어가 '어려울 때 연락할 사람'). 돌려주는 값: 0 해당 없음, 1 오늘 위로, 2 단골이 됨
  const comfort = n => {
    const p = prof(n); if (!p.lonely && !p.iso) return 0;
    const r = R[n.uuid] || [0, 0]; if (r[0] === day()) return 0;
    R[n.uuid] = [day(), r[1] + 1]; save(); return r[1] + 1 === 3 ? 2 : 1;
  };
  // 표본 집계: 삶의 만족 평균, 외로움, 고립, 스트레스, 시간 빈곤 비율(%). 플레이어가 단골이 된 시민은 고립에서 빠진다
  const agg = list => {
    const a = { n: 0, ls: 0, lonely: 0, iso: 0, stress: 0, busy: 0, emp: 0, eased: 0, mood: [0, 0, 0, 0] };
    for (const n of list) {
      if (!n || +n.age < 19) continue; const s = state(n); a.n++; a.ls += s.p.ls; a.lonely += s.p.lonely && !s.r.relief && !s.r.friend; a.iso += s.p.iso && !s.r.friend;
      a.stress += s.p.stress; a.busy += s.p.timePoor; a.emp += s.p.emp; a.eased += s.r.relief || s.r.friend; a.mood[s.t.mood]++;
    }
    const q = x => a.n ? Math.round(1000 * x / a.n) / 10 : 0;
    return { n: a.n, ls: a.n ? Math.round(10 * a.ls / a.n) / 10 : 0, lonely: q(a.lonely), iso: q(a.iso), stress: q(a.stress), busy: a.emp ? Math.round(1000 * a.busy / a.emp) / 10 : 0, eased: a.eased, mood: a.mood };
  };
  return { P, prof, state, comfort, agg, rel, why: (n, k) => why(P, prof(n), fromNpc(n), k) };
}
let mq = null;
/** 브라우저: psyche.json을 한 번만 받아 mount 한다 (base: 게임 문서 주소) */
export const load = (base, o) => mq ||= fetch(new URL('data/npc/psyche.json', base)).then(r => r.json()).then(P => mount(P, o), e => { mq = null; throw e; });
