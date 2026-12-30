import { metres, muted, title } from '../widgets.js';
import { checkAbort } from '../fetch.js';
import { distance } from '../line.js';
import { provinces, programs } from '../../rural/villages/catalog.js';
import { position, reader } from '../../rural/villages/directory.js';

// The campsite release groups Gwangju with Jeonnam. Its camp towns
// are cities and counties. Never match metropolitan districts by name.
function province(origin) {
  if (origin.region !== '전남광주') return origin.region;
  return /[시군]$/.test(origin.district) ? '전남' : null;
}

// A map comparison, never a claim that a river or ridge can be crossed.
// Keep only the three closest distinct pins and release the province page.
export function nearby(origin, page) {
  const town = page.towns.indexOf(origin.district);
  const results = [];
  if (town < 0 || page.province !== province(origin)) return results;
  for (const row of page.rows) {
    if (row[1] !== town) continue;
    const point = position(row);
    const range = distance(origin, point);
    if (!(range > 300 && range <= 10000) ||
        results.some(p => p.lat === point.lat && p.lon === point.lon)) continue;
    const i = results.findIndex(p => p.range > range);
    if (i === -1 && results.length === 3) continue;
    results.splice(i < 0 ? results.length : i, 0, {
      ...point, name: row[0], range, mask: row[4],
    });
    if (results.length > 3) results.pop();
  }
  return results;
}

export async function compare(origin, signal, fetchPage) {
  const index = provinces.findIndex(([name]) => name === province(origin));
  if (index < 0) return [];
  checkAbort(signal);
  const source = reader(fetchPage);
  signal.addEventListener('abort', source.cancel, { once: true });
  try {
    const page = await source.read(index);
    checkAbort(signal);
    return nearby(origin, page);
  } finally {
    signal.removeEventListener('abort', source.cancel);
  }
}

export function activities(mask, t) {
  return programs.filter((_, i) => mask & (1 << i)).map(([, label]) => t(label)).join(', ');
}

// Render only on demand. A repeated visit reuses the pins, never the
// buttons, labels, language, navigation callbacks or an in-flight request.
export function renderTrips(pins, { ctx, action, show, active, back, name, place }) {
  const { t } = ctx;
  const status = muted('');
  status.setAttribute('role', 'status');
  const items = [back, title(name), muted(t('같은 시군구에서 야영장과 직선거리 300 m 초과, 10 km 이내인 체험마을이에요.')),
    muted(t('공공데이터포털, 2026년 9월 기준입니다. 체험 내용과 운영 여부는 달라질 수 있어요.')),
    muted(t('마을을 눌러 지도에 표시해요. 실제 이동 경로와 거리는 다를 수 있어요.')), status];
  if (!pins.length) items.push(muted(t('조건에 맞는 체험마을이 없어요.')));
  for (const v of pins) {
    items.push(action(place(v.name) + ' / ' + metres(v.range), () => {
      if (!ctx.navigate(v.lat, v.lon, v.name) && active()) status.textContent = t('경로를 불러올 수 없어요.');
    }), muted(activities(v.mask, t)));
  }
  show(...items);
}
