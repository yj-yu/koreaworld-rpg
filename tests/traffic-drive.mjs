// 거리 교통 주행 점검: 차는 그려진 차도 안에서만 달리고(보도,연석 침범 0에 가깝게), 서로 겹치지 않고, 오래 막히지 않는다.
// Usage: node tests/traffic-drive.mjs (TD_REAL=1 also loads vehicle dimensions from the game)
// 실제 Near 청크 도로로 차도와 보도를 판정하는 충돌 객체를 준다(브라우저의 sidewalkAt,roadAt 대신).
// 여러 지점(서울대입구, 광화문, 여의도, 잠실, 강남)에서 30초씩 돌리며 차체 네 모서리, 겹친 쌍, 오래 막힌 차를 센다.

import assert from 'node:assert/strict';
import { createTrafficManager, signalPhaseState, turnOf, setFleetSpecs } from '../src/traffic/index.js';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack as loadFleetTrafficPack } from '../src/fleet/models.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const trafficMeta = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'));
const worldStatic = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
const baseManifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
// 게임과 같은 교통 그래프(src/lazy-entry.js): 지도 도로선 뒤에 터널 차로와 끊긴 길을 잇는 선을 붙인다.
// 예전에는 지도 도로선만 써서 간선의 28%가 다른 길과 이어지지 않는 조각이었고, 차가 그 위에서 제자리 유턴을 되풀이했다.
const tunnelRoads = JSON.parse(fs.readFileSync('public/data/tunnel-roads.json', 'utf8'));
const roadLinks0 = JSON.parse(fs.readFileSync('public/data/road-links.json', 'utf8')), sideRoads = process.env.NO_SIDE ? { roads: [], ow: '' } : JSON.parse(fs.readFileSync('public/data/side-roads.json', 'utf8'));
const turnLinks = process.env.NO_SIDE ? { roads: [], ow: '' } : JSON.parse(fs.readFileSync('public/data/turn-links.json', 'utf8'));
const roadLinks = { roads: roadLinks0.roads.concat(sideRoads.roads, turnLinks.roads), ow: roadLinks0.ow + sideRoads.ow + turnLinks.ow }; // 게임(src/lazy-entry.js)과 같이 동네 간선을 붙인다
const manifest = { ...baseManifest, mapRoads: baseManifest.mapRoads.concat(tunnelRoads, roadLinks.roads), mapOW: baseManifest.mapOW + '0'.repeat(tunnelRoads.length) + roadLinks.ow };
const fmbBytes = fs.readFileSync('public/models/traffic-pack.fmb');
const glbBytes = fs.readFileSync('public/models/seoul-signal.glb');
const sigBytes = fs.readFileSync('public/data/seoul-signals.bin');
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

// 실제 Near 청크(chunk-worker 출력) 도로: 차도 = c0~c5 선까지 거리 <= w/2, 보도 = 보도 리본이 있는 도로의 차도 밖 4m 띠.
// 지도 도로선(manifest.mapRoads, 교통 그래프의 근거)과 실제 그려진 차도는 폭,위치가 다른 곳이 많아 이것으로 잰다.
const CELL = 20;
let grid = new Map(), segs = [];
const chunkOf = await createRealChunkReader();
function loadSpot(x, z) {
  grid = new Map(); segs = [];
  const tx0 = Math.floor(x / CHUNK_SIZE), tz0 = Math.floor(z / CHUNK_SIZE);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const c = chunkOf(tx0 + dx, tz0 + dz);
    if (c) for (const r of c.roads) if (r.c <= 5) for (let i = 1; i < r.pts.length; i++) {
      const sg = [r.pts[i - 1][0], r.pts[i - 1][1], r.pts[i][0], r.pts[i][1], r.w * 0.5, r.bridge ? 0 : r.sidewalkRuns?.length ? 4 : 0, !!r.bridge], pad = sg[4] + sg[5];
      const k0 = segs.push(sg) - 1;
      for (let gx = Math.floor((Math.min(sg[0], sg[2]) - pad) / CELL); gx <= Math.floor((Math.max(sg[0], sg[2]) + pad) / CELL); gx++)
        for (let gz = Math.floor((Math.min(sg[1], sg[3]) - pad) / CELL); gz <= Math.floor((Math.max(sg[1], sg[3]) + pad) / CELL); gz++) {
          const k = gx * 100003 + gz; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(k0);
        }
    }
  }
}
// br: 고가 램프,육교 차도(청크 bridge 도로) 위를 달리는 차는 그 상판도 차도로 본다. br 2는 상판만 본다.
// 간선 10m 표본의 60% 이상이 청크 고가 도로 상판 위면 고가 간선
const brE = new Map();
const onBr = e => {
  if (!brE.has(e)) {
    let n = 0, h = 0;
    for (let i = 0; i + 3 < e.pts.length; i += 2) for (let t = 0; t < 1; t += 0.25) { n++; const x = e.pts[i] + (e.pts[i + 2] - e.pts[i]) * t, z = e.pts[i + 1] + (e.pts[i + 3] - e.pts[i + 1]) * t; if (classify(x, z, 2) === 1) h++; }
    brE.set(e, h >= n * 0.6);
  }
  return brE.get(e);
};
function classify(x, z, br) {
  const a = grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL));
  let walk = false;
  if (a) for (const k of a) {
    const [ax, az, bx, bz, hw, sw, b] = segs[k], dx = bx - ax, dz = bz - az;
    if (b ? !br : br === 2) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d <= hw) return 1;
    if (d <= hw + sw) walk = true;
  }
  return walk ? 2 : 0;
}
const coll = {
  hasRoad: () => true,
  roadAt: (x, z) => (classify(x, z) ? 0 : -Infinity),
  sidewalkAt: (x, z) => (classify(x, z) === 2 ? 0.16 : -Infinity),
  kindAt: classify,
  push: () => null,
};

const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.startsWith('file:') && s.includes('/data/hd/')) { const f = new URL(s.split('?')[0]); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = fs.readFileSync(f); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; } // 정밀도로지도 차로 중심(게임과 같이)
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => ab(fmbBytes) };
  if (s.includes('seoul-signal.glb')) return { ok: true, arrayBuffer: async () => ab(glbBytes) };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => ab(sigBytes) };
  if (s.includes('traffic-meta.json')) return { ok: true, json: async () => trafficMeta };
  return { ok: false, status: 404 };
};

// Test both body axes of each vehicle. A negative maximum means penetration.
// Reuse the 0.5 m tolerance of the historical centre-projection counter.
function bodyGap(a, b, dx, dz) {
  const x = a.motion[7], z = a.motion[8], u = b.motion[7], v = b.motion[8];
  const dot = Math.abs(x*u + z*v), cross = Math.abs(x*v - z*u);
  return Math.max(
    Math.abs(dx*x + dz*z) - (a.len + b.len*dot + b.wid*cross) / 2,
    Math.abs(dx*z - dz*x) - (a.wid + b.wid*dot + b.len*cross) / 2,
    Math.abs(dx*u + dz*v) - (b.len + a.len*dot + a.wid*cross) / 2,
    Math.abs(dx*v - dz*u) - (b.wid + a.wid*dot + a.len*cross) / 2
  );
}

const inBoxT = e => e.ib;
function centreAt(e, fraction) {
  const s = fraction * e.L, c = e.cumLen;
  const i = c.findIndex(t => t >= s), t = (s - c[i-1]) / (c[i] - c[i-1]);
  const p = e.pts, j = 2*i;
  return [p[j-2] + t*(p[j]-p[j-2]), p[j-1] + t*(p[j+1]-p[j-1])];
}

if (process.env.NO_HDLN) globalThis.__noHdLn = 1;
globalThis.__dbgE = +process.env.DBG_E || -9;
try {
  setTrafficMeta(trafficMeta);
  if (process.env.TD_REAL === '1') setFleetSpecs(worldStatic.fleetSpecs);
  await loadFleetTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'noon' } };
  const place = n => { const p = manifest.places.find(q => q.name === n); assert.ok(p, `place ${n}`); return [p.x, p.z]; };
  // 지점별 차도 이탈 상한(%): 실제 청크 차도에 맞춘 차로 배치 전(2026-12-10)은 6.5, 19, 22, 11.7, 1.1%였다.
  // 지도 도로선을 청크 도로선에 맞춘 뒤(scripts/snap-map-roads.mjs)는 0.3, 0.3, 3.9, 0.2, 0%다. 여의도는 지도 선 지그재그(옆 골목 선에 붙은 턱)를 snap-map-roads에서 빼서 4.9%에서 1.5% 아래로 내려왔다(2026-12-11).
  const spots = [['서울대입구', place('서울대입구'), 1.5], ['광화문', place('광화문'), 1.5], ['여의도', place('여의도'), 1.5], ['잠실', place('잠실'), 1], ['강남역', [4377, 7606], 1],
    // 일방 선의 지도 폭이 청크 차도보다 넓은 곳(고가 램프 등)은 manifest.mapW 폭을 쓰고, 고가 간선 위 차는 상판을 차도로 잰다(노량진 3.6% -> 1.5% 아래).
    // 2026-12-11 15곳 추가. 긴 차는 앞뒤 5m 연석 중 좁은 쪽에 맞춰 차로를 잡아 교통섬,굽은 길 모서리 이탈이 줄었다(고속터미널 7.8% → 1.3%).
    // 고속터미널은 간선 20088(반포대로 교통섬 옆) 연석 측정 구간이 남아 있어 차종 수에 따라 1.0~1.7%를 오간다. 2%로 두고 원인은 따로 고친다.
    ...(process.env.TD_MORE || '홍대입구,서울,신촌,용산,성수,건대입구,고속터미널,노량진,청량리,왕십리,노원,종로3가,신림,사당,마곡나루').split(',').filter(Boolean).map(n => [n, place(n), 1.5])];
  const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: worldStatic.busLines });
  await traffic.readySignals;
  const G = traffic.graph;

  // 1) 끝점을 공유하는 분리 차로도 있다. 후보 수와 실제 중심선 중복을 따로 검사한다.
  const sepEdges = G.edges.filter(e => e.sep);
  assert.ok(sepEdges.length >= 3000, `expected >= 3000 one-way dual-carriageway edges, got ${sepEdges.length}`);
  const dirSet = new Set(sepEdges.map(e => e.u + '>' + e.v));
  const conflicts = sepEdges.filter(e => dirSet.has(e.v + '>' + e.u) && e.L > 20);
  const wrongWay = conflicts.length;
  for (const e of conflicts) {
    for (const id of G.nodes[e.v][3]) {
      const r = G.edges[id];
      if (!r.sep || r.v !== e.u || (r.L > 20 && id < e.id)) continue;
      const gaps = [.25, .5, .75].map(t => {
        const [x,z] = centreAt(e,t), [rx,rz] = centreAt(r,1-t);
        return Math.hypot(x-rx,z-rz);
      });
      if (process.env.TD_DEBUG) console.log('REVERSE',e.ri,e.id,r.ri,r.id,'centre gaps (m)',gaps.map(d => d.toFixed(2)));
      // Catch reversed copies even below the graph-wide 1% ceiling.
      assert.ok(Math.max(...gaps) > 1, `same centreline in both directions: ${e.id}, ${r.id}`);
    }
  }
  assert.ok(wrongWay <= sepEdges.length * 0.01, `dual-carriageway edges running both ways: ${wrongWay}`);
  // 청크 도로의 OSM 일방 표시(manifest.mapOW)를 따르는 간선: 짝 없는 일방로(ow)까지 합쳐 서울 간선의 절반이 넘는다.
  const owEdges = G.edges.filter(e => e.sep || e.ow).length;
  assert.ok(manifest.mapOW?.length === manifest.mapRoads.length && owEdges >= 9000, `one-way edges from OSM flags: ${owEdges} (run node scripts/snap-map-roads.mjs --ow-only)`);

  // 2) 서울 전역: 지도 도로선(교통 그래프)이 실제 청크 도로선에서 2m 넘게 벗어난 5m 표본 비율
  const audit = execFileSync(process.execPath, ['scripts/snap-map-roads.mjs', '--check'], { encoding: 'utf8' });
  const off2 = +audit.match(/before >2m ([\d.]+)%/)[1];
  assert.ok(off2 <= 1, `mapRoads drift: ${off2}% of 5 m samples are > 2 m off the drawn road (run node scripts/snap-map-roads.mjs)`);

  // 3) 여러 지점에서 돌려 본다.
  const rows = [], dbg = {};
  let boarded = 0, sirens = 0, parked = 0, crossN = 0, redRun = 0, ranRed = 0;
  for (const [name, [x, z], offMax] of spots.filter(s => !process.env.TD_ONLY || s[0] === process.env.TD_ONLY)) {
    st.pos.set(x, 0, z);
    loadSpot(x, z);
    traffic.onTeleport?.(st.pos);
    let n = 0, onWalk = 0, ovl = 0, bodies = 0, stuck = 0, samples = 0, speed = 0, sig = 0, curve = 0, brake = 0;
    // 인도에 서 있는 시민(군중) 120명: 빈 택시가 세워 태워 가는지 본다.
    const crowd = [];
    for (let i = 0; crowd.length < 120 && i < 40000; i++) {
      const cx = x + (((i * 7919) % 500) - 250), cz = z + (((i * 104729) % 497) - 248);
      if (classify(cx, cz) === 2) crowd.push({ x: cx, y: 0, z: cz, isCrowd: true });
    }
    const npc = { active: [], crowd };
    let T = traffic.getSignalState().simTime;
    // Crossing the stop line and exiting the junction are separate events.
    // Keep the raw exit metric and log the entry phase to diagnose late exits.
    const entries = new Map(); // 정지선을 넘던 순간의 신호: 초록에 들어가 보행자를 기다리다 늦게 빠져나온 차와 빨강에 들어간 차를 가린다
    for (let k = 0; k < 900; k++) {
      if (k % 60 === 2) await new Promise(r => setImmediate(r)); // 정밀도로지도 차로 중심을 읽을 틈(게임은 비동기로 읽는다)
      traffic.update(1 / 30, st.pos, null, npc); T += 1 / 30;
      // 적색 이탈: 신호 간선을 떠날 때(새로 나타난 차, 교차로 안에서 시작한 간선, 추격,긴급 차 제외) 지금과 2초 전 모두 적색이면 센다.
      for (const a of traffic.agents) {
        const pe = a._pe, sn = a._sn; a._pe = a.active ? a.edge : null; a._sn = a.spawnN;
        const L = pe && G.lights[pe.el];
        {
          // The stop line of a short connector can fall on its predecessor.
          if (!a.active || sn !== a.spawnN) entries.delete(a);
          if (a.active && a.edge) {
            const trace = entries.get(a) ?? { last:new Map(), crossed:new Map(), into:new Map() };
            entries.set(a,trace);
            let base = -a.motion[0] - a.len/2;
            const next = new Map();
            // The old next edge still points at the current edge during
            // handover. Counting it twice would overwrite the entry phase.
            const outgoing = a.nf === a.edge ? a.nx : null;
            for (const e of [a.edge, outgoing, a.n2e === outgoing ? a.n2 : null]) {
              if (!e) break;
              base += e.L;
              if (!G.lights[e.el] || !Number.isFinite(e.sr)) continue;
              const d = base - e.sr, prev = trace.last.get(e.id);
              if (prev?.d >= 0 && d < 0) trace.crossed.set(e.id, {
                edge:e.id, turn:e === a.edge ? a.turn :
                  e === outgoing && a.n2e === e && a.n2?.u === e.v ? turnOf(e,a.n2) : null,
                phase:signalPhaseState(G.lights[e.el],T,e.ea,{}).veh, time:T,
                since:signalPhaseState(G.lights[e.el],T-2,e.ea,{}).veh, k, speed:+a.motion[1].toFixed(1), wait:+prev.wait.toFixed(1)
              });
              // A car that turns across a wide junction drives over a second line of the same signal in the middle of it.
              // It came in on the first one: that phase counts, not the red of the street it turns into.
              if (prev?.d >= 0 && d < 0) {
                const now = trace.crossed.get(e.id), first = trace.into.get(e.el);
                if (first && first.edge !== e.id && T - first.time < 20 && first.phase !== 1) now.inside = true;
                else trace.into.set(e.el, now);
              }
              next.set(e.id,{d, wait:a.rtW || 0});
            }
            trace.last = next;
          }
        }
        // 처음 5초는 세지 않는다: 정밀도로지도 정지선을 비동기로 읽는 순간 선이 최대 14 m 뒤로 옮겨져, 이미 옛 선 가까이 달려온 차가
        // 새 선 앞에 설 수 없다(게임에서도 지역에 들어선 직후 한 번 생기는 일).
        if (k < 150) continue;
        if (!a.active || !L || sn !== a.spawnN || pe === a.edge || a.pursuit || a.sr || Math.hypot(pe.pts[0] - L[0], pe.pts[1] - L[1]) < Math.max(10, L[7] * 0.6)) continue;
        crossN++;
        if (entries.get(a)?.crossed.get(pe.id)?.inside) { entries.get(a).crossed.delete(pe.id); continue; }
        if (signalPhaseState(L, T, pe.ea, {}).veh === 1 && signalPhaseState(L, T - 2, pe.ea, {}).veh === 1) {
          redRun++;
          const entry = entries.get(a)?.crossed.get(pe.id);
          // 넘은 순간을 못 봤으면 어긴 것으로 센다. 적색 우회전은 멈췄다 가면 된다. 처음 5초는 위와 같은 까닭으로 뺀다.
          if (!entry || entry.k >= 150 && entry.phase === 1 && entry.since === 1 && !(entry.turn === 2 && entry.wait > 1.5)) ranRed++;
          if (process.env.TD_DEBUG) console.log('RED',name,a.kind,pe.id,'L',pe.L.toFixed(1),'sr',pe.sr?.toFixed(1),'fb',pe.hd?.fallback?.toFixed?.(1),'ib',inBoxT(pe),'pur',a.pursuit,'cv',!!a.cv,'jq',!!a.jq,'fz',a.fz,'emg',a.emg,'slot',a.slot,'edgeNow',a.edge?.id,'m0',a.motion[0].toFixed(1),entry
            ? JSON.stringify({...entry, time:+(T-entry.time).toFixed(2)}) : 'entry unobserved');
        }
        entries.get(a)?.crossed.delete(pe.id);
      }
      for (const c of crowd) if (c.st && c.wt > 0) { const d = Math.hypot(c.st.x - c.x, c.st.z - c.z), s = Math.min(d, 1.4 / 30); if (d > 0.01) { c.x += (c.st.x - c.x) / d * s; c.z += (c.st.z - c.z) / d * s; } c.wt -= 1 / 30; }
      if (traffic.agents.some(a => a.active && a.sr)) sirens++;
      for (const a of traffic.agents) if (a.active && a.sig === 3 && a.motion[2] > 0 && !a.dpN) a.dpN = 1, parked++;
      if (k < 150 || k % 30) continue;
      samples++;
      const A = traffic.agents.filter(a => a.active && a.edge && !a.edge.ys && (a.motion[4] - x) ** 2 + (a.motion[6] - z) ** 2 < 300 * 300);
      for (let ai = 0; ai < A.length; ai++) {
        const a = A[ai];
        const m = a.motion, fx = m[7], fz = m[8];
        n++; speed += m[1]; if (a.sig) sig++; if (a.cv) curve++; if (a.brk) brake++;
        if (a.blockT > 40) stuck++;
        let bad = 0;
        for (const [u, v] of [[0.45, 0.5], [0.45, -0.5], [-0.45, 0.5], [-0.45, -0.5]]) {
          const cx = m[4] + fx * a.len * u + fz * a.wid * v, cz = m[6] + fz * a.len * u - fx * a.wid * v;
          if (classify(cx, cz, a.edge.bridge || onBr(a.edge)) !== 1) bad++;
        }
        // 교차로 안(노드 20m 이내)은 모서리가 도로선 사이 빈칸에 걸릴 수 있어 세지 않는다.
        const nearNode = m[0] < 20 || a.edge.L - m[0] < 20;
        // 신호를 기다리며 한자리에 서 있는 차는 한 번만 센다(초마다 세면 적색 하나가 차 십여 대로 불어난다).
        const still = m[1] < 0.05 && a.offAt === a.edge && Math.abs(a.offS - m[0]) < 0.5;
        if (bad && !nearNode) { a.offAt = a.edge; a.offS = m[0]; if (!still) onWalk++; if (process.env.TD_DEBUG && (dbg[name] = (dbg[name] || 0) + 1) < +(process.env.TD_N || 6)) { const e = a.edge, row = []; for (let o = -14; o <= 14; o += 1) row.push(classify(m[4] - fz * (o - a.lo), m[6] + fx * (o - a.lo))); console.log(name, e.crA && Array.from(e.crA).map(v => v.toFixed(1)).join(','), e.clA && Array.from(e.clA).map(v => v.toFixed(1)).join(','), a.kind, e.id, Math.round(m[4]), Math.round(m[6]), Math.round(m[0]), Math.round(e.L), e.w, e.sep | 0, e.cr, e.cl, +a.lo.toFixed(2), row.join('')); } }
        // Slot numbers are local to a model. Distinct cars may share a
        // slot and a model-name length, so pair them by array index here.
        for (let j = ai + 1; j < A.length; j++) {
          const o = A[j], dx = o.motion[4] - m[4], dz = o.motion[6] - m[6];
          const span = (a.len + a.wid + o.len + o.wid) * .5;
          if (dx*dx + dz*dz > span*span || Math.abs(o.motion[5] - m[5]) >= 3) continue;
          const gap = bodyGap(a, o, dx, dz);
          if (gap >= -.5) continue;
          bodies++;
          if (process.env.TD_DEBUG && bodies <= 10) console.log('BODY', k, name, a.kind, o.kind, a.edge.id, o.edge.id, gap.toFixed(2));
        }
        for (const o of A) {
          if (o === a || o.slot + o.kind.length * 97 <= a.slot + a.kind.length * 97) continue;
          const dx = o.motion[4] - m[4], dz = o.motion[6] - m[6];
          if (Math.abs(dx * fx + dz * fz) < (a.len + o.len) * 0.5 - 0.5 && Math.abs(dx * fz - dz * fx) < (a.wid + o.wid) * 0.5 - 0.5 && Math.abs(o.motion[5] - m[5]) < 3) { ovl++; if (process.env.TD_DEBUG && (dbg['o' + name] = (dbg['o' + name] || 0) + 1) < 10) console.log('OV', k, name, a.kind + a.slot, '<' + (a._wr ? a._wr.kind + a._wr.slot : '-'), o.kind + o.slot, '<' + (o._wr ? o._wr.kind + o._wr.slot : '-'), a.edge.L | 0, a.blockT | 0, Math.round(m[4]), Math.round(m[6]), a.edge.id, o.edge.id, +a.lo.toFixed(1), +o.lo.toFixed(1), +m[1].toFixed(1), +o.motion[1].toFixed(1), a._who, o._who, (fx * o.motion[7] + fz * o.motion[8]).toFixed(2), Math.round(m[0]), Math.round(o.motion[0])); }
        }
      }
    }
    boarded += crowd.filter(c => c.ab).length;
    const r = { name, offMax, cars: +(n / samples).toFixed(1), offRoadPct: +(100 * onWalk / Math.max(1, n)).toFixed(2), overlapPerSample: +(ovl / samples).toFixed(2), bodyOverlapPerSample: +(bodies / samples).toFixed(2), stuckPct: +(100 * stuck / Math.max(1, n)).toFixed(2), avgSpeed: +(speed / Math.max(1, n)).toFixed(1), signalling: sig, cornering: curve, braking: brake };
    rows.push(r);
    console.log(`[traffic-drive] ${JSON.stringify(r)}`);
  }
  console.log(`[traffic-drive] taxi pickups ${boarded}, frames with a siren ${sirens}, double-parked stops ${parked}`);
  assert.ok(parked >= 1, 'no delivery vehicle double-parked with hazards');
  assert.ok(boarded >= 1, 'no taxi stopped to pick up a waving pedestrian');
  assert.ok(sirens > 0, 'no emergency vehicle ran with its siren on');
  // 적색 이탈: 정지선 너머 스폰, 30m 안 짧은 간선 뒤 신호, 적색 딜레마 통과, 신호 무시 유턴을 고쳐 6.1%에서 0.3%로 내려왔다(2026-12-11).
  console.log(`[traffic-drive] signalled junction exits ${crossN}, on a red held for 2 s ${redRun}, entered on it ${ranRed}`);
  console.log(`[traffic-drive] turns on multi-lane roads ${traffic.tlS[0]}, from the wrong lane ${traffic.tlS[1]}`);
  assert.ok(traffic.tlS[0] > 100 && traffic.tlS[1] <= traffic.tlS[0] * 0.02, `turns from the wrong lane: ${traffic.tlS[1]} of ${traffic.tlS[0]}`);
  // 앞 값에는 초록에 들어가 횡단보도 앞에서 기다린 우회전도 섞인다. 빨강 2초 뒤에 정지선을 넘은 차는 따로 더 엄하게 본다.
  assert.ok(crossN > 300 && redRun <= crossN * 0.01, `junction exits after 2 s of red: ${redRun} of ${crossN}`);
  assert.ok(ranRed <= crossN * 0.003, `cars that entered after 2 s of red: ${ranRed} of ${crossN}`);
  assert.ok(rows.reduce((a, r) => a + r.cornering, 0) > 100, 'no corner curves seen');
  for (const r of rows) {
    assert.ok(r.cars >= 5, `${r.name}: too few active cars (${r.cars})`);
    assert.ok(r.offRoadPct <= r.offMax, `${r.name}: ${r.offRoadPct}% of cars have a corner outside the carriageway`);
    assert.ok(r.overlapPerSample <= 1, `${r.name}: ${r.overlapPerSample} overlapping car pairs per sample`);
    assert.ok(r.bodyOverlapPerSample <= 1, `${r.name}: ${r.bodyOverlapPerSample} overlapping bodies per sample`);
    assert.ok(r.stuckPct <= 3, `${r.name}: ${r.stuckPct}% of cars blocked > 40 s`);
    // 방향지시등(차로 변경,회전), 교차로 곡선 주행, 제동등이 실제로 쓰인다.
    if (r.cars >= 30) assert.ok(r.signalling > 0 && r.braking > 0, `${r.name}: no turn signals / brake lights seen`);
    assert.ok(r.avgSpeed >= 3, `${r.name}: traffic crawling at ${r.avgSpeed} m/s`);
  }
  // 4) 횡단보도: 보행 신호에 건너는 사람을 차가 치거나 가까이 빠르게 스치지 않는다. 교차로 상자 안(신호 중심 가까이)과 30m 미만 짧은 간선의 횡단보도는 그래프상 위치가 실제와 달라 뺀다.
  let xwalkers = 0, xhits = 0, xclose = 0, xresumed = 0;
  for (const name of ['강남역', '서울대입구', '종로3가', '광화문', '잠실', '신림']) {
    const [x, z] = name === '강남역' ? [4377, 7606] : place(name);
    st.pos.set(x, 0, z); loadSpot(x, z); traffic.onTeleport?.(st.pos);
    const walkers = [], seen = new Set();
    for (const e of G.edges) {
      if (e.el < 0 || e.el == null || walkers.length >= 60) continue;
      const nd = G.nodes[e.v];
      if (!nd || (nd[0] - x) ** 2 + (nd[1] - z) ** 2 > 220 * 220 || seen.has(e.v)) continue;
      seen.add(e.v);
      const sc = nd[3].reduce((r, id) => Math.max(r, G.edges[id].w * 0.5), 0) + 3.5;
      for (const id of nd[3]) {
        const n = G.edges[id], hw = n.w * 0.5 + 1.5, cx = nd[0] + n.dx0 * sc, cz = nd[1] + n.dz0 * sc;
        const L = G.lights[e.el];
        if (n.L < 30 || n.v === e.u || Math.hypot(cx - L[0], cz - L[1]) < Math.max(10, L[7] * 0.8)) continue;
        walkers.push({ cx, cz, px: -n.dz0, pz: n.dx0, hw, t: -hw, d: 1, x: cx + n.dz0 * hw, y: 0, z: cz - n.dx0 * hw, wait: 1 });
      }
    }
    xwalkers += walkers.length;
    const npc = { active: walkers, crowd: [] }, hit = new Set(), close = new Set(), yielding = new Map();
    // 60 s: a car that yields on its green often meets the red next and only drives on after a full cycle
    for (let k = 0; k < 1800; k++) {
      traffic.update(1 / 30, st.pos, null, npc);
      for (const w of walkers) {
        if (w.wait) { if (npc.pedGo?.(w.cx, w.cz, w.px * w.d, w.pz * w.d)) w.wait = 0; else continue; }
        w.t += w.d * 1.3 / 30;
        if (Math.abs(w.t) >= w.hw) { w.t = Math.sign(w.t) * w.hw; w.d = -w.d; w.wait = 1; }
        w.x = w.cx + w.px * w.t; w.z = w.cz + w.pz * w.t;
      }
      if (k < 60) continue;
      for (let ai = 0; ai < traffic.agents.length; ai++) {
        const a = traffic.agents[ai];
        if (!a.active) continue;
        const m = a.motion;
        // 마주친 차가 없거나 모두 멈춰도 근접 통과는 0건이다. 양보한 차가 다시 움직이는지도 본다.
        // 같은 슬롯에 새로 생긴 차는 제외한다.
        if (a._who === 1 && m[1] <= 2.5 && walkers.includes(a._wr) && !a._wr.wait) yielding.set(a, a.spawnN);
        else if (a._who !== 1 && m[1] > 2.5 && yielding.has(a) && yielding.get(a) === a.spawnN) {
          yielding.delete(a);
          xresumed++;
        }
        if (m[1] < 1) continue;
        for (let i = 0; i < walkers.length; i++) {
          const w = walkers[i], dx = w.x - m[4], dz = w.z - m[6];
          if (Math.abs(w.t) < w.hw - 1.4 && Math.abs(dx * m[7] + dz * m[8]) < a.len * 0.5 + 0.2 && Math.abs(dx * m[8] - dz * m[7]) < a.wid * 0.5 + 0.2) hit.add(ai * walkers.length + i);
          else if (m[1] > 2.5 && Math.abs(w.t) < w.hw - 0.5 && Math.abs(dx * m[7] + dz * m[8]) < a.len * 0.5 + 1.5 && Math.abs(dx * m[8] - dz * m[7]) < a.wid * 0.5 + 1.5) {
            const pair = ai * walkers.length + i;
            if (process.env.TD_DEBUG && !close.has(pair)) console.log('CLOSE', name, k, a.edge.id, a.kind, m[1].toFixed(2), w.x.toFixed(1), w.z.toFixed(1));
            close.add(pair);
          }
        }
      }
    }
    xhits += hit.size; xclose += close.size;
  }
  console.log(`[traffic-drive] crosswalk walkers ${xwalkers}, cars driving into a walker on the crosswalk ${xhits}, passing within 1.5 m above 9 km/h ${xclose}`);
  console.log(`[traffic-drive] vehicles accelerating again after yielding to crossing walkers ${xresumed}`);
  assert.ok(xresumed > 0, 'no vehicle resumed driving after yielding to a crossing walker');
  assert.ok(xwalkers >= 15 && xhits === 0 && xclose === 0, `cars ran into crosswalk walkers: ${xhits} touching, ${xclose} close passes of ${xwalkers} walkers`);
  traffic.dispose();
  console.log(`[PASS] traffic-drive: mapRoads ${off2}% > 2 m off; ${sepEdges.length} one-way dual-carriageway edges, ${wrongWay} reverse-endpoint candidates; ${rows.map(r => `${r.name} ${r.offRoadPct}% off-road, ${r.overlapPerSample} overlaps, ${r.bodyOverlapPerSample} four-axis overlaps, ${r.avgSpeed} m/s`).join('; ')}`);
} finally {
  globalThis.fetch = origFetch;
  delete globalThis.__game;
}
