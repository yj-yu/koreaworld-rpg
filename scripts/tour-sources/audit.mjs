// Offline source audit. CI checks the published seven-field records and the
// repository's journey data. --check-raw also checks the ignored extracts
// produced by civic.py, heritage*.py and markets.mjs. Never fetch from here.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CITY_DATA } from '../../public/journey/city-data.js';
import { FOOD_DATA } from '../../public/journey/food-data.js';
import { PHOTO_DATA } from '../../public/journey/photo-data.js';
import { inside } from './geometry.mjs';

const local = new Map([
  ['city', CITY_DATA.cities], ['photo', PHOTO_DATA.cities], ['food', FOOD_DATA.cities],
]);
const kinds = new Map(Object.entries({
  city: 'landmark', photo: 'photo', food: 'food', khs: 'heritage',
  '15012890': 'park', '15012894': 'market', '15013109': 'library',
  '15013111': 'landmark', '15013112': 'landmark', '15013194': 'tree',
  '15017323': 'museum', '15021141': 'landmark',
}));
const files = new Map([
  ['tour-sources/heritage.json', ['khs']],
  ['tour-sources/heritage-local.json', ['15013194']],
  ['tour-sources/markets.json', ['15012894']],
  ['civic/candidates.json', ['15012890', '15013109', '15017323']],
  ['civic/extra.json', ['15013111', '15013112', '15021141']],
]);
const provinces = new Map([
  ['강원도','강원'], ['강원특별자치도','강원'], ['경기도','경기'],
  ['경상북도','경북'], ['경상남도','경남'], ['전라남도','전남'],
  ['전남광주통합특별시','전남'], ['전라북도','전북'], ['전북특별자치도','전북'],
  ['충청남도','충남'], ['충청북도','충북'], ['제주특별자치도','제주'],
  ['세종특별시','세종'], ['세종특별자치시','세종'],
]);

function belongs(id, address) {
  if (typeof address !== 'string') return false;
  const [region, district] = id.split(' ');
  const [first, second] = address.trim().split(/\s+/);
  return (provinces.get(first) ?? first) === region && (!district || district === second);
}

// Reproduce the display transformations independently of selection and ranking.
export function displayName(name, kind) {
  let out = name.replace(/\([^)]*\)/g,'').trim()
    .replace(/^(경상북도|경상남도|충청남도|충청북도|강원특별자치도|전남광주통합특별시|전라남도|전북특별자치도)교육청\s*/,'')
    .replace(/^충청남도.+교육(?:지원)?청/,'');
  if (kind === 'park' && !/공원|숲|정원$|장미원$/.test(out)) out += '공원';
  return out;
}

function validDate(date) {
  const ms = Date.parse(date);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10) === date;
}

const phone = /(?:^|[^\d])0(?:2|1\d|[3-6]\d|70)[ .-]?\d{3,4}[ .-]?\d{4}(?!\d)/;
function validRef(id, name, kind, source, ref) {
  if (typeof ref !== 'string' || ref.length > 160 || /[\r\n\t]/.test(ref)) return false;
  if (source === 'khs') return /^\d{13}$/.test(ref);
  if (source === '15012890') return /^\d{5}-\d{5}$/.test(ref);
  if (local.has(source)) return ref === id + '/' + name;
  if (source === '15012894') {
    const parts = /^(\d{4}-\d\d-\d\d) ([가-힣0-9A-Za-z .,-]+)$/.exec(ref);
    return !!parts && validDate(parts[1]) && belongs(id,parts[2]) && !phone.test(parts[2]);
  }
  const parts = /^(\d{7}):(\d{4}-\d\d-\d\d):([가-힣0-9A-Za-z (),.-]+)$/.exec(ref);
  if (!parts || !validDate(parts[2])) return false;
  if (kind === 'tree') return /^[가-힣0-9]+(?:-[가-힣0-9]+)+$/.test(parts[3]);
  return !phone.test(parts[3]) && displayName(parts[3],kind) === name;
}

function journeyRecords() {
  const result = [];
  for (const [source, cities] of local) {
    for (const c of cities) for (const [name, type, lat, lon] of c.spots) {
      if (source === 'city' && type !== 'l' && type !== 'p') continue;
      result.push({name,lat,lon,source,kind:kinds.get(source),ref:c.id+'/'+name,address:c.id});
    }
  }
  return result;
}

const read = path => JSON.parse(readFileSync(path,'utf8'));
export function rawRecords(root='raw') {
  return [...files].flatMap(([path, sources]) => {
    const rows = read(join(root,path));
    if (!Array.isArray(rows) || !rows.length || rows.some(p=>!p || !sources.includes(p.source)))
      throw Error('Unexpected or empty tour extract: '+path);
    return rows;
  });
}

function sourceIndex(records) {
  const index = new Map();
  for (const p of records) {
    const key = p.source + '/' + p.ref;
    if (!index.has(key)) index.set(key, []);
    index.get(key).push(p);
  }
  return index;
}

const round = n => Number.isFinite(n) ? +n.toFixed(6) : NaN;
function verifySource(index, row, fail) {
  const [id,name,lat,lon,kind,source,ref] = row;
  const records = index.get(source+'/'+ref);
  if (!records) fail('unknown or stale source reference');
  // Park IDs can be reused. Require one matching source record across all
  // fields, including its own coordinates. Equivalent address aliases are OK.
  const district = records.filter(p => belongs(id,p.address));
  if (!district.length) fail('source district mismatch');
  const typed = district.filter(p=>p.kind === kind);
  if (!typed.length) fail('source kind mismatch');
  const named = typed.filter(p=>typeof p.name === 'string' && displayName(p.name,kind) === name);
  if (!named.length) fail('source name mismatch');
  if (!named.some(p=>round(p.lat) === lat && round(p.lon) === lon))
    fail('source coordinate mismatch');
}

// Pass no extracts for the checkout-only path. Passing an empty list is a
// real raw check and must never downgrade a missing cache to a valid audit.
export function auditRows(rows, {extracts, cities=CITY_DATA.cities}={}) {
  if (!Array.isArray(rows) || !rows.length) throw Error('No tour records');
  const cityById = new Map(cities.map(c=>[c.id,c]));
  const internal = sourceIndex(journeyRecords());
  const external = extracts === undefined ? null : sourceIndex(extracts);
  const refs = new Set(), names = new Set(), positions = new Set();
  let checked = 0;
  for (const [i,row] of rows.entries()) {
    // Diagnostics must never echo an untrusted address or contact field.
    const fail = msg => { throw Error('Tour row '+(i+1)+': '+msg); };
    if (!Array.isArray(row) || row.length !== 7) fail('expected seven fields');
    const [id,name,lat,lon,kind,source,ref] = row;
    const c = cityById.get(id);
    if (!c) fail('unknown city');
    if (typeof name !== 'string' || !/^[가-힣0-9A-Za-z ]{2,32}$/.test(name) ||
        name.trim() !== name || phone.test(name)) fail('unsafe stop name');
    if (!kinds.has(source) || kinds.get(source) !== kind) fail('invalid source or kind');
    if (!validRef(id,name,kind,source,ref)) fail('invalid source reference');
    if (round(lat)!==lat || round(lon)!==lon || !inside(c,lat,lon)) fail('invalid coordinates');
    const key = source+'/'+ref;
    if (refs.has(key)) fail('duplicate source reference');
    refs.add(key);
    const place = id+'/'+name.replaceAll(' ','').replace(c.name,'');
    if (names.has(place)) fail('duplicate stop name');
    names.add(place);
    const point = lat+','+lon;
    if (positions.has(point)) fail('duplicate site');
    positions.add(point);
    const index = local.has(source) ? internal : external;
    if (index) {
      verifySource(index,row,fail);
      checked++;
    }
  }
  return {rows:rows.length, cities:new Set(rows.map(r=>r[0])).size, checked};
}

export function auditDirectory({directory='data/journey/tours', rawRoot}={}) {
  const rows = readdirSync(directory).filter(f=>f.endsWith('.json')).sort().flatMap(file=>{
    const data = read(join(directory,file));
    if (!Array.isArray(data) || !data.length || data.some(row=>
      !Array.isArray(row) || typeof row[0] !== 'string' || row[0].split(' ')[0]+'.json' !== file))
      throw Error('Invalid tour region file: '+file);
    return data;
  });
  return auditRows(rows,{extracts:rawRoot === undefined ? undefined : rawRecords(rawRoot)});
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const args = process.argv.slice(2);
  if (args.some(arg=>arg!=='--check-raw')) throw Error('Usage: node scripts/tour-sources/audit.mjs [--check-raw]');
  const summary = auditDirectory({rawRoot:args.includes('--check-raw') ? 'raw' : undefined});
  console.log('Tour sources audited',summary);
}
