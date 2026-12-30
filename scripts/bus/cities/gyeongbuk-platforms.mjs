// TS-BIS 15105964 identifies both ends of each run. A village name can
// occur several times in one county. Only use the IDs for an unpooled,
// ordered pair corroborated by the national stop table (15067528).
import { dist } from './gyeongbuk-lib.mjs';

const regions = new Set(['상주시', '의성군']);

export function registeredPlatforms(city, group, original, byId, rebuild) {
  if (!regions.has(city) || group.tag !== 'off' || group.via.length !== 2 ||
      group.days.length !== 1 || !original || original.length < 2) return original;
  const row = group.record;
  if (!row || !/^\d{9}$/.test(row.id) || row.city !== city || row.no !== group.no ||
      row.from !== group.via[0] || row.to !== group.via[1] || row.fromId === row.toId) return original;
  const a = byId.get(row.fromId), b = byId.get(row.toId);
  // A neighbouring operator can register the far end of a county bus.
  // Keep that end only if its ID already agrees. Never move it by name.
  const matches = (point, old, name) => point && (point.id === old.id || point.city.endsWith(city)) &&
    point.name === name && old.name === name && Number.isFinite(dist(point, old));
  const first = original[0], last = original.at(-1);
  if (!matches(a, first, row.from) || !matches(b, last, row.to)) return original;
  if (a.id === first.id && b.id === last.id) return original;

  // Opposite platforms around the same intersection keep their existing
  // intermediate calls. A different village requires a new road path.
  const nearby = dist(a, first) < 150 && dist(b, last) < 150;
  const route = nearby ? [a, ...original.slice(1, -1), b] : rebuild(a, b);
  if (!route || route[0]?.id !== a.id || route.at(-1)?.id !== b.id || route.length < 2) return original;
  // Do not publish a broken section or turn a through call into a loop.
  if (route.slice(1, -1).some(p => p.id === a.id || p.id === b.id)) return original;
  if (route.some((p, i) => i && (p.id === route[i - 1].id || !(dist(p, route[i - 1]) <= 14000)))) return original;
  return route;
}
