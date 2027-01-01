// Regional pedestrian crossings at signal junctions (public/npc/npc.js walk graph longCross, crowd wait on the pedestrian light;
// src/traffic/index.js pedLight, pedGo). Real regional scene (worker-built chunks, real ChunkCollider), real traffic and citizen managers,
// no browser (harness of tests/korea-bus-shelters.mjs).
//   node tests/korea-regional-ped-crossings.mjs [lat lon]   (default Seomyeon, Busan; 35.8690 128.5960 for Daegu Dongseong-ro)
//  1. walk graph: crossing links over the wide roads at pedestrian signals within 350 m; every link longer than 18.5 m runs
//     only over crosswalk pad and pavement (mostly pad), outside the Seoul manifest
//  2. Wednesday 18:00, 4 min: citizens cross at the signal junctions; a crossing under a light starts only while that light shows walk
//     for its direction, and on red people stand at the kerb (none moves 0.6 m toward the far side) and some wait
//  3. controlled encounters: wait for clear pavement and a readable invitation before walking together
//  4. a recommended walk to Hongdae: the named citizen's real pin, arrival, memory and body changes
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider, segProj, mkEl, ldJ, svJ, n3, getSh, assetUrl } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack, createTrafficManager } from '../src/traffic/index.js';
import { SIGNAL_PED } from '../src/traffic/signals.js';
import { loadGlbGeometries } from '../src/glb-lite.js';
import { wanted, lifeText } from '../src/traffic/street-life.js';
import { FleetSpecs } from '../src/fleet/specs.js';
import * as Dist from '../src/districts.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const ROOT = process.cwd(), PUB = path.join(ROOT, 'public');
const manifest = JSON.parse(fs.readFileSync(path.join(PUB, 'chunks/manifest.json'), 'utf8')), O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const LAT = +(process.argv[2] || 35.1565), LON = +(process.argv[3] || 129.0590), PLACE = process.argv[2] ? `${LAT}, ${LON}` : 'Seomyeon', X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz, TX = Math.floor(X / CHUNK_SIZE), TZ = Math.floor(Z / CHUNK_SIZE);
// files from public/ for every fetch (relative, ./, or file:// under public)
const fileFetch = async url => {
  const s = String(url).replace(/^file:\/\/.*?\/public\//, '').replace(/^\.?\//, ''), fp = path.join(PUB, s);
  if (s.includes('://') || !fs.existsSync(fp)) return { ok: false, status: 404, json: async () => { throw Error(s); }, arrayBuffer: async () => { throw Error(s); } };
  const b = fs.readFileSync(fp);
  return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b), text: async () => b.toString('utf8') };
};
globalThis.fetch = fileFetch;

// scene: 3x3 regional chunks (korea streamer), worker-built (collider buildings and road surfaces)
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const raws = [];
for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
  assert.ok(!manifest.chunks[`${TX + dx},${TZ + dz}`], 'regional chunk');
  raws.push({ tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw });
}
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = [];
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const r of raws) {
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } });
    assert.equal(last?.type, 'built');
    built.push({ ...r, coll: last.coll, road: last.road });
  }
} finally { delete globalThis.self; globalThis.fetch = fileFetch; }
const coll = new ChunkCollider();
for (const c of built) { coll.setChunk(`${c.tx},${c.tz}`, c.coll); coll.setRoad(`${c.tx},${c.tz}`, c.road); }
const ways = new Map();
for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) === 2 || Math.abs(dz) === 2) { const tx = TX + dx, tz = TZ + dz; ways.set(tx + ',' + tz, decodeChunk((await kr.buildChunk(tx, tz)).raw).roads.map(q => { const pts = []; for (let i = 0; i < q.pts.length; i += 2) pts.push([q.pts[i], q.pts[i + 1]]); return { c: q.c, w: q.w, f: q.flags, o: q.flags >> 1 & 1, bridge: !!(q.flags & 1), pts }; })); }
for (const r of raws) ways.set(r.tx + ',' + r.tz, decodeChunk(r.buf).roads.map(q => { const pts = []; for (let i = 0; i < q.pts.length; i += 2) pts.push([q.pts[i], q.pts[i + 1]]); return { c: q.c, w: q.w, f: q.flags, o: q.flags >> 1 & 1, bridge: !!(q.flags & 1), pts }; }));
let cc = 2;
const streamer = {
  korea: kr, get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { for (let tz = Math.floor((z - r) / CHUNK_SIZE); tz <= Math.floor((z + r) / CHUNK_SIZE); tz++) for (let tx = Math.floor((x - r) / CHUNK_SIZE); tx <= Math.floor((x + r) / CHUNK_SIZE); tx++) yield* ways.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [], hasTerrainAt: () => true,
};

globalThis.__game = { hour: 10, weekday: 3, env: { tod: 'day' } };
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: 0 };
const scene = new THREE.Scene(), env = { tod: 'day' };
// traffic first: with a document it would draw its sign atlas on a canvas
setTrafficMeta(JSON.parse(fs.readFileSync(path.join(PUB, 'data/traffic-meta.json'), 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
const ws = JSON.parse(fs.readFileSync(path.join(PUB, 'data/world-static.json'), 'utf8'));
const tcoll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => 0, kindAt: coll.kindAt.bind(coll), push: () => null };
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll: tcoll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.onTeleport(st.pos);
// browser stubs for the citizen manager (as scripts/bench-npc-traffic.mjs) and its bundle library (src/lazy-entry.js extMod)
const controls = new Map();
const control = selector => controls.get(selector) || controls.set(selector, element()).get(selector);
const element = tag => ({
  style: {}, classList: { toggle() {}, add() {}, remove() {} }, appendChild() {}, before() {},
  querySelector: control, querySelectorAll: () => [], remove() {}, addEventListener() {}, blur() {},
  setAttribute() {}, children: tag === 'nav' ? [element(),element()] : []
});
const startButton = new EventTarget();
globalThis.document = { body: element(), createElement: element, getElementById: id => id === 'start' ? startButton : element(), baseURI: pathToFileURL(PUB).href + '/', activeElement: null };
const events = new EventTarget();
for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent']) globalThis[k] = events[k].bind(events);
globalThis.innerWidth = 1280; globalThis.innerHeight = 720;
for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(globalThis, k, { value: { getItem: () => null, setItem() {} }, configurable: true });
const { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } = THREE;
globalThis.__koopLib = { THREE, Dist, SEOUL_DONGS: Dist.SEOUL_DONGS, assetUrl, segProj, mkEl, ldJ, svJ, n3, getSh, loadGlbGeometries, wanted, lifeText, FleetSpecs, T3: { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } };
const { createNpcManager } = await import('../public/npc/npc.js');
const { farWalkers } = await import('./helpers/far-walkers.mjs');
// a camera for the citizens' out-of-view checks (borrowed people appear only where it does not look)
const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.3, 3000); camera.position.set(st.pos.x, 1.7, st.pos.z); camera.lookAt(st.pos.x, 1.7, st.pos.z - 10); camera.updateMatrixWorld();
const npc = createNpcManager(scene, camera, () => null, manifest, () => 0, () => 0, streamer, coll, st, env, { mode: 'clear' }, () => false, () => {}, farWalkers);
await npc.readyPromise;
// The start screen now defers the drawer module until the entry click.
globalThis.window = globalThis;
startButton.dispatchEvent(new Event('click'));
await import('../public/npc/npc-ui.js');
await new Promise(resolve => setImmediate(resolve));

globalThis.__game.traffic = T;
globalThis.__game.hour = 18;
const { SIGNAL_FLAG } = await import('../src/traffic/index.js');
const step = () => { npc.update(1 / 30, st.pos, env.tod, 'clear'); T.update(1 / 30, st.pos, null, npc); };
const frames = async n => { for (let k = 0; k < n; k++) { step(); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1)); } };
for (let i = 0; i < 10; i++) { await frames(30); await new Promise(r => setTimeout(r, 20)); }
// The centre must already be walkable. The eight neighbours are built in slices,
// so inspect the complete graph during the same timed walk without skipping any steps.
assert.ok(npc.walkNets.some(n => n.tx === TX && n.tz === TZ && n.chs.some(c => c.n0.length || c.n1.length)),
  'the centre has connected pavement after the original 300-frame warmup');
// 2) 4 min of walking: wait on red, cross on green
const S = new Map(), X2 = [];
let redMove = 0, redStand = 0;
for (let k = 0; k < 30 * 240; k++) {
  if (k === 30 * 20) assert.equal(npc.walkNets.length, built.length, 'all nine tiles connected within 30 seconds');
  step(); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1));
  for (const a of npc.crowd || []) {
    let s = S.get(a); if (!s) S.set(a, s = { xg: 0 });
    const tx = a._tx, tz = a._tz, mx = (a.x + tx) / 2, mz = (a.z + tz) / 2;
    if (a.xg) {
      const L = T.pedLight(mx, mz);
      if (!s.xg) Object.assign(s, { xg: 1, k0: k, x: a.x, z: a.z, L });
      if (L && !T.pedGo(mx, mz, tx - a.x, tz - a.z) && !a.ab) { redStand++; const tl = Math.hypot(tx - s.x, tz - s.z) || 1; if (((a.x - s.x) * (tx - s.x) + (a.z - s.z) * (tz - s.z)) / tl > 0.6) redMove++; }
    } else if (s.xg) {
      s.xg = 0;
      const L = T.pedLight(mx, mz);
      X2.push({ L: !!L, go: !L || T.pedGo(mx, mz, tx - a.x, tz - a.z), w: (k - s.k0) / 30, len: Math.hypot(tx - a.x, tz - a.z) });
    }
  }
}
// 1) walk graph at the signal junctions
const E = T.graph.edges.filter(e => e.kr && !e.dead), chs = npc.walkNets.flatMap(n => n.chs), Ls = [];
for (const e of E) { const L = T.pedLight(e.pts[0], e.pts[1]); if (L && !Ls.includes(L) && Math.hypot(L[0] - X, L[1] - Z) < 350) Ls.push(L); }
const endXZ = (c, e) => (e ? [c.p.at(-2), c.p.at(-1)] : [c.p[0], c.p[1]]);
const pad = (x, z) => coll.sidewalkAt(x, z, 2) > -1e8 && !(coll.sidewalkAt(x, z, 1) > -1e8), pave = (x, z) => coll.sidewalkAt(x, z, 1) > -1e8;
let lit = 0, longN = 0;
for (const L of Ls) {
  const R = (L[7] || 12) + 18; let cr = 0;
  for (const c of chs) for (const e of [0, 1]) { const [x, z] = endXZ(c, e); if (Math.hypot(x - L[0], z - L[1]) < R) for (const q of e ? c.n1 : c.n0) if (q[2]) cr++; }
  if (cr) lit++;
}
for (const c of chs) for (const e of [0, 1]) for (const q of e ? c.n1 : c.n0) {
  const [ax, az] = endXZ(c, e), [bx, bz] = endXZ(q[0], q[1]), d = Math.hypot(bx - ax, bz - az);
  if (d <= 18.5) continue;
  longN++;
  assert.ok(q[2] && d <= 36.01, `long link is a crossing within 36 m (${d.toFixed(1)})`);
  assert.ok(!manifest.chunks[`${c.tx},${c.tz}`], 'long crossings only outside Seoul');
  const n = Math.ceil(d / 1.5); let p = 0;
  for (let k = 1; k < n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (pad(x, z)) p++; else assert.ok(pave(x, z), `long crossing over pad or pavement only (${x.toFixed(1)}, ${z.toFixed(1)})`); }
  assert.ok(p >= 0.6 * (n - 1), `long crossing mostly on the pad (${p} of ${n - 1})`);
}
console.log(`[info] ${PLACE}: ${Ls.length} walk signals within 350 m, ${lit} with a crossing link; ${longN / 2} wide crossings (18.5 to 36 m)`);
assert.ok(Ls.length >= 8, `signal junctions found (${Ls.length})`);
assert.ok(longN >= 4 && lit >= Math.max(4, Ls.length * 0.25), `crossing links at the signal junctions (${lit} of ${Ls.length}, wide ${longN / 2})`);
assert.ok(Ls.every(L => L[6] & SIGNAL_FLAG.PED_LIGHT), 'regional signals carry a pedestrian light');
// Give the neighbour a reach that overlaps this junction. Switching off
// only the local walk lamp must not hand the crossing to that neighbour.
// Leave the vehicle phases and the original surveyed flags intact.
{
  const heads = T.getSignalState().heads;
  const local = Ls.find(L => heads.some(h => h.cx === L[0] && h.cz === L[1]));
  assert.ok(local, 'walk lamp on a visible signal head');
  const other = Ls.find(L => L !== local);
  const [x, z] = local, f = local[6], ox = other[0], oz = other[1];
  const fx = local.fx, fl = local.fl;
  try {
    other[0] = x + 3;
    other[1] = z;
    assert.equal(T.pedLight(x, z), local);
    local[6] = f & ~SIGNAL_FLAG.PED_LIGHT;
    const current = T.getSignalState().heads.filter(h => h.cx === x && h.cz === z);
    assert.ok(current.length && current.every(h => h.ped === SIGNAL_PED.BLINK_OFF), 'walk heads are dark');
    assert.deepEqual(current.map(h => h.veh), heads.filter(h => h.cx === x && h.cz === z).map(h => h.veh));
    assert.equal(T.pedLight(x, z), null, 'a vehicle-only signal cannot inherit a walk lamp');
    assert.equal(T.pedLight(x + 3, z), other, 'the next junction still controls its own crossing');
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      assert.ok(T.pedGo(x, z, dx, dz, 0, 1), 'no wait for a nonexistent light');
      assert.equal(T.pedLamp(x, z, dx, dz), 0, 'no phantom light in the pavement');
    }
    local[6] = f;
    local.fx = local.fl = 1;
    assert.equal(T.pedLamp(x, z, 0, 1), 0, 'a daytime flashing beacon has no walk phase');
    assert.ok(T.pedGo(x, z, 0, 1, 0, 1));
  } finally {
    local[6] = f;
    other[0] = ox;
    other[1] = oz;
    if (fx == null) delete local.fx; else local.fx = fx;
    if (fl == null) delete local.fl; else local.fl = fl;
  }
}
console.log('[PASS] 1. crossing links at the signal junctions');
const lx = X2.filter(q => q.L), waited = lx.filter(q => q.w > 1);
console.log(`[info] 4 min at 18:00: ${X2.length} crossings, ${lx.length} under a light (${lx.filter(q => q.len > 18.5).length} wide), ${waited.length} waited for walk (${waited.map(q => q.w.toFixed(1)).join(', ')} s); red standing samples ${redStand}, stepped out ${redMove}`);
assert.ok(lx.length >= 3, `citizens cross at the signal junctions (${lx.length})`);
assert.ok(lx.every(q => q.go), 'a crossing under a light starts only on walk');
assert.ok(waited.length >= 1 && redStand > 0, `people wait for the walk light (${waited.length})`);
// (waiters may shuffle apart at the kerb; none steps over 0.6 m toward the far side on red)
assert.equal(redMove, 0, 'people stand at the kerb on red');
console.log('[PASS] 2. wait on red, cross on green');

// The first Seomyeon crossing projects just above .65, on axis 1 for
// estimated lights. The second is just above the 45 degree boundary on
// axis 0. Only the two walkers and clock are staged on the real chains.
// With this walker alone in the crowd, a passing bus would borrow it as an alighting passenger. Keep buses away.
if (PLACE === 'Seomyeon') for (const b of T.agents) if (b.isBus) { b.active=false; b.off=true; }
if (PLACE === 'Seomyeon') for (const edge of [false,true]) {
  const [ax,az,bx,bz,x,z,tx,tz] = edge
    ? [183238.75017,267287.60232,183232.69609,267281.90735,183238.51274,267287.62655,183232.69609,267281.90735]
    : [183900.1682,267121.066,183905.022,267125.321,183900.33305,267121.36778,183905.022,267125.321];
  const nearEnd=(c,e,x,z)=>{ const [u,v]=endXZ(c,e); return Math.hypot(u-x,v-z)<.01; };
  const from=chs.find(c=>nearEnd(c,edge,ax,az));
  const link=(edge ? from?.n1 : from?.n0)?.find(q=>q[2] && q[1] && nearEnd(q[0],1,bx,bz));
  assert.ok(link,'Seomyeon skew crossing');
  const len=Math.hypot(tx-x,tz-z), dx=(tx-x)/len, dz=(tz-z)/len;
  const mx=(tx+x)/2, mz=(tz+z)/2, light=T.pedLight(mx,mz), initial=T.getSignalState().simTime;
  assert.ok(light && pave(x,z) && pave(x+.78*dx,z+.78*dz));
  const along=Math.abs(dx*light[2]+dz*light[3]);
  assert.ok(light.est && !(light[6]&SIGNAL_FLAG.DIAGONAL) && (edge ? along>Math.SQRT1_2 && along<.709 : along>.65 && along<.652));
  // Axis 0 starts at 0 s and axis 1 at light.s1 (traffic-ext/signal-plan.js).
  const phase0=84.2-light[4], phase1=phase0+(light.s1||21), green=edge ? phase0 : phase1, red=edge ? phase1 : phase0;
  const arch=npc.crowd[0].arch, speed=edge ? 1.65 : 1.4;
  // they come along their own pavement, so that is the way they face
  const e=edge ? from.p.length-2 : 0, q=edge ? e-2 : 2, yaw=Math.atan2(from.p[e]-from.p[q],from.p[e+1]-from.p[q+1]);
  // hs0: bits 13 and up pick who pushes a stroller (walk-style.js pushesStroller, 10% slower); this walker does not
  const gate=(withNeighbour)=>{
    const a={npc:{uuid:'skew',age:32,displayName:'하',districtShort:npc.activeGu},arch,isCrowd:true,
      x,y:coll.roadAt(x,z),z,pts:from.p,ch:from,vi:edge ? from.p.length/2-1 : 0,d:edge ? 1 : -1,ln:.3,activity:'walk',
      spd:speed,spd0:speed,hs:1,hs0:4+(50<<13),hM:1.7,yaw,p:0,c:0x879cac,sw:.23};
    npc.active.length=npc.crowd.length=0;
    npc.crowd.push(a);
    if (withNeighbour) npc.crowd.push({...a,npc:{...a.npc,uuid:'waiting'},ch:null,pts:[x,z,tx,tz],
      x:x+.78*dx,z:z+.78*dz,wt:8});
    T.setSimTime(green);
    step();
    assert.ok(a.xg && a.ch===link[0] && T.pedGo(mx,mz,dx,dz,0,1));
    assert.ok(T.pedGo(mx,mz,dx,dz,.5,1));
    if (edge) assert.ok(!T.pedGo(mx-dz*.015,mz+dx*.015,tx-x+dz*.03,tz-z-dx*.03,0,1),
      'a 3 cm sidestep here would select the red axis');
    return a;
  };
  for (const waiting of [false,true]) {
    const a=gate(waiting);
    let frames=0;
    do {
      const px=a.x, pz=a.z;
      step();
      assert.ok(!a.xg && Math.hypot(a.x-px,a.z-pz)<.08,'no delay on a clear walk signal or teleport');
      if (!frames) assert.ok(Math.hypot(a.x-px,a.z-pz)>.001, "step out on the first green frame");
      if (a._crossWalk) {
        assert.ok(Math.hypot(a._tx-tx,a._tz-tz)<.01);
        assert.ok(T.pedGo((a._tx+a.x)/2,(a._tz+a.z)/2,a._tx-a.x,a._tz-a.z,0,1),
          'passing a neighbour must not select the red axis');
      }
      if (waiting) assert.ok(Math.hypot(a.x-npc.crowd[1].x,a.z-npc.crowd[1].z)>.7,'no pedestrian overlap');
    } while (a._crossWalk && ++frames<160);
    assert.ok(frames>80 && frames<160 && Math.hypot(tx-a.x,tz-a.z)<.4,'reach the opposite pavement');
  }
  // Two slow five-second samples on the approach must not send this
  // distant pedestrian three waypoints ahead upon stepping into the road.
  const queued=gate(false);
  queued._su=10;
  step();
  assert.ok(!queued.xg && queued._crossWalk && Math.hypot(queued.x-x,queued.z-z)<.08,
    'clear the approach stall before releasing the pedestrian');
  // No reservation of a green signal if a pedestrian could not move.
  // Scheduled A* routes carry a fixed midpoint and axis for the same light.
  for (const scheduled of [false,true]) {
    const held=gate(false);
    if (scheduled) {
      held.xg=[mx,mz,tx-x,tz-z];
      held._np={gates:[null,held.xg],ch:from};
      held.pts=[x,z,tx,tz]; held.ln=0; held.vi=1; held.d=1; held._tv=-1;
    }
    held.wt=.04;
    step();
    assert.ok(held.xg && held.x===x && held.z===z,'keep looking until the first actual step');
    T.setSimTime(red);
    assert.equal(T.pedGo(mx,mz,dx,dz,0,1),false,'other axis is red');
    for (let i=0;i<20;i++) {
      step();
      assert.ok(held.xg && held.x===x && held.z===z,'remain at the kerb on red');
    }
    T.setSimTime(green);
    // Walkers held on red react to the green after .4 to 2.6 s (npc.js a._red), so allow 3.3 s
    for(let i=0;i<100 && held.xg;i++) step();
    assert.ok(!held.xg && held._crossWalk,'resume when clear');
  }
  T.setSimTime(initial);
  if (edge) console.log('[PASS] 2b. Both estimated crossing axes, before and after passing a waiting neighbour');
}


// A short, synthetic crossing isolates the greeting from traffic and crowd steering.
// The pedestrian must wait on red, keep walking on green, then wave on the
// pavement once the player turns from looking north to looking east.
const id = 'crossing-neighbour', place = npc.activeGu, journal = npc.social.journal;
const at = Date.now() - 36 * 3600000;
journal.apply({ type:'talk', id, place, at:at-60000 });
journal.apply({ type:'promise', action:'offer', id, place, at });
assert.equal(journal.apply({ type:'promise', action:'agree', id, place, at:at+1 })?.phase, 'agreed');
const walker = {
  npc:{ uuid:id, age:28, displayName:'민', districtShort:place }, arch:npc.crowd[0].arch, isCrowd:true,
  x:X+1, y:0, z:Z, pts:[X+1,Z,X+3,Z,X+8,Z], vi:1, d:1, xg:1, activity:'walk',
  spd:1.2, spd0:1.2, hs:1, hs0:1, hM:1.7, yaw:0, p:0, c:0x879cac, sw:.23,
};
npc.active.length = npc.crowd.length = 0;
npc.crowd.push(walker);
let green = false;
npc.pedGo = () => green;
const walk = n => { for (let k=0; k<n; k++) npc.update(1/60, st.pos, env.tod, 'clear'); };
walk(30);
assert.equal(walker.x, X+1, 'red light');
green = true;
walk(84); // includes the .4 s reaction to the green for hs0 1 (npc.js a._red)
assert.ok(walker.x > X+1.6 && walker._crossWalk, 'green light starts the walk without a greeting pause');
assert.equal(journal.recall(id).promise.wave, 0, 'the daily greeting was not spent in the road');
walk(90);
assert.ok(!walker._crossWalk && walker.x > X+3, 'the pedestrian reached the far pavement');
assert.equal(journal.recall(id).promise.wave,0,'an off-screen pedestrian cannot spend the greeting');
camera.lookAt(X+4,1.7,Z);
camera.updateMatrixWorld();
walk(16);
assert.ok(walker.wv > 0 && journal.recall(id).promise.wave > at, 'the greeting still happens after turning to face the pedestrian');
console.log('[PASS] 3. a promised greeting waits for the far pavement and the player to look');

const storage = new Map();
Object.assign(localStorage, { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) });
// A synthetic strip of pavement isolates the camera and the real NPC update
// from the intersection. Looking away interrupts reading the invitation.
{
  const key = getSh().ui.npc.id[0]+'.mem', uid = 'census:44';
  const bond = () => ldJ(key,{})[uid].bond;
  svJ(key,{[uid]:{bond:{at:Date.now()-61000,last:'askQuiet',trust:6,friends:true,revision:7}}});
  dispatchEvent(new Event('koop:body'));
  const kind = coll.kindAt;
  coll.kindAt = () => 2;
  const resident = npc.citizens.find(n => n.age >= 19 && n.anchors.leisure?.label === '홍대입구');
  const friend = {
    npc:{...resident,uuid:uid,npc_id:44},arch:walker.arch,isCrowd:true,
    x:X+1.5,y:0,z:Z,pts:[X+1.5,Z,X+20,Z],vi:1,d:1,activity:'park_leisure',
    spd:1.2,spd0:1.2,hs:1,hs0:1,hM:1.7,yaw:Math.PI/2,p:0,c:0x879cac,sw:.23,
  };
  npc.active.length = npc.crowd.length = 0;
  npc.crowd.push(friend);
  function look(visible,n) {
    camera.lookAt(X+(visible?4:0),1.7,Z+(visible?0:-4));
    camera.updateMatrixWorld();
    walk(n);
  }
  look(false,16);
  assert.ok(!bond().saidHi && !bond().greeted && !friend.gl);
  look(true,19);
  assert.match(friend.gl,/말없이/);
  assert.ok(!bond().saidHi && !bond().greeted && !friend.strollUntil,'a glimpse is not a decision');
  look(false,15);
  look(true,20);
  assert.ok(!bond().saidHi && !bond().greeted && !friend.strollUntil,'the visible frames must be consecutive');
  friend.bondRevision--;
  look(true,15);
  assert.ok(!bond().saidHi && !bond().greeted && !friend.strollUntil,'an old conversation cannot consume the new offer');
  friend.bondRevision++;
  look(true,32);
  assert.ok(bond().saidHi && !bond().greeted && friend.bondRead && friend.strollUntil > 0 && !bond().walked);
  const nod = friend.nodAt, line = friend.gl;
  for (let i=0;i<250;i++) {
    st.pos.x = friend.x;
    st.pos.z = friend.z+.85;
    walk(1);
  }
  assert.ok(bond().walked && !bond().saidHi && !bond().greeted,'a shared walk earns a new recollection');
  assert.ok(friend.nodAt > nod && friend.gl === line,'a nod keeps the promise of quiet company');
  // Give the player enough time to read a reply. An open drawer cannot
  // hold somebody in traffic or during their commute.
  const stop = friend.x;
  assert.ok(npc.openDrawer(uid));
  walk(240);
  assert.equal(friend.x,stop,'the conversation is still in reach four seconds later');
  friend.activity = 'commute_transit';
  walk(40);
  assert.ok(friend.x > stop+.2);
  const moving = friend.x;
  friend.activity = 'park_leisure';
  friend._crossWalk = true;
  walk(40);
  assert.ok(friend.x > moving+.2);
  friend._crossWalk = false;
  const resumed = friend.x;
  npc.closeDrawer();
  walk(60);
  assert.ok(friend.x > resumed+.2,'resume walking after closing the drawer');
  coll.kindAt = kind;
  st.pos.set(X,0,Z);
  localStorage.removeItem(key);
  dispatchEvent(new Event('koop:body'));
  console.log('[PASS] 3b. a readable invitation, four metres together and a conversation on the pavement');
}

// 4. Probe the same manager at controlled distances from a shared leisure anchor.
// This exercises guidance and arrival, without claiming to test Seoul pathfinding.
const { switchTo } = await import('../public/god/body.js');
const [guide, neighbour] = npc.citizens.filter(n => n.age >= 19 && n.anchors.leisure?.label === '홍대입구');
assert.ok(guide && neighbour && guide.uuid !== neighbour.uuid);
const spot = guide.anchors.leisure;
assert.deepEqual(neighbour.anchors.leisure, spot);
const sx = (spot.lon - O.lon) * O.kx, sz = (O.lat - spot.lat) * O.kz;
const west = m => { st.pos.x = sx - m; st.pos.z = sz; };
const wallet = () => { const { won = 0, xp = 0 } = ldJ('seoulworld.quests.v1', {}); return [won, xp]; };
const visited = n => npc.social.journal.recall(n.uuid)?.outing?.visited;
const start = (n, m) => {
  west(m);
  const pin = npc.startSpot(n);
  assert.equal(pin?.l, spot.label);
  assert.ok(Math.hypot(pin.x - sx, pin.z - sz) < .01, `the pin is at Hongdae from ${m} m away`);
};
const arrive = () => { west(0); walk(1); assert.ok(!npc.ride, 'guidance ends at the pin'); };
start(guide, 1200);
west(660); walk(1);
assert.ok(npc.ride && !visited(guide), 'the old 540 m cutoff cannot complete this walk');
assert.deepEqual(wallet(), [0, 0]);
switchTo('another-walker');
assert.ok(!npc.ride, 'a pending walk belongs to the previous body');
arrive();
assert.deepEqual(wallet(), [0, 0]);
start(guide, 40);
// The traffic manager keeps a bus passenger in walk mode with onGround set.
function passBy(mode, y, grounded, label) {
  st.mode = mode; st.pos.y = y; st.onGround = grounded;
  walk(1);
  assert.ok(npc.ride && !visited(guide), label);
  assert.deepEqual(wallet(), [0, 0], label);
  assert.equal(npc.aff(guide.uuid), 0, label);
}
const beforeFlight = npc.refreshCount;
west(480); passBy('fly', 1250, false, 'aerial approach');
west(0); passBy('fly', 1250, false, 'flying over the destination');
assert.equal(npc.refreshCount, beforeFlight, 'guidance does not rebuild the distant walking crowd');
st.car = { pos: st.pos, speed: 32 };
passBy('drive', 0, true, 'driving past');
st.car.speed = 0;
passBy('drive', 0, true, 'waiting in the car');
delete st.car;
globalThis.__game.traffic = Object.create(T, { riding: { value: { lineNo: '123' } } });
passBy('walk', 1.1, true, 'still on the bus');
globalThis.__game.traffic = T;
passBy('walk', 42, true, 'another floor above');
passBy('walk', -12, true, 'another floor below');
passBy('walk', .1, false, 'not yet landed');
st.pos.y = 0; st.onGround = true;
arrive();
assert.equal(visited(guide), spot.label);
assert.deepEqual(wallet(), [5000, 90]);
const friendship = npc.aff(guide.uuid);
assert.ok(friendship > 0);
start(guide, 0); arrive();
start(guide, 40); arrive();
start(neighbour, 1200); arrive();
assert.equal(visited(neighbour), spot.label, 'each guide remembers the player');
assert.deepEqual(wallet(), [5000, 90], 'neither revisits nor a second guide pay twice');
const recommendation = npc.social.journal.recall(guide.uuid).outing;
npc.social.journal.apply({ type:'outing', action:'walk', id:guide.uuid, at:Date.now(), origin:recommendation.origin });
const pathPin = Dist.SEOUL_HERO_LANDMARKS.find(p => p.name === '연남동 경의선숲길');
const pathTrip = npc.startSpot(guide);
assert.equal(pathTrip?.l, pathPin.name);
st.pos.x = (pathPin.lon - O.lon) * O.kx; st.pos.z = (O.lat - pathPin.lat) * O.kz;
walk(1);
assert.ok(!npc.ride && visited(guide) === pathPin.name, 'the chosen walk ends at the second real pin');
assert.deepEqual(wallet(), [5000, 90], 'a follow-up walk adds a memory without another payment');
switchTo('me');
assert.ok(!visited(guide) && !visited(neighbour));
assert.deepEqual(wallet(), [0, 90], 'cash is per body, experience is shared');
start(guide, 1200); arrive();
assert.deepEqual(wallet(), [5000, 180], 'this body earns its own first visit');
// A previous visit must not lock Directions if this body is merely above,
// below or riding past the same map pin.
const spotButton = control('#ni-spot');
function checkSpot(mode, y, onGround, arrived, label) {
  st.mode = mode; st.pos.y = y; st.onGround = onGround;
  assert.ok(npc.openDrawer(guide.uuid));
  assert.equal(spotButton.disabled, arrived, label);
  assert.match(spotButton.textContent, arrived ? /홍대입구 도착/ : /홍대입구 길안내/, label);
  npc.closeDrawer();
}
checkSpot('walk', 0, true, true, 'already at the pin on foot');
checkSpot('walk', 23, true, false, 'not at the pin upstairs');
checkSpot('walk', -10, true, false, 'not at the pin underground');
checkSpot('fly', 1, false, false, 'not grounded');
checkSpot('drive', 0, true, false, 'still in a car');
globalThis.__game.traffic = Object.create(T, { riding: { value: { lineNo: '123' } } });
checkSpot('walk', 1.1, true, false, 'still on a bus');
globalThis.__game.traffic = T;
checkSpot('walk', 0, true, true, 'back on foot');
switchTo('another-walker');
assert.equal(visited(guide), pathPin.name);
assert.equal(visited(neighbour), spot.label);
assert.equal(npc.aff(guide.uuid), friendship, 'the first friendship survives a body swap');
start(neighbour, 40); arrive();
assert.deepEqual(wallet(), [5000, 180], 'a body swap cannot reset the first visit');
// Leave the neighbourhood with a return conversation pending. Switching
// bodies must close the old drawer, then restore only this body's contact.
st.pos.x = (127.02761 - O.lon) * O.kx; st.pos.z = (O.lat - 37.49798) * O.kz;
walk(1);
const picker = control('#ni-pick');
const listed = n => picker.innerHTML.includes(n.uuid);
assert.ok(npc.openDrawer() && npc.open && listed(neighbour), 'the guide stays reachable away from Hongdae');
switchTo('no-trip');
await new Promise(resolve => setImmediate(resolve));
assert.ok(!npc.open && !visited(neighbour), 'old directions and messages close on a body change');
assert.equal(npc.chatLog(neighbour.uuid).length, 0, 'a pending reply cannot enter the new body');
assert.ok(npc.openDrawer() && !listed(neighbour), 'a new body does not inherit the previous guide');
switchTo('another-walker');
assert.ok(npc.openDrawer() && listed(neighbour), 'the original guide is still reachable after returning');
assert.equal(visited(neighbour), spot.label);
assert.deepEqual(wallet(), [5000, 180]);
switchTo('no-trip');
// A table can sit less than 32 metres from a passenger's workplace.
npc.guestOnly = true;
const balance = wallet();
assert.equal(npc.startRide(guide),null,'no boarding from the indoor directory');
npc.guestOnly = false;
{
  // Use a street actor. A directory name alone cannot board, even at the wheel.
  const from = st.pos.clone(), G = globalThis.__game, { fleet, traffic } = G;
  const passenger = () => ({ ...walker, npc:guide, x:from.x+1, y:from.y, z:from.z,
    ab:0, kdT:0, xg:0, _crossWalk:false, rd:{x:from.x+120,z:from.z,l:'홍대입구'} });
  st.mode = 'drive';
  st.car = {id:'sedan_c',pos:st.pos,speed:4,yaw:0};
  assert.equal(npc.startRide(passenger()),null,'stop before taking a passenger');
  st.car.speed = 0;
  assert.equal(npc.startRide({...guide,uuid:'missing'}),null);
  assert.equal(npc.startRide({...passenger(),x:from.x+15}),null);
  assert.equal(npc.startRide({...passenger(),xg:1}),null);
  assert.equal(npc.startRide({...passenger(),y:from.y+6}),null);
  G.fleet = {isAircraft:true};
  assert.equal(npc.startRide(passenger()),null);
  G.fleet = fleet;
  st.mode = 'walk';
  G.traffic = {riding:true};
  assert.equal(npc.startRide(passenger()),null);
  G.traffic = traffic;
  const near = passenger(); near.rd.x = from.x + 12;
  assert.equal(npc.startRide(near),null,'already inside the arrival radius');
  const a = passenger(), fare = npc.startRide(a);
  assert.ok(fare && !a.ab,'a walk-up offer is not a boarding yet');
  st.mode = 'drive'; walk(1);
  assert.ok(a.ab && npc.ride === fare);
  st.pos.x += 16; walk(35);
  assert.equal(fare.x,from.x+120,'the agreed drop-off does not move with the driver');
  assert.equal(a.x,st.pos.x,'the passenger stays in the car');
  st.mode = 'walk'; st.pos.x = fare.x; walk(1);
  assert.ok(!a.ab && !npc.ride,'alighting before arrival cancels the fare');
  st.mode = 'drive'; st.pos.copy(from);
  const b = passenger(), warp = npc.startRide(b);
  st.tpFrom = [from.x,from.z,0]; st.pos.x = warp.x; walk(1);
  assert.ok(!b.ab && !npc.ride,'no drop-off by teleport');
  assert.deepEqual(wallet(),balance,'no fare has been driven yet');
  st.pos.copy(from);
  const c = passenger();
  assert.ok(npc.startRide(c) && c.ab);
  dispatchEvent(new Event('koop:body'));
  assert.ok(!npc.ride && !c.ab,'the next driver cannot inherit the passenger');
  assert.ok(npc.startRide(passenger()));
}
const taxi = npc.ride;
st.pos.x = taxi.x; st.pos.z = taxi.z;
st.mode = 'walk'; npc.guestOnly = true;
walk(1);
assert.equal(npc.ride,taxi,'the original fare is still in progress indoors');
assert.deepEqual(wallet(),balance,'the room is not a drop-off point');
st.mode = 'drive'; npc.guestOnly = false;
// Same XZ, two road levels. Sadang samples in sadang-overpass.mjs differ by about 9 m.
const ground = st.pos.y;
st.pos.y = ground + 8.9;
walk(2);
assert.equal(npc.ride,taxi,'an overpass above the stop is not a drop-off');
assert.equal(taxi.ag.y,st.pos.y,'the hidden passenger rides at the height of the car');
assert.deepEqual(wallet(),balance);
st.pos.y = ground;
st.car.speed = 24;
walk(1);
assert.equal(npc.ride,taxi,'passing the stop at speed is not a drop-off');
assert.deepEqual(wallet(),balance);
st.car.speed = 0;
walk(1);
assert.ok(!npc.ride && !visited(guide), 'dropping off a passenger does not count as a walk');
assert.deepEqual(wallet(), [8500, 300], 'taxi drop-off still works while driving');
console.log('[PASS] 4. Hongdae directions, repeated arrivals and body-specific friendships');
console.log('=== KOREA REGIONAL PED CROSSINGS TESTS PASSED ===');
process.exit(0);
