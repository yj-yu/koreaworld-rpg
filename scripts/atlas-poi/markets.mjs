// Offline overlay for the existing 32 km atlas sheets. Re-run after updating
// regional-names.json, even when the original portal downloads are unavailable.
// Nationwide traditional markets, data.go.kr 15012894. District membership
// is estimated from SGIS boundaries, see docs/REGIONAL-AREAS.md.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadAreas } from '../regional-services/areas.mjs';
import { schoolRows, fillSchoolGaps } from './schools.mjs';
import { fillHeritageGaps } from './heritage.mjs';
import { registry, ledger, encode, decode } from './palette.mjs';
import { project } from './normalize.mjs';
import { size, limit, unique } from './select.mjs';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const tile = ([,,x,z]) => Math.floor(x / size) + '_' + Math.floor(z / size);

export function marketRows(source, origin, areas) {
  if (!source.url.includes('/15012894/') || source.license !== '이용허락범위 제한 없음') {
    throw Error('Check the market source and terms');
  }
  const rows = [];
  for (const [raw, lat, lon] of source.rows) {
    if (typeof raw !== 'string' || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const name = raw.normalize('NFC').replace(/^\((주|유)\)\s*/, '').replace(/\s+/g, ' ').trim();
    if (!/[가-힣]/.test(name) || name.length > 26 || /폐업|폐쇄|휴업|공사중|[<>\p{Cc}]/u.test(name)) continue;
    const [x,z] = project(origin, lat, lon);
    if (areas.at(x,z)) rows.push([name,'market',x,z]);
  }
  return rows;
}

// Reserve existing destinations. A market may use a spare slot but cannot
// take a named park, library or a small island's last position on a sheet.
export function reconcile(sheets, baseline, markets) {
  const local = [...sheets.values()].flat().filter(row => row[1] !== 'market');
  // Neighbouring transit stops sometimes carry the attraction's name.
  // Match the 75 m audit rule, not the broader initial import heuristic.
  const identity = name => name.normalize('NFC').replace(/\s/g,'');
  const index = new Map();
  for (const row of baseline) {
    const key = identity(row[0]);
    if (!index.has(key)) index.set(key, []);
    index.get(key).push(row);
  }
  const keep = new Set(local.filter(([name,,x,z]) =>
    !index.get(identity(name))?.some(row => Math.hypot(x-row[2],z-row[3]) <= 75)));
  const next = new Map();
  for (const [key, rows] of sheets) next.set(key, rows.filter(row => keep.has(row)));
  let added = 0;
  for (const point of unique([...baseline, ...keep], markets)) {
    const list = next.get(tile(point));
    if (!list || list.length >= limit) continue;
    const [,,x,z] = point;
    if (list.some(row => Math.hypot(x-row[2],z-row[3]) < 75)) continue;
    list.push(point);
    added++;
  }
  return { sheets: next, removed: local.length - keep.size, added };
}

export function refresh(folder, baseline, check, fresh = false) {
  const origin = read('public/chunks/manifest.json').origin;
  const source = read('data/places/portal-regions.json').groups.traditional;
  const areas = loadAreas();
  const markets = marketRows(source, origin, areas);
  const names = read(baseline).names;
  for (const [name,,kind,lat,lon] of read('public/data/korea-atlas.json').places) {
    for (const part of name.split(',')) names.push([part,kind,...project(origin,lat,lon)]);
  }
  const files = readdirSync(folder).filter(f => f.endsWith('.json')).sort();
  const old = new Map(files.map(file => [file.slice(0,-5), read(join(folder,file))]));
  const previous = fresh ? {} : registry(folder);
  const base = new Map([...old].map(([id, rows]) => [id, decode(id, rows, previous).filter(row => !['school', 'tree', 'monument'].includes(row[1]))]));
  const {sheets, removed, added} = reconcile(base, names, markets);
  const schools = schoolRows(read('data/places/koies-schools.json'), areas);
  const schoolCount = fillSchoolGaps(sheets, names, schools);
  const heritageCount = fillHeritageGaps(sheets, names, areas);
  const changes = [], next = {};
  for (const [key, rows] of sheets) {
    const text = JSON.stringify(encode(key, rows, next)) + '\n';
    if (!rows.length || rows.length > limit || Buffer.byteLength(text) > 12288) throw Error('Review atlas tile ' + key);
    if (JSON.stringify(old.get(key)) !== text.trimEnd()) changes.push([join(folder,key+'.json'), text]);
  }
  if (fresh || JSON.stringify(previous) !== JSON.stringify(next)) {
    const lines = Object.entries(next).map(([id, value]) => '  ' + JSON.stringify(id) + ': ' + JSON.stringify(value));
    changes.push([ledger, '{\n' + lines.join(',\n') + '\n}\n']);
  }
  if (check && changes.length) throw Error('Stale local atlas: ' + changes[0][0]);
  for (const [file, text] of changes) writeFileSync(file, text);
  return {removed, added, schoolCount, heritageCount, changed: changes.length, total: [...sheets.values()].flat().length};
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  console.log(refresh('public/data/atlas-poi', 'public/data/regional-names.json', process.argv.includes('--check')));
}
