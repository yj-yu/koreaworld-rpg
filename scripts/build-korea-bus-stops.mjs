#!/usr/bin/env node
/**
 * build-korea-bus-stops.mjs, 서울 밖 전국 버스정류장 자리를 16 km 타일 public/korea/bs_{gx}_{gz}.json으로 만든다.
 *   입력: raw/overture/bus-boards-korea.json (python3 scripts/fetch-overture-bus-boards.py --korea, OSM via Overture, ODbL).
 *   서울(청크가 있는 곳), 북한(대략 군사분계선 북쪽), 규슈는 뺀다.
 *   자리,방향: OSM 점을 25 m 안 가장 가까운 전국 도로 타일(public/korea/r_*.bin) 도로(간선 c 1, 2를 4 m 먼저, 없으면 시골,동네길 c 3, 4) 선분 가운데선 위로 옮기고, 정류장 쪽이 왼쪽 법선이 되게 방향을 정한다.
 *         25 m 안에 도로가 없으면 뺀다.
 *   런타임: public/props-ext/korea-stops.js가 가까운 타일을 받아 scene.userData.xs(쉘터 자리 후보)로 넘긴다.
 *   쉘터 자리: 가운데선에서 반폭 + 1.8 m 정류장 쪽, 발자국이 차도(c 0~5, 반폭 + 0.6 m)에 걸리면 길이 방향으로 15 m까지 밀고, 안 되면 뺀다.
 *   출력 타일: [[쉘터 x, z, tx, tz, 이름, 정류장 번호, 노선 "r1;r2"]] (x,z 0.1 m, tx,tz 0.001), 타일 목록은 public/data/korea-bus-stops.json { k }.
 * 사용: node scripts/build-korea-bus-stops.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/overture/bus-boards-korea.json'), DIR = path.join(ROOT, 'public/korea'), IDX = path.join(ROOT, 'public/data/korea-bus-stops.json');
if (!fs.existsSync(RAW)) { console.log('[korea-bus-stops] raw/overture/bus-boards-korea.json 없음, python3 scripts/fetch-overture-bus-boards.py --korea 먼저 (건너뜀)'); process.exit(0); }
const CHECK = process.argv.includes('--check');
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const xz = (lo, la) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const MDL = [[124, 37.62], [126.1, 37.72], [126.68, 37.95], [127.0, 38.0], [127.2, 38.28], [127.6, 38.32], [128.1, 38.33], [128.32, 38.62], [132, 38.62]];
const korea = (lo, la) => {
  if (lo > 129.6 && la < 34.9) return false;
  for (let i = 0; i + 1 < MDL.length; i++) if (lo >= MDL[i][0] && lo <= MDL[i + 1][0]) return la < MDL[i][1] + (MDL[i + 1][1] - MDL[i][1]) * (lo - MDL[i][0]) / (MDL[i + 1][0] - MDL[i][0]);
  return true;
};
const seoulChunk = new Set(fs.readdirSync(path.join(ROOT, 'public/chunks')).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).map(f => f.slice(2, -4)));
const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8')), rSet = new Set();
for (let i = 0; i < atlas.rTiles.length; i += 2) rSet.add(atlas.rTiles[i] + '_' + atlas.rTiles[i + 1]);
const rMac = new Map(), slots = new Map();
const roadsOf = (tx, tz) => {
  const sk = tx + '_' + tz; if (slots.has(sk)) return slots.get(sk);
  const out = []; slots.set(sk, out);
  const mk = (tx >> 5) + '_' + (tz >> 5); if (!rSet.has(mk)) return out;
  if (!rMac.has(mk)) { const f = path.join(DIR, `r_${mk}.bin`); rMac.set(mk, fs.existsSync(f) ? new Uint8Array(zlib.inflateRawSync(fs.readFileSync(f))) : null); }
  const u8 = rMac.get(mk); if (!u8) return out;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), sl = ((tz & 31) << 5) | (tx & 31), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
  if (o1 <= o0 + 2) return out;
  let o = o0; const ox = tx * 500 + 250, oz = tz * 500 + 250, nr = dv.getUint16(o, true); o += 2;
  for (let k = 0; k < nr; k++) {
    const c = u8[o++], flags = u8[o++], w = dv.getUint16(o, true) * .1, np = dv.getUint16(o + 2, true); o += 4;
    const P = []; for (let i = 0; i < np; i++, o += 4) P.push(ox + dv.getInt16(o, true) * .1, oz + dv.getInt16(o + 2, true) * .1);
    if (c <= 5 && !(flags & 1)) out.push({ c, w, P });
  }
  return out;
};
// 저장소 규칙: 가운뎃점은 쉼표, 긴 줄표는 붙임표로
const cl = v => String(v || '').replace(/\u00b7/g, ',').replace(/[\u2013\u2014]/g, '-');
const J = JSON.parse(fs.readFileSync(RAW, 'utf8')), st = {}, inc = k => { st[k] = (st[k] || 0) + 1; };
// 쉘터 발자국(로컬 u 길이 방향, v 법선 방향): 지붕 7.9 x 2.0 m와 안내 기둥(u 4.65, v -0.45)
const FOOT = []; for (let i = -4; i <= 4; i++) for (const v of [-1, 0, 1]) FOOT.push([i * .99, v]); FOOT.push([4.65, -.45]);
const onRoad = (x, z, tx, tz) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const rd of roadsOf(tx + a, tz + b)) for (let i = 0; i + 3 < rd.P.length; i += 2) {
  const ax = rd.P[i], az = rd.P[i + 1], dx = rd.P[i + 2] - ax, dz = rd.P[i + 3] - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
  if (Math.hypot(x - ax - dx * t, z - az - dz * t) < rd.w / 2 + .6) return true; } return false; };
const T = new Map();
for (const r of J.rows) {
  if (!korea(r.lon, r.lat)) { inc('outsideKorea'); continue; }
  const [x, z] = xz(r.lon, r.lat), tx = Math.floor(x / 500), tz = Math.floor(z / 500);
  if (seoulChunk.has(tx + '_' + tz)) { inc('seoul'); continue; }
  let best = 29, ux = 0, uz = 0, fx = 0, fz = 0, rw = 0, rc = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const rd of roadsOf(tx + a, tz + b)) if (rd.c >= 1 && rd.c <= 4) for (let i = 0; i + 3 < rd.P.length; i += 2) {
    const ax = rd.P[i], az = rd.P[i + 1], dx = rd.P[i + 2] - ax, dz = rd.P[i + 3] - az, L2 = dx * dx + dz * dz; if (L2 < 1) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    // 간선(c 1, 2)을 4 m 먼저 고른다. 간선이 없으면 시골,동네길(c 3 지방도급, 4 소로)
    const sc = d + (rd.c > 2 ? 4 : 0);
    if (d < 25 && sc < best) { best = sc; const L = Math.sqrt(L2); ux = dx / L; uz = dz / L; fx = ax + dx * t; fz = az + dz * t; rw = rd.w; rc = rd.c; }
  }
  if (!ux && !uz) { inc('noRoad'); continue; }
  inc(rc > 2 ? 'minorRoad' : 'arterial');
  const k = Math.floor(x / 16000) + '_' + Math.floor(z / 16000);
  // 방향은 정류장 쪽이 왼쪽 법선 n = (-uz, ux)이 되게. 쉘터 가운데 = 가운데선 + n * (반폭 + 1.8 m: 연석 여유 1 + 쉘터 반깊이 0.8)
  if (-uz * (x - fx) + ux * (z - fz) < 0) { ux = -ux; uz = -uz; }
  const nx = -uz, nz = ux, off = rw / 2 + 1.8;
  let ok = null;
  for (const ds of [0, -1.5, 1.5, -3, 3, -4.5, 4.5, -6, 6, -7.5, 7.5, -9, 9, -12, 12, -15, 15]) {
    const cx = fx + ux * ds + nx * off, cz = fz + uz * ds + nz * off;
    if (FOOT.some(([u, v]) => onRoad(cx + ux * u + nx * v, cz + uz * u + nz * v, tx, tz))) continue;
    ok = [cx, cz]; break;
  }
  if (!ok) { inc('roadOverlap'); continue; }
  (T.get(k) || T.set(k, []).get(k)).push([Math.round(ok[0] * 10), Math.round(ok[1] * 10), Math.round(ux * 1000), Math.round(uz * 1000), cl(r.name), cl(r.ref), cl(r.routes)]);
  inc('stop');
}
const keys = [...T.keys()].sort(), want = new Map(keys.map(k => [`bs_${k}.json`, JSON.stringify(T.get(k).sort((a, b) => a[0] - b[0] || a[1] - b[1]))]));
let diff = 0, bytes = 0;
for (const f of fs.readdirSync(DIR).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) if (!want.has(f)) { diff++; if (!CHECK) fs.unlinkSync(path.join(DIR, f)); }
for (const [f, s] of want) { bytes += s.length; const p = path.join(DIR, f); if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== s) { diff++; if (!CHECK) fs.writeFileSync(p, s); } }
const idx = JSON.stringify({ src: 'OSM via Overture ' + J.release + ' (ODbL), bus_stop outside Seoul within 25 m of a road', k: keys.flatMap(k => k.split('_').map(Number)) });
if (!fs.existsSync(IDX) || fs.readFileSync(IDX, 'utf8') !== idx) { diff++; if (!CHECK) fs.writeFileSync(IDX, idx); }
console.log('[korea-bus-stops]', JSON.stringify(st), `타일 ${keys.length}, ${(bytes / 1e6).toFixed(1)} MB`);
if (CHECK) { if (diff) { console.log(`[korea-bus-stops] --check: 다른 파일 ${diff}`); process.exit(1); } console.log('[korea-bus-stops] --check 같음'); }
