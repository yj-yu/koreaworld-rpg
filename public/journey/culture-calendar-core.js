export const firstYear = 2018;
export const lastYear = 2026;
const lastMonth = (lastYear - firstYear) * 12 + 10;

function validSeries(values) {
  if (!Array.isArray(values) || values.length > 214 || values.length % 2) return false;
  let prior = -1;
  for (let i = 0; i < values.length; i += 2) {
    const month = values[i], count = values[i + 1];
    if (!Number.isInteger(month) || month <= prior || month > lastMonth ||
        !Number.isInteger(count) || count <= 0) return false;
    // Every month admits the first 28 days, including a non-leap February.
    if (count > 28 && count > new Date(Date.UTC(firstYear, month + 1, 0)).getUTCDate()) return false;
    prior = month;
  }
  return true;
}

// SGIS stores Gwangju and Jeonnam under a shared province label.
export function calendarCity(name) {
  if (name === '세종시') return '세종';
  const province = name.split(' ')[0];
  if (province === '전남광주') return name.endsWith('구') ? '광주' : name.replace(/^전남광주 /, '전남 ');
  return /^(대구|대전|부산|울산|인천)$/.test(province) ? province : name;
}

// The packed coordinates are guards against a stale city list, never
// navigation points. Only the running game's own stamp can be selected.
function additionalStamps(data, stamps) {
  const refs = new Map();
  if (data.anchors === undefined) return refs;
  if (!Array.isArray(data.anchors) || data.anchors.length > data.rows.length) throw Error('Invalid calendar anchors');
  for (const ref of data.anchors) {
    if (!Array.isArray(ref) || ref.length !== 4 || !ref.every(Number.isSafeInteger)) throw Error('Invalid calendar reference');
    const [i, index, x, z] = ref;
    const row = data.rows[i];
    if (row?.[3] !== 0 || typeof row[0] !== 'string' || index < 0 || refs.has(i)) throw Error('Invalid calendar reference');
    const point = stamps.get(calendarCity(row[0]))?.[index];
    refs.set(i, point && Math.round(point.x) === x && Math.round(point.z) === z ? point : null);
  }
  return refs;
}

export function calendarRegions(data, cities, position) {
  if (data?.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unknown calendar version');
  }
  if (!Array.isArray(data.rows) || !data.rows.length || data.rows.length > 240) throw Error('Invalid region list');
  const stamps = new Map(cities.map(city => [city.id, city.regions]));
  const additional = additionalStamps(data, stamps);
  const districts = new Map();
  let nearest, best = Infinity;
  for (let i = 0; i < data.rows.length; i++) {
    const row = data.rows[i];
    if (!Array.isArray(row) || row.length !== 4 || ![0, 1].includes(row[3])) throw Error('Invalid calendar row');
    const [name, festivals, performances, verified] = row;
    if (typeof name !== 'string' || !/^(?:세종시|[가-힣]{2,4} [가-힣]{1,8}[시군구])$/.test(name) ||
        districts.has(name) || !validSeries(festivals) || !validSeries(performances) ||
        !(festivals.length || performances.length)) throw Error('Invalid district calendar');
    // Only use a matching City stamps reference point. Register coordinates
    // are unsuitable for travel because many events share an agency pin.
    const mark = verified ? stamps.get(name.replace(/^전남광주 /, '전남 '))?.[0] : additional.get(i);
    const district = { name, region: name.split(' ')[0], festivals, performances };
    districts.set(name, district);
    if (!mark || !Number.isFinite(mark.x) || !Number.isFinite(mark.z)) continue;
    district.target = { name, x: mark.x, z: mark.z };
    const distance = Math.hypot(mark.x - position.x, mark.z - position.z);
    if (distance < best) {
      nearest = district;
      best = distance;
    }
  }
  return { districts, nearest: nearest ?? districts.values().next().value };
}

// The monthly chart shows both series independently. A festival and a
// performance may have the same start date, so do not add the two counts.
export function calendarCounts({ festivals, performances }, year = 0) {
  return [festivals, performances].map(series => {
    const counts = new Uint16Array(12);
    for (let i = 0; i < series.length; i += 2) {
      const month = series[i];
      if (!year || firstYear + Math.floor(month / 12) === year) counts[month % 12] += series[i + 1];
    }
    return counts;
  });
}

export function calendarYears({ festivals, performances }, month) {
  // The source covers nine consecutive years. Visit each marked year once.
  const seen = [], years = [];
  for (const values of [festivals, performances]) {
    for (let i = 0; i < values.length; i += 2) {
      if (month == null || values[i] % 12 === month) seen[Math.floor(values[i] / 12)] = true;
    }
  }
  for (let i = 0; i < seen.length; i++) if (seen[i]) years.push(firstYear + i);
  return years;
}

// These places have facility records but no monthly series. They do not
// participate in nearest-city selection, counts or stamp navigation.
export const spacesOnly = [
  '강원 홍천군', '경남 고성군', '경남 사천시', '경남 함안군', '경북 영덕군', '전남광주 여수시',
];

// Keep the small exception list here. No register page is requested when
// browsing months, even on a district that has venue information.
const calendarOnly = [
  '경기 군포시', '경북 고령군', '경북 상주시', '경북 영양군', '경북 예천군',
  '대구 동구', '대구 북구', '대구 서구', '부산 강서구', '부산 동래구',
  '인천 계양구', '인천 서해구', '인천 연수구', '인천 영종구', '인천 옹진군', '인천 제물포구',
  '전남광주 고흥군', '전남광주 곡성군', '전남광주 광산구', '전남광주 구례군',
  '전남광주 신안군', '전남광주 장흥군', '충남 계룡시',
];

export const hasSpaces = key => !calendarOnly.includes(key);
