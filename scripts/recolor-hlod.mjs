#!/usr/bin/env node
/**
 * recolor-hlod.mjs — [BLDG-C21] 원거리 HLOD(public/chunks/hlod.bin) 블록 색만 다시 굽는 후처리
 *
 * 왜: build-seoul-25gu.mjs가 HLOD 블록을 용도별 단색(KIND_HLOD_RGB, 저층 주거 = 베이지)으로 구워서,
 *     Mid(워커가 건물별 외벽 팔레트로 칠함) → HLOD 전환(약 1.9km)에서 색이 단색으로 바뀌었다.
 *     이 스크립트는 각 HLOD 블록을 같은 청크의 원래 건물과 맞추고, 워커 Near/Mid와 같은 해시·팔레트로
 *     외벽색을 구한다(src/chunk-worker.js: wc = pal[floor(r · pal.length)], r = rnd(round(cx·3), round(cz·3)),
 *     cx·cz = 꼭짓점 평균, 유리는 GLASS, 나머지는 WALL[k] || WALL[0]).
 *
 * ⚠ 워커 팔레트(src/chunk-worker.js의 GLASS · WALL)나 해시를 바꾸면 이 스크립트를 다시 실행해야 한다.
 *   팔레트는 워커 소스에서 읽으므로 스크립트 수정은 필요 없다.
 *
 * 바뀌는 것: hlod.bin 각 블록의 RGB 3바이트뿐. 위치·크기·높이·용도·회전과 블록 수·순서는 그대로라
 *   원시 바이트 수가 같고 manifest(hlod.bytes·initialBootBytes)도 그대로 맞다.
 * 결정적 출력: 같은 입력(청크 + 워커 팔레트 + 원래 hlod.bin)이면 바이트 단위로 같은 결과.
 *   맞는 건물이 없는 블록(높이 ±0.6m · 중심 25m 안)은 원래 색을 유지하고 개수를 보고한다.
 *   다시 실행해도 결과가 같다(위치로만 건물을 찾으므로 입력 색과 무관).
 *
 * 사용: node scripts/recolor-hlod.mjs            → public/chunks/hlod.bin 덮어쓰기
 *       node scripts/recolor-hlod.mjs --check    → 쓰지 않고 통계와 크기만 출력
 *       node scripts/recolor-hlod.mjs --out <경로>
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { decodeChunk, decodeHLOD, encodeHLOD, BFLAG_GLASS, CHUNK_SIZE } from '../src/chunk-format.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CD = path.join(ROOT, 'public/chunks');
const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const OUT = args.includes('--out') ? path.resolve(args[args.indexOf('--out') + 1]) : path.join(CD, 'hlod.bin');
const MATCH_DH = 0.6, MATCH_R = 25;

// 워커 팔레트를 소스에서 읽는다(워커 모듈은 self.onmessage 의존이라 import하지 않음)
const src = fs.readFileSync(path.join(ROOT, 'src/chunk-worker.js'), 'utf8');
const cut = (a, b) => {
  const i = src.indexOf(a), j = src.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error(`워커 팔레트 위치를 찾지 못함: ${a}`);
  return src.slice(i, j);
};
const { GLASS, WALL } = new Function(`${cut('const GLASS = ', '\nconst ')}\n${cut('const WALL = ', '\n};') + '\n};'}\nreturn { GLASS, WALL };`)();
if (!Array.isArray(GLASS) || !WALL[0]) throw new Error('워커 팔레트 형식이 예상과 다름');

// src/chunk-worker.js rnd와 같은 해시
function rnd(a, b) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663), 2654435761);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const toByte = v => Math.max(0, Math.min(255, Math.round(v * 255)));

const oldBuf = ab(path.join(CD, 'hlod.bin'));
const blocks = decodeHLOD(oldBuf);

// 청크별 건물 중심(꼭짓점 평균) 캐시 — 블록은 청크 순서로 들어 있어 작은 LRU로 충분
const cache = new Map();
function centers(tx, tz) {
  const key = tx + ',' + tz;
  let v = cache.get(key);
  if (!v) {
    const f = path.join(CD, `c_${tx}_${tz}.bin`);
    v = fs.existsSync(f) ? decodeChunk(ab(f)).buildings.map(o => {
      const P = o.pts, n = P.length >> 1;
      let cx = 0, cz = 0;
      for (let i = 0; i < n; i++) { cx += P[i * 2]; cz += P[i * 2 + 1]; }
      return { o, cx: cx / n, cz: cz / n };
    }) : [];
    cache.set(key, v);
    if (cache.size > 64) cache.delete(cache.keys().next().value);
  }
  return v;
}

let matched = 0, unmatched = 0, changed = 0;
const out = blocks.map(b => {
  let best = null, bd = MATCH_R;
  for (const c of centers(Math.floor(b.cx / CHUNK_SIZE), Math.floor(b.cz / CHUNK_SIZE))) {
    if (Math.abs(c.o.h - b.h) > MATCH_DH || c.o.pts.length < 6) continue;
    const d = Math.hypot(c.cx - b.cx, c.cz - b.cz);
    if (d < bd) { bd = d; best = c; } // 동률이면 먼저 나온 건물(청크 내 순서) — 결정적
  }
  if (!best) { unmatched++; return b; }
  matched++;
  const pal = (best.o.flags & BFLAG_GLASS) ? GLASS : (WALL[best.o.k] || WALL[0]);
  const c = pal[Math.floor(rnd(Math.round(best.cx * 3), Math.round(best.cz * 3)) * pal.length)];
  const nb = { ...b, r: toByte(c[0]), g: toByte(c[1]), b: toByte(c[2]) };
  if (nb.r !== b.r || nb.g !== b.g || nb.b !== b.b) changed++;
  return nb;
});

const newBuf = Buffer.from(encodeHLOD(out));
const old = Buffer.from(oldBuf);
if (newBuf.length !== old.length) throw new Error(`크기가 달라짐 ${old.length} → ${newBuf.length} (포맷 불일치)`);
const sz = u => `원시 ${u.length} · gzip ${zlib.gzipSync(u, { level: 9 }).length} · brotli ${zlib.brotliCompressSync(u).length}`;
console.log(`[recolor-hlod] 블록 ${blocks.length} · 건물 일치 ${matched} · 미일치(원래 색 유지) ${unmatched} · 색 바뀜 ${changed}`);
console.log(`  전: ${sz(old)}`);
console.log(`  후: ${sz(newBuf)}`);
if (CHECK) console.log('  --check: 쓰지 않음');
else { fs.writeFileSync(OUT, newBuf); console.log(`  → ${path.relative(ROOT, OUT) || OUT}`); }
