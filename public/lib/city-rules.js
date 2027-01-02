// One read-only menu, hours and fares table per resolved game URL. Keep
// derived state out of the source table, even when consumers share it.
export const cityRulesPath = 'data/city-interact.json';
const loads = new Map();
const patterns = new WeakMap();

// Both the shop door and the local's choice of cafe read the same rows.
// The tests are case-insensitive, never global or sticky, so there is
// no search cursor to reset between people.
export function signPatterns(table) {
  let rows = patterns.get(table);
  if (!rows) {
    const shopRe = table.shop.map(([k, re, icon, verb]) => [k, re && new RegExp(re, 'i'), icon, verb]);
    const catRe = (table.byCat ?? []).map(([word, cat, kind]) => {
      if (typeof word !== 'string' || !Number.isInteger(cat) || !shopRe.some(r => r[0] === kind))
        throw new Error('Invalid sign category');
      return [new RegExp(word), cat, kind];
    });
    rows = { shopRe, catRe };
    patterns.set(table, rows);
  }
  return rows;
}

export const shopPatterns = table => signPatterns(table).shopRe;

async function readTable(url) {
  const response = await fetch(url);
  if (response.ok === false) throw new Error(cityRulesPath);
  const table = await response.json();
  if (!Array.isArray(table?.shop) || !table.menu || !table.fare || (table.version != null && table.version !== 1)) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw new Error('Unsupported city rules');
  }
  // Fail before caching the promise if the file is incomplete. A later
  // attempt should be able to load a corrected table from this same URL.
  if (!table.shop.length || !table.shop.every(row => Array.isArray(row) &&
      typeof row[0] === 'string' && typeof row[1] === 'string') || table.shop.at(-1)[1])
    throw new Error('Invalid shop rows');
  signPatterns(table);
  return table;
}

export function cityRules() {
  const url = new URL(cityRulesPath, document.baseURI), key = url.href;
  let load = loads.get(key);
  if (!load) {
    load = readTable(url).catch(error => {
      loads.delete(key);
      throw error;
    });
    loads.set(key, load);
  }
  return load;
}
