import { siteById, sites, seasons } from './steward-model.js';

export const travelModes = ['보행', '휠체어'];
const dayCost = { 보행: 1, 휠체어: 2 };

export function buildAccessibleRoute(ids, start = ids?.[0], mode = '보행') {
  const selected = [...new Set((ids || []).filter(id => sites.some(site => site.id === id)))];
  const order = [];
  const remaining = new Set(selected);
  let current = siteById(start).id;
  let distance = 0;
  let blocked = [];
  while (remaining.size) {
    remaining.delete(current);
    const site = siteById(current);
    if (mode === '휠체어' && site.access < 2) blocked.push(site.id);
    order.push(site.id);
    if (!remaining.size) break;
    const next = [...remaining].map(siteById).sort((a, b) =>
      Math.abs(a.distance - site.distance) - Math.abs(b.distance - site.distance) || a.id.localeCompare(b.id))[0];
    distance += Math.abs(next.distance - site.distance);
    current = next.id;
  }
  return { stops: order, distance, blocked, accessible: blocked.length === 0, mode };
}

export function scheduleSeason(ids, season = seasons[0], mode = '보행', startDay = 1) {
  const route = buildAccessibleRoute(ids, ids?.[0], mode);
  const tasks = [];
  let day = startDay;
  for (const id of route.stops) {
    tasks.push({ id: id + ':inspect', siteId: id, season, day, kind: '점검' });
    tasks.push({ id: id + ':safety', siteId: id, season, day: day + 1, kind: '안전 차단' });
    tasks.push({ id: id + ':repair', siteId: id, season, day: day + dayCost[mode], kind: '보수' });
    tasks.push({ id: id + ':report', siteId: id, season, day: day + dayCost[mode] + 1, kind: '보고서' });
    day += dayCost[mode] + 2;
  }
  return { v: 2, season, mode, route, tasks, days: Math.max(0, day - startDay), withinSeason: day - startDay <= 28 };
}
