#!/usr/bin/env node
// 지방 랜드마크 GLB(contributions/assets 의 kind landmark, models/heroes)를 실제 자리에 놓을 값을 만든다.
//   자리: 기여 명세 origin [lon, lat] (국가유산청 지정 지도 등, 잠정 위치, 추정).
//   방향: 대칭인 탑, 석등, 비석은 ry 0 (모델 +Z 가 남쪽). 건물형(역사, 누각, 다리 등)은 자리에 있는 전국 건물(public/korea/m_*.bin, OSM)
//         긴 변에 모델 긴 축을 맞추고, 앞(+Z)은 가까운 도로(public/korea/r_*.bin) 쪽. 건물이 없으면 도로만 본다. 모두 추정.
//   높이: 가운데 지반(DEM, scripts/palaces/sample-dem.mjs), 바닥 네 모서리 가운데 가장 낮은 곳까지 yOff 로 내려 경사에서 뜨지 않게.
//   차도에 걸리면 도로 반대쪽으로 최대 12 m 옮긴다(moved 에 기록).
//   이미 있는 히어로(불국사, 범어사 등) 배제 구역 안이면 건너뛴다(겹침 방지).
// 출력: build/regional-landmarks/place.json (scripts/regional-landmarks/apply.py 가 world-static, landmarks-meta, 나무 제외 원에 넣는다)
// 사용: node scripts/regional-landmarks/place.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { getBounds } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import { romanizeKo } from '../../src/road-name-roman.js';
import { HONAM_PLACEMENTS } from '../patches/place-honam-landmarks.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toX = lon => (lon - O.lon) * O.kx, toZ = lat => (O.lat - lat) * O.kz;
const toLon = x => O.lon + x / O.kx, toLat = z => O.lat - z / O.kz;
const ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
// 이 스크립트가 넣은 것(kr 1, est 1, 명세 있음)은 다시 계산하므로 '이미 있음'에서 뺀다 (다시 돌려도 같은 결과)
// Preserve the hand-fitted plinths. These pavilion fronts face the pond or courtyard, not the nearest road.
const fittedHonam = new Set(HONAM_PLACEMENTS.map(p => p.id)); // placed by hand from footprints and rails
const mine = id => !fittedHonam.has(id) && !['jeju-gwandeokjeong', 'namwon-gwanghallu', 'jecheon-cheongpung-hanbyeongnu'].includes(id) && fs.existsSync(path.join(ROOT, 'contributions/assets', id + '.json'));
// 지역 명세 중 현장에 맞춰 외곽을 넣은 모델과 서울 건물에 붙인 외장은 재배치하지 않는다.
const own = ws.heroLandmarks.filter(h => h.exclusionOutline || h.exclusionPoly || !(h.kr && h.est && mine(h.id)));
const have = new Set(own.map(h => h.id));
const { meta } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/landmarks-meta.json'), 'utf8'));
for (const m of meta) if (m.inline) have.add(m.id);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

// 이미 놓인 히어로의 배제 구역(다각형이 있으면 다각형 + 10 m, 없으면 반경)
const pip = (x, z, P) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) o = !o; } return o; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return [Math.hypot(x - ax - dx * t, z - az - dz * t), ax + dx * t, az + dz * t]; };
const heroes = own.map(h => ({ id: h.id, x: toX(h.lon), z: toZ(h.lat), r: h.exclusionRadius || 52, poly: Array.isArray(h.exclusionPoly) && h.exclusionPoly.map(([la, lo]) => [toX(lo), toZ(la)]) }));
const insideHero = (x, z) => heroes.find(h => h.poly ? (pip(x, z, h.poly) || h.poly.some((p, i) => segD(x, z, ...p, ...h.poly[(i + 1) % h.poly.length])[0] < 10)) : Math.hypot(x - h.x, z - h.z) < h.r + 10);

// 전국 도로(16 km 매크로, 500 m 칸), korea-stream readRoadSlot 과 같은 읽기
const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8')), rSet = new Set();
for (let i = 0; i < atlas.rTiles.length; i += 2) rSet.add(atlas.rTiles[i] + '_' + atlas.rTiles[i + 1]);
const rMac = new Map();
const roadsNear = (x, z, R) => {
  const out = [];
  for (let tx = Math.floor((x - R) / 500); tx <= Math.floor((x + R) / 500); tx++) for (let tz = Math.floor((z - R) / 500); tz <= Math.floor((z + R) / 500); tz++) {
    const mk = (tx >> 5) + '_' + (tz >> 5); if (!rSet.has(mk)) continue;
    if (!rMac.has(mk)) { const f = path.join(ROOT, 'public/korea', `r_${mk}.bin`); rMac.set(mk, fs.existsSync(f) ? new Uint8Array(zlib.inflateRawSync(fs.readFileSync(f))) : null); }
    const u8 = rMac.get(mk); if (!u8) continue;
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), sl = ((tz & 31) << 5) | (tx & 31), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
    if (o1 <= o0 + 2) continue;
    let o = o0; const ox = tx * 500 + 250, oz = tz * 500 + 250, nr = dv.getUint16(o, true); o += 2;
    for (let k = 0; k < nr; k++) {
      const c = u8[o++], flags = u8[o++], w = dv.getUint16(o, true) * .1, np = dv.getUint16(o + 2, true); o += 4;
      const P = []; for (let i = 0; i < np; i++, o += 4) P.push(ox + dv.getInt16(o, true) * .1, oz + dv.getInt16(o + 2, true) * .1);
      if (flags & 1) continue; // 다리,터널 위아래는 앞 방향 판단에서 뺀다
      for (let i = 0; i + 3 < P.length; i += 2) out.push([P[i], P[i + 1], P[i + 2], P[i + 3], Math.max(2.5, w / 2), c]);
    }
  }
  return out;
};
const buildingsNear = (x, z, R) => JSON.parse(execFileSync('node', [path.join(ROOT, 'scripts/palaces/dump-korea-buildings.mjs'), ...[x - R, z - R, x + R, z + R].map(v => String(Math.round(v)))], { encoding: 'utf8', maxBuffer: 1 << 26 }));

// 명세 이름에 한국어가 없는 것
const KO = { 'asan-eupnaedong-flagpole-supports': '아산 읍내동 당간지주', 'gwangju-seonggeosa-pagoda': '광주 성거사지 오층석탑' };
const SYM = /pagoda|lantern|stele|flagpole|lighthouse|cheomseongdae|tower/;
const files = fs.readdirSync(path.join(ROOT, 'contributions/assets')).filter(f => f.endsWith('.json')).sort();
const out = [], skipped = [], demPts = [];
for (const f of files) {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'contributions/assets', f), 'utf8'));
  if (m.kind !== 'landmark' || have.has(m.id) || !m.origin) continue;
  const glb = m.files?.find(p => p.endsWith('.glb')); if (!glb || !fs.existsSync(path.join(ROOT, 'public', glb))) { skipped.push([m.id, 'GLB 없음']); continue; }
  let [lon, lat] = m.origin, x = toX(lon), z = toZ(lat);
  const hz = insideHero(x, z); if (hz) { skipped.push([m.id, '이미 있는 히어로 ' + hz.id + ' 구역 안']); continue; }
  const doc = await io.read(path.join(ROOT, 'public', glb)), b = getBounds(doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0]);
  const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max, w = x1 - x0, d = z1 - z0, h = y1 - Math.max(0, y0);
  const sym = SYM.test(m.id) && Math.abs(w - d) / Math.max(w, d) < .35;
  const roads = roadsNear(x, z, 150);
  const nearRoad = (px, pz) => { let best = null; for (const r of roads) { const [dd, qx, qz] = segD(px, pz, r[0], r[1], r[2], r[3]); if (!best || dd - r[4] < best[0]) best = [dd - r[4], qx, qz, r]; } return best; };
  let ry = 0, how = 'south';
  if (!sym) {
    const nr = nearRoad(x, z), face = nr && nr[0] < 120 ? Math.atan2(nr[1] - x, nr[2] - z) : null;
    // 자리에 있는 전국 건물(가운데 15 m 안, 넓이가 모델 바닥의 25 % 넘게) 긴 변 방향
    let axis = null;
    for (const bd of buildingsNear(x, z, 40)) {
      const P = bd.pts, n = P.length / 2; let cx = 0, cz = 0, A = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; cx += P[i * 2] / n; cz += P[i * 2 + 1] / n; }
      const Q = []; for (let i = 0; i < n; i++) Q.push([P[i * 2], P[i * 2 + 1]]);
      if (Math.abs(A / 2) < w * d * .25 || !(pip(x, z, Q) || Math.hypot(cx - x, cz - z) < 15)) continue;
      let L = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ex = P[j * 2] - P[i * 2], ez = P[j * 2 + 1] - P[i * 2 + 1], l = Math.hypot(ex, ez); if (l > L) { L = l; axis = Math.atan2(ez, ex); } }
      break;
    }
    if (axis != null) {
      // 모델 긴 축(w >= d 이면 X)을 건물 긴 변에: 모델 X 는 회전 ry 뒤 월드 (cos ry, -sin ry)
      const base = (w >= d ? -axis : -axis + Math.PI / 2);
      const c = [base, base + Math.PI];
      ry = face == null ? c[0] : c.reduce((a, b) => Math.cos(b - face) > Math.cos(a - face) ? b : a);
      how = face == null ? 'building' : 'building+road';
    } else if (face != null) { ry = face; how = 'road'; }
  }
  ry = Math.round(((ry % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) * 1e4) / 1e4 - Math.round(Math.PI * 1e4) / 1e4;
  // 바닥 네 모서리와 가장자리 점(월드), 차도에 걸리는지
  const cs = Math.cos(ry), sn = Math.sin(ry), W = p => [x + p[0] * cs + p[1] * sn, z - p[0] * sn + p[1] * cs];
  const foot = [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [0, z0], [0, z1], [x0, 0], [x1, 0]];
  let moved = 0;
  for (let it = 0; it < 6; it++) {
    let worst = null;
    for (const p of foot) { const [px, pz] = W(p); for (const r of roads) { const [dd, qx, qz] = segD(px, pz, r[0], r[1], r[2], r[3]); const pen = r[4] + .8 - dd; if (pen > 0 && (!worst || pen > worst[0])) worst = [pen, px - qx, pz - qz]; } }
    if (!worst || moved > 12) break;
    const L = Math.hypot(worst[1], worst[2]) || 1, s = Math.min(worst[0] + .3, 12.5 - moved);
    x += worst[1] / L * s; z += worst[2] / L * s; moved += s;
  }
  if (moved) { lon = toLon(x); lat = toLat(z); }
  const corners = foot.slice(0, 4).map(W);
  demPts.push([x, z], ...corners);
  const ko = (m.name.match(/\(([^)]*)\)\s*$/) || [])[1];
  const name = KO[m.id] || (ko && /[가-힣]/.test(ko) ? ko : null) || m.name.replace(/\s*\(.*\)\s*$/, '');
  const gu = name.split(' ')[0], cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const en = m.name.replace(/\s*\([^)]*[가-힣][^)]*\)\s*$/, '');
  out.push({ id: m.id, name, en, gu, guEn: cap(romanizeKo(gu)), lat: +lat.toFixed(7), lon: +lon.toFixed(7), x, z, glb, w: +w.toFixed(2), d: +d.toFixed(2), h: +h.toFixed(2), b: [x0, x1, z0, z1].map(v => +v.toFixed(2)), ry, how, moved: +moved.toFixed(1), roadD: +(nearRoad(x, z)?.[0] ?? 999).toFixed(1) });
}
const H = JSON.parse(execFileSync('node', [path.join(ROOT, 'scripts/palaces/sample-dem.mjs')], { input: JSON.stringify(demPts), encoding: 'utf8', maxBuffer: 1 << 26 }));
out.forEach((e, i) => {
  const c = H[i * 5], lo = Math.min(...H.slice(i * 5 + 1, i * 5 + 5).filter(v => v != null));
  e.demY = c ?? 0; e.yOff = c == null || !isFinite(lo) ? 0 : +Math.max(-2, Math.min(0, lo - c - .05)).toFixed(2);
});
fs.mkdirSync(path.join(ROOT, 'build/regional-landmarks'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'build/regional-landmarks/place.json'), JSON.stringify({ out, skipped }, null, 1));
console.log(`[regional-landmarks] 놓을 것 ${out.length}, 건너뜀 ${skipped.length}`);
for (const s of skipped) console.log('  skip', s.join(': '));
for (const e of out) console.log(`  ${e.id.padEnd(40)} ${e.how.padEnd(13)} ry ${e.ry.toFixed(2).padStart(5)} moved ${e.moved} road ${e.roadD} m y ${e.demY} ${e.yOff}`);
