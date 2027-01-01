// The steel bollards of a crossing and the bicycles of a public bike station (public/carjack/street-posts.js, carjack.js,
// public/traffic-ext/road-impacts.js). Both were air: whoever walked went through a bollard and stood in the frames of the docked
// bicycles (11 trials of 12 within 2 cm of a frame), and a car drove over the bollards onto the pavement and through the bicycles
// with no speed lost. Now a walker, the people of the street and the sky suit go round them, a car is stopped by a bollard up to
// the energy it takes to break one (the estimate a hydrant has) and by the bicycles at any speed.
// In the same lists: a tree trunk is told by its slot (every zelkova, cherry and pine was air for whoever walked or flew when the list
// first looked at its pool after the detailed tree had taken its place), the numbers on apartment end walls are no posts, and the
// walls of a subway entrance stop a car as they stop a walker.
// Run: node tests/bollards-docks-solid.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { buildShelterGeometry } from '../src/props/bus-stops.js';
import { TOP, BODY, BOLLARD, CANOPY, DOCKS, DOCK_TOP } from '../public/carjack/street-posts.js';
import { createRoadImpacts, resistance, GAP } from '../public/traffic-ext/road-impacts.js';
import { drivingBody } from '../public/traffic-ext/street-contact.js';
import { dockBikes } from '../public/traffic-ext/docked-bikes.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
globalThis.location = { search: '' };
const el = () => ({ style: {}, classList: { contains: () => false, toggle() {} }, append() {}, appendChild() {}, blur() {}, remove() {}, addEventListener() {}, querySelector: el, set textContent(v) {}, get textContent() { return ''; } });
globalThis.document = { createElement: tag => tag === 'canvas' ? { ...el(), getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) } : el(), getElementById: el, body: el(), activeElement: null, baseURI: 'http://x/', head: el() };
globalThis.addEventListener = () => {};
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.fetch = () => Promise.reject(new Error('offline'));

// ---- the sizes are those of the drawn models ----
const { bollardShape } = await import('../public/props-ext/road-covers.js');
{ const g = bollardShape(THREE); g.computeBoundingBox(); const b = g.boundingBox;
  assert.ok(Math.abs(b.max.y - BOLLARD.top) < .01, `a bollard is as tall as its model: ${b.max.y.toFixed(3)}`);
  assert.ok(Math.abs(b.max.x - BOLLARD.r) < .005 && b.min.y < 0, `and as thick as its collar: ${b.max.x.toFixed(3)}`); }
assert.match(read('public/props-ext/road-covers.js'), /bol\.name = 'crossing-bollards'/, 'the bollards keep the name both lists know them by');
// each docked bicycle as docked-bikes.js stands it: the line of DOCKS runs along its frame and ends inside its box
{ const scene = new THREE.Scene(), mat = new THREE.MeshStandardMaterial(), st = new THREE.InstancedMesh(new THREE.BoxGeometry(), mat, 2), yaw = .8;
  st.count = 1; st.setMatrixAt(0, new THREE.Matrix4().makeRotationY(yaw).setPosition(50, 0, -20));
  const docks = dockBikes(THREE, scene, st, mat); docks.update(50, -20, true);
  const m = docks.near.count ? docks.near : docks.far, S = new THREE.Matrix4(), inv = new THREE.Matrix4(); st.getMatrixAt(0, S);
  assert.equal(m.count, DOCKS.length, 'one line a bicycle');
  m.geometry.computeBoundingBox(); const B = m.geometry.boundingBox;
  assert.ok(Math.abs(B.max.y - DOCK_TOP) < .05, `as tall as the bicycle: ${B.max.y.toFixed(2)}`);
  for (let i = 0; i < m.count; i++) { const M = new THREE.Matrix4(); m.getMatrixAt(i, M); inv.copy(M).invert();
    const [u0, v0, u1, v1, r] = DOCKS[i], ends = [[u0, v0], [u1, v1]].map(([u, v]) => new THREE.Vector3(u, 0, v).applyMatrix4(S).applyMatrix4(inv));
    for (const e of ends) assert.ok(Math.abs(e.x) < .02 && e.z > B.min.z + r - .03 && e.z < B.max.z - r + .03, `bicycle ${i}: the line lies on its frame, ${e.x.toFixed(2)}, ${e.z.toFixed(2)}`);
    assert.ok(ends[0].distanceTo(ends[1]) + 2 * r > (B.max.z - B.min.z) - .06 && r <= B.max.x + .01, 'and covers its whole length, no wider than its handlebar'); }
  docks.dispose(); }

// ---- on foot and in the suit: the list of carjack.js ----
const scene = new THREE.Scene(), at = (x, z, yaw = 0) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
const bollards = new THREE.InstancedMesh(bollardShape(THREE), new THREE.MeshBasicMaterial(), 4); bollards.name = 'crossing-bollards'; bollards.count = 3;
bollards.setMatrixAt(0, at(6, 0)); bollards.setMatrixAt(1, at(6, 1.5));
bollards.setMatrixAt(2, new THREE.Matrix4().makeRotationX(1.55).setPosition(6, 0, 3));          // knocked over by a car: it lies on the paving
scene.add(bollards);
const stations = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1); stations.name = 'ddareungi-station'; stations.visible = false; // drawn through its page (prop-levels.js)
const SY = -Math.PI / 2; stations.setMatrixAt(0, at(-10, 0, SY)); scene.add(stations);
const world = (u, v) => new THREE.Vector3(u, 0, v).applyMatrix4(at(-10, 0, SY));
// a trunk pool after the detailed winter tree has taken its place: 0.905 m and 0.76 m across in the model, past what the old shape
// rule took for a trunk (under 0.9 m, under 0.7 m across). Its crown pool stands at the same places.
const streamed = new THREE.Group(); streamed.name = 'chunk-streamer'; scene.add(streamed);
const pool = (slot, geo) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), 1); m.treeSlot = slot; m.setMatrixAt(0, new THREE.Matrix4().makeScale(9, 9, 9).setPosition(-20, 0, 8)); streamed.add(m); return m; };
const trunks = pool('zelkT', new THREE.BoxGeometry(.76, .93, .7).translate(0, .44, 0)); pool('zelkC', new THREE.SphereGeometry(.5).translate(0, .7, 0));
trunks.geometry.computeBoundingBox();
assert.ok(trunks.geometry.boundingBox.max.y > .9 && trunks.geometry.boundingBox.max.x - trunks.geometry.boundingBox.min.x > .7, 'a shape the old rule did not take for a trunk');
// the numbers on an apartment end wall (src/apt-numbers.js): no shape of their own, eleven glyphs as relative morph targets, which
// three.js adds up into a box 28 m tall and flat: the old rule for utility poles
const glyphs = new THREE.BufferGeometry(); glyphs.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3));
glyphs.morphAttributes.position = [new THREE.Float32BufferAttribute([-.85, -14.3, 0, .85, -14.3, 0, .85, 14.3, 0, -.85, 14.3, 0], 3)]; glyphs.morphTargetsRelative = true;
const numbers = new THREE.InstancedMesh(glyphs, new THREE.MeshLambertMaterial(), 1); numbers.setMatrixAt(0, at(0, 20)); scene.add(numbers);
glyphs.computeBoundingBox(); assert.ok(glyphs.boundingBox.max.y > 8 && glyphs.boundingBox.min.y < 0 && glyphs.boundingBox.max.z - glyphs.boundingBox.min.z < 1.4, 'a box the old rule took for a utility pole');
let walls = 0;
const coll = { push: () => null, slideFlight() { walls++; return false; } };
globalThis.window = { __game: { traffic: { agents: [], parked: [] }, fleet: { currentSpec: { kind: 'car' }, currentId: 'x', specs: {}, root: new THREE.Group() }, scene, manifest: { origin: { lat: 37.5, lon: 127, kx: 88000, kz: 111000 } } } };
const st = { mode: 'walk', pos: new THREE.Vector3(0, 0, 0), vy: 0, yaw: 0, onGround: true, camYaw: 0, camPitch: .3, car: { pos: new THREE.Vector3(30, 0, 30), yaw: 0, speed: 0 }, flyVel: new THREE.Vector3() };
const { createCarjack } = await import('../public/carjack/carjack.js');
const cj = createCarjack({ THREE, st, keys: new Set(), camera: new THREE.PerspectiveCamera(65, 16 / 9, .3, 24000), velVec: new THREE.Vector3(), toast() {}, getPerson: () => new THREE.Group(), setMode: m => { st.mode = m; }, surfaceAt: () => 0, coll });
cj.update(.5);
const near = (x, z, d = .2) => cj.obstacles.filter(o => Math.hypot(o.ax - x, o.az - z) < d);
assert.equal(near(6, 0).length, 1); assert.equal(near(6, 1.5).length, 1);
assert.equal(near(6, 0)[0].r, BOLLARD.r); assert.ok(Math.abs(near(6, 0)[0].t - BOLLARD.top) < 1e-9 && near(6, 0)[0].y1 === near(6, 0)[0].t, 'a bollard ends at its cap');
assert.equal(near(6, 3).length, 0, 'a bollard that lies on the paving is not in the way');
{ // the trunk, by its slot: one line for the wood, none for the crown, and as tall as the tree was drawn
  const t = near(-20, 8);
  assert.equal(t.length, 1, 'a trunk whose pool holds the detailed tree is in the list, once'); assert.equal(t[0].r, .32);
  assert.ok(Math.abs(t[0].t - trunks.geometry.boundingBox.max.y * 9) < 1e-6, `as tall as the tree: ${t[0].t}`);
  assert.equal(trunks.userData.cjK, 3); assert.ok(cj.pushProps({ x: -20.05, z: 8.02 }, .36, 0), 'nobody walks through a zelkova');
  assert.equal(near(0, 20, 2).length, 0, 'the numbers on an apartment wall are no posts'); assert.equal(numbers.userData.cjK, 0);
}
{ // a walker who stands on a bollard is put beside it, one who jumps over it is not touched
  const p = { x: 6.05, z: .02 };
  assert.ok(cj.pushProps(p, .36, 0) && Math.abs(Math.hypot(p.x - 6, p.z) - (BOLLARD.r + .36)) < 1e-6, `beside the bollard: ${Math.hypot(p.x - 6, p.z)}`);
  assert.ok(!cj.pushProps({ x: 6.05, z: .02 }, .36, BOLLARD.top + .05), 'over its cap the way is free');
  assert.ok(!cj.pushProps({ x: 6, z: .75 }, .36, 0), 'between two bollards 1.5 m apart a walker fits');
}
{ // the bicycles: three lines in the station's own axes, hidden mesh or not
  const lines = DOCKS.map(([u0, v0, u1, v1]) => [world(u0, v0), world(u1, v1)]);
  for (const [a, b] of lines) { const o = cj.obstacles.find(q => Math.hypot(q.ax - a.x, q.az - a.z) < 1e-4 && Math.hypot(q.bx - b.x, q.bz - b.z) < 1e-4); assert.ok(o && Math.abs(o.t - DOCK_TOP) < 1e-9 && o.y1 === o.t, 'a docked bicycle is in the list, up to its handlebar'); }
  for (const [a, b] of lines) for (const k of [.1, .5, .9]) { const x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k, p = { x: x + .03, z: z - .02 };
    assert.ok(cj.pushProps(p, .36, 0), 'nobody stands in the frame of a docked bicycle');
    const ex = b.x - a.x, ez = b.z - a.z, t = Math.min(1, Math.max(0, ((p.x - a.x) * ex + (p.z - a.z) * ez) / (ex * ex + ez * ez)));
    assert.ok(Math.hypot(p.x - a.x - ex * t, p.z - a.z - ez * t) >= DOCKS[0][4] + .36 - 1e-6, 'put beside it'); }
  const free = world(.45, .4); assert.ok(!cj.pushProps({ x: free.x, z: free.z }, .3, 0), 'the empty dock between the second and the third bicycle stays open');
}
// the suit: the collider's answer now takes them in below their tops
const slide = (x0, z0, x1, z1, y) => { const q = new THREE.Vector3(x0, y, z0), target = new THREE.Vector3(x1, y, z1), v = new THREE.Vector3((x1 - x0) * 60, 0, (z1 - z0) * 60); return { hit: coll.slideFlight(q, target, v, 1 / 60), target, v }; };
{ const low = slide(5, 0, 7, 0, .5), over = slide(5, 0, 7, 0, BOLLARD.top + .05);
  assert.ok(low.hit && low.target.x < 6 - BOLLARD.r - BODY + .02 && Math.abs(low.v.x) < 1e-6, `a flyer half a metre up meets the bollard: ${low.target.x}`);
  assert.ok(!over.hit && over.target.x === 7, 'one over its cap does not');
  const m = world(DOCKS[0][0] * .5 + DOCKS[0][2] * .5, DOCKS[0][1] * .5 + DOCKS[0][3] * .5);
  assert.ok(slide(m.x, m.z - 2, m.x, m.z + 2, .6).hit && !slide(m.x, m.z - 2, m.x, m.z + 2, DOCK_TOP + .05).hit, 'and the bicycles below their handlebars'); }
assert.ok(TOP.streetlights === 10 && BODY === .4, 'the posts of the street are as they were');

// The walking ground and the post grid agree. The seat and header are
// narrower than the shelter and a roofless entrance stays open to the sky.
{
  const shellGeo = buildShelterGeometry(JSON.parse(read('public/data/traffic-meta.json')));
  const stop = new THREE.InstancedMesh(shellGeo, new THREE.MeshBasicMaterial(), 1);
  stop.name = 'bus-stops';
  const yaw = .62, frame = at(12, 12, yaw);
  stop.setMatrixAt(0, frame); scene.add(stop);
  const point = (x,z) => new THREE.Vector3(x,0,z).applyMatrix4(frame);
  const metro = new THREE.Group(); metro.name = 'seoul-metro-network'; scene.add(metro);
  const shell = new THREE.BoxGeometry(4, 3, 6);
  shell.setAttribute('aRoof', new THREE.InstancedBufferAttribute(new Float32Array([1,0,20]), 1));
  const entrances = new THREE.InstancedMesh(shell, new THREE.MeshBasicMaterial(), 3);
  for (let i = 0; i < 3; i++) entrances.setMatrixAt(i, at(12 + 8*i, -10).scale(new THREE.Vector3(.8,1,1)));
  // The batch draws the canopy while the original mesh keeps its matrices.
  const shop = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1);
  shop.name = 'building-glass-canopy'; shop.visible = false; shop.streetBatch = { visible:true };
  const transform = at(-5,16,-.83).scale(new THREE.Vector3(.68,1.2,1.3)).setPosition(-5,2,16);
  const underShop = (u,v) => new THREE.Vector3(u,0,v).applyMatrix4(transform);
  shop.setMatrixAt(0,transform); scene.add(shop);
  const structure = (name, x, y, z) => {
    const m = new THREE.InstancedMesh(shell, shop.material, 1);
    m.name = name; m.setMatrixAt(0, at(x,z).setPosition(x,y,z)); scene.add(m); return m;
  };
  const apt = structure('apt-gable-crown',32,24,25);
  const tower = structure('roof-crown-frame',1,28,34);
  const gate = structure('hanok-gate',20,0,18);
  const shade = structure('seoul-crosswalk-shade',12,0,32);
  const stall = structure('market-stall-awning',18,0,32);
  const awning = structure('seoul-market-canopy-illustrative',24,0,32);
  const rain = structure('park-rain-shelter-illustrative-split-clamps-vc',30,0,32);
  metro.add(entrances); st.pos.set(20,0,0); cj.update(.5);
  const c = new ChunkCollider(); c.streetDecks = coll.streetDecks;
  const foot = (p, y = 8) => c.footingAt(p, 0, y);
  // Samples from the roof cloth and steel sheet, clear of the frames.
  const sheets = [[13.5,32,2.45],[13.06,33.12,2.44],[18,31.43,2.656],[18,32.7,2.309],
    [24,32.8,2.644],[24,33.02,2.551],[30,31.24,2.504],[30,32.76,2.697]];
  for (const [x,z,h] of sheets) {
    const y = foot({x,z}), soffit = c.roadCeilAt(x,z,0,3.1);
    assert.ok(Math.abs(y-h)<.04, 'roof height at '+[x,z,h,y]);
    assert.ok(soffit>1.7 && soffit<=y, 'a walkable passage under the roof');
    assert.equal(foot({x,z},1.8),-Infinity, 'do not snap up to a cover from below');
  }
  assert.equal(foot({x:13.3,z:33.3}),-Infinity,'cut corner of an octagonal shade');
  assert.equal(foot({x:24,z:33.2}),-Infinity,'just past the cloth');
  assert.equal(foot({x:20,z:18}),3.58,'tiled ridge over the door');
  assert.equal(foot({x:22,z:18}),2.52,'lower wall cap');
  assert.equal(foot({x:22,z:18.5}),-Infinity,'outside the wall');
  assert.equal(foot({x:41.9,z:29.9},35),24.68,'far corner of the eaves');
  assert.equal(foot({x:32,z:25},35),28.55,'on the stair head');
  assert.ok(Math.abs(foot({x:37.6,z:28.5},35)-27.01)<.001,'on a dormer');
  const lower = {x:1,z:34};
  assert.equal(foot(lower,36),34.66,'upper beam');
  assert.equal(foot(lower,33),31.78,'room below the beam');
  assert.equal(c.roadCeilAt(1,34,32,35),34.4,'clearance between the two');
  assert.equal(foot({x:6,z:0}), BOLLARD.top);
  assert.equal(foot({x:6.12,z:0}), -Infinity, 'missed the cap');
  assert.equal(foot({x:6,z:3}), -Infinity, 'fallen post');
  assert.equal(foot(world(DOCKS[0][0], DOCKS[0][1])), DOCK_TOP);
  assert.equal(foot(world(.45,.4)), -Infinity, 'open dock');
  st.pos.set(6,0,.45);
  assert.ok(cj.ledgeAt(0,-1,.8,0)?.rise === BOLLARD.top, 'the cap is in reach');
  const glass = underShop(1.7,1.4);
  assert.ok(Math.abs(foot(glass) - (2+3.72*1.2)) < .001, 'scale and turn with the shop');
  assert.equal(foot(underShop(3.25,1.4)), -Infinity, 'off the short end');
  assert.equal(cj.pushProps(glass,.36,2), null, 'open below');
  assert.ok(cj.pushProps(underShop(-2.86,2.3),.36,2), 'solid support post');
  const seat = point(.3,.37), front = point(0,-.6);
  assert.equal(foot(seat,1), .493); assert.equal(foot(front,1), -Infinity);
  // Cast through the actual model, away from ribs or trim. Both sides
  // of the sloping sheet and the end of its rotated footprint must agree.
  const roof = new THREE.Mesh(shellGeo, new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
  const ray = new THREE.Raycaster(new THREE.Vector3(0,5,0), new THREE.Vector3(0,-1,0));
  const hits = v => { ray.ray.origin.z = v; return ray.intersectObject(roof).map(r => r.point.y); };
  for (const v of [-.6,.1,.7]) {
    const q=point(0,v), [top,under] = hits(v);
    assert.ok(Math.abs(foot(q)-top)<.001, 'sheet top at '+v);
    assert.ok(Math.abs(c.roadCeilAt(q.x,q.z,0,2.8)-under)<.001, 'sheet underside at '+v);
  }
  assert.equal(foot(point(4,-.6)), -Infinity);
  assert.equal(foot(point(0,.95)), -Infinity);
  const before = point(0,-1.2), across = point(.14,-.99);
  for (const height of [0, 1.03, 2.9]) {
    const p = across.clone(); p.y = height;
    c.streetDecks.slide(p, before.x, before.z, 0);
    const expected = height === 1.03 ? point(.14,-1.2) : across;
    assert.ok(Math.hypot(p.x-expected.x,p.z-expected.z)<.001, 'side of the shelter at '+height);
  }
  const [top,under] = hits(-.6);
  const approach = point(0, -1.6), inward = point(0, -.6).sub(approach);
  st.pos.copy(approach);
  assert.equal(cj.ledgeAt(inward.x, inward.z, .85, 0), null, 'too high from the road');
  st.pos.y = 1.1;
  const mount = cj.ledgeAt(inward.x, inward.z, .85, 1.1);
  assert.ok(mount && mount.rise > 1.5 && mount.rise < 1.95, 'climb from a neighbouring solid');
  assert.equal(foot(mount.now()), mount.now().y, 'feet on the same sheet as the hands');
  st.pos.copy(front); st.pos.y = 1.1;
  assert.equal(cj.ledgeAt(inward.x, inward.z, .85, 1.1), null, 'cannot climb through a roof');
  assert.equal(foot({x:12,z:-10}), 2.8615+.374, 'crown');
  assert.equal(foot({x:13.6,z:-10}), -Infinity, 'outside the narrow instance');
  assert.equal(foot({x:20,z:-10}), -Infinity, 'open stair');
  assert.equal(foot({x:20,z:-12.88}), 3.1835, 'portal over the stair');
  assert.ok(foot({x:28,z:-9}) > foot({x:28,z:-11})+.9, 'uphill flight');

  const p = new THREE.Vector3(), person = new THREE.Group(), keys = new Set();
  for (const part of ['la','ra','ll','rl']) person.userData[part] = new THREE.Group();
  const walker = {pos:p, mode:'walk', walkPhase:0, yaw:0, camYaw:0, onWalk:()=>cj.pushProps(p,.36,p.y)};
  const {updateWalk} = createWalking([c,walker,{},{},keys,new THREE.Vector3()],
    [()=>0,()=>0,()=>{},()=>person],{t:[],lsK:[]});
  for (const [x,z] of sheets) {
    const y=foot({x,z});
    p.set(x,y+.15,z); walker.vy=-10; walker.onGround=false;
    for (let i=0;i<5;i++) updateWalk(.05);
    assert.ok(walker.onGround && Math.abs(p.y-y)<.001, 'stay on the sheet at '+[x,z]);
  }
  for (const [where,y] of [[{x:6,z:0},BOLLARD.top],[world(DOCKS[0][0],DOCKS[0][1]),DOCK_TOP],[front,top],[seat,.493],
    [lower,34.66],[lower,31.78],[{x:32,z:25},28.55],[{x:20,z:18},3.58]]) {
    p.set(where.x,y+.2,where.z); walker.onGround=false; walker.vy=-28;
    for (let i=0;i<8;i++) updateWalk(.05);
    assert.ok(walker.onGround && Math.abs(p.y-y)<.001, 'landed and stayed on '+y);
  }
  p.copy(front); keys.add('Space'); updateWalk(.05); keys.clear();
  for(let i=0;i<18;i++) {
    updateWalk(.05);
    assert.ok(p.y+1.7<=under+.001, 'head stays below shelter');
  }
  assert.equal(p.y,0);
  // At 20 fps the last 25 mm of upward motion end at zero velocity.
  // The lower face of this scaled shelter is inside that interval.
  rain.setMatrixAt(0, at(30,32).scale(new THREE.Vector3(1,1.16,1)));
  cj.update(.5);
  const soffit = c.roadCeilAt(30,32,0,3);
  assert.ok(soffit>2.9 && soffit<2.925);
  for (const dt of [1/20, 1/17]) {
    p.set(30,0,32); keys.add('Space'); updateWalk(dt); keys.clear();
    let peak = p.y;
    for (let i=0;i<18;i++) { updateWalk(dt); peak = Math.max(peak,p.y); }
    assert.ok(Math.abs(peak+1.7-soffit)<.001, 'jump apex stops at the underside: '+[peak+1.7,soffit]);
    assert.equal(p.y,0);
  }
  p.set(39.5,0,26); p.y = foot(p,35); walker.camYaw = Math.PI;
  keys.add('KeyW');
  for (let i=0;i<24;i++) {
    updateWalk(1/60);
    assert.ok(walker.onGround && Math.abs(p.y-foot(p,35))<.001,'feet follow the sloping roof');
  }
  assert.ok(p.z>26.5,'walked down the pitch');
  keys.clear();
  shade.visible=false;
  shop.streetBatch.visible=false; scene.remove(stop,metro,apt,tower,gate,stall,awning,rain); st.pos.set(28,0,0); cj.update(.5);
  for (const [x,z] of sheets) {
    assert.equal(foot({x,z}),-Infinity,'folding or unloading removes the roof');
    assert.equal(c.roadCeilAt(x,z,0,4),Infinity,'no ceiling after removal');
  }
  scene.remove(shade);
  assert.equal(foot(lower,36),-Infinity,'removed frame and lower room');
  assert.equal(foot(glass), -Infinity, 'no invisible support when the batch is hidden');
  assert.equal(foot(front), -Infinity, 'removed shelter');
  assert.equal(foot({x:12,z:-10}), -Infinity, 'removed entrance');
}

// ---- on wheels: road-impacts.js ----
const sedan = { mass: 1.31, length: 4.7, width: 1.85 }, scooter = { mass: .134, length: 1.935, width: .74 }, bus = { mass: 11.2, length: 11, width: 2.5 };
function setup() {
  const sc = new THREE.Scene(), layer = (name, m, n = 1) => { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), n + 2); im.name = name; im.count = n; im.setMatrixAt(0, m); sc.add(im); return im; };
  const far = new THREE.Matrix4().setPosition(500, 0, 500);
  const poleMesh = layer('traffic-light-poles', far), lampMesh = layer('lenses', far), signMesh = layer('signs', far);
  // two bollards 1.5 m apart 30 m ahead (north, -z), and a bike station to the east whose bicycles point west (docks on its +x side)
  const bol = layer('crossing-bollards', at(0, -30), 2); bol.setMatrixAt(1, at(1.5, -30));
  const dock = layer('ddareungi-station', at(40, 0, Math.PI / 2)); dock.visible = false;
  // a subway entrance to the west, as carjack.js has marked it (classify: 4), and a part of the same model that is no wall
  const metro = new THREE.Group(); metro.name = 'seoul-metro-network'; sc.add(metro);
  const im = (m, tag) => { const o = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 2); o.count = 1; o.setMatrixAt(0, m); if (tag) o.userData.cjK = tag; metro.add(o); return o; };
  im(at(-40, 0), 4); im(at(-40, 30), 5);
  globalThis.__game = {};
  const road = createRoadImpacts({ THREE, scene: sc, coll: {}, st: {}, poleMesh, lampMesh, signMesh, extraSigns: [-1], onCyclist() {} }, () => 0, () => false);
  return { road, bol, dock };
}
const drive = (road, spec, x, z, yaw, v, secs = 3) => { const car = { pos: new THREE.Vector3(x, 0, z), yaw, speed: v, hp: 100, hits: 0, onHit(dv, nx, nz, pct) { this.hp -= pct || 0; this.hits++; } }; for (let i = 0; i < secs * 60; i++) { const b = drivingBody(car, spec); car.pos.x += b.vx / 60; car.pos.z += b.vz / 60; road.update(car, spec, 1 / 60); } return car; };
const north = 0, east = -Math.PI / 2, west = Math.PI / 2;
assert.equal(resistance('dock'), Infinity); assert.equal(resistance('bollard'), resistance('hydrant'), 'a bollard gives way where a hydrant does (estimate)');
assert.ok(resistance('bollard') > .5 * sedan.mass * 7 ** 2 && resistance('bollard') < .5 * sedan.mass * 9 ** 2, 'between 25 and 32 km/h for a 1.3 t car');
{ // slowly: stopped at the bollard, which stands
  for (const [spec, v] of [[sedan, 6], [scooter, 12], [sedan, 7]]) { const { road, bol } = setup(), before = new THREE.Matrix4(), after = new THREE.Matrix4(); bol.getMatrixAt(0, before);
    const car = drive(road, spec, 0, -10, north, v); bol.getMatrixAt(0, after);
    assert.ok(car.hits && car.hp < 100 && car.speed <= .5, `${spec.length} m vehicle at ${v} m/s is stopped and hurt: ${car.speed.toFixed(1)} m/s, hp ${car.hp}`);
    assert.ok(car.pos.z - spec.length / 2 > -30 + BOLLARD.r - .05, `its nose stays on the road side: ${(car.pos.z - spec.length / 2 + 30).toFixed(2)} m short`);
    assert.ok(after.equals(before) && !road.fallen.size, 'the bollard stands'); }
}
{ // fast: the first bollard is knocked over and takes its share of the speed
  const { road, bol } = setup(), car = drive(road, sedan, -.6, -10, north, 13, 3), m = new THREE.Matrix4(); bol.getMatrixAt(0, m);
  assert.ok(road.fallen.size === 1 && m.elements[5] < .3, `a 1.3 t car at 47 km/h knocks it over: upright ${m.elements[5].toFixed(2)}`);
  assert.ok(car.hits && car.hp < 100 && car.speed < 13 * .85 && car.pos.z < -30, `and drives on slower: ${car.speed.toFixed(1)} m/s`);
  const busRun = setup(), b2 = drive(busRun.road, bus, .75, -10, north, 8, 4);
  assert.ok(busRun.road.fallen.size === 2 && b2.pos.z < -30, 'a bus takes both'); }
{ // between two bollards a scooter fits, a car does not
  const a = setup(), s = drive(a.road, scooter, .75, -10, north, 10, 4);
  assert.ok(!s.hits && s.hp === 100 && s.pos.z < -40 && !a.road.fallen.size, 'a scooter rides between two bollards untouched');
  const c = setup(), k = drive(c.road, sedan, .75, -10, north, 6);
  assert.ok(k.hits && k.speed <= .5 && k.pos.z - sedan.length / 2 > -30.2, 'a car is too wide for the gap'); }
{ // the bicycles of a station: a car is stopped at any speed, whichever of them it meets, and nothing falls
  const lines = DOCKS.map(([u0, v0, u1, v1]) => [new THREE.Vector3(u0, 0, v0).applyMatrix4(at(40, 0, Math.PI / 2)), new THREE.Vector3(u1, 0, v1).applyMatrix4(at(40, 0, Math.PI / 2))]);
  assert.ok(GAP < DOCKS[0][4] * 2 + scooter.width, 'no gap along a bicycle lets the narrowest vehicle through');
  for (const [a, b] of lines) for (const [spec, v] of [[sedan, 6], [sedan, 30], [scooter, 8]]) { const { road } = setup(), z = (a.z + b.z) / 2, x = (a.x + b.x) / 2;
    const from = drive(road, spec, x - 12, z, east, v), back = drive(setup().road, spec, x + 12, z, west, v);
    assert.ok(from.hits && from.hp < 100 && from.speed <= .5 && from.pos.x + spec.length / 2 < x + .3, `${spec.length} m vehicle at ${v} m/s stops at the bicycle: ${from.pos.x.toFixed(2)} of ${x.toFixed(2)}`);
    assert.ok(back.hits && back.speed <= .5 && back.pos.x - spec.length / 2 > x - .3, 'from the other side too');
    assert.ok(!road.fallen.size, 'no bicycle falls'); }
  const { road } = setup(), past = drive(road, sedan, 40, 12, west, 12);
  assert.ok(past.hp === 100 && past.pos.x < 20, 'a car drives past the end of the station');
}
{ // the walls of a subway entrance at (-40, 0): both sides and the back (+z), open towards -z
  const south = Math.PI, side = CANOPY[0][0], back = CANOPY[2][1];
  assert.equal(resistance('canopy'), Infinity);
  { const b = drivingBody({ pos: new THREE.Vector3(), yaw: south, speed: 1 }, sedan); assert.ok(Math.abs(b.vz - 1) < 1e-9, 'south in this harness'); }
  const fromWest = drive(setup().road, scooter, -55, .5, east, 9), fromEast = drive(setup().road, sedan, -25, -1, west, 12), fromBehind = drive(setup().road, sedan, -40, 15, north, 10);
  assert.ok(fromWest.hits && fromWest.hp < 100 && fromWest.speed <= .5 && fromWest.pos.x + scooter.length / 2 < -40 + side + .3, `a scooter stops at the side wall: ${fromWest.pos.x.toFixed(2)}`);
  assert.ok(fromEast.hits && fromEast.speed <= .5 && fromEast.pos.x - sedan.length / 2 > -40 - side - .3, `a car at the other: ${fromEast.pos.x.toFixed(2)}`);
  assert.ok(fromBehind.hits && fromBehind.speed <= .5 && fromBehind.pos.z - sedan.length / 2 > back - .3, `and at the back: ${fromBehind.pos.z.toFixed(2)}`);
  const inFront = drive(setup().road, scooter, -40, -15, south, 8), other = drive(setup().road, sedan, -40, 45, north, 10, 2.5);
  assert.ok(inFront.hits && inFront.pos.z > -back && inFront.pos.z + scooter.length / 2 < back + .3, `the open side lets a scooter in as far as the back wall: ${inFront.pos.z.toFixed(2)}`);
  assert.ok(!other.hits && other.pos.z < 25, 'what carjack.js has not marked as walls is none'); }
console.log(`bollards-docks-solid: OK (bollard ${BOLLARD.top} m tall, ${BOLLARD.r * 2} m across, gives way at ${resistance('bollard')} kJ; ${DOCKS.length} docked bicycles, ${DOCK_TOP} m tall)`);
process.exit(0);
