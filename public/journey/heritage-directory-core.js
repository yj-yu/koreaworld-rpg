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

// The two province directories share this module already. Compile only the
// current words, without adding another per-site index or holding past queries.
export function directoryTerms(query, rawNames = false) {
  return query.trim().split(/\s+/).map(normalize).filter(Boolean).map(text => ({
    text, rawNames, latin: /[a-z]/.test(text), ranges: letterRanges(text, rawNames),
    qualified: /^[가-힣]{1,6}[시군]./.test(text), numeric: /^\d+$/.test(text),
  }));
}

const consonants = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
function letterRanges(text, rawNames) {
  // Keep pasted input from creating an unbounded typed array. A single
  // word longer than 256 characters exceeds the directory labels.
  if (text.length > 256 || !/[ㄱ-ㅎ]/.test(text) && !(rawNames && /[가-힣]/.test(text) && !/[a-z]/.test(text))) return null;
  // A leading consonant covers 21 vowels times 28 final sounds. A
  // complete syllable, digit or other character still matches literally.
  const ranges = new Uint16Array(text.length * 2);
  for (let i = 0; i < text.length; i++) {
    const index = consonants.indexOf(text[i]);
    const lower = index < 0 ? text.charCodeAt(i) : 0xac00 + index * 588;
    ranges[i * 2] = lower;
    ranges[i * 2 + 1] = index < 0 ? lower : lower + 587;
  }
  return ranges;
}

function matchesAt(value, start, ranges, offset, length) {
  for (let i = 0; i < length; i++) {
    // Registry names can contain spaces and paired names in parentheses.
    let code = value.charCodeAt(start++);
    while (code <= 45 && " '()-".includes(value[start - 1])) code = value.charCodeAt(start++);
    if (start > value.length) return false;
    const j = (offset + i) * 2;
    if (code < ranges[j] || code > ranges[j + 1]) return false;
  }
  return true;
}

function containsRange(value, ranges, offset = 0) {
  const size = ranges.length / 2 - offset;
  const lower = ranges[offset * 2], upper = ranges[offset * 2 + 1];
  for (let i = 0; i <= value.length - size; i++) {
    const code = value.charCodeAt(i);
    if (code >= lower && code <= upper && matchesAt(value, i + 1, ranges, offset + 1, size - 1)) return true;
  }
  return false;
}

// An explicit district must come from this same record. The remainder may
// describe only a species or part of a site name, skipping a village label.
export function districtMatch(term, district, englishDistrict, name) {
  const { text, ranges, qualified, latin } = term;
  if (ranges) {
    if (containsRange(name, ranges) || containsRange(district, ranges)) return true;
    if (text.length > district.length && matchesAt(district, 0, ranges, 0, district.length) &&
        containsRange(name, ranges, district.length)) return true;
  } else if (qualified && text.startsWith(district) && name.includes(text.slice(district.length))) return true;
  // A province is already selected in the museum and heritage directories.
  // Allow 안성청룡사 or 고령ㅈㅅㅅ, but only after the literal district
  // stem and with at least two characters left for the site itself.
  const stem = district.length - 1;
  if (term.rawNames && text[0] === district[0] && stem >= 2 && text.length >= stem + 2 && /[시군]$/.test(district) &&
      text.startsWith(district.slice(0, stem))) {
    return ranges ? containsRange(name, ranges, stem) : name.includes(text.slice(stem));
  }
  if (ranges) return false;
  if (latin && englishDistrict) {
    return text.length > englishDistrict.length && text.startsWith(englishDistrict) &&
      name.includes(text.slice(englishDistrict.length));
  }
  return false;
}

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

// Share accessors across all sites. The translator and cached strings only
// live as long as the open province. Paging in English needs labels but
// never needs folded keys until the first search that can match them.
class HeritageSite {
  #area;
  #label;
  #search;

  constructor(id, district, name, type, stamp, x, z, distance, area) {
    this.id = id;
    this.district = district;
    this.name = name;
    this.type = type;
    this.stamp = stamp;
    this.x = x;
    this.z = z;
    this.distance = distance;
    this.#area = area;
  }

  get enName() { return this.#label ??= this.#area.en(this.name); }
  get enDistrict() { return this.#area.label ??= this.#area.en(this.district); }
  get enSearch() { return this.#search ??= normalize(this.enName); }
  get districtSearch() { return this.#area.search ??= normalize(this.enDistrict); }
}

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
    if (!area) districts.set(district, area = { en });
    return new HeritageSite(id, district, name, type, stamp, mx, mz, Math.hypot(mx - x, mz - z), area);
  });
  return rows.sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id));
}

export function findHeritage(rows, { query = '', district, type, stamp } = {}) {
  // Keep only the folded English key. Compare raw Korean letters with
  // the same range matcher as initials so spaces require no extra index.
  const terms = directoryTerms(query, true);
  return rows.filter(row => {
    if ((district && row.district !== district) || (type && row.type !== type) || (stamp && !row.stamp)) return false;
    for (const term of terms) {
      if (term.numeric && row.id.includes(term.text)) continue;
      if (term.ranges) {
        if (!districtMatch(term, row.district, null, row.name)) return false;
        continue;
      }
      if (row.enSearch.includes(term.text) || row.districtSearch.includes(term.text)) continue;
      if (!districtMatch(term, row.district, row.districtSearch, row.enSearch)) return false;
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
