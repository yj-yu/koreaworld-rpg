import { checkAbort } from '../fetch.js';
const coordinate = (value, lo, hi) => Number.isSafeInteger(value) && value >= lo && value <= hi;
const point = (x, z) => coordinate(x, -230000, 450000) && coordinate(z, -130000, 510000);
const date = s => typeof s === 'string' && /^20\d\d-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;

export function decode(data, district) {
  const [area, , , count] = district;
  if (data?.v !== 1 || data.area !== area || !Array.isArray(data.rows) ||
      data.rows.length !== count || !(count >= 1 && count <= 320)) throw Error('Wrong cycling district');
  const roads = data.rows.map(row => {
    if (!Array.isArray(row) || row.length !== 8) throw Error('Invalid cycling record');
    const [name, x, z, endX, endZ, length, type, day] = row;
    const gap = Math.hypot(x - endX, z - endZ);
    if (typeof name !== 'string' || !name.trim() || name.length > 60 || /[<>\p{Cc}\p{Cf}]/u.test(name) ||
        !point(x, z) || !point(endX, endZ) || !coordinate(length, 250, 100000) ||
        !coordinate(type, 0, 4) || !date(day) || gap < 250 || gap > length * 1.1 || length > gap * 4) {
      throw Error('Invalid cycling endpoints');
    }
    return { area, name, start: { x, z }, end: { x: endX, z: endZ }, length, type, day };
  });
  // The source repeats road names within a district. Use snapshot order,
  // never changing distance rank, to distinguish them in the bounded log.
  const counts = new Map(), index = new Map();
  for (const { name } of roads) counts.set(name, (counts.get(name) || 0) + 1);
  for (const road of roads) {
    const { name } = road;
    if (counts.get(name) < 2) continue;
    index.set(name, (index.get(name) || 0) + 1);
    road.name += ' (' + index.get(name) + '/' + counts.get(name) + ')';
  }
  return roads;
}

export async function fetchRoads(district, signal) {
  const response = await fetch(district[4], { signal });
  const limit = 26000;
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel();
    throw Error('Cycle roads unavailable');
  }
  const bytes = new Uint8Array(limit);
  const reader = response.body.getReader();
  let size = 0;
  for (;;) {
    const part = await reader.read();
    if (part.done) break;
    if (size + part.value.length > limit) {
      await reader.cancel();
      throw Error('Oversize cycling inventory');
    }
    bytes.set(part.value, size);
    size += part.value.length;
  }
  checkAbort(signal);
  const page = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size)));
  if (page?.v !== 1) globalThis.dispatchEvent?.(new Event('koop:skew'));
  return decode(page, district);
}

export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const fold = s => s.toLowerCase().replace(/\s/g, '');
export function matches(roads, pos, { query = '', type = -1, short = false }, translate = s => s) {
  const key = fold(query);
  const hits = [];
  for (const road of roads) {
    if (type !== -1 && road.type !== type || short && road.length > 2000) continue;
    if (key && !fold(road.name).includes(key) && !fold(translate(road.name)).includes(key)) continue;
    const gap = Math.min(distance(pos, road.start), distance(pos, road.end));
    hits.push({ road, gap });
  }
  return hits.sort((a, b) => a.gap - b.gap || a.road.length - b.road.length);
}
