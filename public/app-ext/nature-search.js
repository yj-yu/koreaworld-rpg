/** One bounded page per lookup. Do not add national rows to the persistent map pool. */
import { kinds, normalize, queryPlan, districtKey } from './nature-query.js';

export function selectNature([regions, groups], plan, { romanizeKo, xz, distance }) {
  if (!Object.prototype.hasOwnProperty.call(groups, plan.key)) return [];
  const items = JSON.parse(groups[plan.key]);
  const hits = [];
  for (const item of items) {
    if (!Array.isArray(item)) continue;
    const [name, en, region, kind, a, b] = item;
    const label = regions[region];
    if (typeof label !== 'string') continue;
    if (plan.province && !label.startsWith(plan.province + ' ')) continue;
    if (plan.region && !label.endsWith(' ' + plan.region)) {
      if (!plan.kind || /[시군구]$/.test(plan.region)) continue;
      if (districtKey(label.slice(label.lastIndexOf(' ') + 1), romanizeKo) !== plan.district) continue;
    }
    let exact = false;
    if (plan.kind) {
      if (kind !== plan.kind) continue;
    } else {
      const keys = /^[a-z]/.test(plan.name) ? [en, normalize(romanizeKo(name))] : [normalize(name)];
      if (!keys.some(k => k.startsWith(plan.name))) continue;
      exact = keys.includes(plan.name);
    }
    let row;
    if (plan.kind === 'camp') {
      const x = a, z = b;
      // Atlas points already use the game grid. Avoid a lossy degree round trip.
      if (typeof name !== 'string' || !name.trim() || name.length > 26 || en !== '' ||
          /[<>\p{Cc}]|&(?:#|[a-z]+;)/iu.test(name + label) || !Number.isInteger(x) || !Number.isInteger(z) ||
          x < -256000 || x >= 440000 || z < -624000 || z >= 504000) continue;
      row = [name, label + ', 캠핑장', 'p', x, z];
    } else {
      const lat = a, lon = b;
      if (!Object.prototype.hasOwnProperty.call(kinds, kind) || !Number.isInteger(lat) || !Number.isInteger(lon)
          || lat < 3302000 || lat > 3900000 || lon < 12410000 || lon > 13197000
          || /[<>&]/.test(name + label)) continue;
      row = [name, label + ', ' + kinds[kind], 'p', ...xz(lat / 1e5, lon / 1e5)];
    }
    if (en) row.en = en;
    const score = (exact ? 0 : 1e6) + distance(row);
    if (hits.length === 14 && hits[13].score <= score) continue;
    const index = hits.findIndex(hit => hit.score > score);
    hits.splice(index < 0 ? hits.length : index, 0, { row, score });
    if (hits.length > 14) hits.pop();
  }
  return hits;
}

export async function lookupNature(q, options, signal) {
  const plan = queryPlan(q, options.romanizeKo);
  if (!plan || signal?.aborted) return [];
  const resolve = options.assetUrl || (path => path);
  const url = resolve(plan.kind === 'camp' ? 'korea/camp-search/' + plan.page + '.json' :
    'data/nature-search/' + plan.page + '.json');
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.addEventListener('abort', cancel, { once: true });
  const timeout = setTimeout(cancel, 1200);
  try {
    const response = await fetch(url, { signal: controller.signal, priority: 'low' });
    if (!response.ok) return [];
    const page = await response.json();
    if (!controller.signal.aborted) return selectNature(page, plan, options);
  } catch {
    // Older offline packs and interrupted requests still have the base index.
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', cancel);
  }
  return [];
}
