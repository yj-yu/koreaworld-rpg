#!/usr/bin/env node
// OSM toll booths via Overture. Roof dimensions, lane alignment and traffic are estimates.
// Run after scripts/fetch-overture-highway-stops.py with the current regional road tiles.
// Rest areas stay under the existing rest-stops.js simulation and parking tile pipeline.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/overture/highway-stops.json');
if (!fs.existsSync(RAW)) { console.log('[highway] raw/overture/highway-stops.json 없음, fetch-overture-highway-stops.py 먼저 (건너뜀)'); process.exit(0); }
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const xz = (lo, la) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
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
J.tb = J.tb.filter(b => korea(b.c));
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
// 3) 도시별 시간대 교통량 곡선 (전국 시뮬 통근 요약 dep, 추정)
const cityLL = [...fs.readFileSync(path.join(ROOT, 'scripts/bake-korea-pulses.mjs'), 'utf8').matchAll(/\['(\w+)', 'news\/pulse-\w+\.json', ([\d.]+), ([\d.]+)/g)];
const curve = (dep, base) => { const s = dep.map((_, h) => 0.25 * dep[(h + 23) % 24] + 0.5 * dep[h] + 0.25 * dep[(h + 1) % 24]), m = Math.max(...s) || 1; return s.map(v => Math.round((base + (1 - base) * v / m) * 100) / 100); };
const cities = [];
for (const [, id, la, lo] of cityLL) {
  const f = path.join(ROOT, `public/data/news/pulse-${id}.json`); if (!fs.existsSync(f)) continue;
  const dep = JSON.parse(fs.readFileSync(f, 'utf8')).dep, [x, z] = xz(+lo, +la);
  cities.push([id, Math.round(x), Math.round(z), curve(dep, 0.3)]);
}
if(!tolls.length || cities.length!==8) throw Error('Missing tolls or city pulses, keeping existing data');
const out = { src: 'Overture Maps, OpenStreetMap contributors (ODbL, toll_booth), simulated pulse dep', est: true, tolls, cities };
fs.writeFileSync(path.join(ROOT, 'public/data/korea-highway.json'), JSON.stringify(out)+'\n');
console.log('[highway]',tolls.length,'estimated plazas,',cities.length,'city profiles');
