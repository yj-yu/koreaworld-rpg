import { localDepartures, loopLen, MIN_STOPS, MAX_STOPS } from './tour-core.js';
import { districtRows } from './district-tour-data.js';
import { crossingRows, linkedRows } from './district-links.js';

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
  if (city.ends) {
    // Keep the two source circuits only on the selected route. The facility
    // reader checks each original pack before joining the relevant stops.
    const sources = city.ends.map(([original, town]) => projectCircuit(original, town, toXZ));
    const edge = Math.max(1, Math.floor(stops.length / 2) - 1);
    const from = stops[edge], to = stops[(edge + 1) % stops.length];
    const dx = to.x - from.x, dz = to.z - from.z, length = Math.hypot(dx, dz) || 1;
    const mx = (from.x + to.x) / 2, mz = (from.z + to.z) / 2;
    const nx = -dz / length, nz = dx / length;
    const detourStop = (side, label) => ({ name: city.name + ' · ' + label, kind: 'l', icon: icons.l, x: mx + nx * side * 160, z: mz + nz * side * 160 });
    const closures = [{ edge, reason: '도 경계 구간 임시 폐쇄: 우회 경로를 선택하세요.', options: [
      { id: 'boundary-detour-left-' + edge, label: '마을길 우회', stops: [detourStop(1, '마을길 우회')] },
      { id: 'boundary-detour-right-' + edge, label: '능선길 우회', stops: [detourStop(-1, '능선길 우회')] },
    ] }];
    return { id: 'district:link:' + city.id, city: city.name, stops, len: loopLen(stops), sources, boundary: { type: 'province-boundary', hubs: [stops[0].name], closures, segments: stops.map((stop, edge) => ({ edge, from: stop.name, to: stops[(edge + 1) % stops.length].name })) } };
  }
  return { id: 'district:' + city.id, city: city.name, stops, len: loopLen(stops) };
}

function linkCity(pair, first, last) {
  if (!first || !last) return null;
  const [, , row, home, away] = pair;
  return { id: row[0], name: first.name + ' ↔ ' + last.name, ends: [[home, first], [away, last]] };
}

// Resume exactly one course. Do not keep a projected national catalogue after close.
export function resolveDistrict(id, cities, toXZ, signal) {
  if (id?.startsWith('district:walk:')) {
    return import('./district-walk-core.js').then(mod =>
      mod.resolveWalk(id, cities, toXZ, { signal }));
  }
  if (id?.startsWith('district:link:')) {
    if (signal?.aborted) return null;
    const [a, b, extra] = id.slice('district:link:'.length).split(' ↔ ');
    if (!a || !b || extra !== undefined) return null;
    const read = a.split(' ')[0] === b.split(' ')[0] ? linkedRows : crossingRows;
    const [pair] = read(districtRows(), (from, to) => from === a && to === b);
    if (!pair) return null;
    const row = pair[2];
    const city = linkCity(pair, cities.find(c => c.id === a), cities.find(c => c.id === b));
    return city ? projectCircuit(row, city, toXZ) : null;
  }
  const city = cities.find(c => 'district:' + c.id === id);
  if (!city) return null;
  const row = districtRows().find(r => r[0] === city.id);
  return row ? projectCircuit(row, city, toXZ) : null;
}

export function circuitIndex(cities, position, toXZ, done) {
  const byId = new Map();
  for (const city of cities) byId.set(city.id, city);
  const rows = districtRows();
  function card(row, city, id) {
    if (!city) throw Error('Unknown district');
    const [x, z] = toXZ(row[1][2], row[1][3]);
    return {
      row, city, province: city.id.slice(0, city.id.indexOf(' ')), completed: !!done[id],
      distance: Math.hypot(x - position.x, z - position.z),
    };
  }
  const cards = rows.map(row => card(row, byId.get(row[0]), 'district:' + row[0]));
  function append(pairs) {
    for (const pair of pairs) {
      const [a, b, row] = pair;
      const city = linkCity(pair, byId.get(a), byId.get(b));
      if (city) cards.push(card(row, city, 'district:link:' + city.id));
    }
  }
  const departures = localDepartures(done);
  if (departures.size) append(crossingRows(rows, a => departures.has(a)));
  if (Object.keys(done).some(id => id.startsWith('district:walk:'))) {
    const unlocked = (a, b) => Object.hasOwn(done, 'district:walk:' + a) || Object.hasOwn(done, 'district:walk:' + b);
    append(linkedRows(rows, unlocked));
  }
  return cards.sort((a, b) => a.distance - b.distance);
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
    if (district.includes(' ↔ ')) {
      const [first, last] = district.split(' ↔ ');
      const [area, name] = last.split(' ');
      places.push(first, last, area, name, name.replace(/[시군]$/, ''));
    }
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
      ((district.startsWith(province + ' ') || district.includes(' ↔ ' + province + ' ')) && regional(district, city, stops));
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
  // Walk the original labels for plain Korean searches. Only a possible
  // area + site query needs the full list of administrative aliases.
  const korean = /^[가-힣]+$/.test(term);
  // A Hangul-only term ignores case. Avoid allocating a normalized copy
  // of every label on each keystroke, including for punctuation-free names.
  function containsKorean(text) {
    if (text.includes(term)) return true;
    if (/[\u1100-\u11ff]/.test(text)) return fold(text).includes(term);
    if (term.length === 1) return false;
    for (let start = text.indexOf(term[0]); start !== -1; start = text.indexOf(term[0], start + 1)) {
      let at = 1;
      for (let i = start + 1; i < text.length; i++) {
        if (/[\s'-]/.test(text[i])) continue;
        if (text[i] !== term[at]) break;
        if (++at === term.length) return true;
      }
    }
    return false;
  }
  function areaPrefix(id) {
    const space = id.indexOf(' ');
    const end = /[시군]$/.test(id) ? id.length - 1 : id.length;
    return term.startsWith(id.slice(0, space)) || term.startsWith(id.slice(space + 1, end));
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
    if (korean && stops[0] === district) {
      const label = fold(city);
      if (containsKorean(district) || label.includes(term)) return true;
      for (let i = 1; i < stops.length; i++) {
        if (containsKorean(stops[i][0])) return true;
      }
      const split = district.indexOf(' ↔ ');
      const outsideArea = split < 0 ? !areaPrefix(district)
        : !areaPrefix(district.slice(0, split)) && !areaPrefix(district.slice(split + 3));
      if (outsideArea && !term.startsWith(label)) return false;
    }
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
    if (province && entry.province !== province && !entry.city.ends?.some(([, town]) => town.id.startsWith(province + ' '))) return false;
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
