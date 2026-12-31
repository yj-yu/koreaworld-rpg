// Reproduce a camera turn with all twelve detailed sedan slots occupied behind the camera.
// The next frame must show the foreground car once, with its own color and signal.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager, turnOf, viaductEdges } from '../src/traffic/index.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const read = name => fs.readFileSync(new URL('../public/' + name, import.meta.url));
const json = name => JSON.parse(read(name));
const fetch0 = globalThis.fetch;
globalThis.fetch = async url => {
  try { return new Response(read(String(url).replace(/^\.?\//, ''))); }
  catch { return new Response('', { status: 404 }); }
};
setTrafficMeta(json('data/traffic-meta.json'));
await loadTrafficPack('models/traffic-pack.fmb');
const manifest = json('chunks/manifest.json');
const x = -2213, z = 9467;
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const camera = new THREE.PerspectiveCamera(60, 16 / 9, .5, 4000);
camera.position.set(x, 2, z);
// Keep the same sedan eligible at noon and at dusk in the controlled bend
// fixture. The live weekend rush curve can retire this slot at 18:00 KST.
globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, camera };
const st = { pos: new THREE.Vector3(x, 0, z), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const scene = new THREE.Scene();
const stream = { ways:[], committedCount:0, roadWaysAround(){ return this.ways; } };
const traffic = createTrafficManager({ scene, manifest, streamer:stream, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: WORLD_STATIC.busLines });
try {
  await traffic.readySignals;
  traffic.onTeleport(st.pos);
  await new Promise(setImmediate);
  for (let i = 0; i < 40; i++) traffic.update(1 / 30, st.pos);
  // The chase camera is behind the player. A passing sedan is inside the
  // image even when the old player-centred cone classifies it as unseen.
  // Reproduce a live vehicle crossing the player's shoulder, not a static mesh.
  const moving = traffic.agents.find(b => b.active && !b.off && !b.isBus && !b.police && b.motion[1] > 3 && b.motion[2] <= 0 && b.edge.L - b.motion[0] > 8);
  const v = moving.motion, origin = [v[4], v[6]], birth = moving.spawnN;
  st.pos.set(v[4] - 3, v[5], v[6]);
  st.camYaw = 0;
  camera.position.set(st.pos.x, v[5] + 2, v[6] + 7);
  camera.lookAt(st.pos);
  camera.updateMatrixWorld();
  scene.onBeforeRender(null, scene, camera);
  moving.blockRecycle = 1;
  traffic.update(1/30, st.pos);
  assert.equal(moving.spawnN, birth);
  assert.equal(moving.blockRecycle, 0, 'released queue clears stale retirement request');
  assert.ok(Math.hypot(v[4] - origin[0], v[6] - origin[1]) < 2, 'no sideways teleport');
  st.pos.set(x, 0, z);
  const a = traffic.agents.find(a => a.kind === 'sedan' && a.active && !a.off);
  const m = a.motion, start = a.spawnN;

  camera.position.set(x, 2, z + 7);
  const point = sign => {
    camera.lookAt(x, 1, z + 7 - sign * 10);
    camera.updateMatrixWorld();
    scene.onBeforeRender(null, scene, camera);
  };
  point(1);
  for (const [dx, dz, reason] of [[4,-1,1],[0,-330,1],[0,-555,0],[0,-45,2]]) {
    m[4] = x + dx; m[5] = 0; m[6] = z + dz; m[2] = 1;
    a.respawn = reason === 1 ? 1 : 0; a.blockRecycle = reason === 2 ? 2 : 0;
    const ndc = new THREE.Vector3(m[4],1,m[6]).project(camera);
    assert.ok(Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1 && Math.abs(ndc.z) < 1);
    traffic.update(1/30, st.pos);
    assert.ok(a.active && a.spawnN === start, 'visible vehicle recycled at ' + [dx,dz]);
  }
  point(-1);
  traffic.update(1/30, st.pos);
  assert.ok(!a.active || a.spawnN !== start, 'retire after camera turns away');
  // View from the southeast corner at Samseong. Two long carriageways
  // reach the 60 to 420 m spawn ring, but both midpoints are outside it.
  globalThis.__game.env.tod = 'sunset';
  globalThis.__game.hour = 18;
  const misses = [];
  const regular = a => !a.isBus && !a.hw && !a.fz && !a.ic && !a.pursuit && !a.police && !a.emg;
  const arrive = (px,pz) => {
    st.pos.set(px,0,pz);
    traffic.onTeleport(st.pos);
    const rows = [];
    for (const a of traffic.agents) if (a.active && regular(a)) {
      const { motion:m, edge:e } = a;
      const d = Math.hypot(m[4]-px,m[6]-pz);
      if (!(d >= 60 && d <= 420)) misses.push([e.id,d]);
      rows.push([e.id,m[4],m[6],a.lane]);
    }
    assert.ok(rows.length > 0);
    return rows;
  };
  const sam = (step = 0) => arrive(7583.729312 + step, 6461.020034 - step);
  const first = sam();
  // The fleet is finite and seeded by position and road id. Require both
  // carriageways to be populated on the SAME arrival near the corner, even
  // when an unrelated map edit renumbers roads and changes the sample.
  const bothWays = () => {
    const through = traffic.agents.filter(a => a.active && regular(a) && !a.edge.ys && a.edge.L > 300 &&
      Math.hypot(a.edge.mx - 7375, a.edge.mz - 6064) < 45 &&
      Math.hypot(a.edge.mx - st.pos.x, a.edge.mz - st.pos.z) > 420);
    return through.some(a => a.motion[8] < -.8) && through.some(a => a.motion[8] > .8);
  };
  function checkCarriageways(withDecks = false) {
    for (const step of [0, -4, 4]) {
      if (step) sam(step);
      if (!bothWays()) continue;
      if (withDecks) {
        const elevated = traffic.agents.filter(a => a.active && regular(a) && a.edge.ys);
        assert.ok(elevated.some(a => a.motion[8] < -.6) && elevated.some(a => a.motion[8] > .6),
          'both expressway directions alongside the surface traffic');
      }
      return;
    }
    assert.fail('both directions of Yeongdong-daero must spawn inside the ring');
  }
  checkCarriageways();
  // Over 1.6 km of road on the Yeouido approach. A coach started
  // 4 m from us despite its road midpoint passing the spawn filter.
  for (const d of [-4,0,4]) {
    const px = -4990 + d, pz = 5520;
    arrive(px,pz);
    const coaches = traffic.agents.filter(a => a.active && a.hw);
    assert.ok(coaches.length, 'express traffic near Yeouido');
    for (const {motion:m} of coaches) assert.ok(Math.abs(m[5]) >= 3.5 ||
      Math.abs(m[4]-px) >= 10 || Math.abs(m[6]-pz) >= 10, 'coach spawned on the player');
  }
  arrive(4377,7606);
  for (const name of ['왕십리','서울대입구','광화문','고속터미널','여의도','잠실']) {
    const p = manifest.places.find(v=>v.kind==='station' && v.name===name);
    assert.ok(p, name);
    arrive(p.x,p.z);
  }
  // Dense short links farther away should not leave long central approaches
  // empty. Sample a few steps along each avenue, without a camera preference.
  for (const [name, px, pz] of [['Namdaemun-ro',348.854,271.564],['Yeongdong-daero',7377,6135]]) {
    let inner = 0, outer = 0, total = 0;
    for (const step of [-4,0,4]) {
      const x = px + step, z = pz - step;
      for (const [,cx,cz] of arrive(x,z)) {
        const d = Math.hypot(cx - x, cz - z);
        if (d < 220) inner++;
        if (d >= 300) outer++;
        total++;
      }
    }
    assert.ok(inner * 4 >= total, name + ' has too few cars on the inner approaches');
    assert.ok(outer * 6 >= total, name + ' lost its distant traffic');
  }
  assert.deepEqual(sam(),first,'a visit elsewhere must not advance the local spawn seed');
  assert.deepEqual(misses,[], 'spawn outside ring after applying lane and stop-line offsets');
  // Retire only off-screen cars and verify their replacements stay off
  // screen too, including the part of the image beyond the player cone.
  st.camYaw = 54.38*Math.PI/180;
  camera.position.set(st.pos.x,99.46,st.pos.z);
  camera.lookAt(st.pos.x-Math.sin(st.camYaw),99.46-.107,st.pos.z-Math.cos(st.camYaw));
  camera.updateMatrixWorld();
  scene.onBeforeRender(null,scene,camera);
  const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const ball = new THREE.Sphere();
  const visible = a => {
    const m = a.motion;
    ball.center.set(m[4],m[5]+1,m[6]); ball.radius = a.len*.5+2;
    return frustum.intersectsSphere(ball);
  };
  let count = 0;
  for (let i=0;i<12;i++) {
    const batch = traffic.agents.filter(a=>a.active && regular(a) && !visible(a)).slice(-3);
    const old = batch.map(a=>a.spawnN);
    for (const a of batch) a.respawn=2;
    traffic.update(1/30,st.pos);
    batch.forEach((a,j)=>{
      if (a.active && old[j]!==a.spawnN) {
        count++;
        assert.ok(!visible(a), 'vehicle recycled into the current shot on edge '+a.edge.id);
      }
    });
  }
  assert.ok(count>0,'did not exercise any off-screen replacement');
  console.log('[PASS] Samseong spawn radius, return and camera-safe recycling');
  // Two real chunks east of Samseong include ramps and the expressway.
  // Their closest decks are ~350 m away. They must not take half the
  // ordinary fleet from the surface streets at the centre of the shot.
  const readChunk = await createRealChunkReader();
  const east = [12,13].flatMap(tz => readChunk(15,tz).roads.filter(e => e.ys && e.c<=4 && e.w>=4.5));
  assert.ok(east.length>0, 'missing Samseong deck roads');
  const signs = cars => cars.map(a=>[a.kind,a.slot,!!a.edge.ys,a.motion[4],a.motion[6],a.lane]);
  const liveCars = () => traffic.agents.filter(a=>a.active && regular(a));
  stream.ways = east; stream.committedCount++;
  sam();
  checkCarriageways(true);
  sam();
  const cars = liveCars(), elevated = cars.filter(a=>a.edge.ys), snapshot = signs(cars);
  // Radius-weighted lane metres give ~12%. Allow a factor of two for finite slots.
  assert.ok(elevated.length>0 && elevated.length<cars.length*.25, 'disproportionate traffic on the distant decks');
  for(const s of [-1,1]) {
    assert.ok(elevated.some(a=>a.motion[8]*s>.6),'both directions on the expressway');
  }
  // First arrival can stream the decks in after the first frame. No
  // visible car may be relocated to fill them and none may pop in.
  stream.ways = []; stream.committedCount++;
  sam();
  traffic.update(1/30,st.pos);
  scene.onBeforeRender(null,scene,camera);
  const seen = new Map(liveCars().map(a=>[a,[a.spawnN,visible(a)]]));
  // The first tile has decks but none within 420 m. Do not consume
  // the chance to seed the closer links arriving in the next tile.
  stream.ways = readChunk(15,11).roads.filter(e=>e.ys);
  assert.ok(stream.ways.length>0,'missing distant deck tile');
  stream.committedCount++;
  traffic.update(1/30,st.pos);
  assert.ok(!liveCars().some(a=>a.edge.ys),'out-of-range decks are not eligible');
  stream.ways = east.map(e=>({...e})); stream.committedCount++;
  traffic.update(1/30,st.pos);
  for(const [a,[n,on]] of seen) if(on) assert.ok(a.active && a.spawnN===n,'visible street car displaced by late tiles');
  for(const a of liveCars()) if(visible(a)) assert.equal(a.spawnN,seen.get(a)?.[0],'car inserted into the shot');
  assert.ok(liveCars().some(a=>a.edge.ys),'decks are reachable after late streaming');
  sam();
  assert.deepEqual(signs(liveCars()),snapshot,'new chunk objects must not reseed cars on the same route');
  assert.deepEqual(misses,[], 'deck or lane offset outside the spawn ring');
  stream.ways = []; stream.committedCount++;
  console.log('[PASS] Samseong deck traffic on cold start, staged loading and return');
  // Streamed one-way decks can be as wide as city carriageways, but
  // they carry heights and no junction node. Exercise both bend checks
  // with controlled bends at the actual lane widths used by the planner.
  st.pos.set(5050,0,1740);
  traffic.onTeleport(st.pos);
  for (const car of traffic.agents) { car.active=false; car.spT=Infinity; }
  for (const [w, dz] of [[12.5,60],[16,-60]]) {
    const deck = (id,p,q) => viaductEdges({pts:[p,q],ys:[9,9],c:1,w,o:1},id)[0];
    const from = deck(-1,[4950,1740],[5050,1740]);
    const to = deck(-2,[5050,1740],[5060,1740+dz]);
    const turn = turnOf(from,to);
    assert.equal(turn,dz>0 ? 2 : 1);
    Object.assign(a,{active:true,edge:from,nf:from,nx:to,turn,lane:1,lo:0,
      respawn:0,blockRecycle:0,n2:null,n2e:null,cv:null,hl:null,sr:false});
    a.motion.set([65,8,0,3,5015,9,1740,1,0,Math.PI/2]);
    for(let t=0;t<6;t++) traffic.update(1/30,st.pos);
    assert.ok(a.active && a.edge===from && a.motion[0]>66 && Number.isFinite(a.motion[5]));
  }
  // Join a real street from a synthetic elevated ramp. The winning road
  // must be checked for height, but roads beyond the join radius never can win.
  {
    const street = traffic.graph.edges.find(e => !e.cf && !e.bridge && !e.ys && e.L > 35 && e.L < 150 &&
      Math.hypot(e.pts[0]-5050,e.pts[1]-1740) < 150);
    const [ex,ez] = street.pts, dx = street.dx0, dz = street.dz0;
    const ramp = viaductEdges({pts:[[ex-80*dx,ez-80*dz],[ex,ez]],ys:[9,1],c:1,w:9,o:1},-7)[0];
    const probes = [];
    stream.deckHeightAt = (x,z,ref) => {
      if (ref===1) probes.push(Math.hypot(x-ex,z-ez));
      return -Infinity;
    };
    Object.assign(a,{active:true,edge:ramp,nf:null,nx:null,turn:0,lane:0,lo:0,respawn:0,
      blockRecycle:0,n2:null,n2e:null,cv:null,hl:null,sr:false});
    a.motion.set([48,8,0,3,ex-32*dx,4,ez-32*dz,dx,dz,Math.atan2(dx,dz)]);
    traffic.update(1/30,st.pos);
    assert.ok(a.nx && a.nx.pts[0]===ex && a.nx.pts[1]===ez,'handoff to the street');
    assert.ok(probes.includes(0) && probes.every(d=>d<15),'height probes limited to eligible links');
    delete stream.deckHeightAt;
  }
  console.log('[PASS] one-way deck bends without a street junction');
  console.log('[PASS] passing sedan, distant traffic and blocked vehicle retained until out of view');
  // Use real deck polylines with zero grade to match this fixture's
  // flat surface roads. Street IDs change as the rest of Seoul grows.
  const flatDeck = (tx,tz,x,z) => {
    const r = readChunk(tx,tz).roads.find(r => r.ys && r.o &&
      Math.hypot(r.pts.at(-1)[0]-x,r.pts.at(-1)[1]-z) < .1);
    assert.ok(r, 'missing deck near '+[x,z]);
    return viaductEdges({...r, ys:r.ys.map(()=>0)})[0];
  };
  const street = (x,z,x2,z2) => {
    const e = traffic.graph.edges.find(e => e.pts[0]===x && e.pts[1]===z && e.pts.at(-2)===x2 && e.pts.at(-1)===z2);
    assert.ok(e, 'missing road from '+[x,z]+' to '+[x2,z2]);
    return e;
  };
  const startOn = (car,edge,lane,state,nx=null,lo=NaN) => {
    Object.assign(car,{active:true,edge,lane,lo,nf:nx && edge,nx,turn:0,_u:false,respawn:0,
      blockRecycle:0,n2:null,n2e:null,cv:null,hl:null,sr:false,swT:0,otE:null,shiftE:null});
    car.motion.set([...state, Math.atan2(state[7],state[8])]);
  };

  // Hangang Bridge. The worker draws a short connector between these
  // endpoints. The graph's 15 m search used to consume it in one frame.
  const from = flatDeck(-4,11,-1721.5,6002.7), out = street(-1710,6010,-1456,6133);
  assert.ok(Math.hypot(from.pts.at(-2)-out.pts[0],from.pts.at(-1)-out.pts[1]) > 13);
  st.pos.set(-1721,0,5980);
  startOn(a,from,2,[from.L-31,14,0,3,-1749,0,5987,from.dx1,from.dz1]);
  const birthRamp = a.spawnN;
  // Another ramp is higher in the sampler but is not this car's road.
  stream.deckHeightAt = x => x < -1728 ? 1.35 : -Infinity;
  let high = 0;
  for (let j=0; j<110; j++) {
    const m = a.motion, x = m[4], z = m[6], tx = m[7], tz = m[8];
    traffic.update(.05,st.pos);
    assert.ok(a.active && a.spawnN===birthRamp && !a.respawn,'exiting car replaced or stranded');
    if (!j) continue;
    const dx = m[4]-x, dz = m[6]-z;
    const error = Math.abs(Math.hypot(dx,dz) - m[1]*.05);
    assert.ok(error < .2, 'unexpected distance across ramp seam (m): '+error);
    assert.ok(dx*tx + dz*tz > .2, 'stopped or reversed entering the street');
    high = Math.max(high,Math.abs(m[5]));
  }
  assert.ok(high < .05, 'jumped to an adjacent ramp');
  assert.ok(a.edge===out && a.motion[0]>12,'car must continue onto the street');

  // On the downhill approach the route is selected 149 m before the
  // fork. Reproduce the sampled 2.86 m drop to the through road.
  const descent = street(5168,2113,4993,1395), straight = street(4993,1395,4988,1377);
  stream.ways = readChunk(10,3).roads.filter(r=>r.ys);
  stream.committedCount++;
  st.pos.set(5050,0,1490);
  traffic.onTeleport(st.pos);
  const clearCars = () => { for (const car of traffic.agents) { car.active=false; car.spT=Infinity; } };
  clearCars();
  stream.deckHeightAt = (x,z) => 28.44 + Math.min(2.86,Math.max(0,z-1395)*.049);
  startOn(a,descent,1,[descent.L-149,14,0,3,5033,31.3,1538,-.25,-.97]);
  traffic.update(.05,st.pos);
  assert.ok(a.nx===straight,'descent selected the reverse slip instead of the straight exit');
  delete stream.deckHeightAt;

  // Noryangjin. The lead car on the surface road waits three seconds.
  // The arriving bus must yield, then use the same exit without recycling.
  clearCars();
  const cross = street(-3801,5716,-3348,5636), join = street(-3348,5636,-3315,5630);
  const ramp = flatDeck(-7,11,-3348.3,5635.5);
  const bus = traffic.agents.find(b=>b.isBus && !b.hw), trip = bus.spawnN;
  st.pos.set(-3348,0,5560);
  startOn(a,cross,0,[447.687,0,3,3,-3361.663,0,5637.214,.964,-.268],join,-2.487);
  startOn(bus,ramp,1,[125.263,7.397,0,3,-3372.64,0,5634.061,.991,.136],join,1.875);
  // 9초에서 13초로 늘림: 버스 발진 가속도를 실제만큼(1.3 m/s², 추정) 낮춰 합류로에 올라서기까지 시간이 더 걸린다.
  for (let j=0; j<260; j++) {
    traffic.update(.05,st.pos);
    const m=bus.motion, n=a.motion;
    if (j < 58) assert.ok(Math.hypot(m[4]-n[4],m[6]-n[6]) > (bus.len+a.len)/2, 'bus clipped the stopped car');
  }
  assert.ok(bus.active && bus.spawnN===trip && bus.edge===join && bus.motion[0]>5 && bus.motion[1]>2,
    'bus failed to leave the merge after the lead car moved');

  // At the same fork a truck turning into the one-way split crosses
  // the inner lane of the opposing ramp. Use the two measured curb
  // samples at its mouth, then the normal width of the carriageway.
  clearCars();
  const taxi = traffic.agents.find(b=>b.kind==='taxi' && b.slot===4);
  const truck = traffic.agents.find(b=>b.kind==='truck' && b.slot===2);
  for (const b of [taxi,truck]) {
    const [,,len,wid] = WORLD_STATIC.fleetSpecs.find(s=>s[0]===b.model);
    Object.assign(b,{len,wid});
  }
  const upper = flatDeck(9,2,4992.6,1395.2);
  const reverse = street(4988,1377,4993,1395), branch = street(4993,1395,5035,1579);
  reverse.cr = reverse.cl = straight.cr = straight.cl = 10;
  branch.cr = 5; branch.cl = 3.5;
  branch.crA = [.5,-1.5,...Array(13).fill(5)];
  branch.clA = [9,11,...Array(13).fill(3.5)];
  st.pos.set(5015,0,1420);
  startOn(taxi,upper,0,[21.142,16.295,0,3,4995.905,0,1418.109,-.298,-.955],straight,-3.667);
  startOn(truck,reverse,2,[8.599,14.383,0,3,4982.272,0,1387.516,.268,.964],branch,8.333);
  let arrived=false;
  // 3.25초에서 6.5초로 늘림: 트럭 발진 가속도 1.3 m/s²(추정)로 양보 뒤 갈림길에 올라서기까지 시간이 더 걸린다.
  for (let j=0; j<130; j++) {
    traffic.update(.05,st.pos);
    const m=taxi.motion, n=truck.motion;
    if (taxi.edge===straight) arrived=true;
    assert.ok(Math.hypot(m[4]-n[4],m[6]-n[6]) > (taxi.len+truck.len)/2, 'truck obstructed the opposing ramp');
  }
  assert.ok(arrived && truck.edge===branch && truck.motion[0]>5, 'both approaches must restart and reach their exits');
  console.log('[PASS] ramp distance, deck height, downhill routing and merging');

  // Below the elevated road the connecting street runs between two
  // circles. Both the local surface and the overhead deck are real.
  const ringLink = street(5056,1660,5044,1604);
  const ringIn = traffic.graph.edges.find(e=>e.ring && e.v===ringLink.v);
  const ringOut = traffic.graph.edges.find(e=>e.ring && e.u===ringLink.v);
  assert.ok(ringIn && ringOut && traffic.graph.nodes[ringLink.u].ring);
  st.pos.set(5050,0,1630);
  traffic.onTeleport(st.pos);
  clearCars();
  const above = viaductEdges({pts:[[5056,1660],[5044,1604]],ys:[7,7],c:1,w:11,o:1})[0];
  stream.deckHeightAt = (x,z,ref,step) => ref+step>=7 ? 7 : -Infinity;
  startOn(a,ringLink,1,[18,8,0,3,5057,0,1641,ringLink.dx0,ringLink.dz0]);
  a._u=true;
  startOn(truck,above,2,[18,8,0,3,5057,7,1641,above.dx0,above.dz0]);
  for (let j=0;j<20;j++) {
    // The adjacent viaduct descends into step-up range while the road
    // under the car is still open. Neither vehicle should swap levels.
    if (j===10) stream.deckHeightAt = () => 2.6;
    traffic.update(.05,st.pos);
    assert.ok(a.edge===ringLink && a.motion[5]===0,'roundabout connector jumped to the parallel viaduct');
    assert.ok(truck.edge===above && truck.motion[5]===7,'upper road lost its own surface');
  }
  delete stream.deckHeightAt;

  // The waiting car must stop clear of the outermost circulating lane.
  clearCars();
  for (const e of [ringLink,ringIn,ringOut]) e.cr=e.cl=e.w*.5+1;
  startOn(a,ringLink,1,[ringLink.L-11,3,0,3,5052,0,1613.5,ringLink.dx1,ringLink.dz1],ringOut,6);
  a.turn=turnOf(ringLink,ringOut);
  startOn(truck,ringIn,3,[ringIn.L-8,5.29,0,3,5037,0,1611,1,0],ringOut,5.86);
  let passed=false;
  for (let j=0;j<160;j++) {
    const m=truck.motion, x=m[4], z=m[6];
    traffic.update(.05,st.pos);
    if (truck.edge===ringIn) {
      assert.ok(ringLink.L-a.motion[0]>=ringOut.w/2+a.len/2,'yielding car stopped inside the ring');
      if (j) assert.ok(Math.hypot(m[4]-x,m[6]-z)<.8,'circulating vehicle skipped a corner');
    }
    if (truck.edge===ringOut) passed=true;
    if (a.edge===ringOut) break;
  }
  assert.ok(passed && a.edge===ringOut && a.motion[1]>1,'approach failed to enter after the ring cleared');

  // Real vehicle plans must use this road as well as the next arc.
  // A pure tangent preference defeats the route-choice spread entirely.
  const arc = traffic.graph.edges.find(e=>e.ring && e.u===ringOut.v);
  const exit = traffic.graph.edges.find(e=>!e.ring && e.u===arc.v);
  assert.ok(exit && exit.L>180 && arc.L>16, 'missing through road');
  const choices = new Set();
  for (const car of traffic.agents.filter(b=>b.kind==='sedan')) {
    clearCars();
    startOn(car,arc,3,[arc.L-16,4,0,3,5057,0,1590,0,-1]);
    traffic.update(.05,st.pos);
    choices.add(car.nx);
  }
  assert.ok(choices.has(exit) && [...choices].some(n=>n?.ring), 'cars always ignore one of the two ways out');
  console.log('[PASS] ground circle below a parallel deck and clear outer lane');

  // Mapo Bridge spans several chunks. Two cars request the same edge
  // while the far bank is missing, then while its collision grid warms.
  clearCars();
  const mapo=street(-3260,3318,-4156,4021);
  assert.ok(mapo.bridge && !mapo.cr);
  st.pos.set(-3330,20,3380);
  for (const [car,d] of [[a,45],[taxi,90]]) {
    startOn(car,mapo,0,[d,8,0,3,-3260+d*mapo.dx0,20,3318+d*mapo.dz0,mapo.dx0,mapo.dz0]);
  }
  let loaded=false, ready=false, deferrals=0, scans=0;
  const farChunk=Math.floor(mapo.pts.at(-2)/500);
  const defer=()=>{ deferrals++; return false; };
  coll.hasRoad=tx=>tx!==farChunk || loaded || defer();
  coll.roadReady=x=>Math.floor(x/500)!==farChunk || ready || defer();
  coll.kindAt=(_x,_z,bridge)=>{ if(bridge) scans++; return 1; };
  for (const stage of ['missing road','cold grid']) {
    deferrals=0;
    traffic.update(1/30,st.pos);
    assert.equal(scans,0,stage+' must not scan even the loaded end');
    assert.equal(deferrals,1,stage+' must defer both cars together');
    assert.equal(mapo.crA,null);
    loaded=true;
  }
  ready=true;
  traffic.update(1/30,st.pos);
  const sections=Math.ceil(mapo.L/15)+1;
  const probes=sections*((mapo.w+20)/.5+1); // 10 m beyond each side, both endpoints included
  assert.equal(mapo.crA.length,sections);
  assert.ok(mapo.crA.every(width=>width===mapo.w/2+1) && mapo.clA.every(width=>width===mapo.w/2+1));
  assert.equal(scans,probes);
  const measured=mapo.crA;
  traffic.update(1/30,st.pos);
  assert.equal(mapo.crA,measured);
  assert.equal(scans,probes);
  console.log('[PASS] Mapo Bridge defers incomplete curb scans and retries once road data is ready');
} finally {
  traffic.dispose();
  globalThis.fetch = fetch0;
  delete globalThis.__game;
}
