// Both pack validation and pickup ranking use the short straight-line
// distance in kilometres, independent of the date and street network.
const RAD = Math.PI / 180;
export function distanceKm(lat, lon, stop) {
  const scale = Math.cos((lat + stop[2]) * RAD / 2);
  return Math.hypot(lat - stop[2], (lon - stop[3]) * scale) * 111.195;
}

// Merchandise comes from the pickup market. The parcels and deliveries are fictional.
const freight = [
  ['농산물 꾸러미', 'Produce basket'],
  ['수산물 상자', 'Seafood crate'],
  ['가공식품 묶음', 'Packaged foods'],
  ['의류와 신발', 'Clothes and shoes'],
  ['생활용품 상자', 'Household goods'],
];

export const regions = new Map([
  ['gangwon', ['강원', 'Gangwon']],
  ['chungbuk', ['충북', 'Chungbuk']],
  ['chungnam', ['충남', 'Chungnam']],
  ['jeonbuk', ['전북', 'Jeonbuk']],
  ['jeonnam', ['전남', 'Jeonnam']],
  ['gyeongbuk', ['경북', 'Gyeongbuk']],
  ['gyeongnam', ['경남', 'Gyeongnam']],
  ['gyeonggi', ['경기', 'Gyeonggi']],
  ['jeju', ['제주', 'Jeju']],
  ['ulsan', ['울산', 'Ulsan']],
  ['daegu', ['대구', 'Daegu']],
]);

function expect(condition) {
  if (!condition) throw new TypeError('Unsupported market catalogue');
}

function text(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 90;
}

function stop(value) {
  expect(Array.isArray(value) && value.length === 5);
  const [name, en, lat, lon, first] = value;
  expect(text(name) && text(en));
  expect(Number.isFinite(lat) && lat > 33 && lat < 38.7);
  expect(Number.isFinite(lon) && lon > 124.5 && lon < 131);
  expect(Number.isInteger(first) && first >= 1 && first <= 5);
  return value;
}

export function indexMarkets(data, target) {
  expect(data?.version === 1 && data.dataset === '15012894');
  expect(Array.isArray(data.routes) && data.routes.length > 0 && data.routes.length <= 400);
  const byId = new Map(), byRegion = new Map(), rows = [];
  for (let index = 0; index < data.routes.length; index++) {
    const record = data.routes[index];
    expect(Array.isArray(record) && record.length === 7);
    const [slug, region, district, area, kind, start, end] = record;
    expect(text(slug) && /^[a-z]+(?:-[a-z]+)*$/.test(slug));
    const id = 'cargo-extra-' + slug;
    expect(!byId.has(id) && regions.has(region) && text(district) && text(area));
    expect(Number.isInteger(kind) && kind >= 0 && kind < freight.length);
    const pickup = stop(start), delivery = stop(end);
    const km = distanceKm(start[2], start[3], end);
    expect(km >= 1.2 && km <= 35);
    // Keep duplicate detection and the pack count, but materialize only the requested route.
    if (target && target !== id) {
      byId.set(id, null);
      continue;
    }
    const row = { id, region, district, area, kind, pickup, delivery, km, index };
    byId.set(id, row);
    if (!byRegion.has(region)) byRegion.set(region, []);
    byRegion.get(region).push(row);
    rows.push(row);
  }
  return { rows, byId, byRegion };
}

// Use copies for both stops. A UI may append a label or map coordinate to a stop.
export function asJourney(row) {
  const { id, region, district, area, kind, pickup, delivery } = row;
  const cargo = freight[kind];
  const end = delivery[0].split('(')[0].trim();
  return {
    id,
    region,
    area: regions.get(region)[0] + ' ' + district,
    areaEn: regions.get(region)[1] + ' ' + area,
    theme: cargo[0],
    themeEn: cargo[1],
    name: district + ' ' + cargo[0] + ' → ' + end,
    en: area + ' ' + cargo[1] + ' → ' + delivery[1],
    source: 'SEMAS 15012894',
    stops: [pickup.slice(), delivery.slice()],
  };
}
