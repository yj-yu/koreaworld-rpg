// Each selection is one district. Do not fetch or keep a national coordinate list.
const safe = value => typeof value === 'string' && value.length <= 50 &&
  /[가-힣]/.test(value) && !/[<>\p{Cc}\p{Cf}|]/u.test(value);

export function validate(page, [district, count]) {
  if (page?.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unknown hall format');
  }
  if (!safe(district) || page.label !== district || !Array.isArray(page.rows) ||
      page.rows.length !== count || count < 1 || count > 400) throw Error('Wrong hall page');
  const seen = new Set();
  for (const record of page.rows) {
    if (!Array.isArray(record) || record.length !== 7) throw Error('Unexpected hall columns');
    const [name, town, lat, lon, shared, year, date] = record;
    if (!safe(name) || !safe(town) || !/^[가-힣0-9 ]{2,30}(?:마을회관|리회관|동회관)$/.test(name) ||
        !Number.isInteger(lat) || lat <= 33e6 || lat >= 39e6 ||
        !Number.isInteger(lon) || lon <= 124e6 || lon >= 132e6 ||
        (shared !== 0 && shared !== 1) || !Number.isInteger(year) ||
        typeof date !== 'string' || !/^202[456]-\d\d-\d\d$/.test(date) ||
        (year && (year < 1950 || year > Number(date.slice(0, 4))))) throw Error('Invalid village hall');
    const key = lat + '/' + lon;
    if (seen.has(key)) throw Error('Repeated hall location');
    seen.add(key);
  }
  return page.rows;
}

const compact = word => word.normalize('NFKC').toLowerCase().replace(/[\s'-]/g, '');

export function project(page, district, toXZ, english) {
  const townLabels = new Map();
  return validate(page, district).map(([name, town, lat, lon, shared, year, date]) => {
    const [x, z] = toXZ(lat / 1e6, lon / 1e6);
    if (!Number.isFinite(x) || !Number.isFinite(z)) throw Error('Invalid hall projection');
    const short = name.startsWith(town + ' ') ? name.slice(town.length).trim() : name;
    const stem = short.replace(/(?:마을)?회관$/, '').trim() || town;
    const title = english(stem) + ' Village Hall';
    if (!townLabels.has(town)) townLabels.set(town, english(town));
    const local = townLabels.get(town);
    const key = [name, town, title, local].map(compact).join('|');
    return { name, short, town, title, local, shared, year, date, x, z, key };
  });
}

export function find(rows, origin, { query = '', town = '', use = '', age = '' }) {
  const terms = query.split(/\s+/).map(compact).filter(Boolean);
  const list = [];
  for (const row of rows) {
    if (row === origin || town && town !== row.town || use && Number(use) !== row.shared) continue;
    if (age === 'old' && (!row.year || row.year >= 2000)) continue;
    if (age === 'new' && row.year < 2000) continue;
    if (terms.some(term => !row.key.includes(term))) continue;
    list.push({ row, distance: Math.hypot(origin.x - row.x, origin.z - row.z) });
  }
  return list.sort((a, b) => a.distance - b.distance);
}
