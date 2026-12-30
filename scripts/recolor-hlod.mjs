#!/usr/bin/env node
/**
 * recolor-hlod.mjs, 원거리 HLOD(public/chunks/hlod.bin) 블록 색만 다시 굽는 후처리
 *
 * 왜: build-seoul-25gu.mjs가 HLOD 블록을 용도별 단색(KIND_HLOD_RGB, 저층 주거 = 베이지)으로 구워서,
 *     Mid(워커가 건물별 외벽 팔레트로 칠함) → HLOD 전환(약 1.9km)에서 색이 단색으로 바뀌었다.
 *     이 스크립트는 각 HLOD 블록을 같은 청크의 원래 건물과 맞추고, 워커 Near/Mid와 같은 해시,팔레트로
 *     외벽색을 구한다(src/chunk-worker.js,worker-tables.js: wc = pal[floor(r, pal.length)], r = rnd(round(cx,3), round(cz,3)),
 *     cx*cz = 꼭짓점 평균, 유리는 GLASS, 나머지는 WALL[k] || WALL[0]).
 * 유리 판정,해시는 워커와 같은 src/chunk-format.js의 procGlass,rnd를 import한다(데이터 플래그 + 용도,높이,
 *     두 번째 해시 r2의 절차적 유리, fill 제외). C21판은 BFLAG_GLASS만 봐서 2,040블록(15.3%) 외벽색이 워커와 달랐음(5차 재리뷰 important 1).
 *
 * ⚠ 워커 팔레트(src/worker-tables.js의 GLASS, WALL)나 해시를 바꾸면 이 스크립트를 다시 실행해야 한다.
 *   팔레트는 워커 소스에서 읽으므로 스크립트 수정은 필요 없다.
 *
 * 바뀌는 것: hlod.bin 각 블록의 RGB 3바이트뿐. 위치,크기,높이,용도,회전과 블록 수,순서는 그대로라
 *   원시 바이트 수가 같고 manifest(hlod.bytes,initialBootBytes)도 그대로 맞다.
 * 결정적 출력: 같은 입력(청크 + 워커 팔레트 + 원래 hlod.bin)이면 바이트 단위로 같은 결과.
 *   맞는 건물이 없는 블록(높이 ±0.6m, 중심 25m 안)은 원래 색을 유지하고 개수를 보고한다.
 *   다시 실행해도 결과가 같다(위치로만 건물을 찾으므로 입력 색과 무관).
 *
 * 순서: node scripts/hlod-add-tall.mjs(h≥40m 블록 추가) → 이 스크립트. 블록을 더하면 이 스크립트를 다시 돌려야 새 블록이 칠해짐
 *   (hlod-add-tall이 새 블록을 임시 회색 128로 넣음). 이 스크립트는 블록 수,크기를 바꾸지 않으므로 manifest는 hlod-add-tall이 맞춘 그대로.
 *
 * 사용: node scripts/recolor-hlod.mjs            → public/chunks/hlod.bin 덮어쓰기
 *       node scripts/recolor-hlod.mjs --check    → 쓰지 않고 통계와 크기만 출력
 *       node scripts/recolor-hlod.mjs --out <경로>
 *       node scripts/recolor-hlod.mjs --dir <청크 폴더>   → 그 폴더의 c_*.bin*hlod.bin(build-seoul-25gu.mjs가 SEOUL_CHUNKS_OUT으로 부를 때)
 *       node scripts/recolor-hlod.mjs --new      → hlod-add-tall이 회색(128)으로 넣은 새 블록만 칠함. 사진을 보고 고른 색을 지킬 때
 *       node scripts/recolor-hlod.mjs --area snu-station  → 레지스트리의 그 구역(area) 항목이 정한 건물만 칠함.
 *                                                전체를 돌리면 랜드마크 작업에서 직접 고른 원거리 색이 지워짐
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { channels, hlodByte } from './lib/hlod-colour.mjs';
import { decodeChunk, decodeHLOD, encodeHLOD, BFLAG_FILL, CHUNK_SIZE, rnd, procGlass } from '../src/chunk-format.js';
import { BUILT } from './streets/areas.mjs';
import { modelsOver, wallsOf } from './streets/build.mjs';
import { GLASS, WALL, ERA_WALL } from '../src/worker-tables.js'; // 워커 팔레트 단일 출처(워커는 init 메시지로 받음)
import { decodeEraTable, eraRows, eraPalette, eraNoCurtain } from '../src/building-era.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const CD = process.argv.includes('--dir') ? path.resolve(process.argv[process.argv.indexOf('--dir') + 1]) : path.join(ROOT, 'public/chunks');
const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const OUT = args.includes('--out') ? path.resolve(args[args.indexOf('--out') + 1]) : path.join(CD, 'hlod.bin');
const MATCH_DH = 0.6, MATCH_R = 25;
// Mid 외벽은 창(어두운 유리),면 음영이 섞여 평균이 외벽색보다 어둡다 → 창 없는 단색 HLOD 박스가 Mid→HLOD 전환(약 1.9km)에서 밝게 튐.
//   GPU 같은 화면 high(Mid)/med(HLOD) 쌍(남산,북악,롯데타워 전망)에서 블록 정면 중앙 화소 Mid/HLOD 비 중앙값 ≈ 0.87(.agent-shots/c29) →
//   일치한 블록 색(sRGB 바이트)에 HLOD_DIM을 곱한다. 일치 못 한 블록은 원래 색 유지(다시 실행해도 누적되지 않게).
const HLOD_DIM = process.env.HLOD_DIM ? Number(process.env.HLOD_DIM) : undefined;

if (!Array.isArray(GLASS) || !WALL[0]) throw new Error('워커 팔레트 형식이 예상과 다름');

const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const toByte = v => hlodByte(v, HLOD_DIM);

// 실측 건물색 레지스트리(public/data/building-colors.json) 반영, 원거리 HLOD에서도 에그옐로우,교보타워 등 실제 외벽색 유지
const bcPath = path.join(ROOT, 'public/data/building-colors.json');
const BC = fs.existsSync(bcPath) ? JSON.parse(fs.readFileSync(bcPath, 'utf8')) : {};
const BLDG_COL = [
  // The shopping streets of data/streets/, area = their key. First, as in the worker (public/structs/road-structs.js).
  //   The base of a landmark model keeps the far colour its generator gave it.
  ...BUILT.flatMap(k => wallsOf(k).filter(e => !modelsOver(...e.at).length).map(e => [e.at[0], e.at[1], 4, channels(e.wall), k])),
  ...(BC.buildings || []).map(b => {
    const rad = b.r || 18;
    return [
      (b.lon - 126.9780) * (111320 * Math.cos(37.5665 * Math.PI / 180)),
      -(b.lat - 37.5665) * 110950,
      rad * rad,
      channels(b.wall),
      b.area || '',
    ];
  }),
  // New apartment estates: the far block is one colour, so it takes the mean of the light and the dark columns.
  ...(BC.estates || []).flatMap(({ wall, windows, at }) => Array.from({ length: at.length / 2 }, (_, i) => [at[i * 2], at[i * 2 + 1], 9, channels(wall).map(v => v * { frames: .88, columns: .72, stripe: .85 }[windows]), 'new-estates'])),
];

// 준공연도 연대,구조(public/data/bldg-era.bin, scripts/bake-building-eras.mjs): 워커와 같은 연대 팔레트로 원거리도 칠함
const eraPath = path.join(ROOT, 'public/data/bldg-era.bin');
const ERA_M = decodeEraTable(fs.existsSync(eraPath) ? ab(eraPath) : null);

const oldBuf = ab(path.join(CD, 'hlod.bin'));
const blocks = decodeHLOD(oldBuf);

// 청크별 건물 중심(꼭짓점 평균) 캐시, 블록은 청크 순서로 들어 있어 작은 LRU로 충분
const cache = new Map();
function centers(tx, tz) {
  const key = tx + ',' + tz;
  let v = cache.get(key);
  if (!v) {
    const f = path.join(CD, `c_${tx}_${tz}.bin`);
    const B = fs.existsSync(f) ? decodeChunk(ab(f)).buildings : [], E = eraRows(ERA_M, tx, tz, B.length);
    v = B.map((o, idx) => {
      const P = o.pts, n = P.length >> 1;
      let cx = 0, cz = 0;
      for (let i = 0; i < n; i++) { cx += P[i * 2]; cz += P[i * 2 + 1]; }
      return { o, cx: cx / n, cz: cz / n, era: E ? E[idx] : 0 };
    });
    cache.set(key, v);
    if (cache.size > 64) cache.delete(cache.keys().next().value);
  }
  return v;
}

let matched = 0, unmatched = 0, changed = 0, ovCount = 0;
const NEW = args.includes('--new'), AREA = args.includes('--area') ? args[args.indexOf('--area') + 1] : null;
if (AREA !== null && !BLDG_COL.some(e => AREA && e[4].split('/')[0] === AREA)) throw new Error(`--area ${AREA}: 레지스트리에 그런 구역이 없음`);
const out = blocks.map(b => {
  if (NEW && (b.r !== 128 || b.g !== 128 || b.b !== 128)) return b;
  let best = null, bd = MATCH_R;
  for (const c of centers(Math.floor(b.cx / CHUNK_SIZE), Math.floor(b.cz / CHUNK_SIZE))) {
    if (Math.abs(c.o.h - b.h) > MATCH_DH || c.o.pts.length < 6) continue;
    const d = Math.hypot(c.cx - b.cx, c.cz - b.cz);
    if (d < bd) { bd = d; best = c; } // 동률이면 먼저 나온 건물(청크 내 순서), 결정적
  }
  if (!best) { unmatched++; return b; }
  matched++;
  const o = best.o;
  const ov = !(o.flags & BFLAG_FILL) && BLDG_COL.find(e => (best.cx - e[0]) ** 2 + (best.cz - e[1]) ** 2 < e[2]);
  if (AREA !== null && ov?.[4].split('/')[0] !== AREA) return b;
  let c;
  if (ov) {
    ovCount++;
    c = ov[3];
  } else {
    const r2 = rnd(Math.round(best.cz * 5), Math.round(best.cx * 2));
    const norm = !(o.flags & BFLAG_FILL), era = best.era;
    const glass = norm && procGlass(o.flags, o.k, eraNoCurtain(era) ? 0 : o.h, r2); // 워커 glass와 같은 판정(궁궐 문 예외는 h≥16 HLOD 대상 밖)
    const pal = glass ? GLASS : norm && eraPalette(ERA_WALL, era, o.k) || WALL[o.k] || WALL[0];
    const tw = (rnd(Math.round(best.cx * 17), Math.round(best.cz * 19)) - 0.5) * -0.04;
    const tv0 = 0.93 + r2 * 0.14;
    c = pal[Math.floor(rnd(Math.round(best.cx * 3), Math.round(best.cz * 3)) * pal.length)].map((v, i) => Math.min(1, Math.max(0, v * tv0 + (i - 1) * tw)));
  }
  const nb = { ...b, r: toByte(c[0]), g: toByte(c[1]), b: toByte(c[2]) };
  if (nb.r !== b.r || nb.g !== b.g || nb.b !== b.b) changed++;
  return nb;
});

const newBuf = Buffer.from(encodeHLOD(out));
const old = Buffer.from(oldBuf);
if (newBuf.length !== old.length) throw new Error(`크기가 달라짐 ${old.length} → ${newBuf.length} (포맷 불일치)`);
const sz = u => `원시 ${u.length}, gzip ${zlib.gzipSync(u, { level: 9 }).length}, brotli ${zlib.brotliCompressSync(u).length}`;
console.log(`[recolor-hlod] 블록 ${blocks.length}, 건물 일치 ${matched}, 미일치(원래 색 유지) ${unmatched}, 색 바뀜 ${changed}`);
console.log(`  전: ${sz(old)}`);
console.log(`  후: ${sz(newBuf)}`);
if (CHECK) console.log('  --check: 쓰지 않음');
else { fs.writeFileSync(OUT, newBuf); console.log(`  → ${path.relative(ROOT, OUT) || OUT}`); }
