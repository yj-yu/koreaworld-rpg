// Run in a dedicated Node process. Installs local file, canvas and worker
// adapters for the production streamer. No network or GPU is required.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { Worker as Thread } from 'node:worker_threads';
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
// Only the CPU benchmark replays identical jobs. Recovery tests need fresh worker output.
let buildCache;
export function replayWorkerJobs() { buildCache = new Map(); }
globalThis.self = { location: { href: 'file:///src/chunk-worker.js' }, postMessage: m => replyTo?._emit(m) };
globalThis.postMessage = m => globalThis.self.postMessage(m);
await import('../src/chunk-worker.js');
const workerOnMessage = globalThis.self.onmessage;

// Survey tiles use the shared helper, which has a different message
// protocol from the chunk builder. Run it with its own self and no page
// so the real transfer list, packed normals and draw ranges reach the pool.
const helper = new URL('data:text/javascript,' + encodeURIComponent(`
  import { parentPort, workerData } from 'node:worker_threads';
  globalThis.self = { postMessage: (msg, move) => parentPort.postMessage(msg, move) };
  await import(workerData);
  parentPort.on('message', data => self.onmessage({ data }));
`));
globalThis.Worker = class {
  constructor(url) {
    this.ls = new Set();
    if (!url?.pathname?.endsWith('/aside-worker.js')) return;
    this.pending = 0;
    this.thread = new Thread(helper, { workerData: url.href });
    this.thread.on('message', data => {
      if (--this.pending === 0) this.thread.unref();
      this.onmessage({ data });
    });
  }
  addEventListener(t, f) { if (t === 'message') this.ls.add(f); }
  removeEventListener(t, f) { this.ls.delete(f); }
  _emit(m) { setImmediate(() => { for (const f of [...this.ls]) f({ data: m }); }); }
  postMessage(m, move) {
    if (this.thread) {
      this.thread.postMessage(m, move);
      if (++this.pending === 1) this.thread.ref();
      return;
    }
    const run = async () => {
      // 같은 (청크, LOD) 빌드는 첫 실제 워커 출력을 구조 복제로 재생(새 ArrayBuffer, 전송과 같은 소유권). 실제 빌드 2,000회는 수 분이라 회귀 테스트로 과함
      const ck = buildCache && m.type === 'build' && `${m.key}|${m.lod}`, hit = ck && buildCache.get(ck);
      if (hit) return this._emit({ ...structuredClone(hit), id: m.id });
      replyTo = ck ? { _emit: r => { if (r.type === 'built') buildCache.set(ck, structuredClone(r)); this._emit(r); } } : this;
      try { await workerOnMessage({ data: m }); } finally { replyTo = null; }
    };
    setImmediate(() => { dispatched = dispatched.then(run); });
  }
  terminate() { this.thread?.terminate(); }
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
const fakeGL = { canvas: new EventTarget(), COPY_READ_BUFFER: 36662, COPY_WRITE_BUFFER: 36663, ELEMENT_ARRAY_BUFFER: 34963, getParameter: () => ({}), createBuffer: () => ({}), deleteBuffer() {}, copyBufferSubData() {}, bufferData() {}, bindBuffer() {}, bufferSubData() {} }, fakeR = { getContext: () => fakeGL };
const uploaded = new WeakSet();
function fakeRender(scene, root, cam) {
  scene.onBeforeRender(fakeR, scene, cam);
  root.traverse(o => {
    if (!o.isBatchedMesh) return;
    for (const at of [...Object.values(o.geometry.attributes), o.geometry.index]) if (at && !uploaded.has(at)) { uploaded.add(at); at.onUploadCallback?.(); }
    o.onBeforeRender(fakeR, scene, cam);
  });
}

export { THREE, S, D, manifest, overviewBuf, createZeroHitch, xz, getJ, fakeRender, tick };
