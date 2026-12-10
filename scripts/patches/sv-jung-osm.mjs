// [SV-JUNG] 중구 명동, 을지로3가, 서울역 앞 세종대로에서 청크에 통째로 빠진 기존 건물 20동을 OSM 외곽으로 청크 끝에 덧붙인다.
// 근거: OpenStreetMap(ODbL) 건물 way의 외곽, height, building:levels (scripts/patches/data/sv-jung-osm-buildings.json, 2026-12-10 OSM API 0.6 bbox 3곳).
//   대상은 height 또는 building:levels 태그가 있고 1 m 격자 표본의 90% 이상이 어떤 게임 건물에도 덮이지 않은 150㎡ 이상 건물(명동대성당은 히어로 GLB라 제외, 기존 작은 건물과 중심이 겹치는 현대해상과 osm 770860566은 제외).
//   높이: height 태그가 있으면 그 값, 없으면 building:levels × 3.5 m (build-seoul-25gu.mjs와 같은 규칙, `estimated`).
// 기존 건물 순서(인덱스)는 건드리지 않고 각 청크 건물 목록 끝에만 붙이므로 굽기 데이터와 지붕 배정이 그대로다. manifest의 b, bytes, maxH도 맞춘다.
// 이미 붙어 있으면(같은 외곽이 이미 있음) 아무것도 쓰지 않고 실패(exit 1). 사용: node scripts/patches/sv-jung-osm.mjs [--dry]
import fs from 'node:fs';
import { decodeChunk, encodeChunk, packRoofFlags } from '../../src/chunk-format.js';

const DRY = process.argv.includes('--dry');
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const toX = lon => (lon - O.lon) * O.kx, toZ = lat => (O.lat - lat) * O.kz;
const rows = JSON.parse(fs.readFileSync(new URL('./data/sv-jung-osm-buildings.json', import.meta.url), 'utf8'));
const kindOf = s => /apart|residential_multi|condo|dorm/.test(s) ? 1 : /house|detached|residential|terrace|villa/.test(s) ? 2
  : /school|university|college|kindergarten|education/.test(s) ? 4 : /church|temple|cathedral|mosque|religious|shrine/.test(s) ? 5
    : /industrial|warehouse|manufactur|factory/.test(s) ? 6 : /civic|government|public|hospital|train_station|transportation/.test(s) ? 7 : 3;
const MAN = 'public/chunks/manifest.json';
const manifest = JSON.parse(fs.readFileSync(MAN, 'utf8'));
const add = new Map();
for (const r of rows) {
  const pts = [];
  for (let i = 0; i < r.ll.length; i += 2) pts.push(Math.round(toX(r.ll[i + 1]) * 10) / 10, Math.round(toZ(r.ll[i]) * 10) / 10);
  let a2 = 0, cx = 0, cz = 0;
  for (let i = 0, n = pts.length / 2, j = n - 1; i < n; j = i++) { const c = pts[j * 2] * pts[i * 2 + 1] - pts[i * 2] * pts[j * 2 + 1]; a2 += c; cx += (pts[j * 2] + pts[i * 2]) * c; cz += (pts[j * 2 + 1] + pts[i * 2 + 1]) * c; }
  cx /= 3 * a2; cz /= 3 * a2;
  if (a2 < 0) for (let i = 0, j = pts.length - 2; i < j; i += 2, j -= 2) { [pts[i], pts[j]] = [pts[j], pts[i]]; [pts[i + 1], pts[j + 1]] = [pts[j + 1], pts[i + 1]]; } // 기존 청크 대다수와 같은 감김(부호 면적 양수)
  const h = r.height ?? r.levels * 3.5;
  const k = kindOf(r.building);
  const key = `${Math.floor(cx / 500)}_${Math.floor(cz / 500)}`;
  if (!add.has(key)) add.set(key, []);
  add.get(key).push({ h, k, flags: packRoofFlags(0, h >= 30 ? 14 : 13), pts, osm: r.osm, name: r.name });
}
let total = 0;
for (const [key, list] of add) {
  const [tx, tz] = key.split('_').map(Number);
  const file = `public/chunks/c_${key}.bin`;
  const b = fs.readFileSync(file);
  const c = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  for (const nb of list) {
    const dup = c.buildings.some(o => o.pts.length === nb.pts.length && Math.abs(o.pts[0] - nb.pts[0]) < 0.2 && Math.abs(o.pts[1] - nb.pts[1]) < 0.2);
    if (dup) { console.error(`sv-jung-osm: 이미 적용됨 (osm ${nb.osm}, c_${key})`); process.exit(1); }
  }
  const buildings = [...c.buildings, ...list.map(({ h, k, flags, pts }) => ({ h, k, flags, pts }))];
  const buf = Buffer.from(encodeChunk(tx, tz, buildings, c.roads));
  const chk = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  if (chk.buildings.length !== buildings.length || chk.roads.length !== c.roads.length) { console.error('sv-jung-osm: 재인코딩 검증 실패', key); process.exit(1); }
  const m = manifest.chunks[`${tx},${tz}`];
  if (!m || m.b !== c.buildings.length) { console.error(`sv-jung-osm: manifest ${tx},${tz} 건물 수 불일치`); process.exit(1); }
  console.log(`c_${key}: +${list.length} (${list.map(x => `${x.name || 'osm ' + x.osm} ${x.h.toFixed(1)}m`).join(', ')})`);
  total += list.length;
  if (DRY) continue;
  fs.writeFileSync(file, buf);
  m.b = buildings.length; m.bytes = buf.length; m.maxH = Math.max(m.maxH, Math.ceil(Math.max(...list.map(x => x.h))));
}
if (!DRY) fs.writeFileSync(MAN, JSON.stringify(manifest));
console.log(`sv-jung-osm: ${DRY ? '(dry) ' : ''}건물 ${total}동, 청크 ${add.size}개`);
