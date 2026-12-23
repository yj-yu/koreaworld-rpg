// 지방 지형 DEM 다시 받기(src/korea-stream.js demMissed,demWait, src/streamer.js fetchTRaw,갱신 고리): gpu-a shots-1214-y 목포 유달산(34.7880,126.3780)이
// 땅 15~18 m(2 km 개요 평균)로 평평했음. 그 촬영 자리 모두 개요 높이라 terrarium 요청이 다 실패한 것이고, 실패는 캐시하지 않았지만 개요로 지은 타일은 캐시되어
// 머무는 내내 평평했음. 이제 DEM 타일 하나라도 실패(네트워크 오류, 다시 해도 404 아닌 상태)한 채 지은 타일은 기록되어, 스트리머가 빠른 타일처럼 두고
// DEM_RETRY_MS(실패마다 두 배, DEM_RETRY_MAX 까지) 뒤 다시 지음. 404(그 자리 자료 없음)와 DEM 을 못 읽는 환경(캔버스 없음: node 시험들)은 실패가 아님.
// 네트워크 없이: 합성 terrarium PNG(유달산 자리 199 m 봉우리)와 캔버스 흉내(pngjs)
// Run: node tests/korea-dem-retry.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const { createKoreaStreamer, DEM_RETRY_MS, DEM_RETRY_MAX } = await import('../src/korea-stream.js');
const { decodeTerrainTile } = await import('../src/chunk-decode.js');
const man = JSON.parse(rd('public/chunks/manifest.json')), O = man.origin, xz = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const PEAK = [34.78995, 126.37251], SPOT = [34.7880, 126.3780];
// 합성 terrarium: 봉우리 199 m 에서 1 km 마다 180 m 씩 낮아지는 원뿔(바닥 5 m)
const z2ll = (z, x, y) => { const n = 2 ** z; return [Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI, x / n * 360 - 180]; };
const synth = (z, mx, my) => {
  const p = new PNG({ width: 256, height: 256 }), [pz, px] = xz(...PEAK);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const [la, lo] = z2ll(z, mx + (i + .5) / 256, my + (j + .5) / 256), [x, zz] = xz(la, lo), d = Math.hypot(x - pz, zz - px);
    const h = Math.max(5, 199 - d * .18) + 32768, o = (j * 256 + i) * 4;
    p.data[o] = Math.floor(h / 256); p.data[o + 1] = Math.floor(h) % 256; p.data[o + 2] = Math.round((h % 1) * 256) % 256; p.data[o + 3] = 255;
  }
  return PNG.sync.write(p);
};
let mode = 'fail', demCalls = 0;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('elevation-tiles')) {
    demCalls++;
    if (mode === 'fail') throw new TypeError('Failed to fetch');
    if (mode === '404') return new Response(null, { status: 404 });
    const m = s.match(/(\d+)\/(\d+)\/(\d+)\.png$/); return new Response(synth(+m[1], +m[2], +m[3]), { status: 200 });
  }
  if (/^https?:/.test(s)) return new Response(null, { status: 404 });
  const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, ''));
  return fs.existsSync(fp) ? new Response(fs.readFileSync(fp)) : new Response(null, { status: 404 });
};
// 캔버스 흉내: createImageBitmap(blob) -> RGBA, drawImage 가 그대로 담고 getImageData 가 돌려줌
const canvasOn = () => {
  globalThis.createImageBitmap = async blob => { const p = PNG.sync.read(Buffer.from(await blob.arrayBuffer())); return { data: p.data, close() {} }; };
  globalThis.OffscreenCanvas = class {
    constructor(width, height) { this.width = width; this.height = height; }
    getContext(...args) {
      // The same streamer also paints a sign atlas. Only the 256 px
      // Terrarium tiles use this image decoder.
      if (this.width !== 256 || this.height !== 256) return document.createElement('canvas').getContext(...args);
      let d = new Uint8ClampedArray(256 * 256 * 4);
      return { clearRect() { d.fill(0); }, drawImage(b) { d = new Uint8ClampedArray(b.data); }, getImageData() { return { data: d }; } };
    }
  };
};
let T = 1e12; Date.now = () => T;
const mk = async () => { const kr = createKoreaStreamer({ scene: null, manifest: man, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP; return kr; };
const [sx, sz] = xz(...SPOT), [px, pz] = xz(...PEAK), tx = Math.floor(sx / 1000), tz = Math.floor(sz / 1000);
const hAt = (t, x, z) => t.heights[Math.round((z - t.z0) / 10) * t.n + Math.round((x - t.x0) / 10)];

// 1. 캔버스가 없으면(node 시험들) DEM 을 아예 안 읽음: 실패 아님, 개요 높이
{
  const kr = await mk(); assert.equal(typeof OffscreenCanvas, 'undefined');
  const t = decodeTerrainTile(await kr.buildTerrain(tx, tz));
  assert.equal(demCalls, 0); assert.equal(kr.demMissed(tx, tz), false); assert.equal(kr.demWait(tx, tz), false);
  assert.ok(Math.abs(hAt(t, sx, sz) - kr.macroHeightAt(sx, sz)) < 1, 'overview height without DEM');
}
canvasOn();
// 2. 실패: 개요 높이(평평, 촬영과 같음)로 지어지고 기록됨, 기다리는 동안 demWait, 실패마다 두 배(DEM_RETRY_MAX 까지)
const kr = await mk();
{
  const t = decodeTerrainTile(await kr.buildTerrain(tx, tz)), ov = kr.macroHeightAt(sx, sz);
  assert.ok(demCalls > 0); assert.ok(Math.abs(hAt(t, sx, sz) - ov) < 1 && ov < 25, `flat ${hAt(t, sx, sz)} overview ${ov}`);
  assert.equal(kr.demMissed(tx, tz), true); assert.equal(kr.demWait(tx, tz), true);
  T += DEM_RETRY_MS - 1; assert.equal(kr.demWait(tx, tz), true); T += 2; assert.equal(kr.demWait(tx, tz), false, 'retry due');
  await kr.buildTerrain(tx, tz); T += DEM_RETRY_MS + 1; assert.equal(kr.demWait(tx, tz), true, 'second miss waits twice as long'); T += DEM_RETRY_MS; assert.equal(kr.demWait(tx, tz), false);
  for (let i = 0; i < 8; i++) await kr.buildTerrain(tx, tz);
  T += DEM_RETRY_MAX - 1; assert.equal(kr.demWait(tx, tz), true); T += 2; assert.equal(kr.demWait(tx, tz), false, 'capped');
  assert.equal(kr.demMissed(tx + 5, tz), false, 'other tiles untouched');
}
// 3. 네트워크가 돌아오면 다시 지은 타일에 산이 서고 기록이 지워짐
{
  mode = 'ok'; const t = decodeTerrainTile(await kr.buildTerrain(tx, tz));
  assert.equal(kr.demMissed(tx, tz), false); assert.equal(kr.demWait(tx, tz), false);
  const ptx = Math.floor(px / 1000), ptz = Math.floor(pz / 1000), tp = ptx === tx && ptz === tz ? t : decodeTerrainTile(await kr.buildTerrain(ptx, ptz));
  assert.ok(hAt(tp, px, pz) > 190, 'peak ' + hAt(tp, px, pz)); assert.ok(hAt(t, sx, sz) > 60, 'slope ' + hAt(t, sx, sz));
}
// 4. 404(자료 없음)는 실패가 아님: 개요로 짓고 다시 받지 않음
{
  mode = '404'; const kr2 = await mk(); await kr2.buildTerrain(tx, tz);
  assert.equal(kr2.demMissed(tx, tz), false); assert.equal(kr2.demWait(tx, tz), false);
}
// 5. 스트리머 연결: 실패 타일은 빠른 타일로 두고(갱신 고리가 다시 지음), 기다리는 동안은 캐시를 씀(청크마다 다시 짓지 않음), 갱신 고리도 기다림
const st = rd('src/streamer.js');
assert.ok(/const miss = !isS && !!krMod\?\.demMissed\?\.\(tx, tz\), upgraded = tFast\.has\(k\) && !fast && !miss;\s*if \(fast \|\| miss\) tFast\.add\(k\); else tFast\.delete\(k\);/.test(st), 'miss tiles stay fast');
assert.ok(/if \(hit && \([^\n]*\|\| krMod\?\.demWait\?\.\(tx, tz\)\)\) \{ if \(!tDataC\.has\(k\)\) cacheTD\(k, hit\); return hit; \}/.test(st), 'cached build while waiting');
assert.ok(/if \(!cur\.fast \|\| lSpd > 28 \|\| \(!cur\.groundChanged && krMod\?\.demWait\?\.\(tx, tz\)\)\) continue;/.test(st), 'only already received ground changes can refresh during the wait');
// Keep the network down while the local hill samples recover. Check the
// vertices in the scene as well as the ground used by a stationary player.
{
  const { THREE, S, D, manifest, overviewBuf, createZeroHitch, getJ } = await import('../scripts/stream-test-world.mjs');
  D.setSeoulDistrictBoundaries(await getJ('data/seoul-district-boundaries.json'));
  const file = globalThis.fetch;
  let elapsed = 0, patches = 0, overviews = 0, lists = 0;
  performance.now = () => elapsed;
  globalThis.fetch = async (url, options) => {
    if (/^https?:/.test(url)) throw new TypeError('offline');
    if (String(url).endsWith('korea-atlas.json')) {
      lists++;
      if (lists === 1) throw new TypeError('no catalogue yet');
    }
    if (String(url).endsWith('korea-overview.bin')) {
      overviews++;
      if (overviews === 1) return new Response(new ArrayBuffer(10));
    }
    if (String(url).endsWith('dem-patches.bin')) {
      patches++;
      if (elapsed < 30000) return new Response(fs.readFileSync('public/data/dem-patches.bin').subarray(0,-1));
    }
    return file(url, options);
  };
  // Leave vertices on the CPU for inspection instead of sending them to GL.
  globalThis.location.search = '?pool=0';
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60,16/9,1,30000);
  const stream = S.createChunkStreamer(scene, manifest, overviewBuf, null, createZeroHitch({scene,camera}));
  stream.setQuality('low');
  const x = Math.round(px / 10) * 10, z = Math.round(pz / 10) * 10;
  const vx = x / 10 - Math.floor(x / 1000) * 100, vz = z / 10 - Math.floor(z / 1000) * 100;
  const sample = async ms => {
    T += ms;
    elapsed += ms;
    await stream.ensureInitial(x,z);
    const ground = S.heightAt(x,z), mesh = [], vertex = vz * 101 + vx;
    scene.traverse(o => {
      const p = o.geometry?.getAttribute?.('position');
      if (p?.count === 101 * 101 && p.getX(vertex) === x && p.getZ(vertex) === z) mesh.push(p.getY(vertex));
    });
    assert.deepEqual(mesh, [ground], 'the ground and visible terrain must change together');
    return ground;
  };
  assert.equal(await sample(0), 0);
  assert.ok(!stream.korea.kov && !stream.korea.atlas);
  assert.equal(await sample(0), 0);
  assert.equal(overviews, 1, 'no immediate second request');
  assert.equal(lists, 1);
  assert.equal(patches, 0);
  const fallback = await sample(11000);
  assert.ok(fallback > 10 && fallback < 30, 'the overview can recover first');
  assert.equal(overviews, 2);
  assert.equal(lists, 2);
  assert.ok(stream.korea.kov && stream.korea.atlas);
  assert.equal(patches, 0, 'adjacent chunks share the first failed DEM request');
  assert.equal(await sample(11000), fallback, 'a partial patch file is retried later');
  assert.equal(patches, 1);
  const peak = await sample(21000);
  assert.ok(peak > 190 && peak < 205, 'the local hill supplants the overview');
  assert.equal(patches, 2);
  assert.equal(await sample(43000), peak);
  assert.equal(patches, 2, 'keep successful local data during further online retries');
  assert.equal(overviews, 2);
  console.log('[PASS] Yudalsan visible terrain and walking height', fallback, peak);
}
for (const s of [rd('public/app-ext/korea-stream.js'), st, rd('tests/korea-dem-retry.mjs')]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));
console.log(`[PASS] korea DEM retry: a tile built while a terrarium request failed (Mokpo Yudalsan, shots-1214-y: overview 16 m on a 199 m hill) is recorded, waits ${DEM_RETRY_MS / 1000} s (doubling, up to ${DEM_RETRY_MAX / 1000} s) and builds the hill once the DEM loads; 404 and no-canvas are not misses; the streamer keeps such a tile fast, serves its cached build while waiting and upgrades it after`);
process.exit(0);
