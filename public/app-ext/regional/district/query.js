import { compact, districtLeaves, MAX_PAGES, namePlan } from '../indexing.js';
import { loadIndex, loadPage, lookup } from '../lookup.js';
import { labels } from '../place.js';
import { checkedDistrict, openDirectory } from './directory.js';

const provinces = {
  경기: ['경기도'], 강원: ['강원도', '강원특별자치도'], 제주: ['제주도', '제주특별자치도'],
  충남: ['충청남도'], 충북: ['충청북도'], 경남: ['경상남도'], 경북: ['경상북도'],
  전북: ['전라북도', '전북특별자치도'], 세종시: ['세종', '세종특별자치시']
};
const categories = new Map(Object.entries(labels).map(([kind, text]) =>
  [text.split(' (')[0].replaceAll(' ', ''), kind]));
for (const [text, kind] of Object.entries({
  주유소: 'fuel', 방앗간: 'mill', 안내판: 'board', 농기계임대소: 'machinery',
  gasstation: 'fuel', mill: 'mill', protectedtree: 'tree', villagegate: 'hamlet',
  정류장: 'bus', 버스정류소: 'bus', 철도역: 'rail', 화장실: 'restroom',
  책방: 'bookstore', 자연휴양림: 'forest', 체험마을: 'village',
  attraction: 'attraction', library: 'library', farmvillage: 'village', recreationforest: 'forest',
  touristinformation: 'touristinfo', traditionalmarket: 'traditional', mountain: 'mountain',
  island: 'island', waterfall: 'waterfall', lighthouse: 'lighthouse', temple: 'temple',
  museum: 'museum', historicsite: 'heritage', park: 'park', busstop: 'bus', school: 'school',
  market: 'market', bookstore: 'bookstore', pharmacy: 'pharmacy', clinic: 'clinic',
  trainstation: 'rail', railwaystation: 'rail', nationalheritage: 'monument',
  fishingsite: 'fishery', publictoilet: 'restroom', restroom: 'restroom'
})) categories.set(text, kind);

function variants(name) {
  return name.length > 2 && /[시군구]$/.test(name) ? [name, name.slice(0, -1)] : [name];
}

function regionNames(region, city) {
  // The catalog groups Gwangju and Jeonnam together. Keep Gyeonggi's
  // Gwangju city distinct from the metropolitan districts.
  if (region === '전남광주') return city.endsWith('구')
    ? [region, '광주', '광주광역시'] : [region, '전남', '전라남도'];
  return [region, ...(provinces[region] ?? [region + '광역시', region + '시'])];
}

function matches(locality, area, spell) {
  const [region, city, ward] = area.split(' ');
  if (!city) return regionNames(region, '').some(p => spell(p) === locality);
  const cities = variants(city).map(spell);
  const wards = ward ? variants(ward).map(spell) : [];
  const names = [...cities, ...wards, ...cities.flatMap(c => wards.map(w => c + w))];
  if (names.includes(locality)) return true;
  return regionNames(region, city).some(p => locality.startsWith(spell(p)) && names.includes(locality.slice(spell(p).length)));
}

// Only consume a complete locality followed by a separate category.
// Leave ordinary names and ambiguous short names to the existing name search.
export function districtQuery(index, query, romanize) {
  const matches = serviceAreas(index, query, romanize);
  if (matches?.length !== 1 || matches[0].wide) return;
  const { province, ids, kind } = matches[0];
  return { province, ids, kind };
}

// Derive choices only for a complete service query. One province directory
// is fetched after selection, never one per homonym or per constituent ward.
export function serviceAreas(index, query, romanize) {
  if (!index.districts || !index.areas || !query || query.length > 100 || !/\s/.test(query)) return;
  const words = query.normalize('NFC').toLowerCase().trim().split(/\s+/);
  for (let i = Math.max(1, words.length - 3); i < words.length; i++) {
    const kind = categories.get(words.slice(i).join(''));
    if (!kind || !index.nearby[kind]) continue;
    const choices = resolveArea(index, words.slice(0, i), romanize, kind);
    if (choices) return choices;
  }
}

function resolveArea(index, words, romanize, kind, cache = new Map()) {
  const exact = index.areas.indexOf(words.join(' '));
  if (exact > 0) {
    const parent = index.areas[exact].split(' ')[0];
    const province = index.districts.findIndex(([name]) => name === parent);
    if (province >= 0) return [{ province, ids: new Set([exact]), kind, name: index.areas[exact] }];
  }
  const locality = words.join('').replaceAll('-', '');
  const latin = /^[a-z]+$/.test(locality);
  if (latin && !romanize) return;
  // Romanize administrative units separately so the last consonant never
  // shifts across a boundary. Cache only within this one query.
  const spell = name => {
    if (!latin) return name;
    if (!cache.has(name)) cache.set(name, romanize(name).toLowerCase().replaceAll('-', ''));
    return cache.get(name);
  };
  const choices = new Map();
  const parents = new Map(index.districts.map(([name], n) => [name, n]));
  const add = (name, province, id, wide) => {
    if (!choices.has(name)) choices.set(name, { name, province, kind, wide, ids: new Set() });
    choices.get(name).ids.add(id);
  };
  for (let id = 1; id < index.areas.length; id++) {
    const area = index.areas[id];
    if (!area) continue;
    const [region, city, ward] = area.split(' '), province = parents.get(region);
    if (province === undefined) continue;
    if (city && regionNames(region, city).some(alias => spell(alias) === locality)) {
      // The source groups Jeonnam and metropolitan Gwangju in one file.
      const name = region !== '전남광주' || locality === spell(region) ? region :
        city.endsWith('구') ? '광주광역시' : '전남';
      add(name, province, id, true);
    }
    if (!matches(locality, area, spell)) continue;
    const wholeCity = ward && variants(city).some(c => locality.endsWith(spell(c)));
    add(wholeCity ? region + ' ' + city : area, province, id, false);
  }
  if (choices.size) return [...choices.values()];
}

// Several wards can share a page. Union their tight boxes so the nearest
// search reads each page once and never prunes a closer place in another ward.
export async function districtSearch(index, selection, options, io = { loadIndex, loadPage, lookup }) {
  const { province, ids, kind } = selection;
  const base = 'district:' + province;
  const args = { ...options, labels, previous: { district: { index } } };
  const directory = await openDirectory(base, args, io);
  const byId = new Map(directory.rows.map(row => [row[0], row]));
  const boxes = new Map();
  for (const id of ids) {
    if (!byId.has(id)) throw Error('Unknown district in province');
    const district = checkedDistrict(index, labels, byId.get(id));
    const category = district[2].find(([key]) => key === kind);
    if (!category) continue;
    const [, , pages, bounds] = category;
    const leaves = districtLeaves(index.nearby[kind], pages, bounds);
    leaves.forEach((box, i) => {
      const page = pages[i], prior = boxes.get(page);
      boxes.set(page, prior ? [Math.min(prior[0], box[0]), Math.min(prior[1], box[1]),
        Math.max(prior[2], box[2]), Math.max(prior[3], box[3]), box.at(-1)] : box);
    });
  }
  const nearby = { [kind]: [...boxes.values()] };
  return io.lookup({ ...index, nearby }, { ...options, query: '', kind },
    async (...params) => (await io.loadPage(...params)).filter(row => ids.has(row[4])));
}

// A slash makes the geographic filter explicit. Otherwise preserve full
// names before trying a suffix. Homonyms retain each district in the subtitle.
export function areaPrefix(index, text, romanize) {
  if (!index.districts || !index.areas || !text || text.length > 100) return;
  const parts = text.normalize('NFC').trim().toLowerCase().split('/');
  if (parts.length > 2) return;
  const explicit = parts.length === 2;
  const words = parts[0].trim().split(/\s+/);
  const cache = new Map();
  const end = explicit ? words.length : Math.min(3, words.length - 1);
  for (let i = end; i >= (explicit ? end : 1); i--) {
    const query = (explicit ? parts[1] : words.slice(i).join(' ')).trim();
    if (!compact(query) || !words[0]) return;
    const choices = resolveArea(index, words.slice(0, i), romanize, undefined, cache);
    if (!choices) continue;
    const ids = new Set();
    for (const choice of choices) for (const id of choice.ids) ids.add(id);
    return { ids, query };
  }
}

// Filter before ranking. Filtering the 14 winners would hide distant
// towns with a common school or bus stop name.
export async function nameSearch(index, options, get = loadPage) {
  const { query, signal, romanize } = options;
  signal.throwIfAborted();
  if (!query || !/[\s/]/.test(query)) return lookup(index, options, get);
  let count = 0;
  const exact = index.areas?.some(area => area && query.startsWith(area + ' '));
  if (!exact && !query.includes('/')) {
    const full = await lookup(index, options, get);
    if (full.rows.length || full.partial) return full;
    count = full.count;
  }
  signal.throwIfAborted();
  const target = areaPrefix(index, query, romanize);
  if (!target) return { rows: [], count, partial: false };
  const prefix = compact(target.query);
  const key = /[가-힣]/.test(prefix) ? 'ko' : 'en';
  const ranges = index[key];
  const pages = namePlan(ranges, prefix);
  const budget = MAX_PAGES - count;
  const subset = pages.slice(0, budget).map(({ page }) => ranges[page]);
  const result = await lookup({ ...index, [key]: subset }, { ...options, query: target.query },
    async (...args) => {
      const rows = await get(...args);
      signal.throwIfAborted();
      return rows.filter(row => target.ids.has(row[4]));
    });
  return { ...result, count: result.count + count, partial: pages.length > budget };
}
