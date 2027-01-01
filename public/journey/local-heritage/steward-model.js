// A bounded stewardship season for the local heritage journal.
// Registry names are public references. Playable cases are explicitly virtual.
export const seasons = ['봄', '여름', '가을', '겨울'];
export const issueKinds = ['지붕 누수', '배수 막힘', '안내판 훼손', '접근성 단차'];
export const repairKinds = ['기록', '안전 차단', '배수 정비', '지붕 보수', '안내판 교체', '경사로 설치'];
export const sites = [
  { id: 'seoul-bukchon', province: '서울', name: '북촌 한옥마을', district: '서울 종로구', access: 4, base: 38, distance: 0 },
  { id: 'suwon-hwaseong', province: '경기', name: '수원화성', district: '경기 수원시', access: 3, base: 52, distance: 34 },
  { id: 'gangneung-seongyojang', province: '강원', name: '강릉 선교장', district: '강원 강릉시', access: 2, base: 44, distance: 181 },
  { id: 'jeonju-hyanggyo', province: '전북', name: '전주향교', district: '전북 전주시', access: 3, base: 41, distance: 196 },
  { id: 'andong-hahoe', province: '경북', name: '안동 하회마을', district: '경북 안동시', access: 2, base: 47, distance: 245 },
  { id: 'tongyeong-dongpirang', province: '경남', name: '통영 동피랑마을', district: '경남 통영시', access: 1, base: 35, distance: 325 },
  { id: 'jeju-seongji', province: '제주', name: '제주 성읍민속마을', district: '제주 서귀포시', access: 2, base: 39, distance: 450 },
  { id: 'gongju-gongsanseong', province: '충남', name: '공주 공산성', district: '충남 공주시', access: 3, base: 49, distance: 122 }
];

const hash = text => [...text].reduce((sum, ch) => (sum * 31 + ch.codePointAt(0)) >>> 0, 17);
export function siteById(id) { return sites.find(site => site.id === id) || sites[0]; }

export function createCase(siteOrId, season = seasons[0]) {
  const site = typeof siteOrId === 'string' ? siteById(siteOrId) : siteOrId;
  const seed = hash(site.id + ':' + season);
  const issues = issueKinds.map((kind, index) => ({
    id: site.id + ':' + season + ':' + index,
    kind,
    severity: 1 + ((seed + index * 7) % 3),
    evidence: ['현장 사진', '관리인 기록', '방문자 제보'][(seed + index) % 3],
    discovered: false,
    repaired: false,
  }));
  return { v: 2, siteId: site.id, season, budget: 100 + (seed % 51), issues, order: [], route: [site.id], spent: 0, score: 0, completed: false };
}

export function inspectIssue(state, issueId) {
  if (!state || !Array.isArray(state.issues)) return state;
  return { ...state, issues: state.issues.map(issue => issue.id === issueId ? { ...issue, discovered: true } : issue) };
}

export function addRepair(state, repair) {
  if (!state || !repairKinds.includes(repair) || state.order.includes(repair)) return state;
  const cost = repair === '기록' ? 3 : repair === '안전 차단' ? 8 : 14;
  return { ...state, order: [...state.order, repair], spent: state.spent + cost };
}

export function scorePlan(state) {
  if (!state || !Array.isArray(state.order)) return { score: 0, complete: false, reasons: ['계획 없음'] };
  const discovered = state.issues?.filter(issue => issue.discovered).length || 0;
  const orderGood = ['기록', '안전 차단'].every(step => state.order.includes(step)) &&
    state.order.indexOf('기록') < state.order.indexOf('안전 차단');
  const costGood = Number.isFinite(state.budget) && state.spent <= state.budget;
  const accessGood = state.order.includes('경사로 설치') || state.issues?.every(issue => issue.kind !== '접근성 단차');
  const complete = discovered === (state.issues?.length || 0) && orderGood && costGood && accessGood;
  const score = Math.max(0, Math.min(100, discovered * 12 + (orderGood ? 24 : 0) +
    (costGood ? 20 : -20) + (accessGood ? 20 : 0) + (complete ? 16 : 0)));
  const reasons = [];
  if (!discovered) reasons.push('현장 점검이 필요합니다');
  if (!orderGood) reasons.push('기록 후 안전 차단 순서가 필요합니다');
  if (!costGood) reasons.push('예산을 초과했습니다');
  if (!accessGood) reasons.push('접근성 단차를 먼저 해결해야 합니다');
  return { score, complete, reasons };
}

export function routePlan(ids, start = ids[0]) {
  const unique = [...new Set((ids || []).filter(id => sites.some(site => site.id === id)))];
  if (!unique.length) return { stops: [], distance: 0, accessible: false };
  const remaining = new Set(unique);
  const stops = [];
  let current = siteById(start).id;
  let distance = 0;
  while (remaining.size) {
    remaining.delete(current);
    stops.push(current);
    if (!remaining.size) break;
    const from = siteById(current);
    let next = null;
    for (const id of remaining) {
      const candidate = siteById(id);
      if (!next || Math.abs(candidate.distance - from.distance) < Math.abs(next.distance - from.distance) ||
          (candidate.distance === next.distance && candidate.id < next.id)) next = candidate;
    }
    distance += Math.abs(next.distance - from.distance);
    current = next.id;
  }
  return { stops, distance, accessible: stops.every(id => siteById(id).access > 0) };
}

export function planSeason(ids, season, budget = 300) {
  const route = routePlan(ids);
  const cases = route.stops.map(id => createCase(id, season));
  const cost = cases.reduce((sum, item) => sum + item.order.length, 0);
  return { v: 2, season, route, cases, budget, cost, withinBudget: cost <= budget };
}

export function migrateSave(raw) {
  if (!raw || typeof raw !== 'object') return { v: 2, cases: {}, selected: null };
  if (raw.v === 2 && raw.cases && typeof raw.cases === 'object') return { ...raw, cases: { ...raw.cases } };
  const cases = {};
  if (raw.case && raw.case.siteId) cases[raw.case.siteId + ':' + (raw.case.season || '봄')] = { ...raw.case, v: 2 };
  return { ...raw, v: 2, cases, selected: raw.selected || null };
}

export function applyAction(save, action) {
  const next = migrateSave(save);
  if (!action || !action.siteId) return next;
  const key = action.siteId + ':' + (action.season || '봄');
  const current = next.cases[key] || createCase(action.siteId, action.season || '봄');
  let updated = current;
  if (action.type === 'inspect') updated = inspectIssue(current, action.issueId);
  if (action.type === 'repair') updated = addRepair(current, action.repair);
  if (action.type === 'complete') updated = { ...current, ...scorePlan(current), completed: scorePlan(current).complete };
  return { ...next, cases: { ...next.cases, [key]: updated }, selected: key };
}
