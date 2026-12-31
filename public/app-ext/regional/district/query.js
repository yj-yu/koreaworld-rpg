import { checkAbort } from '../abort.js';
import { scopedUnits } from './scoped-units.js';
import { compact, districtLeaves, initialKey, initialPrefix, MAX_PAGES, namePlan } from '../indexing.js';
import { loadIndex, loadPage, lookup } from '../lookup.js';
import { englishFacility, englishLandmark, labels } from '../place.js';
import { batch, checkedDistrict, openDirectory, turn } from './directory.js';

// Reuse the same spellings across all the districts in a province. Only
// accept the listed contractions, never strip 도 from an arbitrary name.
const provinces = {
  경기: ['경기', '경기도'], 강원: ['강원', '강원도', '강원특별자치도'], 제주: ['제주', '제주도', '제주특별자치도'],
  충남: ['충남', '충청남도', '충남도'], 충북: ['충북', '충청북도', '충북도'],
  경남: ['경남', '경상남도', '경남도'], 경북: ['경북', '경상북도', '경북도'],
  전북: ['전북', '전라북도', '전북특별자치도', '전북도'], 세종시: ['세종시', '세종', '세종특별자치시']
};
// Both parts use this name in the administrative boundary snapshot.
const combined = '전남광주통합특별시';
const gwangju = ['전남광주', combined, '광주', '광주광역시'];
const jeonnam = ['전남광주', combined, '전남', '전라남도', '전남도'];
const categories = new Map(Object.entries(labels).map(([kind, text]) =>
  [text.split(' (')[0].replaceAll(' ', ''), kind]));
for (const [text, kind] of Object.entries({
  체육시설: 'sport', 체육관: 'sport', 문화시설: 'civic', 주민시설: 'civic',
  // Match the visible English menu names in either word order.
  touristattraction: 'attraction', ruralexperiencevillage: 'village',
  touristinformationcentre: 'touristinfo', touristinformationcenter: 'touristinfo',
  localsportsfacility: 'sport', sportsfacility: 'sport', communityandculturalvenue: 'civic',
  localmarket: 'market', registeredheritage: 'monument', townshipnoticeboard: 'board',
  farmequipmentrentalyard: 'machinery', villageentrance: 'hamlet',
  ricecakeshopandricemillsign: 'mill', ricemill: 'mill', gasstationsign: 'fuel',
  grocerystore: 'grocer', localgrocerysign: 'grocer', guesthouse: 'homestay',
  guesthousesign: 'homestay', autorepairsign: 'garage', autorepairshop: 'garage',
  sports: 'sport', civic: 'civic', communitycenter: 'civic',
  슈퍼: 'grocer', 수퍼: 'grocer', 슈퍼마켓: 'grocer', 수퍼마켓: 'grocer', 동네슈퍼: 'grocer',
  grocery: 'grocer', groceryshop: 'grocer', supermarket: 'grocer',
  민박: 'homestay', 민박집: 'homestay', 농어촌민박: 'homestay', homestay: 'homestay',
  자동차정비소: 'garage', 정비소: 'garage', 카센터: 'garage', 카센타: 'garage',
  garage: 'garage', autorepair: 'garage', carrepair: 'garage',
  주유소: 'fuel', 방앗간: 'mill', 안내판: 'board', 농기계임대소: 'machinery',
  gasstation: 'fuel', mill: 'mill', protectedtree: 'tree', villagegate: 'hamlet',
  noticeboard: 'board', farmmachineryrental: 'machinery', petrolstation: 'fuel',
  bookstore: 'bookstore', bookshop: 'bookstore', toilets: 'restroom',
  정류장: 'bus', 버스정류소: 'bus', 철도역: 'rail', 화장실: 'restroom',
  책방: 'bookstore', 자연휴양림: 'forest', 체험마을: 'village',
  attraction: 'attraction', library: 'library', farmvillage: 'village', recreationforest: 'forest',
  touristinformation: 'touristinfo', traditionalmarket: 'traditional', mountain: 'mountain',
  island: 'island', waterfall: 'waterfall', lighthouse: 'lighthouse', temple: 'temple',
  museum: 'museum', historicsite: 'heritage', park: 'park', busstop: 'bus', school: 'school',
  market: 'market', pharmacy: 'pharmacy', clinic: 'clinic',
  trainstation: 'rail', railwaystation: 'rail', nationalheritage: 'monument',
  fishingsite: 'fishery', publictoilet: 'restroom', restroom: 'restroom'
})) categories.set(text, kind);

const shortenable = name => name.length > 2 && /[시군구]$/.test(name);
const variants = name => shortenable(name) ? [name, name.slice(0, -1)] : [name];

// Every district spelling ends with the city/county or ward, with
// only its administrative suffix optional. Skip constructing combinations
// for the other cities in the same province.
function endsInUnit(locality, unit) {
  return locality.endsWith(unit) || shortenable(unit) && locality.endsWith(unit.slice(0, -1));
}

function regionNames(region, city) {
  // The catalog groups Gwangju and Jeonnam together. Keep Gyeonggi's
  // Gwangju city distinct from the metropolitan districts.
  if (region === '전남광주') return city.endsWith('구') ? gwangju : jeonnam;
  return provinces[region] ?? [region, region + '광역시', region + '시'];
}

function matches(locality, city, ward, aliases, spell) {
  if (!city) return aliases.some(p => spell(p) === locality);
  const names = variants(city).map(spell);
  if (ward) {
    const wards = variants(ward).map(spell);
    const count = names.length;
    for (let i = 0; i < count; i++) for (const w of wards) names.push(names[i] + w);
    names.push(...wards);
  }
  if (names.includes(locality)) return true;
  for (const alias of aliases) {
    const prefix = spell(alias);
    if (locality.startsWith(prefix) && names.includes(locality.slice(prefix.length))) return true;
  }
  return false;
}

// Only consume a complete locality followed by a separate category.
// Leave ordinary names and ambiguous short names to the existing name search.
export function districtQuery(index, query, romanize) {
  const matches = serviceAreas(index, query, romanize);
  if (matches?.length !== 1 || matches[0].wide) return;
  const { province, ids, kind } = matches[0];
  return { province, ids, kind };
}

function category(words) {
  const text = words.join('').replace(/\(2017-2020records\)$/, '');
  if (categories.has(text)) return categories.get(text);
  if (/^[a-z]+s$/.test(text)) return categories.get(text.replace(/ies$|s$/, ending => ending === 'ies' ? 'y' : ''));
}

// Catalogs are decoded afresh. Reuse only romanized administrative units
// for the last district list, never player queries, result IDs or pages.
let last;
function spellings(areas, romanize) {
  if (!romanize) return;
  if (!last || last.romanize !== romanize || last.names.length !== areas.length ||
      !areas.every((area, i) => area === last.names[i])) {
    last = { names: areas.slice(), romanize, cache: new Map() };
  }
  return last.cache;
}

// Derive choices only for a complete service query. One province directory
// is fetched after selection, never one per homonym or per constituent ward.
export function serviceAreas(index, query, romanize) {
  if (!index.districts || !index.areas || !query || query.length > 100) return;
  const normalized = query.normalize('NFC');
  if (!/\s|에있는|에서|의/.test(normalized)) return;
  const words = normalized.toLowerCase().trim().split(/\s+/);
  // Keep an explicit category boundary in 고성 약국 찾기.
  // Joined shop names such as 고성약국 stay literal.
  const request = /^찾기$/.test(words.at(-1)) && /^[가-힣ㄱ-ㅎᄀ-ᄒ\s]+$/.test(normalized);
  if (request) words.pop();
  const separator = words.indexOf('in');
  if (separator > 0 && separator <= 7 && separator < words.length - 1) {
    const kind = category(words.slice(0, separator));
    if (kind && index.nearby[kind]) return resolveArea(index, words.slice(separator + 1), romanize, kind);
  }
  for (let i = Math.max(1, words.length - 7); i < words.length; i++) {
    const kind = category(words.slice(i));
    if (!kind || !index.nearby[kind]) continue;
    const choices = resolveArea(index, words.slice(0, i), romanize, kind);
    if (choices) return choices;
  }
  // Only after ordinary district names have had priority. Require a particle
  // and a complete category so a shop name such as 고성약국 remains literal.
  // Preserve the spaces in ㄱㅇ ㄱㅅ so the first unit still scopes
  // the second. Only the category may ignore all internal spaces.
  const text = words.join(' ');
  if (!/^[가-힣ㄱ-ㅎᄀ-ᄒ ]+$/.test(text)) return;
  for (const match of text.matchAll(/에 *있 *는|에 *서|의/g)) {
    if (match.index < 2) continue;
    const suffix = text.slice(match.index + match[0].length).replaceAll(' ', '');
    const kind = categories.get(request ? suffix : suffix.replace(/찾기$/, ''));
    if (!kind || !index.nearby[kind]) continue;
    const locality = text.slice(0, match.index).trimEnd().split(' ');
    const choices = resolveArea(index, locality, undefined, kind);
    if (choices) return choices;
  }
}

// A collision only offers the existing name search alongside the district.
// A missing table (cached older catalog) likewise keeps literal names visible.
export function joinedKey(text) {
  let value = 0;
  for (const ch of text.normalize('NFC').trim()) value = (value * 31 + ch.charCodeAt(0)) & 0xffffff;
  return value.toString(36);
}

// A joined spelling can also be the actual name of a place (강진군도서관).
// Only infer a district category after an administrative suffix.
// Short forms like 군산 and arbitrary name fragments stay name searches.
export function joinedServices(index, query) {
  if (!index.districts || !index.areas || !query || query.length > 100) return;
  const text = query.normalize('NFC').trim();
  if (!/^[가-힣\s]+$/.test(text)) return;
  for (let i = text.length - 1; i >= 2; i--) {
    // Only the district/category boundary must be joined. A space
    // there still belongs to serviceAreas, even for a literal library.
    if (!'시군구'.includes(text[i - 1]) || /\s/.test(text[i])) continue;
    const kind = categories.get(text.slice(i).replace(/\s+/g, ''));
    if (!kind || !index.nearby[kind]) continue;
    const choices = resolveArea(index, text.slice(0, i).split(/\s+/), undefined, kind);
    if (choices) return choices;
  }
}

// A query may begin with the province, city or ward. Only the converter
// knows which sounds survive its spelling rules. Custom dictionaries
// without that guarantee must still compare the full name.
function possibleStart(area, locality, leading) {
  for (let i = 0; i < area.length;) {
    if (locality.startsWith(leading(area[i]))) return true;
    i = area.indexOf(' ', i) + 1;
    if (!i) break;
  }
  return area.startsWith('전남광주') && locality.startsWith(leading('광'));
}

// English place labels put the province last ("Ulleung, Gyeongbuk").
// Restore the catalog order only inside the administrative part of a
// query. Preserve the unit so County cannot match a like-named city.
function englishLocality(words) {
  const parts = words.join(' ').split(',');
  if (parts.length > 3) return '';
  let name = '';
  for (let i = parts.length - 1; i >= 0; i--) {
    const part = parts[i].trim();
    if (!/^[a-z]+(?:[- ][a-z]+)*$/.test(part)) return '';
    name += part.replace(/ county$/, 'gun').replace(/ city$/, 'si')
      .replace(/ district$/, 'gu').replace(/[ -]/g, '');
  }
  return name;
}

// A final district can be typed with its initials on a phone. Require
// a whole unit (optionally without 시/군/구), not a prefix of any place.
// Keep preceding names literal so 강원 ㄱㅅ cannot select 경남 고성.
function initialUnit(locality) {
  const parts = /^([가-힣]*)([ㄱ-ㅎᄀ-ᄒ]{2,})$/.exec(locality);
  if (!parts) return;
  const key = initialPrefix(parts[2]);
  if (!key) return;
  return unit => {
    if (!unit || unit.length < key.length || unit.length > key.length + 1) return;
    const code = initialKey(unit);
    if (code === key || (shortenable(unit) && code.slice(0, -1) === key)) return parts[1] + unit;
  };
}

function resolveArea(index, words, romanize, kind, cache, allowInitials = !!kind) {
  const exact = index.areas.indexOf(words.join(' '));
  if (exact > 0) {
    const parent = index.areas[exact].split(' ')[0];
    const province = index.districts.findIndex(([name]) => name === parent);
    if (province >= 0) return [{ province, ids: new Set([exact]), kind, name: index.areas[exact] }];
  }
  let locality = words.join('').replaceAll('-', '');
  const literalLabel = locality;
  if (locality.includes(',') || /^(city|county|district)$/.test(words[words.length - 1])) {
    locality = englishLocality(words);
    if (!locality) return;
  }
  const latin = /^[a-z]+$/.test(locality);
  if (latin && !romanize) return;
  // Korean queries do not need to compare or copy the romanization cache.
  if (latin) cache ??= spellings(index.areas, romanize);
  const scope = allowInitials && !latin && /[ㄱ-ㅎᄀ-ᄒ]/.test(locality) && scopedUnits(words, regionNames);
  const expand = !scope && allowInitials && !latin && /[ㄱ-ㅎᄀ-ᄒ]$/.test(locality) && initialUnit(locality);
  const literalStart = !scope && !latin && (!expand || /^[가-힣]/.test(locality));
  const leading = latin && typeof romanize.leadingSounds === 'function' && romanize.leadingSounds;
  // Romanize administrative units separately so the last consonant never
  // shifts across a boundary. Share converted units across prefixes.
  const spell = name => {
    if (!latin) return name;
    if (!cache.has(name)) {
      // A supplied dictionary can already use English administrative
      // units, even with spaces removed. Match the query's unit spelling.
      let key = romanize(name).toLowerCase().replace(/[ -]/g, '');
      if (name.endsWith('군') && key.endsWith('county')) key = key.slice(0, -6) + 'gun';
      if (name.endsWith('시') && key.endsWith('city')) key = key.slice(0, -4) + 'si';
      if (name.endsWith('구') && key.endsWith('district')) key = key.slice(0, -8) + 'gu';
      cache.set(name, key);
    }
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
    // Every Korean spelling starts with a syllable in the source name,
    // including the two separate aliases of 전남광주. Reject unrelated
    // districts before allocating their city, ward and province variants.
    if (literalStart && !area.includes(locality[0])) continue;
    if (scope && !scope.candidate(area)) continue;
    if (leading && !possibleStart(area, locality, leading)) continue;
    const [region, city, ward] = area.split(' '), province = parents.get(region);
    if (province === undefined) continue;
    if (scope) {
      const match = scope.match(region, city, ward);
      if (match) add(match === 'city' && ward ? region + ' ' + city : area, province, id, false);
      continue;
    }
    const aliases = regionNames(region, city || '');
    if (expand) {
      const district = expand(ward);
      if (district && matches(district, city, ward, aliases, spell)) add(area, province, id, false);
      const town = expand(city || region);
      if (town && matches(town, city, undefined, aliases, spell)) {
        add(ward ? region + ' ' + city : area, province, id, false);
      }
      continue;
    }
    if (city && aliases.some(alias => spell(alias) === locality)) {
      // The source groups Jeonnam and metropolitan Gwangju in one file.
      const name = region !== '전남광주' || locality === spell(region) || locality === spell(combined) ? region :
        city.endsWith('구') ? '광주광역시' : '전남';
      add(name, province, id, true);
    }
    if (!latin && city && !endsInUnit(locality, city) && !(ward && endsInUnit(locality, ward))) continue;
    // A supplied dictionary may spell 봉화군 as Pine County, not Bonghwa-gun.
    // Keep a comma-separated label in the catalog order established above.
    if (!matches(locality, city, ward, aliases, spell) &&
        !(latin && !leading && literalLabel !== locality && !literalLabel.includes(',') &&
          matches(literalLabel, city, ward, aliases, spell))) continue;
    const wholeCity = ward && variants(city).some(c => locality.endsWith(spell(c)));
    add(wholeCity ? region + ' ' + city : area, province, id, false);
  }
  if (choices.size) return [...choices.values()];
}

// Several wards can share a page. Union their tight boxes so the nearest
// search reads each page once and never prunes a closer place in another ward.
async function servicePlan(index, selection, options, io) {
  const { province, ids, kind } = selection;
  const base = 'district:' + province;
  const args = { ...options, labels, previous: { district: { index } } };
  const directory = await openDirectory(base, args, io);
  const byId = new Map(directory.rows.map(row => [row[0], row]));
  const boxes = new Map();
  let total = 0;
  for (const id of ids) {
    if (!byId.has(id)) throw Error('Unknown district in province');
    const district = checkedDistrict(index, labels, byId.get(id));
    const category = district[2].find(([key]) => key === kind);
    if (!category) continue;
    const [, size, pages, bounds] = category;
    total += size;
    const leaves = districtLeaves(index.nearby[kind], pages, bounds);
    leaves.forEach((box, i) => {
      const page = pages[i], prior = boxes.get(page);
      boxes.set(page, prior ? [Math.min(prior[0], box[0]), Math.min(prior[1], box[1]),
        Math.max(prior[2], box[2]), Math.max(prior[3], box[3]), box[box.length - 1]] : box);
    });
  }
  return { table: [...boxes.values()], total };
}

// Retain only the selected category bounds and labels while the user is
// paging. No decoded places, other categories or regional index in history.
export async function districtSearch(index, selection, options, io = { loadIndex, loadPage, lookup }) {
  const { scope, direction, previous, query, pos, choices } = options;
  const { ids, kind } = selection;
  if (direction && (previous?.pager?.action !== scope || previous.pager.query !== query)) {
    throw Error('Stale service search');
  }
  const pager = turn(direction ? 'district:' + direction : scope, previous, pos);
  const saved = direction && previous.pager.service;
  const { table, total } = saved || await servicePlan(index, selection, options, io);
  const result = await batch(index, table, total, pager,
    { kind, area: ids, query: '', signal: options.signal, assetUrl: options.assetUrl }, io);
  if (pager.next || pager.history.length) {
    result.pager = { ...pager, query };
    if (saved) result.pager.service = saved;
    else if (choices) {
      const areas = {};
      for (const id of ids) areas[id] = index.areas[id];
      result.pager.service = {
        table, total, choices, index: { areas, sources: { [kind]: index.sources[kind] } }
      };
    }
  }
  return result;
}

// A slash makes the geographic filter explicit. Otherwise preserve full
// names before trying a suffix. Homonyms retain each district in the subtitle.
export function areaPrefix(index, text, romanize, initials = false) {
  if (!index.districts || !index.areas || !text || text.length > 100) return;
  const parts = text.normalize('NFC').trim().toLowerCase().split('/');
  const explicit = parts.length > 1;
  // Only the first slash separates a district. The rest can be part of
  // a published stop name, including names with three landmarks.
  if (parts.length > 2) {
    if (initials || parts.some(part => !compact(part))) return;
    parts[1] = parts.slice(1).join('/');
  }
  const words = parts[0].trim().split(/\s+/);
  const cache = /[a-z]/.test(parts[0]) ? spellings(index.areas, romanize) : undefined;
  const end = explicit ? words.length : Math.min(3, words.length - 1);
  for (let i = end; i >= (explicit ? end : 1); i--) {
    const query = (explicit ? parts[1] : words.slice(i).join(' ')).trim();
    if (!(initials || compact(query)) || !words[0]) return;
    const choices = resolveArea(index, words.slice(0, i), romanize, undefined, cache, explicit);
    if (!choices) continue;
    const ids = new Set();
    for (const choice of choices) for (const id of choice.ids) ids.add(id);
    return { ids, query };
  }
}

// A literal stop name such as "초교" takes precedence. On a miss,
// search the expanded form only if its complete range is the same single
// leaf. Reuse that leaf during this call, never in the pager or a cache.
const aliases = { 초교: '초등학교', 고교: '고등학교', 터미날: '터미널', apt: '아파트' };
function spelling(index, options, get) {
  const { query, nameWindow } = options;
  if (!query || nameWindow?.page || (nameWindow?.score !== undefined && !nameWindow.alias)) {
    return lookup(index, options, get);
  }
  if (/^[a-z0-9]/i.test(query) && query.includes(' ')) {
    const landmark = englishLandmark(query, options.romanize);
    if (landmark) return tryAlias(index, options, get, compact(landmark), index.en);
    const facility = englishFacility(query, options.romanize);
    if (facility) return tryAlias(index, options, get, compact(facility.name), index.en, facility);
  }
  if (!/초교|고교|터미날|apt/i.test(query) || !/[가-힣]/.test(query)) return lookup(index, options, get);
  const key = compact(query);
  const expanded = key.replace(/(초교|고교|터미날)|(^|[^a-z])apt(?![a-z])/, (_, ko, before) =>
    ko ? aliases[ko] : before + aliases.apt);
  return expanded === key ? lookup(index, options, get) : tryAlias(index, options, get, expanded);
}

async function tryAlias(index, options, get, expanded, ranges = index.ko, facility) {
  let hash, leaf;
  // Compact aliases omit the consonant suffix, so use only the literal range.
  if (/[ㄱ-ㅎᄀ-ᄒ]\s*$/.test(options.query)) return lookup(index, options, get);
  if (!options.nameWindow?.alias) {
    const literal = await lookup(index, options, async (id, signal, assetUrl) => {
      hash = id;
      leaf = undefined;
      leaf = await get(id, signal, assetUrl);
      return leaf;
    });
    if (literal.rows.length || literal.partial || literal.count !== 1) return literal;
    const pages = namePlan(ranges, expanded);
    if (pages.length !== 1) return literal;
    const range = ranges[pages[0].page];
    if (range[range.length - 1] !== hash) return literal;
  }
  const result = await lookup(index, { ...options, query: expanded, facility }, leaf ? () => leaf : get);
  if (result.next) result.next.alias = true;
  return result;
}

// Filter before ranking. Filtering the 14 winners would hide distant
// towns with a common school or bus stop name.
export async function nameSearch(index, options, get = loadPage) {
  const { query, signal, romanize } = options;
  checkAbort(signal);
  if (options.initials) {
    const input = options.initialArea ?? query;
    if (!input.includes('/')) return lookup(index, options, get);
    const target = areaPrefix(index, input, romanize, true);
    if (!target) return { rows: [], count: 0, partial: false };
    return lookup(index, { ...options, area: target.ids }, get);
  }
  if (!query) return spelling(index, options, get);
  const { nameWindow: cursor } = options;
  const separated = /[\s/]/.test(query);
  const exact = separated && index.areas?.find(area => area && query.startsWith(area + ' '));
  let count = 0;
  if (!exact && !query.includes('/') && !cursor?.scoped && !cursor?.joinedName) {
    const full = await spelling(index, options, get);
    if (full.rows.length || full.partial || cursor?.page || cursor?.score !== undefined) return full;
    count = full.count;
  }
  checkAbort(signal);
  if (separated && !cursor?.joinedName) {
    // Preserve slashes inside a published name after a full district label.
    const suffix = exact && query.includes('/') && query.slice(exact.length).trim();
    const target = areaPrefix(index, suffix && !suffix.startsWith('/') ? exact + '/' + suffix : query, romanize);
    if (target) {
      const scoped = await search(target, 'scoped');
      if (scoped.rows.length || scoped.partial || cursor?.scoped) return scoped;
      count = scoped.count;
    }
  }
  for (const joined of joinedLandmarks(index, query)) {
    if (cursor?.joinedName === 'short' && !joined.short) continue;
    const result = await search(joined, 'joinedName');
    if (joined.short || result.rows.length || result.partial || cursor?.joinedName || result.count >= MAX_PAGES) return result;
    // In 진도군내북초등학교, 군 can start the school name. Only
    // reconsider that boundary after the full district returned nothing.
    count = result.count;
  }
  return { rows: [], count, partial: false };

  async function search(target, flag) {
    const nameWindow = { budget: MAX_PAGES - count, ...cursor };
    const result = await spelling(index, { ...options, query: target.query, nameWindow, area: target.ids }, get);
    if (result.next) result.next[flag] = target.short ? 'short' : true;
    return { ...result, count: result.count + count };
  }
}

// A short district alone could be part of a shop name. Require the
// province and the full parent city for a ward. Return the original
// offset so spacing in the remainder is preserved for spelling().
function contractedBoundary(index, name) {
  const text = name.replace(/\s/g, '');
  if (text.length < 6 || !/^[가-힣]{4}/.test(text)) return -1;
  let longest = 0;
  for (const area of index.areas) {
    if (!area || !area.includes(text[0])) continue;
    const [region, city, ward] = area.split(' ');
    if (!city || !shortenable(ward || city)) continue;
    const unit = (city + (ward || '')).slice(0, -1);
    for (const alias of regionNames(region, city)) {
      const size = alias.length + unit.length;
      if (size > longest && size + 2 <= text.length && text.startsWith(alias) &&
          text.startsWith(unit, alias.length)) longest = size;
    }
  }
  if (!longest) return -1;
  for (let i = 0; i < name.length; i++) {
    if (!/\s/.test(name[i]) && --longest === 0) return i + 1;
  }
  return -1;
}

// On a miss, allow 평창군봉평초교 or 강원평창봉평초교.
// Require at least two more characters. Prefer the longest district
// (city plus ward). Never reinterpret a slash or a category selection.
function* joinedLandmarks(index, text) {
  if (!index.districts || !index.areas || text.length > 100 || text.includes('/')) return;
  const name = text.normalize('NFC').trim();
  const boundary = contractedBoundary(index, name);
  let triedFull = false;
  for (let i = name.length - 2; i >= 2; i--) {
    if ((i !== boundary && (triedFull || !'시군구'.includes(name[i - 1]))) || /\s/.test(name[i])) continue;
    const area = name.slice(0, i);
    if (!/^[가-힣\s]+$/.test(area)) continue;
    const suffix = name.slice(i), key = compact(suffix);
    if (key.length < 2 || categories.has(key)) continue;
    const target = areaPrefix(index, area + '/' + suffix);
    if (!target) continue;
    yield { ...target, short: i === boundary };
    if (i <= boundary || boundary < 0) return;
    triedFull = true;
  }
}

// Rank each group relative to the original position. Only bookmarks
// survive a page turn, never a decoded name index or leaf.
export async function browseNames(index, action, options, get) {
  const { query, previous } = options;
  let current = { page: 0 }, history = [], pos = { x: options.pos.x, z: options.pos.z };
  if (action === 'names:next' || action === 'names:prev') {
    const pager = previous?.pager;
    if (!pager || pager.query !== query) throw Error('Stale name search');
    const forward = action === 'names:next';
    current = forward ? pager.next : pager.history[pager.history.length - 1];
    if (!current) throw Error('Invalid name page');
    history = forward ? [...pager.history, pager.current] : pager.history.slice(0, -1);
    pos = pager.pos;
  }
  const result = await nameSearch(index, { ...options, pos, nameWindow: current }, get);
  if (result.next || history.length) {
    result.pager = { query, pos, current, history, next: result.next };
  }
  return result;
}
