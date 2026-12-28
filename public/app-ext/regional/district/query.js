import { districtLeaves } from '../indexing.js';
import { loadIndex, loadPage, lookup } from '../lookup.js';
import { labels } from '../place.js';
import { openDirectory } from './directory.js';

const provinces = {
  경기: ['경기도'], 강원: ['강원도', '강원특별자치도'], 제주: ['제주도', '제주특별자치도'],
  충남: ['충청남도'], 충북: ['충청북도'], 경남: ['경상남도'], 경북: ['경상북도'],
  전북: ['전라북도', '전북특별자치도'], 세종시: ['세종', '세종특별자치시']
};
const categories = new Map(Object.entries(labels).map(([kind, text]) =>
  [text.split(' (')[0].replaceAll(' ', ''), kind]));
for (const [text, kind] of Object.entries({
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
  if (!index.districts || !index.areas || !query || query.length > 100 || !/\s/.test(query)) return;
  const words = query.normalize('NFC').toLowerCase().trim().split(/\s+/);
  for (let i = Math.max(1, words.length - 3); i < words.length; i++) {
    const kind = categories.get(words.slice(i).join(''));
    if (!kind || !index.nearby[kind]) continue;
    const exact = index.areas.indexOf(words.slice(0, i).join(' '));
    if (exact > 0) {
      const parent = index.areas[exact].split(' ')[0];
      const province = index.districts.findIndex(([name]) => name === parent);
      if (province >= 0) return { province, ids: new Set([exact]), kind };
    }
    const locality = words.slice(0, i).join('').replaceAll('-', '');
    if (locality === '광주' || locality === 'gwangju') return;
    const latin = /^[a-z]+$/.test(locality);
    if (latin && !romanize) return;
    // Romanize administrative units separately so the last consonant never
    // shifts across a boundary. Cache only within this one query.
    const cache = new Map();
    const spell = name => {
      if (!latin) return name;
      if (!cache.has(name)) cache.set(name, romanize(name).toLowerCase().replaceAll('-', ''));
      return cache.get(name);
    };
    const ids = new Set();
    let region;
    for (let id = 1; id < index.areas.length; id++) {
      const area = index.areas[id];
      if (!area || !matches(locality, area, spell)) continue;
      const parent = area.split(' ')[0];
      if (region && region !== parent) return;
      region = parent;
      ids.add(id);
    }
    if (!ids.size) continue;
    // Several wards are valid together only when they belong to one city.
    if (ids.size > 1 && new Set([...ids].map(id => index.areas[id].split(' ')[1])).size > 1) return;
    const province = index.districts.findIndex(([name]) => name === region);
    if (province >= 0) return { province, ids, kind };
  }
}

// Several wards can share a page. Union their tight boxes so the nearest
// search reads each page once and never prunes a closer place in another ward.
export async function districtSearch(index, selection, options, io = { loadIndex, loadPage, lookup }) {
  const { province, ids, kind } = selection;
  const base = 'district:' + province;
  const args = { ...options, labels, previous: { district: { index } } };
  const directory = await openDirectory(base, args, io);
  args.previous.district = directory;
  const boxes = new Map();
  for (const id of ids) {
    const { district } = await openDirectory(base + ':' + id, args, io);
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
