// Loaded on demand. Reuse the coverage mask, in-flight downloads and
// nine-tile LRU used by the regional civic simulation.
import { civicKinds } from './search-civic-query.js';

export { civicKinds };

// Overture categories were inferred from name endings. The tiles preserve
// no names, addresses or entrances. Label each result by its actual group.
const labels = {
  dong_office: '행정복지센터', gu_office: '시군구청',
  police: '경찰관서', police_hq: '경찰서', fire: '소방기관', health_center: '보건기관'
};
const radius = 5000, limit = 14;

export async function civicSearch(q, pos, manifest, signal, assetUrl) {
  const kinds = civicKinds(q);
  const x = pos?.x, z = pos?.z;
  if (!kinds.length || signal?.aborted || !Number.isFinite(x) || !Number.isFinite(z) ||
      Math.abs(x) > 450000 || Math.abs(z) > 510000) return [];
  const size = manifest?.chunkSize || 500;
  const seoul = (a, b) => manifest?.chunks?.[Math.floor(a / size) + ',' + Math.floor(b / size)];
  if (seoul(x, z)) return [];
  if (!Object.hasOwn(labels, kinds[0])) {
    const { nearbyPlaces } = await import('./regional/nearby.js');
    if (signal?.aborted) return [];
    try {
      return await nearbyPlaces(kinds[0], { x, z }, seoul, signal, assetUrl, manifest);
    } catch (error) {
      if (signal?.aborted) return [];
      throw error;
    }
  }

  // A 10 km box touches at most four 16 km tiles. Cancelling this search
  // must not abort a shared read needed by other callers.
  const [{ around }, { groupOf }] = await Promise.all([
    import('../lib/civic-kr.js'), import('../lib/civic-kr-core.js')
  ]);
  if (signal?.aborted) return [];
  const tiles = await around(x, z, radius, groupOf(kinds), signal);
  if (signal?.aborted) return [];
  const rows = [], distances = new Float64Array(limit);
  for (const kind of kinds) for (const tile of tiles) {
    const points = tile[kind];
    if (!points) continue;
    for (let i = 0; i < points.length; i += 2) {
      const a = points[i], b = points[i + 1];
      const dx = a - x, dz = b - z, d = dx * dx + dz * dz;
      if (d > radius * radius || (rows.length === limit && d >= distances[limit - 1]) || seoul(a, b)) continue;
      // On ties keep requested kind priority, then the source tile order.
      let at = 0;
      while (at < rows.length && distances[at] <= d) {
        if (rows[at][3] === a && rows[at][4] === b) break;
        at++;
      }
      if (at < rows.length && distances[at] === d) continue;
      for (let j = Math.min(rows.length, limit - 1); j > at; j--) {
        rows[j] = rows[j - 1];
        distances[j] = distances[j - 1];
      }
      rows[at] = [labels[kind], '지도상 추정 위치', 'p', a, b];
      distances[at] = d;
    }
  }
  return rows;
}
