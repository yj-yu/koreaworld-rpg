// 실제 도로명 표지판 데이터 빌더 (행정안전부 도로명주소 전자지도 TL_SPRD_MANAGE, 공공누리)
// - 서울특별시.zip(도로명주소 전자지도)의 도로구간(RN 도로명, ENG_RN 영문 도로명, ROA_CLS_SE 대로/로/길)
// - 도로구간 선형은 기점 -> 종점 순서라 기초번호(기점에서 10m마다 1씩, 왼쪽 홀수/오른쪽 짝수)를 런타임에 계산할 수 있습니다.
// - 출력: public/data/road-names.bin (RNM2, scripts/build-road-names.mjs 와 같은 형식)
// 다음 단계: node scripts/tile-road-names.mjs (2km 타일로 나눠 public/data/road-names/ 에 씀)
// 사용: node scripts/build-road-names-juso.mjs --zip=서울특별시.zip  또는  --dir=<TL_SPRD_MANAGE.shp/.dbf 가 있는 폴더>
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { romanizeRoadName } from '../src/road-name-roman.js';

const ROOT = process.cwd();
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const OUT = path.join(ROOT, 'public/data/road-names.bin');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const O = manifest.origin;
const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];

// EPSG:5179 (GRS80 UTM-K) -> WGS84
const A = 6378137, F = 1 / 298.257222101, E2 = 2 * F - F * F, EP2 = E2 / (1 - E2), E1 = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2));
const C0 = 1 - E2 / 4 - 3 * E2 * E2 / 64 - 5 * E2 ** 3 / 256, C2 = 3 * E2 / 8 + 3 * E2 * E2 / 32 + 45 * E2 ** 3 / 1024, C4 = 15 * E2 * E2 / 256 + 45 * E2 ** 3 / 1024, C6 = 35 * E2 ** 3 / 3072;
const arc = p => A * (C0 * p - C2 * Math.sin(2 * p) + C4 * Math.sin(4 * p) - C6 * Math.sin(6 * p));
const L0 = 127.5 * Math.PI / 180, M0 = arc(38 * Math.PI / 180), K0 = 0.9996;
function utmk(x, y) {
  const mu = (M0 + (y - 2000000) / K0) / (A * C0);
  const p1 = mu + (3 * E1 / 2 - 27 * E1 ** 3 / 32) * Math.sin(2 * mu) + (21 * E1 * E1 / 16 - 55 * E1 ** 4 / 32) * Math.sin(4 * mu) + (151 * E1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * E1 ** 4 / 512) * Math.sin(8 * mu);
  const s = Math.sin(p1), c = Math.cos(p1), t = Math.tan(p1), dn = 1 - E2 * s * s, N = A / Math.sqrt(dn), T = t * t, C = EP2 * c * c, R = A * (1 - E2) / (dn * Math.sqrt(dn)), D = (x - 1000000) / (N * K0);
  const lat = p1 - (N * t / R) * (D * D / 2 - (5 + 3 * T + 10 * C - 4 * C * C - 9 * EP2) * D ** 4 / 24 + (61 + 90 * T + 298 * C + 45 * T * T - 252 * EP2 - 3 * C * C) * D ** 6 / 720);
  const lon = L0 + (D - (1 + 2 * T + C) * D ** 3 / 6 + (5 - 2 * C + 28 * T - 3 * C * C + 8 * EP2 + 24 * T * T) * D ** 5 / 120) / c;
  return toXZ(lat * 180 / Math.PI, lon * 180 / Math.PI);
}

function findShp(dir) {
  const out = [];
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/^TL_SPRD_MANAGE\.shp$/i.test(e.name)) out.push(p); } };
  walk(dir);
  return out;
}

let dir = arg('dir');
if (!dir) {
  const zip = arg('zip');
  if (!zip) throw new Error('--zip=<서울특별시.zip> 또는 --dir=<폴더> 필요');
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'juso-'));
  try { execFileSync('unzip', ['-qo', zip, '*TL_SPRD_MANAGE*', '-d', dir]); }
  catch { execFileSync('tar', ['-xf', zip, '-C', dir]); } // Windows 10+ tar 는 zip 도 풉니다
  // 시군구별 압축이 한 번 더 들어 있는 배포본 대응
  for (const z of (function ls(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? ls(path.join(d, e.name)) : /\.zip$/i.test(e.name) ? [path.join(d, e.name)] : []); })(dir)) {
    try { execFileSync('tar', ['-xf', z, '-C', path.dirname(z)]); } catch { execFileSync('unzip', ['-qo', z, '-d', path.dirname(z)]); }
  }
}
const shps = findShp(dir);
if (!shps.length) throw new Error(`TL_SPRD_MANAGE.shp 없음: ${dir}`);

const dec = new TextDecoder(arg('enc') || 'euc-kr');
function dbfHeader(b) {
  const hdr = b.readUInt16LE(8), rec = b.readUInt16LE(10), fields = {};
  let off = 1;
  for (let p = 32; p < hdr && b[p] !== 0x0d; p += 32) {
    let e = p; while (e < p + 11 && b[e]) e++;
    fields[b.subarray(p, e).toString('ascii').toUpperCase()] = { off, len: b[p + 16] };
    off += b[p + 16];
  }
  return { n: b.readUInt32LE(4), hdr, rec, fields };
}
const str = (b, r, f) => f ? dec.decode(b.subarray(r + f.off, r + f.off + f.len)).replace(/[\0\s]+$/, '').trim() : '';

const names = [], nameIdx = new Map(), ways = [];
let recs = 0, withEn = 0;
function rdp(P, eps) {
  const n = P.length >> 1; if (n <= 2) return P;
  const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  const st = [[0, n - 1]];
  while (st.length) {
    const [a, b] = st.pop(), ax = P[a * 2], az = P[a * 2 + 1], dx = P[b * 2] - ax, dz = P[b * 2 + 1] - az, L = Math.hypot(dx, dz) || 1;
    let md = 0, mi = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((P[i * 2] - ax) * dz - (P[i * 2 + 1] - az) * dx) / L; if (d > md) { md = d; mi = i; } }
    if (md > eps && mi > 0) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(P[i * 2], P[i * 2 + 1]); return o;
}

for (const shpPath of shps) {
  const shp = fs.readFileSync(shpPath), dbf = fs.readFileSync(shpPath.replace(/\.shp$/i, '.dbf'));
  const dh = dbfHeader(dbf), F = dh.fields;
  if (!F.RN) throw new Error(`RN 필드 없음 (${Object.keys(F).join(',')})`);
  let p = 100, r = 0;
  while (p + 8 <= shp.length && r < dh.n) {
    const rs = p + 8, next = rs + shp.readInt32BE(p + 4) * 2, type = shp.readInt32LE(rs), ds = dh.hdr + r * dh.rec;
    r++; p = next;
    if (type !== 3 && type !== 13 && type !== 23) continue;
    const ko = str(dbf, ds, F.RN).replace(/\u00B7/g, ',');
    if (!/[가-힣]/.test(ko) || ko.length > 16) continue;
    recs++;
    const cls = parseInt(str(dbf, ds, F.ROA_CLS_SE), 10) || 3; // 1 대로, 2 로, 3 길
    let id = nameIdx.get(ko);
    if (id === undefined) {
      const enRaw = str(dbf, ds, F.ENG_RN).replace(/\u00B7/g, ',');
      const ok = enRaw && /^[\x20-\x7e]+$/.test(enRaw) && enRaw.length <= 34;
      if (ok) withEn++;
      nameIdx.set(ko, id = names.length);
      names.push([ko, ok ? enRaw : romanizeRoadName(ko), cls, ok ? 1 : 0]);
    }
    const nParts = shp.readInt32LE(rs + 36), nPts = shp.readInt32LE(rs + 40), po = rs + 44, pts = po + nParts * 4;
    let cum = 0;
    for (let pi = 0; pi < nParts; pi++) {
      const s0 = shp.readInt32LE(po + pi * 4), s1 = pi + 1 < nParts ? shp.readInt32LE(po + (pi + 1) * 4) : nPts;
      const P = [];
      for (let i = s0; i < s1; i++) { const [x, z] = utmk(shp.readDoubleLE(pts + i * 16), shp.readDoubleLE(pts + i * 16 + 8)); P.push(x, z); }
      const base = cum;
      for (let i = 2; i < P.length; i += 2) cum += Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]);
      const S = rdp(P, 2).map(Math.round);
      if (S.length >= 4 && S.every(v => v >= -32767 && v <= 32767)) ways.push([id, S, Math.min(0xfffe, Math.round(base / 10))]);
    }
  }
}
if (!ways.length) throw new Error('도로구간 0건');

const json = Buffer.from(JSON.stringify({ v: 2, src: '행정안전부 도로명주소 전자지도 TL_SPRD_MANAGE (공공누리 제1유형)', numbers: 1, names }), 'utf8');
const head = 8 + json.length, pad = (4 - (head % 4)) % 4;
let bytes = head + pad + 4;
for (const [, S] of ways) bytes += 8 + S.length * 2;
const buf = Buffer.alloc(bytes);
buf.write('RNM2', 0, 'ascii'); buf.writeUInt32LE(json.length, 4); json.copy(buf, 8);
let o = head + pad;
buf.writeUInt32LE(ways.length, o); o += 4;
for (const [id, S, base] of ways) {
  buf.writeUInt16LE(id, o); buf.writeUInt16LE(S.length >> 1, o + 2); buf.writeUInt16LE(base, o + 4); o += 8;
  for (const v of S) { buf.writeInt16LE(v, o); o += 2; }
}
fs.writeFileSync(OUT, buf);
console.log(`[road-names:juso] ${recs.toLocaleString()} segments, ${names.length.toLocaleString()} road names (${withEn} official ENG_RN), ${ways.length.toLocaleString()} parts, ${(bytes / 1024).toFixed(0)} KB -> ${path.relative(ROOT, OUT)}`);
