import { programs, provinces } from './catalog.js';
import { distance } from '../places.js';

export const reach = 170;
export const pageSize = 4;
const safeLabel = value => typeof value === 'string' && value.length >= 2 && value.length <= 80 &&
  /[가-힣]/.test(value) && !/[<>\p{Cc}\p{Cf}]|(?:\d[\s-]*){9}/u.test(value);

export function validate(data, province) {
  if (data?.version !== 1 || data.province !== province ||
      !Array.isArray(data.towns) || !data.towns.length || data.towns.length > 64 ||
      !data.towns.every(safeLabel) || new Set(data.towns).size !== data.towns.length ||
      !Array.isArray(data.rows) || !data.rows.length || data.rows.length > 256) throw Error('Invalid village page');
  for (const row of data.rows) {
    if (!Array.isArray(row) || row.length !== 5) throw Error('Unexpected village fields');
    const [name, town, lat, lon, bits] = row;
    if (!safeLabel(name) || !Number.isInteger(town) || !data.towns[town] ||
        !Number.isInteger(lat) || lat < 33020000 || lat > 38680000 ||
        !Number.isInteger(lon) || lon < 124480000 || lon > 131970000 ||
        !Number.isInteger(bits) || bits < 1 || bits >= 2 ** programs.length) throw Error('Invalid village');
  }
  return data;
}

// Keep the compact rows intact. Only the visible results need formatted text.
export function position(row) {
  return { lat: row[2] / 1e6, lon: row[3] / 1e6 };
}

export function filter(data, town, category, origin) {
  const result = [];
  for (const row of data.rows) {
    if (town >= 0 && row[1] !== town) continue;
    if (category >= 0 && !(row[4] & (1 << category))) continue;
    result.push({ row, d: distance(origin, position(row)) });
  }
  return result.sort((a, b) => a.d - b.d);
}

export function arrived(ctx, row) {
  const st = ctx.game?.st;
  return ctx.mode() === 'foot' && st?.onGround === true && !st.home?.active && !st.stay &&
    !st.seat && !ctx.game.interact?.inside && distance(ctx.position(), position(row)) <= reach;
}

// Each selection replaces the last request. Also guard late results from
// caches or test hosts that do not implement AbortSignal.
export function reader(fetchPage = fetch) {
  let request;
  function cancel() {
    request?.abort();
    request = undefined;
  }
  async function read(index) {
    cancel();
    if (!Number.isInteger(index) || !provinces[index]) throw Error('Unknown village province');
    const [province,, file] = provinces[index];
    const token = request = new AbortController();
    try {
      const response = await fetchPage(file, { signal: token.signal });
      if (request !== token) return;
      if (!response.ok) throw Error('Village page unavailable');
      const data = await response.json();
      if (request === token) return validate(data, province);
    } catch (error) {
      if (request === token) throw error;
    } finally {
      if (request === token) request = undefined;
    }
  }
  return { read, cancel };
}
