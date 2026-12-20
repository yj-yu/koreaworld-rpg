// Node-only CPU commit benchmark: real stream requests and worker payloads,
// with no GPU, driver or browser timings in the measured commit region.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as THREE from 'three';
import { createZeroHitch } from '../src/zero-hitch.js';

const root = new URL('../', import.meta.url), PUB = fileURLToPath(new URL('public/', root));
const ref = process.argv.find(arg => arg.startsWith('--ref='))?.slice(6);
const prior = new Map();
if (ref) for (const file of ['src/streamer.js', 'src/shell-pool.js']) {
  prior.set(new URL(file, root).href, execFileSync('git', ['show', ref + ':' + file], { cwd: root, encoding: 'utf8' }));
}
registerHooks({ load: (url, context, next) => prior.has(url) || url.endsWith('.css')
  ? { format: 'module', source: prior.get(url) || '', shortCircuit: true } : next(url, context) });
const ctx2d = new Proxy({}, {
  get(t, k) {
    if (k in t) return t[k];
    if (k === 'getImageData' || k === 'createImageData') return (x, y, w = 1, h = 1) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(1, w * h * 4)) });
    if (k === 'measureText') return () => ({ width: 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 });
    if (/^create(Linear|Radial|Conic)Gradient$|^createPattern$/.test(k)) return () => ({ addColorStop() {} });
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});
const mkCanvas = () => ({ width: 1, height: 1, style: {}, getContext: () => ctx2d, toDataURL: () => '', addEventListener() {}, appendChild() {} });
globalThis.document ||= { baseURI: new URL('public/', root).href, createElement: () => mkCanvas(), body: { appendChild() {} } };
// Like the canvas shim above, this supplies no pixels. The real glyph path
// still runs through the browser render tests.
globalThis.Path2D ||= class {};
globalThis.Image ||= class { set src(_) { setTimeout(() => this.onerror?.(new Error('no image in node')), 0); } };
if (!globalThis.localStorage?.getItem) Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null, setItem() {} }, configurable: true });
globalThis.location ||= { search: '' };

const fileFor = u => path.join(PUB, String(u).split('?')[0].replace(/^\.?\/+/, ''));
globalThis.fetch = async (u, opt) => {
  if (opt?.signal?.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' });
  const f = fileFor(u), ok = existsSync(f);
  const buf = () => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  return { ok, status: ok ? 200 : 404, json: async () => JSON.parse(readFileSync(f, 'utf8')), arrayBuffer: async () => buf(), text: async () => readFileSync(f, 'utf8') };
};

// Initializing the road module uses dynamic import. Keep the single worker's
// reply target until that promise resolves, including for parallel init messages.
let replyTo = null, dispatched = Promise.resolve();
const buildCache = new Map();
globalThis.self = { location: { href: 'file:///src/chunk-worker.js' }, postMessage: m => replyTo?._emit(m) };
globalThis.postMessage = m => globalThis.self.postMessage(m);
await import('../src/chunk-worker.js');
const workerOnMessage = globalThis.self.onmessage;
globalThis.Worker = class {
  constructor() { this.ls = new Set(); }
  addEventListener(t, f) { if (t === 'message') this.ls.add(f); }
  removeEventListener(t, f) { this.ls.delete(f); }
  _emit(m) { setImmediate(() => { for (const f of [...this.ls]) f({ data: m }); }); }
  postMessage(m) {
    const run = async () => {
      // 같은 (청크, LOD) 빌드는 첫 실제 워커 출력을 구조 복제로 재생(새 ArrayBuffer, 전송과 같은 소유권). 실제 빌드 2,000회는 수 분이라 회귀 테스트로 과함
      const ck = m.type === 'build' && `${m.key}|${m.lod}`, hit = ck && buildCache.get(ck);
      if (hit) return this._emit({ ...structuredClone(hit), id: m.id });
      replyTo = ck ? { _emit: r => { if (r.type === 'built') buildCache.set(ck, structuredClone(r)); this._emit(r); } } : this;
      try { await workerOnMessage({ data: m }); } finally { replyTo = null; }
    };
    setImmediate(() => { dispatched = dispatched.then(run); });
  }
  terminate() {}
};

const S = await import('../src/streamer.js');
const getJ = async (u, m = 'json') => (await fetch(u))[m]();
const manifest = await getJ('chunks/manifest.json');
S.setStreamerShaders(await getJ('data/streamer-shaders.json'));
const overviewBuf = await getJ(manifest.terrain.overview, 'arrayBuffer');
S.initTerrainOverview(manifest.grid, overviewBuf);
const D = await import('../src/districts.js'), HR = await import('../src/hanriver.js'), O = D.SEOUL_ORIGIN;
{ const j = await getJ(D.WORLD_STATIC_URL); D.setSeoulDistricts(j.districts); D.setLandmarkDemY(j.landmarkDemY); D.setSeoulHeroLandmarks(j.heroLandmarks); HR.setHanBridgeNames?.(j.hanBridgeNames); }
HR.setHanRiverData(await getJ(HR.HAN_RIVER_URL));
const xz = (lat, lon) => ({ x: (lon - O.lon) * O.kx, z: (O.lat - lat) * O.kz });

const tick = () => new Promise(resolve => setImmediate(resolve));
const fakeGL = { COPY_WRITE_BUFFER: 36663, getParameter: () => ({}), bufferData() {}, bindBuffer() {}, bufferSubData() {} }, fakeR = { getContext: () => fakeGL };
const uploaded = new WeakSet();
function fakeRender(scene, root, cam) {
  scene.onBeforeRender(fakeR, scene, cam);
  root.traverse(o => {
    if (!o.isBatchedMesh) return;
    for (const at of [...Object.values(o.geometry.attributes), o.geometry.index]) if (at && !uploaded.has(at)) { uploaded.add(at); at.onUploadCallback?.(); }
    o.onBeforeRender(fakeR, scene, cam);
  });
}


const nativeNow = performance.now.bind(performance);
const budget = 1.8, frames = 600, speed = 500 / 3.6;
const legs = [[1, 0], [0, -1], [-1, 0]];
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, 1, 30000);
const zh = createZeroHitch({ scene, camera });
const stream = S.createChunkStreamer(scene, manifest, overviewBuf, null, zh);
const pos = new THREE.Vector3(), vel = new THREE.Vector3();
const start = xz(37.5665, 126.978);
pos.set(start.x, S.heightAt(start.x, start.z) + 210, start.z);
const aim = () => {
  camera.position.copy(pos);
  camera.lookAt(pos.x + vel.x, pos.y - 15, pos.z + vel.z);
  camera.updateMatrixWorld();
};
async function settle() {
  for (let i = 0; i < 2000; i++) {
    stream.update(pos, vel, true, camera);
    stream.flushCommits(0);
    fakeRender(scene, stream.root, camera);
    await tick();
    const s = stream.stats();
    if (!s.queued && !s.inFlight && !s.commitQueueLen) return;
  }
  throw Error('stream did not settle');
}
await stream.ensureInitial(pos.x, pos.z);
await settle();
stream.resetPerfCounters();

const stats = [];
let offset = 0, over = 0, max = 0;
const baseMeasure = performance.measure.bind(performance);
performance.now = () => nativeNow() + offset;
performance.measure = (name, options, ...extra) => {
  if (name === 'stream-bench') {
    over++;
    max = Math.max(max, options.end - options.start);
    return;
  }
  return baseMeasure(name, options, ...extra);
};
stream.setSpikeLabel('stream-bench');
try {
  for (const [dx, dz] of legs) {
    const first = stream.committedCount;
    over = max = 0;
    stream.resetPerfCounters();
    vel.set(dx * speed, 0, dz * speed);
    for (let f = 0; f < frames; f++) {
      offset += 1000 / 60;
      pos.addScaledVector(vel, 1 / 60);
      pos.y = S.heightAt(pos.x, pos.z) + 210;
      aim();
      stream.update(pos, vel, false, camera);
      if (f % 4 === 0) fakeRender(scene, stream.root, camera);
      await tick();
    }
    const commits = stream.committedCount - first;
    assert.ok(commits >= 10, 'flight must exercise the commit queue');
    const state = stream.stats().zeroHitch;
    stats.push({ over, commits, maxMs: +(max || state.maxCommitMs).toFixed(3),
      p95Ms: state.p95CommitMs });
  }
} finally {
  performance.now = nativeNow;
  performance.measure = baseMeasure;
  stream.setSpikeLabel(null);
}
await settle();
stream.drainDisposals();
const final = stream.stats();
assert.equal(final.commitQueueLen, 0);
assert.equal(final.zeroHitch.pendingDisposals, 0);
console.log(JSON.stringify({ kmh: speed * 3.6, budget, frames: frames * legs.length, legs: stats,
  overBudgetFrames: stats.reduce((n, leg) => n + leg.over, 0),
  finalChunks: final.totalLoaded, finalTerrain: final.terrainLoaded }, null, 2));
