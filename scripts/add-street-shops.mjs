// Additional public shop signs. © OpenStreetMap contributors, ODbL 1.0
// https://www.openstreetmap.org/copyright  Geofabrik South Korea 2026-12-19
// south-korea.osm.pbf SHA256 e9b02d34bc32b630b376d31db79497f076a26e643d40c32fa193b98b0b2b68b6
// OSM node, first edit (v1), floor clue, [x, z, estimated yaw, category, sign text].
// A floor clue may be a unit number. The date records a map edit. Trading
// status, opening hours, actual entrances and sign mounts are unknown.
//
// Screened within 200 m of street walks, then checked against nearby names,
// available walls and the budgets for both sign layouts. Only new nodes from
// 2026, one containing footprint and a commercial wall within 16 m. Yaw is
// borrowed from the nearest shop within 40 m, like add-overture-shops.mjs.
// After refreshing shops, run node scripts/add-street-shops.mjs --write
// and node tests/street-shops.mjs before rebuilding the worker tables.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-format.js';
import { inside } from './lib/shop-lobbies.mjs';

export const additions = {
  '2,0': [
    [13851760769, '2026-05-20', null, [1188.2, 45.1, -195, 0, '친앤노즈']],
    [13851760555, '2026-05-20', null, [1165.6, 61.1, 119, 0, '죠-지 서울']],
    [13851760551, '2026-05-20', null, [1155.4, 60.3, 119, 0, '대동옥']],
    [13851759659, '2026-05-20', null, [1207.4, 85.6, -308, 0, '수선화']],
  ],
  '2,7': [
    [13947202660, '2026-06-17', null, [1236, 3611.4, 163, 4, '필리즘']],
  ],
  '3,7': [
    [13947203025, '2026-06-17', null, [1543.5, 3567, 165, 4, '엠샵 왁싱&태닝&스킨']],
  ],
  '13,5': [
    [13946959515, '2026-06-17', null, [6876.3, 2737.8, 125, 0, '건너집']],
    [13946958722, '2026-06-17', null, [6957.3, 2611.2, -189, 0, '룡룡버거 하우스']],
    [13946959120, '2026-06-17', null, [6837.1, 2603.7, -37, 0, '도그아웃 성수']],
    [13946956999, '2026-06-17', null, [6780, 2662.9, 278, 0, '초이다이닝']],
    [13946959281, '2026-06-17', null, [6840.8, 2592.7, 277, 0, '쎄비 하우스']],
    [13947202882, '2026-06-17', null, [6565.7, 2592.7, 279, 4, '끌리메']],
    [13946959429, '2026-06-17', null, [6673.3, 2561.1, 123, 0, '멘야포모']],
    [13946959077, '2026-06-17', null, [6703.6, 2550.9, 121, 0, '희희 더블해피니스']],
  ],
  '13,4': [
    [13946958791, '2026-06-17', null, [6634.3, 2430.7, -193, 0, '무화화']],
  ],
  '-5,18': [
    [13805367405, '2026-05-07', 2, [-2099.4, 9435.1, 262, 4, '연 피부관리']],
    [13805338933, '2026-05-07', 2, [-2169.2, 9447.9, 103, 4, '네일 쇼잉']],
    [13851218523, '2026-05-20', null, [-2074.8, 9495.9, 191, 4, '네일아티산']],
  ],
  '-5,19': [
    [13805367518, '2026-05-07', 2, [-2217.8, 9646.4, 144, 4, '쿠앤키헤어']],
  ],
};

const path = file => new URL('../public/chunks/' + file, import.meta.url);
const read = file => JSON.parse(fs.readFileSync(path(file)));
const nameKey = name => name.normalize('NFKC').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
// Short initials often appear in Korean in the store register and in
// Latin letters on a map. Use the reading only to reject a possible
// duplicate. Never rewrite the sign, move a shop or merge two records.
const letters = '에이 비 씨 디 이 에프 지 에이치 아이 제이 케이 엘 엠 엔 오 피 큐 알 에스 티 유 브이 더블유 엑스 와이 제트'.split(' ');
const reading = s => s.replace(/[a-z]+/g, word => word.length > 3 ? word :
  word.replace(/[a-z]/g, c => letters[c.charCodeAt(0) - 97]));
const overlaps = (a, b) => a.includes(b) || b.includes(a);

export function similarName(a, b) {
  const left = nameKey(a), right = nameKey(b);
  return !!left && !!right && (overlaps(left, right) || overlaps(reading(left), reading(right)));
}

// Keep the old order. Wall allocation and the compact sign mounts depend on it.
export function topUp(key, rows, map) {
  const { tx, tz, file } = map.chunks[key], result = rows.slice(), nearby = [];
  const { buildings } = decodeChunk(new Uint8Array(fs.readFileSync(path(file))).buffer);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const adjacent = map.chunks[[tx + dx, tz + dz]];
    if ((dx || dz) && adjacent?.sFile) nearby.push(...read(adjacent.sFile));
  }
  for (const [node, , , row] of additions[key]) {
    const [x, z, , , name] = row;
    const duplicate = ([a, b, , , label]) => Math.hypot(x - a, z - b) <= 180 && similarName(name, label);
    if (result.some(duplicate) || nearby.some(duplicate)) continue;
    assert.ok(result.length < 1200, key + ' sign limit');
    assert.equal(buildings.filter(b => inside(x, z, b.pts)).length, 1, 'ambiguous footprint at OSM node ' + node);
    result.push(row);
  }
  return result;
}

if (process.argv.includes('--write') && process.argv[1] === fileURLToPath(import.meta.url)) {
  const map = read('manifest.json'), changes = [];
  for (const key of Object.keys(additions)) {
    const c = map.chunks[key], old = read(c.sFile), next = topUp(key, old, map);
    assert.equal(c.s, old.length, 'stale count for ' + c.sFile);
    if (next.length > c.s) {
      changes.push([c.sFile, next]);
      map.stats.signs += next.length - c.s;
      c.s = next.length;
    }
  }
  if (changes.length) {
    for (const [file, value] of [...changes, ['manifest.json', map]]) fs.writeFileSync(path(file), JSON.stringify(value));
  }
}
