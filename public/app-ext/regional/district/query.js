// Resolve only an explicit place + category pair. Ordinary prefixes and
// ambiguous county names still use the national name index.
import { labels } from '../place.js';
import { districtLeaves } from '../indexing.js';
import { loadPage, lookup } from '../lookup.js';
import { checkedCategories, openDirectory } from './directory.js';

const provinceNames = {
  경기도: '경기', 강원도: '강원', 강원특별자치도: '강원',
  전라북도: '전북', 전북특별자치도: '전북', 전라남도: '전남',
  충청북도: '충북', 충청남도: '충남', 경상북도: '경북', 경상남도: '경남',
  제주도: '제주', 제주특별자치도: '제주', 세종특별자치시: '세종시', 세종: '세종시',
  광주광역시: '광주'
};
const kinds = new Map(Object.entries(labels).map(([key, text]) =>
  [text.split(' (')[0].replaceAll(' ', ''), key]));
for (const [word, kind] of Object.entries({
  정류장: 'bus', 버스정류소: 'bus', 철도역: 'rail', 관광정보센터: 'touristinfo',
  절: 'temple', 자연휴양림: 'forest', 체험마을: 'village', 문화재: 'monument',
  화장실: 'restroom', 장터: 'market'
})) kinds.set(word, kind);

function provinceOf(value) {
  return provinceNames[value] || value.replace(/^(부산|인천|대구|울산|대전)(광역시|시)$/, '$1');
}

function districts(areas, address) {
  const ids = [], parents = new Set();
  const words = address.split(' ');
  const first = provinceOf(words[0]);
  for (let id = 1; id < areas.length; id++) {
    const [group, ...parts] = areas[id].split(' ');
    // The catalog shares a directory between Gwangju and Jeonnam.
    const province = group === '전남광주' ? (parts[0].endsWith('구') ? '광주' : '전남') : group;
    const qualified = first === province || first === group;
    if (!qualified && (first === '광주' || first === '제주')) continue;
    const local = qualified ? words.slice(1) : words;
    if (local.length > parts.length) continue;
    // A ward can be requested alone, or with its parent city. Never
    // abbreviate a two-syllable ward such as 중구 to a single letter.
    const matches = (token, name) => name === token ||
      (name.length >= 3 && name.replace(/[시군구]$/, '') === token);
    let offset = 0;
    if (local.length === 1 && parts.length === 2 && !matches(local[0], parts[0])) offset = 1;
    if (!local.every((token, i) => matches(token, parts[i + offset]))) continue;
    ids.push(id);
    parents.add([first === group ? group : province, ...parts.slice(0, local.length + offset)].join(' '));
  }
  return parents.size === 1 ? ids : [];
}

export function parseDistrictQuery(index, query) {
  if (!index.areas || !index.districts || query.length > 100) return;
  const words = query.normalize('NFC').trim().split(/\s+/);
  if (words.length < 2 || words.length > 5) return;
  for (const n of [2, 1]) {
    if (words.length <= n) continue;
    const kind = kinds.get(words.slice(-n).join(''));
    if (!kind || !index.nearby[kind]) continue;
    const ids = districts(index.areas, words.slice(0, -n).join(' '));
    if (!ids.length) continue;
    const group = index.areas[ids[0]].split(' ')[0];
    const province = index.districts.findIndex(([name]) => name === group);
    if (province >= 0) return { province, ids, kind };
  }
}

// Restrict each leaf to the union of the selected municipal boxes. A page
// shared by several wards is read once, under the same three-page budget.
export async function districtSearch(index, scope, options, get = loadPage) {
  const { province, ids, kind } = scope;
  const { pos, signal, assetUrl } = options;
  const io = { loadPage: get, lookup };
  const context = { signal, labels, assetUrl, previous: { district: { index } } };
  const { rows } = await openDirectory('district:' + province, context, io);
  const leaves = new Map();
  const allowed = new Set(ids);
  for (const district of rows) {
    if (!allowed.has(district[0])) continue;
    const category = checkedCategories(index, labels, district).find(([key]) => key === kind);
    if (!category) continue;
    for (const box of districtLeaves(index.nearby[kind], category[2], category[3])) {
      const [x, z, right, bottom, hash] = box;
      const prev = leaves.get(hash);
      leaves.set(hash, prev ? [
        Math.min(x, prev[0]), Math.min(z, prev[1]),
        Math.max(right, prev[2]), Math.max(bottom, prev[3]), hash
      ] : box);
    }
  }
  const subset = { sources: index.sources, nearby: { [kind]: [...leaves.values()] } };
  return lookup(subset, { kind, query: '', pos, signal, assetUrl, areas: allowed }, get);
}
