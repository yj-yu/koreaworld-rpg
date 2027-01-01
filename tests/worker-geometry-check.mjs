// 워커 지오메트리 자동 검사, src/chunk-worker.js를 node에서 가짜 self로 구동해 실청크 Near 출력(det/wall)을 검사한다.
// 번들에 포함되지 않는 테스트 스크립트(소스 수정 0).
//
// 사용:
//   node tests/worker-geometry-check.mjs                 # 대표 12청크(도심,주거,공장), 위반 1건이라도 있으면 exit 1
//   node tests/worker-geometry-check.mjs --all           # public/chunks의 모든 c_*.bin
//   node tests/worker-geometry-check.mjs --chunks c_0_0,c_1_1
//   node tests/worker-geometry-check.mjs --ref origin/main   # 다른 브랜치 워커(git show로 .agent-shots/worker-<이름>/ 에 꺼냄, checkout 없음)
//   node tests/worker-geometry-check.mjs --worker path/to/chunk-worker.js
//   --report-only : 위반이 있어도 exit 0   --json : 마지막 줄에 요약 JSON   --sig <문자열> : 대표 좌표를 그 서명만으로 거름
//   --threads N   : 청크 병렬 처리 스레드 수(worker_threads, 최대 8, 기본 min(8, CPU 수, 청크 수); 1이면 메인 스레드에서 직렬 실행)
//
// 기준선(baseline) 모드, 기존 결함이 있는 상태에서 '새로 늘어난 위반'만 막기 위한 회귀 게이트:
//   node tests/worker-geometry-check.mjs --ref origin/main --write-baseline            # → tests/worker-geometry-baseline.json
//   node tests/worker-geometry-check.mjs --write-baseline path.json                    # 파일 지정(기본은 --all 범위)
//   node tests/worker-geometry-check.mjs --baseline                                    # 작업 트리 워커를 기준선과 비교
//   node tests/worker-geometry-check.mjs --baseline path.json --ref origin/feat/x      # 다른 브랜치 비교
//  , 기준선 JSON = 유형별 총계 + 유형,서명(buf/detail/색)별 건수, 생성 워커(ref,커밋),청크 범위 기록
//  , --baseline: 어느 유형,서명이든 기준선보다 늘면 exit 1(늘어난 항목 출력), 같거나 줄면 exit 0(줄어든 항목 출력).
//     청크 범위는 기준선과 같게 자동 선택(--all로 만든 기준선이면 --all), --chunks로 다른 범위를 주면 exit 2. 검사 청크 수가 다르면(데이터 재생성) 경고.
//     기준선 파일이 없으면 exit 2. 워커 오류(빌드 실패 청크)도 exit 2.
//  , 서명 = `${buf} detail=${2|10000|-10000|var|-} ${colored|grayX.X}`, 정점색이 무채색이면 회색도 0.1 단위, detail은 기능 상수(2,±10000)만 구분하고
//     나머지(외벽 정점의 지반 위 높이처럼 연속값)는 var로 묶어 음영,높이 미세 변화에 기준선이 흔들리지 않게 함
//
// 검사 (Near LOD):
//   (1) underground : det 정점 y < 지형 높이 − 0.05m (워커와 같은 DEM 타일,개요 샘플, 같은 보간식)
//   (2) inBuilding  : det 삼각형 중심이 건물 풋프린트 안(변에서 0.05m 이상 안쪽)이고 그 건물 지붕(top) − 0.05m보다 낮음
//                    , 풋프린트,top은 워커가 내보내는 충돌체(coll) 그대로 사용, 물탱크(tank:1),보조 충돌 띠(bx/bz 보유) 제외
//                    , 자기 건물인지 구분할 정보가 출력에 없어 '같은 건물 벽 속으로 묻힘'(오목 외벽 관통)도 함께 잡힌다
//   (3) lowOverRoad : det 정점이 차도(c≤4, 교량 제외) 폭 안이면서 지면 + 2.4m 미만
//   (4) flippedNormal: det*wall 삼각형의 기하 법선(인덱스 순서)과 정점 법선 내적 < 0 (정점 하나라도)
//   삼각형이 참조하지 않는 det 정점은 렌더되지 않으므로 (1)(3)에서 빼고 orphanVerts로 따로 센다.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a); // [6c7b890f] 워커가 전역 postMessage 직접 호출

const SELF = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(SELF), '..');
const CHUNK_DIR = path.join(ROOT, 'public/chunks');
const DEFAULT_BASELINE = path.join(ROOT, 'tests/worker-geometry-baseline.json');
const DEFAULT_CHUNKS = [
  // 도심,상업
  'c_0_0', 'c_-1_1', 'c_1_1', 'c_2_0', 'c_7_-1',
  // 주거(다세대 밀집,저층 아파트,경사지)
  'c_-17_17', 'c_15_-8', 'c_-10_19', 'c_-12_-10', 'c_-10_-13',
  // 공장,창고
  'c_14_5', 'c_-16_21',
];
const TYPES = ['underground', 'inBuilding', 'lowOverRoad', 'flippedNormal'];
const EPS_UNDER = 0.05, EPS_IN = 0.05, ROAD_CLEAR = 2.4, MAX_SAMPLES = 10;
const r2 = v => Math.round(v * 100) / 100;

// ════════════════ 청크 검사기 (스레드마다 1회 생성, 워커 모듈 재사용) ════════════════
async function createChecker(workerPath, sigFilter, fixtures = {}) {
  const workerDir = fixtures.sourceDir || path.dirname(workerPath);
  // 디코더는 워커와 같은 폴더의 chunk-format.js(그 브랜치 버전)를 쓴다
  const { decodeChunk, decodeTerrainTile, decodeTerrainOverview, RFLAG_BRIDGE, ROOF_PALETTE } = await import(pathToFileURL(path.join(workerDir, 'chunk-format.js')).href);
  let lastMsg = null;
  globalThis.self = { postMessage: m => { lastMsg = m; }, location: { href: pathToFileURL(workerPath).href } }; // 병합: main 워커 init이 self.location 기준 데이터 fetch(노드 file: fetch 실패는 워커가 무시)
  globalThis.postMessage = (...a) => globalThis.self.postMessage(...a); // 6c7b890f: 워커가 전역 postMessage를 씀, 목은 self로 보냄
  await import(pathToFileURL(workerPath).href);
  const send = async msg => { lastMsg = null; await self.onmessage({ data: msg }); return lastMsg; };

  const manifest = JSON.parse(fs.readFileSync(path.join(CHUNK_DIR, 'manifest.json'), 'utf8'));
  const ab = file => { const b = fs.readFileSync(file); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const ovFile = path.join(ROOT, 'public', manifest.terrain?.overview || 'chunks/terrain_overview.bin');
  const ovBuf = fs.existsSync(ovFile) ? ab(ovFile) : null;
  const OV = ovBuf ? decodeTerrainOverview(ovBuf) : null;
  // 워커 상수 표는 같은 폴더 worker-tables.js(있는 버전만)에서 init으로, 이전 ref 워커는 표를 내장
  const tablesFile = path.join(workerDir, 'worker-tables.js');
  const tables = fixtures.sourceDir
    ? JSON.parse(fs.readFileSync(path.join(ROOT, 'dist/data/worker-tables.json'), 'utf8'))
    : fs.existsSync(tablesFile) ? (await import(pathToFileURL(tablesFile).href)).WORKER_TABLES : undefined;
  await send({ type: 'init', grid: manifest.grid, overview: OV, roofPalette: ROOF_PALETTE, tables, hanBridges: fixtures.hanBridges });
  const tileTpl = manifest.terrain?.template || 'chunks/height_{tx}_{tz}.bin';
  const tileCache = new Map(); // 같은 1000m DEM 타일(청크 2×2)을 다시 읽고 디코딩하지 않게

  // ── 워커 heightAt과 같은 샘플링(src/chunk-worker.js sampleGridHeight/heightAt 복제) ──
  function sampleGridHeight(grid, x, z) {
    let fx = (x - grid.x0) / grid.cell, fz = (z - grid.z0) / grid.cell;
    fx = Math.min(Math.max(fx, 0), grid.nx - 1.0001); fz = Math.min(Math.max(fz, 0), grid.nz - 1.0001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = grid.nx, H = grid.heights;
    const ha = H[j * n + i], hb = H[j * n + i + 1], hc = H[(j + 1) * n + i], hd = H[(j + 1) * n + i + 1];
    return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
  }
  function makeHeightAt(tile) {
    return (x, z) => {
      if (tile) {
        const fx = (x - tile.x0) / tile.cell, fz = (z - tile.z0) / tile.cell;
        if (fx >= 0 && fz >= 0 && fx <= tile.n - 1.0001 && fz <= tile.n - 1.0001) {
          const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = tile.n, H = tile.heights;
          const ha = H[j * n + i], hb = H[j * n + i + 1], hc = H[(j + 1) * n + i], hd = H[(j + 1) * n + i + 1];
          return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
        }
      }
      return OV ? sampleGridHeight(OV, x, z) : 0;
    };
  }

  // ── 공간 색인 (25m 격자) ──
  const GS = 25;
  function gridIndex(items, bbox) {
    const g = new Map();
    for (const it of items) {
      const [x0, z0, x1, z1] = bbox(it);
      for (let i = Math.floor(x0 / GS); i <= Math.floor(x1 / GS); i++)
        for (let j = Math.floor(z0 / GS); j <= Math.floor(z1 / GS); j++) {
          const k = i * 100003 + j;
          (g.get(k) || g.set(k, []).get(k)).push(it);
        }
    }
    return (x, z) => g.get(Math.floor(x / GS) * 100003 + Math.floor(z / GS)) || [];
  }
  // 점이 다각형 안이고 모든 변에서 m 이상 떨어져 있는지
  function insideBy(P, x, z, m) {
    const n = P.length >> 1;
    let inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    }
    if (!inside) return false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = P[i * 2], zi = P[i * 2 + 1], dx = P[j * 2] - xi, dz = P[j * 2 + 1] - zi, L = dx * dx + dz * dz;
      const t = L ? Math.max(0, Math.min(1, ((x - xi) * dx + (z - zi) * dz) / L)) : 0;
      if (Math.hypot(xi + t * dx - x, zi + t * dz - z) < m) return false;
    }
    return true;
  }

  // 한 청크 검사 → { name, ok, err?, detTris, wallTris, orphanVerts, bySig:{type:{sig:n}}, samples:{type:[...]} }
  return async function checkChunk(name, hashLod) {
    const tStart = performance.now();
    const out = { name, ok: false, detTris: 0, wallTris: 0, orphanVerts: 0, bySig: {}, samples: {} };
    for (const t of TYPES) { out.bySig[t] = {}; out.samples[t] = []; }
    const file = path.join(CHUNK_DIR, name + '.bin');
    if (!fs.existsSync(file)) { out.err = '파일 없음'; out.skip = true; return out; }
    const hit = (type, x, y, z, note) => {
      const k = sig(note);
      out.bySig[type][k] = (out.bySig[type][k] || 0) + 1;
      if (out.samples[type].length < MAX_SAMPLES && (!sigFilter || k.includes(sigFilter))) out.samples[type].push({ chunk: name, x: r2(x), y: r2(y), z: r2(z), ...(note || {}) });
    };
    const buf = ab(file);
    const ch = decodeChunk(buf.slice(0));
    const ttx = Math.floor(ch.tx / 2), ttz = Math.floor(ch.tz / 2); // streamer.runChunkJob과 같은 1000m 타일 선택
    const tKey = ttx + ',' + ttz;
    let tc = tileCache.get(tKey);
    if (!tc) {
      const tFile = path.join(ROOT, 'public', tileTpl.replace('{tx}', ttx).replace('{tz}', ttz));
      const raw = fs.existsSync(tFile) ? ab(tFile) : null;
      tc = { raw, heightAt: makeHeightAt(raw ? decodeTerrainTile(raw) : null) };
      tileCache.set(tKey, tc);
      if (tileCache.size > 16) tileCache.delete(tileCache.keys().next().value);
    }
    const tb = performance.now();
    const res = await send({ type: 'build', id: 1, key: name, lod: hashLod || 'near', buffer: buf, demBuf: tc.raw ? tc.raw.slice(0) : null });
    out.buildMs = performance.now() - tb;
    if (!res || res.type !== 'built') { out.err = res?.message || '응답 없음'; return out; }
    if (hashLod) {
      const hash = createHash('sha256');
      let buffers = 0;
      function visit(value, keys) {
        if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) {
          const bytes = ArrayBuffer.isView(value)
            ? Buffer.from(value.buffer, value.byteOffset, value.byteLength)
            : Buffer.from(value);
          hash.update(JSON.stringify([keys, value.constructor.name, bytes.length])).update(bytes);
          buffers++;
        } else if (value && typeof value === 'object') {
          for (const key of Object.keys(value).sort()) visit(value[key], [...keys, key]);
        }
      }
      visit(res, []);
      return { name, lod: hashLod, buffers, sha256: hash.digest('hex') };
    }
    out.ok = true;
    const heightAt = tc.heightAt;

    // 건물 풋프린트만: 물탱크(tank),충돌 전용 보조 항목(bx/bz로 소속 건물을 가리키는 항목, 예: 파라펫 띠)은 제외
    const blds = (res.coll || []).filter(c => !c.tank && !c.ledge && c.bx === undefined && c.pts && c.pts.length >= 6); // 병합: FUN-10 디딤판 제외(가드 값 무변경)
    const bAt = gridIndex(blds, c => [c.x0, c.z0, c.x1, c.z1]);
    const roads = [];
    for (const r of ch.roads) {
      if (r.c > 4 || (r.flags & RFLAG_BRIDGE)) continue;
      const P = r.pts, hw = r.w * 0.5;
      for (let i = 0; i + 3 < P.length; i += 2) roads.push([P[i], P[i + 1], P[i + 2], P[i + 3], hw]);
    }
    const rAt = gridIndex(roads, ([ax, az, bx, bz, hw]) => [Math.min(ax, bx) - hw, Math.min(az, bz) - hw, Math.max(ax, bx) + hw, Math.max(az, bz) + hw]);
    const onRoad = (x, z) => rAt(x, z).some(([ax, az, bx, bz, hw]) => {
      const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
      const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
      return Math.hypot(ax + t * dx - x, az + t * dz - z) < hw;
    });

    for (const [bufName, g] of [['det', res.det], ['wall', res.wall]]) {
      if (!g) continue;
      const { pos, norm, idx, col, detail } = g;
      // 표본에 정점색,detail을 붙여 어느 기능이 만든 면인지 추적(예: 발코니 detail 2, 박스 소품,파라펫 10000)
      const tag = v => ({ buf: bufName, col: [col[v * 3], col[v * 3 + 1], col[v * 3 + 2]].map(r2), detail: detail ? r2(detail[v]) : undefined });
      const isDet = bufName === 'det';
      if (isDet) {
        out.detTris += idx.length / 3;
        // (1)(3) 정점 단위, 같은 정점 반복 보고 방지 위해 정점 인덱스로 1회
        const used = new Uint8Array(pos.length / 3);
        for (const i of idx) used[i] = 1;
        for (let v = 0; v < pos.length / 3; v++) {
          if (!used[v]) { out.orphanVerts++; continue; }
          const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], gnd = heightAt(x, z);
          if (y < gnd - EPS_UNDER) hit('underground', x, y, z, { below: r2(gnd - y), ...tag(v) });
          if (y < gnd + ROAD_CLEAR && onRoad(x, z)) hit('lowOverRoad', x, y, z, { clear: r2(y - gnd), ...tag(v) });
        }
      } else out.wallTris += idx.length / 3;
      for (let t = 0; t < idx.length; t += 3) {
        const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
        const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
        const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        // (4) 퇴화 삼각형(면적≈0)은 제외, 핫 루프라 배열,객체 할당 없이 정점 셋을 직접 검사
        if (nx * nx + ny * ny + nz * nz > 1e-12) {
          const q = nx * norm[a] + ny * norm[a + 1] + nz * norm[a + 2] < 0 ? a : nx * norm[b] + ny * norm[b + 1] + nz * norm[b + 2] < 0 ? b : nx * norm[c] + ny * norm[c + 1] + nz * norm[c + 2] < 0 ? c : -1;
          if (q >= 0) hit('flippedNormal', (pos[a] + pos[b] + pos[c]) / 3, (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3, (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3, tag(q / 3));
        }
        // (2) det만
        if (isDet) {
          const cx = (pos[a] + pos[b] + pos[c]) / 3, cy = (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3, cz = (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3;
          for (const B of bAt(cx, cz)) {
            if (cx < B.x0 || cx > B.x1 || cz < B.z0 || cz > B.z1 || cy >= B.top - EPS_IN) continue;
            if (insideBy(B.pts, cx, cz, EPS_IN)) { hit('inBuilding', cx, cy, cz, { roofTop: r2(B.top), depth: r2(B.top - cy), ...tag(idx[t]) }); break; }
          }
        }
      }
    }
    out.ms = performance.now() - tStart;
    return out;
  };
}

// 기능 추적,기준선 비교용 서명 (위 머리말 참고)
function sig(n) {
  if (!n) return '?';
  const d = n.detail;
  const dk = d === undefined ? '-' : Math.abs(d) >= 5000 ? String(Math.round(d)) : d === 2 ? '2' : 'var';
  const gray = n.col && Math.max(...n.col) - Math.min(...n.col) < 0.02;
  return `${n.buf} detail=${dk} ${gray ? 'gray' + (Math.round(n.col[0] * 10) / 10).toFixed(1) : 'colored'}`;
}

// ════════════════ worker_threads 자식: 청크 이름을 받아 결과를 돌려줌 ════════════════
if (!isMainThread) {
  const check = await createChecker(workerData.workerPath, workerData.sigFilter);
  parentPort.on('message', async m => {
    if (m === null) { parentPort.close(); return; }
    const results = [];
    for (const name of m) results.push(await check(name));
    parentPort.postMessage(results);
  });
  parentPort.postMessage('ready');
} else {
  await main();
}

async function main() {
  const args = process.argv.slice(2);
  const flag = n => args.includes(n);
  const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
  // 값이 선택인 옵션(--write-baseline [파일], --baseline [파일])
  const optFile = n => { const i = args.indexOf(n); if (i < 0) return null; const v = args[i + 1]; return v && !v.startsWith('--') ? path.resolve(v) : DEFAULT_BASELINE; };
  const reportOnly = flag('--report-only');
  const SIG_FILTER = opt('--sig'); // 표본(대표 좌표)을 서명 부분 문자열로 거름, 예: --sig 'detail=10000' (건수는 그대로)
  const writeBase = optFile('--write-baseline');
  const baseFile = optFile('--baseline');

  // ── 워커 소스 결정 (기본: 작업 트리 src/) ──
  function extractRef(ref) {
    const name = ref.replace(/^origin\//, '').replace(/[^\w.-]+/g, '-');
    const dir = path.join(ROOT, '.agent-shots', `worker-${name}`);
    fs.mkdirSync(dir, { recursive: true });
    const todo = ['chunk-worker.js', 'chunk-format.js', 'worker-tables.js'], seen = new Set(); // 상수 표(워커가 import하지 않음, 있으면 함께 꺼냄)
    while (todo.length) {
      const f = todo.pop();
      if (seen.has(f)) continue;
      seen.add(f);
      let src;
      try { src = execFileSync('git', ['show', `${ref}:src/${f}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] }); }
      catch (e) { if (f === 'worker-tables.js') { fs.rmSync(path.join(dir, f), { force: true }); continue; } throw e; } // 표 분리 이전 ref
      fs.writeFileSync(path.join(dir, f), src);
      for (const m of src.matchAll(/(?:from\s+|new URL\()['"]\.\/([\w./-]+\.js)(?:\?no-inline)?['"]/g)) todo.push(m[1]);
    }
    return path.join(dir, 'chunk-worker.js');
  }
  const ref = opt('--ref');
  const workerPath = ref ? extractRef(ref) : path.resolve(opt('--bundle') || opt('--worker') || path.join(ROOT, 'src/chunk-worker.js'));
  const gitSha = r => { try { return execFileSync('git', ['rev-parse', '--short', r], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return null; } };
  const label = ref ? `${ref} (${gitSha(ref)})` : opt('--worker') ? path.relative(ROOT, workerPath) : `working-tree (HEAD ${gitSha('HEAD')}${execFileSync('git', ['status', '--porcelain', 'src'], { cwd: ROOT, encoding: 'utf8' }).trim() ? ' + 수정' : ''})`;

  // ── 청크 범위 ──
  const allChunks = () => fs.readdirSync(CHUNK_DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).map(f => f.slice(0, -4)).sort();
  let base = null;
  if (baseFile) {
    if (!fs.existsSync(baseFile)) { console.error(`[baseline] 기준선 파일 없음: ${path.relative(ROOT, baseFile)}, --write-baseline으로 먼저 생성`); process.exit(2); }
    base = JSON.parse(fs.readFileSync(baseFile, 'utf8'));
  }
  let chunks, chunkSet;
  if (opt('--chunks')) { chunks = opt('--chunks').split(',').map(s => s.trim().replace(/\.bin$/, '')); chunkSet = chunks; }
  else if (flag('--all') || writeBase || (base && base.chunkSet === 'all')) { chunks = allChunks(); chunkSet = 'all'; }
  else if (base && Array.isArray(base.chunkSet)) { chunks = base.chunkSet; chunkSet = chunks; }
  else { chunks = DEFAULT_CHUNKS; chunkSet = chunks; }
  if (base && JSON.stringify(base.chunkSet) !== JSON.stringify(chunkSet)) {
    // 일부 청크만 비교하면 증가가 있어도 '늘어난 항목 없음'처럼 보이므로 거부
    console.error(`[baseline] 청크 범위가 기준선과 다름(기준선 ${Array.isArray(base.chunkSet) ? base.chunkSet.length + '개 목록' : base.chunkSet}), --chunks 없이 실행하거나 같은 범위로 기준선을 다시 만들 것`);
    process.exit(2);
  }

  // ── 실행 (worker_threads 병렬, 각 스레드는 워커 모듈을 1회 import해 재사용) ──
  if (flag('--hash-buffers')) {
    const river = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8'));
    const hanBridges = river.packed.map(a => {
      const [, w, x1, z1, ux, uz, sw0, sw1, D, sA, yA, sa, sb, sB, yB] = a;
      const nx = -uz, nz = ux;
      let s0 = sw0, s1 = sw1;
      for (let i = 8; i + 6 < a.length; i += 7) {
        s0 = Math.min(s0, a[i + 1]);
        s1 = Math.max(s1, a[i + 5]);
      }
      const hw = w * .5 + 80, xs = [], zs = [];
      for (const s of [s0, s1]) for (const o of [-hw, hw]) {
        xs.push(x1 + ux * s + nx * o);
        zs.push(z1 + uz * s + nz * o);
      }
      return { w, x1, z1, ux, uz, nx, nz, sw0, sw1, s0, s1, D, sA, yA, sa, sb, sB, yB,
        x0: Math.min(...xs), x1b: Math.max(...xs), z0: Math.min(...zs), z1b: Math.max(...zs) };
    });
    const check = await createChecker(workerPath, null, {
      sourceDir: opt('--bundle') ? path.join(ROOT, 'src') : undefined,
      hanBridges,
    });
    const hashes = [];
    for (const chunk of chunks) for (const lod of ['near', 'mid']) hashes.push(await check(chunk, lod));
    if (hashes.some(row => !row.buffers)) throw new Error(JSON.stringify(hashes.filter(row => !row.buffers)));
    console.log(JSON.stringify(hashes));
    return;
  }
  const t0 = Date.now();
  const nThreads = Math.max(1, Math.min(+(opt("--threads") || 8), 8, os.availableParallelism?.() || os.cpus().length, chunks.length));
  const results = new Array(chunks.length);
  if (nThreads === 1) {
    const check = await createChecker(workerPath, SIG_FILTER);
    for (const [i,c] of chunks.entries()) results[i] = await check(c);
  } else {
    const BATCH = 4; // 스레드에 한 번에 넘기는 청크 수(메시지 왕복 최소화 + 부하 분산)
    let next = 0;
    await Promise.all(Array.from({ length: nThreads }, () => new Promise((resolve, reject) => {
      const w = new Worker(SELF, { workerData: { workerPath, sigFilter: SIG_FILTER } });
      let batchStart = 0;
      const feed = () => {
        if (next >= chunks.length) { w.postMessage(null); return; }
        batchStart = next; next = Math.min(chunks.length, next + BATCH);
        w.postMessage(chunks.slice(batchStart, next));
      };
      w.on('message', m => {
        if (m !== 'ready') m.forEach((r, k) => { results[batchStart + k] = r; });
        feed();
      });
      w.on('error', reject);
      w.on('exit', code => code === 0 ? resolve() : reject(new Error(`검사 스레드 종료 코드 ${code}`)));
    })));
  }
  const ms = Date.now() - t0;

  // ── 집계 (청크 순서대로 → 표본 결정적) ──
  const total = Object.fromEntries(TYPES.map(t => [t, 0]));
  const bySig = Object.fromEntries(TYPES.map(t => [t, {}]));
  const samples = Object.fromEntries(TYPES.map(t => [t, []]));
  let built = 0, detTris = 0, wallTris = 0, orphanVerts = 0, busyMs = 0, buildMs = 0;
  for (const r of results) {
    if (r.skip) { console.warn(`[skip] ${r.name}: ${r.err}`); continue; }
    if (!r.ok) { console.error(`[error] ${r.name}: ${r.err}`); process.exitCode = 2; continue; }
    built++; busyMs += r.ms; buildMs += r.buildMs; detTris += r.detTris; wallTris += r.wallTris; orphanVerts += r.orphanVerts;
    for (const t of TYPES) {
      for (const [k, v] of Object.entries(r.bySig[t])) { bySig[t][k] = (bySig[t][k] || 0) + v; total[t] += v; }
      for (const s of r.samples[t]) if (samples[t].length < MAX_SAMPLES) samples[t].push(s);
    }
  }

  console.log(`[worker-geometry-check] ${label}, 청크 ${built}/${chunks.length}, det 삼각형 ${detTris.toLocaleString()}, wall 삼각형 ${wallTris.toLocaleString()}, det 미참조 정점 ${orphanVerts.toLocaleString()}, ${(ms / 1000).toFixed(1)}s (${nThreads}스레드, 청크 처리 합 ${(busyMs / 1000).toFixed(1)}s(워커 빌드 ${(buildMs / 1000).toFixed(1)}s), 최장 ${results.filter(r => r.ok).sort((a, b) => b.ms - a.ms).slice(0, 3).map(r => `${r.name} ${Math.round(r.ms)}ms`).join(', ')})`);
  for (const t of TYPES) {
    const tags = Object.entries(bySig[t]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k}: ${v}`).join(' | ');
    console.log(`  ${t.padEnd(14)} ${String(total[t]).padStart(7)}${tags ? '   [' + tags + ']' : ''}`);
    for (const s of samples[t]) console.log(`      ${JSON.stringify(s)}`);
  }

  // ── 기준선 저장 ──
  if (writeBase) {
    const sorted = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a < b ? -1 : 1));
    const doc = {
      version: 1,
      tool: 'tests/worker-geometry-check.mjs',
      worker: label,
      generatedAt: new Date().toISOString(),
      chunkSet, chunks: built,
      detTris, wallTris, orphanVerts,
      totals: total,
      bySig: Object.fromEntries(TYPES.map(t => [t, sorted(bySig[t])])),
    };
    fs.writeFileSync(writeBase, JSON.stringify(doc, null, 2) + '\n');
    console.log(`[baseline] 저장: ${path.relative(ROOT, writeBase)} (${label}, 청크 ${built})`);
  }

  // ── 기준선 비교 ──
  let regress = false;
  if (base) {
    if (base.chunks !== built) console.warn(`[baseline] 경고: 검사한 청크 수 ${built} ≠ 기준선 ${base.chunks} (청크 데이터 재생성 시 기준선도 다시 만들 것)`);
    const up = [], down = [];
    for (const t of TYPES) {
      const b = base.bySig?.[t] || {}, c = bySig[t];
      for (const k of new Set([...Object.keys(b), ...Object.keys(c)])) {
        const d = (c[k] || 0) - (b[k] || 0);
        if (d > 0) up.push([t, k, b[k] || 0, c[k] || 0, d]);
        else if (d < 0) down.push([t, k, b[k] || 0, c[k] || 0, d]);
      }
    }
    const fmt = ([t, k, b, c, d]) => `    ${t.padEnd(14)} ${k.padEnd(30)} ${String(b).padStart(7)} → ${String(c).padStart(7)} (${d > 0 ? '+' : ''}${d})`;
    console.log(`[baseline] 기준선 ${path.relative(ROOT, baseFile)}~${base.worker}, ${base.generatedAt}`);
    console.log(`  유형 총계: ${TYPES.map(t => `${t} ${base.totals?.[t] ?? 0}→${total[t]}`).join(', ')}`);
    if (up.length) { console.log(`  ✗ 증가 ${up.length}항목 (회귀):`); up.forEach(x => console.log(fmt(x))); }
    if (down.length) { console.log(`  ✓ 감소 ${down.length}항목:`); down.forEach(x => console.log(fmt(x))); }
    if (!up.length) console.log('  ✓ 늘어난 유형,서명 없음');
    regress = up.length > 0;
  }

  if (flag('--json')) console.log(JSON.stringify({ label, chunks: built, ms, threads: nThreads, detTris, wallTris, orphanVerts, ...total, ...(base ? { baselineRegress: regress } : {}) }));
  if (process.exitCode === 2) return;
  if (base) process.exitCode = regress ? 1 : 0;           // 기준선 모드: 증가분만 실패
  else if (writeBase || reportOnly) process.exitCode = 0;
  else if (TYPES.some(t => total[t] > 0)) process.exitCode = 1;
}
