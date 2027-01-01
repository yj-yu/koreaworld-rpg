// Scenic postcards and metro photo stamps are distinct save systems. Read the
// live keys instead of using labels or inferring a stamp from a nearby site.
const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s'()-]/g, '');
const timestamp = value => Number.isFinite(value) && value > 0 && value < 8640000000000000 - 9 * 3600000 ? value : 0;

// Keep the immutable game location once. The directory only needs the
// save key to break distance ties, and coordinates when a player travels.
class AlbumRow {
  constructor(spot, metro, stamped, last, position, province) {
    this.spot = spot;
    this.metro = metro;
    this.province = province;
    this.distance = Math.hypot(spot.x - position.x, spot.z - position.z);
    this.stamped = stamped;
    this.last = timestamp(last);
    this.search = null;
    this.english = null;
  }
  get id() { return (this.metro ? 'p:' : 's:') + this.spot.id; }
  get name() { return this.spot.name; }
  get city() { return this.spot.city; }
  get x() { return this.spot.x; }
  get z() { return this.spot.z; }
}

export function albumLocations(cd, position) {
  const out = [], provinces = new Map();
  function add(spot, metro, stamped, last) {
    const { id, city, name, x, z } = spot;
    if (!Number.isFinite(x) || !Number.isFinite(z) || !city || !name || !id) return;
    let province = provinces.get(city);
    if (!province) {
      const space = city.indexOf(' ');
      province = space < 0 ? city : city.slice(0, space);
      provinces.set(city, province);
    }
    out.push(new AlbumRow(spot, metro, stamped, last, position, province));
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

// NFKC maps compatibility initials to the leading jamo block. Compare
// directly to the syllable so the directory needs no second name index.
function matchAt(text, start, term, offset, count) {
  for (let i = 0; i < count; i++) {
    const a = text.charCodeAt(start + i), b = term.charCodeAt(offset + i);
    if (a === b) continue;
    if (a < 0xac00 || a > 0xd7a3 || b !== 0x1100 + Math.floor((a - 0xac00) / 588)) return false;
  }
  return true;
}

function joined(text, term, district, start, end, site) {
  const length = end - start;
  if (length < 2 || length >= term.length || !matchAt(text, start, term, 0, length)) return false;
  const rest = term.length - length;
  if (matchAt(text, site, term, length, rest)) return true;
  // 강원 강릉시 / 강릉 경포대 should not require typing 강릉 twice.
  const last = text[site - 2];
  const count = site - 1 - district - Number(last === '시' || last === '군');
  return count >= 2 && matchAt(text, site, text, district, count) &&
    matchAt(text, site + count, term, length, rest);
}

function albumTerm(term) {
  const partial = /[ᄀ-ᄒ]/.test(term), latin = /[a-z]/.test(term);
  // One bounded, literal character class per initial. No user-provided
  // operators, groups or quantifiers enter the expression.
  const syllables = partial && term.length <= 100 && /^[가-힣ᄀ-ᄒ]+$/.test(term)
    ? new RegExp(term.slice(0, 2).replace(/[ᄀ-ᄒ]/g, c => {
      const start = 0xac00 + (c.charCodeAt(0) - 0x1100) * 588;
      return '[' + c + String.fromCharCode(start) + '-' + String.fromCharCode(start + 587) + ']';
    })) : null;
  return (row, en) => {
    const text = row.search ??= normalize(row.city + '|' + row.name);
    // Joined names also start with at least two consecutive characters.
    // Reject rows missing that prefix before checking district boundaries.
    if (syllables) {
      if (!syllables.test(text)) return false;
      if (term.length <= 2) return true;
    } else if (text.includes(term)) return true;
    if (latin) return albumEnglish(row, en).search.includes(term);
    if (partial) {
      for (let i = 0; i <= text.length - term.length; i++) {
        if (matchAt(text, i, term, 0, term.length)) return true;
      }
    }
    // Accept a complete district before the site, e.g. 강릉시경포대.
    // Do not join arbitrary fragments across the city/name separator.
    if (term.length < 3) return false;
    const district = row.city === row.province ? 0 : row.province.length;
    if (!matchAt(text, 0, term, 0, 1) && !matchAt(text, district, term, 0, 1)) return false;
    const split = text.indexOf('|');
    if (joined(text, term, district, district, split, split + 1) ||
        (district && joined(text, term, district, 0, split, split + 1))) return true;
    if (text[split - 1] === '시' || text[split - 1] === '군') {
      return joined(text, term, district, district, split - 1, split + 1) ||
        (!!district && joined(text, term, district, 0, split - 1, split + 1));
    }
    return false;
  };
}

export function findAlbumLocations(rows, { query = '', province, status, radius = 0, recent = false } = {}, en = s => s) {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean).map(albumTerm);
  const result = rows.filter(row => {
    if (province && row.province !== province) return false;
    if (status === 'yes' && !row.stamped || status === 'no' && row.stamped) return false;
    if (radius > 0 && row.distance > radius) return false;
    for (const matches of terms) if (!matches(row, en)) return false;
    return true;
  });
  // Stable sort retains proximity and ID order for ties and never-shot locations.
  return recent ? result.sort((a, b) => b.last - a.last) : result;
}
