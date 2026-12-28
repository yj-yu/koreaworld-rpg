// County of the centre of every 240 m farm block, from the SGIS polygons
// already used for regional search. The browser never receives the polygons.
// Run after bake-farm-regions.mjs: node scripts/bake-farm-districts.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';
import { loadAreas } from './regional-services/areas.mjs';
import { toXZ } from './bake-farm-regions.mjs';
import { farmRegistryKey } from '../public/nature/farm-districts.js';

const root = new URL('../', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const output = new URL('public/data/nature/farm-districts.bin', root);
const province = new Map(Object.entries({
  서울특별시: '서울', 부산광역시: '부산', 대구광역시: '대구', 인천광역시: '인천',
  전남광주통합특별시: '전남광주', 대전광역시: '대전', 울산광역시: '울산',
  세종특별자치시: '세종', 경기도: '경기', 강원특별자치도: '강원',
  충청북도: '충북', 충청남도: '충남', 전북특별자치도: '전북',
  경상북도: '경북', 경상남도: '경남',
}));

// Use province and municipality together. Administrative subdivisions of
// Cheongju, Suwon, etc. share their parent city's profile.
export function countyCodes(areaNames, records, data) {
  const rows = records.filter(([, sido]) => sido !== '제주특별자치도');
  if (rows.length !== data.names.length || rows.length > 255 ||
      data.at.length !== rows.length * data.cols.length) throw Error('Unexpected farm registry size');
  const codes = new Map();
  for (const [i, [name, sido, , , , , point]] of rows.entries()) {
    const key = province.get(sido) + ' ' + name;
    if (!province.has(sido) || codes.has(key)) throw Error('Unknown or duplicate county ' + key);
    const [x, z] = toXZ(...point).map(Math.round);
    const start = i * data.cols.length;
    if (data.names[i] !== name || data.at[start] !== x || data.at[start + 1] !== z)
      throw Error('Stale farmland.json at ' + key + '. Run node scripts/bake-farm-regions.mjs');
    codes.set(key, i + 1);
  }
  return Uint8Array.from(areaNames, label => {
    if (!label || label.startsWith('제주 ')) return 0;
    const key = label === '세종시' ? '세종 세종특별자치시' : label.split(' ').slice(0, 2).join(' ');
    if (!codes.has(key)) throw Error('No farm profile for ' + label);
    return codes.get(key);
  });
}

// Whole-cell envelope around the mainland atlas including offshore islands.
// Jeju has a separate field renderer. Zero also covers ocean and shared edges.
const grid = { x0: -920, z0: -520, width: 2760, height: 2340, cell: 240 };

// FRG1, little endian. The byte offsets bound each row, including empty
// rows. A run stores its exclusive end column and one-based profile code.
// Trailing zeroes are implicit so offshore rows take just an offset each.
export function encodeRows(layout, data, lookup) {
  const { x0, z0, width, height, cell } = layout;
  const start = 20 + (height + 1) * 4;
  const header = Buffer.alloc(start);
  header.write('FRG1');
  header.writeInt16LE(x0, 4);
  header.writeInt16LE(z0, 6);
  header.writeUInt16LE(width, 8);
  header.writeUInt16LE(height, 10);
  header.writeUInt16LE(cell, 12);
  header.writeUInt16LE(data.names.length, 14);
  header.writeUInt32LE(farmRegistryKey(data), 16);
  const runs = [];
  const emit = (end, code) => runs.push(end & 255, end >>> 8, code);
  for (let row = 0; row < height; row++) {
    header.writeUInt32LE(start + runs.length, 20 + row * 4);
    const z = (z0 + row + .5) * cell;
    let previous = 0;
    for (let col = 0; col < width; col++) {
      const code = lookup((x0 + col + .5) * cell, z);
      if (code === previous) continue;
      if (!Number.isInteger(code) || code < 0 || code > data.names.length)
        throw Error('Invalid county at ' + col + ',' + row);
      if (col) emit(col, previous);
      previous = code;
    }
    if (previous) emit(width, previous);
  }
  header.writeUInt32LE(start + runs.length, 20 + height * 4);
  return Buffer.concat([header, Buffer.from(runs)]);
}

export function bakeDistricts() {
  const areas = loadAreas();
  const data = json('public/data/nature/farmland.json');
  const codes = countyCodes(areas.names, json('data/gov/korea-sigungu-2025.json').rows, data);
  return encodeRows(grid, data, (x, z) => codes[areas.at(x, z)]);
}

if (import.meta.main) {
  const bytes = bakeDistricts();
  const compressed = deflateSync(bytes, { level: 9 });
  if (process.argv.includes('--check')) {
    // Compare decompressed content across zlib versions.
    if (!inflateSync(readFileSync(output)).equals(bytes)) throw Error('Run node scripts/bake-farm-districts.mjs');
  } else writeFileSync(output, compressed);
  console.log('Farm districts:', bytes.length, 'bytes,', compressed.length, 'deflated');
}
