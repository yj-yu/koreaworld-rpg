#!/usr/bin/env node
/**
 * bake-props.mjs — [BLDG-A48] 빌드 단계 배치(bake) 공용 도우미. 형식: manifest.bake = { "tx,tz": [[slot, x, y, z, yaw, sx?, sy?, sz?], ...] }
 *   런타임(src/props/rooftop-props.js rebuild 끝)은 반경 400m 안 행을 FILES 슬롯 InstancedMesh에 put만 한다 — 배치 판정은 여기(번들 0B).
 *   행렬 = RotationY(yaw)·Scale(sx, sy, sz), 위치 (x, y, z). y = 절대 높이(heightAt — 런타임 streamer.heightAt과 같은 식).
 *
 * 사용(소품 스크립트에서):
 *   import { bakeSlot, heightAt } from './bake-props.mjs';
 *   bakeSlot('school-yard', rows);   // rows = [[x, y, z, yaw, sx?, sy?, sz?], ...] — 그 슬롯 행만 교체, 다른 슬롯 행은 그대로
 *   옵션: { dir: 청크 폴더(기본 public/chunks), check: true(쓰지 않고 비교, 다르면 exit 1) } — 명령줄 --dir·--check도 읽음
 * 결정적: 반올림 고정(좌표·높이·축척 0.01, yaw 0.001), 청크 키·행 정렬, 시각 없음 → 같은 입력이면 같은 바이트.
 * slot 번호 = FILES(src/props/rooftop-props.js) 안 이름 순서. manifest.bakeMeta.names에 구울 때의 FILES를 적고, 다음 실행에서
 *   기존 행이 가리키는 이름이 지금 FILES와 다르면 실패(FILES는 끝에만 추가할 것).
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, decodeTerrainOverview, terrainTileCoords } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const argv = process.argv.slice(2), ai = argv.indexOf('--dir');
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
export const FILES = fs.readFileSync(path.join(ROOT, 'src/props/rooftop-props.js'), 'utf8').match(/const FILES = '([^']+)'/)[1].split(',');

const ctx = dir => {
  const DIR = path.resolve(dir || (ai >= 0 ? argv[ai + 1] : path.join(ROOT, 'public/chunks'))), PUB = path.dirname(DIR), MAN = path.join(DIR, 'manifest.json');
  return { DIR, PUB, MAN };
};
const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };

// 런타임 streamer.heightAt과 같은 식: 1km 타일(10m) 삼각 보간, 타일 범위(n − 1.0001 셀) 밖·없는 타일은 개요 격자
const tri = (H, nx, nz, x0, z0, cell, x, z) => {
  let fx = (x - x0) / cell, fz = (z - z0) / cell;
  fx = Math.min(Math.max(fx, 0), nx - 1.0001); fz = Math.min(Math.max(fz, 0), nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const ha = H[j * nx + i], hb = H[j * nx + i + 1], hc = H[(j + 1) * nx + i], hd = H[(j + 1) * nx + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
};
let T = null;
export function heightAt(x, z, dir) {
  if (!T) { const { PUB, MAN } = ctx(dir), man = JSON.parse(fs.readFileSync(MAN, 'utf8')); T = { PUB, man, OV: decodeTerrainOverview(buf(path.join(PUB, man.terrain.overview))), tiles: new Map() }; }
  const [tx, tz] = terrainTileCoords(x, z), k = tx + ',' + tz;
  if (!T.tiles.has(k)) { const f = path.join(T.PUB, T.man.terrain.template.replace('{tx}', tx).replace('{tz}', tz)); T.tiles.set(k, fs.existsSync(f) ? decodeTerrainTile(buf(f)) : null); }
  const t = T.tiles.get(k), O = T.OV;
  if (t && x >= t.x0 && z >= t.z0 && x <= t.x0 + (t.n - 1.0001) * t.cell && z <= t.z0 + (t.n - 1.0001) * t.cell) return tri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z);
  return tri(O.heights, O.nx, O.nz, O.x0, O.z0, O.cell, x, z);
}

// 행 하나 → [slot, x, y, z, yaw, sx, sy, sz](뒤쪽 축척 1은 생략)
export const bakeRow = (slot, [x, y, z, yaw, sx = 1, sy = 1, sz = 1]) => {
  const r = [slot, r2(x), r2(y), r2(z), r3(yaw), r2(sx), r2(sy), r2(sz)];
  while (r.length > 5 && r[r.length - 1] === 1) r.pop();
  return r;
};

export function bakeSlot(name, rows, { dir, check = argv.includes('--check') } = {}) {
  const slot = FILES.indexOf(name);
  if (slot < 0) throw new Error(`[bake] FILES에 '${name}' 없음 — src/props/rooftop-props.js FILES 끝에 추가`);
  const { MAN } = ctx(dir), man = JSON.parse(fs.readFileSync(MAN, 'utf8')), size = man.chunkSize || 500;
  const old = man.bake || {}, names = man.bakeMeta?.names || FILES;
  for (const list of Object.values(old)) for (const r of list) if (names[r[0]] !== FILES[r[0]]) throw new Error(`[bake] slot ${r[0]}: 구울 때 '${names[r[0]]}', 지금 FILES '${FILES[r[0]]}' — FILES 순서가 바뀜(끝에만 추가), 모든 bake 스크립트 다시 실행`);
  const by = {};
  for (const [k, list] of Object.entries(old)) { const keep = list.filter(r => r[0] !== slot); if (keep.length) by[k] = keep; }
  for (const row of rows) { const r = bakeRow(slot, row), k = Math.floor(r[1] / size) + ',' + Math.floor(r[3] / size); (by[k] ||= []).push(r); }
  const bake = {};
  for (const k of Object.keys(by).sort()) bake[k] = by[k].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[3] - b[3] || a[2] - b[2] || a[4] - b[4]);
  const used = Math.max(-1, ...Object.values(bake).flat().map(r => r[0])), meta = { names: FILES.slice(0, used + 1) };
  const n = Object.values(bake).reduce((s, l) => s + l.filter(r => r[0] === slot).length, 0);
  if (JSON.stringify(man.bake) === JSON.stringify(bake) && JSON.stringify(man.bakeMeta) === JSON.stringify(meta)) { console.log(`[bake] ${name}(slot ${slot}) ${n}행 — 변화 없음`); return { slot, n, changed: false }; }
  if (check) { console.error(`[bake] --check: ${name}(slot ${slot}) manifest.bake가 다름 — node 해당 bake 스크립트로 다시 구울 것`); process.exit(1); }
  man.bake = bake; man.bakeMeta = meta;
  const t = MAN + '.baketmp'; fs.writeFileSync(t, JSON.stringify(man)); fs.renameSync(t, MAN);
  console.log(`[bake] ${name}(slot ${slot}) ${n}행 · ${Object.keys(bake).length}청크 · bake ${JSON.stringify(bake).length}B`);
  return { slot, n, changed: true };
}
