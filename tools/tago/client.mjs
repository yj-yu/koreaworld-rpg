// Offline only. No credential, URL, HTTP body or transport exception should
// reach a public pack, log, or thrown diagnostic.
import { setTimeout as delay } from 'node:timers/promises';

const operations = {
  cities: 'BusRouteInfoInqireService/getCtyCodeList',
  routes: 'BusRouteInfoInqireService/getRouteNoList',
  sequence: 'BusRouteInfoInqireService/getRouteAcctoThrghSttnList',
  stations: 'BusSttnInfoInqireService/getSttnNoList',
  arrivals: 'ArvlInfoInqireService/getSttnAcctoArvlPrearngeInfoList'
};

export function createClient({
  key = process.env.TAGO_SERVICE_KEY, transport = fetch, wait = delay, maxRequests = 2000
} = {}) {
  if (!key?.trim()) throw new Error('Set TAGO_SERVICE_KEY in the environment');
  let token;
  try {
    token = decodeURIComponent(key.trim());
  } catch {
    throw new Error('Invalid TAGO_SERVICE_KEY encoding');
  }
  let requests = 0;

  async function get(operation, params) {
    const url = new URL('https://apis.data.go.kr/1613000/' + operations[operation]);
    url.search = new URLSearchParams({ ...params, _type: 'json', serviceKey: token });
    for (let attempt = 0; attempt < 3; attempt++) {
      if (++requests > maxRequests) throw new Error('TAGO request limit reached');
      if (requests > 1) await wait(attempt ? 1000 * attempt : 100);
      let response;
      try {
        response = await transport(url, { signal: AbortSignal.timeout(20000), redirect: 'error' });
      } catch {
        continue;
      }
      if (response.status >= 500 || response.status === 429) continue;
      if (!response.ok) throw new Error('TAGO HTTP error: ' + operation);
      let payload;
      try {
        payload = (await response.json()).response;
      } catch {
        throw new Error('TAGO returned invalid JSON for ' + operation);
      }
      if (!['00', '0'].includes(String(payload?.header?.resultCode)) || !payload.body) {
        throw new Error('TAGO API error: ' + operation);
      }
      return payload.body;
    }
    throw new Error('TAGO request failed after retries: ' + operation);
  }

  async function read(operation, params = {}) {
    if (!Object.hasOwn(operations, operation)) throw new Error('Unknown TAGO operation');
    const rows = [];
    let total;
    for (let page = 1; page <= 9999; page++) {
      const body = await get(operation, operation === 'cities'
        ? {} : { ...params, pageNo: page, numOfRows: 500 });
      const item = body.items?.item;
      const items = item == null ? [] : Array.isArray(item) ? item : [item];
      if (operation === 'cities') return items;
      const count = Number(body.totalCount);
      if (body.totalCount == null || !Number.isSafeInteger(count) || count < 0 ||
          (total != null && total !== count) || (body.pageNo != null && Number(body.pageNo) !== page)) {
        throw new Error('TAGO inconsistent pagination: ' + operation);
      }
      total = count;
      rows.push(...items);
      if (rows.length === count) return rows;
      if (!items.length || rows.length > count) throw new Error('TAGO incomplete page: ' + operation);
    }
    throw new Error('TAGO too many pages: ' + operation);
  }
  return { read, get requests() { return requests; } };
}
