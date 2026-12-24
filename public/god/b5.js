// 플레이어 성격 5요인 추정 모형 (docs/research/PLAYER-B5.md). DOM 없는 순수 모듈이라 브라우저와 node(검증 스크립트) 모두에서 쓴다.
//
// 세 갈래 증거를 하나의 선형 가우스 측정 모형으로 묶어 베이즈 갱신(칼만 갱신)한다. 잠재 특성 theta = [O, C, E, A, N], z 점수.
//   사전분포: 인구 평균(나이, 성별을 알면 public/data/npc/psyche.json b5 문헌 이동), 공분산 I.
//   1) Mini-IPIP 20문항 (Donnellan et al. 2006, IPIP 공개 문항). 문항 y = lambda * theta_k + e, lambda 0.6
//      (네 문항 척도 alpha 약 0.70에서 역산한 평균 문항 부하), 응답 중심 3.2, 표준편차 1.0은 가정치(한국 규준 전).
//   2) 실제로 일어난 일에서 고른 말과 행동(moments.js)과 깃든 하루 장면 선택 = 상황판단검사(SJT) 문항. 선택지마다 붙인 열쇠(vignettes.json b5)를 같은 장면 선택지 평균과
//      비교해 표준화하고, 문항 하나의 타당도 r 0.2로 둔다 (Mussel et al. 2018: SJT 척도와 자기보고 수렴 r 0.4~0.5에서 역산).
//   3) 플레이 기록 (public/god/playlog.js). 행동 지표 하나와 특성의 상관을 문헌보다 보수적으로 0.08~0.15로 둔다
//      (Yee et al. 2011 WoW 행동과 성격, Shen et al. PARC 다중 시점 추론, Azucar et al. 2018 디지털 흔적 메타분석 r 약 0.3은 여러 지표를 합친 값).
//      지표 평균과 표준편차는 가정치다. 20분 이상 논 뒤에만 쓴다.
// 상관 r인 표준화 지표는 y = r * theta + e, var(e) = 1 - r^2 이다 (이변량 정규). 지표끼리의 오차 상관은 0으로 둔다(한계).
// 결과는 모형 추정이며 진단이나 심리 검사가 아니다.

export const T5 = ['O', 'C', 'E', 'A', 'N'];
const IX = { O: 0, C: 1, E: 2, A: 3, N: 4 };

// Mini-IPIP (Donnellan, Oswald, Baird, Lucas 2006). [특성, 방향, 한국어(비공식 번역, 검증 전), 영어 원문]
export const ITEMS = [
  ['E', 1, '나는 모임에서 분위기를 띄우는 사람이다', 'Am the life of the party'],
  ['A', 1, '나는 다른 사람의 감정에 공감한다', "Sympathize with others' feelings"],
  ['C', 1, '나는 해야 할 집안일을 바로 해치운다', 'Get chores done right away'],
  ['N', 1, '나는 기분이 자주 오르내린다', 'Have frequent mood swings'],
  ['O', 1, '나는 상상력이 풍부하다', 'Have a vivid imagination'],
  ['E', -1, '나는 말을 많이 하지 않는다', "Don't talk a lot"],
  ['A', -1, '나는 다른 사람의 문제에 관심이 없다', "Am not interested in other people's problems"],
  ['C', -1, '나는 물건을 제자리에 두는 것을 자주 잊는다', 'Often forget to put things back in their proper place'],
  ['N', -1, '나는 대부분의 시간 동안 느긋하다', 'Am relaxed most of the time'],
  ['O', -1, '나는 추상적인 생각에 관심이 없다', 'Am not interested in abstract ideas'],
  ['E', 1, '나는 모임에서 여러 사람과 이야기를 나눈다', 'Talk to a lot of different people at parties'],
  ['A', 1, '나는 다른 사람의 감정을 함께 느낀다', "Feel others' emotions"],
  ['C', 1, '나는 정돈된 것을 좋아한다', 'Like order'],
  ['N', 1, '나는 쉽게 속상해한다', 'Get upset easily'],
  ['O', -1, '나는 추상적인 생각을 이해하기 어렵다', 'Have difficulty understanding abstract ideas'],
  ['E', -1, '나는 주로 뒤로 물러나 있다', 'Keep in the background'],
  ['A', -1, '나는 다른 사람에게 별로 관심이 없다', 'Am not really interested in others'],
  ['C', -1, '나는 일을 엉망으로 만든다', 'Make a mess of things'],
  ['N', -1, '나는 우울한 기분이 드는 일이 드물다', 'Seldom feel blue'],
  ['O', -1, '나는 상상력이 좋지 않다', 'Do not have a good imagination'],
  // 20번부터: 정밀 검사용 나머지 30문항. 위 20문항과 합쳐 IPIP 5요인 표지 50문항(Goldberg 1992, ipip.ori.org, 공개 문항)이 된다.
  // 50문항 척도의 특성별 알파 약 .8~.9(10문항)는 문항 부하 약 .6~.65에 해당해 같은 lambda를 쓴다. 비공식 한국어 번역.
  ['E', 1, '나는 사람들 사이에 있으면 편안하다', 'Feel comfortable around people'],
  ['A', -1, '나는 다른 사람을 별로 걱정하지 않는다', 'Feel little concern for others'],
  ['C', 1, '나는 늘 준비가 되어 있다', 'Am always prepared'],
  ['N', 1, '나는 쉽게 스트레스를 받는다', 'Get stressed out easily'],
  ['O', 1, '나는 어휘가 풍부하다', 'Have a rich vocabulary'],
  ['E', 1, '나는 먼저 대화를 시작한다', 'Start conversations'],
  ['A', 1, '나는 사람에게 관심이 많다', 'Am interested in people'],
  ['C', -1, '나는 물건을 여기저기 늘어놓는다', 'Leave my belongings around'],
  ['N', 1, '나는 이것저것 걱정한다', 'Worry about things'],
  ['O', 1, '나는 좋은 아이디어를 잘 낸다', 'Have excellent ideas'],
  ['E', -1, '나는 할 말이 별로 없다', 'Have little to say'],
  ['A', -1, '나는 남을 모욕하는 말을 한다', 'Insult people'],
  ['C', 1, '나는 세부 사항을 꼼꼼히 챙긴다', 'Pay attention to details'],
  ['N', 1, '나는 쉽게 마음이 흔들린다', 'Am easily disturbed'],
  ['O', 1, '나는 이해가 빠르다', 'Am quick to understand things'],
  ['E', 1, '나는 관심의 중심이 되어도 괜찮다', "Don't mind being the center of attention"],
  ['A', 1, '나는 마음이 여리다', 'Have a soft heart'],
  ['C', -1, '나는 맡은 일을 피한다', 'Shirk my duties'],
  ['N', 1, '나는 기분이 자주 바뀐다', 'Change my mood a lot'],
  ['O', 1, '나는 어려운 단어를 쓴다', 'Use difficult words'],
  ['E', -1, '나는 남의 눈길을 끄는 것을 좋아하지 않는다', "Don't like to draw attention to myself"],
  ['A', 1, '나는 다른 사람을 위해 시간을 낸다', 'Take time out for others'],
  ['C', 1, '나는 일정대로 움직인다', 'Follow a schedule'],
  ['N', 1, '나는 쉽게 짜증이 난다', 'Get irritated easily'],
  ['O', 1, '나는 이런저런 생각에 잠기는 시간이 있다', 'Spend time reflecting on things'],
  ['E', -1, '나는 낯선 사람 앞에서 조용하다', 'Am quiet around strangers'],
  ['A', 1, '나는 사람들을 편하게 해 준다', 'Make people feel at ease'],
  ['C', 1, '나는 일을 빈틈없이 한다', 'Am exacting in my work'],
  ['N', 1, '나는 자주 울적하다', 'Often feel blue'],
  ['O', 1, '나는 아이디어가 넘친다', 'Am full of ideas'],
];
export const ITEM = { lambda: 0.6, center: 3.2, sd: 1.0 };
export const SJT_R = 0.2;
// 같은 상황을 되풀이해 겪으면 답도 비슷하다. 되풀이한 답끼리의 오차 상관(가정치): 버스에서 열 번 양보해도 독립된 증거 열 개가 아니다
export const SAME_R = 0.5;

// 플레이 기록 지표: [키, 이름, 변환(log이면 log1p), 가정 평균, 가정 표준편차, {특성: r}, 근거]
export const FEATS = [
  ['explore', '시간당 새로 가 본 500m 칸', 'log', Math.log1p(15), 0.8, { O: 0.15 }, 'Yee 2011, Shen et al.: 탐험과 개방성'],
  ['powers', '써 본 기능 종류 (권능)', 'lin', 4, 2.5, { O: 0.12 }, '새 기능 시도와 개방성 (경험 추구)'],
  ['social', '시간당 시민과 대화, 정 나누기', 'log', Math.log1p(2), 0.8, { E: 0.15, A: 0.08 }, 'Yee 2011: 외향성과 사회적 놀이'],
  ['together', '함께하기(멀티) 시간 비율', 'lin', 0.05, 0.15, { E: 0.12 }, '집단 놀이와 외향성 (Yee 2011)'],
  ['help', '시간당 돕기 (선물, 구급 소방 임무, 양보)', 'log', Math.log1p(0.5), 0.7, { A: 0.12 }, '친사회 행동과 친화성'],
  ['aggro', '시간당 수배, 차 빼앗기', 'log', Math.log1p(0.5), 0.8, { A: -0.15, C: -0.1 }, 'Yee 2011: PvP 공격성과 낮은 친화성'],
  ['done', '시간당 퀘스트, 오늘의 목적지 완료', 'log', Math.log1p(1), 0.7, { C: 0.1 }, '성취 지향과 성실성 (Yee 2011 업적)'],
];
export const MIN_PLAY_H = 1 / 3;

/** 사전분포. demo: { age, sx(0 남 1 여) } 를 알면 psyche.json b5 문헌 이동을 쓴다 */
export function prior(Pb5, demo = {}) {
  const mu = [0, 0, 0, 0, 0];
  if (Pb5 && demo.age > 0) {
    const d = (Math.min(80, Math.max(18, demo.age)) - 40) / 10, old = Math.max(0, demo.age - 60) / 10;
    T5.forEach((k, i) => { const m = Pb5[k]; mu[i] = m.age * d + (m.old || 0) * old + (demo.sx === 1 ? m.sex : 0); });
  }
  return { mu, S: T5.map((_, i) => T5.map((__, j) => (i === j ? 1 : 0))) };
}

// 스칼라 관측 하나로 갱신: y = h . theta + e, var(e) = R
function update(st, h, y, R) {
  const { mu, S } = st, Sh = S.map(r => r.reduce((a, v, j) => a + v * h[j], 0)), s = h.reduce((a, v, i) => a + v * Sh[i], 0) + R;
  const K = Sh.map(v => v / s), innov = y - h.reduce((a, v, i) => a + v * mu[i], 0);
  for (let i = 0; i < 5; i++) mu[i] += K[i] * innov;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) S[i][j] -= K[i] * Sh[j];
}
const unit = (k, r) => { const h = [0, 0, 0, 0, 0]; h[IX[k]] = r; return h; };

/** 장면 하나의 SJT 관측들: keys = 그 장면 선택지들의 b5 열쇠, pick = 고른 번호 */
export function sjtObs(keys, pick) {
  const out = [];
  for (const k of T5) {
    const v = keys.map(o => o?.[k] || 0), m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length);
    if (sd > 1e-6) out.push([k, (v[pick] - m) / sd]);
  }
  return out;
}
/** 플레이 기록 지표를 z 점수로. log: { hours, explore, powers, social, together(비율), help, aggro, done } (비율 지표는 시간당) */
export function featZ(log) {
  if (!log || !(log.hours >= MIN_PLAY_H)) return [];
  return FEATS.filter(f => log[f[0]] != null).map(f => {
    const x = f[0] === 'powers' || f[0] === 'together' ? log[f[0]] : log[f[0]] / log.hours, v = f[2] === 'log' ? Math.log1p(Math.max(0, x)) : x;
    return [f, Math.max(-3, Math.min(3, (v - f[3]) / f[4]))];
  });
}

/**
 * 추정. ev: { items: {문항번호: 1~5}, sjt: [[열쇠 배열, 고른 번호, 상황 이름(없어도 됨)], ...], log: 플레이 기록 요약, demo }
 * 돌려줌: { mu, S, sd, pct, lo, hi (80% 구간 백분위), rel (1 - 사후분산), n: 갈래별 관측 수 }
 */
export function estimate(ev, Pb5) {
  const st = prior(Pb5, ev.demo), n = { items: 0, sjt: 0, log: 0 };
  for (const [i, x] of Object.entries(ev.items || {})) {
    const it = ITEMS[+i]; if (!it || !(x >= 1 && x <= 5)) continue;
    const y = ((it[1] > 0 ? x : 6 - x) - ITEM.center) / ITEM.sd;
    update(st, unit(it[0], ITEM.lambda), y, 1 - ITEM.lambda ** 2); n.items++;
  }
  const same = new Map(); // 셋째 값(상황 이름)이 같은 답은 평균 하나로 묶는다. 오차분산 = (1 - r^2)(rho + (1 - rho) / m)
  for (const [keys, pick, id] of ev.sjt || []) for (const [k, y] of sjtObs(keys, pick)) {
    n.sjt++; const g = id == null ? Symbol() : id + '/' + k, q = same.get(g); if (q) { q[1] += y; q[2]++; } else same.set(g, [k, y, 1]);
  }
  for (const [k, sum, m] of same.values()) update(st, unit(k, SJT_R), sum / m, (1 - SJT_R ** 2) * (SAME_R + (1 - SAME_R) / m));
  for (const [f, z] of featZ(ev.log)) {
    const h = [0, 0, 0, 0, 0]; let r2 = 0;
    for (const [k, r] of Object.entries(f[5])) { h[IX[k]] = r; r2 += r * r; }
    update(st, h, z, 1 - r2); n.log++;
  }
  const sd = st.S.map((r, i) => Math.sqrt(Math.max(1e-9, r[i])));
  return { mu: st.mu, S: st.S, sd, pct: st.mu.map(m => 100 * Phi(m)), lo: st.mu.map((m, i) => 100 * Phi(m - 1.2816 * sd[i])), hi: st.mu.map((m, i) => 100 * Phi(m + 1.2816 * sd[i])), rel: sd.map(s => 1 - s * s), n };
}

// 표준정규 누적분포 (Abramowitz and Stegun 7.1.26)
export function Phi(x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2), e = Math.exp(-x * x / 2);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * e;
  return x >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}
const chol = S => { const L = S.map(r => r.map(() => 0)); for (let i = 0; i < 5; i++) for (let j = 0; j <= i; j++) { let s = S[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(Math.max(1e-12, s)) : s / L[j][j]; } return L; };
export const rng = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const gauss = r => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
const sig = x => 1 / (1 + Math.exp(-x));

/**
 * 예측 모델: 추정된 성격 분포를 시민 마음 모형(public/npc/psyche.js와 같은 식, psyche.json 보정값)에 넣어
 * 삶의 만족, 외로움, 사회적 고립, 스트레스, 대인 신뢰를 몬테카를로로 예측한다. cond: { band(0~4 연령대), alone, sx }
 * 돌려줌: 항목별 { m 평균, lo, hi (80% 구간), base 같은 조건의 인구 평균 }
 */
export function predict(P, est, cond = {}, N = 1500, seed = 7) {
  const F = P.fit, K = P.beta, b = cond.band ?? 1, b4 = Math.min(3, b), alone = cond.alone ? 1 : 0, ties = 2, li = 0, r = rng(seed), L = chol(est.S);
  const one = (th, z) => {
    const [O, C, E, A, N] = th;
    const pIso = sig(F.iso[b] + K.iso.N * N + K.iso.E * E + K.iso.A * A + K.iso.alone * alone + K.iso.ties * ties + K.iso.inc * li);
    const lon = iso => sig(F.lonely + K.lonely.N * N + K.lonely.E * E + K.lonely.alone * alone + K.lonely.iso * iso + K.lonely.ties * ties);
    const pLon = pIso * lon(1) + (1 - pIso) * lon(0);
    const sf = cond.sx === 1 ? (Array.isArray(F.stressF) ? F.stressF[b4] : F.stressF) : 0;
    const pStr = sig(F.stress[b4] + sf + K.stress.N * N + K.stress.inc * li);
    const ls = Math.min(10, Math.max(0, F.ls[b] + K.ls.N * N + K.ls.E * E + K.ls.C * C + K.ls.A * A + K.ls.O * O + K.ls.iso * pIso + K.ls.alone * alone + K.ls.e * z));
    const pTr = pIso * sig(F.trust + K.trust.A * A + K.trust.E * E + K.trust.N * N + K.trust.iso) + (1 - pIso) * sig(F.trust + K.trust.A * A + K.trust.E * E + K.trust.N * N);
    return { ls, lonely: pLon, iso: pIso, stress: pStr, trust: pTr };
  };
  const acc = {}, base = {};
  for (let s = 0; s < N; s++) {
    const g = [0, 1, 2, 3, 4].map(() => gauss(r)), th = est.mu.map((m, i) => m + L[i].reduce((a, v, k) => a + v * g[k], 0));
    const z = gauss(r), o = one(th, z), o0 = one([0, 1, 2, 3, 4].map(() => gauss(r)), z); // 같은 개인 잔차(공통 난수)로 비교
    for (const k in o) { (acc[k] ||= []).push(o[k]); (base[k] ||= []).push(o0[k]); }
  }
  const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  return Object.fromEntries(Object.keys(acc).map(k => [k, { m: mean(acc[k]), lo: q(acc[k], 0.1), hi: q(acc[k], 0.9), base: mean(base[k]) }]));
}

// ---- 플레이가 문항 답을 미리 채우고, 꼭 필요한 문항만 묻는다 (컴퓨터 적응형 검사, CAT) ----
// 지금 사후분포에서 문항 i의 응답(1~5) 예측 분포: 응답 = center + sd * (방향 * lambda * theta + e) 를 반올림.
export const MINI = 20; // 기본 검사는 Mini-IPIP 20문항까지만, 정밀 검사는 ITEMS 전체(50)
export const SD_STOP = 0.65; // 이 특성의 사후 표준편차가 이보다 작으면 그 특성 문항은 묻지 않아도 된다
export function itemPredict(est, i) {
  const it = ITEMS[i], k = IX[it[0]], L = ITEM.lambda, m = ITEM.center + ITEM.sd * L * est.mu[k] * it[1], s = ITEM.sd * Math.sqrt(L * L * est.S[k][k] + 1 - L * L);
  const p = [1, 2, 3, 4, 5].map(x => Phi(((x === 5 ? 99 : x + 0.5) - m) / s) - Phi(((x === 1 ? -99 : x - 0.5) - m) / s));
  const best = p.indexOf(Math.max(...p)) + 1;
  return { mean: m, p, best, conf: p[best - 1] };
}
/** 문항 하나를 더 물었을 때 그 특성의 사후분산이 줄어드는 양 (선형 가우스에서 응답과 무관하게 정해진다) */
export function itemGain(est, i) { const k = IX[ITEMS[i][0]], v = est.S[k][k], L = ITEM.lambda; return L * L * v * v / (L * L * v + 1 - L * L); }
/** 다음에 물을 문항: 안 답한 문항 중 정보 이득이 가장 큰 것. 그 특성이 이미 충분히 확실하면 -1 */
export function nextItem(est, answered = {}, max = MINI) {
  let bi = -1, bg = -1;
  ITEMS.forEach((it, i) => { if (i >= max || answered[i] != null) return; const k = IX[it[0]]; if (Math.sqrt(est.S[k][k]) < SD_STOP) return; const g = itemGain(est, i); if (g > bg + 1e-12) { bg = g; bi = i; } });
  return bi;
}
/** Mini-IPIP 척도 점수: 특성별 답한 문항의 평균(1~5, 역채점 반영) */
export function scaleScores(items = {}) {
  const acc = Object.fromEntries(T5.map(k => [k, []]));
  for (const [i, x] of Object.entries(items)) { const it = ITEMS[+i]; if (it && x >= 1 && x <= 5) acc[it[0]].push(it[1] > 0 ? x : 6 - x); }
  return Object.fromEntries(T5.map(k => [k, acc[k].length ? { m: acc[k].reduce((a, b) => a + b, 0) / acc[k].length, n: acc[k].length } : null]));
}

// ---- 여러 평가를 한 번에: Big Five 사후분포를 다른 체계로 옮긴다 (새 질문 없음) ----
// 각 축은 표준화 점수 d = w . theta + sqrt(1 - w.w) e 로 둔다 (w = 문헌 상관). 사후 N(mu, S)에서
// P(d > 0) = Phi(w.mu / sqrt(w'Sw + 1 - w.w)). 남은 잡음(1 - w.w)까지 넣었으므로 "그 검사를 실제로 받으면 이쪽이 나올 확률"이다.
// 4글자 유형: McCrae & Costa 1989 (J Pers 57:17) 남녀 표본에서 EI-외향성, SN-개방성 |r| 약 .7, TF-친화성 약 .44, JP-성실성 약 .49.
//   공식 MBTI 검사가 아니라 Big Five에서 환산한 추정이다. 중앙값을 0으로 둔다.
export const TYPE4 = [['E', 'I', { E: 0.74 }], ['N', 'S', { O: 0.72 }], ['F', 'T', { A: 0.44 }], ['J', 'P', { C: 0.49 }]];
// 직업 흥미 RIASEC (Holland): Larson, Rottinghaus, Borgen 2002 메타분석과 Mount 외 2005가 보고한 범위 안의 대표값.
//   예술형-개방성 .48, 진취형-외향성 .41, 사회형-외향성 .31, 탐구형-개방성 .28, 관습형-성실성 .22, 진취형-성실성 .22. 현실형은 성격과 거의 무관(.1 미만).
export const RIASEC = [['R', { O: 0.08 }], ['I', { O: 0.28 }], ['A', { O: 0.48 }], ['S', { E: 0.31, A: 0.19, O: 0.12 }], ['E', { E: 0.41, C: 0.22 }], ['C', { C: 0.22, O: -0.1 }]];
const proj = (est, w) => {
  const v = [0, 0, 0, 0, 0]; for (const k in w) v[IX[k]] = w[k];
  const m = v.reduce((a, x, i) => a + x * est.mu[i], 0), q = v.reduce((a, x, i) => a + x * v.reduce((b, y, j) => b + y * est.S[i][j], 0), 0), ww = v.reduce((a, x) => a + x * x, 0);
  return { m, p: Phi(m / Math.sqrt(q + 1 - ww)) };
};
/** { type: 'INFJ', p: [P(첫 글자) x4], sure: 네 글자가 모두 맞을 확률, riasec: [[글자, 백분위 0~100]] 높은 순, code: 'ASI' } */
export function profiles(est) {
  const p = TYPE4.map(([a, , w]) => proj(est, w).p), type = TYPE4.map(([a, b], i) => (p[i] >= 0.5 ? a : b)).join('');
  const sure = p.reduce((a, x) => a * Math.max(x, 1 - x), 1);
  const riasec = RIASEC.map(([k, w]) => [k, 100 * proj(est, w).p]).sort((x, y) => y[1] - x[1]);
  return { type, p, sure, riasec, code: riasec.slice(0, 3).map(x => x[0]).join('') };
}
