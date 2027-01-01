// KO-OP 전국 국정 모형: 중앙정부 예산, 광역(시도), 기초(시군구) 공공 서비스 부하와 주민 만족도.
// 순수 함수. research/seoulsim/governance-korea.mjs 가 public/data/gov/korea-gov.json 을 굽고,
// public/gov/gov.js 가 같은 코드로 정책 슬라이더 결과를 다시 계산한다.
// 서울 25개 구의 자세한 모형(gov-model.js, 합성 시민 이동 포함)과 달리 전국 모형은 주민등록 인구, 면적, 시설 수만 쓴다.
// 총예산 외의 계수는 모두 모형 가정이며 결과는 비교용 지수다.

export const NSERVICES = [
  // id, label, national sector
  ['police', '치안', 'safety'], ['fire', '소방 구급', 'safety'], ['health', '의료', 'health'],
  ['school', '학교', 'edu'], ['admin', '주민 행정', 'admin'], ['library', '도서관', 'admin'],
];
export const NSECTORS = [
  ['welfare', '보건 복지 고용'], ['health', '의료 인프라'], ['edu', '교육'], ['safety', '공공질서 안전'],
  ['soc', '교통 SOC'], ['admin', '일반 지방행정'], ['defense', '국방 외교'], ['industry', '산업 R&D'],
];
// 기본 분야 비중 (모형 가정, 합 1)
export const NDEFAULT_SHARE = { welfare: 0.34, health: 0.04, edu: 0.14, safety: 0.04, soc: 0.04, admin: 0.18, defense: 0.1, industry: 0.12 };
export const NDEFAULT = { tax: 0, local: 0, balance: 0.3, share: { ...NDEFAULT_SHARE } };
export const NLIMITS = { tax: [-0.1, 0.1], local: [-0.1, 0.1], balance: [0, 1] };
export const NK = {
  areaPeople: 300,      // 소방 구급 수요에서 면적 1 km2 를 사람 300명 몫으로 본다 (출동 거리, 가정)
  budgetReturn: 0.7, balanceMax: 0.4, base: 60, scale: 16, spread: 15,
  w: [0.22, 0.16, 0.24, 0.18, 0.1, 0.1],       // 서비스 가중치 (NSERVICES 순서)
  welfare: 0.5, soc: 0.6, nation: 0.25, taxCost: 1.8,
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function phiN(x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x / 2);
  return x >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}
export function normNation(p = {}) {
  const o = { ...NDEFAULT, ...p, share: { ...NDEFAULT_SHARE, ...(p.share || {}) } };
  for (const [k, [a, b]] of Object.entries(NLIMITS)) o[k] = clamp(+o[k] || 0, a, b);
  let s = 0; for (const [id] of NSECTORS) s += o.share[id] = Math.max(0.01, +o.share[id] || 0);
  for (const [id] of NSECTORS) o.share[id] /= s;
  return o;
}
// 수요: 인구, 소방은 면적 보정
// 수요: 인구 + 면적(이동 거리) 보정. 1 km2 를 소방 300명, 치안 의료 120명, 학교 60명 몫으로 본다 (가정)
const AREA_W = { fire: 1, police: 0.4, health: 0.4, school: 0.2 };
export const demandOf = u => NSERVICES.map(([id]) => u.pop + NK.areaPeople * (AREA_W[id] || 0) * u.area);

export function nationBudget(K, p) {
  const B0 = K.nation.budget0, rev = B0 * (1 + p.tax), localShare = K.nation.localShare0 + p.local;
  const sector = {}, mult = {};
  for (const [id] of NSECTORS) {
    // 지방 이전 비중이 오르면 지방 서비스 분야(의료, 교육, 안전, 행정)에 돈이 더 가고 중앙 분야는 줄어든다
    const localish = id === 'health' || id === 'edu' || id === 'safety' || id === 'admin';
    const tilt = localish ? (1 + p.local / K.nation.localShare0) : (1 - p.local / (1 - K.nation.localShare0));
    sector[id] = rev * p.share[id] * tilt;
    mult[id] = Math.pow(Math.max(1e-6, sector[id] / (B0 * NDEFAULT_SHARE[id])), NK.budgetReturn);
  }
  return { revenue: rev, localShare, sector, mult };
}

export function evaluateNation(K, policy) {
  const p = normNation(policy), U = K.units, S = NSERVICES.length, bud = nationBudget(K, p);
  const dem = U.map(demandOf);
  const ref = NSERVICES.map((_, k) => { let a = 0, b = 0; U.forEach((u, i) => { a += dem[i][k]; b += u.cap[k]; }); return a / b; });
  const base = U.map((u, i) => NSERVICES.map((_, k) => (dem[i][k] / u.cap[k]) / ref[k]));
  const cap = U.map((u, i) => NSERVICES.map(([, , sec], k) => u.cap[k] * bud.mult[sec] * (1 + p.balance * NK.balanceMax * clamp(Math.log2(base[i][k]), -1, 1.7))));
  for (let k = 0; k < S; k++) { let want = 0, got = 0; U.forEach((u, i) => { want += u.cap[k] * bud.mult[NSERVICES[k][2]]; got += cap[i][k]; }); U.forEach((_, i) => { cap[i][k] *= want / got; }); }
  // 교통 SOC 는 넓고 인구가 적은 곳(접근성 부족)에 효과가 크다
  const rural = U.map(u => clamp(Math.log10(Math.max(1, u.area * 1000 / u.pop)), 0, 2) / 2);
  const welfare = NK.welfare * Math.log2(bud.mult.welfare), soc = NK.soc * Math.log2(bud.mult.soc), nat = NK.nation * (Math.log2(bud.mult.defense) + Math.log2(bud.mult.industry)) / 2;
  const sido = new Map(); let N = 0, SAT = 0, APP = 0;
  const units = U.map((u, i) => {
    const load = NSERVICES.map((_, k) => (dem[i][k] / cap[i][k]) / ref[k]);
    const parts = NSERVICES.map(([id], k) => [id, -NK.w[k] * clamp(Math.log2(load[k]), -1.5, 1.5)]);
    parts.push(['soc', soc * (0.3 + rural[i]) - 0.45 * (rural[i] - 0.3)], ['welfare', welfare], ['tax', -NK.taxCost * p.tax]);
    let sc = nat; for (const [, v] of parts) sc += v;
    const sat = clamp(NK.base + NK.scale * sc, 0, 100), app = phiN((sat - 50) / NK.spread);
    const worst = [...parts].sort((a, b) => a[1] - b[1])[0];
    const s = sido.get(u.sido) || { name: u.sido, pop: 0, sat: 0, app: 0, n: 0 }; s.pop += u.pop; s.sat += u.pop * sat; s.app += u.pop * app; s.n++; sido.set(u.sido, s);
    N += u.pop; SAT += u.pop * sat; APP += u.pop * app;
    return { name: u.name, sido: u.sido, load: load.map(v => +v.toFixed(3)), sat: +sat.toFixed(1), approval: +app.toFixed(3), top: worst[1] < -0.03 ? worst[0] : null };
  });
  return {
    policy: p, budget: bud, units,
    sido: [...sido.values()].map(s => ({ name: s.name, pop: s.pop, n: s.n, sat: +(s.sat / s.pop).toFixed(1), approval: +(s.app / s.pop).toFixed(3) })),
    nation: { pop: N, sat: +(SAT / N).toFixed(1), approval: +(APP / N).toFixed(3) },
  };
}
export function compareNation(K, policy) {
  const a = evaluateNation(K, NDEFAULT), b = evaluateNation(K, policy);
  return { a, b, sat: +(b.nation.sat - a.nation.sat).toFixed(2), approval: +(b.nation.approval - a.nation.approval).toFixed(4), revenue: b.budget.revenue - a.budget.revenue,
    sido: b.sido.map((s, i) => ({ name: s.name, sat: +(s.sat - a.sido[i].sat).toFixed(2) })) };
}
export const NCOMPLAINT = { police: '치안 인력', fire: '소방 구급 거리', health: '병원 접근', school: '학교 부족', admin: '행정 창구', library: '도서관 부족', soc: '교통 접근성', welfare: '복지 축소', tax: '세금 부담' };
