// KO-OP social problem lab: shared model (Node bake research/seoulsim/social.mjs and the game window public/social/social.js)
// Every number that is not measured data is in ASSUME with its basis in ASSUME.why; measured facts are in FACTS with a source.

export const FACTS = {
  seoulOhca: { label: 'Seoul cardiac arrest patients transported by 119 (2022)', v: 4174, src: '서울시 안전총괄실 보도, 2022년 119 구급대 심정지 이송 4,174명 (62.9% 가정)' },
  ohcaHomeShare: { label: 'Share of Seoul cardiac arrests at home (2022)', v: 0.629, src: '서울시 안전총괄실 보도, 2022년' },
  ohcaSurvival: { label: 'Cardiac arrest survival to discharge, Korea (2025)', v: 0.095, src: '질병관리청, 소방청 2025년 급성심장정지조사 통계 보도자료 2026-12-03 (생존율 9.5%, 2024년 9.2%)' },
  bystanderCpr: { label: 'Bystander CPR rate, Korea (2025)', v: 0.338, src: '질병관리청, 소방청 2025년 급성심장정지조사 통계 보도자료 2026-12-03 (일반인 심폐소생술 시행률 33.8%)' },
  survivalByCpr: { label: 'Survival with and without bystander CPR, Korea (2024, observational)', v: [0.144, 0.061], src: '질병관리청 보도자료 2025-12-09 (시행 14.4%, 미시행 6.1%); confounded by witnessed status and place, used only as a sanity check' },
  seoulShelters: { label: 'Seoul cooling shelters operated (2025)', v: 3770, src: '내 손안에 서울 2025-07-31, 무더위쉼터 3,770여 곳' },
  seoulCheckIn: { label: 'Seoul households in smart check-in care', v: 45000, src: '내 손안에 서울, AI 스마트 안부확인 고립위험 4만5천 가구' },
  semiBasement: { label: 'Seoul semi-basement households (end of 2021)', v: 202741, flood100: 15102, repeatTop: ['동작구', '양천구', '관악구', '강서구', '서초구'], src: '서울연구원 서울시 반지하주택 유형과 침수위험 해소방안 (뉴시스 2023-07-22 보도): 반지하 202,741가구, 시간당 100mm 침수예상 15,102가구, 2회 이상 침수 흔적 상위 동작 양천 관악 강서 서초' },
  dorm: { label: 'Korean extinction risk index', src: '한국고용정보원 지방소멸 위험지수 (20~39세 여성 인구 / 65세 이상 인구, 0.5 미만 위험, 0.2 미만 고위험)' },
};

export const ASSUME = {
  // relative cardiac arrest incidence by age, highest first: [min age, weight]
  ohcaRateByAge: [[80, 30], [70, 14], [60, 6], [50, 3], [40, 1.4], [20, 0.4], [0, 0.08]],
  ambulanceKmh: 30, ambulanceKmhPeak: 22, detour: 1.35, callToDispatchMin: 1.2, turnoutMin: 1.0, nearestBusy: 0.2, onSceneMin: 12,
  bystanderCpr: FACTS.bystanderCpr.v, bystanderCprStartMin: 2.0,
  survivalModel: 'logistic survival in the collapse to CPR and collapse to defibrillation intervals (Valenzuela et al. 1997: 1 / (1 + exp(-0.260 + 0.106 CPR + 0.139 defib))), times 1% loss per minute from the first shock to the emergency department',
  valB0: -0.260, valCpr: 0.106, valDefib: 0.139, decayToEr: 0.99,
  appAccept: 0.15, appMaxReach: 0.42, appRadiusM: 500, appAlertMin: 1.5, appWalkMps: 1.4, appAedShare: 0.5, appAedExtraMin: 2,
  cprLevels: [0.338, 0.4, 0.5, 0.6], appLevels: [0, 0.01, 0.02, 0.05],
  shelterWalkM: 400, clinicM: 1000, hubParticipation: 0.25, maxNewSites: 10, maxBankShelters: 40,
  daycareM: 1000, publicSeatTarget: 0.5, newDaycareSeats: 60,
  walkMaxM: 1200, walkKmh: 4.5, transitAccessMin: 12, transitKmh: 24, transitDetour: 1.25, sameChunkM: 400, longCommuteMin: 40, newHomes: 3000, nearJobM: 2500,
  streamReachM: 800, evacWalkM: 500, hospitalKmh: 50,
  why: {
    daycareM: 'catchment of the two step floating catchment method, about a 15 minute walk with a stroller',
    publicSeatTarget: 'public daycare seats per child aged 0 to 4 taken as enough; Seoul policy aimed at half of children in public centres, assumed',
    newDaycareSeats: 'typical capacity of a new public daycare centre in an apartment complex, assumed',
    transitKmh: 'door to door speed of bus and subway trips in Seoul including transfers, assumed; access and waiting time added separately',
    newHomes: 'homes in one new complex near jobs; each home takes one long distance commuter who works within reach, assumed',
    streamReachM: 'only points within this distance of a stream or drain can be flood prone; the height threshold above the stream (HAND index, Renno et al. 2008) is calibrated',
    evacWalkM: 'distance a person over 75 or a small child can be moved to a shelter at night in heavy rain, assumed',
    hospitalKmh: 'average road speed between towns for the hospital access proxy, assumed',
    ohcaRateByAge: 'shape of age specific incidence in Korean registry reports, scaled; only relative weights matter',
    ambulanceKmh: 'siren driving on Seoul arterials, assumed; peak 7 to 10 and 17 to 20 h slower',
    detour: 'road distance over straight line distance in a grid city, assumed',
    nearestBusy: 'probability the nearest unit is already on a call and the second nearest comes, assumed',
    onSceneMin: 'scene time before transport, assumed',
    survivalModel: 'coefficients of the published logistic model of Valenzuela et al. 1997 (Circulation 96:3308, witnessed VF arrests in Tucson); replaced on 2026-12-11 an exponential rule of thumb (10% and 3.5% per minute) that gave a CPR survival ratio of only 1.3; the shape is kept and the level is calibrated to the reported Korean survival rate; decay to the emergency department assumed',
    appAccept: 'share of alerted enrolled responders who accept, are free and actually set off, assumed',
    appMaxReach: 'cap on the share of cases where a volunteer arrives before the ambulance: 42% of cardiac arrests in Copenhagen (Andelius et al. 2020, J Am Coll Cardiol), 85% of calls on a rural Danish island (Sarkisian et al. 2020, Resuscitation); urban value used. Survival benefit is not established: the Stockholm trial (Ringh et al. 2015) raised bystander CPR but its survival difference was not significant',
    shelterWalkM: 'straight line radius for about a 10 minute walk at older pedestrian speed with detours',
    hubParticipation: 'share of isolated older people within reach who join a new programme, assumed',
  },
};

// Expected survival of one case. tAmb: ambulance arrival (min), tEr: arrival at the emergency department,
// cpr: bystander CPR probability, app: share of adults enrolled in a responder app, awakeDensity: awake adults per m2 nearby,
// homeShare: share of this cell-hour's cases at home (responders reach homes less: building entry, assumed half).
export function emsSurvival({ tAmb, tEr, cpr, app = 0, awakeDensity = 0, homeShare = 0 }, A = ASSUME) {
  const lnE = Math.log(A.decayToEr);
  const s = (tC, tD) => Math.exp(lnE * Math.max(0, tEr - tD)) / (1 + Math.exp(A.valB0 + A.valCpr * Math.min(tC, tD) + A.valDefib * tD));
  const tA = tAmb + 1; // to the patient's side
  let pR = 0, tR = Infinity;
  if (app > 0 && awakeDensity > 0) {
    const rho = awakeDensity * app * A.appAccept, r = A.appRadiusM;
    const lam = rho * Math.PI * r * r * (1 - 0.5 * homeShare);
    pR = A.appMaxReach * (1 - Math.exp(-lam));
    const dist = Math.min(r, 0.5 / Math.sqrt(rho)) * A.detour;
    tR = A.appAlertMin + dist / A.appWalkMps / 60;
  }
  const tB = A.bystanderCprStartMin;
  const viaR = (tC0) => { if (tR >= tC0 && tR >= tA) return s(tC0, tA); const tC = Math.min(tC0, tR), tD = Math.min(tA, tR + A.appAedExtraMin); return A.appAedShare * s(tC, tD) + (1 - A.appAedShare) * s(tC, tA); };
  const noB = (1 - pR) * s(tA, tA) + pR * viaR(tA), yesB = (1 - pR) * s(tB, tA) + pR * viaR(tB);
  return cpr * yesB + (1 - cpr) * noB;
}

// Greedy site selection.
// gain mode: gain(site, chosen) returns the objective with site added; prefilter(site) scores candidates, top `keep` are tried.
// cover mode: cover(site) returns the items the site would cover; w(item) their weight; covered items are removed.
export function greedySites({ k, cands, gain, base = 0, prefilter, keep = 50, cover, w = () => 1 }) {
  const out = [];
  if (cover) {
    const sets = cands.map(c => cover(c)), done = new Set(); let cum = 0, cumN = 0;
    for (let step = 0; step < k; step++) {
      let best = -1, bv = 0, bn = 0;
      sets.forEach((set, j) => { let v = 0, n = 0; for (const it of set) if (!done.has(it)) { v += w(it); n++; } if (v > bv) { bv = v; bn = n; best = j; } });
      if (best < 0) break;
      for (const it of sets[best]) done.add(it);
      cum += bv; cumN += bn; out.push({ site: cands[best], gain: bv, cum, gainN: bn, cumN });
    }
    return out;
  }
  let pool = cands.map((c, j) => [prefilter ? prefilter(c) : 0, j]).sort((a, b) => b[0] - a[0]).slice(0, keep).map(x => x[1]);
  const chosen = []; let cur = base;
  for (let step = 0; step < k && pool.length; step++) {
    let best = -1, bv = -Infinity;
    for (const j of pool) { const v = gain(cands[j], chosen); if (v > bv) { bv = v; best = j; } }
    if (best < 0 || bv <= cur) break;
    chosen.push(cands[best]); out.push({ site: cands[best], gain: bv - cur, cum: bv - base }); cur = bv;
    pool = pool.filter(j => j !== best);
  }
  return out;
}

// Heat map colour ramps for the game window
export const RAMP = {
  bad: v => { const t = Math.max(0, Math.min(1, v)); const a = [[34, 197, 94], [234, 179, 8], [249, 115, 22], [220, 38, 38]]; const x = t * 3, i = Math.min(2, Math.floor(x)), f = x - i; return a[i].map((c, k) => Math.round(c + (a[i + 1][k] - c) * f)); },
  need: v => { const t = Math.max(0, Math.min(1, v)); return [Math.round(30 + 200 * t), Math.round(41 + 60 * t), Math.round(59 + 120 * (1 - t))]; },
};

// 지점 목록 압축: [위도, 경도, 종류?] 배열을 위도순으로 정렬해 1e-4도(약 10 m) 정수 차분으로 저장한다 (지도 점 표시용).
// 이름은 화면에 쓰지 않으므로 싣지 않는다. 종류는 K 목록의 번호로 둔다.
export function packPts(list, q = 1e4) {
  const o = list.map((r, i) => [Math.round(r[0] * q), Math.round(r[1] * q), r[2], i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const K = [...new Set(o.map(r => r[2]).filter(v => v != null))], la = [], lo = [], k = [];
  let pa = 0, po = 0;
  for (const r of o) { la.push(r[0] - pa); lo.push(r[1] - po); pa = r[0]; po = r[1]; if (K.length) k.push(K.indexOf(r[2])); }
  return { q, la, lo, ...(K.length ? { K, k } : {}), order: o.map(r => r[3]) };
}
export function unpackPts(p) {
  if (Array.isArray(p)) return p;
  const out = []; let a = 0, b = 0;
  for (let i = 0; i < p.la.length; i++) { a += p.la[i]; b += p.lo[i]; out.push(p.K ? [a / p.q, b / p.q, p.K[p.k[i]]] : [a / p.q, b / p.q]); }
  return out;
}
