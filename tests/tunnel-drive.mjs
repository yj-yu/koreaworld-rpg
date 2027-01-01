// node tests/tunnel-drive.mjs
// 실제 차량과 같은 순서로 충돌, 노면 높이, 터널 상태를 갱신한다.
// 조향을 대신해 중심선을 따라 전진한다. 차량 동역학과 화면 가림은 별도 검사 대상이다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ChunkCollider } from '../src/streamer.js';
import { createTunnels } from '../public/structs/tunnels.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { createRealChunkReader } from './helpers/real-chunks.mjs';

const bytes = path => {
  const b = fs.readFileSync('public/' + path);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const origFetch = globalThis.fetch;
const p = { x: 0, y: 0, z: 0 }, st = {mode: 'drive', car: {pos: p, speed: 15}};
const collider = new ChunkCollider(), chunk = await createRealChunkReader();
let hook, api;
try {
  globalThis.fetch = async path => ({
    ok: path.endsWith('road-structures.bin'), arrayBuffer: async () => bytes(path)
  });
  const streamer = {collider, terrainHeightAt: heightAt, setHeightHook: f => { hook = f; }};
  api = createTunnels({assetUrl: path => path, st, streamer});
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(hook && api.portals.length);
} finally {
  globalThis.fetch = origFetch;
}

const reset = () => {
  st.mode = 'fly';
  api.update(1/30, p);
  st.mode = 'drive';
};
const drive = (x,z) => {
  p.x = x;
  p.z = z;
  p.y = hook(x,z,heightAt(x,z)) + .09;
  api.update(1/30, p);
};
const enter = (a,step) => {
  reset();
  for (let i = -3; i <= 1; i++) drive(a.x + a.ux * step * i, a.z + a.uz * step * i);
  assert.equal(api.inside === a.tu, true, `portal ${a.x},${a.z} at ${step} m/frame`);
  assert.ok(Math.abs(p.y - a.y) < .6, `floor ${p.y}, portal ${a.y}`);
};
// 실제 지형 타일이 있는 모든 차량 입구를 지형과 같은 순서로 통과한다.
// 첫 프레임을 경계에서 반 걸음 옮겨 후행 판정, 중복 정점, 나란한 터널의 오진입을 검출한다.
const portals = api.portals.filter(a => a.t !== 8 &&
  fs.existsSync(`public/chunks/height_${Math.floor(a.x/1000)}_${Math.floor(a.z/1000)}.bin`));
assert.ok(portals.length >= 293);
for (const step of [.25, .5, 1, 2]) {
  let peak = 0;
  for (const a of portals) {
    reset();
    assert.ok(Math.hypot(a.ux, a.uz) > .99, `direction ${a.x},${a.z}`);
    let last = null;
    for (let s = -8 + step / 2; s < 8; s += step) {
      drive(a.x + a.ux*s, a.z + a.uz*s);
      if (last != null) peak = Math.max(peak, Math.abs(p.y - last));
      last = p.y;
    }
    assert.ok(api.inside === a.tu, `wrong portal ${a.x},${a.z} at ${step} m/frame`);
  }
  console.log('portal sweep', {portals: portals.length, step, peak});
  assert.ok(peak < .85 + step / 2, `portal height jump ${peak} m`);
}
// 산복터널은 첫 프레임에 입구를 30cm만 지나도 지형으로 약 10m 솟아올랐다.
const routes = api.portals.filter(a => ['산복터널','난곡터널','여의도지하차도'].includes(a.nm) ||
  Math.hypot(a.x - 446.1, a.z - 1242.6) < 1 || Math.hypot(a.x - 1052.9, a.z - 2445.9) < 1);
assert.ok(routes.length >= 8);
for (const a of routes) for (const step of [.3, 1, 2]) enter(a, step);

// 남산 및 난곡의 지상 건물은 같은 평면 좌표를 지나는 터널 차량을 밀어내지 않는다.
let samples = 0, blocked = 0, above = 0;
const loaded = new Set();
for (const a of routes) {
  const t = a.tu;
  if (a.t !== 2 || api.portals.find(q => q.tu === t) !== a) continue;
  enter(a, .5);
  for (let i = 1; i < t.P.length; i++) {
    const [ax,az] = t.P[i-1], [bx,bz] = t.P[i], len = Math.hypot(bx-ax,bz-az);
    for (let d = 0; d < len; d += .5) {
      const x = ax + (bx-ax)*d/len, z = az + (bz-az)*d/len;
      if ((x-a.x)*a.ux + (z-a.z)*a.uz < .5) continue;
      const tx = Math.floor(x/500), tz = Math.floor(z/500), key = tx + ',' + tz;
      if (!loaded.has(key)) {
        const demBuf = bytes(`chunks/height_${Math.floor(tx/2)}_${Math.floor(tz/2)}.bin`);
        collider.setChunk(key, chunk(tx,tz,{demBuf})?.coll);
        loaded.add(key);
      }
      samples++;
      const y = t.Y[i-1] + (t.Y[i] - t.Y[i-1])*d/len;
      const probe = {x,z};
      if (collider.push(probe, 1.65, p.y + .6)) blocked++;
      drive(x,z);
      assert.ok(api.inside === t && Math.abs(p.y-y) < .5, `floor at ${x},${z}`);
      const ground = heightAt(x,z);
      if (ground > y + 5 && collider.push({x,z}, 1.65, ground + .6)) above++;
    }
  }
  const [x,z] = t.P.at(-1);
  const [u,v] = t.P.at(-2);
  const len = Math.hypot(x-u,z-v);
  for (const d of [15,16]) drive(x + d*(x-u)/len, z + d*(z-v)/len);
  assert.ok(!api.inside);
}
console.log('tunnel-drive', {portals:routes.length, samples, blocked, above});
assert.ok(samples > 5000 && above > 40, 'expected actual surface buildings above the route');
assert.equal(blocked, 0);
