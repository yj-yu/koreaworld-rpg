#!/usr/bin/env node
// 서울 밖 실제 주차장: 행정안전부 전국주차장정보표준데이터(공공누리 제1유형)의 자리, 주차면수, 운영시간, 요금을 6 km 타일로 굽는다.
//   입력: raw/parking-standard/ (node scripts/fetch-parking-standard.mjs, iseohyun/transit 고정 커밋). 없으면 건너뜀(--check도 0으로 끝남)
//   실제 값: 주차장 점, 이름, 공영/민영, 노상/노외/부설, 유료/무료, 주차면수, 요일별 운영시간, 요금표. 원본에 없는 값은 비워 둔다.
//   추정: 주차장 안 차 자리(원본에 윤곽이 없음, scripts/parking-standard/layout.mjs), 한 곳에 32대까지.
//   뺌: 좌표 없는 행, 게임 지도 밖, 주차면수 없는 행, 되풀이된 행, 서울 청크 칸 안(서울은 자체 주차 자료를 씀).
// 출력: public/data/parking-std/p_{X}_{Z}.bin (형식: public/traffic-ext/parking-lots-tile.js), data/parking-standard/meta.json (출처, 사용 조건, 집계),
//   public/data/parked-tiles.json (타일 목록). 길가 주차 타일과 같은 주차 차량 풀이 그린다(메시, 그리기 추가 없음).
// 사용: node scripts/bake-parking-standard.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { seoulChunk } from './lib/korea-cells.mjs';
import { writeParkedTiles, parkedTilesIndex } from './lib/parked-tiles.mjs';
import { TILE, Q, encodeTile, flagsOf, tileErrors } from '../public/traffic-ext/parking-lots-tile.js';
import { ROOT, RAW, OUT, META, SHA, SOURCE, LICENSE } from './parking-standard/upstream.mjs';
import { readLots } from './parking-standard/parse.mjs';
import { layoutLot, CAP } from './parking-standard/layout.mjs';

const CHECK = process.argv.includes('--check');
if (!fs.existsSync(path.join(RAW, 'pin.json'))) { console.log('[bake-parking-standard] raw/parking-standard/ missing (node scripts/fetch-parking-standard.mjs), skipped'); process.exit(0); }
const { lots, dropped, rows, pin } = readLots();
if (pin.sha !== SHA) { console.error(`[bake-parking-standard] raw is ${pin.sha.slice(0, 7)}, the pin is ${SHA.slice(0, 7)}: fetch again`); process.exit(1); }

const tiles = new Map(), taken = new Map();
let seoul = 0, kept = 0, stalls = 0, bays = 0, noStall = 0;
for (const L of lots) {
  if (seoulChunk(Math.floor(L.x / 500), Math.floor(L.z / 500))) { seoul++; continue; }
  const X = Math.floor(L.x / TILE), Z = Math.floor(L.z / TILE), k = X + ',' + Z, t = tiles.get(k) || tiles.set(k, { X, Z, stalls: [], lots: [] }).get(k);
  // a stall the tile cannot hold (across its edge) is left out
  const S = layoutLot(L, taken).filter(([x, z]) => Math.floor(x / TILE) === X && Math.floor(z / TILE) === Z);
  for (const [x, z, yaw, kind] of S) t.stalls.push([Math.round((x - X * TILE) / Q), Math.round((z - Z * TILE) / Q), yaw, kind]);
  t.lots.push([Math.min(TILE * 10 - 1, Math.round((L.x - X * TILE) * 10)), Math.min(TILE * 10 - 1, Math.round((L.z - Z * TILE) * 10)), L.name, flagsOf(L), L.spots, S.length, L.hours, L.rate]);
  kept++; stalls += S.length; bays += L.spots; if (!S.length) noStall++;
}
const files = new Map();
for (const t of tiles.values()) {
  const b = Buffer.from(encodeTile(t.stalls, t.lots)), E = tileErrors(new DataView(b.buffer, b.byteOffset, b.byteLength));
  if (E.length) { console.error(`[bake-parking-standard] tile ${t.X},${t.Z}: ${E.slice(0, 5).join('; ')}`); process.exit(1); }
  files.set(`p_${t.X}_${t.Z}.bin`, b);
}
const meta = {
  source: SOURCE, license: LICENSE, home: 'https://www.data.go.kr/data/15012896/standard.do', upstream: `https://github.com/iseohyun/transit/tree/${SHA}/countries/kr/parking`,
  release: pin.dataDate, upstreamBuilt: pin.builtAt, tile: TILE, rows, lots: kept, bays, stalls, stallCap: CAP, lotsWithoutStalls: noStall,
  dropped: { ...dropped, 'inside Seoul chunk cells': seoul },
  estimated: 'stall positions and car kinds (the source has a point and a bay count per lot, no outline); position, name, category, bay count, hours and tariff are the source values',
};
const metaText = JSON.stringify(meta, null, 1) + '\n';

const have = fs.existsSync(OUT) ? fs.readdirSync(OUT) : [];
if (CHECK) {
  const diff = [...files].filter(([f, b]) => !have.includes(f) || !fs.readFileSync(path.join(OUT, f)).equals(b)).map(([f]) => f).concat(have.filter(f => !files.has(f)));
  const index = fs.readFileSync(path.join(ROOT, 'public/data/parked-tiles.json'), 'utf8') === parkedTilesIndex(path.join(ROOT, 'public/data'));
  if (!fs.existsSync(META) || fs.readFileSync(META, 'utf8') !== metaText) diff.push('data/parking-standard/meta.json');
  console.log(`[bake-parking-standard] --check: ${diff.length || !index ? `MISMATCH (${diff.length} files${index ? '' : ', parked-tiles.json'}${diff.length ? ': ' + diff.slice(0, 5).join(', ') : ''})` : 'same'}`);
  process.exit(diff.length || !index ? 1 : 0);
}
fs.mkdirSync(OUT, { recursive: true });
for (const f of have) if (!files.has(f)) fs.unlinkSync(path.join(OUT, f));
for (const [f, b] of files) fs.writeFileSync(path.join(OUT, f), b);
fs.mkdirSync(path.dirname(META), { recursive: true }); fs.writeFileSync(META, metaText);
writeParkedTiles(path.join(ROOT, 'public/data'));
const size = [...files.values()].reduce((s, b) => s + b.length, 0), big = Math.max(...[...files.values()].map(b => b.length));
console.log(`[bake-parking-standard] ${kept} lots (${bays} bays) in ${tiles.size} tiles, ${stalls} stalls laid out (${noStall} lots without free ground), ${(size / 1e6).toFixed(2)} MB, largest tile ${(big / 1e3).toFixed(1)} kB`);
console.log(`  dropped: ${Object.entries(meta.dropped).map(([k, v]) => `${k} ${v}`).join(', ')}`);
