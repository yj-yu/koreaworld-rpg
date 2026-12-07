// [BLDG-C2] 워커 지오메트리 자동 검사 — src/chunk-worker.js를 node에서 가짜 self로 구동해 실청크 Near 출력(det/wall)을 검사한다.
// 번들에 포함되지 않는 테스트 스크립트(소스 수정 0).
//
// 사용:
//   node tests/worker-geometry-check.mjs                 # 대표 12청크(도심·주거·공장)
//   node tests/worker-geometry-check.mjs --all           # public/chunks의 모든 c_*.bin
//   node tests/worker-geometry-check.mjs --chunks c_0_0,c_1_1
//   node tests/worker-geometry-check.mjs --ref origin/main   # 다른 브랜치 워커(git show로 .agent-shots/worker-<이름>/ 에 꺼냄, checkout 없음)
//   node tests/worker-geometry-check.mjs --worker path/to/chunk-worker.js
//   --report-only : 위반이 있어도 exit 0   --json : 마지막 줄에 요약 JSON   --sig <문자열> : 대표 좌표를 그 서명만으로 거름
//
// 검사 (Near LOD):
//   (1) underground : det 정점 y < 지형 높이 − 0.05m (워커와 같은 DEM 타일·개요 샘플 · 같은 보간식)
//   (2) inBuilding  : det 삼각형 중심이 건물 풋프린트 안(변에서 0.05m 이상 안쪽)이고 그 건물 지붕(top) − 0.05m보다 낮음
//                     · 풋프린트·top은 워커가 내보내는 충돌체(coll) 그대로 사용 — 물탱크(tank:1)·보조 충돌 띠(bx/bz 보유) 제외
//                     · 자기 건물인지 구분할 정보가 출력에 없어 '같은 건물 벽 속으로 묻힘'(오목 외벽 관통)도 함께 잡힌다
//   (3) lowOverRoad : det 정점이 차도(c≤4, 교량 제외) 폭 안이면서 지면 + 2.4m 미만
//   (4) flippedNormal: det·wall 삼각형의 기하 법선(인덱스 순서)과 정점 법선 내적 < 0 (정점 하나라도)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHUNK_DIR = path.join(ROOT, 'public/chunks');
const DEFAULT_CHUNKS = [
  // 도심·상업
  'c_0_0', 'c_-1_1', 'c_1_1', 'c_2_0', 'c_7_-1',
  // 주거(다세대 밀집·저층 아파트·경사지)
  'c_-17_17', 'c_15_-8', 'c_-10_19', 'c_-12_-10', 'c_-10_-13',
  // 공장·창고
  'c_14_5', 'c_-16_21',
];
const EPS_UNDER = 0.05, EPS_IN = 0.05, ROAD_CLEAR = 2.4, MAX_SAMPLES = 10;

const args = process.argv.slice(2);
const flag = n => args.includes(n);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const reportOnly = flag('--report-only');
const SIG_FILTER = opt('--sig'); // 표본(대표 좌표)을 서명 부분 문자열로 거름, 예: --sig 'detail=10000' (건수는 그대로)

// ── 워커 소스 결정 (기본: 작업 트리 src/) ──
function extractRef(ref) {
  const name = ref.replace(/^origin\//, '').replace(/[^\w.-]+/g, '-');
  const dir = path.join(ROOT, '.agent-shots', `worker-${name}`);
  fs.mkdirSync(dir, { recursive: true });
  const todo = ['chunk-worker.js'], seen = new Set();
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    const src = execFileSync('git', ['show', `${ref}:src/${f}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
    fs.writeFileSync(path.join(dir, f), src);
    for (const m of src.matchAll(/from\s+['"]\.\/([\w./-]+\.js)['"]/g)) todo.push(m[1]);
  }
  return path.join(dir, 'chunk-worker.js');
}
const workerPath = opt('--ref') ? extractRef(opt('--ref')) : path.resolve(opt('--worker') || path.join(ROOT, 'src/chunk-worker.js'));
const workerDir = path.dirname(workerPath);
// 디코더는 워커와 같은 폴더의 chunk-format.js(그 브랜치 버전)를 쓴다
const fmt = await import(pathToFileURL(path.join(workerDir, 'chunk-format.js')).href);
const { decodeChunk, decodeTerrainTile, decodeTerrainOverview, RFLAG_BRIDGE } = fmt;

// ── 가짜 self로 워커 구동 ──
let lastMsg = null;
globalThis.self = { postMessage: m => { lastMsg = m; } };
await import(pathToFileURL(workerPath).href);
const send = msg => { lastMsg = null; self.onmessage({ data: msg }); return lastMsg; };

const manifest = JSON.parse(fs.readFileSync(path.join(CHUNK_DIR, 'manifest.json'), 'utf8'));
const ab = file => { const b = fs.readFileSync(file); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const ovFile = path.join(ROOT, 'public', manifest.terrain?.overview || 'chunks/terrain_overview.bin');
const ovBuf = fs.existsSync(ovFile) ? ab(ovFile) : null;
send({ type: 'init', grid: manifest.grid, overviewBuf: ovBuf ? ovBuf.slice(0) : undefined });
const OV = ovBuf ? decodeTerrainOverview(ovBuf) : null;
const tileTpl = manifest.terrain?.template || 'chunks/height_{tx}_{tz}.bin';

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

const TYPES = ['underground', 'inBuilding', 'lowOverRoad', 'flippedNormal'];
const total = Object.fromEntries(TYPES.map(t => [t, 0]));
const samples = Object.fromEntries(TYPES.map(t => [t, []]));
const r2 = v => Math.round(v * 100) / 100;
const byTag = Object.fromEntries(TYPES.map(t => [t, new Map()]));
// 기능 추적용 서명: 무채색 0.06(=계단 등 강재색 상수)·detail 값·버퍼
const sig = n => n ? `${n.buf} detail=${n.detail ?? '-'} ${n.col && Math.max(...n.col) - Math.min(...n.col) < 0.02 ? 'gray' + n.col[0] : 'colored'}` : '?';
function hit(type, chunk, x, y, z, note) {
  total[type]++;
  const k = sig(note); byTag[type].set(k, (byTag[type].get(k) || 0) + 1);
  if (samples[type].length < MAX_SAMPLES && (!SIG_FILTER || k.includes(SIG_FILTER))) samples[type].push({ chunk, x: r2(x), y: r2(y), z: r2(z), ...(note || {}) });
}

let chunks;
if (flag('--all')) chunks = fs.readdirSync(CHUNK_DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).map(f => f.slice(0, -4)).sort();
else if (opt('--chunks')) chunks = opt('--chunks').split(',').map(s => s.trim().replace(/\.bin$/, ''));
else chunks = DEFAULT_CHUNKS;

const t0 = Date.now();
let built = 0, detTris = 0, wallTris = 0, orphanVerts = 0;
for (const name of chunks) {
  const file = path.join(CHUNK_DIR, name + '.bin');
  if (!fs.existsSync(file)) { console.warn(`[skip] ${name}: 파일 없음`); continue; }
  const buf = ab(file);
  const ch = decodeChunk(buf.slice(0));
  const ttx = Math.floor(ch.tx / 2), ttz = Math.floor(ch.tz / 2); // streamer.runChunkJob과 같은 1000m 타일 선택
  const tFile = path.join(ROOT, 'public', tileTpl.replace('{tx}', ttx).replace('{tz}', ttz));
  const demBuf = fs.existsSync(tFile) ? ab(tFile) : null;
  const res = send({ type: 'build', id: 1, key: name, lod: 'near', buffer: buf, demBuf: demBuf ? demBuf.slice(0) : null });
  if (!res || res.type !== 'built') { console.error(`[error] ${name}: ${res?.message || '응답 없음'}`); process.exitCode = 2; continue; }
  built++;
  const heightAt = makeHeightAt(demBuf ? decodeTerrainTile(demBuf) : null);

  // 건물 풋프린트만: 물탱크(tank)·충돌 전용 보조 항목(bx/bz로 소속 건물을 가리키는 항목, 예: [BLDG-C3] 파라펫 띠)은 제외
  const blds = (res.coll || []).filter(c => !c.tank && c.bx === undefined && c.pts && c.pts.length >= 6);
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
    // 표본에 정점색·detail을 붙여 어느 기능이 만든 면인지 추적(예: 계단 0.06회색·detail 2, 발코니 detail 2, 박스 소품 10000)
    const tag = v => ({ buf: bufName, col: [col[v * 3], col[v * 3 + 1], col[v * 3 + 2]].map(r2), detail: detail ? r2(detail[v]) : undefined });
    const isDet = bufName === 'det';
    if (isDet) {
      detTris += idx.length / 3;
      // (1)(3) 정점 단위 — 같은 정점 반복 보고 방지 위해 정점 인덱스로 1회
      const used = new Uint8Array(pos.length / 3);
      for (const i of idx) used[i] = 1;
      let orphan = 0;
      for (let v = 0; v < pos.length / 3; v++) {
        if (!used[v]) { orphan++; continue; } // 삼각형이 참조하지 않는 정점은 렌더되지 않음 → 검사 제외(건수는 orphanVerts로 따로 집계)
        const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], gnd = heightAt(x, z);
        if (y < gnd - EPS_UNDER) hit('underground', name, x, y, z, { below: r2(gnd - y), ...tag(v) });
        if (y < gnd + ROAD_CLEAR && onRoad(x, z)) hit('lowOverRoad', name, x, y, z, { clear: r2(y - gnd), ...tag(v) });
      }
      orphanVerts += orphan;
    } else wallTris += idx.length / 3;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
      const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const cx = (pos[a] + pos[b] + pos[c]) / 3, cy = (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3, cz = (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3;
      // (4) 퇴화 삼각형(면적≈0)은 제외
      if (Math.hypot(nx, ny, nz) > 1e-6) {
        for (const q of [a, b, c]) {
          if (nx * norm[q] + ny * norm[q + 1] + nz * norm[q + 2] < 0) { hit('flippedNormal', name, cx, cy, cz, tag(q / 3)); break; }
        }
      }
      // (2) det만
      if (isDet) {
        for (const B of bAt(cx, cz)) {
          if (cx < B.x0 || cx > B.x1 || cz < B.z0 || cz > B.z1 || cy >= B.top - EPS_IN) continue;
          if (insideBy(B.pts, cx, cz, EPS_IN)) { hit('inBuilding', name, cx, cy, cz, { roofTop: r2(B.top), depth: r2(B.top - cy), ...tag(idx[t]) }); break; }
        }
      }
    }
  }
}
const ms = Date.now() - t0;

const label = opt('--ref') || (opt('--worker') ? path.relative(ROOT, workerPath) : 'working-tree');
console.log(`[worker-geometry-check] ${label} · 청크 ${built}/${chunks.length} · det 삼각형 ${detTris.toLocaleString()} · wall 삼각형 ${wallTris.toLocaleString()} · det 미참조 정점 ${orphanVerts.toLocaleString()} · ${(ms / 1000).toFixed(1)}s`);
for (const t of TYPES) {
  const tags = [...byTag[t]].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k}: ${v}`).join(' | ');
  console.log(`  ${t.padEnd(14)} ${String(total[t]).padStart(7)}${tags ? '   [' + tags + ']' : ''}`);
  for (const s of samples[t]) console.log(`      ${JSON.stringify(s)}`);
}
if (flag('--json')) console.log(JSON.stringify({ label, chunks: built, ms, detTris, wallTris, orphanVerts, ...total }));
const bad = TYPES.some(t => total[t] > 0);
if (bad && !reportOnly) process.exitCode = 1;
