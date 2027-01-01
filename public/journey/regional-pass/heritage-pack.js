// Only the requested category is fetched. Avoid retaining a second registry
// or any map geometry once the journey panel has closed.
const prefix = 'heritage-';
const source = '국가유산청 / Korea Heritage Service';

export function matchesRoute(category, id) {
  if (category !== 'trails' && category !== 'tourism') return false;
  if (id === undefined) return true;
  const key = prefix + category + '-';
  return typeof id === 'string' && id.startsWith(key) && /^[a-z]+(?:-[a-z]+)*$/.test(id.slice(key.length));
}

function validText(s) {
  return typeof s === 'string' && s.length > 0 && s.length <= 90;
}

function invalid() {
  throw new Error('Invalid regional heritage pack');
}

function validateStop(stop) {
  if (!Array.isArray(stop) || stop.length !== 4) invalid();
  const [ko, en, lat, lon] = stop;
  if (!validText(ko) || !validText(en) ||
      !Number.isFinite(lat) || lat < 33 || lat > 38.7 ||
      !Number.isFinite(lon) || lon < 124.5 || lon > 132) invalid();
}

export function readPack(doc, category, id) {
  if (!matchesRoute(category, id)) return [];
  if (doc?.version !== 1) {
    // The shell decides how to handle a stale deployment.
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('koop:skew'));
    invalid();
  }
  if (doc.category !== category || !Array.isArray(doc.rows) || !doc.rows.length) invalid();
  const routes = [];
  const seen = new Set();
  for (const row of doc.rows) {
    if (!Array.isArray(row) || row.length !== 6) invalid();
    const [slug, area, areaEn, theme, themeEn, stops] = row;
    const key = prefix + category + '-' + slug;
    if (!validText(slug) || seen.has(slug) || !matchesRoute(category, key)) invalid();
    seen.add(slug);
    // A resumed trip only needs its own three checkpoints. Do not create
    // labels or return references to other sections of the parsed payload.
    if (id !== undefined && key !== id) continue;
    if (!validText(area) || !validText(areaEn) || !validText(theme) || !validText(themeEn)) invalid();
    if (!Array.isArray(stops) || stops.length < 3 || stops.length > 5) invalid();
    for (const stop of stops) validateStop(stop);
    const town = area.split(' ')[1]?.slice(0, -1);
    const city = areaEn.split(',')[0];
    if (!town || !city) invalid();
    // Keep the province in the label for the two Goseong counties.
    const name = (town === '고성' ? area : town) + ' ' + theme;
    const en = (city === 'Goseong' ? areaEn : city) + ', ' + themeEn;
    routes.push({ id: key, name, en, area, areaEn, theme, themeEn, source, stops });
  }
  return routes;
}
