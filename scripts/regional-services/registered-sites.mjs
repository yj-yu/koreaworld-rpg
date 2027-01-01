import { readFileSync } from 'node:fs';
import { xz } from '../lib/korea-cells.mjs';

// Reviewed pairs from the cultural sites snapshot and the KHS register.
// Never match a name nationally. Yeongju has its own Buseoksa.
const sites = [
  ['Q11558548', '부석사', '충남 서산시', 'temple', -46878, 69763, -49907, 95704],
  ['Q491088', '경주 계림', '경북 경주시', 'heritage', 198093, 188504, 197683, 192418],
  ['Q54974128', '속초 조양동 유적', '강원 속초시', 'heritage', 140547, -69208, 142320, -68975]
];

function only(rows, predicate, id) {
  const matches = rows.filter(predicate);
  if (matches.length !== 1) throw Error('Review registered site ' + id);
  return matches[0];
}

// Run after supplier deduplication, before building spatial pages. Each
// category retains its own row. Only the shared name indexes omit a copy.
export function alignRegisteredSites(groups, areas) {
  const snapshot = new URL('../../data/places/wikidata-culture.json', import.meta.url);
  const { items } = JSON.parse(readFileSync(snapshot));
  const pairs = sites.map(([id, name, area, kind, x, z, east, south]) => {
    const [, label, lon, lat, type] = only(items, r => r[0] === id, id);
    const [a, b] = xz(lon, lat).map(Math.round);
    const district = areas.at(x, z);
    if (label !== name || a !== x || b !== z ||
        type !== (kind === 'temple' ? 'Q5393308' : 'Q839954') ||
        areas.names[district] !== area || areas.at(east, south) !== district) {
      throw Error('Review source or district ' + id);
    }
    function pin(category, u, v) {
      return only(groups.get(category), r => r[0] === name && r[1] === u &&
        r[2] === v && r[3] === category && r[4] === district && r.length === 5, id);
    }
    const original = pin(kind, x, z);
    const registered = pin('monument', east, south);
    if (groups.get(kind).some(r => r[1] === east && r[2] === south)) {
      throw Error('Occupied reference point ' + id);
    }
    return [original, registered];
  });
  // Suhyeonsa houses memorial tablets. Keep the registered shrine and
  // remove only the inaccurate Buddhist temple from the derived indexes.
  const shrine = 'Q12603359';
  const [, title, lon, lat, type] = only(items, row => row[0] === shrine, shrine);
  const [x, z] = xz(lon, lat).map(Math.round);
  const district = areas.at(x, z);
  if (title !== '수현사' || type !== 'Q5393308' || x !== -26393 || z !== 143816 ||
      areas.names[district] !== '충남 보령시' || areas.at(-27246, 147040) !== district) {
    throw Error('Review Suhyeonsa source');
  }
  const invalid = only(groups.get('temple'), r => r[0] === title && r[1] === x &&
    r[2] === z && r[3] === 'temple' && r[4] === district, shrine);
  only(groups.get('monument'), r => r[0] === title && r[1] === -27246 &&
    r[2] === 147040 && r[3] === 'monument' && r[4] === district, shrine);
  const duplicates = pairs.map(([original, registered]) => {
    original[1] = registered[1];
    original[2] = registered[2];
    return registered;
  });
  return { invalid, duplicates };
}
