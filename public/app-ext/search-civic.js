// Loaded on demand. Reuse the coverage mask, in-flight downloads and
// nine-tile LRU used by the regional civic simulation.
import { civicKinds, parkTypes, playKinds } from './search-civic-query.js';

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
  const kind = kinds[0];
  if (kind === 'school' || kind === 'library' || kind.endsWith('학교')) {
    // Anonymous civic points cannot distinguish grade levels. Use the
    // named regional directory only, never a second pin for one school.
    const { educationRows } = await import('./regional/education.js');
    return educationRows(kind, { x, z }, seoul, signal, assetUrl);
  }
  const play = playKinds.indexOf(kind);
  if (play >= 0) {
    try {
      const { playSearch } = await import('./regional/play.js');
      if (signal?.aborted) return [];
      return await playSearch(play, kind, x, z, seoul, manifest, signal, assetUrl);
    } catch (error) {
      if (signal?.aborted) return [];
      throw error;
    }
  }
  if (!Object.hasOwn(labels, kind)) {
    const { nearbyPlaces } = await import('./regional/nearby.js');
    if (signal?.aborted) return [];
    try {
      if (kind.endsWith('공원')) {
        const type = parkTypes.indexOf(kind) + 1;
        const rows = await nearbyPlaces('park', { x, z }, seoul, signal, assetUrl, manifest, type);
        for (const row of rows) row[1] = kind;
        return rows;
      }
      return await nearbyPlaces(kind, { x, z }, seoul, signal, assetUrl, manifest);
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
