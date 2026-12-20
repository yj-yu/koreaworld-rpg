// Compare a draft with local sources, including community edits awaiting a build.
// Nearby matches are suggestions: two entrances can legitimately share a name.
const key = name => name.normalize('NFC').replace(/\s+/gu, '').toLowerCase();
const radians = degrees => degrees * Math.PI / 180;
function distance(a, b) {
  const lat = radians(b.lat - a.lat), lon = radians(b.lon - a.lon);
  const h = Math.sin(lat / 2) ** 2 +
    Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(lon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export function reviewPlace(doc, items, world, english) {
  const matches = [];
  const name = key(doc.name);
  function compare(place, source) {
    if (!place.name || !Number.isFinite(place.lat) || !Number.isFinite(place.lon)) return;
    const meters = distance(doc, place);
    const other = key(place.name);
    const sameName = other === name;
    // A grouped landmark can already cover a proposed attraction. Report it
    // separately: the pin may mark the whole site, not this particular gate.
    const grouped = !sameName && other.includes(',') && other.split(',').includes(name);
    // Search merges space variants under 400 m. Flag other names only at
    // almost identical coordinates, e.g. a local alias for the same site.
    if (meters < (sameName || grouped ? 400 : 15)) {
      matches.push({ name: place.name, source, meters, sameName, grouped });
    }
  }
  for (const { doc: other } of items) {
    if (other.type === 'place' && other.id !== doc.id) compare(other, 'places/' + other.id + '.json');
  }
  for (const place of world.heroLandmarks) compare(place, 'heroLandmarks/' + place.id);
  for (const place of world.photoSpots) compare(place, 'photoSpots/' + place.id);
  for (const [name, , lon, lat] of world.jumpSpots) compare({ name, lat, lon }, 'jumpSpots');
  for (const [name, lat, lon] of world.koreaJumpSpots) compare({ name, lat, lon }, 'koreaJumpSpots');
  matches.sort((a, b) => Number(b.sameName) - Number(a.sameName) || a.meters - b.meters);
  const labels = [doc.name, doc.region, doc.description].filter(Boolean).map(s => s.trim().normalize('NFC'));
  const missing = [...new Set(labels)].filter(s => /[가-힣]/.test(s) && !english[s]?.trim());
  return { matches, missing };
}
