// Scenic postcards and metro photo stamps are distinct save systems. Read the
// live keys instead of using labels or inferring a stamp from a nearby site.
const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s'()-]/g, '');
const timestamp = value => Number.isFinite(value) && value > 0 && value < 8640000000000000 - 9 * 3600000 ? value : 0;

export function albumLocations(cd, position) {
  const out = [];
  function add(spot, metro, stamped, last) {
    const { id, city, name, x, z } = spot;
    if (!Number.isFinite(x) || !Number.isFinite(z) || !city || !name || !id) return;
    out.push({
      id: (metro ? 'p:' : 's:') + id,
      name, city, province: city.split(' ')[0], metro, x, z,
      distance: Math.hypot(x - position.x, z - position.z),
      stamped, last: timestamp(last),
      search: normalize(city + '|' + name), english: null,
    });
  }
  const album = cd.core.saved.album || {};
  for (const spot of cd.scenic) {
    const record = album['s:' + spot.id];
    add(spot, false, !!record, record?.l);
  }
  for (const spot of cd.photo.spots) {
    const saved = cd.photo.saved[spot.id];
    add(spot, true, !!saved, saved);
  }
  return out.sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id));
}

export function lastPhotoDate(row) {
  return row.last ? new Date(row.last + 9 * 3600000).toISOString().slice(0, 10) : '';
}

// The current page and an optional English search share the same transliteration.
// Korean-only browsing does not convert the whole regional catalogue at open.
export function albumEnglish(row, en) {
  if (!row.english) {
    const name = en(row.name), city = row.city.split(' ').map(en).join(' ');
    row.english = { name, city, search: normalize(city + '|' + name) };
  }
  return row.english;
}

export function findAlbumLocations(rows, { query = '', province, status, radius = 0, recent = false } = {}, en = s => s) {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  const result = rows.filter(row => {
    if (province && row.province !== province) return false;
    if (status === 'yes' && !row.stamped || status === 'no' && row.stamped) return false;
    if (radius > 0 && row.distance > radius) return false;
    return terms.every(t => row.search.includes(t) ||
      (/[a-z]/.test(t) && albumEnglish(row, en).search.includes(t)));
  });
  // Stable sort retains proximity and ID order for ties and never-shot locations.
  return recent ? result.sort((a, b) => b.last - a.last) : result;
}
