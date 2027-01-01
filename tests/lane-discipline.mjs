// 차선 규율 점검: 거리 교통 차가 차로를 지키는지 잰다. 차로 경계에 걸친 표본, 6초 넘게 걸친 표본, 중앙선 침범,
// 차로 변경 횟수와 위치(신호 정지선 앞 30 m 안, 교차로 안), 그리고 정밀도로지도(국토지리정보원 A2 차로 링크) 실제 차로 중심과의 거리.
// 좌회전 전용차로(포켓) 사용률, 고속도로,다리 간선의 실제 차로 중심 비율과 그려진 차도 밖 비율, 차체 겹침 쌍도 센다.
// Usage: node tests/lane-discipline.mjs (LD_SPOTS=a,b or x:z, LD_FRAMES=n, LD_DEBUG=1, LD_PK=1 pocket lines, LD_EDGE=id,id lane/drawn road cross sections, LD_OVN=n, LD_PKY=1 surveyed turn paths, LD_PKX=1 edges near a pocket end, LD_AG=edge ids agent states, LD_OFF=1 off-road rows, LD_PKDBG=edge ids, LD_MOV=n straddle rows of cars moving sideways)
// 고속도로 비교(2026-12-18): LD_SPOTS=-7000:1000,-8000:2000,5000:3000,-14000:-2000,15000:0,3000:5000,0:7000,12000:3000,8000:1000
//   기존 차로 중심 24%, 차선 위 52%, 차도 밖 2.1% -> 정밀도로지도 차로 67%, 19%, 1.0%.
// 준비 부분(청크 차도 판정, 모의 fetch)은 tests/traffic-drive.mjs와 같다.
import assert from 'node:assert/strict';
import { hdNear } from '../public/traffic-ext/hd-roads.js';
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
if (process.env.LD_PKDBG) globalThis.__pkDbg = new Set(process.env.LD_PKDBG.split(",").map(Number));

const trafficMeta = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'));
const worldStatic = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
const baseManifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
// 게임과 같은 교통 그래프(src/lazy-entry.js): 지도 도로선 뒤에 터널 차로와 끊긴 길을 잇는 선을 붙인다.
// 예전에는 지도 도로선만 써서 간선의 28%가 다른 길과 이어지지 않는 조각이었고, 차가 그 위에서 제자리 유턴을 되풀이했다.
const tunnelRoads = JSON.parse(fs.readFileSync('public/data/tunnel-roads.json', 'utf8'));
const roadLinks0 = JSON.parse(fs.readFileSync('public/data/road-links.json', 'utf8')), sideRoads = process.env.NO_SIDE ? { roads: [], ow: '' } : JSON.parse(fs.readFileSync('public/data/side-roads.json', 'utf8'));
const SIDE0 = baseManifest.mapRoads.length + tunnelRoads.length + roadLinks0.roads.length;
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
  if (s.startsWith('file:') && s.includes('/data/hd/')) { const f = new URL(s.split('?')[0]); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = fs.readFileSync(f); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; }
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

function centreAt(e, fraction) {
  const s = fraction * e.L, c = e.cumLen;
  const i = c.findIndex(t => t >= s), t = (s - c[i-1]) / (c[i] - c[i-1]);
  const p = e.pts, j = 2*i;
  return [p[j-2] + t*(p[j]-p[j-2]), p[j-1] + t*(p[j+1]-p[j-1])];
}

try {
  setTrafficMeta(trafficMeta);
  if (process.env.TD_REAL === '1') setFleetSpecs(worldStatic.fleetSpecs);
  await loadFleetTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'noon' } };
  const place = n => { if (/^-?\d+:-?\d+$/.test(n)) return n.split(':').map(Number); const p = manifest.places.find(q => q.name === n); assert.ok(p, `place ${n}`); return [p.x, p.z]; };
  const names = (process.env.LD_SPOTS || '서울대입구,광화문,여의도,잠실,강남역,종로3가,신촌,사당').split(',');
  const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: worldStatic.busLines });
  await traffic.readySignals;
  const [x0, z0] = place(names[0]);
  st.mode = 'drive'; st.car = { id: 'sedan_c', pos: new THREE.Vector3(x0, 0, z0), yaw: 0, speed: 0 };
  traffic.update(1 / 30, st.pos, st.car.pos, { active: [], crowd: [] });
  for (let i = 0; i < 40 && !traffic.apm; i++) await new Promise(r => setTimeout(r, 50));
  assert.ok(traffic.apm, 'autopilot module (lane geometry) not loaded');
  const X = traffic.apm.X; st.car = null; st.mode = 'walk';
  const tot = { off: 0, xOff: 0, xN: 0, xM: 0, xC: 0, xF: 0, xL: 0, pkN: 0, pkIn: 0, ptN: 0, ptIn: 0, sideKm: 0, sideLen: 0, allLen: 0, pkCar: 0, ov: 0, hdM: 0, hdC: 0, hdF: 0, n: 0, strad: 0, longStrad: 0, centre: 0, drift: 0, lc: 0, lcLate: 0, lcBox: 0, km: 0 };
  const rows = [];
  for (const name of names) {
    const [x, z] = name === '강남역' ? [4377, 7606] : place(name);
    st.pos.set(x, 0, z); loadSpot(x, z); traffic.onTeleport?.(st.pos);
    const npc = { active: [], crowd: [] };
    const r = { name, n: 0, strad: 0, longStrad: 0, centre: 0, drift: 0, lc: 0, lcLate: 0, lcBox: 0, km: 0 };
    const tr = new Map(), pkV = new Map(), ptV = new Map();
    // 정밀도로지도(국토지리정보원) 차로 중심 링크: 차가 실제 그려진 차로 가운데를 달리는지 본다.
    const hd = await hdNear(x, z, 400), HG = new Map(), hk = (a, b) => Math.floor(a / 10) * 100003 + Math.floor(b / 10);
    for (const [ax, az, bx, bz] of hd.links) { const L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue; const sg = [ax, az, (bx - ax) / L, (bz - az) / L, L]; for (let t = 0; t <= L; t += 5) { const k = hk(ax + sg[2] * t, az + sg[3] * t); if (!HG.has(k)) HG.set(k, []); HG.get(k).push(sg); } }
    r.hdN = 0; r.hdC = 0; r.hdM = 0; r.hdF = 0; r.hdS = 0;
    for (let k = 0, K = +(process.env.LD_FRAMES || 1350); k < K; k++) {
      traffic.update(1 / 30, st.pos, null, npc);
      if (k === 3) await new Promise(r => setTimeout(r, 400)); // 정밀도로지도 타일을 읽을 시간
      if (k === 150 && process.env.LD_DEBUG) {
        let ln = 0, dk = 0, pk = 0, dkAll = 0; const xs = new Set();
        for (const e of traffic.graph.edges) { if (Math.hypot(e.mx - x, e.mz - z) > 450) continue; const d = e.c === 0 || e.bridge || e.ys; if (d) dkAll++; if (!e.hd?.ln) continue; ln++; if (d) dk++; if (e.hd.ln.pk) { pk++; if (xs.size < 6) xs.add(e.id + ':' + Math.round(e.L) + '@' + e.hd.ln.pk.s0); } }
        console.log('HDLN', name, traffic.graph.shared, { ln, deckLn: dk, deckEdges: dkAll, pockets: pk, eg: [...xs], nHist: traffic.graph.edges.filter(e => e.hd?.ln && Math.hypot(e.mx - x, e.mz - z) < 450).reduce((h, e) => (h[e.hd.ln.n] = (h[e.hd.ln.n] || 0) + 1, h), {}) });
        if (process.env.LD_PK) for (const e of traffic.graph.edges) if (e.hd?.ln?.pk && Math.hypot(e.mx - x, e.mz - z) < 450) { const ex = (traffic.graph.nodes?.[e.v]?.[3] || []).map(id => traffic.graph.edges[id]).filter(c => c.v !== e.u).map(c => turnOf(e, c)); if (process.env.LD_PKY) { const [ex, ez] = [e.pts.at(-2), e.pts.at(-1)], hx = e.dx1, hz = e.dz1, lx = hz, lz = -hx; let L = 0, U = 0; for (const [ax, az, bx, bz] of hd.links) { const ll = Math.hypot(bx - ax, bz - az); if (ll < .5) continue; const ux = (bx - ax) / ll, uz = (bz - az) / ll, al = (ax - ex) * hx + (az - ez) * hz, lt = (ax - ex) * lx + (az - ez) * lz; const sr = e.sr ?? 15, pl = -e.hd.ln.pk.at(e.L - sr), l0 = -e.hd.ln.at(e.L - sr, 0); const f = ux * hx + uz * hz, g = ux * lx + uz * lz; if (al > -sr - 8 && al < -sr + 14 && f > .2 && g > .2) { if (Math.abs(lt - pl) < 2) L++; else if (Math.abs(lt - l0) < 1.6) U++; } } const ex2 = (traffic.graph.nodes?.[e.v]?.[3] || []).map(id => traffic.graph.edges[id]).filter(c => c.v !== e.u).map(c => turnOf(e, c)); const tails = []; for (const [ax, az, bx, bz] of hd.links) { const ll = Math.hypot(bx - ax, bz - az); if (ll < .5) continue; const ux = (bx - ax) / ll, uz = (bz - az) / ll, al = (ax - ex) * hx + (az - ez) * hz, lt = (ax - ex) * lx + (az - ez) * lz; const sr = e.sr ?? 15, pl = -e.hd.ln.pk.at(e.L - sr); const f = ux * hx + uz * hz, g = ux * lx + uz * lz; if (!(al > -sr - 8 && al < -sr + 14 && f > .2 && g > .2 && Math.abs(lt - pl) < 2)) continue;
            let cx = bx, cz = bz, dx = ux, dz = uz; for (let st = 0; st < 25; st++) { let nb = null, bd = .7; for (const q of hd.links) { const d = Math.hypot(q[0] - cx, q[1] - cz); const ql = Math.hypot(q[2] - q[0], q[3] - q[1]); if (d < bd && ql > .3 && ((q[2] - q[0]) * dx + (q[3] - q[1]) * dz) / ql > .5) { bd = d; nb = q; } } if (!nb) break; const ql = Math.hypot(nb[2] - nb[0], nb[3] - nb[1]); dx = (nb[2] - nb[0]) / ql; dz = (nb[3] - nb[1]) / ql; cx = nb[2]; cz = nb[3]; if (dx * lx + dz * lz > .9 || dx * hx + dz * hz < -.9) break; }
            const F = dx * hx + dz * hz, G = dx * lx + dz * lz, kind = G > .7 ? 'LEFT' : F < -.7 ? 'UTURN' : 'other';
            const cand = []; for (const c of traffic.graph.edges) { if (c.dead) continue; const p = c.pts; for (let i = 0; i + 3 < p.length; i += 2) { const sx = p[i + 2] - p[i], sz = p[i + 3] - p[i + 1], sl = Math.hypot(sx, sz); if (sl < .1 || (sx * dx + sz * dz) / sl < .8) continue; const t = ((cx - p[i]) * sx + (cz - p[i + 1]) * sz) / sl; if (t < -5 || t > sl + 5) continue; const d = Math.abs((cx - p[i]) * sz - (cz - p[i + 1]) * sx) / sl; if (d < 9) { const nd = (n) => { const N = traffic.graph.nodes[n]; return N ? Math.round(Math.hypot(N[0] - ex, N[1] - ez)) : -1; }; cand.push(c.id + '/lat' + d.toFixed(0) + '/s' + Math.round(c.cumLen[i / 2] + t) + '/L' + Math.round(c.L) + '/u' + c.u + ':' + nd(c.u) + 'm/c' + c.c); break; } } }
            tails.push(kind + '[' + cand.join(',') + ']'); }
          console.log('PKY', name, e.id, 'hdLeft', L, 'hdU', U, 'graphLeft', ex2.includes(1) ? 1 : 0, 'el', e.el, 'v', e.v, 'tails', [...new Set(tails)].join(' ')); }
        if (process.env.LD_PKZ && e.hd.ln.pk.end) { const G = traffic.graph, [qx, qz] = e.hd.ln.pk.end, lx = e.dz1, lz = -e.dx1, near = []; for (const c of G.edges) { if (c.dead) continue; const p = c.pts; for (let i = 0; i + 3 < p.length; i += 2) { const sx = p[i + 2] - p[i], sz = p[i + 3] - p[i + 1], sl = Math.hypot(sx, sz); if (sl < .1) continue; const t = ((qx - p[i]) * sx + (qz - p[i + 1]) * sz) / sl; if (t < -3 || t > sl + 3) continue; const d = Math.abs((qx - p[i]) * sz - (qz - p[i + 1]) * sx) / sl; if (d < 12) { const N = n => G.nodes[n], du = Math.hypot(N(c.u)[0] - qx, N(c.u)[1] - qz); near.push(c.id + '/c' + c.c + '/dir' + ((sx * lx + sz * lz) / sl).toFixed(1) + '/d' + d.toFixed(0) + '/u' + c.u + '@' + du.toFixed(0) + 'm/v' + c.v + '/L' + Math.round(c.L) + '/ri' + c.ri); break; } } } const V = G.nodes[e.v]; console.log('PKZ', name, e.id, 'v', e.v, Math.round(V[0]), Math.round(V[1]), 'end', Math.round(qx), Math.round(qz), near.join(' ')); }
        if (process.env.LD_PKX) { const [ex, ez] = [e.pts.at(-2), e.pts.at(-1)], near = []; for (const c of traffic.graph.edges) { if (c === e || c.dead) continue; for (let i = 0; i < c.pts.length; i += 2) { const d = Math.hypot(c.pts[i] - ex, c.pts[i + 1] - ez); if (d < 45) { const cr = e.dx1 * (c.pts[i + 1] - ez) - e.dz1 * (c.pts[i] - ex); near.push(c.id + '/c' + c.c + '/u' + c.u + '/v' + c.v + '/d' + Math.round(d) + '/i' + i / 2 + '/' + (c.pts.length / 2) + '/lat' + Math.round(-cr)); break; } } } console.log('PKX', e.id, 'end', Math.round(ex), Math.round(ez), 'v', e.v, 'dir', e.dx1.toFixed(2), e.dz1.toFixed(2), near.join(' ')); }
          { const G = traffic.graph, outs = n => (G.nodes[n]?.[3] || []).map(i => G.edges[i]); console.log('PK2', e.id, outs(e.v).filter(c => c.v !== e.u).map(c => c.id + '/L' + Math.round(c.L) + '/t' + turnOf(e, c) + '[' + outs(c.v).filter(d => d.v !== c.u).map(d => d.id + ':t' + turnOf(e, d) + ':c' + d.c).join(' ') + ']').join(' ')); } console.log('PKE', e.id, Math.round(e.L), 's0', e.hd.ln.pk.s0, 'kind', e.hd.ln.pk.kind, 'lend', e.hd.ln.pk.end ? e.hd.ln.pk.end.map(Math.round).join(':') + '/' + Math.round(Math.hypot(e.hd.ln.pk.end[0] - e.pts.at(-2), e.hd.ln.pk.end[1] - e.pts.at(-1))) + 'm' : '-', 'n', e.hd.ln.n, 'el', e.el, 'ow', e.ow | 0, 'sep', e.sep | 0, 'exits', ex.join(','), 'cars', traffic.agents.filter(a => a.active && a.edge === e).length); }
      }
      if (process.env.LD_AG && k % 150 === 0) for (const a of traffic.agents) if (a.active && process.env.LD_AG.split(',').includes(String(a.edge?.id))) console.log('AG', k, a.slot, a.kind, a.edge.id, a.lane, a.motion[0].toFixed(1), a.motion[1].toFixed(1), 'who', a._who, a._wr?.kind ?? (typeof a._wr), a._wr?.edge?.id, 'nx', a.nx?.id, 'sig', a.sig, 'spawnN', a.spawnN, 'stT', (a.stT ?? a.stuckT ?? '').toString().slice(0,5), Object.keys(a).filter(k => /^(bk|blk|wait|hold|yl|stop)/.test(k)).map(k => k + '=' + String(a[k]).slice(0,10)).join(' '));
      if (k === 150) for (const e of traffic.graph.edges) if (!e.dead && Math.hypot(e.mx - x, e.mz - z) < 300) { r.allLen = (r.allLen || 0) + e.L; if (e.ri >= SIDE0) r.sideLen = (r.sideLen || 0) + e.L; }
      if (k === 150 && process.env.LD_EDGE) for (const id of process.env.LD_EDGE.split(',')) {
        const e = traffic.graph.edges[+id];
        for (const f of (process.env.LD_EDGE_F || "0.2,0.5,0.77").split(",").map(Number)) {
          const sS = e.L * f, c = e.cumLen, i = c.findIndex(t => t >= sS), t = (sS - c[i-1]) / (c[i] - c[i-1]), p = e.pts, j = 2 * i;
          const cx = p[j-2] + t * (p[j] - p[j-2]), cz = p[j-1] + t * (p[j+1] - p[j-1]), L = Math.hypot(p[j] - p[j-2], p[j+1] - p[j-1]), tx = (p[j] - p[j-2]) / L, tz = (p[j+1] - p[j-1]) / L;
          let road = ''; for (let o = -16; o <= 16; o += 1) road += classify(cx - tz * o, cz + tx * o) === 1 ? '#' : classify(cx - tz * o, cz + tx * o) === 2 ? '.' : ' ';
          const hdo = [];
          for (const [ax, az, bx, bz] of hd.links) { const ll = Math.hypot(bx - ax, bz - az); if (ll < .5 || ((bx - ax) * tx + (bz - az) * tz) / ll < .94) continue; const u = (cx - ax) * (bx - ax) / ll + (cz - az) * (bz - az) / ll; if (u < 0 || u > ll) continue; const qx = ax + (bx - ax) * u / ll, qz = az + (bz - az) * u / ll, o = -(qx - cx) * tz + (qz - cz) * tx; if (Math.abs(o) < 16 && Math.abs((qx - cx) * tx + (qz - cz) * tz) < 2) hdo.push(o.toFixed(1)); }
          console.log('EDGE', id, 'ri', e.ri, 'pts', e.pts.map(Math.round).join(','), 'c', e.c, 'w', e.w, 'sep', e.sep, 'ow', e.ow | 0, 's', Math.round(sS), '|' + road + '| -16..16', 'hd', hdo.sort((a, b) => a - b).join(','), 'lanes', [0, 1, 2, 3].slice(0, X.laneCount(e)).map(l => X.laneOff(e, l, 1.9, sS).toFixed(1)).join(','), 'tbl', e.hd?.ln ? [0, 1, 2, 3].slice(0, e.hd.ln.n).map(l => e.hd.ln.at(sS, l).toFixed(1)).join(',') : '-');
        }
      }
      if (k < 150) continue;
      if (k % 15 === 0) {
        const act = traffic.agents.filter(a => a.active && a.edge && (a.motion[4] - x) ** 2 + (a.motion[6] - z) ** 2 < 300 * 300);
        for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) {
          const p = act[i], q = act[j], dx = q.motion[4] - p.motion[4], dz = q.motion[6] - p.motion[6];
          if (dx * dx + dz * dz > 100 || Math.abs((p.motion[5] || 0) - (q.motion[5] || 0)) > 3) continue;
          if (bodyGap(p, q, dx, dz) < -0.5) { r.ov = (r.ov || 0) + 1; if (process.env.LD_DEBUG && r.ov <= +(process.env.LD_OVN || 5)) console.log("OV", name, 'k' + k, p.kind, p.edge.id, p.lane, !!p.pk, q.kind, q.edge.id, q.lane, !!q.pk, 'gap', bodyGap(p, q, dx, dz).toFixed(2), [p, q].map(o => [o.edge.c, o.edge.ow | 0, o.edge.sep | 0, o.edge.u, o.edge.v, Math.round(o.edge.L), Math.round(o.motion[0]), o.edge.hd?.ln?.n ?? '-', o.lo.toFixed(1), o.motion[1].toFixed(1), !!o.cv].join('/')).join(' ')); }
        }
      }
      for (const a of traffic.agents) {
        if (!a.active || !a.edge || a.edge.ys || a.pursuit || a.sr) { tr.delete(a); continue; }
        const e = a.edge, m = a.motion, s = m[0];
        if ((m[4] - x) ** 2 + (m[6] - z) ** 2 > 300 * 300) { tr.delete(a); continue; }
        let t = tr.get(a);
        if (!t || t.sn !== a.spawnN) { t = { sn: a.spawnN, e, lane: a.lane, st: 0 }; tr.set(a, t); }
        // lane change on the same edge
        if (t.e === e && t.lane !== a.lane) {
          r.lc++; t.lcS = s;
          const L = traffic.graph.lights[e.el];
          if (L && e.L - s < 30) { r.lcLate++; if (process.env.LD_DEBUG) console.log('LATE', name, a.kind, e.id, Math.round(e.L), 'rem', Math.round(e.L - s), t.lane, '->', a.lane, 'n', X.laneCount(e), 'turn', a.turn, 'swT', +(a.swT || 0).toFixed(1), 'ot', a.otE === e, 'sr', a.sr, 'hl', !!a.hl, 'rw', !!e.rw, 'v', a.motion[1].toFixed(1)); }
          if (s < 12 || e.L - s < 12) r.lcBox++;
        }
        if (t.e !== e) t.lcS = null;
        t.e = e; t.lane = a.lane;
        r.km += m[1] / 30 / 1000; if (e.ri >= SIDE0) r.sideKm = (r.sideKm || 0) + m[1] / 30 / 1000; // 동네 간선(side-roads.json)에서 달린 거리
        if (k % 15) continue;
        // 좌회전 전용차로(포켓): 정지선 40 m 안 포켓 구간에 온 좌회전 차 가운데 1차로에서 비켜(1.6 m 넘게 왼쪽) 포켓에 들어간 차의 비율
        const pk = e.hd?.ln?.pk;
        if (pk && process.env.LD_PK && a.turn === 1) console.log('PK', name, a.kind, e.id, Math.round(e.L), 's', Math.round(s), 's0', pk.s0, 'lane', a.lane, 'nf', a.nf === e, 'pk', a.pk === e, 'lo', a.lo.toFixed(1), 'pko', pk.at(s).toFixed(1), 'l0', X.laneOff(e, 0, 1.9, s).toFixed(1));
        // 왼쪽에 더해진 직진 차로(pk.kind 4)를 직진 차가 쓰는 비율
        if (pk && pk.kind & 4 && a.turn === 0 && a.nf === e && e.L - s < 25 && s > pk.s0 + 8) { const kk = a.slot + ':' + a.spawnN + ':' + e.id; ptV.set(kk, (ptV.get(kk) || 0) | 1 | (a.pk === e ? 2 : 0)); }
        if (pk && a.turn === 1 && a.nf === e && e.L - s < 40 && s > pk.s0 + 8) { const kk = a.slot + ':' + a.spawnN + ':' + e.id, v = pkV.get(kk) || 0; pkV.set(kk, v | 1 | (a.lo < X.laneOff(e, 0, a.wid, s) - 1.6 ? 2 : 0)); }
        if (a.pk === e) { r.pkCar = (r.pkCar || 0) + 1; t.st = 0; continue; }
        if (s < 20 || e.L - s < 25 || e.L < 60 || a.cv || m[1] < 1 || a.hl || a.isBus || a.kb) { t.st = 0; continue; }
        const n = X.laneCount(e);
        if (n < 2 && (e.sep || e.ow)) { t.st = 0; continue; }
        const c = [];
        for (let l = 0; l < Math.max(1, n); l++) { const v = X.laneOff(e, l, 0.2, s); if (!c.length || v - c[c.length - 1] > 0.5) c.push(v); } // 좁아지는 곳에서 합쳐진 차로(같은 중심)는 하나로 센다
        const lo = a.lo, hw = a.wid / 2;
        r.n++;
        // 그려진 차도(청크 도로, 고가 상판 포함) 밖에 차 중심이 있나
        const xw = e.c === 0 || e.bridge;
        if (classify(m[4], m[6], 1) !== 1) { r.off = (r.off || 0) + 1; if (process.env.LD_OFF) console.log("OFF", name, a.kind, e.id, e.c, e.sh | 0, e.cf | 0, e.gk ?? "-", Math.round(s), a.lane, a.lo.toFixed(1)); if (xw) r.xOff = (r.xOff || 0) + 1; }
        if (xw) r.xN = (r.xN || 0) + 1;
        if (HG.size) {
          let bd = 9;
          for (let du = -10; du <= 10; du += 10) for (let dv = -10; dv <= 10; dv += 10) for (const [ax, az, ux, uz, L] of HG.get(hk(m[4] + du, m[6] + dv)) || []) {
            if (ux * m[7] + uz * m[8] < 0.94) continue;
            const t2 = (m[4] - ax) * ux + (m[6] - az) * uz; if (t2 < -0.5 || t2 > L + 0.5) continue;
            const d = Math.abs((m[4] - ax) * uz - (m[6] - az) * ux); if (d < bd) bd = d;
          }
          r.hdN++;
          if (bd < 2.6) { r.hdM++; r.hdS += bd; if (bd < 0.6) r.hdC++; else if (bd > 1.1) r.hdF++; }
          // 고속도로,다리(정밀도로지도 높이가 없어 따로 맞추는 간선)
          if ((e.c === 0 || e.bridge) && bd < 2.6) { r.xM = (r.xM || 0) + 1; if (bd < 0.6) r.xC = (r.xC || 0) + 1; else if (bd > 1.1) r.xF = (r.xF || 0) + 1; if (e.hd?.ln) r.xL = (r.xL || 0) + 1; }
        }
        const want = X.laneOff(e, a.lane, a.wid, s);
        if (Math.abs(lo - want) > 0.6) r.drift++;
        let strad = false;
        for (let l = 1; l < c.length; l++) { const b = (c[l - 1] + c[l]) / 2; if (lo - hw < b - 0.3 && lo + hw > b + 0.3) strad = true; }
        if (!e.sep && !e.ow) {
          // two-way road: centre line is left boundary of lane 0
          const half = c.length > 1 ? (c[1] - c[0]) / 2 : null;
          const cl = half != null ? c[0] - half : null;
          if (cl != null && lo - hw < cl - 0.3) { r.centre++; if (process.env.LD_DEBUG && (r.cN = (r.cN || 0) + 1) <= 6) console.log('C', name, a.kind, e.id, e.w, n, c.map(v => v.toFixed(1)).join(','), 'lo', lo.toFixed(2), 'want', want.toFixed(2), 'lane', a.lane, 'swT', +(a.swT || 0).toFixed(1), 'ot', a.otE === e, 'sh', !!a.shiftE, 's', Math.round(s), Math.round(e.L), 'cr', e.cr?.toFixed(1), 'cl', e.cl?.toFixed(1)); }
        }
        if (strad && process.env.LD_DEBUG) { const tgt = Math.abs(lo - want) < 0.3 ? 'TGT' : 'MOV'; (r.why ??= {})[tgt + ':' + a.kind] = (r.why[tgt + ':' + a.kind] || 0) + 1; if (tgt === 'TGT' && (r.dbgN = (r.dbgN || 0) + 1) <= 4) console.log('T', name, a.kind, e.id, e.w, e.sep | 0, e.ow | 0, n, c.map(v => v.toFixed(1)).join(','), 'lo', lo.toFixed(2), 'wid', a.wid, 'lane', a.lane); }
        if (strad && process.env.LD_MOV && Math.abs(lo - want) >= 0.3 && (r.mvN = (r.mvN || 0) + 1) <= +process.env.LD_MOV) console.log('MOV', name, a.kind, e.id, Math.round(e.L), Math.round(s), 'lane', a.lane, 'lo', lo.toFixed(2), 'want', want.toFixed(2), 'lv', (a.lv || 0).toFixed(2), 'lcAgo', t.e === e && t.lcS != null ? Math.round(s - t.lcS) : '-', 'swT', +(a.swT || 0).toFixed(1), 'ot', a.otE === e, 'sh', !!a.shiftE, 'le', a._le === e, 'v', m[1].toFixed(1), 'n', n, c.map(v => v.toFixed(1)).join(','));
        if (strad) { r.strad++; t.st += 0.5; if (t.st > 6) r.longStrad++; } else t.st = 0;
      }
    }
    r.ptN = ptV.size; r.ptIn = [...ptV.values()].filter(v => v & 2).length;
    r.pkN = pkV.size; r.pkIn = [...pkV.values()].filter(v => v & 2).length;
    for (const kk of Object.keys(tot)) tot[kk] += r[kk] || 0;
    rows.push(r);
    const pc = v => +(100 * v / Math.max(1, r.n)).toFixed(2);
    console.log('[lane]', JSON.stringify({ name, samples: r.n, straddlePct: pc(r.strad), longStraddlePct: pc(r.longStrad), centrePct: pc(r.centre), driftPct: pc(r.drift), lcPerKm: +(r.lc / Math.max(.01, r.km)).toFixed(2), lcLate: r.lcLate, lcBox: r.lcBox, km: +r.km.toFixed(1), offRoadPct: +(100 * (r.off || 0) / Math.max(1, r.n)).toFixed(2), expressway: r.xM ? { offRoadPct: +(100 * (r.xOff || 0) / Math.max(1, r.xN)).toFixed(2), n: r.xM, centredPct: +(100 * (r.xC || 0) / r.xM).toFixed(1), overLinePct: +(100 * (r.xF || 0) / r.xM).toFixed(1), surveyedPct: +(100 * (r.xL || 0) / r.xM).toFixed(1) } : null, pocket: r.pkN ? { n: r.pkN, inPct: +(100 * (r.pkIn || 0) / r.pkN).toFixed(1) } : null, overlaps: r.ov || 0, hd: r.hdN ? { matchPct: +(100 * r.hdM / r.hdN).toFixed(1), centredPct: +(100 * r.hdC / Math.max(1, r.hdM)).toFixed(1), overLinePct: +(100 * r.hdF / Math.max(1, r.hdM)).toFixed(1), meanM: +(r.hdS / Math.max(1, r.hdM)).toFixed(2) } : null, why: r.why }));
  }
  const pc = v => +(100 * v / Math.max(1, tot.n)).toFixed(2);
  const sum = { samples: tot.n, straddlePct: pc(tot.strad), longStraddlePct: pc(tot.longStrad), centrePct: pc(tot.centre), driftPct: pc(tot.drift), lcPerKm: +(tot.lc / Math.max(.01, tot.km)).toFixed(2), lcLate: tot.lc ? +(100 * tot.lcLate / tot.lc).toFixed(1) : 0, lcBox: tot.lcBox, km: +tot.km.toFixed(1) };
  sum.offRoadPct = +(100 * tot.off / Math.max(1, tot.n)).toFixed(2);
  sum.expressway = { offRoadPct: +(100 * tot.xOff / Math.max(1, tot.xN)).toFixed(2), n: tot.xM, centredPct: +(100 * tot.xC / Math.max(1, tot.xM)).toFixed(1), overLinePct: +(100 * tot.xF / Math.max(1, tot.xM)).toFixed(1), surveyedPct: +(100 * tot.xL / Math.max(1, tot.xM)).toFixed(1) };
  sum.sideStreetLenPct = +(100 * tot.sideLen / Math.max(1, tot.allLen)).toFixed(1); sum.sideStreetKmPct = +(100 * tot.sideKm / Math.max(1e-9, tot.km)).toFixed(1); sum.addedLaneThrough = tot.ptN; sum.addedLaneUsePct = +(100 * tot.ptIn / Math.max(1, tot.ptN)).toFixed(1); sum.pocketTurns = tot.pkN; sum.pocketInPct = +(100 * tot.pkIn / Math.max(1, tot.pkN)).toFixed(1); sum.overlaps = tot.ov;
  sum.hdCentredPct = +(100 * tot.hdC / Math.max(1, tot.hdM)).toFixed(1); sum.hdOverLinePct = +(100 * tot.hdF / Math.max(1, tot.hdM)).toFixed(1);
  console.log('[lane] total', JSON.stringify(sum));
  // 기준(2026-12-18): 정밀도로지도 차로 중심을 쓰기 전에는 실제 차로 가운데(0.6 m 안) 35%, 차선 위(1.1 m 넘게) 38%였다. 쓴 뒤 91%, 4%.
  assert.ok(tot.hdM > 3000, `too few samples matched to surveyed lanes: ${tot.hdM}`);
  assert.ok(sum.hdCentredPct >= 80, `cars centred in the surveyed lane only ${sum.hdCentredPct}% of the time`);
  assert.ok(sum.hdOverLinePct <= 10, `cars on a painted lane line ${sum.hdOverLinePct}% of the time`);
  assert.ok(sum.longStraddlePct <= 0.5, `cars straddling two lanes for over 6 s: ${sum.longStraddlePct}%`);
  assert.ok(sum.centrePct <= 0.5, `cars over the centre line: ${sum.centrePct}%`);
  assert.ok(sum.lcLate <= 10, `lane changes in the last 30 m before a stop line: ${sum.lcLate}%`);
  console.log('[PASS] lane-discipline', JSON.stringify(sum));
} finally { globalThis.fetch = origFetch; }
