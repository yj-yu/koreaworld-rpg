// 정상 전망 지점을 게임이 실제로 쓰는 지형(DEM)으로 확인하고 정상 자리 굽기 (public/journey/view-top.js). 네트워크 필요(지형 타일 읽기만).
// 게임 지형(src/korea-stream.js buildTerrain): terrarium 타일(AWS elevation-tiles-prod, z14, 처음 한 번은 fast z12)을 int16(0.1 m)로 읽어
// 10 m 격자 꼭짓점마다 쌍선형 표본, 그 격자를 heightAt 이 보간. 여기서 같은 방식으로 높이를 만들고 view-core isTop 규칙(둘레 150 m 8곳)을 그대로 씀.
// 지점마다 SEARCH_M 안 10 m 간격 점 가운데 z14 와 z12 둘 다에서 isTop 을 여유(RISE_M + MARGIN, TOP_SLACK - 1) 있게 넘는 점의 가장 솟은 곳을
// 정상 자리로 삼음. 못 찾으면 그 지점은 빠짐(목록에 null). 결과에 정상 자리 높이와 둘레 8곳 높이를 같이 적어 테스트가 네트워크 없이 확인.
// 지형 데이터: Mapzen/Tilezen terrain tiles on AWS Open Data (SRTM, GMTED 등 공개 자료 합성), 게임이 런타임에 읽는 것과 같음
// 사용: node scripts/viewpoint-dem.mjs [--check] [--cache DIR]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);
const { VIEW_DATA } = await import(new URL('public/journey/view-data.js', root).href);
const { RING_M, RISE_M, TOP_SLACK } = await import(new URL('public/journey/view-core.js', root).href);
const OUT = new URL('public/journey/view-top.js', root);
const URL0 = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';
// 이름이 다른 언덕으로 옮겨 가지 않게 종류마다 옮길 수 있는 거리: 산 정상 400 m(아틀라스 좌표 근처), 언덕 위 공원 800 m(공원이 언덕을 품음),
// 전망대 300 m(건물,데크라 700 m 떨어진 언덕은 그 전망대가 아님)
const MOVE_MAX = { peak: 400, hill: 800, view: 300 }, STEP = 10, CELL = 10, MARGIN = 4;
// 예외 하나: 보문산공원(대전)은 보문산 산 전체를 품은 공원. 목록 좌표(공원 북쪽 아래, 이 둘레 지형은 솟지 않음)에서 1.75 km 떨어진
// 같은 공원 안 보문산 꼭대기(시루봉, 해발 약 457 m 근처, DEM 441 m)를 정상 자리로 허용
const MOVE_ONE = { '보문산공원': 1800 };
const cap = (name, kind) => MOVE_ONE[name] || MOVE_MAX[kind];
const SEARCH_M = +(process.env.VIEW_SEARCH_M || 0) || 1800;
const argi = process.argv.indexOf('--cache'), CACHE = argi > 0 ? process.argv[argi + 1] : path.join(tmpdir(), 'viewpoint-dem-cache');
mkdirSync(CACHE, { recursive: true });
const M = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - M.lon) * M.kx, -(la - M.lat) * M.kz], toLL = (x, z) => [M.lat - z / M.kz, M.lon + x / M.kx];
const l2x = (lo, z) => (lo + 180) / 360 * (1 << z), l2y = (la, z) => { const r = la * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * (1 << z); };

const tiles = new Map();
async function tile(z, mx, my) {
  const k = `${z}/${mx}/${my}`;
  if (tiles.has(k)) return tiles.get(k);
  const f = path.join(CACHE, `${z}_${mx}_${my}.png`);
  if (!existsSync(f)) {
    const r = await fetch(`${URL0}${k}.png`);
    if (!r.ok) throw Error(`DEM ${k}: ${r.status}`);
    writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  }
  const png = PNG.sync.read(readFileSync(f)), h16 = new Int16Array(65536);
  for (let i = 0, p = 0; i < 65536; i++, p += 4) h16[i] = Math.max(-500, Math.min(32700, Math.round((png.data[p] * 256 + png.data[p + 1] + png.data[p + 2] / 256 - 32768) * 10)));
  tiles.set(k, h16);
  return h16;
}
// korea-stream sampleH16 과 같은 표본
async function dem(z, la, lo) {
  const fx = l2x(lo, z), fy = l2y(la, z), mx = Math.floor(fx), my = Math.floor(fy), h16 = await tile(z, mx, my);
  const px = Math.min(255, Math.max(0, (fx - mx) * 256 - 0.5)), py = Math.min(255, Math.max(0, (fy - my) * 256 - 0.5));
  const x0 = Math.floor(px), y0 = Math.floor(py), x1 = Math.min(255, x0 + 1), y1 = Math.min(255, y0 + 1), u = px - x0, v = py - y0, g = (x, y) => h16[y * 256 + x] * 0.1;
  return (g(x0, y0) * (1 - u) + g(x1, y0) * u) * (1 - v) + (g(x0, y1) * (1 - u) + g(x1, y1) * u) * v;
}
// 10 m 격자 꼭짓점 높이(게임 지형 격자) → 쌍선형
function heightFn(z) {
  const grid = new Map();
  const gv = async (i, j) => { const k = i * 1e6 + j; if (!grid.has(k)) { const [la, lo] = toLL(i * CELL, j * CELL); grid.set(k, await dem(z, la, lo)); } return grid.get(k); };
  return async (x, z_) => {
    const fi = x / CELL, fj = z_ / CELL, i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j;
    const [a, b, c, d] = await Promise.all([gv(i, j), gv(i + 1, j), gv(i, j + 1), gv(i + 1, j + 1)]);
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  };
}
async function ringAt(h, x, z) {
  const h0 = await h(x, z), ring = [];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ring.push(await h(x + Math.cos(a) * RING_M, z + Math.sin(a) * RING_M)); }
  return { h0, ring, rise: h0 - ring.reduce((s, v) => s + v, 0) / 8, over: h0 - Math.max(...ring) };
}
const passes = (r, margin) => r.over >= -TOP_SLACK + margin / 4 && r.rise >= RISE_M + margin;

const out = {}, rep = [];
for (const [name, kind, la, lo] of VIEW_DATA.views) {
  const [sx, sz] = toXZ(la, lo), h14 = heightFn(14), h12 = heightFn(12);
  const here = await ringAt(h14, sx, sz);
  // 먼저 z14 에서 솟은 정도로 거칠게 고르고(20 m 간격), 좋은 곳 둘레를 10 m 로 다시
  const cand = [];
  for (let dz = -SEARCH_M; dz <= SEARCH_M; dz += 20) for (let dx = -SEARCH_M; dx <= SEARCH_M; dx += 20) {
    if (Math.hypot(dx, dz) > (process.env.VIEW_SEARCH_M ? SEARCH_M : cap(name, kind))) continue;
    const x = sx + dx, z = sz + dz, h0 = await h14(x, z);
    cand.push([h0, x, z]);
  }
  cand.sort((a, b) => b[0] - a[0]);
  let best = null;
  for (const [, cx, cz] of cand.slice(0, 40)) for (let dz = -20; dz <= 20; dz += STEP) for (let dx = -20; dx <= 20; dx += STEP) {
    const x = cx + dx, z = cz + dz, r14 = await ringAt(h14, x, z);
    if (!passes(r14, MARGIN)) continue;
    const r12 = await ringAt(h12, x, z);
    if (!passes(r12, MARGIN / 2)) continue;
    if (!best || r14.rise > best.r14.rise) best = { x, z, r14, r12 };
  }
  if (!best || (!process.env.VIEW_SEARCH_M && Math.hypot(best.x - sx, best.z - sz) > cap(name, kind))) { out[name] = null; rep.push(`${name} (${kind}): no point within ${process.env.VIEW_SEARCH_M ? SEARCH_M : cap(name, kind)} m passes (here rise ${here.rise.toFixed(1)} m)`); continue; }
  const [tla, tlo] = toLL(best.x, best.z), moved = Math.hypot(best.x - sx, best.z - sz);
  out[name] = [+tla.toFixed(6), +tlo.toFixed(6), +best.r14.h0.toFixed(1), best.r14.ring.map(v => +v.toFixed(1))];
  rep.push(`${name}: top ${tla.toFixed(6)},${tlo.toFixed(6)} h ${best.r14.h0.toFixed(1)} rise ${best.r14.rise.toFixed(1)} (z12 ${best.r12.rise.toFixed(1)}) moved ${moved.toFixed(0)} m; at the listed point rise ${here.rise.toFixed(1)} m`);
}
const body = `// 자동 생성: node scripts/viewpoint-dem.mjs (네트워크로 게임과 같은 지형 타일을 읽어 확인, 손으로 고치지 말 것)
// 지점마다 게임 지형(terrarium z14, 10 m 격자)에서 정상 규칙(view-core isTop)을 여유 있게 넘는 가장 솟은 자리. null 이면 옮길 수 있는 거리
// (산 정상 ${MOVE_MAX.peak} m, 언덕 위 공원 ${MOVE_MAX.hill} m, 전망대 ${MOVE_MAX.view} m) 안에 없어 뺌.
// [정상 위도, 정상 경도, 그 자리 높이 m, 둘레 ${RING_M} m 8곳 높이(동쪽부터 45°씩)]
export const VIEW_TOP = ${JSON.stringify(out)};
`;
console.log(rep.join('\n'));
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = readFileSync(OUT, 'utf8'); } catch {}
  if (cur !== body) { console.error('view-top.js 가 지형 확인 결과와 다름: node scripts/viewpoint-dem.mjs'); process.exit(1); }
  console.log('view-top.js OK');
} else writeFileSync(OUT, body);
