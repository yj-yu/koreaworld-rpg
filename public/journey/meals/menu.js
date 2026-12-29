import { areas } from './areas.js';

export function directory(key) {
  return areas.find(([code]) => key === code)?.[3];
}

export function pageUrl(key) {
  const hash = directory(key?.slice(0,2))?.find(([code]) => key === code)?.[3];
  if (!hash) throw Error('Unknown district');
  return new URL('../../data/local-meals/'+hash+'.json?v='+hash.slice(0,10),import.meta.url);
}

const label = s => typeof s === 'string' && s.length > 0 && s.length <= 60 && !/[\x00-\x1f<>]/.test(s);
const tuple = (item, n) => Array.isArray(item) && item.length === n;

export function menu(data,key) {
  const meta = directory(key.slice(0,2))?.find(([code]) => key === code);
  if (data?.edition !== '2026Q3') {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unknown MOIS release');
  }
  if (!meta || data.key !== key || data.district !== meta[1] || !tuple(data.listings,meta[2])) {
    throw Error('Wrong district or count');
  }
  const result = [];
  for (const row of data.listings) {
    if (!tuple(row,3)) throw Error('Malformed business');
    const [name,kind,entries] = row;
    if (!label(name) || !Number.isInteger(kind) || kind < 0 || kind > 5 ||
        !Array.isArray(entries) || !entries.length || entries.length > 4) throw Error('Malformed listing');
    for (const entry of entries) {
      if (!tuple(entry,2)) throw Error('Malformed item');
      const [dish,price] = entry;
      if (!label(dish) || !Number.isInteger(price) || price < 500 || price > 160000) {
        throw Error('Malformed quote');
      }
      result.push({ name, kind, dish, price });
    }
  }
  return result.sort((a,b) => a.price-b.price);
}

const words = s => s.toLowerCase().replace(/\s+/g,'');

export function filter(rows,query,category,limit) {
  const key = words(query);
  return rows.filter(({ name,kind,dish,price }) =>
    (!limit || price <= Number(limit)) &&
    (category === '' || kind === Number(category)) &&
    (!key || words(name).includes(key) || words(dish).includes(key)));
}
