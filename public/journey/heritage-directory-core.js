// Each URL remains a literal so the build versions the individual public files.
export const provinces = [
  ['경기', 'Gyeonggi', new URL('../data/heritage-local/gg.json', import.meta.url)],
  ['강원', 'Gangwon', new URL('../data/heritage-local/gw.json', import.meta.url)],
  ['충북', 'Chungbuk', new URL('../data/heritage-local/cb.json', import.meta.url)],
  ['충남', 'Chungnam', new URL('../data/heritage-local/cn.json', import.meta.url)],
  ['전북', 'Jeonbuk', new URL('../data/heritage-local/jb.json', import.meta.url)],
  ['전남', 'Jeonnam', new URL('../data/heritage-local/jn.json', import.meta.url)],
  ['경북', 'Gyeongbuk', new URL('../data/heritage-local/gb.json', import.meta.url)],
  ['경남', 'Gyeongnam', new URL('../data/heritage-local/gn.json', import.meta.url)],
  ['제주', 'Jeju', new URL('../data/heritage-local/jeju.json', import.meta.url)],
];

export const types = {
  fort: '성곽과 성터', tomb: '고분과 능묘', school: '서원과 향교', temple: '사찰',
  pagoda: '탑', tower: '탑과 망루', pavilion: '누각과 정자', archaeology: '유적',
  garden: '정원', landscape: '경관', shrine: '사당', bridge: '다리', monument: '기념물',
};

// Select the nearest represented region even from Seoul or another metropolitan city.
// Use the game's already-projected region centers, without loading a national index.
export function nearestProvince(cities, { x, z }, cityAt) {
  // A township or a local stamp can be much closer than its district centre.
  // Keep the broad stamp collection radius from pulling the directory across
  // a border at shared sites like Mangi fortress (Anseong and Eumseong).
  const city = cityAt?.(x, z);
  if (city) {
    const key = city.id.split(' ')[0];
    if (provinces.some(([id]) => id === key)) {
      let fringe = false;
      for (const point of city.spots) {
        const d = (point.x - x) ** 2 + (point.z - z) ** 2;
        if (d < 150 ** 2) return key;
        if (d < point.r ** 2) fringe = true;
      }
      if (!fringe) return key;
    }
  }
  let selected = provinces[0][0], best = Infinity;
  for (const city of cities || []) {
    const province = city.id.split(' ')[0];
    if (!provinces.some(([key]) => key === province)) continue;
    for (const region of city.regions) {
      const d = (region.x - x) ** 2 + (region.z - z) ** 2;
      if (d < best) { best = d; selected = province; }
    }
  }
  return selected;
}

const normalize = value => value.normalize('NFC').toLowerCase().replace(/[\s'()-]/g, '');

// Whole-name lookup can decline long names and ordinal numbers. Keep those searchable
// by romanizing the individual Hangul runs with the existing place-name dictionaries.
export function englishSite(value, lang) {
  const whole = lang?.en?.(value) || value;
  if (!/[가-힣]/.test(whole)) return whole;
  return value.replace(/[가-힣]+/g, word => {
    const part = lang?.en?.(word) || word;
    return /[가-힣]/.test(part) ? lang?.place?.(word) || part : part;
  });
}

// The search index belongs to a single open province. Keep distance order when filtering.
export function heritageRows(data, province, { x, z }, toXZ, en = s => s) {
  if (data?.v !== 1 || data.province !== province || !Array.isArray(data.rows) ||
      !data.rows.length || data.rows.length > 2000) throw Error('Unexpected heritage schema');
  // Share each district label and folded search text across its sites.
  // Registry IDs are already normalized digits.
  const districts = new Map();
  const rows = data.rows.map(([id, district, name, type, lat, lon, stamp = 0]) => {
    if (typeof id !== 'string' || !/^\d{13}$/.test(id) || !Object.hasOwn(types, type) ||
        !name || !district || ![0, 1].includes(stamp) || !Number.isFinite(lat) || !Number.isFinite(lon) ||
        lat < 33 || lat > 39 || lon < 124 || lon > 132) throw Error('Invalid heritage record');
    const [mx, mz] = toXZ(lat, lon);
    let area = districts.get(district);
    if (!area) {
      const label = en(district);
      area = { label, search: normalize(district + '|' + label) };
      districts.set(district, area);
    }
    const enName = en(name), enDistrict = area.label;
    return { id, district, name, type, enName, enDistrict, stamp, x: mx, z: mz,
      distance: Math.hypot(mx - x, mz - z),
      search: normalize(name + '|' + enName), districtSearch: area.search };
  });
  return rows.sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id));
}

export function findHeritage(rows, { query = '', district, type, stamp } = {}) {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  const numeric = terms.some(term => /^\d+$/.test(term));
  return rows.filter(row => {
    if ((district && row.district !== district) || (type && row.type !== type) || (stamp && !row.stamp)) return false;
    for (const term of terms) {
      if (numeric && row.id.includes(term)) continue;
      if (!row.search.includes(term) && !row.districtSearch.includes(term)) return false;
    }
    return true;
  });
}

// Only the most recent selection may publish results, even when the server ignores abort().
export function provinceLoader(signal, fetchData = fetch, sources = provinces) {
  let current;
  signal.addEventListener('abort', () => current?.abort(), { once: true });
  return async (province, ready, failed) => {
    if (signal.aborted) return;
    current?.abort();
    const request = current = new AbortController();
    try {
      const entry = sources.find(([key]) => key === province);
      if (!entry) throw Error('Unknown region');
      const response = await fetchData(entry[2], { signal: request.signal });
      if (!response.ok) throw Error('Regional directory ' + response.status);
      if (request.signal.aborted) return;
      const payload = await response.json();
      if (!request.signal.aborted) ready(payload);
    } catch (error) {
      if (!request.signal.aborted) failed(error);
    }
  };
}
