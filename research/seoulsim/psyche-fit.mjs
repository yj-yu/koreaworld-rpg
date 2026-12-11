// 마음 모형 보정과 검증: npm run sim:psyche (--check 는 구운 값이 같은지만 본다)
// 1) 한국 성인 합성 표본(인구 피라미드 korea-demography.json 기준선, 고용, 가구, 소득은 공표치 근사)을 만들고
// 2) public/npc/psyche.js 의 연령대 절편을 공표 수치(통계청 삶의 질 2024와 2025, 한국의 사회지표 2024, 질병관리청 국민건강통계 2024)에 맞춘다.
// 3) 맞추지 않은 수치(소득별 삶의 만족, 소득별 정서, 성별 연령 스트레스 최고값, 연령별 외로움 순서)로 검증한다.
// 출력: public/data/npc/psyche.json (게임과 테스트가 읽는 값), docs/research/PSYCHE.md (근거와 검증 표)
import { readFileSync, writeFileSync } from 'node:fs';
import { profile, today, band5, band4 } from '../../public/npc/psyche.js';

const ROOT = new URL('../../', import.meta.url), rd = p => JSON.parse(readFileSync(new URL(p, ROOT), 'utf8'));
const CHECK = process.argv.includes('--check'), N = 120000, SEED = 2026;

// ---------- 문헌값 (기울기) ----------
const P = {
  schema: 'koop-psyche/1', version: 1, estimated: true,
  note: '개인 값은 합성 추정입니다. 연령대 절편, 연령대별 성별 차이(스트레스), 정서의 소득 기울기는 공표 수치에 맞췄고 나머지 기울기는 메타분석 문헌값입니다. 정, 눈치는 해석 지표이며 측정 척도가 아닙니다.',
  b5: { // 10년당 SD 이동(age), 60세 이후 추가 이동(old), 여성 평균 차이(sex)
    O: { age: -0.03, old: -0.08, sex: 0.0 }, C: { age: 0.08, sex: 0.05 }, E: { age: -0.03, sex: 0.04 }, A: { age: 0.09, sex: 0.2 }, N: { age: -0.07, sex: 0.25 },
  },
  beta: {
    ls: { N: -0.6, E: 0.45, C: 0.3, A: 0.15, O: 0, inc: 0.24, iso: -0.5, alone: -0.2, e: 1.45 },
    iso: { N: 0.25, E: -0.35, A: -0.2, alone: 0.6, ties: -0.12, inc: -0.3 },
    lonely: { N: 0.6, E: -0.6, alone: 0.9, iso: 1.1, ties: -0.1 },
    stress: { N: 0.6, long: 0.5, comm: 0.25, inc: -0.25, care: 0.35 },
    trust: { A: 0.35, E: 0.15, N: -0.2, iso: -0.5 },
    aff: { paE: 0.5, paN: -0.35, paLs: 0.25, rain: -0.25, weekend: 0.2, relief: 0.8, dayPa: 1.0, paInc: 0, naInc: 0, naN: 0.9, naStress: 1.0, naLonely: 0.8, dayNa: 1.0 },
  },
  incMed: [300, 520, 620, 600, 330], // 가구 월소득 중앙값 근사(만원), 가계금융복지조사 2024 가구주 연령대별 평균소득을 낮춰 잡은 추정
  timePoorH: 0, // 아래에서 상대 기준으로 정한다
  emoji: ['😞', '😐', '🙂', '😄'],
  fit: { iso: [0, 0, 0, 0, 0], lonely: 0, stress: [0, 0, 0, 0], stressF: [0.25, 0.25, 0.25, 0.25], ls: [6, 6, 6, 6, 6], trust: 0, pa: 6.8, na: 3.8 },
};

// ---------- 맞출 공표 수치 ----------
const T = {
  ls: { v: [6.5, 6.5, 6.6, 6.4, 6.2], src: 'S1', y: 2023, l: '삶의 만족도(0~10) 연령대별: 19~29, 30대, 40대, 50대, 60+' },
  iso: { v: [24.5, 27.5, 30.1, 35.0, 40.7], src: 'S1', y: 2023, l: '사회적 고립도(어려울 때 도움받을 곳 없음, %) 연령대별' },
  lonely: { v: 21.1, src: 'S2', y: 2023, l: '외로움을 느낀다(%), 19세 이상' },
  stress: { v: [30.3, 34.7, 35.1], all: 25.9, m: 23.3, f: 28.6, m40: 36.3, f30: 41.5, src: 'S3', y: 2024, l: '스트레스 인지율(%) 19~29, 30대, 40대, 전체, 남, 여, 40대 남성, 30대 여성' },
  affInc: { pa: 0.75, na: -0.55, src: 'S1', y: 2023, l: '소득별 정서 격차(500만원 이상 빼기 100만원 미만): 긍정 6.85 - 6.1, 부정 2.95 - 3.5' },
  trust: { v: 55.7, src: 'S4', y: 2024, l: '대인 신뢰도(%)' },
  pa: { v: 6.8, src: 'S4', y: 2024, l: '긍정 정서(0~10)' }, na: { v: 3.8, src: 'S4', y: 2024, l: '부정 정서(0~10)' },
};
const H = { // 맞추지 않고 검증에만 쓰는 수치
  lsInc: { v: [5.7, 6.1, 6.6], src: 'S1', y: 2023, l: '가구 월소득별 삶의 만족도: 100만원 미만, 100~200만원, 500만원 이상' },
  paInc: { v: [6.1, 6.3, 6.85], src: 'S1', y: 2023, l: '소득별 긍정 정서: 100만원 미만, 100~200만원, 500만원 이상(500~600 6.9, 600+ 6.8의 평균)' },
  naInc: { v: [3.5, 3.4, 2.95], src: 'S1', y: 2023, l: '소득별 부정 정서: 같은 칸' },
  lonelyOld: { src: 'S2', y: 2023, l: '외로움은 60세 이상에서 가장 높다(순서만 공표)' },
};
const SRC = {
  S1: '통계청 통계개발원, 국민 삶의 질 2024 보고서 (2025.2 공표). 보도: https://www.newsis.com/view/NISX20250225_0003076983',
  S2: '통계청, 2024 한국의 사회지표 (2025.3 공표). 보도: https://biz.newdaily.co.kr/site/data/html/2025/03/25/2025032500221.html',
  S3: '질병관리청, 2024 국민건강통계 스트레스 인지율. 보도: https://www.nocutnews.co.kr/news/6484945',
  S4: '통계청, 국민 삶의 질 2025 보고서 (2026.3 공표). 보도: https://www.mt.co.kr/economy/2026/03/05/2026030515262157183',
  L1: 'Steel, Schmidt and Shultz (2008). Refining the relationship between personality and subjective well-being. Psychological Bulletin 134(1), 138-161.',
  L2: 'Buecker, Maes, Denissen and Luhmann (2020). Loneliness and the Big Five personality traits: A meta-analysis. European Journal of Personality 34(1), 8-28.',
  L3: 'Soto, John, Gosling and Potter (2011). Age differences in personality traits from 10 to 65. Journal of Personality and Social Psychology 100(2), 330-348.',
  L4: 'Schmitt, Realo, Voracek and Allik (2008). Why can\'t a man be more like a woman? Sex differences in Big Five personality traits across 55 cultures. JPSP 94(1), 168-182.',
  L5: 'Choi, Kim, Zhang, Park, Cho, Sohn, Soto and John (2025). The Big Five Inventory-2 in Korea. Assessment 33(5), 866-889. doi:10.1177/10731911251357466',
  L6: 'Stevenson and Wolfers (2013). Subjective well-being and income: Is there any evidence of satiation? American Economic Review 103(3), 598-604.',
  L7: 'Hawkley and Cacioppo (2010). Loneliness matters: A theoretical and empirical review of consequences and mechanisms. Annals of Behavioral Medicine 40(2), 218-227.',
  L8: 'Masi, Chen, Hawkley and Cacioppo (2011). A meta-analysis of interventions to reduce loneliness. Personality and Social Psychology Review 15(3), 219-266.',
  L9: 'Kim and Choi (1994), Choi, Kim and Kim (2000): 한국 토착 심리학의 정(情)과 눈치 개념. 측정 척도로 쓰지 않고 해석 틀로만 쓴다.',
  L10: 'Vickery (1977). The time-poor: A new look at poverty. Journal of Human Resources 12(1), 27-48.',
  L11: 'Russell (1996). UCLA Loneliness Scale (Version 3). Journal of Personality Assessment 66(1), 20-40. (공표 수치가 단일 문항이라 척도 점수는 쓰지 않는다)',
  L13: 'Kahneman and Deaton (2010). High income improves evaluation of life but not emotional well-being. PNAS 107(38), 16489-16493.',
  L14: 'Killingsworth, Kahneman and Mellers (2023). Income and emotional well-being: A conflict resolved. PNAS 120(10), e2208661120.',
  L12: 'Bardasi and Wodon (2010). Working long hours and having no choice: Time poverty in Guinea. Feminist Economics 16(3), 45-78. (중앙값의 60% 상대 기준)',
};

// ---------- 합성 표본 ----------
function mulberry(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function sample() {
  const r = mulberry(SEED), pyr = rd('public/data/korea-demography.json').pyramid.baseline[0], cells = [];
  for (const sx of [0, 1]) (sx ? pyr.female : pyr.male).forEach((n, i) => { const a0 = i * 5; if (a0 + 4 < 19) return; const w = a0 < 19 ? n * (a0 + 5 - 19) / 5 : n; cells.push([sx, Math.max(19, a0), a0 + 4, w]); });
  const W = cells.reduce((a, c) => a + c[3], 0), gn = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
  const EMP = [0.58, 0.77, 0.79, 0.77, 0.45], ALONE = [0.19, 0.13, 0.09, 0.1, 0.17], out = [];
  for (let k = 0; k < N; k++) {
    let u = r() * W, c = cells[0]; for (const x of cells) { if ((u -= x[3]) <= 0) { c = x; break; } }
    const sx = c[0], age = c[1] + Math.floor(r() * (c[2] - c[1] + 1)), b = band5(age), emp = r() < EMP[b] * (age >= 70 ? 0.6 : 1);
    const fz = r() < ALONE[b] * (age >= 75 ? 1.5 : 1) ? 1 : age < 30 ? 3 + (r() < 0.4) : age < 50 ? [2, 3, 3, 3, 4][Math.floor(r() * 5)] : age < 60 ? [2, 2, 3, 3, 4][Math.floor(r() * 5)] : [2, 2, 2, 3][Math.floor(r() * 4)];
    const inc = P.incMed[b] * Math.exp(0.6 * gn()) * (fz === 1 ? 0.6 : 1);
    out.push({ id: (k * 2654435761) >>> 0, age, sx, emp, fz, inc, workH: emp ? Math.max(15, Math.min(72, 41 + 9 * gn())) : 0, commH: emp ? Math.max(0.2, 1.2 + 0.5 * gn()) : 0, ties: Math.max(0, Math.round((emp ? 3 : age >= 60 && fz === 1 ? 1 : 2) + gn())) });
  }
  return out;
}

const r2b = x => Math.round(x * 1e4) / 1e4;
// ---------- 보정 ----------
const S = sample();
const run = () => S.map(d => { const p = profile(P, d); return { d, p, t: today(P, p, d.id, { day: 0 }) }; });
const pct = (R, f, g = () => true) => { const s = R.filter(g); return 100 * s.filter(f).length / Math.max(1, s.length); };
const mean = (R, f, g = () => true) => { const s = R.filter(g); return s.reduce((a, x) => a + f(x), 0) / Math.max(1, s.length); };
const bis = (set, get, target, lo = -8, hi = 8) => { for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; set(m); if (get() < target) lo = m; else hi = m; } set((lo + hi) / 2); };
// 띠별로 표본을 나눠 두면 절편 하나를 맞출 때 그 띠만 다시 돈다
const byB5 = [0, 1, 2, 3, 4].map(b => S.filter(d => band5(d.age) === b)), byB4 = [0, 1, 2, 3].map(b => S.filter(d => band4(d.age) === b));
const sub = (L, f) => L.map(d => f(profile(P, d), d));
const rate = (L, f) => 100 * sub(L, f).filter(Boolean).length / L.length;

// 시간 빈곤 상대 기준: 일하는 사람 자유 시간 중앙값의 60%
{ const fr = S.filter(d => d.emp).map(d => profile(P, d).free).sort((a, b) => a - b); P.timePoorH = Math.round(0.6 * fr[fr.length >> 1] * 10) / 10; }
for (let b = 0; b < 5; b++) bis(v => { P.fit.iso[b] = v; }, () => rate(byB5[b], p => p.iso), T.iso.v[b]);
bis(v => { P.fit.lonely = v; }, () => rate(S, p => p.lonely), T.lonely.v);
for (let it = 0; it < 6; it++) {
  for (let b = 0; b < 3; b++) bis(v => { P.fit.stress[b] = v; }, () => rate(byB4[b], p => p.stress), T.stress.v[b]);
  bis(v => { P.fit.stress[3] = v; }, () => rate(S, p => p.stress), T.stress.all);
  // 성별 차이는 연령대마다 다르다: 공표 칸(30대 여성 41.5, 40대 남성 36.3)과 전체 남녀 차이(5.3%p)에 맞춘다.
  // 40대는 남성이 더 높아 여성 쪽 차이가 음수가 된다 (2024 국민건강통계). 19~29와 50+는 한 값을 함께 쓴다.
  const sxRate = (L, s) => { const R = sub(L, (p, d) => [p.stress, d.sx]).filter(x => x[1] === s); return 100 * R.filter(x => x[0]).length / R.length; };
  // 띠 절편을 다시 맞추면서 성별 차이를 정한다 (띠 전체는 공표값 그대로)
  const band = b => bis(v => { P.fit.stress[b] = v; }, () => rate(byB4[b], p => p.stress), T.stress.v[b]);
  bis(v => { P.fit.stressF[1] = v; }, () => { band(1); return sxRate(byB4[1], 1); }, T.stress.f30, -4, 4);
  bis(v => { P.fit.stressF[2] = v; }, () => { band(2); return -sxRate(byB4[2], 0); }, -T.stress.m40, -4, 4);
  bis(v => { P.fit.stressF[0] = P.fit.stressF[3] = v; }, () => { const R = sub(S, (p, d) => [p.stress, d.sx]); const f = R.filter(x => x[1]), m = R.filter(x => !x[1]); return 100 * (f.filter(x => x[0]).length / f.length - m.filter(x => x[0]).length / m.length); }, T.stress.f - T.stress.m, -4, 4);
}
for (let b = 0; b < 5; b++) bis(v => { P.fit.ls[b] = v; }, () => sub(byB5[b], p => p.ls).reduce((a, x) => a + x, 0) / byB5[b].length, T.ls.v[b], 0, 12);
bis(v => { P.fit.trust = v; }, () => rate(S, p => p.trust), T.trust.v);
// 정서의 소득 기울기: 문헌의 로그 소득 효과(Kahneman and Deaton 2010, Killingsworth, Kahneman and Mellers 2023)를 공표 소득별 격차에 맞춘다
const lo100 = S.filter(d => d.inc < 100), hi500 = S.filter(d => d.inc >= 500);
const affGap = k => { const m = L => L.reduce((a, d) => a + today(P, profile(P, d), d.id, { day: 0 })[k], 0) / L.length; return m(hi500) - m(lo100); };
for (let it = 0; it < 3; it++) {
  bis(v => { P.beta.aff.paInc = v; }, () => affGap('pa'), T.affInc.pa, -2, 2);
  bis(v => { P.beta.aff.naInc = v; }, () => affGap('na'), T.affInc.na, -2, 2);
  for (let k = 0; k < 4; k++) { const R = run(); P.fit.pa += T.pa.v - mean(R, x => x.t.pa); P.fit.na += T.na.v - mean(R, x => x.t.na); }
}
P.beta.aff.paInc = r2b(P.beta.aff.paInc); P.beta.aff.naInc = r2b(P.beta.aff.naInc);
const r2 = x => Math.round(x * 1e4) / 1e4;
P.fit = JSON.parse(JSON.stringify(P.fit, (k, v) => typeof v === 'number' ? r2(v) : v));

// ---------- 검증 ----------
const R = run(), f1 = x => Math.round(x * 10) / 10;
const ib = [x => x.d.inc < 100, x => x.d.inc >= 100 && x.d.inc < 200, x => x.d.inc >= 500];
const corr = (f, g) => { const a = R.map(f), b = R.map(g), ma = a.reduce((s, x) => s + x, 0) / a.length, mb = b.reduce((s, x) => s + x, 0) / b.length; let c = 0, va = 0, vb = 0; for (let i = 0; i < a.length; i++) { c += (a[i] - ma) * (b[i] - mb); va += (a[i] - ma) ** 2; vb += (b[i] - mb) ** 2; } return c / Math.sqrt(va * vb); };
const V = {
  fitted: [
    ...T.ls.v.map((v, b) => ['삶의 만족 ' + ['19~29', '30대', '40대', '50대', '60+'][b], v, f1(mean(R, x => x.p.ls, x => band5(x.d.age) === b)), 'S1']),
    ...T.iso.v.map((v, b) => ['사회적 고립(%) ' + ['19~29', '30대', '40대', '50대', '60+'][b], v, f1(pct(R, x => x.p.iso, x => band5(x.d.age) === b)), 'S1']),
    ['외로움(%) 전체', T.lonely.v, f1(pct(R, x => x.p.lonely)), 'S2'],
    ...T.stress.v.map((v, b) => ['스트레스(%) ' + ['19~29', '30대', '40대'][b], v, f1(pct(R, x => x.p.stress, x => band4(x.d.age) === b)), 'S3']),
    ['스트레스(%) 전체', T.stress.all, f1(pct(R, x => x.p.stress)), 'S3'], ['스트레스(%) 남', T.stress.m, f1(pct(R, x => x.p.stress, x => !x.d.sx)), 'S3'], ['스트레스(%) 여', T.stress.f, f1(pct(R, x => x.p.stress, x => x.d.sx)), 'S3'],
    ['스트레스(%) 40대 남성', T.stress.m40, f1(pct(R, x => x.p.stress, x => !x.d.sx && band4(x.d.age) === 2)), 'S3'], ['스트레스(%) 30대 여성', T.stress.f30, f1(pct(R, x => x.p.stress, x => x.d.sx && band4(x.d.age) === 1)), 'S3'],
    ['긍정 정서 소득 격차(500만 이상 빼기 100만 미만)', T.affInc.pa, f1(mean(R, x => x.t.pa, ib[2]) - mean(R, x => x.t.pa, ib[0])), 'S1'], ['부정 정서 소득 격차(500만 이상 빼기 100만 미만)', T.affInc.na, f1(mean(R, x => x.t.na, ib[2]) - mean(R, x => x.t.na, ib[0])), 'S1'],
    ['대인 신뢰(%)', T.trust.v, f1(pct(R, x => x.p.trust)), 'S4'], ['긍정 정서', T.pa.v, f1(mean(R, x => x.t.pa)), 'S4'], ['부정 정서', T.na.v, f1(mean(R, x => x.t.na)), 'S4'],
  ],
  heldOut: [
    ...H.lsInc.v.map((v, i) => ['삶의 만족, 소득 ' + ['100만 미만', '100~200만', '500만 이상'][i], v, f1(mean(R, x => x.p.ls, ib[i])), 'S1']),
    ...H.paInc.v.map((v, i) => ['긍정 정서, 소득 ' + ['100만 미만', '100~200만', '500만 이상'][i], v, f1(mean(R, x => x.t.pa, ib[i])), 'S1']),
    ...H.naInc.v.map((v, i) => ['부정 정서, 소득 ' + ['100만 미만', '100~200만', '500만 이상'][i], v, f1(mean(R, x => x.t.na, ib[i])), 'S1']),
  ],
  lonelyByAge: [0, 1, 2, 3, 4].map(b => f1(pct(R, x => x.p.lonely, x => band5(x.d.age) === b))),
  design: [
    ['r(신경성, 삶의 만족)', -0.38, r2(corr(x => x.p.b5[4], x => x.p.ls)), 'L1'],
    ['r(외향성, 삶의 만족)', 0.28, r2(corr(x => x.p.b5[2], x => x.p.ls)), 'L1'],
    ['r(신경성, 외로움)', 0.36, r2(corr(x => x.p.b5[4], x => +x.p.lonely)), 'L2 (이분 변수라 작게 나온다)'],
    ['r(외향성, 외로움)', -0.37, r2(corr(x => x.p.b5[2], x => +x.p.lonely)), 'L2 (이분 변수라 작게 나온다)'],
  ],
  timePoor: f1(pct(R, x => x.p.timePoor, x => x.d.emp)),
};
const mae = L => Math.round(L.reduce((a, x) => a + Math.abs(x[2] - x[1]), 0) / L.length * 100) / 100; // 단위가 섞인(점, %) 단순 평균
P.validation = { n: N, seed: SEED, fittedMAE: mae(V.fitted), heldOutMAE: mae(V.heldOut), heldOut: V.heldOut, lonelyByAge: V.lonelyByAge, lonelyOldHighest: V.lonelyByAge[4] === Math.max(...V.lonelyByAge) };
// 상황판 비교 값과 타임머신 연결 값
const w5 = [0, 1, 2, 3, 4].map(b => byB5[b].length / N);
P.ref = { ls: 6.4, lonely: T.lonely.v, iso: f1(T.iso.v.reduce((a, v, b) => a + v * w5[b], 0)), stress: T.stress.all, note: '고립은 연령대별 공표값을 합성 표본 인구로 가중한 값' };
const old = R.filter(x => x.d.age >= 65), li = old.filter(x => x.p.iso), ln = old.filter(x => !x.p.iso);
P.link = { isoLonely65: r2(li.filter(x => x.p.lonely).length / li.length - ln.filter(x => x.p.lonely).length / ln.length), note: '65세 이상에서 고립인 사람과 아닌 사람의 외로움 비율 차이 (모형 안의 연관, 인과 아님)' };
P.sources = SRC;

const json = JSON.stringify(P, null, 1) + '\n';
const out = new URL('public/data/npc/psyche.json', ROOT);
if (CHECK) {
  const cur = readFileSync(out, 'utf8');
  if (cur !== json) { console.error('psyche.json differs from a fresh fit: run npm run sim:psyche'); process.exit(1); }
  console.log('psyche.json up to date'); process.exit(0);
}
writeFileSync(out, json);

const tbl = (L, h = '| 지표 | 공표 | 모형 | 출처 |') => [h, '|---|---:|---:|---|', ...L.map(x => `| ${x[0]} | ${x[1]} | ${x[2]} | ${x[3]} |`)].join('\n');
const md = `# 시민 마음 모형 (psyche): 근거와 검증

생성: \`npm run sim:psyche\` (research/seoulsim/psyche-fit.mjs). 게임 모듈: public/npc/psyche.js, 값: public/data/npc/psyche.json.
모든 개인 값은 합성 추정입니다. 실제 사람을 측정한 것이 아니며, 게임 속 시민의 마음은 가상입니다.

## 1. 무엇을 하는가

게임 속 시민 한 사람마다 다음을 정합니다. 입력은 그 시민의 나이, 성별, 가구 크기, 가구 소득(업종 월급에서 추정),
주 근로 시간과 통근 시간(일과표에서), 아는 사람 수입니다.

| 층 | 모형 | 근거 |
|---|---|---|
| 성격 5요인 | 개인 z 점수 + 나이, 성별 평균 이동 | 나이 L3, 성별 L4 (동아시아는 성차가 작아 서구 값의 0.6배로), 한국판 도구 L5 |
| 삶의 만족 (0~10) | 연령대 절편 + 성격, 로그 소득, 고립, 1인 가구 | 절편 S1, 성격 기울기 L1, 소득 기울기 L6 |
| 사회적 고립 | 로지스틱, 연령대 절편 | 절편 S1, 방향 L7 |
| 외로움 | 로지스틱, 단일 절편 | 절편 S2, 성격 L2, 기제 L7, 척도 L11 |
| 스트레스 | 로지스틱, 연령대 절편과 연령대별 성별 차이, 장시간 노동, 통근, 소득, 30~40대 여성 돌봄 | S3 |
| 대인 신뢰 | 로지스틱 | S4 |
| 오늘의 정서 | 긍정, 부정 정서 (0~10) + 로그 가구 소득 + 날마다 바뀌는 몫, 비, 주말 | 수준 S4, 소득 기울기 S1 (형태 L13, L14) |
| 시간 빈곤 | 평일 자유 시간이 일하는 사람 중앙값의 60% (${P.timePoorH}시간) 미만 | L10, L12 (상대 기준) |
| 정, 눈치 | 해석 지표 (친화성, 성실성, 신경성, 나이, 가구) | L9, 측정 척도 아님 |

연령대 절편, 스트레스의 연령대별 성별 차이, 정서의 소득 기울기는 공표 수치에 맞췄고, 나머지 기울기는 문헌값을 그대로 썼습니다.\n그래서 소득별 삶의 만족과 소득별 정서 수준은 맞추지 않은 검증 자료로 남습니다.

## 2. 맞춘 수치 (보정)

합성 성인 ${N.toLocaleString()}명 (인구 피라미드는 public/data/korea-demography.json 기준선, 고용률, 1인 가구, 소득 분포는 공표치 근사).
평균 절대 오차 ${P.validation.fittedMAE}.

${tbl(V.fitted)}

## 3. 맞추지 않은 수치 (검증)

평균 절대 오차 ${P.validation.heldOutMAE}.

${tbl(V.heldOut)}

읽는 법: 소득별 삶의 만족은 문헌 소득 기울기(L6)만으로 공표 격차(1.0점)를 거의 재현합니다.
소득별 정서 수준은 2023년 값이고 모형 평균은 2024년(부정 정서가 전년보다 0.7 오름)에 맞춰 수준 차이가 있습니다. 격차는 2절에서 맞춘 값입니다.

2026-12-11 점검에서 바꾼 두 가지 ([AUDIT-2026-12.md](AUDIT-2026-12.md)):
- 정서의 소득 격차: 예전 모형은 소득이 삶의 만족을 거쳐서만 정서에 닿아 격차가 공표치의 절반 이하(긍정 0.2 대 0.75)였습니다. 정서는 로그 소득과
  직접 연관된다는 문헌(L13, L14)에 따라 로그 소득 항을 넣고 기울기를 공표 격차에 맞췄습니다. 이 두 줄은 이제 검증이 아니라 보정입니다.
- 40대 남성 스트레스: 예전 모형은 성별 차이를 모든 나이에 같게 두어 30.4%였습니다. 공표 자료에서는 40대만 남성이 더 높습니다(40대 전체 35.1%, 남성 36.3%).
  남녀 고용과 근로 시간 차이만 넣어 보는 시험은 거의 바꾸지 못했습니다(30.2%). 그래서 성별 차이를 연령대마다 따로 두고 공표 칸 두 개와 전체 남녀 차이에 맞췄습니다.
  스트레스는 이제 검증 칸이 없습니다. 원인 분포(40대 남성은 직장생활 46.6%)는 원인 배정에만 씁니다.

외로움은 단일 절편만 맞췄습니다. 연령대별 모형 값: ${V.lonelyByAge.map((v, b) => ['19~29', '30대', '40대', '50대', '60+'][b] + ' ' + v + '%').join(', ')}.
공표 자료의 "60세 이상이 가장 높다"와 ${P.validation.lonelyOldHighest ? '맞습니다' : '맞지 않습니다'} (1인 가구와 고립을 거쳐 생긴 결과).

## 4. 설계 점검 (문헌 상관)

${tbl(V.design, '| 관계 | 문헌 | 모형 | 출처 |')}

일하는 사람 가운데 시간 빈곤: ${V.timePoor}% (상대 기준이라 검증값 없음). 게임 속 시민은 일과표의 근무 시간이 길어(주 45~50시간) 이 비율보다 높게 나옵니다.

## 5. 게임에 어떻게 녹였나

- 대화: "요즘 기분 어때요", "외로우세요", "힘드세요"를 물으면 그 시민의 오늘 상황(외로움, 일, 돈, 돌봄, 건강, 공부 스트레스, 시간 부족, 만족)으로 답합니다 (public/data/npc/stories.json mind).
- 말벗: 외로운 시민에게 말을 걸면 그날 외로움이 풀리고(부정 정서가 줄고 대사가 바뀜), 플레이어는 "정을 나눴어요" 기분 효과를 받습니다.
  서로 다른 3일 이상 찾아가면 그 시민에게 플레이어가 "어려울 때 연락할 사람"이 됩니다. 실제 개입 연구의 효과는 작으므로(L8) 게임 효과도 그 사람 하루 기분에만 둡니다.
- 시민으로 살아보기: 고른 시민의 마음 상태가 나의 생활 욕구의 시작값이 됩니다 (외로우면 친구 욕구가, 스트레스가 높으면 에너지와 재미가 낮게 시작).
- 상황판: 표본 시민의 오늘 기분과, 화면 속 시민 전체의 삶의 만족, 외로움, 고립, 스트레스를 공표 수치와 나란히 보여 줍니다.
- 타임머신: 사랑방, 공원, 마을버스가 줄인 고립 어르신 수에 이 모형의 고립에서 외로움으로 가는 몫을 곱해 "외로움이 줄어든 어르신"을 추정합니다.

## 6. 한계

- 공표 수치가 대부분 단일 문항 비율이라 UCLA 외로움 척도 점수나 성격 척도 평균을 직접 맞추지 못했습니다. 한국판 BFI-2(L5)의 규준 평균은 초록에 없어 성격 평균 이동은 국제 문헌값입니다.
- 정서의 소득 격차와 연령대별 성별 스트레스 차이는 공표 수치에 맞춘 값이라 검증이 아닙니다 (3절). 일터 변수(직무 요구, 고용 불안)로 같은 차이를 설명하는 것이 다음 단계입니다.
- 소득, 1인 가구, 고용률, 근로 시간 분포는 공표치를 단순화한 근사입니다.
- 정과 눈치는 한국 문화심리학의 개념을 대화와 행동의 색깔로 쓰는 해석 지표입니다. 측정, 진단, 평가에 쓰면 안 됩니다.
- 모형은 횡단 연관을 재현할 뿐 인과를 주장하지 않습니다. 게임 속 개입 효과(말벗, 타임머신)는 놀이용 가정입니다.

## 7. 출처

${Object.entries(SRC).map(([k, v]) => `- ${k}: ${v}`).join('\n')}
`;
writeFileSync(new URL('docs/research/PSYCHE.md', ROOT), md);
console.log('fitted MAE', P.validation.fittedMAE, 'held-out MAE', P.validation.heldOutMAE);
console.table(V.heldOut); console.log('lonely by age', V.lonelyByAge, 'design', V.design.map(x => x[2]));
