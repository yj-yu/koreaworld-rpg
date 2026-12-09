import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import {
  SEOUL_DISTRICTS, SEOUL_DONGS, SEOUL_DONGS_URL, SEOUL_DISTRICT_BOUNDARIES_URL,
  WORLD_STATIC_URL, detectSeoulDistrict, setSeoulDongs, setSeoulDistrictBoundaries, setSeoulHeroLandmarks, setSeoulDistricts, setLandmarkDemY,
} from '../src/districts.js';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const start = main.indexOf('[manifest] = await Promise.all(');
const end = main.indexOf(']);', start);
assert.ok(start !== -1 && end > start);
const boot = main.slice(start, end + 3);
const fetchHelper = main.match(/^const getJ = .*$/m)?.[0];
assert.ok(fetchHelper, 'boot fetch helper');
const seam = [37.46, 126.915];
// [JS-DIET-3] 자치구 메타는 world-static.json에서 주입 — 동,경계 로드 전 최근접 시드 폴백 검증을 위해 먼저 주입
assert.equal(SEOUL_DISTRICTS.length, 0);
setSeoulDistricts(JSON.parse(readFileSync(new URL('../public/' + WORLD_STATIC_URL, import.meta.url), 'utf8')).districts);
assert.equal(SEOUL_DISTRICTS.length, 25);
assert.equal(SEOUL_DONGS.length, 0);
assert.equal(detectSeoulDistrict(...seam).name, '금천구');

const HAN_RIVER_URL = 'data/han-river.json'; // [JS-DIET-2] 한강 스파인,교량 데이터 부팅 병렬 로드
const shaderPath = 'data/streamer-shaders.json';
const assetPaths = ['chunks/manifest.json', shaderPath, SEOUL_DONGS_URL, WORLD_STATIC_URL, HAN_RIVER_URL, SEOUL_DISTRICT_BOUNDARIES_URL];
async function loadBoot(failBoundaries = false) {
  const requested = [], warnings = [];
  let release;
  const blocked = new Promise(resolve => { release = resolve; });
  const shaders = {};
  const ctx = {
    manifest: undefined, UI: null, assetUrl: path => path, SEOUL_DONGS_URL, SEOUL_DISTRICT_BOUNDARIES_URL,
    setStreamerShaders: value => { shaders.streamer = value; },
    setHanWaterShader: value => { shaders.water = value; },
    setSkyFrag: value => { shaders.sky = value; },
    worldStatic: undefined, WORLD_STATIC_URL, setSeoulDongs, setSeoulDistrictBoundaries, setSeoulHeroLandmarks, setSeoulDistricts, setLandmarkDemY,
    setTodPresets() {}, setHanBridgeNames() {}, setFleetData() {}, HAN_RIVER_URL, setHanRiverData() {},
    console: { warn: (...args) => warnings.push(args) },
    fetch: async path => {
      requested.push(path);
      await blocked;
      if (failBoundaries && path === SEOUL_DISTRICT_BOUNDARIES_URL) return { ok: false, status: 404 };
      return { ok: true, json: async () => JSON.parse(await readFile(new URL('../public/' + path, import.meta.url), 'utf8')) };
    },
  };
  const promise = runInNewContext(fetchHelper + '\n(async () => { ' + boot + ' })()', ctx);
  try {
    assert.deepEqual(requested, assetPaths, 'all boot JSON requests start before any completes');
  } finally {
    release();
  }
  await promise;
  assert.ok(ctx.manifest.grid);
  assert.ok(shaders.streamer.ui.lsK.length && shaders.streamer.ui.t.length);
  assert.equal(ctx.UI, shaders.streamer.ui);
  assert.equal(shaders.water, shaders.streamer.hanWater);
  assert.equal(shaders.sky, shaders.streamer.skyFrag);
  assert.equal(warnings.length, failBoundaries ? 1 : 0);
}
await loadBoot(true);
assert.equal(SEOUL_DONGS.length, 184);
await loadBoot();
const districts = new Set(SEOUL_DISTRICTS.map(d => d.name));
assert.equal(SEOUL_DONGS.length, 184);
assert.equal(new Set(SEOUL_DONGS.map(row => row.gu)).size, 25);
assert.ok(SEOUL_DONGS.every(row => districts.has(row.gu) && row.name && Number.isFinite(row.lat) && Number.isFinite(row.lon)));
assert.equal(detectSeoulDistrict(...seam).name, '관악구', 'loaded polygons override the nearest seed');

const canvasContext = { fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }) };
globalThis.document = { createElement: () => ({ getContext: () => canvasContext }) };
const originalFetch = globalThis.fetch;
globalThis.fetch = async path => {
  assert.equal(path, 'data/landmarks-meta.json');
  return new Response(await readFile(new URL('../public/' + path, import.meta.url)));
};
const scene = { add() {}, remove() {} };
let landmarks;
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  landmarks = createLandmarkManager({ scene, heightAt: () => 0 });
  const forest = landmarks.get('dream-forest-tower'), hyperion = landmarks.get('hyperion');
  for (const entry of [forest, hyperion]) {
    assert.ok(entry?.farMesh);
    assert.ok(entry.footprints.length);
    assert.equal(entry.nearLoaded, false);
  }
  assert.equal(hyperion.footprints.length, 3);
  await Promise.all([landmarks.ensureNear(forest), landmarks.ensureNear(hyperion)]);
  for (const entry of [forest, hyperion]) {
    assert.equal(entry.nearLoaded, true, entry.id);
    assert.ok(entry.nearGroup.children.some(mesh => mesh.geometry.getAttribute('position').count > 0));
  }
  assert.notEqual(forest.nearGroup, hyperion.nearGroup);
} finally {
  landmarks?.dispose();
  globalThis.fetch = originalFetch;
  delete globalThis.document;
}
console.log('[PASS] A06/A07 lazy builders and asynchronous Seoul district data');
