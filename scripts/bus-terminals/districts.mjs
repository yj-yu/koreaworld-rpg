// The stops are the actual snapped coach kerbs, not inferred nearby towns.
import { readFileSync } from 'node:fs';
import { loadAreas } from '../regional-services/areas.mjs';
import { kerbKey, kerbCell, kerbTile, provincesFor, terminalOf } from '../../public/traffic-ext/bus-terminals-core.js';
import { PROVINCES } from './context.mjs';

export function districtLookup() {
  const areas = loadAreas();
  return (x, z) => {
    const name = areas.names[areas.at(x, z)];
    if (!name) return null;
    let [province, ...parts] = name.split(' ');
    // Keep the existing 17 terminal file names for the combined SGIS region.
    if (province === '전남광주') province = name.endsWith('구') ? '광주' : '전남';
    if (province === '세종시') province = '세종';
    const prov = PROVINCES.findIndex(([, ko]) => ko === province);
    if (prov < 0) throw Error('Unknown province: ' + province);
    return { prov, county: parts.join(' '), words: name };
  };
}

// Only annotate files the existing loader already requests for this exact
// point. No wider bounding boxes, second fetch, or invented terminal records.
export function addSearchWords(files, index, terminals, district) {
  const { s } = JSON.parse(readFileSync(new URL('../../public/bus/coach/index.json', import.meta.url)));
  const byFile = new Map(), searchable = new Map(index.map(([slug]) =>
    [slug, terminals.filter(t => PROVINCES[t.prov][0] === slug && t.coach.length)]));
  for (const [name, x, z] of s) {
    const p = { name, x, z };
    const terminal = terminalOf(terminals, p);
    if (terminal) {
      searchable.get(PROVINCES[terminal.prov][0]).push(p);
      continue;
    }
    const area = district(x, z);
    if (!area) continue;
    const eligible = provincesFor({ p: index }, [p]);
    if (!eligible.length) continue;
    const own = PROVINCES[area.prov][0];
    // An outlying stop may be served only by a neighbouring spatial page.
    const slug = eligible.includes(own) ? own : eligible[0];
    searchable.get(slug).push(p);
    const file = slug + '.json';
    if (!byFile.has(file)) byFile.set(file, {});
    const key = kerbKey(x, z);
    if (key === null) throw Error('Coach kerb out of bounds: ' + name);
    byFile.get(file)[key] = area.words;
  }
  for (const [file, w] of byFile) files.set(file, JSON.stringify({ ...JSON.parse(files.get(file)), w }));
  // A terminal without coach service must not widen the destination lookup.
  // Preserve the full bounds for general terminal queries and coverage.
  for (const row of index) {
    const points = searchable.get(row[0]);
    const X = points.map(p => p.x), Z = points.map(p => p.z);
    if (!points.length) { row.push([]); continue; }
    const bounds = [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)];
    const mask = points.reduce((bits, p) => bits | kerbCell(p, bounds), 0);
    const fine = [...bounds, mask, 0, 0, 0, 0];
    for (const point of points) {
      const tile = kerbTile(point, bounds);
      fine[5 + (tile & 3)] |= 1 << (tile >> 2);
    }
    // Spend bytes only where refinement avoids a real false-positive fetch.
    const useful = s.some(([, x, z]) => (mask & kerbCell({ x, z }, bounds)) && !kerbCell({ x, z }, fine));
    row.push(useful ? fine : fine.slice(0, 5));
  }
}
