const text = s => typeof s === 'string' && s.trim() && s.length <= 48 && !/[<>\p{Cc}\p{Cf}]/u.test(s);
const point = (x, z) => Number.isSafeInteger(x) && x >= -230000 && x <= 450000 &&
  Number.isSafeInteger(z) && z >= -130000 && z <= 510000;

export function readAreas(index, total) {
  if (index?.v !== 1 || !Array.isArray(index.areas) || !index.areas.length ||
      index.areas.length > 250) throw Error('Invalid storage index');
  const seen = new Set();
  return index.areas.map(row => {
    if (!Array.isArray(row) || row.length !== 5) throw Error('Invalid district');
    const [area, page, count, x, z] = row;
    if (!text(area) || seen.has(area) || !point(x, z) || !Number.isInteger(page) ||
        page < 0 || page >= total || !Number.isInteger(count) || count < 1 || count > 360) {
      throw Error('Invalid storage district');
    }
    seen.add(area);
    return { area, page, count, x, z };
  });
}

const stop = (name, d) => text(name) && Number.isInteger(d) && d >= 0 && d <= 400;

export function readSites(data, district) {
  if (data?.v !== 1 || !Array.isArray(data.districts) || data.districts.length > 250) {
    throw Error('Invalid storage data');
  }
  const sections = data.districts.filter(row => Array.isArray(row) && row[0] === district.area);
  const rows = sections[0]?.[1];
  if (sections.length !== 1 || !Array.isArray(rows) || rows.length !== district.count) {
    throw Error('Storage inventory mismatch');
  }
  for (const row of rows) {
    if (!Array.isArray(row) || ![5, 7, 9].includes(row.length)) throw Error('Invalid rack record');
    const [x, z, spaces, flags, date, bus, gap, rail, metres] = row;
    if (!point(x, z) || !(spaces === null || Number.isInteger(spaces) && spaces > 0 && spaces <= 65535) ||
        !Number.isInteger(flags) || flags < 0 || flags > 42 || [0, 2, 4].some(k => (flags >> k & 3) === 3) ||
        typeof date !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(date) ||
        !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date ||
        row.length > 5 && !stop(bus, gap) && !(row.length === 9 && bus === '' && gap === null) ||
        row.length === 9 && !stop(rail, metres)) throw Error('Invalid rack attributes');
  }
  return rows;
}

export const feature = (flags, shift) => (flags >> shift & 3) === 2;
const fold = name => (name || '').toLowerCase().replace(/\s/g, '');

export function search(rows, pos, { query = '', selected = [], minimum = 0, transfer = '' }) {
  const key = fold(query);
  const hits = [];
  for (const row of rows) {
    const [x, z, spaces, flags, , bus, , rail] = row;
    if (selected.some(k => !feature(flags, k)) || minimum && !(spaces >= minimum)) continue;
    if (transfer === 'bus' && !bus || transfer === 'rail' && !rail) continue;
    if (key && !fold(bus).includes(key) && !fold(rail).includes(key)) continue;
    hits.push({ row, d: Math.hypot(pos.x - x, pos.z - z) });
  }
  return hits.sort((a, b) => a.d - b.d);
}
