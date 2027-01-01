// On-demand search over the same MOIS standard data as parked-spots.js.
// The source supplies positions, fees and capacity, not entrances or vacancies.
import { TILE, lotTrailer } from '../traffic-ext/parking-lots-tile.js';
import { read, readBytes } from './regional/lookup.js';
import { parkingKind } from './search-civic-query.js';

const RADIUS = 3000, LIMIT = 14, MAX_BYTES = 65536;
const fees = ['무료 주차', '유료 주차', '혼합 요금'];
const localUrl = path => new URL('../' + path, import.meta.url);

function collect(view, gx, gz, x, z, masked, free, rows, distances) {
  if (view.byteLength > MAX_BYTES) return;
  const trailer = lotTrailer(view);
  if (!trailer) return;
  for (const item of trailer.lots) {
    if (!Array.isArray(item)) continue;
    const [u, v, rawName, flags, bays] = item;
    // Bits 0 and 5 denote private lots and coordinates shared by several lots.
    if (!Number.isInteger(flags) || flags < 0 || flags > 63 || (flags & 33)) continue;
    const fee = flags >> 3 & 3;
    if (!fees[fee] || (free && fee)) continue;
    if (!Number.isInteger(u) || !Number.isInteger(v) || u < 0 || v < 0 || u >= TILE * 10 || v >= TILE * 10) continue;
    const a = gx * TILE + u / 10, b = gz * TILE + v / 10;
    const dx = a - x, dz = b - z, d = dx * dx + dz * dz;
    if (d > RADIUS ** 2 || (rows.length === LIMIT && d >= distances[LIMIT - 1]) || masked(a, b)) continue;
    if (typeof rawName !== 'string' || rawName.length > 100) continue;
    const name = rawName.replaceAll('->', '→').replaceAll('<-', '←');
    if (!name.trim() || /[<>\p{Cc}\p{Cf}]/u.test(name) ||
        !Number.isSafeInteger(bays) || bays < 1) continue;

    let at = 0;
    while (at < rows.length && distances[at] <= d) at++;
    if (rows.some(row => row[0] === name && row[3] === a && row[4] === b)) continue;
    if (rows.length === LIMIT) rows.pop();
    distances.copyWithin(at + 1, at);
    distances[at] = d;
    rows.splice(at, 0, [name, '공영주차장, ' + fees[fee] + ', 등록 주차면 ' + bays + '면, 지도상 위치', 'p', a, b]);
  }
}

export async function parkingSearch(q, pos, manifest, signal, assetUrl = localUrl, traffic = globalThis.__game?.traffic) {
  const kind = parkingKind(q), x = pos?.x, z = pos?.z;
  if (!kind || signal?.aborted || !Number.isFinite(x) || !Number.isFinite(z) ||
      Math.abs(x) > 450000 || Math.abs(z) > 510000) return [];
  const size = manifest?.chunkSize || 500;
  const masked = (a, b) => manifest?.chunks?.[Math.floor(a / size) + ',' + Math.floor(b / size)];
  if (masked(x, z)) return [];

  const rows = [], distances = new Float64Array(LIMIT);
  let coverage;
  // At most two 6 km cells per axis. Decode one tile at a time and keep
  // only the nearest pins, in source order on ties. Never retain a view.
  for (let i = Math.floor((x - RADIUS) / TILE); i <= Math.floor((x + RADIUS) / TILE); i++) {
    for (let j = Math.floor((z - RADIUS) / TILE); j <= Math.floor((z + RADIUS) / TILE); j++) {
      if (signal?.aborted) return [];
      const dx = Math.max(0, i * TILE - x, x - (i + 1) * TILE);
      const dz = Math.max(0, j * TILE - z, z - (j + 1) * TILE);
      if (dx * dx + dz * dz > RADIUS ** 2) continue;
      const key = i + '_' + j;
      try {
        let view;
        try { view = traffic?.parkingTile?.(i, j); } catch { /* Traffic may have detached. */ }
        if (view === false) continue;
        if (view === undefined) {
          if (coverage === undefined) {
            coverage = '';
            const index = await read(assetUrl('data/parked-tiles.json'), signal, 65536);
            if (signal?.aborted) return [];
            if (typeof index?.['parking-std'] === 'string') coverage = ',' + index['parking-std'] + ',';
          }
          if (!coverage.includes(',' + key + ',')) continue;
        }
        if (!(view instanceof DataView)) {
          const bytes = await readBytes(assetUrl('data/parking-std/p_' + key + '.bin'), signal, MAX_BYTES);
          if (signal?.aborted) return [];
          view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        }
        collect(view, i, j, x, z, masked, kind === 'free', rows, distances);
      } catch {
        if (signal?.aborted) return [];
        // A damaged or absent cell cannot invalidate the other neighbours.
      }
    }
  }
  return rows;
}
