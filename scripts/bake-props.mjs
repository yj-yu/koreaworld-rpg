#!/usr/bin/env node
/**
 * bake-props.mjs, 빌드 단계 배치(bake) 공용 도우미.
 * 행은 부팅 manifest가 아니라 청크 폴더의 bake.json(public/chunks/bake.json, 런타임 assetUrl('chunks/bake.json'), 행 배열, 청크 키 순, 나중에 청크별 파일로 쪼갤 수 있게)에, FILES 이름표는 청크 폴더의 bake-meta.json(빌드 전용, 런타임은 안 받음, public/data 계약 목록 밖).
 *   정밀도: x*y,z 0.1m, yaw 0.01rad, 축척 0.01. 예전 manifest.bake,bakeMeta가 있으면 처음 실행 때 옮기고 manifest에서 지움.
 *   행 형식: [slot, x, y, z, yaw, sx?, sy?, sz?]
 *   런타임(src/props/rooftop-props.js rebuild 끝)은 반경 400m 안 행을 FILES 슬롯 InstancedMesh에 put만 한다, 배치 판정은 여기(번들 0B).
 *   행렬 = RotationY(yaw),Scale(sx, sy, sz), 위치 (x, y, z). y = 절대 높이(heightAt, 런타임 streamer.heightAt과 같은 식).
 *
 * 사용(소품 스크립트에서):
 *   import { bakeSlot, heightAt } from './bake-props.mjs';
 *   bakeSlot('school-yard', rows);   // rows = [[x, y, z, yaw, sx?, sy?, sz?], ...], 그 슬롯 행만 교체, 다른 슬롯 행은 그대로
 *   옵션: { dir: 청크 폴더(기본 public/chunks), check: true(쓰지 않고 비교, 다르면 exit 1) }, 명령줄 --dir,--check도 읽음
 * 결정적: 반올림 고정(좌표,높이 0.1, yaw 0.01, 축척 0.01), 청크 키(⌊x/500⌋, ⌊z/500⌋),행 정렬, 시각 없음 → 같은 입력이면 같은 바이트.
 * slot 번호 = FILES(src/props/rooftop-props.js) 안 이름 순서. 청크 폴더 bake-meta.json names에 구울 때의 FILES를 적고, 다음 실행에서
 *   기존 행이 가리키는 이름이 지금 FILES와 다르면 실패(FILES는 끝에만 추가할 것).
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, fineHeight, decodeTerrainOverview, terrainTileCoords, decodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';
import './lib/node-shim.mjs'; // bake 스크립트가 동적 import하는 src/ 모듈의 CSS,상대 fetch 대역(모든 bake 스크립트가 이 파일을 import)

import { PLACED, PARTNER, ALOFT } from './lib/small-fittings.mjs';
import { fitStationFixtures } from './lib/station-fixtures.mjs';
import BUKCHON from '../src/bukchon-mask.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const argv = process.argv.slice(2), ai = argv.indexOf('--dir');
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
export const FILES = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/rooftop-props-meta.json'), 'utf8')).files; // [JS-DIET-7 뒤] FILES는 public/data/rooftop-props-meta.json files

const ctx = dir => {
  const DIR = path.resolve(dir || (ai >= 0 ? argv[ai + 1] : path.join(ROOT, 'public/chunks'))), PUB = path.dirname(DIR), MAN = path.join(DIR, 'manifest.json');
  return { DIR, PUB, MAN };
};
const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };

// 런타임 streamer.heightAt과 같은 식: 1km 타일(10m) 삼각 보간, 타일 범위(n − 1.0001 셀) 밖,없는 타일은 개요 격자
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
  if (t && x >= t.x0 && z >= t.z0 && x <= t.x0 + (t.n - 1.0001) * t.cell && z <= t.z0 + (t.n - 1.0001) * t.cell) return fineHeight(t,x,z) ?? tri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z);
  return tri(O.heights, O.nx, O.nz, O.x0, O.z0, O.cell, x, z);
}

// 행 하나 → [slot, x, y, z, yaw, sx, sy, sz](뒤쪽 축척 1은 생략)
export const bakeRow = (slot, [x, y, z, yaw, sx = 1, sy = 1, sz = 1]) => {
  const r = [slot, r1(x), r1(y), r1(z), r2(yaw), r2(sx), r2(sy), r2(sz)];
  while (r.length > 5 && r[r.length - 1] === 1) r.pop();
  return r;
};

// OSM 7143825285 is a facility point, not a freestanding building on
// Yunseul's mirrors. The public entrance is against the Seoullo office.
// https://blog.naver.com/bluesoso/224476237676
// Keep drinking fountain 13714484604 at its mapped position. The apron is
// 31.057 m there, so round the foot down to 31.0 m, not the DEM at 30.7 m.
// Match only these two decimetre keys, including on fresh Overture bakes.
export function fitYunseulFixtures(name, rows) {
  if (name === 'public-toilet') return rows.filter(([x, , z]) => r1(x) !== -823.6 || r1(z) !== 1206.9);
  if (name !== 'park-drinking-fountain-illustrative-drain-grid') return rows;
  return rows.map(r => r1(r[0]) === -821.8 && r1(r[2]) === 1216.3 ? [r[0], 31, ...r.slice(2)] : r);
}

// part: 한 슬롯을 여러 스크립트가 나눠 구울 때(예: 소화전 11 = 골목 + 큰길 C107) 행 끝에 이름표를 붙여 그 이름표 행만 교체.
//   이름표는 빌드 원본 bake.json에만 있고 런타임 1km 타일 파일에선 뺌(런타임 행 형식 그대로). part 없으면 예전처럼 이름표 없는 행 = 기본 몫
const partOf = r => typeof r[r.length - 1] == 'string' ? r[r.length - 1] : undefined, bare = r => partOf(r) === undefined ? r : r.slice(0, -1);
// A facility point in Nodeul Gallery 2. The entrance faces the courtyard,
// where a freestanding 6 m cabin would cross both the stairs and the wall.
// Match the saved decimetre key even when the survey height is refined.
export function fitNodeulFixtures(name, rows) {
  if (name !== 'public-toilet') return rows;
  return rows.filter(([x, , z]) => r1(x) !== -1788.8 || r1(z) !== 5394.1);
}

export function bakeSlot(name, rows, { dir, check = argv.includes('--check'), part } = {}) {
  const slot = FILES.indexOf(name);
  if (slot < 0) throw new Error(`[bake] FILES에 '${name}' 없음, src/props/rooftop-props.js FILES 끝에 추가`);
  rows = fitNodeulFixtures(name, fitYunseulFixtures(name, rows));
  const { PUB, MAN } = ctx(dir);
  // lock: regen-bldg-derived runs independent bakes in parallel; bakeSlot reads bake.json, swaps its slot, then writes it with the tiles and index,
  //   without serializing, a later writer would wipe an earlier one's slot (lost update), and a --check could see a write half done. Directory lock (mkdir is atomic); one older than 10 minutes counts as left by a crashed run and is removed.
  const LOCK = path.join(path.dirname(MAN), '.bake.lock'), unlock = () => fs.rmSync(LOCK, { recursive: true, force: true });
  for (let i = 0; ; i++) {
    try { fs.mkdirSync(LOCK); break; } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      try { if (Date.now() - fs.statSync(LOCK).mtimeMs > 600e3) { unlock(); continue; } } catch { continue; }
      if (i === 200) console.log(`[bake] ${name}: waiting for another bake's lock (${LOCK})`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
  }
  process.once('exit', unlock); // also released when process.exit(1) is called (the --check difference path)
  try { return bakeSlotLocked(name, rows, slot, MAN, check, part); } finally { unlock(); process.removeListener('exit', unlock); }
}
// Community prop clearance: baked rows (estimated, procedural) give way to promoted community props (public/data/seoul-community-props.json,
//   keys = rooftop-props-meta.json ck). Same rule as tests/promote-local-assets.mjs: no baked row within 2.4 m of an 's' prop or 3.5 m of any other.
//   Small fittings (scripts/place-small-fittings.mjs) stand beside a hydrant, a rack or in a parking bay: that partner stays, others keep 1 m.
//   Without this, a regen after a chunk or terrain change could move a hydrant, bike station or trash bag pile onto a community prop.
let CP = null;
const communityClear = man => {
  if (!CP) {
    CP = new Map();
    const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/rooftop-props-meta.json'), 'utf8')), cf = path.join(ROOT, 'public/data/seoul-community-props.json');
    const { lat, lon, kx, kz } = man.origin;
    if (fs.existsSync(cf)) for (const site of JSON.parse(fs.readFileSync(cf, 'utf8'))) for (const k of meta.ck || []) if (!ALOFT.has(k)) for (const [la, lo] of site[k] || []) {
      const x = (lo - lon) * kx, z = (lat - la) * kz, c = Math.floor(x / 10) + ',' + Math.floor(z / 10);
      (CP.get(c) || CP.set(c, []).get(c)).push([x, z, (k === 's' ? 2.4 : PLACED.includes(k) ? 1 : 3.5) + 0.05, PARTNER[k]]);
    }
  }
  return (x, z, slot) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [px, pz, r, partner] of CP.get((Math.floor(x / 10) + i) + ',' + (Math.floor(z / 10) + j)) || []) if (slot !== partner && Math.hypot(x - px, z - pz) < r) return false; return true; };
};
// 차도 위 소품 빼기: 따로 서는 길가 소품(소화전, 우체통, 신호 제어함, 화분 등)이 차도(등급 0 ~ 3, 고가 아님) 안쪽 1 m 넘게 들어가면 버린다.
//   굽고 나서 도로가 바뀌면(서울 경계 도로 보강, 광장 재구성) 예전 행이 차로 한가운데 남았다 (예: 광화문 앞 세종대로 신호 제어함). 모든 슬롯의 행에 적용.
const ROADLESS = new Set(['seoul-hydrant', 'seoul-tree-grate', 'seoul-bollard-fence', 'sedge-planter', 'parcel-locker', 'bike-rack', 'seoul-postbox', 'seoul-signal-box', 'seoul-crosswalk-shade', 'ddareungi-station', 'seoul-subway-totem', 'seoul-vent-illustrative-side-louvers-drip-groove']);
let RG = null;
const offRoad = dir => {
  if (!RG) {
    RG = new Map();
    for (const f of fs.readdirSync(dir)) {
      if (!/^c_-?\d+_-?\d+\.bin$/.test(f)) continue;
      const b = fs.readFileSync(path.join(dir, f));
      for (const r of decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).roads) {
        if (r.c > 3 || (r.flags & RFLAG_BRIDGE) || r.w < 3) continue;
        const P = r.pts, h = r.w / 2 - 1;
        for (let i = 0; i + 3 < P.length; i += 2) {
          const s = [P[i], P[i + 1], P[i + 2], P[i + 3], h];
          for (let gx = Math.floor((Math.min(s[0], s[2]) - h) / 20); gx <= Math.floor((Math.max(s[0], s[2]) + h) / 20); gx++)
            for (let gz = Math.floor((Math.min(s[1], s[3]) - h) / 20); gz <= Math.floor((Math.max(s[1], s[3]) + h) / 20); gz++) { const k = gx * 65536 + gz; (RG.get(k) || RG.set(k, []).get(k)).push(s); }
        }
      }
    }
  }
  return (x, z) => {
    for (const [ax, az, bx, bz, h] of RG.get(Math.floor(x / 20) * 65536 + Math.floor(z / 20)) || []) {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(ax + dx * t - x, az + dz * t - z) < h) return false;
    }
    return true;
  };
};
// Wall props (gates, entrances, awnings) of buildings that a Bukchon hanok model replaces: the models bring their own gates and doors
//   (scripts/bukchon), so rows on those old walls are dropped. After a change of houses run `node scripts/bukchon/clear-gates.mjs`.
export const ON_WALL = new Set(['hanok-gate', 'villa-stair-entry', 'commercial-awning', 'seoul-convenience-front', 'building-glass-canopy']);
let BK = null;
export const onHanok = (dir, x, z) => {
  if (!BK) {
    BK = [];
    for (const k in BUKCHON) {
      const f = path.join(dir, `c_${k.replace(',', '_')}.bin`); if (!fs.existsSync(f)) continue;
      const b = fs.readFileSync(f);
      decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).buildings.forEach((q, i) => { if (BUKCHON[k][i] === '1') BK.push(q.pts); });
    }
  }
  return BK.some(P => {
    if (Math.abs(P[0] - x) > 80 || Math.abs(P[1] - z) > 80) return false;
    for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
      const dx = P[i] - P[j], dz = P[i + 1] - P[j + 1], t = Math.max(0, Math.min(1, ((x - P[j]) * dx + (z - P[j + 1]) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(P[j] + dx * t - x, P[j + 1] + dz * t - z) < .4) return true;
    }
    return false;
  });
};
function bakeSlotLocked(name, rows, slot, MAN, check, part) {
  const man = JSON.parse(fs.readFileSync(MAN, 'utf8')), size = man.chunkSize || 500, clear = communityClear(man), onWalk = offRoad(path.dirname(MAN)), keep = r => ON_WALL.has(FILES[r[0]]) ? !onHanok(path.dirname(MAN), r[1], r[3]) : !ROADLESS.has(FILES[r[0]]) || onWalk(r[1], r[3]);
  const DATA = path.join(path.dirname(MAN), 'bake.json'), META = path.join(path.dirname(MAN), 'bake-meta.json'), rd = f => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
  // 옮기기: 예전 manifest.bake(청크 키 → 행),bakeMeta가 있으면 그것이 기존 행, 쓰기 때 manifest에서 지움
  const legacy = !!man.bake, old = legacy ? Object.values(man.bake).flat() : rd(DATA) || [], names = (legacy ? man.bakeMeta : rd(META))?.names || FILES;
  for (const r of old) if (names[r[0]] !== FILES[r[0]]) throw new Error(`[bake] slot ${r[0]}: 구울 때 '${names[r[0]]}', 지금 FILES '${FILES[r[0]]}', FILES 순서가 바뀜(끝에만 추가), 모든 bake 스크립트 다시 실행`);
  const key = r => [Math.floor(r[1] / size), Math.floor(r[3] / size)], cmp = (a, b) => { const [ax, az] = key(a), [bx, bz] = key(b); return ax - bx || az - bz || a[0] - b[0] || a[1] - b[1] || a[3] - b[3] || a[2] - b[2] || a[4] - b[4]; };
  // 다른 슬롯의 예전 행도 지금 정밀도로 다시 반올림(같은 bakeRow, 이미 반올림된 행이면 그대로)
  const tag = (r, t) => t === undefined ? r : [...r, t];
  const bake = fitStationFixtures(man, [...old.filter(r => r[0] !== slot || partOf(r) !== part).map(r => tag(bakeRow(r[0], bare(r).slice(1)), partOf(r))), ...rows.map(row => tag(bakeRow(slot, row), part)).filter(r => clear(r[1], r[3], slot))].filter(keep)).sort(cmp);
  const used = bake.reduce((m, r) => r[0] > m ? r[0] : m, -1) /* [BLDG-C107] 펼침 인자는 행 6.5만 개 넘으면 호출 스택 초과, 같은 최댓값 */, meta = { names: FILES.slice(0, used + 1) }, n = bake.filter(r => r[0] === slot && partOf(r) === part).length;
  // 런타임은 1km 타일(DEM 지형 타일과 같은 격자 ⌊x/1000⌋_⌊z/1000⌋)마다 bake_{tx}_{tz}.json만 받음(플레이어 400m 안에 걸치는 타일), 행 있는 타일 키 목록 bake-tiles.json을 먼저 받아
  //   빈 타일은 요청하지 않음(404 0). bake.json은 빌드 원본(다음 굽기,trim-school-cover 등 도구가 읽음, 런타임은 안 받음). 타일 행 = bake.json 순서 그대로 나눔
  const D = path.dirname(MAN), IDX = path.join(D, 'bake-tiles.json'), T = new Map();
  for (const r of bake) { const k = Math.floor(r[1] / 1e3) + '_' + Math.floor(r[3] / 1e3); (T.get(k) || T.set(k, []).get(k)).push(bare(r)); }
  const keys = [...T.keys()].sort(), stale = fs.readdirSync(D).filter(f => /^bake_-?\d+_-?\d+\.json$/.test(f) && !T.has(f.slice(5, -5)));
  const same = !legacy && JSON.stringify(rd(DATA)) === JSON.stringify(bake) && JSON.stringify(rd(META)) === JSON.stringify(meta)
    && !stale.length && JSON.stringify(rd(IDX)) === JSON.stringify(keys) && keys.every(k => JSON.stringify(rd(path.join(D, `bake_${k}.json`))) === JSON.stringify(T.get(k)));
  if (same) { console.log(`[bake] ${name}(slot ${slot}${part ? ', ' + part : ''}) ${n}행, 변화 없음`); return { slot, n, changed: false }; }
  if (check) { console.error(`[bake] --check: ${name}(slot ${slot}) chunks/bake.json,bake-tiles.json,bake_{tx}_{tz}.json이 다름, node 해당 bake 스크립트로 다시 구울 것`); process.exit(1); }
  const put = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(v)); fs.renameSync(f + '.tmp', f); };
  put(DATA, bake); put(META, meta);
  for (const f of stale) fs.unlinkSync(path.join(D, f));
  for (const k of keys) put(path.join(D, `bake_${k}.json`), T.get(k));
  put(IDX, keys);
  if (legacy) { delete man.bake; delete man.bakeMeta; put(MAN, man); }
  console.log(`[bake] ${name}(slot ${slot}) ${n}행, 전체 ${bake.length}행, chunks/bake.json ${JSON.stringify(bake).length}B, 1km 타일 ${keys.length}개${legacy ? ', manifest.bake 옮겨 지움' : ''}`);
  return { slot, n, changed: true };
}
