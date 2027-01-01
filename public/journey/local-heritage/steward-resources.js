export const resourceKinds = ['기록관', '안전요원', '배수팀', '목공팀', '접근성팀'];
export const resourceCatalog = Object.freeze({
  기록관: { capacity: 4, cost: 8, issue: '기록' },
  안전요원: { capacity: 5, cost: 10, issue: '안전 차단' },
  배수팀: { capacity: 3, cost: 12, issue: '배수 막힘' },
  목공팀: { capacity: 3, cost: 14, issue: '지붕 누수' },
  접근성팀: { capacity: 2, cost: 11, issue: '접근성 단차' }
});

export function defaultAllocation(siteIds = []) {
  return Object.fromEntries(resourceKinds.map(kind => [kind, {
    kind,
    sites: [...siteIds],
    people: 1,
    cost: resourceCatalog[kind].cost
  }]));
}

export function normalizeAllocation(allocation, siteIds = []) {
  const allowed = new Set(siteIds);
  return Object.fromEntries(resourceKinds.map(kind => {
    const item = allocation?.[kind] || {};
    const sites = [...new Set((item.sites || []).filter(id => allowed.has(id)))];
    const people = Math.max(0, Math.min(resourceCatalog[kind].capacity, Number(item.people) || 0));
    return { kind, sites, people, cost: people * resourceCatalog[kind].cost };
  }).map(item => [item.kind, item]));
}

export function evaluateAllocation(allocation, campaign) {
  const sites = campaign?.selected || [];
  const plan = normalizeAllocation(allocation, sites);
  const covered = new Set(plan['기록관'].sites);
  const safety = new Set(plan['안전요원'].sites);
  const accessibility = new Set(plan['접근성팀'].sites);
  const missing = sites.filter(id => !covered.has(id) || !safety.has(id));
  const blocked = campaign?.route?.blocked || [];
  const unresolvedAccess = blocked.filter(id => !accessibility.has(id));
  const cost = Object.values(plan).reduce((sum, item) => sum + item.cost, 0);
  const people = Object.values(plan).reduce((sum, item) => sum + item.people, 0);
  return {
    plan,
    cost,
    people,
    missing,
    unresolvedAccess,
    feasible: missing.length === 0 && unresolvedAccess.length === 0 && cost <= Number(campaign?.budget || 0),
    reasons: [
      ...(missing.length ? ['기록관과 안전요원을 모든 현장에 배치해야 합니다'] : []),
      ...(unresolvedAccess.length ? ['접근성팀이 필요한 현장을 담당하지 않았습니다'] : []),
      ...(cost > Number(campaign?.budget || 0) ? ['인력 배치 비용이 캠페인 예산을 넘었습니다'] : [])
    ]
  };
}

export function autoAllocate(campaign) {
  const ids = campaign?.selected || [];
  const allocation = defaultAllocation(ids);
  return evaluateAllocation(allocation, campaign);
}

export function migrateAllocation(raw, siteIds) {
  return normalizeAllocation(raw, siteIds);
}
