#!/usr/bin/env node
// 지방 응급 출동 거점(추정, estimated): 소방서(구급차,소방차)와 응급 병원(구급차). 런타임 public/traffic-ext/emergency.js가 플레이어 근처 거점에서
// 이따금 경광등을 켠 출동을 내보낸다(src/traffic/index.js 기존 ambulance, firetruck 차, 새 차종 없음).
//   소방서: raw/osm/emergency-korea.json(node scripts/fetch-osm-emergency.mjs, OSM amenity=fire_station, ODbL)
//   병원: 같은 파일의 amenity=hospital 중 emergency=yes, 그리고 public/korea m_ 타일 간판 이름(OSM via Overture, ODbL)이 대학병원, 의료원,
//     종합병원, 적십자,보훈,성모,기독병원 등으로 끝나는 점(동물,한방,치과,요양 뺌). 실제 응급실 지정 자료가 아니라 이름에 따른 추정이다.
//   남한 안만, 서울 청크 안은 뺀다(서울은 public/carjack 출동 임무가 data/seoul-emergency.json을 따로 씀). 같은 종류 150 m 안 중복은 하나.
// 출력: public/data/emergency-kr.bin: 'EMKR' u32 + count u32 + count x (f32 x, f32 z (m, 월드 좌표), u8 종류 1 소방서 2 병원)
// 사용: node scripts/bake-regional-emergency.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { xz, korea, seoulChunk } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/emergency-korea.json'), OUT = path.join(ROOT, 'public/data/emergency-kr.bin');
const CHECK = process.argv.includes('--check');
const st = { osmFire: 0, osmHosp: 0, signHosp: 0, outside: 0, seoul: 0, dup: 0, fire: 0, hosp: 0 };
const inSeoul = (x, z) => seoulChunk(Math.floor(x / 500), Math.floor(z / 500));
const pts = [];
const add = (k, x, z, lo, la) => { if (!korea(lo, la)) return st.outside++; if (inSeoul(x, z)) return st.seoul++; pts.push([k, x, z]); };
if (!fs.existsSync(RAW)) { console.error('[emergency-kr] raw/osm/emergency-korea.json missing: run node scripts/fetch-osm-emergency.mjs'); process.exit(CHECK ? 0 : 1); }
for (const [k, la, lo, em] of JSON.parse(fs.readFileSync(RAW, 'utf8')).elements) {
  if (k === 'f') { st.osmFire++; add(1, ...xz(lo, la), lo, la); } else if (em > 0) { st.osmHosp++; add(2, ...xz(lo, la), lo, la); }
}
// 간판 이름의 큰 병원(scripts/bake-fuel-stations.mjs와 같은 m_ 타일 읽기)
const BIG = /(대학교병원|대학병원|의료원|종합병원|적십자병원|보훈병원|성모병원|기독병원|백병원|응급의료센터)$/, NOT = /동물|한방|치과|요양|재활|한의|정신|아동|여성|산부인과|안과|피부/;
for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^m_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const [, GX, GZ] = f.match(/^m_(-?\d+)_(-?\d+)/).map(Number), m = zlib.inflateRawSync(fs.readFileSync(path.join(ROOT, 'public/korea', f)));
  for (let sl = 0; sl < 1024; sl++) {
    const o0 = m.readUInt32LE(4 + sl * 4), o1 = m.readUInt32LE(8 + sl * 4); if (o1 <= o0 + 2) continue;
    const tx = GX * 32 + (sl & 31), tz = GZ * 32 + (sl >> 5); let o = o0; const nb = m.readUInt16LE(o); o += 2;
    for (let k = 0; k < nb; k++) { const nv = m.readUInt16LE(o) & 15; o += 4 + (nv ? nv * 4 : 6); }
    for (let k = 0, ns = o < o1 ? m[o++] : 0; k < ns && o + 6 <= o1; k++) {
      const x = tx * 500 - 250 + m.readUInt16LE(o) / 64, z = tz * 500 - 250 + m.readUInt16LE(o + 2) / 64, nm = m.subarray(o + 6, o + 6 + m[o + 5]).toString('utf8'); o += 6 + m[o + 5];
      if (BIG.test(nm) && !NOT.test(nm)) { st.signHosp++; const lo = x / 88237.38064104556 + 126.978, la = 37.5665 - z / 110950; add(2, x, z, lo, la); }
    }
  }
}
// 같은 종류 150 m 안 하나(소방서 먼저, 먼저 나온 것)
const out = [], grid = new Map();
for (const p of pts.sort((a, b) => a[0] - b[0])) {
  const gx = Math.floor(p[1] / 150), gz = Math.floor(p[2] / 150); let dup = false;
  for (let a = -1; a <= 1 && !dup; a++) for (let b = -1; b <= 1 && !dup; b++) for (const q of grid.get((gx + a) + ',' + (gz + b)) || []) if (q[0] === p[0] && Math.hypot(q[1] - p[1], q[2] - p[2]) < 150) { dup = true; break; }
  if (dup) { st.dup++; continue; }
  (grid.get(gx + ',' + gz) || grid.set(gx + ',' + gz, []).get(gx + ',' + gz)).push(p); out.push(p); st[p[0] === 1 ? 'fire' : 'hosp']++;
}
const buf = Buffer.alloc(8 + out.length * 9);
buf.write('EMKR', 0, 'latin1'); buf.writeUInt32LE(out.length, 4);
out.forEach(([k, x, z], i) => { const o = 8 + i * 9; buf.writeFloatLE(x, o); buf.writeFloatLE(z, o + 4); buf.writeUInt8(k, o + 8); });
if (CHECK) {
  const same = fs.existsSync(OUT) && Buffer.compare(fs.readFileSync(OUT), buf) === 0;
  console.log(`[emergency-kr] --check: ${st.fire} fire stations, ${st.hosp} hospitals, ${same ? 'same' : 'DIFFERENT'}`); process.exit(same ? 0 : 1);
}
fs.writeFileSync(OUT, buf);
console.log(`[emergency-kr] ${JSON.stringify(st)} -> public/data/emergency-kr.bin ${buf.length} B`);
