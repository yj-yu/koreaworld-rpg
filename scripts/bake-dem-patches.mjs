// 지방 언덕,산 정상 둘레 지형 조각 굽기 (public/data/dem-patches.bin). 네트워크 필요(지형 타일 읽기만), 게임은 이 파일만 읽음.
// 까닭: 지방 지형(src/korea-stream.js buildTerrain)은 terrarium 타일(AWS elevation-tiles-prod z14)을 런타임에 받음. 받지 못하면(막힌 망, 오프라인)
//   2 km 개요 평균이 땅이 되어 언덕이 사라짐: gpu-a shots-1215-c 목포 유달산 yd0, yd1, yd4 땅 16.4, 17.6, 17.3 m(= 개요 16.3, 17.7, 17.3 m,
//   DEM 은 66, 120, 97 m), ±60 m 높이 차 2 m. 다시 받기(DEM_RETRY)는 망이 돌아와야 소용 있음.
// 조각: 이름 난 전망 산,언덕(public/journey/view-data.js 유달산 포함, 정상 자리는 view-top.js) 둘레 PATCH_R m 네모를 PATCH_CELL m 격자로.
//   격자점 높이는 게임과 같은 표본(z14, 픽셀마다 0.1 m int16, 쌍선형: korea-stream sampleH16)이라 망이 돌아와 DEM 으로 다시 지어도 높이가 그대로.
//   런타임은 DEM 표본이 없는 칸에서만 이 조각을 씀(가장자리 FEATHER m 는 개요로 녹임).
// 형식(작은 끝): 'DEMP' u32, 판 u16, 개수 u16, 조각마다 x0 f32, z0 f32 (세계 좌표, 격자 첫 점), n u16, cell u16, 이름 길이 u8 + UTF-8 이름, 높이 n*n int16 (0.1 m)
// 지형 데이터: Mapzen/Tilezen terrain tiles on AWS Open Data (SRTM, GMTED 등 공개 자료 합성; LICENSE, docs/ASSETS.md), 게임이 런타임에 읽는 것과 같음
// 사용: node scripts/bake-dem-patches.mjs [--check] [--cache DIR] [--chogang | --yeongju | --slopes]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PNG } from 'pngjs';

import { YEONGJU_DEM, SLOPE_DEM } from '../public/app-ext/korea-stream.js';
import { regionalViews } from './viewpoint-peaks.mjs';

const root = new URL('../', import.meta.url);
const { VIEW_DATA } = await import(new URL('public/journey/view-data.js', root).href);
const { VIEW_TOP } = await import(new URL('public/journey/view-top.js', root).href);
const { encodeDemPatches, decodeDemPatches, PATCH_R, PATCH_CELL } = await import(new URL('src/dem-patches.js', root).href);
const { fillPits, createKoreaStreamer } = await import(new URL('src/korea-stream.js', root).href);
// Optional, downloaded only on the Chogangcheon bend. Both sides of
// the channel fit inside 450 m, plus the usual 300 m of feathering.
const bend = process.argv.includes('--chogang');
const yeongju = process.argv.includes('--yeongju');
const slopes = process.argv.includes('--slopes');
if ([bend, yeongju, slopes].filter(Boolean).length > 1) throw Error('Choose one of --chogang, --yeongju or --slopes');
const OUT = new URL(bend ? 'public/data/chogang.bin' : 'public/data/dem-patches.bin', root);
const URL0 = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';
const argi = process.argv.indexOf('--cache'), CACHE = argi > 0 ? process.argv[argi + 1] : path.join(tmpdir(), 'viewpoint-dem-cache');
mkdirSync(CACHE, { recursive: true });
const manifest = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8'));
const M = manifest.origin;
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
  fillPits(h16);
  tiles.set(k, h16);
  return h16;
}
// korea-stream sampleH16 과 같은 표본
async function dem(la, lo, z = 14) {
  const fx = l2x(lo, z), fy = l2y(la, z), mx = Math.floor(fx), my = Math.floor(fy), h16 = await tile(z, mx, my);
  const px = Math.min(255, Math.max(0, (fx - mx) * 256 - 0.5)), py = Math.min(255, Math.max(0, (fy - my) * 256 - 0.5));
  const x0 = Math.floor(px), y0 = Math.floor(py), x1 = Math.min(255, x0 + 1), y1 = Math.min(255, y0 + 1), u = px - x0, v = py - y0, g = (x, y) => h16[y * 256 + x] * 0.1;
  return (g(x0, y0) * (1 - u) + g(x1, y0) * u) * (1 - v) + (g(x0, y1) * (1 - u) + g(x1, y1) * u) * v;
}
async function sample(name, cx, cz, radius, cell, compact = false) {
  const n = Math.round(2 * radius / cell) + 1;
  const start = c => compact ? c - radius : Math.round((c - radius) / cell) * cell;
  const x0 = start(cx), z0 = start(cz), h = new Int16Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [a, b] = toLL(x0 + i * cell, z0 + j * cell);
    h[j * n + i] = Math.max(-500, Math.min(32700, Math.round(await dem(a, b) * 10)));
  }
  let mx = -1e9; for (const v of h) mx = Math.max(mx, v / 10);
  console.log(`${name}: ${n}x${n} at ${cell} m, top ${mx.toFixed(1)} m`);
  return { name, x0, z0, n, cell, h };
}
function save(OUT, patches) {
  const buf = encodeDemPatches(patches);
  if (process.argv.includes('--check')) {
    const cur = existsSync(OUT) ? new Uint8Array(readFileSync(OUT)) : null, now = new Uint8Array(buf);
    if (!cur || cur.length !== now.length || cur.some((v, i) => v !== now[i])) { console.error('Stale elevation file. Run the same command without --check'); process.exit(1); }
    console.log(`${path.basename(OUT.pathname)} OK (${decodeDemPatches(buf).length} patches, ${now.length} bytes)`);
  } else { writeFileSync(OUT, Buffer.from(buf)); console.log(`wrote public/data/${path.basename(OUT.pathname)}: ${patches.length} patches, ${buf.byteLength} bytes`); }
}
// The first view skips the road pack. Bake just the graded cells around
// the museum gate with the usual offline terrain and the new raw patch.
// Never use an older copy of the file or depend on which network replies.
async function drive(file, raw) {
  const { decodeTerrainTile } = await import('../src/chunk-decode.js');
  const fetch = globalThis.fetch;
  globalThis.fetch = async name => {
    if (/^https?:/.test(name)) return new Response(null, { status: 404 });
    if (name === file) return new Response(encodeDemPatches([raw]));
    const url = new URL('public/' + name, root);
    return existsSync(url) ? new Response(readFileSync(url)) : new Response(null, { status: 404 });
  };
  try {
    const kr = createKoreaStreamer({ manifest, assetUrl: s => s });
    await kr.readyP;
    const t = decodeTerrainTile(await kr.buildTerrain(122, -6), true);
    if (kr.demMissed(122, -6)) throw Error('Incomplete museum terrain');
    const x0 = 122750, z0 = -5180, n = 9, cell = 10, h = new Int16Array(n * n);
    const start = (z0 - t.z0) / cell * t.n + (x0 - t.x0) / cell;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = Math.round(t.heights[start + j * t.n + i] * 10);
    return { name: '문학관 진입로', x0, z0, n, cell, h };
  } finally { globalThis.fetch = fetch; }
}
if (yeongju || slopes) {
  // Same 10 m lattice as buildTerrain, including the slopes under the houses.
  for (const [file, name, x, z, radius] of (yeongju ? YEONGJU_DEM : SLOPE_DEM)) {
    const patches = [await sample(name, x, z, radius, 10)];
    if (file === 'data/slopes-hyoseok.bin') patches.push(await drive(file, patches[0]));
    save(new URL('public/' + file, root), patches);
  }
} else {
  const spots = bend ? [['월류봉 초강천', 36.2336087, 127.8910359]] : VIEW_DATA.views.map(([name, , la, lo]) => {
    const summit = VIEW_TOP[name];
    if (!summit) return [name, la, lo];
    return [name, summit[0], summit[1]];
  });
  const patches = [];
  for (const [name, la, lo] of spots) {
    // A 500 m radius keeps the 150 m stamp ring clear of the 300 m feather.
    // Center the compact grid on the baked top so steep summits retain their height.
    const compact = !bend && regionalViews.some(([id]) => id === name);
    const radius = bend ? 750 : compact ? 500 : PATCH_R, cell = compact ? 50 : PATCH_CELL;
    patches.push(await sample(name, ...toXZ(la, lo), radius, cell, compact));
  }
  save(OUT, patches);
}
