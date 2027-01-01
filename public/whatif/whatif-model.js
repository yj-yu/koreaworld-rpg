// KO-OP "만약에" 타임머신: 공유 모형 (게임 창 public/whatif/whatif.js 와 Node 테스트 tests/whatif.mjs 가 같은 코드를 쓴다)
// 생활 시설 하나를 동네에 더했을 때, 몇 년 뒤 그 동네의 거리와 시민 생활이 어떻게 달라지는지를 기존 시뮬레이션 결과로 추정한다.
// 입력은 이미 구워진 결과뿐이다: 사회문제 실험실(seoul-social.json, 500 m 칸별 보육, 소아과, 고립, 폭염, 출근 시간),
// 인구 동태(demography.json, 구별 인구와 연령 비율 2025~2051), 경제(economy/base.json, 구별 소득과 월세 비율),
// 시민 수용량(citizens/capacity.bin, 칸별 주민, 일자리, 상가). 측정값이 아닌 숫자는 모두 ASSUME 에 근거와 함께 적는다.
// 모든 결과는 가상 시뮬레이션이며 실제 계획이나 예측이 아니다.

export const FICTION = '가상 시뮬레이션입니다. 실제 계획, 예측, 행정 통계가 아닙니다.';

export const ASSUME = {
  rampYears: 1.6,          // 효과가 자리 잡는 시간 상수 (년): 1년 뒤 약 47%, 3년 뒤 약 85%
  hoodM: 1000,             // "우리 동네" 반경
  walkM: 500,              // 걸어서 쓰는 시설의 반경 (공원, 사랑방)
  // 마을버스
  busCorridorM: 450, busRouteM: 1500, busHeadwayMin: 8, busKmh: 15, walkMpm: 75, walkDetour: 1.3, busSubwayShare: 0.6,
  busShop: 0.04, busRent: 0.015, busIso: 0.05, busMoveIn: 0.005,
  // 국공립 어린이집
  daycareSeats: 60, daycareTarget: 0.5, parentReturn: 0.25, daycareMoveIn: 0.9, daycareBirth: 0.01,
  // 동네 공원 (약 1 ha)
  parkWalkMin: 6, parkUse: 0.3, parkHeat: 0.3, parkIso: 0.08, parkRent: 0.025, parkShop: 0.02,
  // 동네 사랑방 (어르신과 이웃 쉼터, 무더위쉼터 겸용)
  hallJoin: 0.25, hallCap: 80, hallHeat: 0.8, hallShop: 0.005,
  // 소아청소년과 의원
  clinicM: 1000, clinicVisits: 6, clinicSaveMin: 20, clinicMoveIn: 0.05,
  why: {
    rampYears: '새 시설은 알려지고 이용이 습관이 되기까지 1~3년이 걸린다고 가정 (지수 수렴)',
    busCorridorM: '정류장까지 5~6분 걸어서 타는 범위, 가정',
    busSubwayShare: '출근길에 지하철역까지 가는 직장인 비율, 가정',
    busRouteM: '역에서 자리를 지나 주거지 안쪽으로 더 들어가는 노선 길이, 가정',
    daycareMoveIn: '새 국공립 자리 1개당 이사 오는 사람 수 (가족 0.3가구 x 3명), 가정',
    clinicMoveIn: '소아과가 새로 닿는 아이 1명당 이사 오는 사람 수, 가정',
    busShop: '정류장 주변 유동 인구 증가에 따른 골목 매출 증가, 가정',
    busRent: '버스 개선의 월세 반영분, 철도역 효과보다 작게 가정',
    daycareTarget: '아이 1명당 국공립 자리 0.5를 충분으로 봄 (사회문제 실험실과 같은 기준)',
    parentReturn: '국공립 자리를 새로 얻은 아이 1명당 일터로 돌아가는 부모 0.25명, 가정',
    daycareBirth: '보육 접근 개선의 출산 효과는 연구마다 차이가 크고 작다. 1% 이하로 작게 가정',
    parkWalkMin: '공원을 이용하는 주민의 하루 걷기 증가분, 가정',
    parkRent: '근린공원 500 m 안 주택 가격 효과(국내외 헤도닉 연구 1~5%)의 중간값, 가정',
    hallJoin: '사회문제 실험실의 거점 참여율과 같은 값 (가정)',
    hallCap: '사랑방 한 곳이 꾸준히 맞을 수 있는 어르신 수 (경로당 회원 규모), 가정',
    clinicSaveMin: '소아과가 1 km 안으로 들어올 때 진료 한 번에 줄어드는 왕복 시간, 가정',
  },
};

export const KINDS = [
  { id: 'bus', e: '🚌', l: '마을버스 노선', d: '여기서 가장 가까운 지하철역까지 마을버스 노선을 놓아요' },
  { id: 'daycare', e: '👶', l: '국공립 어린이집', d: `여기에 ${ASSUME.daycareSeats}명 규모 국공립 어린이집을 열어요` },
  { id: 'park', e: '🌳', l: '동네 공원', d: '여기에 걸어서 가는 작은 공원(약 1 ha)을 만들어요' },
  { id: 'hall', e: '🏠', l: '동네 사랑방', d: '어르신과 이웃이 모이는 사랑방을 열고 여름엔 쉼터로 써요' },
  { id: 'clinic', e: '🩺', l: '소아과 의원', d: '여기에 소아청소년과 의원이 문을 열어요' },
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ramp = t => t <= 0 ? 0 : 1 - Math.exp(-t / ASSUME.rampYears);
export const hash = (...a) => { let h = 2166136261; for (const v of a) { const s = String(v); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } } return h >>> 0; };
export function rng(seed) { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// 구워진 자료 4개 -> 칸 표 하나. cap 은 citizen-sim decodeCapacity 결과.
export function buildWorld({ social, demo, econ, cap, stations = [] }) {
  const S = social, n = S.cells.length, capIdx = new Map();
  if (cap) for (let i = 0; i < cap.n; i++) capIdx.set(cap.tx[i] + ',' + cap.tz[i], i);
  const f = (a, k) => (a ? +a[k] || 0 : 0);
  const cells = S.cells.map(([tx, tz, g], k) => {
    const ci = capIdx.get(tx + ',' + tz);
    return {
      k, tx, tz, g, x: (tx + 0.5) * 500, z: (tz + 0.5) * 500,
      res: ci === undefined ? 0 : cap.res[ci], jobs: ci === undefined ? 0 : cap.jobs[ci], retail: ci === undefined ? 0 : cap.retail[ci], leisure: ci === undefined ? 0 : cap.leisure[ci],
      kids04: f(S.care.cell.kids, k), aPub: f(S.care.cell.aPub, k) / 100, kids10: f(S.kids.cell.kids, k), kidsUnc: f(S.kids.cell.unc, k),
      alone: f(S.lonely.cell.alone, k), iso: f(S.lonely.cell.iso, k), heatUnc: f(S.heat.cell.unc, k), commute: f(S.commute.cell.min, k),
    };
  });
  const gu = S.gus.map((name, g) => {
    const di = demo.gu.names.indexOf(name), ei = econ.guNames.indexOf(name), eg = econ.gu[ei] || {};
    const col = a => a.map(r => r[di]);
    return { name, pop: col(demo.gu.pop), s65: col(demo.gu.share65), s014: col(demo.gu.share0to14), hhIncome: eg.hhIncomeMonth || econ.hhMonth.income, rent: Math.round(econ.oneRoom0 * (eg.rentRatio || 1)), shopRent: Math.round(econ.shopRent0 * (eg.shopRentRatio || 1)), wage: eg.meanWageMonth || 0 };
  });
  // 칸 주민 수를 그 구의 인구(인구 동태 시뮬레이션 기준 해)에 맞춘다 (수용량은 상대 가중치로만 쓴다)
  const i0 = Math.max(0, demo.years.indexOf(demo.base + 1)), sumRes = new Float64Array(gu.length);
  for (const c of cells) if (c.g >= 0) sumRes[c.g] += c.res;
  for (const c of cells) if (c.g >= 0 && sumRes[c.g] > 0) c.res *= gu[c.g].pop[i0] / sumRes[c.g];
  const toXZ = (lat, lon) => [(lon - S.origin.lon) * S.origin.kx, (S.origin.lat - lat) * S.origin.kz];
  const st = stations.filter(s => isFinite(s.lat) && isFinite(s.lon)).map(s => { const [x, z] = toXZ(s.lat, s.lon); return { name: s.name, x, z }; });
  return { cells, gu, years: demo.years, base: demo.base, startYear: demo.base + 1, origin: S.origin, n, toXZ, stations: st };
}

const dist = (a, x, z) => Math.hypot(a.x - x, a.z - z);
const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = clamp(((px - ax) * dx + (pz - az) * dz) / L, 0, 1); return Math.hypot(px - ax - t * dx, pz - az - t * dz); };
// 칸 중심이 반경 안에 들어오는 정도 (500 m 칸 크기만큼 부드럽게)
const reach = (d, r) => clamp((r + 250 - d) / 500, 0, 1);

export function hood(W, x, z) {
  const near = [];
  for (const c of W.cells) { const d = dist(c, x, z); if (d < ASSUME.hoodM + 400) near.push([c, d]); }
  near.sort((a, b) => a[1] - b[1]);
  const home = near[0] && near[0][1] < 400 ? near[0][0] : null;
  return { home, near, g: home ? home.g : -1 };
}

// 지표: 동네(반경 1 km, 가중) 합계와 평균
const METRICS = [
  ['res', '주민', '명'], ['kids04', '0~4세 아이', '명'], ['pubShare', '국공립 자리 있는 아이', '%'], ['commute', '출근 편도 평균', '분'],
  ['iso', '바깥 관계 없는 홀몸 어르신', '명'], ['heatUnc', '쉼터 10분 밖 홀몸 어르신', '명'], ['kidsUnc', '소아과 1km 밖 아이', '명'],
  ['walk', '주민 하루 걷기', '분'], ['street', '거리 활기', '지수'], ['shop', '골목 가게 매출', '지수'], ['rent', '원룸 월세', '원'], ['work', '다시 일하는 부모', '명'],
];
export const METRIC_INFO = Object.fromEntries(METRICS.map(([k, l, u]) => [k, { l, u }]));

/**
 * 한 시설을 (x, z)에 더하고 0..years 년을 돌린다. 반환: { ok, kind, site, info, base[], alt[], years[], notes[] }
 * base 는 시설이 없는 미래, alt 는 시설이 있는 미래. 해마다 { res, kids04, ... } 지표.
 */
export function simulate(W, kind, x, z, years = 10) {
  const H = hood(W, x, z);
  if (!H.home) return { ok: false, reason: '서울 안의 동네에서만 실험할 수 있어요.' };
  const A = ASSUME, g = W.gu[H.g], i0 = Math.max(0, W.years.indexOf(W.startYear || W.base));
  const maxY = Math.max(0, W.years.length - 1 - i0);
  years = clamp(Math.round(Number.isFinite(+years) ? +years : 10), 0, maxY);
  const cs = H.near.map(([c, d]) => ({ c, d, w: reach(d, A.hoodM) })).filter(o => o.w > 0);
  const info = { gu: g.name, kind, notes: [] };

  // 시설별 칸 효과 (완전히 자리 잡았을 때 값)
  const eff = new Map(); // k -> { commute, iso, heat, kidsUnc, shop, rent, walk, moveIn, pub, birth }
  const E = c => { let e = eff.get(c.k); if (!e) eff.set(c.k, e = { commute: 0, iso: 0, heat: 0, kidsUnc: 0, shop: 0, rent: 0, walk: 0, moveIn: 0, pub: 0, birth: 0 }); return e; };
  let work = 0, hoursSaved = 0;
  if (kind === 'bus') {
    // 노선: 가장 가까운 역에서 출발해 이 자리를 지나 역 반대쪽으로 busRouteM 까지 (언덕 위 주거지로 올라가는 마을버스 모양)
    const ST = W.stations || [], near = (px, pz) => { let b = null, bd = Infinity; for (const s of ST) { const d = Math.hypot(s.x - px, s.z - pz); if (d < bd) { bd = d; b = s; } } return [b, bd]; };
    const [s0, d0] = near(x, z);
    if (!s0) info.notes.push('가까운 지하철역 자료가 없어 효과를 셀 수 없어요.');
    else {
      let ux = x - s0.x, uz = z - s0.z, L = Math.hypot(ux, uz);
      if (L < 50) { // 역 바로 앞: 역에서 가장 먼 주거 칸 쪽으로
        let best = null, bv = 0; for (const { c } of cs) { const v = c.res * near(c.x, c.z)[1]; if (v > bv) { bv = v; best = c; } }
        ux = best ? best.x - s0.x : 1; uz = best ? best.z - s0.z : 0; L = Math.hypot(ux, uz) || 1;
      }
      ux /= L; uz /= L;
      const ex = x + ux * A.busRouteM, ez = z + uz * A.busRouteM;
      info.station = s0.name; info.stationM = Math.round(d0); info.routeM = Math.round((d0 + A.busRouteM) * A.walkDetour);
      let covRes = 0, riderMin = 0;
      for (const { c } of cs) {
        const dc = segDist(c.x, c.z, s0.x, s0.z, ex, ez); if (dc > A.busCorridorM + 250) continue;
        const cov = reach(dc, A.busCorridorM), [, dOwn] = near(c.x, c.z);
        const walk = dOwn * A.walkDetour / A.walkMpm, along = Math.hypot(c.x - s0.x, c.z - s0.z) * A.walkDetour;
        const bus = A.busHeadwayMin / 2 + along / (A.busKmh * 1000 / 60) + dc / A.walkMpm;
        const save = Math.max(0, walk - bus) * A.busSubwayShare * cov;
        const fz = cov * Math.min(1, Math.max(0, walk - bus) / 4); // 걸어서도 역이 가까운 칸은 노선 효과가 작다
        const e = E(c); e.commute = -save; e.shop = A.busShop * fz; e.rent = A.busRent * fz; e.iso = -A.busIso * fz; e.moveIn = A.busMoveIn * fz; e.street = 0.02 * fz; e.walk = -Math.min(save, 4) * 0.4;
        const riders = c.res * 0.55 * A.busSubwayShare * cov, each = Math.max(0, walk - bus); hoursSaved += each * riders * 2 * 230 / 60; covRes += riders; riderMin += each * riders;
      }
      info.riders = Math.round(covRes); info.riderSave = covRes ? +(riderMin / covRes).toFixed(1) : 0;
      if (info.riderSave < 1) info.notes.push(`이 동네는 ${s0.name}역까지 걸어서도 가까워 마을버스로 아끼는 시간이 작아요. 역에서 먼 언덕 동네에서 해 보세요.`);
    }
  } else if (kind === 'daycare') {
    let K = 0, wait = 0;
    for (const { c, d } of cs) { const w = reach(d, 1000); K += c.kids04 * w; wait += c.kids04 * w * Math.max(0, A.daycareTarget - c.aPub); }
    const placed = Math.min(A.daycareSeats, wait); info.placed = Math.round(placed); info.waiting = Math.round(wait);
    if (wait < A.daycareSeats * 0.5) info.notes.push('이 동네는 국공립 자리가 이미 넉넉한 편이라 새 자리 일부는 다른 동네 아이가 써요.');
    work = placed * A.parentReturn;
    info.moveIn = Math.round(placed * A.daycareMoveIn);
    for (const { c, d } of cs) { const w = reach(d, 1000), e = E(c); e.pub = K ? A.daycareSeats * w / K : 0; e.moveIn = 0; e.birth = A.daycareBirth * w; e.street = 0.01 * w; e.shop = 0.005 * w; }
  } else if (kind === 'park') {
    for (const { c, d } of cs) {
      const w = reach(d, A.walkM); if (!w) continue;
      const have = 1 / (1 + c.leisure / 40); // 이미 녹지와 여가 시설이 많은 칸은 효과가 작다
      const e = E(c); e.walk = A.parkWalkMin * A.parkUse * w * have; e.heat = -A.parkHeat * w * have; e.iso = -A.parkIso * w * have; e.rent = A.parkRent * w; e.shop = A.parkShop * w; e.street = 0.06 * w * have;
    }
  } else if (kind === 'hall') {
    let pool = 0; for (const { c, d } of cs) pool += c.iso * reach(d, A.walkM) * A.hallJoin;
    const fill = pool > A.hallCap ? A.hallCap / pool : 1; info.members = Math.round(Math.min(pool, A.hallCap));
    for (const { c, d } of cs) { const w = reach(d, A.walkM); if (!w) continue; const e = E(c); e.iso = -A.hallJoin * w * fill; e.heat = -A.hallHeat * w; e.shop = A.hallShop * w; e.street = 0.015 * w; e.walk = 1.5 * w; }
  } else if (kind === 'clinic') {
    let cov = 0;
    for (const { c, d } of cs) { const w = reach(d, A.clinicM); if (!w) continue; const e = E(c); e.kidsUnc = -w; e.street = 0.01 * w; cov += c.kidsUnc * w; }
    info.moveIn = Math.round(cov * A.clinicMoveIn);
    hoursSaved = cov * A.clinicVisits * A.clinicSaveMin / 60; info.kidsCovered = Math.round(cov);
    if (cov < 20) info.notes.push('이 동네 아이들은 이미 소아과가 1km 안에 있어 효과가 작아요.');
  } else return { ok: false, reason: '모르는 시설입니다.' };

  // 연도 루프: 구의 인구 추세(인구 동태 시뮬레이션)에 시설 효과를 곱한다
  const out = { base: [], alt: [], years: [] };
  for (let t = 0; t <= years; t++) {
    const yi = Math.min(W.years.length - 1, i0 + t), yr = W.years[i0] + t;
    const popR = g.pop[i0] > 0 ? g.pop[yi] / g.pop[i0] : 1;
    const kidR = popR * (g.s014[i0] > 0 ? g.s014[yi] / g.s014[i0] : 1);
    const oldR = popR * (g.s65[i0] > 0 ? g.s65[yi] / g.s65[i0] : 1);
    const r = ramp(t);
    const row = (on) => {
      const m = { res: 0, kids04: 0, pub: 0, commuteW: 0, workers: 0, iso: 0, heatUnc: 0, kidsUnc: 0, walkW: 0, streetW: 0, shopW: 0, rentW: 0, wsum: 0 };
      for (const { c, w } of cs) {
        const e = on ? eff.get(c.k) : null, q = on && e ? r : 0;
        const mv = Math.max(0.1, 1 + (e ? e.moveIn * q : 0));
        const res = c.res * popR * mv * w, k04 = c.kids04 * kidR * mv * Math.max(0, 1 + (e ? e.birth * q * Math.min(t, 5) / 5 : 0)) * w;
        m.res += res; m.kids04 += k04; m.pub += k04 * clamp(c.aPub + (e ? e.pub * q : 0), 0, 1);
        const wk = res * 0.55; m.workers += wk; m.commuteW += wk * Math.max(5, c.commute + (e ? e.commute * q : 0));
        m.iso += c.iso * oldR * Math.max(0, 1 + (e ? e.iso * q : 0)) * w;
        m.heatUnc += c.heatUnc * oldR * Math.max(0, 1 + (e ? e.heat * q : 0)) * w;
        m.kidsUnc += c.kidsUnc * kidR * Math.max(0, 1 + (e ? e.kidsUnc * q : 0)) * w;
        const base = 22 + Math.min(12, c.retail / 60); // 걷기 기준값: 상가가 많은 칸일수록 많이 걷는다 (가정)
        m.walkW += res * Math.max(1, base + (e ? e.walk * q : 0));
        m.streetW += res * Math.max(0, 1 + (e ? (e.street || 0) * q + e.shop * q * 0.5 : 0));
        m.shopW += (c.retail + 1) * w * Math.pow(Math.max(0, popR * mv), 0.6) * Math.max(0, 1 + (e ? e.shop * q : 0));
        m.rentW += res * Math.max(0.5, 1 + (e ? e.rent * q : 0)); m.wsum += res;
      }
      if (on && info.moveIn) { m.res += info.moveIn * r; m.kids04 += info.moveIn * r * (kind === 'daycare' ? 0.33 : 0.15); }
      let shop0 = 0, street0 = 0; for (const { c, w } of cs) { shop0 += (c.retail + 1) * w; street0 += c.res * w; }
      return {
        year: yr, res: Math.round(m.res), kids04: Math.round(m.kids04), pubShare: m.kids04 ? m.pub / m.kids04 : 0, commute: m.workers ? m.commuteW / m.workers : 0,
        iso: Math.round(m.iso), heatUnc: Math.round(m.heatUnc), kidsUnc: Math.round(m.kidsUnc), walk: m.wsum ? m.walkW / m.wsum : 0,
        street: street0 ? 100 * m.streetW / street0 : 100, shop: shop0 ? 100 * m.shopW / shop0 : 100, rent: m.wsum ? g.rent * m.rentW / m.wsum : g.rent,
        work: on ? Math.round(work * r) : 0,
      };
    };
    out.years.push(yr); out.base.push(row(false)); out.alt.push(row(true));
  }
  info.hoursSaved = Math.round(hoursSaved * ramp(years));
  return { ok: true, kind, site: { x, z }, gu: g.name, info, ...out, fiction: FICTION };
}

// 해마다 동네에 생기는 일 (임계값을 넘을 때 한 줄씩)
export function timeline(R) {
  if (!R.ok) return [];
  const K = KINDS.find(k => k.id === R.kind), ev = [[R.years[0], `${K.e} ${K.l} 문을 열어요 (가상)`]];
  const d = (t, k) => R.alt[t][k] - R.base[t][k];
  const once = new Set(), push = (t, key, text) => { if (!once.has(key)) { once.add(key); ev.push([R.years[t], text]); } };
  for (let t = 1; t < R.years.length; t++) {
    if (d(t, 'commute') < -1) push(t, 'c', `아침 정류장에 줄이 생기고, 출근이 평균 ${(-d(t, 'commute')).toFixed(1)}분 빨라져요`);
    if (d(t, 'work') >= 5) push(t, 'w', `아이를 맡긴 부모 ${R.alt[t].work}명이 다시 일을 시작해요`);
    if (d(t, 'iso') <= -10) push(t, 'i', `혼자 지내던 어르신 ${-d(t, 'iso')}명에게 자주 보는 이웃이 생겨요`);
    // 마음 모형(public/npc/psyche.js)의 고립과 외로움 연관 R.liso를 곱한 추정: 고립에서 벗어난 어르신 중 외로움이 풀리는 몫
    if (R.liso > 0 && Math.round(-d(t, 'iso') * R.liso) >= 3) push(t, 'l', `마음 모형 추정으로 외롭다고 느끼는 어르신이 약 ${Math.round(-d(t, 'iso') * R.liso)}명 줄어요`);
    if (d(t, 'heatUnc') <= -20) push(t, 'h', `여름 한낮에 갈 곳이 생긴 어르신이 ${-d(t, 'heatUnc')}명 늘어요`);
    if (d(t, 'kidsUnc') <= -50) push(t, 'k', `아이가 아플 때 걸어서 갈 소아과가 생긴 아이 ${-d(t, 'kidsUnc')}명`);
    if (d(t, 'shop') >= 1.5) push(t, 's', `골목 가게 매출이 ${d(t, 'shop').toFixed(1)}% 늘고 새 가게가 들어올 자리가 생겨요`);
    if (d(t, 'walk') >= 0.8) push(t, 'p', `주민이 하루 ${d(t, 'walk').toFixed(1)}분 더 걸어요`);
    if (d(t, 'kids04') >= 10) push(t, 'f', `아이 키우는 가족이 이사 와서 0~4세 아이가 ${d(t, 'kids04')}명 많아요`);
    if (R.alt[t].rent - R.base[t].rent >= 8000) push(t, 'r', `원룸 월세가 약 ${Math.round((R.alt[t].rent - R.base[t].rent) / 1000)}천원 올라 세입자 부담도 커져요`);
  }
  return ev.sort((a, b) => a[0] - b[0]);
}

// 동네 시민 이야기: 가상 주민 4명 (이름과 사연은 지어낸 것, 숫자는 그 동네 시뮬레이션 값)
const SUR = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황'];
const GIV = ['민서', '지훈', '서연', '도현', '하은', '준호', '수아', '현우', '예린', '태윤', '지아', '성민', '유진', '동하', '채원', '재석', '은지', '상철', '명자', '순자', '영수', '복례'];
export function stories(R, W, years) {
  if (!R.ok) return [];
  const t = Math.min(years, R.years.length - 1), a = R.alt[t], b = R.base[t], r = rng(hash(R.kind, Math.round(R.site.x / 50), Math.round(R.site.z / 50)));
  const nm = (old) => SUR[Math.floor(r() * SUR.length)] + (old ? GIV[16 + Math.floor(r() * 6)] : GIV[Math.floor(r() * 16)]);
  const yr = R.years[t], out = [];
  const cm = (b.commute - a.commute), shop = a.shop - b.shop, rent = a.rent - b.rent;
  out.push({ e: '💼', who: `${nm()} (${30 + Math.floor(r() * 12)}세, 회사원)`, now: `출근에 편도 ${b.commute.toFixed(0)}분이 걸려요.`, then: cm > 0.5 ? `${yr}년, 마을버스 덕분에 ${(a.commute).toFixed(0)}분이면 회사에 도착해요. 아침 ${cm.toFixed(0)}분이 생겼어요.` : `${yr}년에도 출근 시간은 거의 그대로예요.` });
  out.push({ e: '👶', who: `${nm()} (${32 + Math.floor(r() * 6)}세, 두 살 아이 부모)`, now: `동네 아이 ${Math.round(b.pubShare * 100)}%만 국공립 자리가 있어요.`, then: R.kind === 'daycare' ? `${yr}년, 집 앞 어린이집에 아이를 맡기고 다시 일을 시작했어요. 동네 아이 ${Math.round(a.pubShare * 100)}%가 국공립 자리를 써요.` : R.kind === 'clinic' ? `${yr}년, 밤에 열이 나도 걸어서 소아과에 가요. 한 번에 왕복 ${ASSUME.clinicSaveMin}분을 아껴요.` : R.kind === 'park' ? `${yr}년, 저녁마다 유모차를 밀고 공원을 한 바퀴 돌아요.` : `${yr}년에도 보육 사정은 비슷해요.` });
  out.push({ e: '🧓', who: `${nm(true)} (${72 + Math.floor(r() * 12)}세, 혼자 사는 어르신)`, now: `동네에서 바깥 관계 없이 지내는 홀몸 어르신이 ${b.iso}명이에요.`, then: (b.iso - a.iso) >= 3 ? `${yr}년, ${R.kind === 'hall' ? '사랑방' : R.kind === 'park' ? '공원 벤치' : '정류장 가는 길'}에서 매일 보는 이웃이 생겼어요. 그런 어르신이 ${b.iso - a.iso}명 늘어요.` : `${yr}년에도 하루 대부분을 집에서 보내요.` });
  out.push({ e: '🏪', who: `${nm()} (${40 + Math.floor(r() * 18)}세, 골목 가게 사장)`, now: `골목 가게 매출 지수 ${b.shop.toFixed(0)}, 원룸 월세 ${Math.round(b.rent / 10000)}만원 동네예요.`, then: shop >= 0.5 ? `${yr}년, 지나가는 손님이 늘어 매출이 ${shop.toFixed(1)}% 올랐어요.${rent >= 5000 ? ` 대신 가게 임대료 재계약이 걱정이에요.` : ''}` : `${yr}년, 매출은 거의 그대로예요.` });
  return out;
}

// ===== 전국 17개 시도 대표 동네 만약에 모형 (korea-demography.json + economy/national.json) =====
const PROV_PATTERNS = [
  [/서울/, '서울'], [/부산|해운대|광안리|서면|자갈치|센텀/, '부산'], [/대구|동성로|수성구|동대구/, '대구'],
  [/인천|송도|부평|영종|강화/, '인천'], [/광주광역시|광주\s|광주송정|상무지구/, '광주'], [/대전|유성|둔산/, '대전'],
  [/울산|태화강/, '울산'], [/세종/, '세종'],
  [/경기|수원|성남|판교|분당|고양|일산|용인|부천|안양|화성|동탄|평택|의정부|파주|김포|구리|남양주|하남|과천|광명|양평|가평/, '경기'],
  [/강원|강릉|속초|춘천|원주|평창|양양|인제|동해|삼척/, '강원'],
  [/충북|충청북|청주|충주|제천|단양|오송/, '충북'],
  [/충남|충청남|천안|아산|공주|보령|서산|당진|논산/, '충남'],
  [/전북|전라북|전주|군산|익산|남원|정읍/, '전북'],
  [/전남|전라남|여수|순천|목포|나주|광양|담양|해남/, '전남'],
  [/경북|경상북|경주|포항|안동|구미|김천|영주|울릉|독도/, '경북'],
  [/경남|경상남|창원|마산|진주|김해|양산|거제|통영/, '경남'],
  [/제주|서귀포|한라산|성산/, '제주'],
];
const CAPITAL_SET = new Set(['서울', '인천', '경기']);
const METRO_SET = new Set(['부산', '대구', '광주', '대전', '울산', '세종']);

/** 지명 또는 위경도에서 korea-demography.json 17개 시도 번호를 찾는다. 못 찾으면 -1 */
export function detectProvince(koreaDemo, provOrCoord) {
  const provs = koreaDemo?.provinces || [];
  if (!provs.length || !provOrCoord) return -1;
  if (typeof provOrCoord === 'string') {
    const s = provOrCoord.trim();
    if (!s) return -1;
    const direct = provs.indexOf(s);
    if (direct >= 0) return direct;
    for (const [re, name] of PROV_PATTERNS) if (re.test(s)) return provs.indexOf(name);
    return -1;
  }
  const lat = +provOrCoord.lat, lon = +provOrCoord.lon, cents = koreaDemo.centroids || [];
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !cents.length) return -1;
  let best = -1, bd = Infinity;
  for (let i = 0; i < cents.length; i++) {
    const d = Math.hypot((lat - cents[i][0]) * 111, (lon - cents[i][1]) * 88);
    if (d < bd) { bd = d; best = i; }
  }
  return bd <= 180 ? best : -1;
}

/**
 * 전국 17개 시도 대표 동네(반경 1 km 추정)에 시설 하나를 더했을 때의 가상 미래 (모형 추정).
 * 입력: { koreaDemo, nationalEcon }, provOrCoord(시도명, 지명, 또는 {lat, lon}), kind, years(0..max).
 */
export function simulateRegion({ koreaDemo, nationalEcon } = {}, provOrCoord, kind, years = 10, site = { x: 0, z: 0 }) {
  if (!koreaDemo?.scenarios?.baseline || !nationalEcon?.gu) return { ok: false, reason: '전국 인구, 경제 자료가 없어요.' };
  if (!KINDS.some(k => k.id === kind)) return { ok: false, reason: '모르는 시설입니다.' };
  const pi = detectProvince(koreaDemo, provOrCoord);
  if (pi < 0) return { ok: false, reason: '한국 17개 시도 안에서만 실험할 수 있어요.' };

  const sc = koreaDemo.scenarios.baseline, provName = koreaDemo.provinces[pi], pv = sc.prov[pi];
  const eg = nationalEcon.gu[pi] || {};
  const maxY = Math.max(0, sc.years.length - 1);
  years = clamp(Math.round(Number.isFinite(+years) ? +years : 10), 0, maxY);

  const isCap = CAPITAL_SET.has(provName), isMetro = METRO_SET.has(provName);
  const res0 = isCap ? 18000 : isMetro ? 13500 : 7500;
  const s65_0 = clamp(pv.share65[0] || 0.2, 0.05, 0.6);
  const kidShare0 = clamp(0.052 - (s65_0 - 0.15) * 0.12, 0.015, 0.065);
  const kids04_0 = res0 * kidShare0;
  const aPub0 = isCap ? 0.28 : isMetro ? 0.26 : 0.22;
  const commute0 = isCap ? 38 : isMetro ? 30 : 28;
  const iso0 = res0 * s65_0 * (isCap ? 0.14 : isMetro ? 0.16 : 0.19);
  const heatUnc0 = res0 * s65_0 * (isCap ? 0.18 : isMetro ? 0.22 : 0.30);
  const kidsUnc0 = kids04_0 * 2.1 * (isCap ? 0.18 : isMetro ? 0.24 : 0.42);
  const walk0 = isCap ? 28 : isMetro ? 25 : 22;
  const rent0 = Math.max(200000, Math.round((nationalEcon.oneRoom0 || 640000) * (eg.rentRatio || 0.65)));

  const A = ASSUME;
  const info = {
    gu: provName, kind, scope: 'region',
    notes: [`${provName} 시도 통계(인구, 고령화, 월세 비율)로 맞춘 대표 동네 모형 추정입니다.`],
  };
  let dCommute = 0, dPub = 0, dIso = 0, dHeat = 0, dKidsUnc = 0, dWalk = 0, dStreet = 0, dShop = 0, dRent = 0, moveIn = 0, work = 0, hoursSaved = 0;

  if (kind === 'bus') {
    const save = isCap ? 4.2 : isMetro ? 5.0 : 6.5;
    dCommute = -save * A.busSubwayShare;
    dShop = A.busShop * 0.85; dRent = A.busRent * 0.8; dIso = -A.busIso * 0.85; dStreet = 0.02; dWalk = -Math.min(save, 4) * 0.35;
    const riders = res0 * 0.52 * A.busSubwayShare * 0.5;
    moveIn = Math.round(res0 * A.busMoveIn * 0.7);
    info.station = `${provName} 중심역(가정)`; info.routeM = 2200; info.riders = Math.round(riders); info.riderSave = +save.toFixed(1);
    hoursSaved = save * riders * 2 * 230 / 60;
  } else if (kind === 'daycare') {
    const wait = kids04_0 * Math.max(0, A.daycareTarget - aPub0);
    const placed = Math.min(A.daycareSeats, wait);
    info.waiting = Math.round(wait); info.placed = Math.round(placed);
    dPub = kids04_0 > 0 ? placed / kids04_0 : 0;
    work = placed * A.parentReturn;
    moveIn = Math.round(placed * A.daycareMoveIn);
    dStreet = 0.01; dShop = 0.005;
  } else if (kind === 'park') {
    const have = isCap ? 0.75 : isMetro ? 0.8 : 0.65;
    dWalk = A.parkWalkMin * A.parkUse * have;
    dHeat = -A.parkHeat * have; dIso = -A.parkIso * have;
    dRent = A.parkRent * 0.85; dShop = A.parkShop * 0.85; dStreet = 0.05 * have;
  } else if (kind === 'hall') {
    const pool = iso0 * A.hallJoin;
    const fill = pool > A.hallCap ? A.hallCap / pool : 1;
    info.members = Math.round(Math.min(pool, A.hallCap));
    dIso = -A.hallJoin * fill; dHeat = -A.hallHeat * 0.75; dShop = A.hallShop; dStreet = 0.015; dWalk = 1.5;
  } else if (kind === 'clinic') {
    const cov = kidsUnc0 * 0.8;
    info.kidsCovered = Math.round(cov);
    dKidsUnc = -0.8; dStreet = 0.01;
    moveIn = Math.round(cov * A.clinicMoveIn);
    hoursSaved = cov * A.clinicVisits * A.clinicSaveMin / 60;
  }
  if (moveIn) info.moveIn = moveIn;

  const out = { base: [], alt: [], years: [] };
  const pop0 = pv.pop[0] > 0 ? pv.pop[0] : 1;
  for (let t = 0; t <= years; t++) {
    const yr = sc.years[t], r = ramp(t);
    const popR = Math.max(0.2, pv.pop[t] / pop0);
    const s65 = clamp(pv.share65[t] || s65_0, 0.05, 0.7);
    const oldR = popR * (s65 / s65_0);
    const kidR = popR * clamp((1 - s65) / Math.max(0.1, 1 - s65_0), 0.35, 1.3);
    const makeRow = (on) => {
      const q = on ? r : 0;
      const res = Math.max(0, res0 * popR + moveIn * q);
      const k04 = Math.max(0, kids04_0 * kidR * (1 + (kind === 'daycare' ? A.daycareBirth * q * Math.min(t, 5) / 5 : 0)) + moveIn * q * (kind === 'daycare' ? 0.33 : 0.15));
      const pubShare = clamp(aPub0 + dPub * q, 0, 1);
      const commute = Math.max(5, commute0 + dCommute * q);
      const iso = Math.max(0, iso0 * oldR * Math.max(0, 1 + dIso * q));
      const heatUnc = Math.max(0, heatUnc0 * oldR * Math.max(0, 1 + dHeat * q));
      const kidsUnc = Math.max(0, kidsUnc0 * kidR * Math.max(0, 1 + dKidsUnc * q));
      const walk = Math.max(1, walk0 + dWalk * q);
      const street = Math.max(0, 100 * popR * (1 + dStreet * q + dShop * q * 0.5));
      const shop = Math.max(0, 100 * Math.pow(Math.max(0, popR * (res / Math.max(1, res0 * popR))), 0.6) * (1 + dShop * q));
      const rent = Math.max(100000, rent0 * (1 + dRent * q));
      return {
        year: yr, res: Math.round(res), kids04: Math.round(k04), pubShare, commute,
        iso: Math.round(iso), heatUnc: Math.round(heatUnc), kidsUnc: Math.round(kidsUnc), walk,
        street, shop, rent, work: on ? Math.round(work * r) : 0,
      };
    };
    out.years.push(yr); out.base.push(makeRow(false)); out.alt.push(makeRow(true));
  }
  info.hoursSaved = Math.round(hoursSaved * ramp(years));
  return { ok: true, kind, site, gu: provName, scope: 'region', info, ...out, fiction: FICTION };
}
