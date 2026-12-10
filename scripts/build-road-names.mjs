// 실제 도로명 표지판 데이터 빌더 (OpenStreetMap, ODbL)
// - 입력: Overpass API JSON (way + tags + geom). 없으면 --fetch 로 직접 내려받습니다.
// - 출력: public/data/road-names.bin (RNM2: 이름표 JSON + Int16 미터 폴리라인)
// - 교차로 신호등 도로명판은 런타임에 "팔(arm) 방향과 나란한, 가장 가까운 실제 도로"의 이름을 고릅니다.
// - 영문은 OSM name:en 을 쓰고, 없으면 국어의 로마자 표기법 + 도로명 표기 규칙(-daero, -ro, -gil)으로 변환합니다.
// 사용: node scripts/build-road-names.mjs --osm=path/to/seoul-roads-osm.json
//       node scripts/build-road-names.mjs --fetch   (overpass-api.de 접근 가능 환경)
import fs from 'node:fs';
import path from 'node:path';
import { romanizeRoadName } from '../src/road-name-roman.js';

const ROOT = process.cwd();
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const OUT = path.join(ROOT, 'public/data/road-names.bin');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const O = manifest.origin;
const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];

// 서울 + 맞닿은 수도권(광명,과천,성남,구리,고양,부천 경계부)
const BBOX = [37.40, 126.75, 37.72, 127.20];
const HW = 'motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|motorway_link|trunk_link|primary_link|secondary_link';
const QUERY = `[out:json][timeout:600];way["highway"~"^(${HW})$"]["name"](${BBOX.join(',')});out tags geom;`;

async function loadOsm() {
  const p = arg('osm');
  if (p) return JSON.parse(fs.readFileSync(p, 'utf8'));
  if (!process.argv.includes('--fetch')) throw new Error('--osm=<overpass json> 또는 --fetch 가 필요합니다');
  const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: QUERY }) });
  if (!r.ok) throw new Error(`overpass ${r.status}`);
  return r.json();
}

const CLS = { motorway: 0, trunk: 0, motorway_link: 1, trunk_link: 1, primary: 1, primary_link: 2, secondary: 2, secondary_link: 3, tertiary: 3, unclassified: 4, residential: 4, living_street: 5 };

// 도로명 정리: 괄호, 구간 표기 제거. 고속도로/도시고속도로도 그대로 사용(실제 표지판 표기)
const cleanKo = s => String(s || '').replace(/\u00B7/g, ',').replace(/\([^)]*\)/g, '').split(';')[0].trim();
const cleanEn = s => String(s || '').replace(/\u00B7/g, ',').split(';')[0].trim();

function rdp(P, eps) {
  const n = P.length >> 1;
  if (n <= 2) return P;
  const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  const st = [[0, n - 1]];
  while (st.length) {
    const [a, b] = st.pop();
    const ax = P[a * 2], az = P[a * 2 + 1], bx = P[b * 2], bz = P[b * 2 + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
    let md = 0, mi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((P[i * 2] - ax) * dz - (P[i * 2 + 1] - az) * dx) / L;
      if (d > md) { md = d; mi = i; }
    }
    if (md > eps && mi > 0) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(P[i * 2], P[i * 2 + 1]);
  return out;
}

const osm = await loadOsm();
const names = [], nameIdx = new Map(), ways = [];
let skipped = 0;
for (const el of osm.elements || []) {
  if (el.type !== 'way' || !el.geometry?.length || !el.tags?.name) continue;
  const ko = cleanKo(el.tags.name);
  if (!/[가-힣]/.test(ko) || ko.length > 16) { skipped++; continue; }
  const cls = CLS[el.tags.highway] ?? 5;
  let id = nameIdx.get(ko);
  if (id === undefined) {
    const enRaw = cleanEn(el.tags['name:en']);
    const en = enRaw && /^[\x20-\x7e]+$/.test(enRaw) && enRaw.length <= 32 ? enRaw : romanizeRoadName(ko);
    nameIdx.set(ko, id = names.length);
    names.push([ko, en, cls, enRaw ? 1 : 0]);
  } else if (cls < names[id][2]) names[id][2] = cls;
  const P = [];
  for (const g of el.geometry) { const [x, z] = toXZ(g.lat, g.lon); P.push(Math.round(x), Math.round(z)); }
  const S = rdp(P, 3);
  if (S.length >= 4 && S.every(v => v >= -32767 && v <= 32767)) ways.push([id, S]);
}
if (!ways.length) throw new Error('도로명 way 0건');

// 이진 레이아웃: "RNM2" | u32 jsonLen | json | pad4 | u32 wayCount | per way: u16 nameIdx, u16 nPts, u16 base(10m, 0xFFFF=번호 없음), u16 0, i16[nPts*2]
const json = Buffer.from(JSON.stringify({ v: 1, src: 'OpenStreetMap contributors (ODbL)', bbox: BBOX, names }), 'utf8');
const head = 8 + json.length, pad = (4 - (head % 4)) % 4;
let bytes = head + pad + 4;
for (const [, S] of ways) bytes += 8 + S.length * 2;
const buf = Buffer.alloc(bytes);
buf.write('RNM2', 0, 'ascii'); buf.writeUInt32LE(json.length, 4); json.copy(buf, 8);
let o = head + pad;
buf.writeUInt32LE(ways.length, o); o += 4;
for (const [id, S] of ways) {
  buf.writeUInt16LE(id, o); buf.writeUInt16LE(S.length >> 1, o + 2); buf.writeUInt16LE(0xffff, o + 4); buf.writeUInt16LE(0, o + 6); o += 8;
  for (const v of S) { buf.writeInt16LE(v, o); o += 2; }
}
fs.writeFileSync(OUT, buf);
const withEn = names.filter(n => n[3]).length;
console.log(`[road-names] ${names.length} names (${withEn} OSM name:en, ${names.length - withEn} romanized), ${ways.length} ways, ${(bytes / 1024).toFixed(0)} KB, skipped ${skipped}`);
