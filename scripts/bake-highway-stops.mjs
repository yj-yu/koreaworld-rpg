#!/usr/bin/env node
/**
 * bake-highway-stops.mjs, 전국 고속도로 요금소,휴게소와 도시별 시간대 교통량 곡선.
 *   입력: raw/overture/highway-stops.json (python3 scripts/fetch-overture-highway-stops.py, OSM via Overture, ODbL),
 *         public/korea/r_*.bin (전국 도로 타일), public/data/news/pulse-*.json (전국 시뮬 통근 요약, 추정).
 *   요금소: 부스 점을 150 m 안에서 묶어 30 m 안 등급 0~2 도로에 붙인다. 폭 = 부스 퍼짐과 나란한 차도 폭(최대 80 m).
 *           지붕,부스 섬 모양과 하이패스 감속(약 30 km/h)은 국내 요금소를 본뜬 추정이다.
 *   휴게소: 이름이 ~휴게소인 장소 중 등급 0 도로 250 m 안. 근처(350 m) 지상 주차장 면에 주차 칸(2.6 x 5 m, 통로 7 m)을
 *           깔고 72 %를 채운다(추정, 실제 주차 위치 아님). 화물차 비율은 골목보다 높게 둔다(추정).
 *   교통량 곡선: 도시마다 출발 비율 dep(시간별)을 앞뒤 한 시간과 섞어 0.3 + 0.7 x (최대 대비)로 둔다(추정).
 *               도시 밖 고속도로는 여덟 도시 평균을 더 평평하게(0.45 + 0.55 x) 쓴다.
 *   출력: public/data/korea-highway.json { tolls: [[이름, x, z, 진행각, lo, hi, 등급, 기둥 위치]], rests: [[이름, x, z, 칸 수]], cities: [[id, x, z, 곡선24]], hw: 곡선24 }
 *         data/roads/rest-area-spots.json (주차 칸 [x, z, yaw256, 차종]) 그리고 public/data/parking/p_X_Z.bin 타일에 더한다
 *         (같은 칸은 건너뜀, bake-alley-parking.mjs도 이 파일을 읽어 다시 넣는다).
 * 사용: node scripts/bake-highway-stops.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/overture/highway-stops.json');
if (!fs.existsSync(RAW)) { console.log('[highway] raw/overture/highway-stops.json 없음, fetch-overture-highway-stops.py 먼저 (건너뜀)'); process.exit(0); }
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const xz = (lo, la) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const hash = (a, b) => { let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const r1 = v => Math.round(v * 10) / 10;

// 전국 도로 타일 읽기 (build-korea-railways loadRoads와 같은 형식), 선분 [ax, az, bx, bz, 반폭, 등급]
const DIR = path.join(ROOT, 'public/korea'), atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8')), rSet = new Set();
for (let i = 0; i < atlas.rTiles.length; i += 2) rSet.add(atlas.rTiles[i] + '_' + atlas.rTiles[i + 1]);
const rMac = new Map(), rGrid = new Map(), G = 20, gk = (x, z) => Math.floor(x / G) + ',' + Math.floor(z / G), slotDone = new Set();
const loadSlot = (tx, tz) => {
  const sk = tx + '_' + tz; if (slotDone.has(sk)) return; slotDone.add(sk);
  const mk = (tx >> 5) + '_' + (tz >> 5); if (!rSet.has(mk)) return;
  if (!rMac.has(mk)) { const f = path.join(DIR, `r_${mk}.bin`); rMac.set(mk, fs.existsSync(f) ? new Uint8Array(zlib.inflateRawSync(fs.readFileSync(f))) : null); }
  const u8 = rMac.get(mk); if (!u8) return;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), sl = ((tz & 31) << 5) | (tx & 31), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
  if (o1 <= o0 + 2) return;
  let o = o0; const ox = tx * 500 + 250, oz = tz * 500 + 250, nr = dv.getUint16(o, true); o += 2;
  for (let k = 0; k < nr; k++) {
    const c = u8[o++], flags = u8[o++], w = dv.getUint16(o, true) * .1, np = dv.getUint16(o + 2, true); o += 4;
    const P = []; for (let i = 0; i < np; i++, o += 4) P.push(ox + dv.getInt16(o, true) * .1, oz + dv.getInt16(o + 2, true) * .1);
    if (c > 5 || (flags & 1)) continue;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3], e = [ax, az, bx, bz, w / 2, c];
      for (let gx = Math.floor((Math.min(ax, bx) - w) / G); gx <= Math.floor((Math.max(ax, bx) + w) / G); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - w) / G); gz <= Math.floor((Math.max(az, bz) + w) / G); gz++) { const kk = gx + ',' + gz; (rGrid.get(kk) || rGrid.set(kk, []).get(kk)).push(e); }
    }
  }
};
const loadAround = (x, z) => { const tx = Math.floor(x / 500), tz = Math.floor(z / 500); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) loadSlot(tx + a, tz + b); };
const segsNear = (x, z, r) => {
  const out = new Set();
  for (let gx = Math.floor((x - r) / G); gx <= Math.floor((x + r) / G); gx++) for (let gz = Math.floor((z - r) / G); gz <= Math.floor((z + r) / G); gz++) for (const e of rGrid.get(gx + ',' + gz) || []) out.add(e);
  return [...out];
};
const inRoad = (x, z, m = 0) => { for (const e of rGrid.get(gk(x, z)) || []) if (segD(x, z, e[0], e[1], e[2], e[3]) < e[4] + m) return true; return false; };

// 한국 밖(규슈, 북한 대략 경계선 북쪽)은 뺀다 (build-korea-railways와 같은 선)
const MDL = [[124, 37.62], [126.1, 37.72], [126.68, 37.95], [127.0, 38.0], [127.2, 38.28], [127.6, 38.32], [128.1, 38.33], [128.32, 38.62], [132, 38.62]];
const korea = ([lo, la]) => {
  if (lo > 129.6 && la < 34.9) return false;
  for (let i = 0; i + 1 < MDL.length; i++) if (lo >= MDL[i][0] && lo <= MDL[i + 1][0]) return la < MDL[i][1] + (MDL[i + 1][1] - MDL[i][1]) * (lo - MDL[i][0]) / (MDL[i + 1][0] - MDL[i][0]);
  return true;
};
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
J.tb = J.tb.filter(b => korea(b.c)); J.rest = J.rest.filter(b => korea(b.c));
// 1) 요금소
const tb = J.tb.map(b => ({ ...b, p: xz(...b.c) })), used = new Set(), tolls = [];
for (const b of tb) {
  if (used.has(b)) continue;
  const cl = tb.filter(q => !used.has(q) && Math.hypot(q.p[0] - b.p[0], q.p[1] - b.p[1]) < 150);
  cl.forEach(q => used.add(q));
  const cx = cl.reduce((a, q) => a + q.p[0], 0) / cl.length, cz = cl.reduce((a, q) => a + q.p[1], 0) / cl.length;
  loadAround(cx, cz);
  let best = null, bd = 45;
  for (const s of segsNear(cx, cz, 60)) { if (s[5] > 2) continue; const d = segD(cx, cz, s[0], s[1], s[2], s[3]) + s[5] * 4; if (d < bd) { bd = d; best = s; } }
  if (!best) continue;
  const dx = best[2] - best[0], dz = best[3] - best[1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, t = (cx - best[0]) * ux + (cz - best[1]) * uz;
  const px = best[0] + ux * t, pz = best[1] + uz * t, nx = -uz, nz = ux;
  let lo = -best[4], hi = best[4];
  for (const q of cl) { const o = (q.p[0] - px) * nx + (q.p[1] - pz) * nz; if (Math.abs(o) < 45) { lo = Math.min(lo, o - 2); hi = Math.max(hi, o + 2); } }
  // 나란한 다른 방향 차도(등급 0~2)가 지붕 아래를 지나면 그 폭까지
  for (const s of segsNear(px, pz, 50)) {
    if (s[5] > 2) continue;
    const sx = s[2] - s[0], sz = s[3] - s[1], sl = Math.hypot(sx, sz) || 1;
    if (Math.abs((sx * ux + sz * uz) / sl) < 0.9) continue;
    const den = sx * nz - sz * nx; if (Math.abs(den) < 1e-6) continue;
    const k = ((px - s[0]) * nz - (pz - s[1]) * nx) / den; if (k < 0 || k > 1) continue;
    const o = (s[0] + sx * k - px) * nx + (s[1] + sz * k - pz) * nz;
    if (Math.abs(o) < 40) { lo = Math.min(lo, o - s[4]); hi = Math.max(hi, o + s[4]); }
  }
  if (hi - lo > 80 || hi - lo < 6) continue;
  const cnt = {}; for (const q of cl) if (q.nm) cnt[q.nm] = (cnt[q.nm] || 0) + 1;
  const nm = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  // 기둥: 지붕 아래 차도가 아닌 틈(중앙분리대 등, 1.5 m 이상) 가운데. 양 끝은 늘 기둥
  const pil = [r1(lo - 0.8), r1(hi + 0.8)];
  let g0 = null;
  for (let o = lo + 1; o <= hi - 1; o += 0.5) {
    const off = !inRoad(px + nx * o, pz + nz * o, 0.6) && !inRoad(px + nx * o + ux * 6, pz + nz * o + uz * 6, 0.6) && !inRoad(px + nx * o - ux * 6, pz + nz * o - uz * 6, 0.6);
    if (off && g0 === null) g0 = o; else if (!off && g0 !== null) { if (o - g0 >= 1.5) pil.push(r1((g0 + o) / 2 - 0.25)); g0 = null; }
  }
  tolls.push([nm, r1(px), r1(pz), Math.round(Math.atan2(ux, uz) * 1000) / 1000, r1(lo), r1(hi), best[5], pil]);
}
// 2) 휴게소와 주차 칸
const rests = [], spots = [], lots = J.lots.map(l => { const P = l.ring.map(c => xz(...c)); let cx = 0, cz = 0, A = 0; for (let i = 0, n = P.length; i < n; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % n]; const f = x0 * z1 - x1 * z0; A += f; cx += (x0 + x1) * f; cz += (z0 + z1) * f; } A /= 2; return { P, A: Math.abs(A), c: A ? [cx / (6 * A), cz / (6 * A)] : P[0], used: false }; });
const pip = (x, z, P) => { let c = false; for (let i = 0, n = P.length, j = n - 1; i < n; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const MODEL = [0.24, 0.36, 0.52, 0.62, 0.72, 0.8, 1];
for (const r of J.rest) {
  const [x, z] = xz(...r.c);
  if (rests.some(q => Math.hypot(q[1] - x, q[2] - z) < 120)) continue;
  loadAround(x, z);
  if (!segsNear(x, z, 250).some(s => s[5] === 0 && segD(x, z, s[0], s[1], s[2], s[3]) < 250)) continue;
  let n = 0;
  for (const l of lots) {
    if (l.used || l.A < 300 || l.A > 80000 || Math.hypot(l.c[0] - x, l.c[1] - z) > 350) continue;
    l.used = true;
    const P = l.P; let bl = 0, ux = 1, uz = 0;
    for (let i = 0; i + 1 < P.length; i++) { const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], L = Math.hypot(dx, dz); if (L > bl) { bl = L; ux = dx / L; uz = dz / L; } }
    const nx = -uz, nz = ux; let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [px, pz] of P) { const u = px * ux + pz * uz, v = px * nx + pz * nz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    for (let b = v0 + 1; b + 10 < v1 && n < 260; b += 17) for (const [dv, fw] of [[2.5, -1], [7.5, 1]]) for (let u = u0 + 2.3; u < u1 - 1.3 && n < 260; u += 2.6) {
      const v = b + dv, cx = u * ux + v * nx, cz = u * uz + v * nz;
      let ok = true;
      for (const [a, c] of [[-1.1, -2.5], [1.1, -2.5], [-1.1, 2.5], [1.1, 2.5], [0, 0]]) { const qx = cx + ux * a + nx * c, qz = cz + uz * a + nz * c; if (!pip(qx, qz, P) || inRoad(qx, qz, 0.5)) { ok = false; break; } }
      if (!ok) continue;
      n++;
      const h = hash(Math.round(cx * 7), Math.round(cz * 7)); if (h > 0.72) continue;
      const k = hash(Math.round(cz * 3), Math.round(cx * 5)), mdl = MODEL.findIndex(p => k < p);
      const yaw = Math.atan2(nx * fw, nz * fw);
      spots.push([r1(cx), r1(cz), Math.round(((yaw / (2 * Math.PI)) % 1 + 1) % 1 * 256) & 255, mdl]);
    }
  }
  // 가게,브랜드 이름이 붙은 장소는 '○○휴게소' 부분만 남긴다
  const nm = (r.nm.match(/[가-힣0-9]+ ?휴게소/g) || [r.nm]).pop().replace(/ (휴게소)$/, '$1');
  rests.push([nm, r1(x), r1(z), n]);
}
// 3) 도시별 시간대 교통량 곡선 (전국 시뮬 통근 요약 dep, 추정)
const cityLL = [...fs.readFileSync(path.join(ROOT, 'scripts/bake-korea-pulses.mjs'), 'utf8').matchAll(/\['(\w+)', 'news\/pulse-\w+\.json', ([\d.]+), ([\d.]+)/g)];
const curve = (dep, base) => { const s = dep.map((_, h) => 0.25 * dep[(h + 23) % 24] + 0.5 * dep[h] + 0.25 * dep[(h + 1) % 24]), m = Math.max(...s) || 1; return s.map(v => Math.round((base + (1 - base) * v / m) * 100) / 100); };
const cities = [], acc = new Array(24).fill(0);
for (const [, id, la, lo] of cityLL) {
  const f = path.join(ROOT, `public/data/news/pulse-${id}.json`); if (!fs.existsSync(f)) continue;
  const dep = JSON.parse(fs.readFileSync(f, 'utf8')).dep, [x, z] = xz(+lo, +la);
  cities.push([id, Math.round(x), Math.round(z), curve(dep, 0.3)]);
  curve(dep, 0).forEach((v, h) => { acc[h] += v; });
}
const hw = acc.map(v => Math.round((0.45 + 0.55 * v / Math.max(...acc)) * 100) / 100);
const out = { src: 'Overture Maps (OSM toll_booth, places ~휴게소, parking), 전국 시뮬 통근 요약 pulse dep', est: true, tolls, rests, cities, hw };
fs.writeFileSync(path.join(ROOT, 'public/data/korea-highway.json'), JSON.stringify(out));
fs.mkdirSync(path.join(ROOT, 'data/roads'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'data/roads/rest-area-spots.json'), JSON.stringify(spots));
// 4) 주차 타일에 더하기 (같은 칸은 건너뜀)
const PK = path.join(ROOT, 'public/data/parking'), add = new Map();
for (const [x, z, y, m] of spots) { const X = Math.floor(x / 2000), Z = Math.floor(z / 2000), k = X + '_' + Z; (add.get(k) || add.set(k, []).get(k)).push([Math.round((x - X * 2000) / 0.05), Math.round((z - Z * 2000) / 0.05), y, m]); }
let nAdd = 0;
for (const [k, a] of add) {
  const f = path.join(PK, `p_${k}.bin`), old = fs.existsSync(f) ? fs.readFileSync(f) : null, have = new Set(), rows = [];
  if (old) for (let i = 0, n = old.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6, r = [old.readUInt16LE(o), old.readUInt16LE(o + 2), old[o + 4], old[o + 5]]; rows.push(r); have.add(r.join()); }
  for (const r of a) if (!have.has(r.join())) { rows.push(r); have.add(r.join()); nAdd++; }
  const b = Buffer.alloc(8 + rows.length * 6); b.writeUInt32LE(0x4b504c41, 0); b.writeUInt32LE(rows.length, 4);
  rows.forEach(([x, z, y, m], i) => { const o = 8 + i * 6; b.writeUInt16LE(x, o); b.writeUInt16LE(z, o + 2); b.writeUInt8(y, o + 4); b.writeUInt8(m, o + 5); });
  fs.writeFileSync(f, b);
}
console.log(`[highway] tolls ${tolls.length} (from ${J.tb.length} booths), rest areas ${rests.length} (${rests.filter(r => r[3]).length} with lots), spots ${spots.length} (+${nAdd} new in ${add.size} tiles), cities ${cities.length}`);
console.log('[highway] hw curve', hw.join(' '));
