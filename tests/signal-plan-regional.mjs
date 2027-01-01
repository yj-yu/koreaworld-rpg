// 서울 밖 신호 계획(public/traffic-ext/signal-plan.js createRegionPlan): 추정 신호도 서울처럼 큰길에 녹색을 더 주고 앞뒤 신호를 맞춘다.
// 플레이어가 움직여 길 그래프를 다시 만들어도 이미 있던 신호는 불빛이 튀지 않는다. 실제 전국 도로 타일(부산 서면, 대전 둔산, 광주 상무)을 쓴다.
// Usage: node tests/signal-plan-regional.mjs [이름 ...]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { createTrafficManager, setFleetSpecs, loadTrafficPack, signalPhaseState, SIGNAL_VEH as V } from '../src/traffic/index.js';
import { corridorOffset } from '../src/traffic/road-graph.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const json = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const manifest = json('public/chunks/manifest.json'), O = manifest.origin, world = json('public/data/world-static.json'), meta = json('public/data/traffic-meta.json');
const fetch0 = globalThis.fetch;
globalThis.fetch = async url => {
  const f = 'public/' + String(url).replace(/^\.?\//, '').split('?')[0];
  if (String(url).includes('://') || !fs.existsSync(f)) return { ok: false, status: 404 };
  const b = fs.readFileSync(f);
  return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
};
const CITIES = { 서면: [35.1578, 129.0597], 둔산: [36.3515, 127.3845], 상무: [35.1525, 126.8514], 동성로: [35.8714, 128.5943], 수원시청: [37.2636, 127.0286] };
const names = process.argv.slice(2), pick = names.length ? names : ['서면', '둔산', '상무'];
globalThis.__game = { hour: 12, weekday: 3, env: { tod: 'noon' } };
setTrafficMeta(meta); setFleetSpecs(world.fleetSpecs); await loadTrafficPack('models/traffic-pack.fmb');
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const chunks = new Map();
let cc = 1;
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const c = v => Math.floor(v / CHUNK_SIZE); for (let tz = c(z - r); tz <= c(z + r); tz++) for (let tx = c(x - r); tx <= c(x + r); tx++) yield* chunks.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, st, streamer, busLines: world.busLines });
try {
  await traffic.readySignals;
  const { edges, nodes, lights } = traffic.graph, seoul = lights.length;
  const box = e => Math.hypot(e.pts[0] - lights[e.el][0], e.pts[1] - lights[e.el][1]) < Math.max(10, lights[e.el][7] * .6);
  const ahead = e => { let b = null, d = .7; for (const id of nodes[e.v][3]) { const c = edges[id], q = e.dx1 * c.dx0 + e.dz1 * c.dz0; if (c.v !== e.u && q > d) { d = q; b = c; } } return b; };
  // 큰길을 곧게 달리는 차가 적색에 걸린 신호의 비율
  const share = list => {
    let met = 0, red = 0, i = 0;
    for (const e0 of edges) {
      if (!e0.kr || e0.dead || e0.c > 2 || e0.L < 60) continue;
      const seen = new Set();
      let t = ++i * 17.3;
      for (let f = e0, s = 0; f && s < 2500 && !seen.has(f.id); s += f.L, f = ahead(f)) {
        seen.add(f.id); t += f.L / 12.5;
        if (f.el < 0 || box(f)) continue;
        met++;
        const go = () => signalPhaseState(list[f.el], t, f.ea, {}).veh <= V.GREEN_LEFT;
        if (!go()) { red++; while (!go()) t += .25; t += 5; }
      }
    }
    return [red / met, met];
  };
  let was = 0, now = 0;
  for (const name of pick) {
    const [lat, lon] = CITIES[name], X = (lon - O.lon) * O.kx, Z = (O.lat - lat) * O.kz, cx = Math.floor(X / CHUNK_SIZE), cz = Math.floor(Z / CHUNK_SIZE);
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 5; dx++) {
      const d = decodeChunk((await kr.buildChunk(cx + dx, cz + dz)).raw);
      chunks.set((cx + dx) + ',' + (cz + dz), d.roads.map(r => ({ c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts: Array.from({ length: r.pts.length / 2 }, (_, i) => [r.pts[i * 2], r.pts[i * 2 + 1]]) })));
    }
    const visit = x => { st.pos.set(x, 0, Z); cc++; for (let k = 0; k < 40; k++) traffic.update(1 / 30, st.pos, null, null); return lights.slice(seoul); };
    const first = visit(X), planned = first.filter(L => L.s1), favour = planned.filter(L => L.s1 !== 21);
    assert.ok(planned.length > 20 && planned.length > first.length * .95, `${name}: ${planned.length} of ${first.length} lights are planned`);
    // 두 축이 함께 열리지 않고 건널 시간이 있다. 큰길을 건너는 좁은 길에는 따로 둔 좌회전 신호가 없다
    for (const [key, L] of new Map(planned.map(L => [[L.s1, L.na, L.stem].join(), L]))) {
      const walk = [0, 0];
      for (let t = 0; t < 42; t += .25) {
        const q = [0, 1].map(ax => ({ ...signalPhaseState(L, t, ax, {}) }));
        assert.ok(q[0].veh === V.RED || q[1].veh === V.RED, key + ': both axes open');
        for (const ax of [0, 1]) if (q[ax].veh <= V.GREEN_LEFT) walk[ax] += .25;
      }
      assert.ok(Math.min(...walk) >= 10, `${key}: green ${walk}`);
    }
    const plain = lights.map(L => { const q = L.slice(); q[4] = corridorOffset(L[0], L[1], L[6]); return q; });
    const [a, n] = share(plain), [b] = share(lights);
    was += a; now += b;
    // 1 km 동쪽으로 가면 그래프를 다시 만든다. 두 번 모두 있는 신호는 같은 때 같은 불빛이다
    const next = visit(X + 1000);
    let same = 0, moved = 0;
    for (const L of next) {
      const q = first.find(q => Math.hypot(q[0] - L[0], q[1] - L[1]) < 3);
      if (!q) continue;
      assert.notEqual(q, L, 'the graph was built again');
      const turn = Math.abs(q[2] * L[2] + q[3] * L[3]) < .7 ? 1 : 0;
      same++;
      for (let t = 0; t < 42; t += .5) for (const ax of [0, 1]) if (signalPhaseState(L, t, ax, {}).veh !== signalPhaseState(q, t, ax ^ turn, {}).veh) { moved++; t = 99; break; }
    }
    console.log(`[info] ${name}: ${planned.length} lights, ${favour.length} favour the main road, red met ${(a * 100).toFixed(0)}% to ${(b * 100).toFixed(0)}% (${n} lights passed), ${same} kept over a rebuild, ${moved} changed`);
    assert.ok(same > 8 && moved === 0, `${name}: ${moved} of ${same} lights changed when the graph was built again`);
    assert.ok(b < a, `${name}: fewer reds on the main roads`);
    chunks.clear();
  }
  assert.ok(now < was * .85, `red share ${(was / pick.length).toFixed(2)} to ${(now / pick.length).toFixed(2)}`);
  console.log(`[PASS] signal-plan-regional: ${pick.join(', ')}`);
} finally {
  traffic.dispose?.();
  globalThis.fetch = fetch0;
  delete globalThis.__game;
}
