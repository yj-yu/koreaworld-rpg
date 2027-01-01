#!/usr/bin/env node
/**
 * build-station-exits.mjs, 역 출구 자리에 서 있던 "더미 건물"(출입구 캐노피를 건물로 등록한 작은 상자)을 실제 역 출입구로 바꾼다.
 *
 * 근거: 서울대입구역(2호선) 주변 8개 출구 자리마다 10~14 m x 4 m, 높이 기본값 8.5 m(높이 미상), 주거 등급(k 2)인 상자 건물이 보도 위,
 *   차도와 나란히 있었다(사용자 화면 2026-12-10). 같은 모양이 역 중심 110 m 안에 3개 이상 모이면 역 출구로 본다.
 *   같은 규칙을 역이 없는 자리(역마다 동서남북 700 m 옮긴 점)에 돌리면 거의 걸리지 않는다(--stats).
 *   위치는 원본 건물 데이터의 출구 캐노피 풋프린트 그대로이고, 출구 번호와 방향은 추정이다(estimate).
 *
 * 하는 일
 *   1. --detect: 청크에서 그런 상자를 찾아 data/transit/station-exit-boxes.json 에 기록(청크, 건물 번호, 중심, 길이 방향).
 *   2. 기록된 상자 건물은 꼭짓점 4개를 중심 한 점으로 모아 보이지 않게 한다(건물 순번,개수,청크 바이트 수 그대로, 워커는 넓이 0이라 그리지 않음).
 *      arch-inst 머리와 arch-map 색인의 청크 SHA를 같이 맞춘다.
 *   3. 상자가 없는 역은 역 둘레 보도 빈자리에 출구를 4개까지 추정 배치(exitsEst: 1, 실제 출구 번호,위치 아님).
 *   4. OSM 출구가 있으면 번호와 위치를 우선 사용한다. 검토한 역 시설 윤곽만 통합하고 남은 벽과 차도를 피해 배치한다.
 *      그려진 도로 면(모퉁이와 골목 어귀 포함, lib/drawn-asphalt.mjs)에 걸치면 가까운 보도 위로 옮긴다.
 *      exits: [[lat, lon, yawDeg, ref?, scale?], ...] 첫째는 도착 출구, 평면 배율 0은 건물 연결 추정. 영문명은 OSM 역 표기다.
 * 사용: node scripts/build-station-exits.mjs [--detect] [--check] [--stats]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { decodeChunk, chunkOrigin, QUANT } from '../src/chunk-decode.js';
import { stationFootprints, fitEntrance } from './lib/station-entrances.mjs';
import { drawnAsphalt } from './lib/drawn-asphalt.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), DIR = path.join(ROOT, 'public/chunks');
const BOX = path.join(ROOT, 'data/transit/station-exit-boxes.json'), ST = path.join(ROOT, 'public/data/subway-stations.json');
const INST = path.join(ROOT, 'public/data/arch-inst'), ARCH = path.join(ROOT, 'public/data/arch-map/index.json');
const arg = k => process.argv.includes(k), O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const cache = new Map(), raw = f => path.join(DIR, f + '.bin');
const chunk = (tx, tz) => {
  const k = `c_${tx}_${tz}`;
  if (!cache.has(k)) { const f = raw(k); cache.set(k, fs.existsSync(f) ? decodeChunk(new Uint8Array(fs.readFileSync(f)).buffer) : null); }
  return cache.get(k);
};
const rect = p => {
  let best = null; const n = p.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ex = p[j * 2] - p[i * 2], ez = p[j * 2 + 1] - p[i * 2 + 1], L = Math.hypot(ex, ez); if (L < .1) continue;
    const ux = ex / L, uz = ez / L; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (let k = 0; k < n; k++) { const a = p[k * 2] * ux + p[k * 2 + 1] * uz, b = -p[k * 2] * uz + p[k * 2 + 1] * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const A = (a1 - a0) * (b1 - b0); if (!best || A < best.A) best = { A, L: Math.max(a1 - a0, b1 - b0), W: Math.min(a1 - a0, b1 - b0) };
  }
  return best;
};
// 역 출구 상자 후보: 보도 위(차도 가장자리에서 1.5~7.5 m), 차도와 나란한 10~15 m x 3.5~4.8 m, 높이 기본값 8.5 m, 주거 등급
function boxesNear(x, z, R, loose = 0) {
  const out = [];
  for (let tx = Math.floor((x - R) / 500); tx <= Math.floor((x + R) / 500); tx++) for (let tz = Math.floor((z - R) / 500); tz <= Math.floor((z + R) / 500); tz++) {
    const ch = chunk(tx, tz); if (!ch) continue;
    const roads = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const r of chunk(tx + a, tz + b)?.roads || []) if (r.c <= 4) roads.push(r);
    ch.buildings.forEach((bd, i) => {
      const p = bd.pts, n = p.length / 2; if (n < 4 || n > 6 || Math.abs(bd.h - 8.5) > .05 || bd.k !== 2) return;
      let cx = 0, cz = 0, A = 0; for (let j = 0; j < n; j++) { cx += p[j * 2]; cz += p[j * 2 + 1]; const k = (j + 1) % n; A += p[j * 2] * p[k * 2 + 1] - p[k * 2] * p[j * 2 + 1]; }
      cx /= n; cz /= n; A = Math.abs(A / 2);
      if (Math.hypot(cx - x, cz - z) > R || A < 25 || A > 75) return;
      const r = rect(p); if (r.A > A * 1.25 || r.L < 9 || r.L > 15 || r.W < 3.5 || r.W > 4.8) return;
      // 길이 방향(가장 긴 변)과 나란한 차도 중 가장 가까운 것
      let bl = 0, by = 0; for (let j = 0; j < n; j++) { const k = (j + 1) % n, L = Math.hypot(p[k * 2] - p[j * 2], p[k * 2 + 1] - p[j * 2 + 1]); if (L > bl) { bl = L; by = Math.atan2(p[k * 2] - p[j * 2], p[k * 2 + 1] - p[j * 2 + 1]); } }
      let rd = 1e9, ry = 0;
      for (const rr of roads) for (let j = 2; j < rr.pts.length; j += 2) {
        const q = rr.pts, ax = q[j - 2], az = q[j - 1], dx = q[j] - ax, dz = q[j + 1] - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / L2));
        if (Math.abs(Math.cos(Math.atan2(dx, dz) - by)) < .9 - loose * .1) continue;
        const dd = Math.hypot(cx - ax - dx * t, cz - az - dz * t) - rr.w / 2; if (dd < rd) { rd = dd; ry = Math.atan2(dx, dz); }
      }
      if (rd < 1.5 - loose || rd > 7.5 + loose * 2) return;
      out.push({ f: `c_${tx}_${tz}`, i, cx: +cx.toFixed(1), cz: +cz.toFixed(1), yaw: +(((ry * 180 / Math.PI) + 360) % 360).toFixed(1), L: +r.L.toFixed(1), W: +r.W.toFixed(1) });
    });
  }
  return out;
}
const stDoc = JSON.parse(fs.readFileSync(ST, 'utf8')), stations = stDoc.stations || stDoc;
const xz = s => [(s.lon - O.lon) * O.kx, -(s.lat - O.lat) * O.kz];
// 엄격한 규칙으로 3개 이상 모인 역만, 그 역에서는 차도 거리,방향을 조금 느슨하게 한 번 더 찾는다
const pickAt = (x, z) => boxesNear(x, z, 110).length >= 3 ? boxesNear(x, z, 110, 1) : [];

if (arg('--stats')) {
  let hit = 0, nb = 0, ctl = 0;
  for (const s of stations) { const [x, z] = xz(s), c = pickAt(x, z); if (c.length) { hit++; nb += c.length; } for (const [a, b] of [[700, 700], [-700, 700], [700, -700], [-700, -700]]) ctl += pickAt(x + a, z + b).length ? .25 : 0; }
  console.log(`[station-exits] 역 ${hit}곳 상자 ${nb}개, 대조(역 없는 자리) 평균 걸림 ${ctl.toFixed(2)}곳`);
}
let rec = fs.existsSync(BOX) ? JSON.parse(fs.readFileSync(BOX, 'utf8')) : { stations: {} };
if (arg('--detect')) {
  const found = {};
  for (const s of stations) { const [x, z] = xz(s), c = pickAt(x, z); if (c.length) found[s.id] = c.sort((a, b) => Math.hypot(a.cx - x, a.cz - z) - Math.hypot(b.cx - x, b.cz - z)); }
  // 이미 숨긴 상자(넓이 0)는 다시 찾지 못하므로 기존 기록과 합친다
  for (const [id, a] of Object.entries(rec.stations)) if (!found[id]) found[id] = a;
  rec = {
    source: 'public/chunks building footprints (exit canopies stored as 8.5 m default-height boxes), detection rule in scripts/build-station-exits.mjs',
    estimate: 'positions are footprint centers; exit numbers and facing are estimates', stations: Object.fromEntries(Object.entries(found).sort()),
  };
  fs.writeFileSync(BOX, JSON.stringify(rec, null, 1) + '\n');
}
// 2. 상자 숨기기(제자리 바이트 수정)
let hidden = 0, dirty = 0, lost = 0;
const archTxt = fs.existsSync(ARCH) ? fs.readFileSync(ARCH, 'utf8') : '', archMap = archTxt ? JSON.parse(archTxt) : null, byF = new Map();
for (const a of Object.values(rec.stations)) for (const b of a) (byF.get(b.f) || byF.set(b.f, []).get(b.f)).push(b);
for (const [f, list] of byF) {
  const p = raw(f), buf = fs.readFileSync(p), dv = new DataView(buf.buffer, buf.byteOffset, buf.length), tx = dv.getInt16(6, true), tz = dv.getInt16(8, true), [ox, oz] = chunkOrigin(tx, tz);
  // 청크가 다시 만들어지면 건물 순번이 바뀐다. 순번만 믿으면 엉뚱한 건물(서울대입구 70 m 빌딩)을 숨기므로,
  // 기록된 중심 1.5 m 안에 중심이 있는 꼭짓점 4~6개 건물을 찾아 쓴다(이미 숨긴 상자는 중심 한 점).
  const cen = [];
  for (let i = 0, q = 20, bC = dv.getUint16(10, true); i < bC; i++) {
    const n = dv.getUint16(q + 4, true); let sx = 0, sz = 0;
    for (let j = 0; j < n; j++) { sx += dv.getInt16(q + 6 + j * 4, true); sz += dv.getInt16(q + 8 + j * 4, true); }
    cen.push([ox + sx / n / QUANT, oz + sz / n / QUANT, n]); q += 6 + n * 4;
  }
  const want = new Map();
  for (const b of list) {
    let bi = -1, bd = 1.5;
    cen.forEach(([x, z, n], i) => { const d = Math.hypot(x - b.cx, z - b.cz); if (n >= 4 && n <= 6 && d < bd) { bd = d; bi = i; } });
    if (bi >= 0) want.set(bi, b); else lost++;
  }
  let q = 20, ch = false;
  for (let i = 0, bC = dv.getUint16(10, true); i < bC; i++) {
    const n = dv.getUint16(q + 4, true), b = want.get(i);
    if (b) {
      const qx = Math.round((b.cx - ox) * QUANT), qz = Math.round((b.cz - oz) * QUANT);
      for (let j = 0; j < n; j++) { const o = q + 6 + j * 4; if (dv.getInt16(o, true) !== qx || dv.getInt16(o + 2, true) !== qz) { dv.setInt16(o, qx, true); dv.setInt16(o + 2, qz, true); ch = true; } }
      hidden++;
    }
    q += 6 + n * 4;
  }
  if (!ch) continue;
  dirty++;
  if (arg('--check')) continue;
  fs.writeFileSync(p, buf);
  const dg = createHash('sha256').update(buf).digest(), inst = path.join(INST, `${tx}_${tz}.bin`);
  if (fs.existsSync(inst)) { const ib = fs.readFileSync(inst); dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); }
  if (archMap?.chunks[f + '.bin']) archMap.chunks[f + '.bin'].chunkSha256 = dg.toString('hex');
}
if (archMap && dirty && !arg('--check')) fs.writeFileSync(ARCH, JSON.stringify(archMap, null, archTxt.startsWith('{\n  ') ? 2 : 0) + (archTxt.endsWith('\n') ? '\n' : ''));
// 3. 상자가 없는 역: 역 둘레 보도 위 빈자리에 출구 4개까지 추정 배치(exitsEst). 차도 가장자리에서 2.6 m, 역 중심 14~70 m,
//    캐노피(4.2 x 6.4 m)와 입구 앞 3 m가 차도,건물과 겹치지 않고, 출구끼리 역 중심에서 본 방향이 55도 넘게 벌어지게.
const pip = (x, z, p) => { let c = false; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return [Math.hypot(x - ax - dx * t, z - az - dz * t), t]; };
function estExits(x, z) {
  const R = 95, roads = [], blds = [];
  for (let tx = Math.floor((x - R) / 500); tx <= Math.floor((x + R) / 500); tx++) for (let tz = Math.floor((z - R) / 500); tz <= Math.floor((z + R) / 500); tz++) {
    const ch = chunk(tx, tz); if (!ch) continue;
    for (const r of ch.roads) if (r.w >= 2.5) for (let j = 2; j < r.pts.length; j += 2) { const q = r.pts; if (segD(x, z, q[j - 2], q[j - 1], q[j], q[j + 1])[0] < R + 20) roads.push({ c: r.c, w: r.w, ax: q[j - 2], az: q[j - 1], bx: q[j], bz: q[j + 1] }); }
    for (const b of ch.buildings) { const p = b.pts; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < p.length; k += 2) { x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]); z0 = Math.min(z0, p[k + 1]); z1 = Math.max(z1, p[k + 1]); } if (x1 - x0 > .5 && x1 > x - R - 10 && x0 < x + R + 10 && z1 > z - R - 10 && z0 < z + R + 10) blds.push({ p, x0, x1, z0, z1 }); }
  }
  const cands = [];
  for (const sg of roads) {
    if (sg.c > 4) continue;
    const dx = sg.bx - sg.ax, dz = sg.bz - sg.az, L = Math.hypot(dx, dz); if (L < 4) continue;
    const ux = dx / L, uz = dz / L, off = sg.w / 2 + 2.6;
    for (let a = 2; a < L - 2; a += 3) for (const sd of [1, -1]) {
      const cx = sg.ax + ux * a - uz * sd * off, cz = sg.az + uz * a + ux * sd * off, d = Math.hypot(cx - x, cz - z);
      if (d < 14 || d > 70) continue;
      let y = Math.atan2(ux, uz); if (Math.sin(y) * (cx - x) + Math.cos(y) * (cz - z) > 0) y += Math.PI;
      cands.push({ cx, cz, y, d, c: sg.c });
    }
  }
  cands.sort((a, b) => a.c - b.c || a.d - b.d);
  const out = [], ok = q => {
    const fx = Math.sin(q.y), fz = Math.cos(q.y), rx = fz, rz = -fx, pts = [];
    for (const [a, b] of [[3.2, 2.1], [3.2, -2.1], [-3.2, 2.1], [-3.2, -2.1], [0, 0], [0, 2.1], [0, -2.1], [-6.2, 0], [-6.2, 1.2], [-6.2, -1.2]]) pts.push([q.cx + fx * a + rx * b, q.cz + fz * a + rz * b]);
    for (const s of roads) for (const [px, pz] of pts) if (segD(px, pz, s.ax, s.az, s.bx, s.bz)[0] < s.w / 2 + .3) return false;
    for (const b of blds) { if (q.cx < b.x0 - 8 || q.cx > b.x1 + 8 || q.cz < b.z0 - 8 || q.cz > b.z1 + 8) continue; for (const [px, pz] of pts) if (pip(px, pz, b.p)) return false; }
    const an = Math.atan2(q.cz - z, q.cx - x);
    return out.every(o => Math.hypot(o.cx - q.cx, o.cz - q.cz) > 12 && Math.abs(((an - Math.atan2(o.cz - z, o.cx - x)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) > .96);
  };
  for (const q of cands) { if (out.length >= 4) break; if (ok(q)) out.push(q); }
  return out.sort((a, b) => a.d - b.d).map(q => ({ cx: +q.cx.toFixed(1), cz: +q.cz.toFixed(1), yaw: +(((q.y * 180 / Math.PI) + 720) % 360).toFixed(1), est: 1 }));
}
// 3b. OSM 출입구(data/transit/subway-entrances-osm.json, railway=subway_entrance, ref = 출구 번호, ODbL): 가장 가까운 역(400 m 안)에 붙인다.
//   OSM 점이 있는 역은 상자,추정 대신 이 자리와 번호를 쓴다. 점이 차도 위면 가까운 보도 쪽(차도 가장자리 + 2.6 m)으로 옮기고,
//   캐노피 길이 방향은 가까운 차도(등급 4 이하, 30 m 안)를 따른다. 방향 앞뒤는 아래 face 규칙(역 중심 반대쪽이 입구).
const OSMF = path.join(ROOT, 'data/transit/subway-entrances-osm.json'), osmBy = new Map();
if (fs.existsSync(OSMF)) for (const [lon, lat, ref] of JSON.parse(fs.readFileSync(OSMF, 'utf8')).e) {
  const x = (lon - O.lon) * O.kx, z = -(lat - O.lat) * O.kz; let b = null, bd = 400;
  for (const st of stations) { const [sx, sz] = xz(st), d = Math.hypot(sx - x, sz - z); if (d < bd) { bd = d; b = st; } }
  if (b) (osmBy.get(b.id) || osmBy.set(b.id, []).get(b.id)).push({ x, z, ref, d: bd });
}
function osmExits(s) {
  const L = osmBy.get(s.id); if (!L) return null;
  const out = [];
  for (const q of L) {
    let cx = q.x, cz = q.z, best = null, bd = 30;
    for (let tx = Math.floor((cx - 40) / 500); tx <= Math.floor((cx + 40) / 500); tx++) for (let tz = Math.floor((cz - 40) / 500); tz <= Math.floor((cz + 40) / 500); tz++)
      for (const r of chunk(tx, tz)?.roads || []) if (r.c <= 4 && r.w >= 2.5) for (let j = 2; j < r.pts.length; j += 2) {
        const p = r.pts, [d, t] = segD(cx, cz, p[j - 2], p[j - 1], p[j], p[j + 1]);
        if (d < bd) { bd = d; best = { ax: p[j - 2], az: p[j - 1], bx: p[j], bz: p[j + 1], t, w: r.w }; }
      }
    let y = 0;
    if (best) {
      const dx = best.bx - best.ax, dz = best.bz - best.az, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
      y = Math.atan2(ux, uz);
      const px = best.ax + dx * best.t, pz = best.az + dz * best.t, need = best.w / 2 + 2.6;
      if (bd < need) { let nx = cx - px, nz = cz - pz, nl = Math.hypot(nx, nz); if (nl < .2) { nx = -uz; nz = ux; nl = 1; } cx = px + nx / nl * need; cz = pz + nz / nl * need; }
    }
    // 같은 번호, 2 m 안 겹침은 하나만
    if (out.some(o => Math.hypot(o.cx - cx, o.cz - cz) < 2)) continue;
    out.push({ cx: +cx.toFixed(1), cz: +cz.toFixed(1), yaw: +(((y * 180 / Math.PI) + 720) % 360).toFixed(1), ref: q.ref, d: q.d });
  }
  // 첫째(상호작용 주 출구)는 역 중심에 가장 가까운 것, 나머지는 번호 순
  out.sort((a, b) => a.d - b.d);
  const [m, ...rest] = out, num = r => { const [a, b] = String(r || '999').split('-'); return +a * 100 + (+b || 0); };
  rest.sort((a, b) => num(a.ref) - num(b.ref));
  return [m, ...rest];
}
// Reviewed station-only footprints are independent of the old clustered-box
// heuristic. Re-read any changed chunks before fitting the entrances.
const axes = stationFootprints(ROOT, stations, arg('--check'));
cache.clear();
const probes = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/subway-meta.json'))).rPts;
const { mapRoads } = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json')));
const stats = { contacts: 0, onStreet: 0, moved: 0, compact: 0, linked: [], stillOnStreet: [] };
const street = await drawnAsphalt();
const names = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/transit/station-names-osm.json'))).stations;
// 4. 역 출구 목록
let withEx = 0, nEst = 0, nOsm = 0, stDirty = false;
for (const s of stations) {
  const signEn = s.id === 'sinchon-rail' ? 'Sinchon (Gyeongui)' : names[s.name]?.[1];
  if (!signEn) throw Error('Review station sign: ' + s.name);
  if (s.signEn !== signEn) { s.signEn = signEn; stDirty = true; }
  const osm = osmExits(s); if (osm) nOsm += osm.length;
  if (!osm && !rec.stations[s.id]) { const e = estExits(...xz(s)); if (e.length) { rec.stations[s.id] = e; nEst += e.length; } }
  // 캐노피 입구는 모델의 -z 쪽(역명판 아래). 차도 방향 yaw는 부호가 임의라 입구가 역 중심 반대쪽을 보도록 뒤집는다
  // (계단이 역 쪽으로 내려감, 같은 보도의 두 출구는 서로 등짐: 사용자 확인 2026-12-11, 서울대입구). 출구별 실제 방향은 추정치.
  const [sx, sz] = xz(s), face = b => { const r = b.yaw * Math.PI / 180; return Math.sin(r) * (b.cx - sx) + Math.cos(r) * (b.cz - sz) > 0 ? (b.yaw + 180) % 360 : b.yaw; };
  const a = osm || rec.stations[s.id];
  for (const b of a || []) await street.load(b.cx, b.cz, 26);
  const ex = a?.map((b, i) => {
    b.yaw = face(b);
    fitEntrance(s, b, axes.get(s.id + '/' + b.ref), chunk, probes, stats, i ? null : mapRoads, a.slice(0,i), street.share);
    const e = [+(O.lat - b.cz / O.kz).toFixed(7), +(O.lon + b.cx / O.kx).toFixed(7), +b.yaw.toFixed(1)];
    if (b.ref || b.scale != null) e.push(b.ref || null);
    if (b.scale != null) e.push(b.scale);
    return e;
  });
  if (ex) withEx++;
  if (JSON.stringify(s.exits) !== JSON.stringify(ex)) { stDirty = true; if (ex) s.exits = ex; else delete s.exits; }
  const est = !osm && a?.[0]?.est ? 1 : undefined; if (s.exitsEst !== est) { stDirty = true; if (est) s.exitsEst = 1; else delete s.exitsEst; }
}
console.log('[station-entrances]', axes.size, stats);
const note = 'OSM entrance refs, estimated canopy centres, bearings and plan scale (exit[4], 0 = assumed building link without freestanding stairs)';
if (stDoc.exitsSource !== note) { stDoc.exitsSource = note; stDirty = true; }
if (stDirty && !arg('--check')) fs.writeFileSync(ST, JSON.stringify(stDoc));
console.log(`[station-exits] 출구 상자 ${hidden}개(못 찾음 ${lost})를 역 출입구로 대체, OSM 출구 ${nOsm}개, 추정 출구 ${nEst}개, 출구 있는 역 ${withEx}곳, 바뀐 청크 ${dirty}개${stDirty ? ', 역 목록 갱신' : ''}`);
if (arg('--check') && (dirty || stDirty)) { console.error('[station-exits] 청크나 역 목록이 기록과 다릅니다. node scripts/build-station-exits.mjs 를 실행하세요.'); process.exit(1); }
