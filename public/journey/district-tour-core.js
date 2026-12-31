import { loopLen, MIN_STOPS, MAX_STOPS } from './tour-core.js';
import { districtRows } from './district-tour-data.js';

const icons = { p: '📸', f: '🍲', l: '📍', tree: '🌳', h: '🏛️' };

export function projectCircuit(row, city, toXZ) {
  if (!city || city.id !== row[0] || row.length <= MIN_STOPS || row.length > MAX_STOPS + 1) {
    throw Error('Invalid district tour');
  }
  const stops = [];
  for (let i = 1; i < row.length; i++) {
    const [name, kind, lat, lon] = row[i];
    const [x, z] = toXZ(lat, lon);
    if (!name || !Object.prototype.hasOwnProperty.call(icons, kind) || !Number.isFinite(x + z)) throw Error('Invalid district stop');
    stops.push({ name, kind, icon: icons[kind], x, z });
  }
  return { id: 'district:' + city.id, city: city.name, stops, len: loopLen(stops) };
}

// Resume exactly one course. Do not keep a projected national catalogue after close.
export function resolveDistrict(id, cities, toXZ, signal) {
  if (id?.startsWith('district:walk:')) {
    return import('./district-walk-core.js').then(mod =>
      mod.resolveWalk(id, cities, toXZ, { signal }));
  }
  const city = cities.find(c => 'district:' + c.id === id);
  if (!city) return null;
  const row = districtRows().find(r => r[0] === city.id);
  return row ? projectCircuit(row, city, toXZ) : null;
}

export function circuitIndex(cities, position, toXZ, done) {
  const byId = new Map(cities.map(city => [city.id, city]));
  return districtRows().map(row => {
    const city = byId.get(row[0]);
    if (!city) throw Error('Unknown district');
    const [x, z] = toXZ(row[1][2], row[1][3]);
    return {
      row, city, province: city.id.split(' ')[0], completed: !!done['district:' + city.id],
      distance: Math.hypot(x - position.x, z - position.z),
    };
  }).sort((a, b) => a.distance - b.distance);
}

const fold = s => s.normalize('NFC').toLowerCase().replace(/[\s'-]/g, '');

// Each directory owns its rows. A closed panel or a province change can
// release both spellings without retaining a second national catalogue.
const spellings = new WeakMap();

function routeNames(stops, district, city, en) {
  let saved = spellings.get(stops);
  if (!saved) {
    const [province, county] = district.split(' ');
    const short = county.replace(/[시군]$/, '');
    const places = [...new Set([district, city, province, county, short, province + short])];
    const names = stops[0] === district ? stops.slice(1).map(stop => stop[0]) : stops.map(stop => stop.name);
    saved = { places, names, local: { areas: places.map(fold), sites: names.map(fold) } };
    spellings.set(stops, saved);
  }
  if (en && saved.translator !== en) {
    const translated = text => fold(en(text));
    saved.english = { areas: saved.places.map(translated), sites: saved.names.map(translated) };
    saved.translator = en;
  }
  return saved;
}

// A typed initial covers exactly one syllable, even in a half-typed
// place name. Keep ordinary Korean and Latin searches on the string path.
const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
function matchesAt(name, term, start, offset, count) {
  for (let i = 0; i < count; i++) {
    const letter = term[offset + i];
    if (letter === name[start + i]) continue;
    const syllable = name.charCodeAt(start + i) - 0xac00;
    if (syllable < 0 || syllable >= 11172 || initials[Math.floor(syllable / 588)] !== letter) return false;
  }
  return true;
}

// Accept a full administrative prefix without storing alternate names on
// every stop. Keep the literal lookup too (e.g. a site starting with 제주 도…).
const provinces = {
  강원특별자치도: '강원', 강원도: '강원', 경기도: '경기',
  경상남도: '경남', 경상북도: '경북', 경남도: '경남', 경북도: '경북',
  전라남도: '전남', 전남도: '전남', 전남광주통합특별시: '전남',
  전북특별자치도: '전북', 전라북도: '전북', 전북도: '전북',
  충청남도: '충남', 충청북도: '충북', 충남도: '충남', 충북도: '충북',
  제주특별자치도: '제주', 제주도: '제주',
};

export function districtQuery(query, en) {
  const term = fold(query);
  const literal = matchTerm(term, en);
  if (term.length < 3 || !/[도시]/.test(term)) return literal;
  for (const prefix in provinces) {
    if (!term.startsWith(prefix)) continue;
    const province = provinces[prefix];
    const regional = matchTerm(province + term.slice(prefix.length), en);
    return (district, city, stops) => literal(district, city, stops) ||
      (district.startsWith(province + ' ') && regional(district, city, stops));
  }
  return literal;
}

function matchTerm(term, en) {
  const translate = /[a-z]/.test(term) && en;
  const partial = /[ㄱ-ㅎ]/.test(term);
  function contains(name, offset = 0) {
    if (!partial) return name.includes(term.slice(offset));
    const count = term.length - offset;
    for (let start = 0; start <= name.length - count; start++) {
      if (matchesAt(name, term, start, offset, count)) return true;
    }
    return false;
  }
  const whole = partial ? name => contains(name) : name => name.includes(term);
  function combined(areas, local, english) {
    for (let i = 0; i < areas.length; i++) {
      const area = areas[i];
      if (!area || area.length >= term.length) continue;
      if (partial ? !matchesAt(area, term, 0, 0, area.length) : !term.startsWith(area)) continue;
      const matches = name => contains(name, area.length);
      if (local.sites.some(matches) || (translate && english.sites.some(matches))) return true;
    }
    return false;
  }
  return (district, city, stops) => {
    if (!term) return true;
    const { local, english } = routeNames(stops, district, city, translate);
    if (local.areas.some(whole) || local.sites.some(whole)) return true;
    if (translate && (english.areas.some(whole) || english.sites.some(whole))) return true;
    // Only split after a complete area name. Never combine two unrelated
    // stops, or a district from one route with a stop on a different one.
    return combined(local.areas, local, english) ||
      !!translate && combined(english.areas, local, english);
  };
}

export function filterCircuits(index, { province, status, query }, en) {
  const matches = districtQuery(query, en);
  return index.filter(entry => {
    if (province && entry.province !== province) return false;
    if (status && (status === 'done') !== entry.completed) return false;
    return matches(entry.city.id, entry.city.name, entry.row);
  });
}

export async function showDistrictSites(button, route, toXZ, status) {
  const parent = button.closest('dialog');
  if (button.disabled || !parent?.open) return;
  button.disabled = true;
  try {
    const { showSites } = await import('./district-sites.js');
    if (parent.open && parent.contains(button)) showSites(route, toXZ);
  } catch {
    if (parent.open && parent.contains(button)) {
      status.textContent = window.__i18n?.on ? 'Could not load facilities. Try again.' : '주변 시설을 불러오지 못했습니다. 다시 시도하세요.';
    }
  } finally {
    button.disabled = false;
  }
}

// A focused control can outlive a closed dialog. Drop the callbacks that
// capture routes and searches, but leave an open parent intact on detail close.
export function releaseDistrictList({ dialog, controller }) {
  controller.signal.addEventListener('abort', () => {
    for (const el of dialog.querySelectorAll('button,input,select')) {
      el.onclick = el.oninput = el.onchange = null;
    }
    dialog.onclose = dialog.onkeydown = null;
    dialog.replaceChildren();
  }, { once: true });
}
