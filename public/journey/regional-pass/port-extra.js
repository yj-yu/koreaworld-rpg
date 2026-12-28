const prefix = 'port-extra-';
const source = '여수시 / Yeosu City, data.go.kr 15039994';

function invalid() {
  throw Error('Invalid regional port pack');
}

function labels(ko, en) {
  if (typeof ko !== 'string' || !/^[가-힣 ]{1,65}$/.test(ko) ||
      typeof en !== 'string' || !/^[A-Za-z ,]{1,90}$/.test(en)) invalid();
}

export function decodePorts(pack, id) {
  if (pack?.version !== 1) {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('koop:skew'));
    invalid();
  }
  // A smaller snapshot than the published v1 routes could discard an
  // island checkpoint during restore, even if the JSON is well formed.
  if (!Array.isArray(pack.rows) || pack.rows.length < 4 || pack.rows.length > 32) invalid();
  let checkpoints = 0;
  const seen = new Set(), result = [];
  for (const row of pack.rows) {
    if (!Array.isArray(row) || row.length !== 4) invalid();
    const [slug, name, en, stops] = row;
    if (!Array.isArray(stops) || stops.length < 3 || stops.length > 6) invalid();
    checkpoints += stops.length;
    if (typeof slug !== 'string' || !/^[a-z]{1,40}$/.test(slug) || seen.has(slug)) invalid();
    seen.add(slug);
    const key = prefix + slug;
    if (id !== undefined && id !== key) continue;
    labels(name, en);
    for (const stop of stops) {
      if (!Array.isArray(stop) || stop.length !== 4) invalid();
      const [ko, english, lat, lon] = stop;
      labels(ko, english);
      if (!Number.isFinite(lat) || lat <= 34.2 || lat >= 34.65 ||
          !Number.isFinite(lon) || lon <= 127.35 || lon >= 127.8) invalid();
    }
    result.push({id: key, area: '전남 여수시', areaEn: 'Yeosu, Jeonnam', name, en, source, stops});
  }
  if (checkpoints < 15) invalid();
  return result;
}

function checkAbort(signal) {
  if (signal?.aborted) throw signal.reason || new DOMException('Aborted', 'AbortError');
}

export async function extraRoutes(category, {id, signal} = {}) {
  if (category !== 'ferry') return [];
  if (id !== undefined && (typeof id !== 'string' || !/^port-extra-[a-z]{1,40}$/.test(id))) return [];
  checkAbort(signal);
  const url = new URL('../../data/regional-pass/port-yeosu.json', import.meta.url);
  const response = await fetch(url, {signal});
  checkAbort(signal);
  if (!response.ok || response.status === 206) throw Error('Regional ports HTTP ' + response.status);
  const pack = await response.json();
  checkAbort(signal);
  return decodePorts(pack, id);
}
