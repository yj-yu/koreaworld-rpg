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
  const clamp01 = v => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);
  const nonNeg = v => (Number.isFinite(v) && v > 0 ? v : 0);
  const ta0 = nonNeg(tAmb), te0 = Math.max(ta0, nonNeg(tEr));
  const cpr0 = clamp01(cpr), app0 = clamp01(app), rho0 = nonNeg(awakeDensity), hs0 = clamp01(homeShare);
  const lnE = Math.log(A.decayToEr);
  const s = (tC, tD) => Math.exp(lnE * Math.max(0, te0 - tD)) / (1 + Math.exp(A.valB0 + A.valCpr * Math.min(tC, tD) + A.valDefib * tD));
  const tA = ta0 + 1; // to the patient's side
  let pR = 0, tR = Infinity;
  if (app0 > 0 && rho0 > 0) {
    const rho = rho0 * app0 * A.appAccept, r = A.appRadiusM;
    const lam = rho * Math.PI * r * r * (1 - 0.5 * hs0);
    pR = A.appMaxReach * (1 - Math.exp(-lam));
    const dist = Math.min(r, 0.5 / Math.sqrt(rho)) * A.detour;
    tR = A.appAlertMin + dist / A.appWalkMps / 60;
  }
  const tB = A.bystanderCprStartMin;
  const viaR = (tC0) => { if (tR >= tC0 && tR >= tA) return s(tC0, tA); const tC = Math.min(tC0, tR), tD = Math.min(tA, tR + A.appAedExtraMin); return A.appAedShare * s(tC, tD) + (1 - A.appAedShare) * s(tC, tA); };
  const noB = (1 - pR) * s(tA, tA) + pR * viaR(tA), yesB = (1 - pR) * s(tB, tA) + pR * viaR(tB);
  return cpr0 * yesB + (1 - cpr0) * noB;
}

// Greedy site selection.
// gain mode: gain(site, chosen) returns the objective with site added; prefilter(site) scores candidates, top `keep` are tried.
// cover mode: cover(site) returns the items the site would cover; w(item) their weight; covered items are removed.
export function greedySites({ k, cands, gain, base = 0, prefilter, keep = 50, cover, w = () => 1 }) {
  const out = [];
  if (!k || k <= 0 || !Array.isArray(cands) || !cands.length) return out;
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
  bad: v => { const t = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0; const a = [[34, 197, 94], [234, 179, 8], [249, 115, 22], [220, 38, 38]]; const x = t * 3, i = Math.min(2, Math.floor(x)), f = x - i; return a[i].map((c, k) => Math.round(c + (a[i + 1][k] - c) * f)); },
  need: v => { const t = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0; return [Math.round(30 + 200 * t), Math.round(41 + 60 * t), Math.round(59 + 120 * (1 - t))]; },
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
  if (!p) return [];
  if (Array.isArray(p)) return p;
  if (!Array.isArray(p.la) || !Array.isArray(p.lo)) return [];
  const out = []; let a = 0, b = 0;
  for (let i = 0; i < p.la.length; i++) { a += p.la[i]; b += p.lo[i]; out.push(p.K ? [a / p.q, b / p.q, p.K[p.k[i]]] : [a / p.q, b / p.q]); }
  return out;
}

// 전국 한국어 말투(존댓말/반말), 지역별 동네 화제, 유한 크기 관계망 및 소문 확산 모형
export function pickSpeechRegister({ speakerAge = 30, listenerAge = 30, closeness = 0, formal = false } = {}) {
  const sa = Number.isFinite(speakerAge) ? Math.max(5, speakerAge) : 30;
  const la = Number.isFinite(listenerAge) ? Math.max(5, listenerAge) : 30;
  const cl = Number.isFinite(closeness) ? Math.max(0, Math.min(1, closeness)) : 0;
  if (formal) return 'hapsyo';
  if (sa <= 15 && la <= 15 && cl >= 0.35) return 'banmal';
  if (cl >= 0.72 && Math.abs(sa - la) <= 2) return 'banmal';
  if (sa >= 20 && la <= 14 && cl >= 0.6) return 'banmal';
  if (la - sa >= 25 && cl < 0.55) return 'hapsyo';
  return 'haeyo';
}

export function honorificTitle({ speakerAge = 30, listenerAge = 30, closeness = 0 } = {}) {
  const sa = Number.isFinite(speakerAge) ? speakerAge : 30;
  const la = Number.isFinite(listenerAge) ? listenerAge : 30;
  const cl = Number.isFinite(closeness) ? Math.max(0, Math.min(1, closeness)) : 0;
  if (la >= 65 && la - sa >= 15) return { ko: '어르신', en: 'Elder' };
  if (la <= 18 && sa >= 22) return { ko: '학생', en: 'Student' };
  if (cl >= 0.72 && Math.abs(sa - la) <= 2) return { ko: '친구', en: 'Friend' };
  return { ko: '이웃분', en: 'Neighbor' };
}

const REGION_ALIASES = {
  서울특별시: '서울', 부산광역시: '부산', 대구광역시: '대구', 인천광역시: '인천',
  광주광역시: '광주', 대전광역시: '대전', 울산광역시: '울산', 세종특별자치시: '세종',
  경기도: '경기', 강원특별자치도: '강원', 강원도: '강원', 충청북도: '충북', 충청남도: '충남',
  전북특별자치도: '전북', 전라북도: '전북', 전라남도: '전남', 경상북도: '경북', 경상남도: '경남',
  제주특별자치도: '제주', 제주도: '제주',
};

export function normalizeRegion(region) {
  const s = String(region || '').trim();
  if (!s) return '전국';
  if (REGION_ALIASES[s]) return REGION_ALIASES[s];
  for (const k of Object.keys(REGION_TOPICS)) if (s.startsWith(k)) return k;
  return '전국';
}

// 지역별 동네 화제: [id, hapsyo, haeyo, banmal, en]
export const REGION_TOPICS = {
  서울: [
    ['seoul_han', '오늘 한강 바람이 참 시원합니다.', '오늘 한강 바람이 참 시원해요.', '오늘 한강 바람 진짜 시원하다.', 'The breeze along the Han River feels refreshing today.'],
    ['seoul_transit', '출퇴근 시간 지하철이 꽤 붐빕니다.', '출퇴근 시간 지하철이 꽤 붐비네요.', '출퇴근 시간 지하철 진짜 붐비네.', 'The subway gets quite crowded during rush hour.'],
  ],
  부산: [
    ['busan_sea', '바닷바람이 불어 산책하기 좋습니다.', '바닷바람이 불어 산책하기 좋네요.', '바닷바람 불어서 산책하기 좋다.', 'The sea breeze makes it lovely for a walk.'],
    ['busan_market', '오늘 어시장에 싱싱한 생선이 많이 들어왔습니다.', '오늘 어시장에 싱싱한 생선이 많이 들어왔어요.', '오늘 어시장에 싱싱한 생선 많이 들어왔대.', 'Plenty of fresh fish arrived at the market today.'],
  ],
  대구: [
    ['daegu_alley', '골목길 따라 걷기 좋은 날입니다.', '골목길 따라 걷기 좋은 날이에요.', '골목길 따라 걷기 딱 좋은 날이다.', 'It is a great day to stroll through the alleys.'],
    ['daegu_market', '저녁 무렵 전통시장에 사람이 많습니다.', '저녁 무렵 전통시장에 사람이 많네요.', '저녁 되니까 전통시장에 사람 많네.', 'The traditional market gets lively in the evening.'],
  ],
  인천: [
    ['incheon_port', '바다 쪽 하늘이 맑게 트였습니다.', '바다 쪽 하늘이 맑게 트였어요.', '바다 쪽 하늘 맑게 트였다.', 'The sky toward the sea has cleared up nicely.'],
  ],
  광주: [
    ['gwangju_mudeung', '무등산 자락이 오늘따라 선명합니다.', '무등산 자락이 오늘따라 선명해요.', '무등산 자락이 오늘따라 선명하다.', 'Mudeungsan looks especially clear today.'],
    ['gwangju_art', '동네 문화 공간에 전시가 새로 열렸습니다.', '동네 문화 공간에 전시가 새로 열렸어요.', '동네 문화 공간에 새 전시 열렸대.', 'A new exhibition opened at the neighborhood cultural space.'],
  ],
  대전: [
    ['daejeon_gapcheon', '갑천 산책로에 운동하는 분이 많습니다.', '갑천 산책로에 운동하는 분이 많아요.', '갑천 산책로에 운동하는 사람 많네.', 'Many people are exercising along the Gapcheon trail.'],
    ['daejeon_bread', '동네 빵집에서 갓 구운 빵 냄새가 납니다.', '동네 빵집에서 갓 구운 빵 냄새가 나요.', '동네 빵집에서 갓 구운 빵 냄새 난다.', 'You can smell freshly baked bread from the local bakery.'],
  ],
  울산: [
    ['ulsan_taehwa', '태화강 산책길이 참 쾌적합니다.', '태화강 산책길이 참 쾌적해요.', '태화강 산책길 진짜 쾌적하다.', 'The Taehwagang riverside path feels very pleasant.'],
  ],
  세종: [
    ['sejong_lake', '호수공원 둘레길이 걷기 편합니다.', '호수공원 둘레길이 걷기 편해요.', '호수공원 둘레길 걷기 편하다.', 'The lake park loop is comfortable for walking.'],
  ],
  경기: [
    ['gyeonggi_commute', '광역버스 배차가 오늘은 수월합니다.', '광역버스 배차가 오늘은 수월하네요.', '광역버스 오늘은 금방 오네.', 'The regional bus headway is running smoothly today.'],
  ],
  강원: [
    ['gangwon_air', '산과 바다가 가까워 공기가 맑습니다.', '산과 바다가 가까워 공기가 맑아요.', '산이랑 바다가 가까워서 공기 맑다.', 'With the mountains and sea nearby, the air is crisp.'],
  ],
  충북: [
    ['cb_local', '동네 장터에 제철 과일이 나왔습니다.', '동네 장터에 제철 과일이 나왔어요.', '동네 장터에 제철 과일 나왔대.', 'Seasonal fruit has arrived at the local market.'],
  ],
  충남: [
    ['cn_local', '바닷가 쪽 바람이 선선하게 붑니다.', '바닷가 쪽 바람이 선선하게 불어요.', '바닷가 쪽 바람 선선하게 분다.', 'A cool breeze is blowing in from the coast.'],
  ],
  전북: [
    ['jb_hanok', '골목에 고소한 음식 냄새가 퍼집니다.', '골목에 고소한 음식 냄새가 퍼져요.', '골목에 맛있는 음식 냄새가 난다.', 'The savory aroma of local food drifts through the alley.'],
  ],
  전남: [
    ['jn_coast', '남해 바다가 오늘 잔잔합니다.', '남해 바다가 오늘 잔잔해요.', '남해 바다가 오늘 잔잔하다.', 'The southern sea is calm today.'],
  ],
  경북: [
    ['gb_local', '고즈넉한 동네 길을 천천히 걷기 좋습니다.', '고즈넉한 동네 길을 천천히 걷기 좋아요.', '조용한 동네 길 천천히 걷기 좋다.', 'It is nice to take a slow walk along the quiet street.'],
  ],
  경남: [
    ['gn_local', '해안길 풍경이 오늘 유난히 좋습니다.', '해안길 풍경이 오늘 유난히 좋아요.', '해안길 풍경 오늘 진짜 좋다.', 'The coastal road scenery looks especially lovely today.'],
  ],
  제주: [
    ['jeju_wind', '오늘은 제주 바람이 제법 부드럽습니다.', '오늘은 제주 바람이 제법 부드러워요.', '오늘은 제주 바람이 꽤 부드럽다.', 'The Jeju wind feels fairly gentle today.'],
    ['jeju_citrus', '돌담길 너머로 귤 향기가 은은합니다.', '돌담길 너머로 귤 향기가 은은해요.', '돌담길 너머로 귤 향기 난다.', 'A faint scent of tangerines drifts over the stone wall.'],
  ],
  전국: [
    ['kr_general', '우리 동네 길이 오늘따라 정겹습니다.', '우리 동네 길이 오늘따라 정겹네요.', '우리 동네 길 오늘따라 정겹다.', 'The neighborhood street feels especially welcoming today.'],
  ],
};

const WEATHER_LINES = {
  rain: ['비가 와서 길이 미끄럽습니다. 우산 챙기십시오.', '비가 와서 길이 미끄러워요. 우산 꼭 챙기세요.', '비 와서 길 미끄럽다. 우산 챙겨.', 'The street is slippery in the rain. Remember your umbrella.'],
  snow: ['눈이 내려서 발밑을 조심하셔야 합니다.', '눈이 내려서 발밑을 조심하셔야 해요.', '눈 와서 미끄러우니까 조심해.', 'Watch your step in the snow.'],
  heat: ['날이 많이 덥습니다. 그늘에서 자주 쉬십시오.', '날이 많이 더워요. 그늘에서 자주 쉬세요.', '오늘 진짜 덥다. 그늘에서 좀 쉬어.', 'It is very hot today. Take frequent breaks in the shade.'],
  cold: ['바람이 꽤 찹니다. 따뜻하게 입으십시오.', '바람이 꽤 차네요. 따뜻하게 입으세요.', '바람 많이 차다. 따뜻하게 입어.', 'The wind is quite chilly. Dress warmly.'],
  dust: ['하늘이 뿌옇습니다. 마스크를 쓰시는 편이 좋습니다.', '하늘이 뿌옇네요. 마스크 쓰시는 게 좋아요.', '하늘 뿌옇다. 마스크 쓰는 게 낫겠어.', 'The air looks hazy. Wearing a mask is a good idea.'],
};

const TIME_LINES = {
  morning: ['상쾌한 아침입니다. 좋은 하루 보내십시오.', '상쾌한 아침이에요. 좋은 하루 보내세요.', '좋은 아침이야. 오늘도 잘 보내.', 'Crisp morning. Have a good day.'],
  lunch: ['점심 식사는 하셨습니까?', '점심 식사는 하셨어요?', '점심 먹었어?', 'Have you had lunch yet?'],
  evening: ['오늘 하루도 수고 많으셨습니다.', '오늘 하루도 수고 많으셨어요.', '오늘 하루도 수고했어.', 'You worked hard today.'],
  night: ['밤이 깊었습니다. 조심히 들어가십시오.', '밤이 깊었어요. 조심히 들어가세요.', '밤 늦었다. 조심히 들어가.', 'It is getting late. Get home safely.'],
};

const SEASON_LINES = {
  spring: ['봄꽃이 하나둘 피어나고 있습니다.', '봄꽃이 하나둘 피어나고 있어요.', '봄꽃이 하나둘 피고 있다.', 'Spring blossoms are starting to open.'],
  summer: ['매미 소리가 한여름 같습니다.', '매미 소리가 한여름 같아요.', '매미 소리 들리니까 완전 여름이네.', 'The cicadas make it feel like midsummer.'],
  autumn: ['단풍이 곱게 물들고 있습니다.', '단풍이 곱게 물들고 있어요.', '단풍 예쁘게 물들고 있다.', 'The autumn leaves are turning vivid colors.'],
  winter: ['호빵과 붕어빵이 생각나는 계절입니다.', '호빵이랑 붕어빵이 생각나는 계절이에요.', '붕어빵 생각나는 날씨다.', 'It is the season for warm street snacks.'],
};

export function pickNeighborhoodTopic({ region = '전국', hour = 12, weather = 'clear', season = 'spring', speakerAge = 30, listenerAge = 30, closeness = 0, formal = false, seed = 0 } = {}) {
  const reg = normalizeRegion(region);
  const register = pickSpeechRegister({ speakerAge, listenerAge, closeness, formal });
  const rIdx = register === 'hapsyo' ? 0 : register === 'haeyo' ? 1 : 2;
  const h = Number.isFinite(hour) ? ((Math.floor(hour) % 24) + 24) % 24 : 12;
  const s0 = Math.abs(Math.floor(Number.isFinite(seed) ? seed : 0));

  // Weather alerts take priority when non-clear
  if (weather && WEATHER_LINES[weather] && (s0 % 3 === 0)) {
    const row = WEATHER_LINES[weather];
    return { topicId: `weather_${weather}`, region: reg, register, ko: row[rIdx], en: row[3], context: 'weather' };
  }
  const pool = REGION_TOPICS[reg] || REGION_TOPICS.전국;
  if (s0 % 3 === 1) {
    const slot = h >= 6 && h < 11 ? 'morning' : h >= 11 && h < 14 ? 'lunch' : h >= 17 && h < 21 ? 'evening' : (h >= 21 || h < 5) ? 'night' : null;
    if (slot && TIME_LINES[slot]) {
      const row = TIME_LINES[slot];
      return { topicId: `time_${slot}`, region: reg, register, ko: row[rIdx], en: row[3], context: 'time' };
    }
    if (season && SEASON_LINES[season]) {
      const row = SEASON_LINES[season];
      return { topicId: `season_${season}`, region: reg, register, ko: row[rIdx], en: row[3], context: 'season' };
    }
  }
  const pick = pool[s0 % pool.length];
  return { topicId: pick[0], region: reg, register, ko: pick[rIdx + 1], en: pick[4], context: 'region' };
}

/** 유한 크기 관계망 및 동네 소문 확산 모형 (Map/Set 크기 상한 보장) */
export function createSocialNetwork({ maxNodes = 512, maxEdgesPerNode = 32, maxRumors = 64 } = {}) {
  const nodes = new Map(); // id -> { region, updatedAt, ties: Map<peerId, { c, lastAt }> }
  const rumors = new Map(); // rumorId -> { region, topic, ko, en, createdAt, heard: Set<nodeId>, hops: Map<nodeId, number> }

  const touchNode = (id, region, now) => {
    const key = String(id || '');
    if (!key) return null;
    let n = nodes.get(key);
    if (n) {
      nodes.delete(key);
      if (region) n.region = normalizeRegion(region);
      n.updatedAt = now;
      nodes.set(key, n);
      return n;
    }
    if (nodes.size >= maxNodes) {
      const oldest = nodes.keys().next().value;
      const oldNode = nodes.get(oldest);
      if (oldNode) for (const peer of oldNode.ties.keys()) nodes.get(peer)?.ties.delete(oldest);
      nodes.delete(oldest);
    }
    n = { region: normalizeRegion(region), updatedAt: now, ties: new Map() };
    nodes.set(key, n);
    return n;
  };

  const setTie = (n, peerId, c, now) => {
    n.ties.delete(peerId);
    if (n.ties.size >= maxEdgesPerNode) {
      let weakKey = null, weakC = Infinity;
      for (const [k, v] of n.ties) if (v.c < weakC) { weakC = v.c; weakKey = k; }
      if (weakKey != null) n.ties.delete(weakKey);
    }
    n.ties.set(peerId, { c: Math.max(0, Math.min(1, Number.isFinite(c) ? c : 0)), lastAt: now });
  };

  function recordEncounter(a, b, { region = '전국', now = 0, durationMin = 5, sharedPlace = false } = {}) {
    const ka = String(a || ''), kb = String(b || '');
    if (!ka || !kb || ka === kb) return 0;
    const t = Number.isFinite(now) ? now : 0;
    const dur = Number.isFinite(durationMin) && durationMin > 0 ? durationMin : 1;
    const na = touchNode(ka, region, t), nb = touchNode(kb, region, t);
    const prev = na.ties.get(kb)?.c || 0;
    const gain = Math.min(0.28, (0.04 + Math.min(dur, 60) * 0.002) * (sharedPlace ? 1.5 : 1));
    const next = Math.min(1, prev + gain * (1 - prev * 0.4));
    setTie(na, kb, next, t);
    setTie(nb, ka, next, t);
    return next;
  }

  function closenessOf(a, b) {
    return nodes.get(String(a || ''))?.ties.get(String(b || ''))?.c || 0;
  }

  function seedRumor(rumorId, originId, { region = '전국', topic = '', ko = '', en = '', createdAt = 0 } = {}) {
    const rk = String(rumorId || ''), ok = String(originId || '');
    if (!rk || !ok) return null;
    const t = Number.isFinite(createdAt) ? createdAt : 0;
    const reg = normalizeRegion(region);
    touchNode(ok, reg, t);
    rumors.delete(rk);
    if (rumors.size >= maxRumors) rumors.delete(rumors.keys().next().value);
    const r = { id: rk, region: reg, topic, ko, en, createdAt: t, heard: new Set([ok]), hops: new Map([[ok, 0]]) };
    rumors.set(rk, r);
    return r;
  }

  function stepDiffusion({ now = 1, decayPerHour = 0.01, hopThreshold = 0.15, maxHops = 4, crossRegionFactor = 0.25 } = {}) {
    const t = Number.isFinite(now) ? now : 1;
    const dec = Number.isFinite(decayPerHour) && decayPerHour >= 0 ? decayPerHour : 0;
    let newlyHeard = 0;
    if (dec > 0) {
      for (const [, n] of nodes) {
        for (const [peer, edge] of n.ties) {
          const dt = Math.max(0, t - edge.lastAt);
          if (dt > 0) {
            edge.c = Math.max(0, edge.c - dec * dt);
            edge.lastAt = t;
            if (edge.c < 0.01) n.ties.delete(peer);
          }
        }
      }
    }
    for (const r of rumors.values()) {
      const frontier = [];
      for (const [nid, hop] of r.hops) {
        if (hop >= maxHops) continue;
        const n = nodes.get(nid);
        if (!n) continue;
        for (const [peerId, edge] of n.ties) {
          if (r.heard.has(peerId)) continue;
          const peer = nodes.get(peerId);
          if (!peer) continue;
          const sameReg = peer.region === r.region || r.region === '전국';
          const eff = edge.c * (sameReg ? 1 : crossRegionFactor);
          if (eff >= hopThreshold) frontier.push([peerId, hop + 1]);
        }
      }
      for (const [peerId, hop] of frontier) {
        if (!r.heard.has(peerId)) {
          r.heard.add(peerId);
          r.hops.set(peerId, hop);
          newlyHeard++;
        }
      }
    }
    return { newlyHeard, ...stats() };
  }

  function stats() {
    let edges = 0, totalReach = 0;
    for (const n of nodes.values()) edges += n.ties.size;
    for (const r of rumors.values()) totalReach += r.heard.size;
    return { nodes: nodes.size, edges: Math.floor(edges / 2), rumors: rumors.size, totalReach };
  }

  return { recordEncounter, closenessOf, seedRumor, stepDiffusion, stats, getRumor: id => rumors.get(String(id || '')) || null };
}
