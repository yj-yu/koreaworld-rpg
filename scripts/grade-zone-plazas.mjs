#!/usr/bin/env node
/**
 * grade-zone-plazas.mjs — 캠퍼스 존 광장 지반 정지 (데이터 단계, 런타임 JS 0 B).
 *
 * 입력: public/zones/<id>.json 가운데 monuments[].plaza.poly 가 있는 모든 존. 광장마다 정지 구역은
 *   광장 외곽 + 그 20 m 안을 지나는 차로 표시 차도(class ≤ 2) 띠다. 좌표를 스크립트에 적지 않는다.
 * 규칙, DEM 타일 정점마다 (10 m 격자, halo 포함; 평탄 여유 10 m 는 flatten-school-yards.mjs 와 같다):
 *   1. d = 광장 외곽 또는 차도 띠(중심선 ± 폭/2)까지의 거리. 안쪽은 0.
 *   2. 목표 높이 T = 정지 구역 안 2 m 격자 지반의 중앙값(0.1 m 반올림), 변경 전에 한 번 계산.
 *   3. d ≤ 10 m 는 T 로 평탄. 그 밖은 T 에서 벗어난 양을 제한한다: T 보다 높은 쪽(산자락 절토)은 (d − 10) × CUT,
 *      낮은 쪽(차도,보도 성토)은 (d − 10) × FILL 까지. 새 높이 = T + clamp(orig − T, −fill, +cut). 범위 안의 정점은 그대로 둔다.
 *      차도가 이어지는 낮은 쪽을 완만하게(1:10) 잡아 광장 앞뒤 차도에 턱이 생기지 않게 한다. 영향 한계는 REACH = 60 m.
 *   4. 광장 안 또는 차도 띠 2 m 이내 정점의 피복은 0(시가)으로 찍어 절차적 수목이 포장 위에 서지 않게 한다.
 * 개요(terrain_overview)는 바꾸지 않는다. 타일 안의 광장만 다루고 개요는 타일 밖 폴백이다.
 * estimated: 평탄 광장은 절차적 가정이다(원본 DEM 은 10 m SRTM 계열). 측량 자료 없음.
 * 결정적이고 멱등: 제한(clamp)은 두 번 적용해도 같고, 평탄해진 뒤의 중앙값도 T 그대로라 두 번째 실행은 타일을 바꾸지 않는다.
 *
 * Usage: node scripts/grade-zone-plazas.mjs [--check]   (--check: 타일이 바뀔 상태면 exit 1)
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { SEOUL_ORIGIN as O } from '../src/districts.js';
import { plazaDistance } from './lib/snu-gate-plaza.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public'), CHECK = process.argv.includes('--check'), CUT = .5, FILL = .1, REACH = 60;
const man = JSON.parse(fs.readFileSync(path.join(PUB, 'chunks/manifest.json'), 'utf8'));
const buf = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const tfile = (tx, tz) => path.join(PUB, man.terrain.template.replace('{tx}', tx).replace('{tz}', tz));
const TL = new Map(), dirty = new Set();
const tileOf = k => { if (!TL.has(k)) { const [tx, tz] = k.split(',').map(Number); TL.set(k, decodeTerrainTile(buf(tfile(tx, tz)))); } return TL.get(k); };

for (const f of fs.readdirSync(path.join(PUB, 'zones')).filter(f => f.endsWith('.json')).sort()) {
  const doc = JSON.parse(fs.readFileSync(path.join(PUB, 'zones', f), 'utf8'));
  for (const m of doc.monuments || []) if (m.plaza?.poly) grade(doc, m, f);
}
if (CHECK) process.exit(dirty.size ? 1 : 0);
for (const k of [...dirty].sort()) { const t = TL.get(k); fs.writeFileSync(tfile(t.tx, t.tz), Buffer.from(encodeTerrainTile({ tx: t.tx, tz: t.tz, cell: t.cell, n: t.n, halo: t.halo, heights: t.heights, cover: t.cover }))); }

function grade(doc, m, file) {
  // src/zones.js buildProceduralCampus 의 toW 와 같은 식. from: 앞쪽 [class, 폭] 은 그대로 둔다.
  const [lon0, lat0] = doc.origin, ox = (lon0 - O.lon) * O.kx, oz = -(lat0 - O.lat) * O.kz, sx = 111320 * Math.cos(lat0 * Math.PI / 180) / O.kx, sz = 111327.28 / O.kz;
  const toW = (p, from = 0) => p.map((v, i) => i < from ? v : (i - from) & 1 ? oz + v * sz : ox + v * sx);
  const poly = toW(m.plaza.poly);
  const roads = (doc.roads || []).filter(r => r[0] <= 2).map(r => toW(r, 2)).filter(r => { for (let i = 2; i < r.length; i += 2) if (plazaDistance(r[i], r[i + 1], poly) <= 20) return true; return false; });
  const dist = (x, z) => plazaDistance(x, z, poly, roads);
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const p of [poly, ...roads.map(r => r.slice(2))]) for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
  // 영향 상자(외곽 + REACH)에 2정점 halo 까지 걸치는 타일
  const tiles = man.terrain.tiles.map(k => k.split(',').map(Number)).filter(([tx, tz]) => x0 - REACH < tx * 1000 + 1030 && x1 + REACH > tx * 1000 - 30 && z0 - REACH < tz * 1000 + 1030 && z1 + REACH > tz * 1000 - 30 && fs.existsSync(tfile(tx, tz)))
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([tx, tz]) => tileOf(tx + ',' + tz));
  // streamer.heightAt 과 같은 삼각 보간
  const hAt = (x, z) => {
    const t = tiles.find(t => x >= t.tx * 1000 && x < t.tx * 1000 + 1000 && z >= t.tz * 1000 && z < t.tz * 1000 + 1000);
    if (!t) return NaN;
    const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, H = t.heights, n = t.n;
    const a = H[j * n + i], b = H[j * n + i + 1], c = H[(j + 1) * n + i], d = H[(j + 1) * n + i + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  };
  const S = [];
  for (let z = z0; z <= z1; z += 2) for (let x = x0; x <= x1; x += 2) if (!dist(x, z)) { const h = hAt(x, z); if (h === h) S.push(h); }
  if (!S.length) { console.log(`[grade-zone-plazas] ${file} ${m.name}: DEM 타일 밖, 건너뜀`); return; }
  S.sort((a, b) => a - b);
  const T = Math.round(S[S.length >> 1] * 10) / 10;

  let vChanged = 0, cChanged = 0, maxD = 0;
  for (const t of tiles) {
    const H = t.heights, C = t.cover;
    let ch = 0;
    for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) {
      const x = t.x0 + i * t.cell, z = t.z0 + j * t.cell;
      if (x < x0 - REACH || x > x1 + REACH || z < z0 - REACH || z > z1 + REACH) continue;
      const d = dist(x, z), q = j * t.n + i;
      if (d <= 2 && C[q] !== 0) { C[q] = 0; cChanged++; ch++; }
      if (d >= REACH) continue;
      const e = Math.max(0, d - 10), nh = Math.round((T + Math.max(-e * FILL, Math.min(e * CUT, H[q] - T))) * 10) / 10;
      if (Math.abs(nh - H[q]) < 0.05) continue;
      maxD = Math.max(maxD, Math.abs(nh - H[q])); H[q] = nh; vChanged++; ch++;
    }
    if (ch) dirty.add(t.tx + ',' + t.tz);
  }
  console.log(`[grade-zone-plazas] ${file} ${m.name}: target ${T} m (median of ${S.length} samples, range ${S[0].toFixed(1)}–${S[S.length - 1].toFixed(1)} m), heights changed ${vChanged}, cover stamped ${cChanged}, max change ${maxD.toFixed(1)} m${CHECK ? ' [check]' : ''}`);
}
