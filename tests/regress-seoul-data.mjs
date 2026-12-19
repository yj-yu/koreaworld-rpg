import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { loadSeoulBootData } from '../src/seoul-boot.js';
import { axes } from '../src/streamer.js';
import { HAN_RIVER_URL } from '../src/hanriver.js';
import { CHEONGGYE_URL } from '../src/cheonggyecheon.js';
import {
  SEOUL_DISTRICTS, SEOUL_DONGS, SEOUL_DONGS_URL, SEOUL_DISTRICT_BOUNDARIES_URL,
  WORLD_STATIC_URL, detectSeoulDistrict, setSeoulDistricts,
} from '../src/districts.js';

const seam = [37.46, 126.915];
// 자치구 메타는 world-static.json에서 주입, 동,경계 로드 전 최근접 시드 폴백 검증을 위해 먼저 주입
assert.equal(SEOUL_DISTRICTS.length, 0);
setSeoulDistricts(JSON.parse(readFileSync(new URL('../public/' + WORLD_STATIC_URL, import.meta.url), 'utf8')).districts);
assert.equal(SEOUL_DISTRICTS.length, 25);
assert.equal(SEOUL_DONGS.length, 0);
assert.equal(detectSeoulDistrict(...seam).name, '금천구');

// 길 셰이더와 워커의 칠 비트가 함께 바뀔 때 올리는 판 번호(?paint=N)는 seoul-boot.js에서 읽는다
const paintQ = /'data\/streamer-shaders\.json'\) \+ '(\?paint=\d+)'/.exec(readFileSync(new URL('../src/seoul-boot.js', import.meta.url), 'utf8'));
assert.ok(paintQ, 'seoul-boot asks for the shader bundle with a paint version');
const shaderPath = 'data/streamer-shaders.json' + paintQ[1];
const assetPaths = ['chunks/manifest.json', shaderPath, SEOUL_DONGS_URL, WORLD_STATIC_URL, HAN_RIVER_URL, CHEONGGYE_URL, SEOUL_DISTRICT_BOUNDARIES_URL];
async function loadBoot(failBoundaries = false) {
  const requested = [], warnings = [];
  let release;
  const blocked = new Promise(resolve => { release = resolve; });
  const boot = {};
  const originalFetch = globalThis.fetch, originalWarn = console.warn;
  console.warn = (...args) => warnings.push(args);
  globalThis.fetch = async path => {
    requested.push(path);
    await blocked;
    if (failBoundaries && path === SEOUL_DISTRICT_BOUNDARIES_URL) return { ok: false, status: 404 };
    return { ok: true, json: async () => JSON.parse(await readFile(new URL('../public/' + path, import.meta.url), 'utf8')) };
  };
  try {
    const promise = loadSeoulBootData(boot);
    try {
      assert.deepEqual(requested, assetPaths, 'all boot JSON requests start before any completes');
    } finally {
      release();
      const [manifest] = await promise;
      assert.ok(manifest.grid);
    }
    assert.ok(boot.ui.lsK.length && boot.ui.t.length);
    assert.deepEqual(axes(new Set([boot.ui.ax[0]])).slice(0, 2), [1, 0]);
    assert.equal(boot.worldStatic.districts.length, 25);
    assert.equal(warnings.length, failBoundaries ? 1 : 0);
  } finally {
    globalThis.fetch = originalFetch;
    console.warn = originalWarn;
  }
}
await loadBoot(true);
assert.equal(SEOUL_DONGS.length, 184);
await loadBoot();
const districts = new Set(SEOUL_DISTRICTS.map(d => d.name));
assert.equal(SEOUL_DONGS.length, 184);
assert.equal(new Set(SEOUL_DONGS.map(row => row.gu)).size, 25);
assert.ok(SEOUL_DONGS.every(row => districts.has(row.gu) && row.name && Number.isFinite(row.lat) && Number.isFinite(row.lon)));
assert.equal(detectSeoulDistrict(...seam).name, '관악구', 'loaded polygons override the nearest seed');

const restore = localLandmarkFiles();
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
  assert.equal(hyperion.glb, 'models/heroes/hyperion.glb');
  await Promise.all([landmarks.ensureNear(forest), landmarks.ensureNear(hyperion)]);
  for (const entry of [forest, hyperion]) {
    assert.equal(entry.nearLoaded, true, entry.id);
    assert.ok(entry.nearGroup.children.some(mesh => mesh.geometry.getAttribute('position').count > 0));
  }
  assert.notEqual(forest.nearGroup, hyperion.nearGroup);
} finally {
  landmarks?.dispose();
  restore();
}
console.log('[PASS] A06/A07 lazy builders and asynchronous Seoul district data');
