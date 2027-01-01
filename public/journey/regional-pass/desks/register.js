// Keep the optional register out of the route and district pack readers.
export const source = new URL('../../../data/regional-desks.json', import.meta.url);
export const ceiling = 58000;
const integer = (n, low, high) => Number.isSafeInteger(n) && n >= low && n <= high;
const label = s => typeof s === 'string' && s.length <= 80 && /[가-힣]/.test(s) &&
  !/[<>\p{Cc}\p{Cf}]/u.test(s) && !/(?:\d[\s-]*){9}/.test(s);
const validDay = day => typeof day === 'string' && /^20\d\d-\d\d-\d\d$/.test(day) &&
  Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;

export function validate(data) {
  if (data?.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unknown desk schema');
  }
  const { rows, districts, hours } = data;
  if (!Array.isArray(rows) || !integer(rows.length, 1, 650) ||
      !Array.isArray(districts) || !integer(districts.length, 1, 250) ||
      !districts.every(label) || new Set(districts).size !== districts.length ||
      !Array.isArray(hours) || !integer(hours.length, 1, 128) || hours[0] !== null) {
    throw Error('Unexpected desk directory');
  }
  for (let i = 1; i < hours.length; i++) {
    const pair = hours[i];
    if (!Array.isArray(pair) || pair.length !== 2 || !integer(pair[0], 0, 1438) ||
        !integer(pair[1], pair[0] + 1, 1439)) throw Error('Invalid registered hours');
  }
  const locations = new Set();
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 9) throw Error('Unexpected desk fields');
    const [area, name, lat, lon, day, languages, summer, winter, daily] = row;
    if (!integer(area, 0, districts.length - 1) || !label(name) ||
        !integer(lat, 33020000, 38680000) || !integer(lon, 124480000, 131970000) ||
        !validDay(day) || typeof languages !== 'string' || !/^[YN?]{3}$/.test(languages) ||
        !integer(summer, 0, hours.length - 1) || !integer(winter, 0, hours.length - 1) ||
        !integer(daily, 0, 1)) throw Error('Invalid desk');
    const key = lat + '/' + lon;
    if (locations.has(key)) throw Error('Ambiguous desk position');
    locations.add(key);
  }
  return data;
}

export async function load(signal) {
  const response = await fetch(source, { signal });
  if (response.status !== 200 || !response.body || Number(response.headers.get('content-length')) > ceiling) {
    await response.body?.cancel();
    throw Error('Desk register unavailable');
  }
  const buffer = new Uint8Array(ceiling);
  const reader = response.body.getReader();
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (length + value.length > ceiling) {
      await reader.cancel();
      throw Error('Oversized desk register');
    }
    buffer.set(value, length);
    length += value.length;
  }
  signal.throwIfAborted();
  return validate(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length))));
}
