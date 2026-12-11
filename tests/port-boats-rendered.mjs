// 항구 배(public/data/port-boats.bin)가 런타임이 실제로 그리는 물(cover 3) 위에 있는가: scripts/lib/render-terrain.mjs가 src/korea-stream.js
// buildTerrain을 브라우저와 같은 온라인 자료(raw/terrain-cache 캐시)로 돌린 1 km 타일(raw/terrain-cover 캐시)로, 런타임 port-boats.js와 같은 선체 9점을 본다.
// 캐시(raw/는 .gitignore)가 없으면 받지 않고 건너뛴다(node scripts/bake-port-boats.mjs가 캐시를 만든다). 부산 자갈치 앞 배도 따로 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd(), COV = path.join(ROOT, 'raw/terrain-cover');
if (!fs.existsSync(COV) || fs.readdirSync(COV).length < 500) { console.log('[SKIP] port boats on rendered water: no raw/terrain-cover cache (run node scripts/bake-port-boats.mjs once)'); process.exit(0); }
// 캐시에 없는 타일을 받지 않도록 온라인 요청은 막는다(빠진 타일은 실패로 셈)
globalThis.fetch = (f => async (u, o) => (/^https?:/.test(String(u)) ? new Response(null, { status: 599 }) : f(u, o)))(globalThis.fetch);
const { renderTerrain } = await import('../scripts/lib/render-terrain.mjs');
let RT; try { RT = await renderTerrain(); } catch (e) { console.log('[SKIP] port boats on rendered water:', e.message); process.exit(0); }
const B = fs.readFileSync('public/data/port-boats.bin'), N = B.readUInt32LE(8), SIZE = [[5.75, 1.8], [23, 5.5]], O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
let ok = 0, jag = 0, jagOk = 0, missing = 0; const bad = {};
for (let i = 0; i < N; i++) {
  const o = 12 + i * 10, x = B.readInt32LE(o) / 10, z = B.readInt32LE(o + 4) / 10, y = B[o + 8] * Math.PI / 128, [hl, hw] = SIZE[B[o + 9]], fx = Math.sin(y), fz = Math.cos(y);
  let all = true;
  for (const a of [0, hl, -hl]) for (const s of [0, hw, -hw]) { let c; try { c = await RT.coverAt(x + fx * a + fz * s, z + fz * a - fx * s); } catch { c = -1; missing++; } if (c !== 3) { all = false; bad[c] = (bad[c] || 0) + 1; } }
  ok += all;
  const la = O.lat - z / O.kz, lo = x / O.kx + O.lon;
  if (Math.abs(la - 35.0955) < 0.006 && lo > 129.015 && lo < 129.045) { jag++; jagOk += all; }
}
assert.equal(missing, 0, `${missing} hull points on terrain tiles missing from the cache`);
assert.equal(ok, N, `${N - ok} of ${N} boats not fully on rendered water (non-water hull points by cover ${JSON.stringify(bad)})`);
assert.ok(jag >= 10 && jagOk === jag, `Jagalchi: ${jagOk} of ${jag} boats on rendered water`);
console.log(`[PASS] port boats on rendered water: ${ok} of ${N} (9 hull points, runtime buildTerrain with online sea and DEM), Busan Jagalchi ${jagOk} of ${jag}`);
process.exit(0);
