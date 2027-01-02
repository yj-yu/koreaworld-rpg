// Real Seoul Traffic Signals & 4-Phase Controller Verification Suite
// Usage: node tests/traffic-signals.mjs

import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { buildRoadSignAtlas, paintRoadTile } from '../src/traffic/road-signs.js';
import { trafficDeck } from '../public/traffic-ext/ramp-traffic.js';
import { fuseSignals, parseSeoulSignals } from '../public/traffic-ext/regional.js';
import { loadTrafficPack as loadFleetTrafficPack } from '../src/fleet/models.js';
import {
  createTrafficManager,
  pickRoadSignIdx,
  signalPhaseState,
  SIGNAL_VEH,
  SIGNAL_PED,
  SIGNAL_FLAG,
} from '../src/traffic/index.js';
import { epsg5186ToWgs84 } from '../scripts/build-seoul-signals.mjs';

// The drawing code stays on the same grid, even when the device stores fewer pixels.
{
  const original = globalThis.document;
  try {
    globalThis.document = {};
    for (const low of [false, true]) {
      const t = buildRoadSignAtlas(low), k = low ? .5 : 1, width = t.image.width / 4, height = t.image.height / 16;
      assert.deepEqual([width, height, t.userData.q.size], [512 * k, 128 * k, 64]);
      const seen = [], ctx = { canvas: { width, height }, setTransform(...t) { seen.push(t); }, fillRect(...r) { seen.push(r); } };
      const value = ['강남대로', 'Gangnam-daero', [1, 2]];
      paintRoadTile(ctx, value, (c, i, ...v) => { assert.equal(c, ctx); seen.push([i, ...v]); });
      paintRoadTile(ctx, null);
      const m = [k, 0, 0, k, 0, 0];
      assert.deepEqual(seen, [m, [0, ...value], m, [0, 0, 512, 128]]);
      t.dispose();
    }
  } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
}

// Give the same mid-block signal coarse, split and reversed centrelines.
// The first vertex inside the search radius can be 12 m short of the stop.
{
  function fuse(xs, flags, edges = [], lights = [], nodes = []) {
    const n = xs.length;
    const parsed = { count:n, xs, zs:Array(n).fill(1), flags, yaws:Array(n).fill(0) };
    const edgeBuckets = new Map([[0,edges.map((_,i) => i)]]);
    assert.equal(fuseSignals(parsed, { lights, edges, nodes, edgeBuckets,
      corridorOffset: () => 0, SIGNAL_FLAG }),n);
    return lights;
  }
  const { PED_LIGHT:ped, DIAGONAL:diag, LEFT_ARROW:arrow } = SIGNAL_FLAG;
  const makeEdge = xs => ({ v:0, el:-1, w:8, L:100, dx1:1, dz1:0,
    pts:xs.flatMap(x => [x,0]), cumLen:xs.map(x => Math.abs(x-xs[0])) });
  for (const xs of [[0,100], [0,40,50,50,60,100], [100,60,50,40,0]]) {
    const e = makeEdge(xs), raised = { ...makeEdge(xs), ys:[3,3] };
    const lights = fuse([52],[ped],[e,raised]);
    assert.deepEqual(e.ms,[[xs[0] ? 48 : 52,0,1]]);
    assert.equal(raised.ms,undefined);
    fuse([52],[ped],[e,raised],lights);
    assert.equal(e.ms.length,1,'refresh must not duplicate the stop');
  }
  // The centre of this road is two traffic buckets from the signal.
  // A bridge, a motorway, a raised ramp and a surveyed deck cross above it.
  const long = { ...makeEdge([0,1100]), L:1100, c:2, mx:550, mz:0 };
  const above = [{...long, c:0}, {...long, bridge:true}, {...long, ys:[7,7]}, {...long, deckLanes:[[]]}];
  const parallel = { ...long, pts:[0,14,1100,14] };
  const graph = { lights:[], edges:[long, ...above, parallel], nodes:[], SIGNAL_FLAG,
    edgeBuckets:new Map([[200006,[0,1,2,3,4,5]]]), corridorOffset:() => 0 };
  fuseSignals({ count:1, xs:[51], zs:[1], flags:[ped], yaws:[0] },graph);
  assert.deepEqual(long.ms,[[51,0,1]]);
  assert.ok(above.every(e => !e.ms));
  assert.equal(parallel.ms,undefined,'strict distance limit on the next street');
  // A signal at the middle of a surface road also lies at the join
  // between two elevated links. It belongs to the surface road alone.
  for (const reverse of [false, true]) {
    const a = { ...makeEdge(reverse ? [200,100] : [0,100]), u:0, v:1, c:0 };
    const b = { ...makeEdge(reverse ? [100,0] : [100,200]), u:1, v:2, c:0 };
    const road = { ...makeEdge([0,100,200]), L:200, u:3, v:4, c:2 };
    const nodes = [[a.pts[0],0,0,[0]], [100,0,0,[1]], [b.pts[2],0,0,[]]];
    fuse([100],[ped],[a,b,road],[],nodes);
    assert.equal(a.el,-1);
    assert.deepEqual(road.ms,[[100,0,1]]);
    // The same join at a surface exit must still accept the signal.
    b.c = 2;
    fuse([100],[ped],[a,b],[],nodes);
    assert.equal(a.el,0);
  }
  // An end guard must not be defeated by adding an earlier vertex.
  for (const x of [12,96]) {
    const e = makeEdge([0,17,89,100]);
    fuse([x],[ped],[e]);
    assert.equal(e.ms,undefined);
  }
  // No new controller is needed. A previously unbound approach still
  // has to obey the signal that was confirmed by the survey.
  const known = () => [52,1,0,1,0,[],0,10,-1];
  const e = makeEdge([0,100]);
  fuse([52],[ped],[e],[known()],[[52,1]]);
  assert.equal(e.el,0);
  assert.equal(e.ea,1);
  assert.equal(e.ms,undefined);
  for (const flags of [[ped|arrow,ped|diag],[ped|diag,ped|arrow]]) {
    const lights = fuse([52,58],flags,[],[known()]);
    assert.equal(lights.length,1);
    assert.equal(lights[0][6],ped|arrow|diag,'preserve both observed movements');
  }
  const estimate = known();
  const lights = fuse([-18,95],[ped,ped],[],[estimate]);
  assert.equal(lights[estimate.dup][0],95,'prefer the nearer survey across the grid boundary');
}

// Seconds at which a lamp turns to this state on an axis. The share of each light differs (signal-plan.js).
const turns = (L, ax, veh) => {
  for (let t = 168.02; t < 280; t += .02) if (signalPhaseState(L, t, ax, {}).veh === veh && signalPhaseState(L, t - .02, ax, {}).veh !== veh) return t;
  assert.fail(`no ${veh} on axis ${ax}`);
};
const trafficMeta = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'));
const worldStatic = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const fmbBytes = fs.readFileSync('public/models/traffic-pack.fmb');
const glbBytes = fs.readFileSync('public/models/seoul-signal.glb');
const sigBytes = fs.readFileSync('public/data/seoul-signals.bin');

// 1) Compact SSIG v1 binary & EPSG:5186 projection verification
{
  const gzBytes = zlib.gzipSync(sigBytes, { level: 9 });
  assert.ok(sigBytes.length < 120 * 1024, `Raw binary too large: ${sigBytes.length}B`);
  assert.ok(gzBytes.length < 45 * 1024, `Gzipped binary too large: ${gzBytes.length}B`);

  const parsed = parseSeoulSignals(sigBytes);
  // 엑셀(서울시) 레코드 뒤에 OSM 신호등으로 빈 교차로를 채운 레코드가 붙는다(헤더 offset 12 = 엑셀 레코드 수).
  const excelN = sigBytes.readUInt32LE(12);
  assert.ok(excelN >= 6500 && parsed.count - excelN >= 1500, `Expected >= 6500 Excel + >= 1500 OSM gap signals, got ${excelN} + ${parsed.count - excelN}`);
  assert.ok(parsed && parsed.count >= 6500, `Expected >= 6500 real Seoul signals, got ${parsed?.count}`);
  let arrows = 0, diags = 0, maj4 = 0;
  for (let i = 0; i < parsed.count; i++) {
    const f = parsed.flags[i];
    if (f & SIGNAL_FLAG.LEFT_ARROW) arrows++;
    if (f & SIGNAL_FLAG.DIAGONAL) diags++;
    if (f & SIGNAL_FLAG.MAJOR_4WAY) maj4++;
    assert.ok(Number.isFinite(parsed.xs[i]) && Number.isFinite(parsed.zs[i]));
    assert.ok(parsed.yaws[i] >= 0 && parsed.yaws[i] < Math.PI + 1e-5);
  }
  assert.ok(arrows >= 5500, `Expected >= 5500 left-arrow intersections, got ${arrows}`);
  assert.ok(diags >= 300, `Expected >= 300 diagonal scramble intersections, got ${diags}`);
  assert.ok(maj4 >= 3500, `Expected >= 3500 major 4-way intersections, got ${maj4}`);

  // Verify EPSG:5186 inverse Transverse Mercator accuracy on Gangnam Severance & City Hall
  const [latGS, lonGS] = epsg5186ToWgs84(204141.97768441201, 543833.01327512495);
  assert.ok(Math.abs(latGS - 37.493944) < 1e-5 && Math.abs(lonGS - 127.046838) < 1e-5, `Gangnam Severance proj mismatch: ${latGS}, ${lonGS}`);
  const [latCH, lonCH] = epsg5186ToWgs84(198178.79, 551832.27);
  assert.ok(Math.abs(latCH - 37.566025) < 1e-5 && Math.abs(lonCH - 126.979386) < 1e-5, `City Hall proj mismatch: ${latCH}, ${lonCH}`);

  // Verify dense real signal coverage around Gangnam Station & Sejong-daero
  const nearCount = (tx, tz, r) => {
    let n = 0;
    for (let i = 0; i < parsed.count; i++) if (Math.hypot(parsed.xs[i] - tx, parsed.zs[i] - tz) <= r) n++;
    return n;
  };
  assert.ok(nearCount(4377, 7606, 600) >= 12, 'Gangnam Station 600m radius must have >= 12 real Drive signals');
  assert.ok(nearCount(-100, -700, 600) >= 12, 'Sejong-daero / Gwanghwamun 600m radius must have >= 12 real Drive signals');
  console.log(`[PASS] 1. SSIG v1 binary: ${parsed.count} real Seoul signals (raw=${(sigBytes.length / 1024).toFixed(1)}KB, gz=${(gzBytes.length / 1024).toFixed(1)}KB, arrow=${arrows}, diag=${diags}, 4way=${maj4})`);
}

// 2) Authentic Korean 4-phase controller verification (Green, 2Hz Ped Blink, Green+LeftArrow, Red+LeftArrow, Yellow, All-Red, Diagonal Scramble)
{
  const L4 = [0, 0, 0, 1, 0, [], SIGNAL_FLAG.LEFT_ARROW | SIGNAL_FLAG.MAJOR_4WAY | SIGNAL_FLAG.PED_LIGHT, 16, 0];
  const ph = (L, t, ax) => ({ ...signalPhaseState(L, t, ax, { veh: 1, ped: 0 }) });

  // Axis 0 straight green + steady ped green; Axis 1 red
  assert.deepEqual(ph(L4, 2.0, 0), { veh: SIGNAL_VEH.GREEN, ped: SIGNAL_PED.GREEN });
  assert.deepEqual(ph(L4, 2.0, 1), { veh: SIGNAL_VEH.RED, ped: SIGNAL_PED.RED });

  // Axis 0 2Hz pedestrian green blink (7.0..10.5s): toggles ON/OFF every 0.25s while vehicle remains green
  assert.deepEqual(ph(L4, 7.00, 0), { veh: SIGNAL_VEH.GREEN, ped: SIGNAL_PED.GREEN });
  assert.deepEqual(ph(L4, 7.25, 0), { veh: SIGNAL_VEH.GREEN, ped: SIGNAL_PED.BLINK_OFF });
  assert.deepEqual(ph(L4, 7.50, 0), { veh: SIGNAL_VEH.GREEN, ped: SIGNAL_PED.GREEN });
  assert.deepEqual(ph(L4, 7.75, 0), { veh: SIGNAL_VEH.GREEN, ped: SIGNAL_PED.BLINK_OFF });

  // Axis 0 Green + Protected Left-Turn Arrow (10.5..14.5s) + Ped Red
  assert.deepEqual(ph(L4, 12.0, 0), { veh: SIGNAL_VEH.GREEN_LEFT, ped: SIGNAL_PED.RED });
  assert.deepEqual(ph(L4, 12.0, 1), { veh: SIGNAL_VEH.RED, ped: SIGNAL_PED.RED });

  // Axis 0 Red + Protected Left-Turn Arrow (14.5..17.0s) + Ped Red
  assert.deepEqual(ph(L4, 15.5, 0), { veh: SIGNAL_VEH.RED_LEFT, ped: SIGNAL_PED.RED });

  // Axis 0 Yellow (17.0..19.5s) + All-Red Clearance (19.5..21.0s)
  assert.deepEqual(ph(L4, 18.0, 0), { veh: SIGNAL_VEH.YELLOW, ped: SIGNAL_PED.RED });
  assert.deepEqual(ph(L4, 20.0, 0), { veh: SIGNAL_VEH.RED, ped: SIGNAL_PED.RED });
  assert.deepEqual(ph(L4, 20.0, 1), { veh: SIGNAL_VEH.RED, ped: SIGNAL_PED.RED });

  // Axis 1 Green + Ped Green (21.0..31.5s) + Left Arrow (31.5..35.5s) + Yellow (38.0..40.5s)
  assert.deepEqual(ph(L4, 23.0, 1), { veh: SIGNAL_VEH.GREEN, ped: SIGNAL_PED.GREEN });
  assert.deepEqual(ph(L4, 23.0, 0), { veh: SIGNAL_VEH.RED, ped: SIGNAL_PED.RED });
  assert.deepEqual(ph(L4, 33.0, 1), { veh: SIGNAL_VEH.GREEN_LEFT, ped: SIGNAL_PED.RED });
  assert.deepEqual(ph(L4, 39.0, 1), { veh: SIGNAL_VEH.YELLOW, ped: SIGNAL_PED.RED });

  // Diagonal scramble intersection (55s cycle, 42..55s all-pedestrian scramble)
  const LDiag = [0, 0, 0, 1, 0, [], SIGNAL_FLAG.LEFT_ARROW | SIGNAL_FLAG.DIAGONAL | SIGNAL_FLAG.MAJOR_4WAY | SIGNAL_FLAG.PED_LIGHT, 18, 0];
  assert.deepEqual(ph(LDiag, 45.0, 0), { veh: SIGNAL_VEH.RED, ped: SIGNAL_PED.GREEN });
  assert.deepEqual(ph(LDiag, 45.0, 1), { veh: SIGNAL_VEH.RED, ped: SIGNAL_PED.GREEN });
  assert.deepEqual(ph(LDiag, 49.50, 0), { veh: SIGNAL_VEH.RED, ped: SIGNAL_PED.GREEN });
  assert.deepEqual(ph(LDiag, 49.75, 0), { veh: SIGNAL_VEH.RED, ped: SIGNAL_PED.BLINK_OFF });
  assert.deepEqual(ph(LDiag, 49.75, 1), { veh: SIGNAL_VEH.RED, ped: SIGNAL_PED.BLINK_OFF });
  assert.deepEqual(ph(LDiag, 54.0, 0), { veh: SIGNAL_VEH.RED, ped: SIGNAL_PED.RED });

  // Non-left-arrow intersection never emits arrow aspects
  const LNoArr = [0, 0, 0, 1, 0, [], SIGNAL_FLAG.MAJOR_4WAY | SIGNAL_FLAG.PED_LIGHT, 12, 0];
  for (let t = 0; t < 42; t += 0.5) {
    for (const ax of [0, 1]) {
      const s = ph(LNoArr, t, ax);
      assert.notEqual(s.veh, SIGNAL_VEH.GREEN_LEFT);
      assert.notEqual(s.veh, SIGNAL_VEH.RED_LEFT);
    }
  }
  console.log('[PASS] 2. 4-phase Korean signal controller: Green, 2Hz Ped Blink, Green+LeftArrow, Red+LeftArrow, Yellow, All-Red & Diagonal Scramble verified');
}

// 3) Live runtime fusion, 6-lens shader, MAX_HEADS=120 (2 DC), 0-intrusion placement, AI braking, and 0 GPU leaks
const origFetch = globalThis.fetch;
let openNames; // the name tiles come late, as on a slow connection
const namesOpen = new Promise(r => { openNames = r; });
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => fmbBytes.buffer.slice(fmbBytes.byteOffset, fmbBytes.byteOffset + fmbBytes.byteLength) };
  if (s.includes('seoul-signal.glb')) return { ok: true, arrayBuffer: async () => glbBytes.buffer.slice(glbBytes.byteOffset, glbBytes.byteOffset + glbBytes.byteLength) };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) };
  if (s.includes('traffic-meta.json')) return { ok: true, json: async () => trafficMeta };
  if (s.includes('data/road-names/')) { if (s.endsWith('.bin')) await namesOpen; return new Response(fs.readFileSync('public/' + s)); }
  return { ok: false, status: 404 };
};

try {
  setTrafficMeta(trafficMeta);
  await loadFleetTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'noon' }, weekday: 3 }; // a Wednesday: weekday traffic density (the weekend curve thins the cars)

  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight();
  scene.add(sun);
  const gangnam = new THREE.Vector3(4377, 0, 7606);
  sun.target.position.copy(gangnam);
  sun.position.copy(gangnam).add(new THREE.Vector3(200, 350, 100));
  sun.shadow.camera.right = 140;
  sun.castShadow = true;
  const st = { pos: gangnam.clone(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  // Mock building obstacle box near Gangnam intersection to confirm 0 building intrusion
  const buildingBoxes = [[4388, 7618, 4398, 7628]];
  const coll = {
    roadAt: () => -Infinity,
    sidewalkAt: () => 0.16,
    push(p, r) {
      for (const [x0, z0, x1, z1] of buildingBoxes) {
        if (p.x >= x0 - r && p.x <= x1 + r && p.z >= z0 - r && p.z <= z1 + r) return { hit: true };
      }
      return null;
    },
  };

  const traffic = createTrafficManager({
    scene,
    manifest,
    heightAt: () => 0,
    coverAt: () => 0,
    coll,
    st,
    busLines: worldStatic.busLines,
  });
  const loadedSignals = await traffic.readySignals;
  const loadedGlb = await traffic.readySignalGlb;
  assert.ok(loadedSignals >= 6500, `Expected >= 6500 fused signals, got ${loadedSignals}`);
  assert.equal(loadedGlb, true, 'Expected seoul-signal.glb loaded');

  // One rider batch is shared by all scooters. The signal draw budget stays at three.
  const ims = {};
  // 차종마다 자료용 IM(그리지 않음, visible false)과 그리는 IM(-lo)이 짝이라, 그려지는 것만 센다
  traffic.root.traverse(o => { if (o.isInstancedMesh && o.visible !== false) ims[o.name] = o; });
  assert.ok(ims['scooter-riders'], 'shared scooter rider batch');
  // Far and standard (low quality) shapes have a batch of their own, lighter than the detailed one. An empty batch is not drawn.
  const far = Object.keys(ims).filter(k => /-(far|std)$/.test(k));
  for (const k of far) {
    const near = ims[k.replace(/-\w+$/, '-lo')] || ims[k.replace(/-\w+$/, '')];
    assert.ok(near && ims[k].geometry.index.count < near.geometry.index.count, `${k} is lighter than its near model`);
    assert.ok(!ims[k].castShadow, `${k} leaves shadows to the shared batch`);
  }
  assert.equal(Object.keys(ims).length - far.length, trafficMeta.agentSpec.length + 1 + 3 + 1, 'one IM per vehicle kind, riders, 3 signal draw calls and the shadow batch');
  // Every vehicle casts from one batch that only the sun's camera draws.
  const hulls = ims['traffic-shadow-hulls'];
  assert.ok(hulls.castShadow && (hulls.layers.mask & 1) === 0, 'the shadow batch stays out of the colour pass');
  assert.ok(hulls.instanceMatrix.count >= 2 * trafficMeta.agentSpec.reduce((n, a) => n + a[3], 0), 'two boxes for every vehicle slot');
  assert.ok(Object.keys(ims).every(k => !/^traffic-.+-lo$/.test(k) || !ims[k].castShadow), 'the shared boxes cast for vehicles and signal posts');
  assert.equal(ims['traffic-light-poles-lo'].instanceMatrix.count, 120, 'MAX_HEADS must be 120');
  assert.equal(ims['traffic-road-signs'].instanceMatrix.count, 168, 'Road signs: 120 heads + 48 intersection-name plates in the same mesh');

  // Verify 64-corridor Seoul road-name catalog & lookup accuracy at major Seoul intersections
  const roadSigns = trafficMeta.roadSigns;
  assert.equal(roadSigns.length, 64, 'Expected exact 64 Seoul arterial road corridors');
  assert.equal(JSON.stringify(roadSigns).includes('\u00b7'), false, 'Zero U+00B7 in roadSigns');
  const roadNameAt = (x, z, yaw) => roadSigns[pickRoadSignIdx(x, z, yaw, roadSigns)][0];
  assert.equal(roadNameAt(-100, -566, Math.PI / 2), '세종대로', 'Gwanghwamun Sejong-daero N-S arm');
  assert.equal(roadNameAt(-100, -1040, 0), '사직로', 'Gwanghwamun Sajik-ro E-W arm');
  assert.equal(roadNameAt(4377, 7611, 0.38), '테헤란로', 'Gangnam Stn E-W arm -> Teheran-ro');
  assert.equal(roadNameAt(4377, 7611, Math.PI / 2 + 0.38), '강남대로', 'Gangnam Stn N-S arm -> Gangnam-daero');
  assert.equal(roadNameAt(635, 322), '명동길', 'Myeongdong center -> Myeongdong-gil');
  assert.equal(roadNameAt(741, 610, 0), '퇴계로', 'Myeongdong Stn -> Toegye-ro');
  assert.equal(roadNameAt(355, 50, Math.PI / 2), '남대문로', 'Namdaemun-ro N-S corridor');
  assert.equal(roadNameAt(-4747, 4982, 0.65), '여의대로', 'Yeouido Stn -> Yeoui-daero');
  assert.equal(roadNameAt(10774, 5903, -0.25), '올림픽로', 'Jamsil Stn -> Olympic-ro');
  assert.equal(roadNameAt(10774, 5903, Math.PI / 2 - 0.25), '송파대로', 'Jamsil Stn -> Songpa-daero');

  // Verify mast-arm mount clearance (zero overlap with vertical pole/gusset x<=0.605 or 4-aspect head x>=2.97)
  // AND right-reading non-mirrored UVs on BOTH front (-Z) and back (+Z) faces
  const signGeo = ims['traffic-road-signs'].geometry;
  signGeo.computeBoundingBox();
  const sb = signGeo.boundingBox;
  assert.ok(sb.min.x > 0.61 && sb.max.x < 2.95, `Road sign X [${sb.min.x.toFixed(3)}, ${sb.max.x.toFixed(3)}] must clear pole/gusset (<=0.605) & signal head (>=2.97)`);
  assert.ok(sb.min.y > 4.90 && sb.max.y < 5.59, `Road sign Y [${sb.min.y.toFixed(3)}, ${sb.max.y.toFixed(3)}] must hang cleanly below mast arm (>=5.598)`);
  // The plate is 4 cm thick (double-faced, estimate), so the generic blade baked into the GLB must be gone from the pole, not sleeved
  assert.ok(sb.min.x < 0.655 && sb.max.x > 2.585 && Math.abs(sb.max.z - 0.02) < 1e-6 && Math.abs(sb.min.z + 0.02) < 1e-6, 'Road sign plate spans the blade and is 4 cm thick');
  const pg = ims['traffic-light-poles-lo'].geometry, pp = pg.attributes.position, pi = pg.index;
  const inPlate = i => Math.abs(pp.getX(i) - 1.62) <= 0.98 && Math.abs(pp.getY(i) - 5.26) <= 0.285 && Math.abs(pp.getZ(i)) <= 0.048;
  assert.ok(pi.count > 0);
  for (let t = 0; t < pi.count; t += 3) assert.ok(!(inPlate(pi.getX(t)) && inPlate(pi.getX(t + 1)) && inPlate(pi.getX(t + 2))), 'no baked blade triangle is left inside the road sign plate');
  const sp = signGeo.attributes.position, sn = signGeo.attributes.normal, su = signGeo.attributes.uv;
  let checkedFront = false, checkedBack = false;
  for (let f = 0; f < sp.count; f += 4) {
    const nz = sn.getZ(f);
    if (Math.abs(nz) < 0.5) continue;
    let u0x = 0, u1x = 0;
    for (let k = f; k < f + 4; k++) {
      if (su.getX(k) === 0) u0x = sp.getX(k);
      if (su.getX(k) === 1) u1x = sp.getX(k);
    }
    if (nz > 0.5) { assert.ok(u0x < u1x, '+Z back face must read left-to-right (x increases with u)'); checkedBack = true; }
    if (nz < -0.5) { assert.ok(u0x > u1x, '-Z front face must read left-to-right (x decreases with u)'); checkedFront = true; }
  }
  assert.ok(checkedFront && checkedBack, 'Both front (-Z) and back (+Z) sign faces verified right-reading');

  // Verify road-sign shader compiles cleanly with aSignCell atlas offset & night glow
  const signShader = {
    uniforms: {},
    vertexShader: '#include <common>\n#include <uv_vertex>\n',
    fragmentShader: '#include <common>\n#include <map_fragment>\n#include <emissivemap_fragment>\n',
  };
  ims['traffic-road-signs'].material.onBeforeCompile(signShader);
  assert.match(signShader.vertexShader, /attribute vec2 aSignCell/, 'signVert must declare InstancedBufferAttribute aSignCell');
  assert.match(signShader.vertexShader, /vMapUv=vec2\(\(aSignCell\.x/, 'signVert must offset vMapUv into 4x16 road-name atlas');
  assert.match(signShader.fragmentShader, /uniform float uNight/, 'signFrag must support uNight retro-reflective glow');

  // Verify shader compiles cleanly with all 6 lens slots + left arrow mask
  const lensShader = {
    uniforms: {},
    vertexShader: '#include <common>\n#include <begin_vertex>\n',
    fragmentShader: '#include <common>\n#include <color_fragment>\n',
  };
  const lamps = traffic.root.getObjectByName('traffic-light-lamps');
  const lenses = ims['traffic-light-lamps-lo'];
  lenses.material.onBeforeCompile(lensShader);
  assert.match(lensShader.vertexShader, /vSC=instanceColor/, 'lensVert must pass full vec3 instanceColor');
  assert.match(lensShader.vertexShader, /vec2\(3\.72,5\.79\)/, 'lensVert must center left-arrow local coords on slot 1 (3rd from left)');
  assert.match(lensShader.fragmentShader, /sl<\.5\?gOn:sl<1\.5\?arOn\*arr:sl<2\.5\?yOn:sl<3\.5\?rOn:sl<4\.5\?pedRed:pedGrn/, 'lensFrag must map Korean L-to-R [RED][YELLOW][<-][GREEN] + PedRed/PedGreen');

  // Verify dense active heads around Gangnam with 0 road & 0 building intrusions + real road-name signs
  // 신호등 배치는 갱신마다 몇 곳씩 나눠 하므로 몇 번 갱신한 뒤 센다.
  for (let k = 0; k < 12; k++) traffic.update(0.3, gangnam, null);
  // 길 중간 횡단보도 신호에 정지 지점, 실제 신호와 겹치는 추정 신호는 숨김, 보행자 NPC 보행등 판정
  const g = traffic.graph, midStops = g.edges.filter(e => e.ms).length, dups = g.lights.filter(L => L.dup >= 0).length;
  assert.ok(g.edges.every(e => !e.ms?.length || !trafficDeck(e)), 'ground crossing on a deck');
  const bound = new Set(g.edges.filter(e => e.el >= 0).map(e => e.el));
  const stops = g.edges.flatMap(e => e.ms || []);
  const ids = new Set(stops.map(stop => stop[1]));
  const unbound = g.lights.filter((l,i) => l.real && !bound.has(i) && !ids.has(i)).length;
  console.log('[info] Mid-block stops',stops.length,'controllers',ids.size,'unbound survey controllers',unbound);
  assert.ok(midStops >= 500, `Expected >= 500 edges with mid-block signal stops, got ${midStops}`);
  assert.ok(dups >= 20, `Expected >= 20 synthetic lights folded into real ones, got ${dups}`);
  const fakeNpc = {};
  traffic.update(0.01, gangnam, null, fakeNpc);
  assert.equal(typeof fakeNpc.pedGo, 'function', 'traffic must hand pedGo to the NPC manager');
  const near = g.lights.find(L => L.real && Math.hypot(L[0] - gangnam.x, L[1] - gangnam.z) < 40);
  assert.ok(near, 'real signal at Gangnam Station');
  const goAt = (t, dx, dz) => { traffic.setSimTime(t - near[4]); return fakeNpc.pedGo(near[0], near[1], dx, dz); };
  const ax0 = [near[2], near[3]], ax1 = [near[3], -near[2]];
  assert.equal(goAt(2, ...ax0), true, 'crossing parallel to axis 0 goes on axis-0 green');
  assert.equal(goAt(2, ...ax1), false, 'crossing parallel to axis 1 waits on axis-0 green');
  assert.equal(goAt(23, ...ax1), true, 'crossing parallel to axis 1 goes on axis-1 green');
  assert.equal(goAt(18, ...ax0), false, 'nobody crosses on yellow');
  assert.equal(fakeNpc.pedGo(gangnam.x + 5000, gangnam.z + 5000, 1, 0), true, 'no signal nearby means free crossing');
  // Until the names of the place are in, a plate is hidden: the nearest of 64 arterials at any distance put 서초대로 in Suyu.
  assert.ok(traffic.getSignalState().heads.every(h => !h.plate && !h.roadKo), 'no guessed road name while the names load');
  assert.equal(await traffic.readyRoadNames, true, 'road name index');
  openNames();
  for (let k = 0; k < 40 && !traffic.getSignalState().heads.some(h => h.plate); k++) { await new Promise(r => setTimeout(r, 25)); for (let i = 0; i < 12; i++) traffic.update(0.3, gangnam, null); }
  const state = traffic.getSignalState();
  assert.ok(state.activeHeads >= 60 && state.activeHeads <= 120, `Expected 60..120 active heads at Gangnam, got ${state.activeHeads}`);
  assert.equal(ims['traffic-road-signs'].count, state.activeHeads, 'Active road sign instances must match activeHeads');
  const gangnamRoads = new Set(state.heads.map(h => h.roadKo));
  assert.ok(gangnamRoads.has('강남대로') && gangnamRoads.has('테헤란로'), `Expected 강남대로 & 테헤란로 at Gangnam, saw ${[...gangnamRoads]}`);
  assert.ok(state.heads.filter(h => h.plate).length > state.heads.length * .8, 'most heads name a road');
  for (const h of state.heads) {
    assert.equal(traffic.graph.clearRoad(h.x, h.z), true, `Signal pole at (${h.x.toFixed(1)}, ${h.z.toFixed(1)}) intrudes into road carriageway`);
    assert.equal(coll.push({ x: h.x, z: h.z }, 0.55), null, `Signal pole at (${h.x.toFixed(1)}, ${h.z.toFixed(1)}) intrudes into building`);
    assert.ok(Math.abs(h.y - 0.16) < 0.01, `Signal pole should sit flush on sidewalk curb y=0.16, got ${h.y}`);
    assert.equal(h.plate, h.roadKo.length > 0 && h.roadEn.length > 0, 'A plate shows exactly where the road has a name in both languages');
  }

  // Verify live instanceColor updates across phases & noon/night TOD
  const col = new THREE.Color();
  const seenVeh = new Set(), seenPed = new Set();
  const heads = traffic.getSignalState().heads.length;
  for (let t = 0; t < 42; t += 0.25) {
    traffic.setSimTime(t);
    for (let i = 0; i < heads; i++) {
      lamps.getColorAt(i, col);
      seenVeh.add(Math.round(col.r * 4) / 4);
      seenPed.add(Math.round(col.g % 2 * 2) / 2); // above that, 2 x seconds left to cross
    }
  }
  // Green with an arrow shows only at the stem of a T junction (signal-plan.js): opposing sides never hold it together.
  assert.ok(seenVeh.has(0) && seenVeh.has(0.5) && seenVeh.has(0.75) && seenVeh.has(1), `Expected green, yellow, red with arrow and red, saw ${[...seenVeh]}`);
  assert.ok(seenPed.has(0) && seenPed.has(0.5) && seenPed.has(1), `Expected all 3 ped states (red/blinkOff/green), saw ${[...seenPed]}`);
  globalThis.__game.env.tod = 'night';
  traffic.setSimTime(2.0);
  lamps.getColorAt(0, col);
  assert.equal(col.b, 1, 'Night TOD must set blue boost channel to 1');

  // Turn through the junction without advancing the cars. Each visible
  // post keeps its own phase and pedestrian countdown as its draw slot moves.
  {
    const poles = ims['traffic-light-poles-lo'], camera = new THREE.PerspectiveCamera(64, 1.6, .1, 750);
    const drawn = new THREE.Matrix4(), source = new THREE.Matrix4(), tint = new THREE.Color();
    camera.position.set(gangnam.x, 1.75, gangnam.z);
    for (const [yaw, time] of [[0, 2], [0, 29], [Math.PI, 3], [1, 11], [3, 15], [0, 2]]) {
      traffic.setSimTime(time);
      camera.lookAt(gangnam.x + Math.sin(yaw) * 50, 6, gangnam.z + Math.cos(yaw) * 50);
      camera.updateMatrixWorld();
      scene.onBeforeRender({}, scene, camera);
      assert.ok(poles.count > 0 && poles.count < heads);
      assert.equal(lenses.count, poles.count, 'submit only the lenses of the selected posts');
      let i = 0;
      for (let j = 0; j < poles.count; j++) {
        poles.getMatrixAt(j, drawn);
        lenses.getMatrixAt(j, source);
        assert.ok(drawn.equals(source));
        while (i < heads) {
          lamps.getMatrixAt(i, source);
          if (drawn.equals(source)) break;
          i++;
        }
        assert.ok(i < heads, 'source signal still present in order');
        lamps.getColorAt(i++, col);
        lenses.getColorAt(j, tint);
        assert.ok(tint.equals(col), 'phase, time left and night boost follow the post');
      }
      const version = lenses.instanceColor.version;
      scene.onBeforeRender({}, scene, camera);
      assert.equal(lenses.instanceColor.version, version, 'no repeat upload on an unchanged view');
    }

    // Park a blue city bus 45 m behind the camera on the first view.
    // The signal heads and the bus should change colour slots as we
    // turn, but the sun must get the very same set of boxes every time.
    const bus = traffic.root.getObjectByName('traffic-blueBus');
    const saved = new THREE.Matrix4(), originalCount = bus.count;
    bus.getMatrixAt(0, saved);
    bus.setMatrixAt(0, new THREE.Matrix4().makeTranslation(gangnam.x, 0, gangnam.z - 45));
    bus.count = Math.max(1, originalCount);
    const samples = [];
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      camera.lookAt(gangnam.x + Math.sin(angle) * 50, 4, gangnam.z + Math.cos(angle) * 50);
      camera.updateMatrixWorld();
      scene.onBeforeRender({}, scene, camera);
      const boxes = hulls.instanceMatrix.array.slice(0, hulls.count * 16);
      samples.push(boxes);
    }
    const hasBus = boxes => boxes.some((v, i) => i % 16 === 14 && Math.abs(v - gangnam.z + 45) < 3 && Math.abs(boxes[i - 2] - gangnam.x) < 2);
    assert.ok(samples[0].length >= 6 * 16, 'room for both the bus and the nearest post');
    assert.ok(samples.every(hasBus), 'a bus behind the viewer still shades the street');
    assert.ok(samples.every(a => a.length === samples[0].length && a.every((v, i) => v === samples[0][i])), 'a turn does not repack the shadow');
    bus.setMatrixAt(0, saved); bus.count = originalCount;

    // Look up from a lower road as the arm tips over the edge. A sphere
    // centred three metres above the foot loses even the visible lens.
    const all = traffic.root.getObjectByName('traffic-light-poles');
    all.getMatrixAt(0, source);
    const fallen = new THREE.Matrix4().makeRotationZ(-1.55).setPosition(0, 8.75, 0);
    all.setMatrixAt(0, fallen);
    lamps.setMatrixAt(0, fallen);
    all.getMatrixAt(0, fallen);
    camera.position.set(0, 0, -1.5);
    camera.lookAt(1, 0, -1.5);
    camera.fov = 2 * Math.atan(.75) * 180 / Math.PI;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const pos = lenses.geometry.attributes.position, tip = new THREE.Vector3();
    let seen = false;
    for (let i = 0; i < pos.count && !seen; i++) {
      tip.fromBufferAttribute(pos, i).applyMatrix4(fallen).project(camera);
      seen = Math.max(Math.abs(tip.x), Math.abs(tip.y), Math.abs(tip.z)) < 1;
    }
    assert.ok(seen, 'the camera sees part of the fallen head');
    scene.onBeforeRender({}, scene, camera);
    lenses.getMatrixAt(0, drawn);
    assert.ok(lenses.count && drawn.equals(fallen), 'fallen head stays with its post');
    all.setMatrixAt(0, source);
    lamps.setMatrixAt(0, source);
  }

  // Verify AI vehicle braking on Red / Yellow / Red+LeftArrow and accelerating on Green / Green+LeftArrow
  // 정지선은 교차로 끝 노드에서 (가장 넓은 팔 반폭 + 횡단보도 7m) 앞(src/traffic/index.js stopRem). 차 중심 기준으로 그 앞 거리에 둔다.
  const { nodes: gN, edges: gE } = traffic.graph;
  const stopRem = e => gN[e.v][3].reduce((r, id) => Math.max(r, gE[id].w * 0.5), e.w * 0.5) + 7;
  const signalEdge = gE.find(e => e.el >= 0 && e.L - stopRem(e) > 45 && traffic.graph.lights[e.el].s1 === 21 && traffic.graph.lights[e.el][6] & SIGNAL_FLAG.LEFT_ARROW);
  assert.ok(signalEdge, 'Expected a signal-controlled road edge');
  const testAgent = traffic.agents.find(a => !a.isBus);
  const SL = signalEdge.L - stopRem(signalEdge) - testAgent.len * 0.5;
  // 다른 차가 같은 간선에 줄 서면(차끼리 겹치지 않으므로) 시험 차가 막힌다. 시험 동안 다른 차는 끈다.
  // off는 매 프레임 밀도로 다시 정해지므로 spT로 다시 나오지 않게 막는다(시험 시각은 앞뒤로 움직인다).
  for (const a of traffic.agents) if (a !== testAgent) { a.off = true; a.active = false; a.spT = Infinity; }
  testAgent.active = true;
  testAgent.edge = signalEdge;
  const L = traffic.graph.lights[signalEdge.el];
  const ax = signalEdge.ea;
  const farPlayer = new THREE.Vector3(signalEdge.mx + 250, 0, signalEdge.mz + 250);

  // Put agent 15m before stop line during solid RED (opposite axis active) -> must brake to complete stop
  traffic.setSimTime(turns(L, 1 - ax, SIGNAL_VEH.GREEN) + 3);
  testAgent.edge = signalEdge;
  testAgent.motion[0] = SL - 15;
  testAgent.motion[1] = 10;
  testAgent.motion[2] = 0;
  testAgent.motion[4] = signalEdge.mx;
  testAgent.motion[6] = signalEdge.mz;
  for (let k = 0; k < 120; k++) traffic.update(0.05, farPlayer, null); // 정지선 15m 앞, 2.5m/s² 안팎으로 부드럽게 선다
  assert.ok(testAgent.motion[1] < 0.25, `AI vehicle must brake to stop on Red, speed=${testAgent.motion[1].toFixed(2)}`);

  // During YELLOW -> must brake to stop before stop line
  traffic.setSimTime(turns(L, ax, SIGNAL_VEH.YELLOW) + .1);
  testAgent.edge = signalEdge;
  testAgent.motion[0] = SL - 14;
  testAgent.motion[1] = 9;
  testAgent.motion[4] = signalEdge.mx;
  testAgent.motion[6] = signalEdge.mz;
  for (let k = 0; k < 120; k++) traffic.update(0.05, farPlayer, null); // 정지선 15m 앞, 2.5m/s² 안팎으로 부드럽게 선다
  assert.ok(testAgent.motion[1] < 0.25, `AI vehicle must brake to stop on Yellow, speed=${testAgent.motion[1].toFixed(2)}`);

  // During RED+LEFT_ARROW (straight traffic stopped) -> must brake
  if (L[6] & SIGNAL_FLAG.LEFT_ARROW) {
    traffic.setSimTime(turns(L, ax, SIGNAL_VEH.RED_LEFT) + .1);
    testAgent.edge = signalEdge;
    testAgent.motion[0] = SL - 13.5;
    testAgent.motion[1] = 9;
    testAgent.motion[4] = signalEdge.mx;
    testAgent.motion[6] = signalEdge.mz;
    for (let k = 0; k < 120; k++) traffic.update(0.05, farPlayer, null); // 정지선 15m 앞, 2.5m/s² 안팎으로 부드럽게 선다
    assert.ok(testAgent.motion[1] < 0.25, `AI vehicle must brake on Red+LeftArrow, speed=${testAgent.motion[1].toFixed(2)}`);
  }

  // During GREEN -> must accelerate smoothly
  traffic.setSimTime(turns(L, ax, SIGNAL_VEH.GREEN) + 1);
  testAgent.edge = signalEdge;
  testAgent.motion[0] = SL - 22;
  testAgent.motion[1] = 0;
  testAgent.motion[4] = signalEdge.mx;
  testAgent.motion[6] = signalEdge.mz;
  // 서 있던 차는 출발 반응 0.5~1.1초 뒤에 움직인다(앞차부터 차례 출발), 그래서 1.8초를 본다.
  // 발진 가속도는 승용차 2.6 m/s²(추정)까지라 1.8초에는 막 움직이기 시작했고(시속 5 km 이상), 3.3초에 시속 14 km를 넘는다.
  for (let k = 0; k < 36; k++) traffic.update(0.05, farPlayer, null);
  assert.ok(testAgent.motion[1] > 1.5, `AI vehicle must start on Green, speed=${testAgent.motion[1].toFixed(2)}`);
  for (let k = 0; k < 30; k++) traffic.update(0.05, farPlayer, null);
  assert.ok(testAgent.motion[1] > 4.0, `AI vehicle must accelerate on Green, speed=${testAgent.motion[1].toFixed(2)} who=${testAgent._who} act=${testAgent.active} e=${testAgent.edge?.id}/${signalEdge.id} s=${testAgent.motion[0].toFixed(1)}/${SL.toFixed(1)} dw=${testAgent.motion[2]}`);

  // 건대입구의 짧은 좌회전 연결로. 앞 범퍼가 정지선에 닿을 때 차는 아직 이전 간선에 있다.
  {
    const incoming = gE.find(e => e.pts[0] === 7659 && e.pts[1] === 2720 && e.pts.at(-2) === 7598);
    const link = gN[incoming.v][3].map(id => gE[id]).find(e => e.pts.at(-2) === 7584 && e.pts.at(-1) === 2689);
    const exit = gE[gN[link.v][3][0]], light = g.lights[link.el];
    const line = incoming.L + link.L - stopRem(link) - testAgent.len / 2;
    assert.ok(line < incoming.L && (light[6] & SIGNAL_FLAG.LEFT_ARROW));
    const viewer = new THREE.Vector3(incoming.mx + 120, 0, incoming.mz + 120);
    Object.assign(testAgent, {edge:incoming, nf:incoming, nx:link, n2e:link, n2:exit, turn:0, lane:0, cv:null});
    testAgent.motion[0] = line - 14;
    testAgent.motion[1] = 8;
    testAgent.motion[4] = incoming.mx;
    testAgent.motion[6] = incoming.mz;
    traffic.setSimTime(turns(light, link.ea, SIGNAL_VEH.RED) + 1);
    for (let k = 0; k < 120; k++) traffic.update(1/30, viewer, null);
    assert.ok(testAgent.edge === incoming && testAgent.motion[0] <= line && testAgent.motion[1] < .3,
      'Konkuk connector must wait at the upstream stop line on red');
    traffic.setSimTime(turns(light, link.ea, SIGNAL_VEH.GREEN_LEFT) + .2);
    for (let k = 0; k < 90; k++) traffic.update(1/30, viewer, null);
    assert.ok(testAgent.edge === link || testAgent.edge === exit, 'Left arrow must release the waiting car');
  }

  // 노량진 적색 우회전. 정지 후에도 교차 방향의 차량 신호가 열려 있으면 양보한다.
  {
    const entry = gE.find(e => e.pts[0] === -3334 && e.pts[1] === 5912 && e.pts.at(-2) === -3308);
    const exit = gE[gN[entry.v][3][0]], light = g.lights[entry.el];
    const viewer = new THREE.Vector3(entry.mx + 120, 0, entry.mz + 120);
    const line = entry.L - stopRem(entry) - testAgent.len / 2;
    const cross = veh => turns(light, 1 - entry.ea, veh);
    Object.assign(testAgent, {edge:entry, nf:entry, nx:exit, n2e:exit, n2:null, turn:2, lane:1, cv:null, rtW:0, rw:0});
    testAgent.motion[0] = line - .4;
    testAgent.motion[1] = 0;
    testAgent.motion[4] = entry.mx;
    testAgent.motion[6] = entry.mz;
    traffic.setSimTime(cross(SIGNAL_VEH.RED));
    for (let k = 0; k < 42; k++) traffic.update(1/30, viewer, null);
    assert.equal(testAgent.motion[1], 0, 'A fresh arrival still owes a stop when cross traffic clears');
    traffic.setSimTime(cross(SIGNAL_VEH.RED_LEFT) + .1);
    for (let k = 0; k < 102; k++) traffic.update(1/30, viewer, null);
    assert.ok(testAgent.motion[0] < line && testAgent.motion[1] === 0, 'Yield to crossing traffic after stopping');
    traffic.setSimTime(cross(SIGNAL_VEH.RED));
    // 44프레임에서 60프레임으로 늘림: 출발 반응 뒤 발진 가속도 2.6 m/s²(추정)로 정지선을 1 m 넘기까지 2초쯤 걸린다.
    for (let k = 0; k < 60; k++) {
      traffic.update(1/30, viewer, null);
      assert.ok(testAgent.motion[1] <= 4.18, 'Creep through a right turn on red');
    }
    assert.ok(testAgent.edge === entry && testAgent.motion[0] > line + 1 && testAgent.motion[1] > 1,
      'A stopped right turn must clear the line without repeated stop and go');
    // Own YELLOW (0.5) must NOT allow right-turn-on-red even though cross-axis is RED, and must reset rtW.
    Object.assign(testAgent, {edge:entry, nf:entry, nx:exit, n2e:exit, n2:null, turn:2, lane:1, cv:null, rtW:2, rw:0});
    testAgent.motion[0] = line - .4;
    testAgent.motion[1] = 0;
    testAgent.motion[4] = entry.mx;
    testAgent.motion[6] = entry.mz;
    traffic.setSimTime(turns(light, entry.ea, SIGNAL_VEH.YELLOW) + .1);
    for (let k = 0; k < 60; k++) traffic.update(1/30, viewer, null);
    assert.ok(testAgent.motion[0] < line && testAgent.motion[1] < 0.1 && testAgent.rtW === 0,
      'Right-turn-on-red must not trigger on own YELLOW phase and must reset rtW');
  }

  // Verify clean dispose() with 0 GPU leaks (geometries, materials, and textures)
  let disposedGeos = 0, disposedMats = 0, disposedTexs = 0;
  const seenGeos = new Set(), seenMats = new Set(), seenTexs = new Set();
  traffic.root.traverse(o => {
    if (o.geometry && !seenGeos.has(o.geometry)) {
      seenGeos.add(o.geometry);
      const orig = o.geometry.dispose.bind(o.geometry);
      o.geometry.dispose = () => { disposedGeos++; orig(); };
    }
    if (o.material && !seenMats.has(o.material)) {
      seenMats.add(o.material);
      const orig = o.material.dispose.bind(o.material);
      o.material.dispose = () => { disposedMats++; orig(); };
      if (o.material.map && !seenTexs.has(o.material.map)) {
        seenTexs.add(o.material.map);
        const origT = o.material.map.dispose.bind(o.material.map);
        o.material.map.dispose = () => { disposedTexs++; origT(); };
      }
    }
  });
  traffic.dispose();
  assert.equal(scene.children.includes(traffic.root), false, 'traffic root removed');
  assert.equal(disposedGeos, seenGeos.size, 'All geometries disposed');
  assert.equal(disposedMats, seenMats.size, 'All materials disposed');
  assert.equal(disposedTexs, seenTexs.size, 'All textures disposed');
  assert.ok(seenTexs.size >= 1, 'Expected road-sign atlas texture tracked and disposed');

  console.log(
    `[PASS] 3. Live fusion & QA: ${state.totalSignals} signals (${state.activeHeads} active heads at Gangnam, 3 DC incl. +1 DC road-name signs), ` +
    `64 Seoul roads verified, 0 road/building intrusions, 5 veh + 3 ped phases + night glow verified, AI red/yellow braking OK, 0 GPU leaks (${disposedGeos} geos, ${disposedMats} mats, ${disposedTexs} texs)`
  );

  // 서울역 동쪽. 정지선을 넘은 뒤 신호 중심의 반경에 들어올 때까지
  // 진입 시각이 매 프레임 초기화되면 먼저 들어온 차가 양보하게 된다.
  {
    const full = { ...manifest };
    // lazy-entry가 붙이는 접근로가 빠지면 서울역 동쪽 교차로에 신호가 배정되지 않는다.
    const tunnels = JSON.parse(fs.readFileSync('public/data/tunnel-roads.json', 'utf8'));
    full.mapRoads = full.mapRoads.concat(tunnels);
    full.mapOW += '0'.repeat(tunnels.length);
    for (const name of ['road-links', 'side-roads', 'turn-links']) {
      const links = JSON.parse(fs.readFileSync('public/data/' + name + '.json', 'utf8'));
      full.mapRoads = full.mapRoads.concat(links.roads);
      full.mapOW += links.ow;
    }
    const city = createTrafficManager({ scene, manifest: full, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: worldStatic.busLines });
    await Promise.all([city.readySignals, city.readySignalGlb]);
    const { nodes: gN, edges: gE, lights } = city.graph;
    const testAgent = city.agents.find(a => !a.isBus);
    for (const a of city.agents) if (a !== testAgent) { a.off = true; a.active = false; a.spT = Infinity; }
    testAgent.active = true;
    const stop = e => e.sr ?? gN[e.v][3].reduce((r, id) => Math.max(r, gE[id].w * .5), e.w * .5) + 7;
    const entry = gE.find(e => e.pts[0] === -454 && e.pts[1] === 1107 && e.pts.at(-2) === -467);
    const exit = gN[entry.v][3].map(id => gE[id]).find(e => e.pts.at(-2) === -482 && e.pts.at(-1) === 1044);
    const light = lights[entry.el], viewer = new THREE.Vector3(entry.mx + 120, 0, entry.mz + 120);
    const line = entry.L - stop(entry) - testAgent.len / 2;
    assert.ok(exit && light && line > 1);
    Object.assign(testAgent, {edge:entry, nf:entry, nx:exit, n2e:exit, n2:null, turn:1, lane:0,
      cv:null, bx:-1, bxE:null, bt:1e9, rtW:0, rw:0});
    testAgent.motion.set([line-.25, 4, 0, 0, entry.mx, 0, entry.mz, entry.dx1, entry.dz1]);
    const arrow = L => (L.na ? SIGNAL_VEH.GREEN_LEFT : SIGNAL_VEH.RED_LEFT);
    city.setSimTime(turns(light, entry.ea, arrow(light)) + .5);
    let first, frames = 0;
    for (let k=0;k<18;k++) {
      city.update(1/30, viewer, null);
      if (testAgent.bx !== entry.el) continue;
      const m = testAgent.motion;
      assert.ok(testAgent.edge === entry && testAgent.bxE === entry && m[0] > line);
      assert.ok(Math.hypot(m[4]-light[0],m[6]-light[1]) > Math.max(26,light[7]+10));
      first ??= testAgent.bt;
      assert.equal(testAgent.bt, first, 'Keep the original priority after crossing a distant stop line');
      frames++;
    }
    assert.ok(frames >= 10 && first < 1e9);

    // 같은 진입로라도 정지선 앞에서 재시작하면 지난 진입 순서는 남지 않는다.
    testAgent.motion[0] = line - 4;
    testAgent.motion[1] = 0;
    city.update(1/30, viewer, null);
    assert.equal(testAgent.bx, -1);
    assert.equal(testAgent.bt, 1e9);

    // 건대입구는 차로 연결선을 포함하면 짧은 연결로보다 앞 간선이 신호를 받는다.
    // 위의 기본 지도 회귀와 동일한 좌회전을 실제 배포 지도에서도 검사한다.
    const incoming = gE.find(e => e.pts[0] === 7659 && e.pts[1] === 2720 && e.pts.at(-2) === 7598);
    const link = gN[incoming.v][3].map(id => gE[id]).find(e => e.pts.at(-2) === 7584 && e.pts.at(-1) === 2689);
    const next = gE[gN[link.v][3][0]], lamp = lights[incoming.el];
    assert.ok(lamp && (lamp[6] & SIGNAL_FLAG.LEFT_ARROW));
    const limit = incoming.L - stop(incoming) - testAgent.len / 2;
    viewer.set(incoming.mx + 120, 0, incoming.mz + 120);
    Object.assign(testAgent, {edge:incoming, nf:incoming, nx:link, n2e:link, n2:next, turn:1, lane:0, cv:null, bx:-1, bxE:null, bt:1e9});
    testAgent.motion.set([limit-14, 8, 0, 0, incoming.mx, 0, incoming.mz, incoming.dx1, incoming.dz1]);
    city.setSimTime(turns(lamp, incoming.ea, lamp.na ? SIGNAL_VEH.RED : SIGNAL_VEH.GREEN) + 1);
    for (let k=0;k<120;k++) city.update(1/30, viewer, null);
    assert.ok(testAgent.edge === incoming && testAgent.motion[0] <= limit && testAgent.motion[1] < .3,
      'The production approach must wait at the left-turn line until its arrow');
    city.setSimTime(turns(lamp, incoming.ea, arrow(lamp)) + .2);
    for (let k=0;k<90;k++) city.update(1/30, viewer, null);
    assert.ok(testAgent.edge === incoming && testAgent.motion[0] > limit, 'Arrow releases before the connector');
    for (let k=0;k<90;k++) city.update(1/30, viewer, null);
    assert.ok(testAgent.edge === link || testAgent.edge === next, 'The left turn must reach the connector');
    city.dispose();
    console.log('[PASS] 4. Full road graph: stable Seoul Station arrival, stop-line reset and Konkuk left arrow');
  }
} finally {
  globalThis.fetch = origFetch;
  delete globalThis.__game;
}
