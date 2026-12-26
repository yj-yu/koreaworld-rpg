import fs from 'node:fs';
import * as THREE from 'three';
import { createTrafficManager, setFleetSpecs } from '../../src/traffic/index.js';
import { setTrafficMeta } from '../../src/props/streetlights.js';
import { loadTrafficPack } from '../../src/fleet/models.js';
import { CHUNK_SIZE } from '../../src/chunk-format.js';
import { createRealChunkReader } from './real-chunks.mjs';
import '../../scripts/lib/world-static.mjs';
import '../../scripts/lib/han-river.mjs';

/** 실제 서울 길 위의 교통: SPOTS 둘레의 도로 자료를 읽고, 화면 없이 도는 교통을 돌려준다. streets: 게임의 streamer처럼 근경 청크의 길(골목까지)도 준다 */
export async function realTraffic(SPOTS, reach = 4, streets = false) {
const json = f => JSON.parse(fs.readFileSync('public/' + f, 'utf8')), bin = f => { const b = fs.readFileSync('public/' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const meta = json('data/traffic-meta.json'), world = json('data/world-static.json'), base = json('chunks/manifest.json'), tunnels = json('data/tunnel-roads.json');
const extra = ['road-links', 'side-roads', 'turn-links'].map(n => json(`data/${n}.json`));
const manifest = { ...base, mapRoads: base.mapRoads.concat(tunnels, ...extra.map(q => q.roads)), mapOW: base.mapOW + '0'.repeat(tunnels.length) + extra.map(q => q.ow).join('') };
const CELL = 20, grid = new Map();
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
const chunkOf = await createRealChunkReader(), seen=new Set();
for (const [X,Z] of SPOTS){const tx = Math.floor(X / CHUNK_SIZE), tz = Math.floor(Z / CHUNK_SIZE);
for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) if(!seen.has(tx+i+','+(tz+j))&&seen.add(tx+i+','+(tz+j))) for (const r of chunkOf(tx + i, tz + j)?.roads || []) if (!r.bridge && r.c <= 5) for (let k = 1; k < r.pts.length; k++) {
  const [ax, az] = r.pts[k - 1], [bx, bz] = r.pts[k], hw = r.w * .5, sw = r.sidewalkRuns?.length ? 4 : 0, pad = hw + sw;
  for (let gx = Math.floor((Math.min(ax, bx) - pad) / CELL); gx <= Math.floor((Math.max(ax, bx) + pad) / CELL); gx++)
    for (let gz = Math.floor((Math.min(az, bz) - pad) / CELL); gz <= Math.floor((Math.max(az, bz) + pad) / CELL); gz++) { const q = gx * 100003 + gz; if (!grid.has(q)) grid.set(q, []); grid.get(q).push([ax, az, bx, bz, hw, sw]); }
}
}
const kindAt = (x, z) => {
  let walk = 0;
  for (const [ax, az, bx, bz, hw, sw] of grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)) || []) {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d <= hw) return 1;
    if (d <= hw + sw) walk = 2;
  }
  return walk;
};

const el = () => ({ style: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelector: el, querySelectorAll: () => [], remove() {}, replaceChildren() {}, appendChild() {}, append() {}, addEventListener() {}, setAttribute() {},
  getContext: () => new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {} }) });
globalThis.document = { baseURI: new URL('../../public/', import.meta.url).href, getElementById: () => null, body: el(), head: el(), createElement: el, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
globalThis.dispatchEvent = () => true;
globalThis.fetch = async u => { const p = 'public/' + String(u).replace(/^.*\/public\//, '').replace(/\?.*/, '').replace(/^\.?\//, ''); return fs.existsSync(p) ? { ok: true, status: 200, arrayBuffer: async () => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, json: async () => JSON.parse(fs.readFileSync(p, 'utf8')) } : { ok: false, status: 404 }; };
  setTrafficMeta(meta); setFleetSpecs(world.fleetSpecs);
  await loadTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear' }, manifest };
  const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const coll = { hasRoad: () => true, roadAt: (x, z) => kindAt(x, z) ? 0 : -Infinity, sidewalkAt: (x, z) => kindAt(x, z) === 2 ? .16 : -Infinity, kindAt, push: () => null };
  const streamer = streets ? { committedCount: 1, isChunkLoaded: () => true, roadsOfChunk: (i, j) => chunkOf(i, j)?.roads || [],
    *roadWaysAround(x, z, r) { for (let j = Math.floor((z - r) / CHUNK_SIZE); j <= Math.floor((z + r) / CHUNK_SIZE); j++) for (let i = Math.floor((x - r) / CHUNK_SIZE); i <= Math.floor((x + r) / CHUNK_SIZE); i++) if (seen.has(i + ',' + j)) yield* chunkOf(i, j)?.roads || []; } } : undefined;
  const traffic = createTrafficManager({ scene: new THREE.Scene(), streamer, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: world.busLines });
  await traffic.readySignals;

  const npc = { active: [], crowd: [] }, tick = ms => new Promise(r => setTimeout(r, ms)), run = n => { for (let i = 0; i < n; i++) traffic.update(1 / 30, st.pos, null, npc); };
  /** 두 차체가 겹친 깊이 (m). 음수면 떨어져 있다 */
  const overlap = (a, b) => { const p = a.motion, q = b.motion, dx = q[4] - p[4], dz = q[6] - p[6], c = Math.abs(p[7] * q[7] + p[8] * q[8]), s = Math.abs(p[7] * q[8] - p[8] * q[7]);
    const f = (m, A, B) => Math.min((A.len + c * B.len + s * B.wid) / 2 - Math.abs(dx * m[7] + dz * m[8]), (A.wid + c * B.wid + s * B.len) / 2 - Math.abs(dx * m[8] - dz * m[7])); return Math.min(f(p, a, b), f(q, b, a)); };
  return { traffic, st, run, tick, overlap, coll, kindAt };
}
