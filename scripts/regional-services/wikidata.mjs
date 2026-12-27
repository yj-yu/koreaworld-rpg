import { readFileSync, writeFileSync } from 'node:fs';
import { xz, korea } from '../lib/korea-cells.mjs';

const endpoint = 'https://query.wikidata.org/sparql';
const entity = /^https?:\/\/www\.wikidata\.org\/entity\/(Q[1-9]\d*)$/;
const wkt = /^Point\((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)\)$/;
const label = value => value?.normalize('NFC').trim()
  .replace(/\u00b7/g, ',').replace(/[\u2013\u2014]/g, '-');

function valid([id, name, lon, lat, type], types) {
  return /^Q[1-9]\d*$/.test(id) && Object.hasOwn(types, type) &&
    typeof name === 'string' && /[가-힣]/.test(name) && !/[<>\p{Cc}\p{Cf}]/u.test(name) &&
    Number.isFinite(lon) && Number.isFinite(lat) &&
    lon >= 124.48 && lon <= 131.97 && lat >= 33.02 && lat <= 38.68 && korea(lon, lat) &&
    // Conservative Seoul envelope also excludes some adjoining suburbs.
    !(lat >= 37.41 && lat <= 37.71 && lon >= 126.75 && lon <= 127.20);
}

function collect(bindings, types) {
  const items = new Map();
  for (const row of bindings) {
    const id = entity.exec(row.item?.value)?.[1];
    const type = entity.exec(row.type?.value)?.[1];
    const point = wkt.exec(row.coord?.value);
    if (!id || !point || !Object.hasOwn(types, type)) continue;
    if (row.name?.['xml:lang'] && row.name['xml:lang'] !== 'ko') continue;
    const item = [id, label(row.name?.value), +point[1], +point[2], type];
    const prior = items.get(id);
    if (!items.has(id)) items.set(id, item);
    // Do not average conflicting points. Some museums have both a general
    // and a more specific P31, so break same-kind ties by the lowest QID.
    else if (prior && (prior[1] !== item[1] || prior[2] !== item[2] ||
        prior[3] !== item[3] || types[prior[4]] !== types[type])) items.set(id, null);
    else if (prior && +type.slice(1) < +prior[4].slice(1)) items.set(id, item);
  }
  return [...items.values()].filter(row => row && valid(row, types))
    .sort((a, b) => +a[0].slice(1) - +b[0].slice(1));
}

async function download(query) {
  const response = await fetch(endpoint + '?' + new URLSearchParams({ query, format: 'json' }), {
    headers: { 'User-Agent': 'KoreaworldRegionalBake/1.0 (https://github.com/yj-yu/koreaworld-rpg)' },
    signal: AbortSignal.timeout(60000)
  });
  if (!response.ok) throw Error('Wikidata HTTP ' + response.status);
  return response.json();
}

// Keep all source IDs, the exact query and the CC0 notice in the offline
// snapshot. Neither fetching nor SPARQL parsing runs in the browser.
export function wikidataProvider(snapshot, types, accept = () => true) {
  const values = Object.keys(types).map(type => 'wd:' + type).join(' ');
  const query = `SELECT ?item ?name ?coord ?type WHERE { VALUES ?type { ${values} } ?item wdt:P31 ?type; wdt:P17 wd:Q884; wdt:P625 ?coord; rdfs:label ?name . FILTER(LANG(?name)="ko") FILTER NOT EXISTS { ?item wdt:P576 ?end } }`;
  const extract = bindings => collect(bindings, types).filter(accept);
  async function refresh(file) {
    const data = file ? JSON.parse(readFileSync(file, 'utf8')) : await download(query);
    const items = extract(data.results.bindings);
    const kinds = new Set(items.map(row => types[row[4]]));
    if (!Object.values(types).every(kind => kinds.has(kind))) throw Error('Incomplete Wikidata snapshot');
    writeFileSync(snapshot, JSON.stringify({ endpoint, license: 'CC0', query, items }) + '\n');
    console.log(items.length, 'Wikidata locations');
  }
  async function* places() {
    const data = JSON.parse(readFileSync(snapshot, 'utf8'));
    if (data.endpoint !== endpoint || data.license !== 'CC0' || data.query !== query ||
        !Array.isArray(data.items) || !data.items.length) throw Error('Unexpected Wikidata snapshot');
    const ids = new Set();
    for (const row of data.items) {
      if (!valid(row, types) || !accept(row) || ids.has(row[0])) throw Error('Invalid or duplicate Wikidata location');
      const [id, name, lon, lat, type] = row;
      ids.add(id);
      const [x, z] = xz(lon, lat);
      yield { name, x, z, kind: types[type], source: 'wikidata' };
    }
  }
  return { extract, places, refresh };
}
