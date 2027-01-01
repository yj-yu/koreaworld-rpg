// 서울 실제 대중교통 시설 점 테이블 (Overture Maps base/infrastructure, ODbL) → public/data/seoul-transit-points.bin (STPT v1)
// 입력: raw/overture/transit.json (python3 scripts/fetch-overture-transit.py)
// 서울 25개 자치구 경계 안쪽만 남기고, 같은 종류,이름의 2 m 이내 중복 점을 합친다.
// 형식 (리틀엔디언, 구조체 배열 분리로 gzip 효율 확보):
//   헤더 16B: 'STPT', version=1 (u16), stepMm (u16), count (u32), namesBytes (u32)
//   Int16 xs[count], Int16 zs[count] (stepMm 단위, 월드 좌표), Uint8 kind[count], (패딩 짝수), Uint16 nameIdx[count]
//   이름 테이블 UTF-8, '\n' 구분 (nameIdx 0 = 이름 없음)
// kind: 0 버스정류장, 1 공공자전거 대여소(따릉이), 2 지하철역, 3 철도역
// 사용: node scripts/build-seoul-transit-points.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { detectSeoulDistrictStrict, setSeoulDistrictBoundaries } from '../src/districts.js';
import './lib/world-static.mjs';

export const KINDS = { bus_stop: 0, bicycle_rental: 1, subway_station: 2, railway_station: 3 };
const STEP_MM = 700;
const ROOT = process.cwd();
const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'raw/overture/transit.json'), 'utf8'));
setSeoulDistrictBoundaries(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-district-boundaries.json'), 'utf8')));
const { origin } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const toX = lon => (lon - origin.lon) * origin.kx, toZ = lat => -(lat - origin.lat) * origin.kz;
const lim = 32767 * STEP_MM / 1000;

const pts = [], seen = new Map(), stats = {};
for (const r of src.rows) {
  const kind = KINDS[r.class];
  if (kind === undefined || !detectSeoulDistrictStrict(r.lat, r.lon)) continue;
  const x = toX(r.lon), z = toZ(r.lat);
  if (Math.abs(x) > lim || Math.abs(z) > lim) continue;
  const name = (r.name || '').replace(/\s+/g, ' ').trim();
  const k = `${kind}|${name}|${Math.round(x / 2)}|${Math.round(z / 2)}`;
  if (seen.has(k)) continue;
  seen.set(k, 1);
  pts.push({ kind, x, z, name });
  stats[r.class] = (stats[r.class] || 0) + 1;
}
// 공간 순서(청크 행 우선)로 정렬해 델타가 작아지게 한다
pts.sort((a, b) => a.kind - b.kind || Math.floor(a.z / 500) - Math.floor(b.z / 500) || a.x - b.x);
const names = [''], nameIx = new Map([['', 0]]);
for (const p of pts) if (!nameIx.has(p.name)) { nameIx.set(p.name, names.length); names.push(p.name); }
if (names.length > 65535) throw new Error('too many names');
const n = pts.length, nameBuf = Buffer.from(names.join('\n'), 'utf8');
const pad = n & 1;
const buf = Buffer.alloc(16 + n * 4 + n + pad + n * 2 + nameBuf.length);
buf.write('STPT', 0, 'ascii');
buf.writeUInt16LE(1, 4); buf.writeUInt16LE(STEP_MM, 6); buf.writeUInt32LE(n, 8); buf.writeUInt32LE(nameBuf.length, 12);
let o = 16;
const q = v => Math.round(v * 1000 / STEP_MM);
for (const p of pts) { buf.writeInt16LE(q(p.x), o); o += 2; }
for (const p of pts) { buf.writeInt16LE(q(p.z), o); o += 2; }
for (const p of pts) buf.writeUInt8(p.kind, o++);
o += pad;
for (const p of pts) { buf.writeUInt16LE(nameIx.get(p.name), o); o += 2; }
nameBuf.copy(buf, o);
const out = path.join(ROOT, 'public/data/seoul-transit-points.bin');
fs.writeFileSync(out, buf);
console.log(`[transit-points] ${n} points (Overture ${src.release}), names ${names.length - 1}, ${buf.length} B, gzip ${zlib.gzipSync(buf, { level: 9 }).length} B`, stats);
