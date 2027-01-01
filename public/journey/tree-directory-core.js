import { localQuery } from './province-query.js';
import { directoryTerms, districtMatch } from './heritage-directory-core.js';

export const treeProvinces = [
  ['경기', 'Gyeonggi', new URL('../data/tree-local/gg.json', import.meta.url)],
  ['강원', 'Gangwon', new URL('../data/tree-local/gw.json', import.meta.url)],
  ['충북', 'Chungbuk', new URL('../data/tree-local/cb.json', import.meta.url)],
  ['충남', 'Chungnam', new URL('../data/tree-local/cn.json', import.meta.url)],
  ['전북', 'Jeonbuk', new URL('../data/tree-local/jb.json', import.meta.url)],
  ['전남', 'Jeonnam', new URL('../data/tree-local/jn.json', import.meta.url)],
  ['경북', 'Gyeongbuk', new URL('../data/tree-local/gb.json', import.meta.url)],
  ['경남', 'Gyeongnam', new URL('../data/tree-local/gn.json', import.meta.url)],
  ['제주', 'Jeju', new URL('../data/tree-local/jeju.json', import.meta.url)],
];

const normalize = value => value.normalize('NFC').toLowerCase().replace(/[\s'()-]/g, '');
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Most entries have no nearby walk. Share their empty list, never the
// references used by a walk in a specific open directory.
const noWalk = Object.freeze([]);

export function treeRows(data, key, position, toXZ) {
  if (data?.v !== 1 || data.province !== key || !Array.isArray(data.rows) ||
      !data.rows.length || data.rows.length > 1000) throw Error('Invalid tree catalogue');
  const rows = data.rows.map(([district, locality, species, use, age, height, girth, lat, lon, ...near]) => {
    if (![district, locality, species, use].every(s => typeof s === 'string' && s.length) ||
        ![age, height, girth, lat, lon].every(Number.isFinite) || age < 50 || age > 1500 ||
        height < 3 || height > 44 || girth < 60 || girth > 1000 || near.length > 2 ||
        lat < 33 || lat > 39 || lon < 124 || lon > 132) throw Error('Invalid tree row');
    const [x, z] = toXZ(lat, lon);
    const name = [district, locality, species].join(' ');
    return { district, locality, species, use, name, age, height, girth, x, z,
      distance: distance({ x, z }, position), near };
  });
  // Resolve indices before sorting. These references remain within one open panel.
  for (const row of rows) {
    if (!row.near.length) {
      row.near = noWalk;
      continue;
    }
    row.near = row.near.map(i => {
      const other = rows[i];
      if (!Number.isInteger(i) || other?.district !== row.district || other === row ||
          distance(row, other) > 1500.01) throw Error('Invalid tree walk');
      return other;
    });
  }
  return rows.sort((a, b) => a.distance - b.distance);
}

// Delay romanization until a page is shown or the player searches by Latin text.
export function treeSearch(rows, english, province) {
  const labels = new Map();
  const label = value => {
    if (!labels.has(value)) labels.set(value, english(value));
    return labels.get(value);
  };
  const name = row => [row.district, row.locality, row.species].map(label).join(' ');
  function find({ district, species, query = '', order, nearby } = {}) {
    const terms = directoryTerms(province ? localQuery(query, province) : query);
    const areas = terms.some(term => term.latin) ? new Map() : null;
    const hits = rows.filter(row => {
      if ((district && row.district !== district) || (species && row.species !== species) ||
          (nearby && !row.near.length)) return false;
      if (!terms.length) return true;
      // The local register is already NFC. Fold only the spaces, and
      // translate each district once per Latin query.
      const text = row.name.replaceAll(' ', '') + row.use;
      let translated = '', area = '';
      if (areas) {
        if (!areas.has(row.district)) areas.set(row.district, normalize(label(row.district)));
        area = areas.get(row.district);
        translated = area + normalize(label(row.locality) + label(row.species) + label(row.use));
      }
      for (const term of terms) {
        if (!term.ranges && (text.includes(term.text) || translated.includes(term.text))) continue;
        if (!term.qualified && !term.ranges && !term.latin) return false;
        const tail = term.latin ? translated.slice(area.length) : text.slice(row.district.length);
        if (!districtMatch(term, row.district, area, tail)) return false;
      }
      return true;
    });
    if (['age', 'height', 'girth'].includes(order)) hits.sort((a, b) => b[order] - a[order]);
    return hits;
  }
  return { name, label, find };
}

export function treeWalk(row) {
  return [row, ...row.near].map(tree => ({ tree, metres: Math.round(distance(row, tree)) }));
}
