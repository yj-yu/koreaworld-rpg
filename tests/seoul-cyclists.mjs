// 서울 한강공원 자전거(public/traffic-ext/bike-paths-seoul.json, scripts/bake-seoul-bike-paths.mjs; 모형과 규칙은 cyclists.js):
//  0. 굽기가 결정적이고, 길이 한강 양쪽에 놓인다 (OSM 길, 강남 북 모두 20 km 넘게)
//  1. 여의도 한강공원: 저녁 6시에 자전거가 다니고 새벽 3시에는 없다, 비 오면 준다
//  2. 보이는 자리에서 새로 나타나거나 사라지지 않는다 (길 끝에서 이어진 길로 가거나 돌아선다)
//  3. 서울 교통(src/traffic/index.js)이 이 길을 읽어 stats().cyclistsSeoul로 자전거를 낸다
//  4. 서울 길 자전거(cyclists-city.js seoulCyclists, 시도 몫 서울): 시청 앞 낮에 길가 자전거
// Run: node tests/seoul-cyclists.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { joinBikePaths } from '../scripts/lib/join-bike-paths.mjs';
import { createCyclists } from '../public/traffic-ext/cyclists.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const D = JSON.parse(fs.readFileSync('public/traffic-ext/bike-paths-seoul.json', 'utf8'));
const SP = JSON.parse(fs.readFileSync('public/data/hangang-water.json', 'utf8')).spine;

// Preserve the original greedy order when several ends lie in the
// same search radius. A closer, later piece must not take priority.
{
  const join = paths => joinBikePaths(paths, 1.5);
  const a = [0, 0, 4, 0], b = [5.5, 0, 10, 0], c = [4, 0, 8, 0];
  assert.deepEqual(join([a, b, c]), [[...a, ...b], c]);
  assert.deepEqual(join([a, [5.6, 0, 10, 0]]), [a, [5.6, 0, 10, 0]]);
  assert.deepEqual(join([a, [4, 0, 4, 5]]), [a, [4, 0, 4, 5]]);
  assert.deepEqual(join([a, [8, 0, 4, 0]]), [[0, 0, 4, 0, 8, 0]]);
  assert.deepEqual(join([[4, 0, 0, 0], c]), [[0, 0, 4, 0, 8, 0]]);
  assert.deepEqual(join([a, [-4, 0, -.04, 0]]), [[-4, 0, -0, 0, 4, 0]]);
  assert.deepEqual(join([a, [8, 0, 12, 0], c]), [[0, 0, 4, 0, 8, 0, 12, 0]]);
  assert.deepEqual(a, [0, 0, 4, 0]);
}

// 0
{
  const r = spawnSync(process.execPath, ['scripts/bake-seoul-bike-paths.mjs', '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, 'bike-paths-seoul.json is what the bake makes ' + r.stderr);
  const side = { n: 0, s: 0 };
  for (const p of D.rivers[0].paths) for (let i = 2; i < p.length; i += 2) {
    const x = (p[i] + p[i - 2]) / 2, z = (p[i + 1] + p[i - 1]) / 2, l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    let best = Infinity, hw = 0, sg = 0;
    for (let k = 1; k < SP.length; k++) { const [ax, az, aw] = SP[k - 1], [bx, bz, bw] = SP[k], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) { best = d; hw = (aw + (bw - aw) * t) / 2; sg = Math.sign(dx * (z - az) - dz * (x - ax)); } }
    assert.ok(best < hw + 400, `path piece ${(best - hw).toFixed(0)} m past the estimated river edge`);
    side[sg > 0 ? 'n' : 's'] += l / 1000;
  }
  assert.ok(side.n > 20 && side.s > 20, `both banks ${side.n.toFixed(1)} / ${side.s.toFixed(1)} km`);
  console.log(`[PASS] 0. bake: ${D.rivers[0].paths.length} paths, ${side.n.toFixed(1)} + ${side.s.toFixed(1)} km on the two banks`);
}

// 1, 2
const [X, Z] = toXZ(37.5283, 126.9326);
let yaw = 0;
const inView = (x, z) => { const dx = x - X, dz = z - Z, d = Math.hypot(dx, dz); return d < 400 && dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0.35 * d; };
const scene = new THREE.Scene();
const C = createCyclists(D, { THREE, scene, heightAt: () => 0, unseen: (x, z) => !inView(x, z), lowSpec: false });
const M = new THREE.Matrix4(), V = new THREE.Vector3();
function run(h, wx, sec) {
  globalThis.__game = { hour: h, weather: { mode: wx } };
  const seen = new Map(); let pop = 0, vanish = 0, sum = 0, n = 0, t = 1000;
  for (let k = 0; k < sec * 30; k++) {
    yaw = (k / 30) * 0.05; t += 1 / 30;
    C.update(1 / 30, X, Z, h, t);
    const m = scene.getObjectByName('regional-cyclists'); if (!m) continue;
    let c = 0;
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, M); V.setFromMatrixPosition(M); const on = V.y > -9000, p = seen.get(i);
      if (on) { c++; const re = p && Math.hypot(V.x - p[0], V.z - p[1]) > 20; if ((!p || re) && k > 0 && inView(V.x, V.z)) pop++; if (re && inView(p[0], p[1])) vanish++; seen.set(i, [V.x, V.z]); }
      else { if (p && inView(p[0], p[1])) vanish++; seen.delete(i); }
    }
    if (k > 30 * 30) { sum += c; n++; }
  }
  return { mean: sum / n, pop, vanish };
}
const r18 = run(18, 'clear', 180), r3 = run(3, 'clear', 60), rr = run(18, 'rain', 120);
console.log(`[info] Yeouido: 18:00 ${r18.mean.toFixed(1)} riders (popped in ${r18.pop}, vanished in view ${r18.vanish}), 03:00 ${r3.mean.toFixed(1)}, 18:00 rain ${rr.mean.toFixed(1)}; spawns ${C.stats.spawns}`);
assert.ok(r18.mean >= 4, 'riders on the Han park paths at 18:00');
assert.ok(r3.mean < 0.5, 'nobody at 03:00');
assert.ok(rr.mean < r18.mean * 0.6, 'fewer in the rain');
assert.equal(r18.pop + rr.pop, 0, 'no rider appears or jumps in view');
assert.equal(r18.vanish + rr.vanish, 0, 'no rider vanishes in view');
console.log('[PASS] 1, 2. Yeouido riders by hour and weather, none appear or vanish in view');

// 3
const { setTrafficMeta } = await import('../src/props/streetlights.js');
const { loadTrafficPack } = await import('../src/fleet/models.js');
const { createTrafficManager } = await import('../src/traffic/index.js');
const B = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => B('public/models/traffic-pack.fmb') };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => B('public/data/seoul-signals.bin') };
  if (s.endsWith('bike-paths-seoul.json')) return { ok: true, json: async () => D };
  return { ok: false, status: 404 };
};
setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, hour: 17, weekday: 3, weather: { mode: 'clear' } };
globalThis.dispatchEvent = () => true;
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null });
await T.readySignals;
T.onTeleport(st.pos);
const step = n => { for (let i = 0; i < n; i++) T.update(1 / 30, st.pos, null, null); };
step(30); for (let k = 0; k < 50 && !T.stats().cyclistsSeoul; k++) { await new Promise(r => setTimeout(r, 20)); step(2); }
step(900);
await T.prepareAutopilot();
function nearbyBikes() {
  const out = new Set();
  T.apm.X.obs(st.pos.x, st.pos.z, 725, o => {
    if (o.ref?.kind === 'bicycle') out.add(o.ref);
  });
  return out;
}
const cs = T.stats().cyclistsSeoul;
assert.ok(cs && cs.riding > 0, 'Seoul traffic runs the Han park riders ' + JSON.stringify(cs));
assert.equal(nearbyBikes().size, cs.riding + cs.city.riding, 'Han park and street riders in the driving query');
console.log(`[PASS] 3. Seoul traffic: ${cs.riding} riders near Yeouido at 17:00`);
// 4. 서울 길 자전거: 서울 몫(1.83 / 2.57), 서울 그래프 간선, 그 밖 길(c 1, 2)의 길가
const [GX, GZ] = toXZ(37.5665, 126.978); st.pos.set(GX, 0, GZ); T.onTeleport(st.pos); globalThis.__game.hour = 10;
step(30 * 120);
const cc = T.stats().cyclistsSeoul.city;
console.log('[info] City Hall 10:00 street riders', JSON.stringify(cc));
assert.ok(cc.city === '서울' && cc.want > 0 && cc.street > 0, 'street riders in Seoul');
assert.equal(nearbyBikes().size, cc.street + T.stats().cyclistsSeoul.riding, 'street riders after teleport');
console.log(`[PASS] 4. Seoul street riders: ${cc.street} at City Hall 10:00 (want ${cc.want})`);
process.exit(0);
