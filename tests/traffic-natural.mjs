// 차 움직임 자연스러움 점검: 실제 차가 할 수 없는 움직임(순간 이동, 옆으로 미끄러짐, 제자리 회전, 지나친 가속,감속, 횡가속)과
// 정지 줄 간격, 출발 반응을 잰다. Usage: node tests/traffic-natural.mjs (TN_SPOTS=a,b TN_DEBUG=1)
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

if (process.env.NO_HDLN) globalThis.__noHdLn = 1;
try {
  setTrafficMeta(trafficMeta);
  if (process.env.TD_REAL === '1') setFleetSpecs(worldStatic.fleetSpecs);
  await loadFleetTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'noon' } };
  const place = n => { const p = manifest.places.find(q => q.name === n); assert.ok(p, `place ${n}`); return [p.x, p.z]; };
  const names = (process.env.TN_SPOTS || '서울대입구,광화문,여의도,잠실,강남역,종로3가,신촌,사당').split(',');
  const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: worldStatic.busLines });
  await traffic.readySignals;
  if (process.env.TN_EDGE) globalThis.__tnInfo = () => { for (const id of process.env.TN_EDGE.split(',')) { const g = traffic.graph, x = g.edges[+id]; const ins = g.edges.filter(o => o.v === x.u); console.log('EDGE', id, 'L', x.L.toFixed(0), 'w', x.w, 'u', x.u, JSON.stringify({el:x.el,sz:x.sz,ys:x.ys,c:x.c,ow:x.ow,sep:x.sep,fitted:x.fitted,jc:x.jc,ju:x.ju,fork:x.forkStart,af:x.afterFit,hd:!!x.hd?.ln}), 'in', ins.map(o => [o.id, o.L.toFixed(0), o.w, (o.dx1*x.dx0+o.dz1*x.dz0).toFixed(3), JSON.stringify({fe:o.forkEnd,te:o.taperEnd,fit:o.fitted,jc:o.jc,ju:o.ju,sr:o.slipRight})].join(' '))); } };
  const DT = 1 / 30, keys = ['jump', 'slip', 'spin', 'latAcc', 'accel', 'brake', 'jerk', 'gapTight', 'gapWide', 'stopSamples', 'moving'];
  const tot = Object.fromEntries(keys.map(k => [k, 0])), dbg = {};
  const log = (k, ...a) => { if (process.env.TN_DEBUG && (dbg[k] = (dbg[k] || 0) + 1) <= +(process.env.TN_N || 4)) console.log(k, ...a); };
  for (const name of names) {
    const [x, z] = name === '강남역' ? [4377, 7606] : place(name);
    st.pos.set(x, 0, z); loadSpot(x, z); traffic.onTeleport?.(st.pos);
    const npc = { active: [], crowd: [] }, prev = new Map(), r = Object.fromEntries(keys.map(k => [k, 0]));
    for (let k = 0; k < 1350; k++) {
      if (k % 60 === 2) await new Promise(res => setImmediate(res));
      traffic.update(DT, st.pos, null, npc);
      const A = traffic.agents.filter(a => a.active && a.edge && !a.edge.ys && (a.motion[4] - x) ** 2 + (a.motion[6] - z) ** 2 < 250 * 250);
      for (const a of A) {
        const m = a.motion, p = prev.get(a);
        const q = { sn: a.spawnN, x: m[4], z: m[6], fx: Math.sin(m[9]), fz: Math.cos(m[9]), v: m[1], acc: p && p.sn === a.spawnN ? (m[1] - p.v) / DT : 0 };
        prev.set(a, q);
        if (k < 150 || !p || p.sn !== a.spawnN || a.pursuit || a.sr) continue;
        const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), vv = Math.max(Math.abs(q.v), Math.abs(p.v));
        if (process.env.TN_TRACE && a.kind + a.slot === process.env.TN_TRACE) console.log('TR', k, a.edge.id, a.motion[0].toFixed(1), 'cv', a.cv ? (a.cv[7] ? 'x' : 'n') : '-', 'mov', (Math.atan2(dx, dz) * 57.3).toFixed(1), 'm9', (a.motion[9] * 57.3).toFixed(1), 'tan', (Math.atan2(a.motion[7], a.motion[8]) * 57.3).toFixed(1), 'v', a.motion[1].toFixed(1), 'lo', a.lo.toFixed(2), 'lv', (a.lv || 0).toFixed(2));
        const yaw = Math.atan2(q.fx * p.fz - q.fz * p.fx, q.fx * p.fx + q.fz * p.fz), w = Math.abs(yaw) / DT;
        r.moving++;
        // 순간 이동: 한 프레임에 속도로 갈 수 있는 거리보다 0.5 m 넘게 움직임
        if (d > vv * DT + 0.5) { r.jump++; log('JUMP', name, a.kind, a.edge.id, d.toFixed(2), vv.toFixed(1)); }
        // 옆으로 미끄러짐: 그려지는 차체 방향(m[9])과 실제 이동 방향 차이(횡 속도 1 m/s 넘게, 2 m/s 넘게 달릴 때)
        else if (d / DT > 2) { const lat = Math.abs(dx * q.fz - dz * q.fx) / DT; if (lat > 1) { r.slip++; log('SLIP', name, a.kind, a.edge.id, lat.toFixed(2), (d / DT).toFixed(1), 'cv', !!a.cv, 'sh', !!a.shiftE, 'lo', a.lo?.toFixed(2), 'lane', a.lane, 'hdn', a.edge.hd?.ln?.n, 'tgt', a.edge.hd?.ln?.at(a.motion[0], a.lane)?.toFixed(2), 's', a.motion[0].toFixed(1), 'k', k, 'swT', a.swT, 'ot', a.otE === a.edge, 'hl', !!a.hl, 'kb', a.kb, 'bus', a.isBus); } }
        // 제자리 회전: 1 m/s 미만인데 초당 0.4 rad 넘게 돈다
        if (vv < 1 && w > 0.4) { r.spin++; log('SPIN', name, a.kind, a.edge.id, w.toFixed(2), vv.toFixed(2)); }
        // 횡가속 v*w > 4.5 m/s²
        if (vv >= 1 && vv * w > 4.5) { r.latAcc++; { const e = a.edge, s0 = a.motion[0]; let vk = -1, vd = 1e9; for (let i = 1; i < e.cumLen.length - 1; i++) { const dd = Math.abs(e.cumLen[i] - s0); if (dd < vd) { vd = dd; vk = i; } } const P = e.pts, ang = vk > 0 ? Math.atan2((P[2*vk+2]-P[2*vk])*(P[2*vk+1]-P[2*vk-1]) - (P[2*vk+3]-P[2*vk+1])*(P[2*vk]-P[2*vk-2]), (P[2*vk+2]-P[2*vk])*(P[2*vk]-P[2*vk-2]) + (P[2*vk+3]-P[2*vk+1])*(P[2*vk+1]-P[2*vk-1])) * 57.3 : 0; log('LAT', name, a.kind + a.slot, e.id, (vv * w).toFixed(1), vv.toFixed(1), 'cv', a.cv ? [a.cv[6].toFixed(0), a.cv[8] ? 'c' : 'q', a.cv[7]].join('') : '-', 'turn', a.turn, 's', s0.toFixed(1), '/', e.L.toFixed(0), 'vtx', vd.toFixed(1), 'kink', ang.toFixed(1), 'lo', a.lo.toFixed(2), 'sh', !!a.shiftE); } }
        // 가속 3.5 m/s² 초과, 감속 7 m/s² 초과(급제동), 저크(가속도 변화) 15 m/s³ 초과
        if (q.acc > 3.5) { r.accel++; log('ACC', name, a.kind, a.edge.id, q.acc.toFixed(1), q.v.toFixed(1)); }
        if (q.acc < -7) { r.brake++; log('BRK', name, a.kind, a.edge.id, q.acc.toFixed(1), q.v.toFixed(1), 'who', a._who, 'lead', a._wr?.motion ? [Math.hypot(a._wr.motion[4]-a.motion[4], a._wr.motion[6]-a.motion[6]).toFixed(1), a._wr.motion[1].toFixed(1), a._wr.kind].join('/') : (a._wr ? 'obj' : '-'), 's', a.motion[0].toFixed(0)+'/'+a.edge.L.toFixed(0), 'nx', a.nx?.id, 'cv', !!a.cv); }
        if (Math.abs(q.acc - p.acc) / DT > 15 * 4 && Math.abs(q.acc - p.acc) > 2) r.jerk++;
        // 정지 줄 간격: 서 있는 차와 같은 차로 바로 앞 차(같은 방향) 범퍼 사이
        if (k % 15 === 0 && q.v < 0.1) {
          let best = Infinity, ob = null;
          for (const o of A) {
            if (o === a || o.motion[7] * q.fx + o.motion[8] * q.fz < 0.9) continue;
            const ox = o.motion[4] - q.x, oz = o.motion[6] - q.z, al = ox * q.fx + oz * q.fz, la = Math.abs(ox * q.fz - oz * q.fx);
            if (al > 0 && la < 1.2 && al < best) { best = al; ob = o; }
          }
          if (ob && ob.motion[1] < 0.1) {
            const g = best - (a.len + ob.len) / 2;
            if (g < 12) { r.stopSamples++; if (g < 1) { r.gapTight++; log('TIGHT', name, a.kind, ob.kind, g.toFixed(2)); } if (g > 5) { r.gapWide++; log('WIDE', name, a.kind, ob.kind, g.toFixed(2), a.edge.id, Math.round(a.edge.L - a.motion[0])); } }
          }
        }
      }
    }
    for (const kk of keys) tot[kk] += r[kk];
    const per = v => +(1000 * v / Math.max(1, r.moving)).toFixed(2);
    globalThis.__tnInfo?.();
    console.log('[natural]', name, JSON.stringify({ frames: r.moving, jump: per(r.jump), slip: per(r.slip), spin: per(r.spin), latAcc: per(r.latAcc), accel: per(r.accel), brake: per(r.brake), jerk: per(r.jerk), gapTightPct: +(100 * r.gapTight / Math.max(1, r.stopSamples)).toFixed(1), gapWidePct: +(100 * r.gapWide / Math.max(1, r.stopSamples)).toFixed(1), stopSamples: r.stopSamples }));
  }
  const per = v => +(1000 * v / Math.max(1, tot.moving)).toFixed(2);
  const sum = { framesPerThousand: true, jump: per(tot.jump), slip: per(tot.slip), spin: per(tot.spin), latAcc: per(tot.latAcc), accel: per(tot.accel), brake: per(tot.brake), jerk: per(tot.jerk), gapTightPct: +(100 * tot.gapTight / Math.max(1, tot.stopSamples)).toFixed(1), gapWidePct: +(100 * tot.gapWide / Math.max(1, tot.stopSamples)).toFixed(1) };
  console.log('[natural] total', JSON.stringify(sum));
  // 2026-12-18 기준 (1000 프레임당): 튐 0.15, 미끄러짐 7, 횡가속 4.5 m/s² 초과 7.6, 7 m/s² 넘는 급제동 5.2. 예전 값 0.35, 43, 95, 10.4.
  if (!process.env.TN_SPOTS) {
    assert.ok(sum.jump <= 0.6, `frame jumps ${sum.jump}/1000`);
    assert.ok(sum.slip <= 14, `sideways slip ${sum.slip}/1000`);
    assert.ok(sum.latAcc <= 14, `lateral acceleration over 4.5 m/s2 ${sum.latAcc}/1000`);
    assert.ok(sum.brake <= 9, `hard braking ${sum.brake}/1000`);
    assert.ok(sum.gapTightPct <= 3, `queue gaps under 1 m ${sum.gapTightPct}%`);
  }
  console.log('[PASS] traffic-natural', JSON.stringify(sum));
} finally { globalThis.fetch = origFetch; }
