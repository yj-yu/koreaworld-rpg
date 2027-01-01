// Single, on-demand snapshot of selected bus checkpoints. Save data contains
// just the ASCII itinerary ID and checkpoint index, never transit schedules.
const prefix = 'transit-extra-';

function validId(id) {
  return typeof id === 'string' && id.length < 80 &&
    /^transit-extra-[a-z]+-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
}

function check(condition) {
  if (!condition) throw new Error('Invalid regional bus snapshot');
}

function label(s) {
  return typeof s === 'string' && s.length > 0 && s.length < 90 && !/[<>\x00-\x1f]/.test(s);
}

function bilingual(ko, en) {
  check(label(ko) && label(en) && /[가-힣]/.test(ko) && /^[ -~]+$/.test(en));
}

function validateStops(stops) {
  check(Array.isArray(stops) && stops.length >= 4 && stops.length <= 6);
  for (const stop of stops) {
    check(Array.isArray(stop) && stop.length === 4);
    const [ko, en, lat, lon] = stop;
    bilingual(ko, en);
    check(Number.isFinite(lat) && lat >= 34 && lat <= 38.6 &&
      Number.isFinite(lon) && lon >= 126 && lon <= 130);
  }
}

export function decodeTransit(pack, id, selected) {
  if (pack?.v !== 1 && typeof window !== 'undefined') {
    window.dispatchEvent(new Event('koop:skew'));
  }
  // The published v1 snapshot has 46 lines and 229 checkpoints. An
  // incomplete snapshot must not be mistaken for a retired route on resume.
  check(pack?.v === 1 && pack.areas && Array.isArray(pack.lines) &&
    pack.lines.length >= 46 && pack.lines.length <= 100);
  let checkpoints = 0;
  const seen = new Set();
  const result = [];
  for (const row of pack.lines) {
    check(Array.isArray(row) && row.length === 5);
    const [key, slug, number, numberEn, stops] = row;
    check(Array.isArray(stops));
    checkpoints += stops.length;
    check(label(slug) && label(key) && /^[a-z]+$/.test(key) && label(number) && label(numberEn));
    check(/^[가-힣0-9-]+$/.test(number) && /^[A-Za-z0-9 -]+$/.test(numberEn));
    const routeId = prefix + key + '-' + slug;
    check(validId(routeId) && !seen.has(routeId));
    seen.add(routeId);
    if (id !== undefined && routeId !== id) continue;
    const details = pack.areas[key];
    check(Array.isArray(details) && details.length === 3);
    const [area, areaEn, datasets] = details;
    bilingual(area, areaEn);
    check(Array.isArray(datasets) && datasets.length && datasets.every(Number.isSafeInteger));
    validateStops(stops);
    if (selected && !selected.has(routeId)) continue;
    const first = stops[0], last = stops[stops.length - 1];
    const service = /[0-9]$/.test(number) ? number + '번' : number;
    result.push({
      id: routeId, area, areaEn, service, numberEn,
      name: area.split(' ')[1].slice(0, -1) + ' ' + service + ' ' + first[0] + ' → ' + last[0],
      en: areaEn.split(',')[0] + ' Bus ' + numberEn + ' ' + first[1] + ' to ' + last[1],
      source: '공공데이터포털 / data.go.kr ' + datasets.join(', '),
      stops,
    });
  }
  check(checkpoints >= 229);
  if (selected) check(result.length === selected.size);
  return result;
}

function checkAbort(signal) {
  if (signal?.aborted) throw signal.reason || new DOMException('Aborted', 'AbortError');
}

export async function extraRoutes(category, {id, signal} = {}) {
  if (category !== 'bus' || (id !== undefined && !validId(id))) return [];
  return decodeTransit(await busPack(signal),id);
}

export async function busPack(signal) {
  checkAbort(signal);
  const url = new URL('../../data/regional-pass/transit-bus.json', import.meta.url);
  const response = await fetch(url, {signal});
  checkAbort(signal);
  if (!response.ok || response.status === 206) throw new Error('Regional bus HTTP ' + response.status);
  const pack = await response.json();
  checkAbort(signal);
  return pack;
}
