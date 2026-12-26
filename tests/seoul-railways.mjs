import { streetTraffic } from '../public/metro/metro-street.js';
// Load the actual Seoul rail tiles without a rooftop-props update, as on phones.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Scene, ShaderLib } from 'three';
import * as THREE from '../src/three-ns.js';
import { createRailways, wangsimniGaps } from '../public/props-ext/railways.js';
import { ROOF } from '../public/props-ext/station-house.js';

const frames = new Map(), timers = new Map(), requests = [];
let id = 0;
Object.assign(globalThis, {
  window: globalThis, document: { baseURI: new URL('../public/', import.meta.url).href },
  fetch: async url => {
    requests.push(url.pathname);
    return { ok: true, json: async () => JSON.parse(fs.readFileSync(url)) };
  },
  setInterval: cb => (timers.set(++id, cb), id), clearInterval: key => timers.delete(key),
  requestAnimationFrame: cb => (frames.set(++id, cb), id), cancelAnimationFrame: key => frames.delete(key),
});
async function settle() {
  await new Promise(resolve => setImmediate(resolve));
  for (let i = 0; frames.size && i < 500; i++) {
    assert.equal(frames.size, 1, 'one rail generation slice per frame');
    for (const [key, cb] of [...frames]) { frames.delete(key); cb(); }
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.equal(frames.size, 0);
}
const pos = { x: -659, z: 1254 };
globalThis.__game = { st: { pos }, mobile: { lowSpecActive: false } };
const scene = new Scene();
function measure() {
  const track = scene.getObjectByName('railways'), wire = scene.getObjectByName('railway-wires'), posts = scene.getObjectByName('railway-masts');
  assert.ok(track?.visible && wire?.visible && posts?.visible);
  assert.equal(scene.children.length, 3);
  const { position, aR } = track.geometry.attributes;
  let south = 0, north = 0, station = 0;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    assert.ok(Number.isFinite(x + y + z));
    if (x < -720 || x > -530) continue;
    if (z > 1407 && z < 1571 && y > 46) station++;
    if (Math.abs(aR.getY(i)) > 2) continue;
    if (z > 1400 && z < 1700) south++;
    if (z > 900 && z < 1100) north++;
  }
  assert.ok(north > 100 && south > 100 && station > 0, JSON.stringify({ north, south, station }));
  return track.geometry.index.count / 3 + posts.count * posts.geometry.attributes.position.count / 3;
}
const rw = createRailways({ THREE }, scene, () => 29);
await settle();
assert.ok(requests.some(p => p.endsWith('/rail/s_-1_0.json')));
const desktop = measure();
__game.mobile.lowSpecActive = true;
const follow = async () => { for (const cb of timers.values()) cb(); await settle(); };
await follow();
const mobile = measure();
// Time of day changes light on the same material and buffer. In particular,
// don't rebuild the rail yard or require a player move for the night pass.
const railMesh = scene.getObjectByName('railways');
const shader = { ...ShaderLib.standard, uniforms: {} };
railMesh.material.onBeforeCompile(shader);
assert.ok(shader.fragmentShader.indexOf('#include <normal_pars_fragment>') < shader.fragmentShader.indexOf('void finishHall('));
assert.match(shader.fragmentShader, /finishHall\(diffuseColor/);
__game.env = { tod: 'night' };
for (const [tod, value] of [['night', 1], ['sunset', .5], ['noon', 0]]) {
  __game.env.tod = tod;
  await follow();
  assert.equal(shader.uniforms.hallNight.value, value);
  assert.equal(scene.getObjectByName('railways'), railMesh);
}
assert.deepEqual(Object.keys(railMesh.geometry.attributes).sort(), ['aR', 'color', 'normal', 'position']);
assert.ok(mobile < desktop);
const old = scene.getObjectByName('railways');
pos.x = 5346; pos.z = 568;
await follow();
assert.ok(requests.some(p => p.endsWith('/rail/s_1_0.json')));
assert.notEqual(scene.getObjectByName('railways'), old);
assert.ok(scene.getObjectByName('railways')?.geometry.index.count);
const gaps = wangsimniGaps(JSON.parse(fs.readFileSync('public/rail/s_1_0.json')));
assert.equal(gaps.length, 3);
const geo = scene.getObjectByName('railways').geometry.attributes;
for (const [, p] of gaps) {
  assert.ok(p.est && !p.kr);
  const [x, z] = p[Math.floor(p.length / 2)];
  let rail = false;
  // Straight track is drawn in pieces of up to 40 m: look for a bed quad whose length spans the point
  const at = i => [geo.position.getX(i), geo.position.getZ(i)], index = scene.getObjectByName('railways').geometry.index;
  for (let t = 0; t < index.count; t += 3) {
    const [a, b, c] = [0, 1, 2].map(k => at(index.getX(t + k)));
    if (Math.abs(geo.aR.getY(index.getX(t))) > 2) continue;
    const side = (p, q) => (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]), s = [side(a, b), side(b, c), side(c, a)];
    if (s.every(v => v >= 0) || s.every(v => v <= 0)) rail = true;
  }
  assert.ok(rail, 'rail beneath the Wangsimni concourse');
}

// Sweep every station house in the Seoul tiles on the low-end path.
let count = 0, roofs = 0;
for (const file of fs.readdirSync('public/rail').filter(n => /^s_.*[.]json$/.test(n))) {
  const tile = JSON.parse(fs.readFileSync('public/rail/' + file));
  for (const [poly, , deck, top] of Object.values(tile.h || {}).flat()) {
    pos.x = poly[0] / 10; pos.z = poly[1] / 10;
    await follow();
    const { position, aR } = scene.getObjectByName('railways').geometry.attributes;
    // Platform roofs in the same list are open sheds: no glazed box at deck
    // height, a lit ceiling above the platform and columns under it.
    if (ROOF.has(poly[0] + ',' + poly[1])) {
      const rail = deck / 10 - 7.8;
      let ceiling = 0, boxed = 0;
      for (let i = 0; i < position.count; i++) {
        if (Math.hypot(position.getX(i) - pos.x, position.getZ(i) - pos.z) > 60) continue;
        const y = position.getY(i) - rail;
        if (aR.getY(i) < -16 && y > 5 && y < 9) ceiling++;
        if (aR.getY(i) >= 64 && Math.abs(position.getY(i) - deck / 10 - 1.2) < .01 && Math.hypot(position.getX(i) - pos.x, position.getZ(i) - pos.z) < .01) boxed++;
      }
      assert.ok(ceiling && !boxed, JSON.stringify({ file, pos, ceiling, boxed }));
      count++; roofs++;
      continue;
    }
    let roof = false, rail = false, soffit = false, glazing = false, fascia = false;
    for (let i = 0; i < position.count; i++) {
      const d = Math.hypot(position.getX(i) - pos.x, position.getZ(i) - pos.z);
      if (d < .01 && Math.abs(position.getY(i) - top / 10) < .01) roof = true;
      if (d < 200 && Math.abs(aR.getY(i)) < 2) rail = true;
      if (d >= .01) continue;
      const v = aR.getY(i);
      if (Math.abs(position.getY(i) - deck / 10) < .01 && v < -16) soffit = true;
      if (v >= 32 && v < 64) fascia = true;
      if (v >= 64) glazing = true;
    }
    assert.ok(roof && rail, JSON.stringify({ file, pos, roof, rail }));
    assert.ok(soffit && fascia && glazing, JSON.stringify({ file, pos, soffit, fascia, glazing }));
    count++;
  }
}
assert.ok(count >= 33);
assert.equal(roofs, ROOF.size);
console.log('[PASS] Low-end station houses and nearby rails', count);
// A train must follow a drawn bridge in either direction, including
// when the coarse terrain sample is much lower than the rail deck.
scene.userData.hanRail=JSON.parse(fs.readFileSync('public/data/han-river.json')).rail;
pos.x=-2225; pos.z=5125;
await follow();
const [a,b]=scene.userData.hanRail[10][2];
const crossing=a.map((x,i)=>(x+b[i])/2);
for(const yaw of [.84,.84+Math.PI]) {
  const pose=rw.trainPose({x:crossing[0],z:crossing[1],kind:2,yaw});
  assert.ok(pose && Math.cos(pose.yaw-yaw)>.98);
  assert.ok(Math.hypot(pose.x-crossing[0],pose.z-crossing[1])<.1);
  assert.ok(Math.abs(pose.y-crossing[2]-1.44)<.1);
}
assert.equal(rw.trainPose({x:0,z:0,kind:1,yaw:0}),undefined);
// Use a fixed service phase on the real deck. Hidden, closed and
// out-of-range trains must not survive a change of scene.
const from={id:'yongsan',x:-1182,z:4061},to={id:'noryangjin',x:-3141,z:5803};
const leg={from,to,line:'1'};
const track={exposed:true,duration:12,sample:()=>({distance:100}),
  at:()=>({x:crossing[0],z:crossing[1],yaw:.84,kind:2})};
const table={platforms:s=>s===from?[{trains:[leg]}]:[],
  // A long service comes in pieces. Each takes over 2 ms here, so one per frame.
  *planSteps(){ for(let i=0;i<3;i++) { const t=performance.now(); while(performance.now()-t<2.2); yield; }
    return {start:0,times:[0],headway:24,tracks:[track]}; }};
let time=15, closed=false;
scene.userData.railNear=rw;
const traffic=streetTraffic(THREE,scene,()=>new THREE.BufferGeometry(),[from,to],table,
  ()=>({id:'1',color:'#0052a4'}),{now:()=>time*1000,sync(){}},()=>closed);
const cars=()=>scene.children.filter(c=>c.name==='metro-street-car' && c.visible);
for(let i=0;i<3;i++) { traffic.update(pos); assert.equal(cars().length,0,'still laying out the tracks'); }
traffic.update(pos);
assert.equal(cars().length,2);
assert.ok(Math.abs(cars()[0].position.distanceTo(cars()[1].position)-16.28)<.01);
traffic.hide();
assert.equal(cars().length,0);
time++; closed=true;
traffic.update(pos);
assert.equal(cars().length,0);
time++; closed=false;
traffic.update(pos);
assert.equal(cars().length,2);
traffic.update({x:0,z:0});
assert.equal(cars().length,0);
traffic.dispose();
assert.ok(!scene.getObjectByName('metro-street-car'));
rw.dispose();
assert.equal(scene.children.length + timers.size + frames.size, 0);

// Dongjak station approach, both line 4 tracks. Keep the piers on the
// same shoulders at both LODs, outside the five east-west traffic lanes.
let dongjakPiers;
for (const [x,low] of [[190,true],[640,true],[190,false],[790,false]]) {
  pos.x=x; pos.z=6864;
  __game.mobile.lowSpecActive=low;
  const tracks=createRailways({ THREE },scene,()=>16.1);
  await settle();
  const piers=tracks.piersNear(190,6864,130);
  assert.equal(piers.length,9);
  for (const [px,pz] of piers) {
    for (const [z,w] of [[6822,12.5],[6854,12.5],[6866.5,12.5],[6901,7.5],[6909,7.5]]) {
      assert.ok(Math.abs(pz-z) > w/2+1.5, `line 4 pier blocks Olympic-daero at ${px},${pz}`);
    }
  }
  if (dongjakPiers) assert.deepEqual(piers,dongjakPiers,'pier relocation on LOD change');
  dongjakPiers=piers;
  tracks.dispose();
}

globalThis.location = { search: '?lowspec=1' };
__game.mobile.lowSpecActive = false;
pos.x = -659; pos.z = 1254;
// Start outside the station's local rail tile. The hall must still meet the
// concourse while the landmark is visible, without drawing the entire railyard.
requests.length = 0;
pos.x = 1700;
const forced = createRailways({ THREE }, scene, () => 29);
await settle();
assert.ok(requests.some(p => p.endsWith('/rail/s_-1_0.json')));
const roof = () => {
  const attr = scene.getObjectByName('railways').geometry.attributes.position;
  let north = 0, south = 0;
  for (let i = 0; i < attr.count; i++) {
    if (Math.abs(attr.getX(i) + 630) > 1 || Math.abs(attr.getY(i) - 51.2) > .01) continue;
    if (Math.abs(attr.getZ(i) - 1444) < .01) north++;
    if (Math.abs(attr.getZ(i) - 1567) < .01) south++;
  }
  assert.ok(north && south, 'station skylight from north to south');
};
roof();
pos.x = -659;
await follow();
roof();
assert.equal(measure(), mobile);
forced.dispose();
console.log('[PASS] Seoul Station rails and elevated station house, mobile, teleport, disposal', { desktop, mobile });
