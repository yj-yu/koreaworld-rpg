import { sampled } from './helpers/coverage.mjs';
// [BLDG-A] V58 cars pulling in to the pumps of regional fuel stations and leaving (public/traffic-ext/lot-gates.js fuel lots, setFuel; the
//   forecourts public/traffic-ext/fuel-stations.js draws: generic white canopy, no brand marks; estimated stations, visits and dwell):
//  1. standing cars: staticSlots(cb) is the slot rule fuel-stations.js update() draws (its car instances, all stations of both files, by day)
//  2. model geometry, every forecourt scale (length 16, 20 m, depth 10, 12, 14 m) and car bits: a car driving the length of each free pump
//     lane (straight, from 1.5 m in at one end to 1.5 m in at the other) touches no canopy pillar, pump island or standing car, and
//     stands inside the slab at its pump
//  3. simulation on a stand-in station (a straight kerb lane 3 m outside the forecourt front): cars come in at the upstream end, fill and
//     leave at the downstream end, more at 08:00 than at 03:00; no arrival appears in view within START_FAR m, no departure vanishes in view
//     within HIDE m before its way ends; movers never overlap a standing car, a parked mover, pillars or islands; with a stand-in car
//     standing in the lane they wait behind it
//  4. runtime: real traffic manager on real tiles (harness of tests/korea-roadworks.mjs, copied) with the real fuel-stations.js module, at
//     regional stations near Dongdaegu and Busan Seomyeon at 08:00: kerb lanes traced from the live graph, cars come and go, every shown
//     actor drawn at its place, no traffic car overlaps a mover on the road, the lot part of every way on the forecourt or its driveway (between the
//     forecourt front and the carriageway, within FUEL_LEAD m of its ends)
// Run: node tests/regional-fuel-traffic.mjs (part 4 in child processes: node tests/regional-fuel-traffic.mjs runtime lat lon)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import * as LG from '../public/traffic-ext/lot-gates.js';
import * as FS from '../public/traffic-ext/fuel-stations.js';
import { poseAt, foot, sat } from '../public/traffic-ext/rest-stops.js';

if (process.argv[2] === 'runtime') { await runtime(+process.argv[3], +process.argv[4]); process.exit(0); }

// 1) the slot rule, against fuel-stations.js update() (THREE = src/three-ns.js, stand-in ground)
{
  const THREE = await import('../src/three-ns.js');
  const files = ['data/fuel-stations.bin', 'data/fuel-osm.bin'];
  let checked = 0, cars = 0;
  for (const url of files) {
    const b = fs.readFileSync('public/' + url), data = FS.decodeFuel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
    globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) });
    globalThis.__game = { streamer: { hasTerrainAt: () => true }, heightAt: () => 0 };
    const scene = new THREE.Scene(), api = FS.createFuelStations({ THREE, scene, assetUrl: p => p, url });
    await new Promise(r => setTimeout(r, 20));
    // 40 stations at a time around sample stations
    for (let i = 0; i < data.n; i += Math.max(1, Math.floor(data.n / 60))) {
      const P = { x: data.s[i * FS.D], z: data.s[i * FS.D + 1] };
      api.update(1, P, 'noon');
      const M = api.mesh, kind = M.geometry.attributes.iKind, m = new THREE.Matrix4(), V = new THREE.Vector3();
      // (standing cars are drawn within 600 m of the player)
      for (const st of api.drawn().filter(st => Math.hypot(st.x - P.x, st.z - P.z) < 590)) {
        const L = LG.fuelLot(st), want = FS.staticSlots(st.cb).map(k => L.M(FS.SLOT[k][0] * st.sd, FS.SLOT[k][1]));
        // the car instances of this station (kind 1 within 12 m)
        const got = [];
        for (let k = 0; k < M.count; k++) { if (kind.getX(k) !== 1) continue; M.getMatrixAt(k, m); V.setFromMatrixPosition(m); if (Math.hypot(V.x - st.x, V.z - st.z) < 12) got.push([V.x, V.z]); }
        assert.equal(got.length, want.length, `${st.key}: standing cars ${got.length} = staticSlots ${want.length}`);
        for (const [x, z] of want) assert.ok(got.some(([a, c]) => Math.hypot(a - x, c - z) < 0.1), `${st.key}: standing car at its slot (float32 instance matrix at world scale)`);
        checked++; cars += got.length;
      }
    }
    api.dispose();
  }
  delete globalThis.__game;
  console.log(`[PASS] 1. staticSlots is the drawn slot rule: ${checked} stations, ${cars} standing cars`);
}

// 2) model geometry (model x scaled by depth sd, z by length sl as the instance matrix does)
const box = (x, z, hx, hz) => [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]];
{
  let lanes = 0;
  for (const sl of [0.8, 1]) for (const sd of [10 / 14, 12 / 14, 1]) for (let cb = 0; cb < 64; cb++) {
    if ((cb & 3) === 3) continue;
    const st = { key: 'g', x: 0, z: 0, yaw: 0, sl, sd, cb, y: 0 }, L = LG.fuelLot(st);
    const obst = [];
    for (const x of [-2, 2]) for (const z of [-4.5, 4.5]) obst.push(box(x * sd, z * sl, 0.225 * sd, 0.225 * sl));
    for (const x of [-2, 2]) obst.push(box(x * sd, 0, 0.5 * sd, 3.2 * sl));
    const stand = FS.staticSlots(cb).map(k => foot([FS.SLOT[k][0] * sd, FS.SLOT[k][1], 0], 0));
    for (const s of L.stalls) {
      lanes++;
      assert.ok(!FS.staticSlots(cb).some(k => Math.abs(FS.SLOT[k][0] * sd - s.mx) < 1), 'a lane with a standing car is not used');
      for (let z = -L.hl + 1.5; z <= L.hl - 1.5; z += 0.5) {
        const F = foot([s.mx, z, 0], 0);
        assert.ok(!obst.some(O => sat(F, O, 0.02)), `sl ${sl} sd ${sd.toFixed(2)} cb ${cb}: lane ${s.mx.toFixed(2)} at z ${z} clear of pillars and islands`);
        assert.ok(!stand.some(O => sat(F, O, 0.02)), `sl ${sl} sd ${sd.toFixed(2)} cb ${cb}: lane ${s.mx.toFixed(2)} clear of standing cars`);
      }
      // the stall inside the slab (14 x 20 m scaled) and its car body clear of the other stalls
      for (const [x, z] of foot([s.mx, s.mz, 0], 0)) assert.ok(Math.abs(x) < 7 * sd && Math.abs(z) < 10 * sl, 'stall on the slab');
      for (const o of L.stalls) if (o !== s) assert.ok(!sat(foot([s.mx, s.mz, 0], 0), foot([o.mx, o.mz, 0], 0), 0.02), 'stalls apart');
    }
  }
  console.log(`[PASS] 2. ${lanes} pump lanes over every scale and car bits: drive clear of pillars, islands and standing cars, stalls on the slab`);
}

// 3) simulation on a stand-in station: a straight kerb lane 3 m outside the front (model x = hd + 3), traffic along +z
function sim(hour, mins, standCar, cb = 0b010101) {
  const st = { key: 'sim:' + cb, x: 1000, z: 2000, yaw: 0.6, sl: 1, sd: 12 / 14, cb, y: 5 };
  const G = LG.createLotGates({ sites: [], lots: [] }), L0 = LG.fuelLot(st), lx = L0.hd + 3;
  const lane = (back, fwd) => { const P = []; for (let c = -back; c <= fwd; c += 5) P.push(L0.M(lx, c)); return P; };
  // the camera across the road, looking at the forecourt
  const [cx, cz] = L0.M(L0.hd + 20, 0), [tx, tz] = L0.M(0, 0), cl = Math.hypot(tx - cx, tz - cz), cam = [cx, cz, (tx - cx) / cl, (tz - cz) / cl];
  const unseen = (x, z) => { const dx = x - cam[0], dz = z - cam[1], d = Math.hypot(dx, dz); return d > 300 || dx * cam[2] + dz * cam[3] < 0.35 * d; }, dist = (x, z) => Math.hypot(x - cam[0], z - cam[1]);
  const [sx, sz] = L0.M(lx, -L0.hl - 30), stand = { x: sx, z: sz, yaw: st.yaw, len: 4.6, wid: 1.85 };
  let now = 0;
  const ctx = { kerbLane: () => lane(140, 140), unseen, dist, pose: () => {}, cars: (x, z, r) => (standCar && now < 180 && Math.hypot(stand.x - x, stand.z - z) < r ? [stand] : []) };
  G.setFuel([st]);
  for (const a of G.want(cam[0], cam[1], now, hour)) a.im = {};
  const Lr = [...G.lots.values()][0], L = Lr.lot, out = { moves: 0, badStart: 0, badEnd: 0, overlap: 0, standHit: 0, obst: 0, parkOff: 0 };
  const obst = [], sd = st.sd, sl = st.sl, W = (a, c) => L.M(a, c);
  for (const x of [-2, 2]) for (const z of [-4.5, 4.5]) obst.push(box(x * sd, z * sl, 0.225 * sd, 0.225 * sl).map(([a, c]) => W(a, c)));
  for (const x of [-2, 2]) obst.push(box(x * sd, 0, 0.5 * sd, 3.2 * sl).map(([a, c]) => W(a, c)));
  const standing = FS.staticSlots(cb).map(k => foot([...W(FS.SLOT[k][0] * sd, FS.SLOT[k][1]), st.yaw], 0));
  const prev = new Map();
  for (let k = 0; k < mins * 600; k++) {
    now += 0.1; G.frame(0.1, now, hour, ctx);
    for (const a of Lr.A) {
      const was = prev.get(a);
      if (a.show && was && !was.show && !unseen(a.x, a.z) && dist(a.x, a.z) < LG.START_FAR) out.badStart++;
      if (!a.show && was?.show && was.st === 'out' && !was.end && !unseen(was.x, was.z) && dist(was.x, was.z) < LG.HIDE) out.badEnd++;
      if (was && was.st !== a.st && (a.st === 'in' || a.st === 'out')) out.moves++;
      if (a.st === 'parked' && a.stall && Math.hypot(a.x - a.stall.x, a.z - a.stall.z) > 0.05) out.parkOff++;
      prev.set(a, { show: a.show, st: a.st, x: a.x, z: a.z, end: a.way ? a.s >= a.L - 0.5 : false });
      if (a.st !== 'in' && a.st !== 'out') continue;
      const F = foot([a.x, a.z, a.yaw], a.j);
      for (const b of Lr.A) if (b !== a && b.show && sat(F, foot([b.x, b.z, b.yaw], b.j), 0.15)) out.overlap++;
      if (standing.some(O => sat(F, O, 0.15))) out.overlap++;
      if (obst.some(O => sat(F, O, 0.05))) out.obst++;
      if (standCar && now < 180 && sat(F, foot([stand.x, stand.z, stand.yaw], 0), 0.15)) out.standHit++;
    }
  }
  return { ...out, lanes: L.stalls.length, stats: { ...G.stats } };
}
{
  // car bits 0b010101: one standing car at slot 1 (model x +3.9): lanes -3.9 and 0 move
  const r8 = sim(8, 30, true), r3 = sim(3, 30, false), r8b = sim(8, 30, false, 0);
  console.log(`[info] 08:00 ${JSON.stringify(r8)}; 03:00 moves ${r3.moves}; no standing cars ${r8b.moves} moves over ${r8b.lanes} lanes`);
  assert.equal(r8.lanes, 2, 'two free pump lanes');
  assert.ok(r8.stats.arrivals >= 4 && r8.stats.parks >= 4 && r8.stats.gone >= 4, 'cars come, fill and leave at 08:00');
  assert.ok(r8.moves > 2 * r3.moves, `more at 08:00 than at 03:00 (${r8.moves} > 2 x ${r3.moves})`);
  for (const r of [r8, r3, r8b]) {
    assert.equal(r.badStart + r.badEnd, 0, 'nothing appears or vanishes in view nearby');
    assert.equal(r.overlap, 0, 'movers overlap no standing car or other mover');
    assert.equal(r.obst, 0, 'movers clear of pillars and islands');
    assert.equal(r.parkOff, 0, 'parked at the pump');
  }
  assert.equal(r8.standHit, 0, 'no mover drives into the standing traffic car');
  assert.ok(r8.stats.held > 0, 'movers wait behind it');
  console.log(`[PASS] 3. stand-in station 30 min: 08:00 ${r8.moves} moves (${r8.stats.arrivals} in, ${r8.stats.parks} filled, ${r8.stats.gone} gone, held ${r8.stats.held}), 03:00 ${r3.moves}, three lanes free ${r8b.moves}; 0 seen appearing or vanishing, 0 overlaps`);
}

// 4) runtime at real stations near Dongdaegu and Busan Seomyeon (first of the nearest candidates whose kerb lanes trace)
{
  const pick = (la, lo, n) => {
    const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin, X = (lo - O.lon) * O.kx, Z = (O.lat - la) * O.kz, out = [];
    for (const f of ['public/data/fuel-stations.bin', 'public/data/fuel-osm.bin']) { const b = fs.readFileSync(f), d = FS.decodeFuel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); for (let i = 0; i < d.n; i++) if (!d.s[i * FS.D + 6]) out.push([Math.hypot(d.s[i * FS.D] - X, d.s[i * FS.D + 1] - Z), d.s[i * FS.D], d.s[i * FS.D + 1]]); }
    return out.sort((a, b) => a[0] - b[0]).slice(0, n).map(([, x, z]) => [O.lat - z / O.kz, O.lon + x / O.kx]);
  };
  const res = [];
  for (const [nm, la, lo] of [['dongdaegu', 35.8796, 128.6286], ['seomyeon', 35.1577, 129.0597]]) {
    let line = null;
    for (const [a, b] of pick(la, lo, 6)) {
      const r = spawnSync(process.execPath, [new URL(import.meta.url).pathname, 'runtime', String(a), String(b)], { encoding: 'utf8', maxBuffer: 1 << 24 });
      if (r.status === 3) { console.log(`[info] ${nm} ${a.toFixed(5)},${b.toFixed(5)}: ${r.stdout.trim().split('\n').at(-1)}`); continue; }
      assert.equal(r.status, 0, r.stdout.slice(-2000) + r.stderr.slice(-2000));
      line = r.stdout.split('\n').find(l => l.startsWith('[result]')).slice(9); break;
    }
    assert.ok(line, `${nm}: a station with traced kerb lanes among the 6 nearest`);
    console.log(`[info] ${nm}: ${line}`); res.push(`${nm} ${line}`);
  }
  console.log(`[PASS] 4. runtime: ${res.join('; ')}`);
  console.log('=== REGIONAL FUEL TRAFFIC TESTS PASSED ===');
}

async function runtime(LAT, LON) {
  const path = await import('node:path'), THREE = await import('three'), T3 = await import('../src/three-ns.js');
  const { CHUNK_SIZE, decodeChunk } = await import('../src/chunk-format.js'), { createKoreaStreamer } = await import('../src/korea-stream.js');
  const { setTrafficMeta } = await import('../src/props/streetlights.js'), { loadTrafficPack } = await import('../src/fleet/models.js'), { createTrafficManager } = await import('../src/traffic/index.js');
  await import('../scripts/lib/world-static.mjs'); await import('../scripts/lib/han-river.mjs');
  globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
  const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
  globalThis.fetch = async url => {
    const s = String(url).replace(/^\.?\//, '').replace(/^file:\/\/.*?\/public\//, ''), fp = path.join(ROOT, 'public', s);
    if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
    return { ok: false, status: 404 };
  };
  const X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
  await kr.readyP;
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
    full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
  }
  const loaded = new Map(); let cc = 1;
  const streamer = {
    get committedCount() { return cc; },
    *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) { const a = loaded.get(tx + ',' + tz); if (a) yield* a; } },
    roadSegsAround: () => [],
  };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
  setTrafficMeta(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')));
  const ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
  await loadTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'noon' }, hour: 8, streamer: { hasTerrainAt: () => true }, heightAt: () => 0 };
  // the real forecourt modules (both station sets), updated around the player as han-water.js does
  const fsc = new T3.Scene(), FA = [FS.createFuelStations({ THREE: T3, scene: fsc, assetUrl: p => p }), FS.createOsmFuelStations({ THREE: T3, scene: fsc, assetUrl: p => p })];
  await new Promise(r => setTimeout(r, 50));
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: 0 };
  for (const a of FA) a.update(1, st.pos, 'noon');
  const S0 = [...FA[0].drawn(), ...FA[1].drawn()].sort((a, b) => Math.hypot(a.x - X, a.z - Z) - Math.hypot(b.x - X, b.z - Z))[0];
  assert.ok(S0 && Math.hypot(S0.x - X, S0.z - Z) < 1, 'the station is drawn');
  const L0 = LG.fuelLot(S0);
  if (!L0.stalls.length) { console.log('[result] no free pump lane'); process.exit(3); }
  // stand across the road, 25 m out from the forecourt front, looking at it
  const [px, pz] = L0.M(L0.hd + 25, 0); st.pos.set(px, 0, pz); st.camYaw = Math.atan2(S0.x - px, S0.z - pz) - Math.PI;
  const scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals;
  T.onTeleport(st.pos);
  for (const k of full.keys()) loaded.set(k, full.get(k)); cc++;
  const M = new THREE.Matrix4(), V = new THREE.Vector3();
  let hit = 0, onRoad = 0, slotOff = 0, outside = 0, lot = null;
  let frames = 0;
  for (let k = 0; k < 360 * 30; k++) {
    frames++;
    T.update(1 / 30, st.pos, null, null);
    if (k % 30 === 29) { for (const a of FA) a.update(1, st.pos, 'noon'); await new Promise(r => setTimeout(r, 1)); }
    const G = T.lotGates; if (!G || k % 3) continue;
    lot ||= [...G.lots.values()].find(Lr => Lr.lot.key === S0.key);
    if (k === 60 * 30 && !lot?.lot.wIn) { console.log('[result] no kerb lane traced (' + (lot ? 'lot there' : 'no lot') + ')'); process.exit(3); }
    if (!lot) continue;
    for (const a of lot.A) {
      if (!a.show || !a.im) continue;
      a.im.getMatrixAt(a.i, M); V.setFromMatrixPosition(M); if (Math.hypot(V.x - a.x, V.z - a.z) > 0.05) slotOff++;
      if (!(a.st === 'in' || a.st === 'out')) continue;
      if (a.n < 0.2) { const dx = a.x - S0.x, dz = a.z - S0.z, mx = dx * L0.fz - dz * L0.fx, mz = dx * L0.fx + dz * L0.fz; if (mx < -L0.hd - 0.5 || mx > L0.hd + 6 || Math.abs(mz) > L0.hl + LG.FUEL_LEAD) outside++; continue; }
      onRoad++;
      const F = foot([a.x, a.z, a.yaw], a.j);
      for (const g of T.agents) if (g.active && g.edge && Math.hypot(g.motion[4] - a.x, g.motion[6] - a.z) < 12 && sat(F, foot([g.motion[4], g.motion[6], Math.atan2(g.motion[7], g.motion[8])], 0), 0.2)) hit++;
    }
    if (sampled && onRoad && k % 30 === 0) {
      const s = T.stats().lotGates;
      if (s.parks >= 1 && s.gone >= 1) break;
    }
  }
  const S = T.stats().lotGates;
  console.log(`[info] ${JSON.stringify(S)}; lanes ${L0.stalls.length}, ${onRoad} mover samples on the road, ${hit} overlapping traffic, ${outside} lot samples off the forecourt, ${slotOff} slots off`);
  assert.ok(lot?.lot.wIn, 'kerb lanes traced');
  assert.ok(S.parks >= 1 && S.gone >= 1, 'cars pull in and leave');
  assert.equal(slotOff, 0, 'every shown actor drawn at its place');
  assert.ok(onRoad > 0, 'observed moving cars on the road');
  assert.equal(hit, 0, 'no traffic car overlaps a mover on the road');
  assert.equal(outside, 0, 'the lot part of every way on the forecourt or its driveway');
  console.log(`[result] ${LAT.toFixed(5)},${LON.toFixed(5)} ${L0.stalls.length} lanes: ${S.arrivals} in, ${S.parks} filled, ${S.departures} out, ${S.gone} gone in ${Math.ceil(frames / 30)} s, ${onRoad} road samples, 0 overlapping traffic`);
}
