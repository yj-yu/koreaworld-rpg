// Direct map queries share the named KOIES and library pages with
// the regional guide. No decoded page remains after a search.
import { read, loadPage } from './lookup.js';
import { boundedDistance } from './indexing.js';
import { toRow } from './place.js';

const indexUrl = new URL('./education.json', import.meta.url);
const sources = { school: 'koies', library: 'dataPortal' };
const radius = 5000, limit = 14;
const unsafe = /[<>\p{Cc}\p{Cf}]|폐교|휴교|폐관|폐쇄|운영준비중|개관예정/u;

export async function educationRows(category, pos, seoul, signal, assetUrl) {
  if (signal?.aborted) return [];
  const kind = category === 'library' ? 'library' : 'school';
  const grade = category === kind ? '' : category;
  const index = await read(indexUrl, signal, 8192);
  const boxes = index?.[kind];
  if (signal?.aborted || !Array.isArray(boxes) || !Array.isArray(index.areas)) return [];

  // Include every intersecting page, even on a district boundary. The
  // offline check bounds nationwide overlap of the expanded boxes at four.
  const pages = boxes.filter(box => boundedDistance(box, pos, radius) <= radius);
  if (!pages.length || pages.length > 4) return [];
  const best = [];
  const distances = new Float64Array(limit);
  // At most one decoded page live. A failure must not hide a neighbour.
  for (const box of pages) {
    if (signal?.aborted) return [];
    let rows;
    try { rows = await loadPage(box[4], signal, assetUrl); }
    catch { continue; }
    if (signal?.aborted) return [];
    for (const row of rows) consider(row);
  }
  return signal?.aborted ? [] : best.map(row => toRow(row, sources, index.areas));

  function consider(row) {
    if (!Array.isArray(row) || row[3] !== kind) return;
    const [name, x, z] = row;
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(z)) return;
    const d = (x - pos.x) ** 2 + (z - pos.z) ** 2;
    if (d > radius * radius || (best.length === limit && d >= distances[limit - 1])) return;
    if (typeof name !== 'string' || !name.trim() || name.length > 100 || unsafe.test(name) ||
        (grade && !name.includes(grade)) || seoul(x, z)) return;

    // Multiple grade bands may share a campus. Keep different names,
    // including a primary and middle school at the same coordinates.
    const duplicate = best.findIndex(r => r[0] === name && (r[1] - x) ** 2 + (r[2] - z) ** 2 < 400 ** 2);
    if (duplicate !== -1 && distances[duplicate] <= d) return;
    let at = duplicate === -1 ? Math.min(best.length, limit - 1) : duplicate;
    while (at && d < distances[at - 1]) {
      best[at] = best[at - 1];
      distances[at] = distances[at - 1];
      at--;
    }
    best[at] = row;
    distances[at] = d;
  }
}
