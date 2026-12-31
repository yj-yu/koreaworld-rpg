// 제설: 눈이 오거나 실황으로 눈이 쌓이면(weather.snowCover 0.3) 지방 도시 시청 주황 트럭(sweeper 칸)이 아무 시각에나 큰길을 돌고,
// 솔 대신 앞에 제설 날을 단다, 속도 PLOW_V (public/traffic-ext/night-services.js snowDuty, 추정)
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createNightServices, snowDuty, PLOW_V, PLOW_COVER, SV } from '../public/traffic-ext/night-services.js';

assert.equal(snowDuty({ mode: 'snow' }), true);
assert.equal(snowDuty({ mode: 'clear', snowCover: PLOW_COVER }), true, 'lying snow after it stops');
assert.equal(snowDuty({ mode: 'clear', snowCover: .1 }), false);
assert.equal(snowDuty({ mode: 'rain' }), false); assert.equal(snowDuty(null), false);
assert.ok(PLOW_V > SV * 2 && PLOW_V < 12);

const scene = new THREE.Scene(), NS = createNightServices({ THREE, scene });
const edge = { c: 1, L: 200 }, ag = { kind: 'sweeper', active: true, edge, slot: 1, len: 8, wid: 2.4, motion: new Float64Array([0, 5, 0, 0, 10, 0, 20, 1, 0]) };
ag.im = {};
const ctx = { agents: [ag], edgesNear: () => [], unseen: () => true, place: () => false };
const G = globalThis.__game = { weather: { mode: 'clear', snowCover: 0 } };
// 맑은 한낮: 쓸기 차도, 날도 없음
NS.update(.1, 100, 0, 0, 12, ctx);
assert.equal(NS.on('sweep'), false);
// 한낮에 눈: 제설 차가 나오고 앞에 날 하나, 큰길 속도 PLOW_V
G.weather = { mode: 'snow', snowCover: 0 };
NS.update(.1, 101, 0, 0, 12, ctx);
assert.equal(NS.on('sweep'), true); assert.equal(NS.stats.plows, 1);
const {fleet, slots} = ag.im.winter;
assert.equal(ag.len,9.3); assert.equal(ag.wid,3.12);
const matrix=new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(10,0,20);
const budget = {detail:20000,standard:10000,far:3000};
let previous = Infinity, bytes = 0;
for (const [level, distance, mid] of [['detail', 10, 625], ['standard', 32, 625], ['far', 70, 625]]) {
  fleet.begin();
  fleet.add(slots[1],matrix.elements,0,distance**2,mid,3600);
  const m=scene.getObjectByName('snow-truck-'+level);
  assert.equal(m.count,1);
  const g=m.geometry, n=g.attributes.position.count/3;
  assert.ok(n<=budget[level] && n<previous);
  previous=n;
  for(const attr of Object.values(g.attributes))bytes+=attr.array.byteLength;
  const {position,normal}=g.attributes;
  let sill=0,header=0;
  for(let i=0;i<position.count;i++){
    const y=position.getY(i),z=position.getZ(i);
    assert.ok(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<Math.sqrt(3)/254, level+' unit surface normal');
    // Front centreline only, excluding the hydraulic frame and roof lights.
    if(Math.abs(position.getX(i))>.09 || z>2.7)continue;
    if(y>1.79 && y<1.85)sill=Math.max(sill,z);
    if(y>2.64 && y<2.73)header=Math.max(header,z);
  }
  assert.ok(header>2 && sill-header>.30 && sill-header<.50,level+' raked windscreen');
  const bounds=g.boundingBox;
  assert.ok(bounds.max.z<=ag.len/2 && -bounds.min.z<=ag.len/2 && bounds.max.x<ag.wid/2 && -bounds.min.x<ag.wid/2);
  assert.ok(Math.abs(bounds.min.y)<.002);
  const parts=new Set(g.attributes.partId.array);
  for(const id of [1,2,3,4,5,6,7,8]) assert.ok(parts.has(id), level+' missing part '+id);
  assert.equal(parts.has(9),level!=='far');
  assert.equal(parts.has(-1),level!=='far');
  assert.equal(parts.has(-2),level!=='far');
  const p=new THREE.Vector3(), attached=new THREE.Matrix4();
  m.getMatrixAt(0,attached);
  const blade=new THREE.Box3();
  for(let i=0;i<g.attributes.position.count;i++)if(g.attributes.partId.getX(i)===7)
    blade.expandByPoint(p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(attached));
  assert.ok(blade.min.x>12.7 && blade.max.x>14.5 && blade.min.z<18.6 && blade.max.z>21.4);
  console.log(level,n,'triangles');
}
assert.ok(bytes<2000000,'winter mesh buffer budget');
console.log(bytes,'bytes for all three LODs');
fleet.begin();
fleet.add(slots[1],matrix.elements,0,1,0,3600);
assert.equal(scene.getObjectByName('snow-truck-standard').count,1,'low quality skips detail');
assert.equal(slots[1].load,0,'no ridge on already wet arterial');
const rotor=slots[1].rotor, tyre=slots[1].tyre;
ag.motion[1]=0;
NS.update(.65,101.65,0,0,12,ctx);
assert.equal(slots[1].rotor,rotor); assert.equal(slots[1].tyre,tyre);
assert.ok(slots[1].lift<-.1,'stopped with blade raised and flow off');
ag.motion[1]=5;
NS.update(.5,102.15,0,0,12,ctx);
assert.notEqual(slots[1].rotor,rotor); assert.notEqual(slots[1].tyre,tyre);
assert.equal(slots[1].lift,0);
assert.ok(!scene.getObjectByName('regional-sweeper-brushes'));
ag.ns ||= { kind: 'sweeper', gd: 30, t: 0 };
assert.equal(NS.speed(ag, edge, 50, 15, .1, 101), PLOW_V);
// 눈 그친 뒤 쌓인 눈(실황): 그대로 제설
G.weather = { mode: 'clear', snowCover: .6 }; NS.update(.1, 102, 0, 0, 15, ctx); assert.equal(NS.on('sweep'), true);
// 눈이 녹으면: 새벽 쓸기 시간에는 솔, 날은 숨김, 속도 SV
G.weather = { mode: 'clear', snowCover: 0 }; NS.update(.1, 103, 0, 0, 5, ctx);
assert.equal(NS.on('sweep'), true); assert.equal(NS.stats.plows, 0); assert.equal(ag.im.winter,null);
assert.equal(ag.len,8);assert.equal(ag.wid,2.4);
assert.ok(!scene.children.some(o=>o.name.startsWith('snow-truck-')));
assert.ok(scene.getObjectByName('regional-sweeper-brushes').visible);
assert.equal(NS.speed(ag, edge, 50, 15, .1, 103), SV);
NS.dispose(); assert.equal(scene.children.length, 0);
delete globalThis.__game;
console.log('snow-plough OK');

// Use the same road profiles, blade path and road contact as the web client.
import { ChunkCollider } from '../src/streamer.js';
import { ploughPaths, sweptAt } from '../src/road-snow.js';
import { GRIP, roadGrip } from '../public/app-ext/fleet.js';
const coll = new ChunkCollider(), pos = { x: 16, y: 0, z: 20 };
function surface(tag, y = 0) {
  coll.setRoad('0,0', {
    pos: [0,y,0, 0,y,40, 40,y,40, 40,y,0], norm: [0,1,0, 0,1,0, 0,1,0, 0,1,0],
    idx: [0,1,2, 0,2,3], detail: Array(4).fill(tag),
  });
}
const W = { mode: 'snow', icy: true };
globalThis.__game = { weather: W };
for (const tag of [1649, 1587, 55*16, 30*16+1, 35*16+2/32, 35*16+8]) {
  surface(tag);
  assert.equal(roadGrip(W, coll, pos), GRIP.wet, 'busy profile ' + tag);
  assert.equal(roadGrip(W, coll, { ...pos, y: 6 }), GRIP.ice, 'different level');
}
surface(35*16);
const trucks = createNightServices({ THREE, scene, paths: ploughPaths.value });
const grip = () => roadGrip(W, coll, pos);
assert.equal(grip(), GRIP.ice);
edge.w=6;
trucks.update(.1, 0, 0, 0, 12, ctx);
assert.ok(ag.im.winter.slots[1].load>0, 'blade picks up snow on a local street');
for (let i=1;i<=6;i++) {
  ag.motion[4] += .5;
  trucks.update(.1, i/10, 0, 0, 12, ctx);
}
assert.equal(grip(), GRIP.wet);
assert.equal(sweptAt({ ...pos, x: 17.1 }), false, 'undisturbed snow ahead of blade');
assert.equal(sweptAt({ ...pos, z: 21.4 }), true, 'angled blade covers 2.8 m');
assert.equal(sweptAt({ ...pos, z: 21.5 }), false);
assert.equal(sweptAt({ ...pos, z: 23 }), false);
assert.equal(sweptAt({ ...pos, y: 5 }), false);
surface(1);
assert.equal(grip(), GRIP.ice, 'pavement excluded');
surface(35*16);
for(let i=7;i<=26;i++){
  ag.motion[4] += .5;
  trucks.update(.1, i/10, 0, 0, 12, ctx);
}
trucks.update(60, 62.6, 0, 0, 12, ctx);
assert.equal(grip(), GRIP.wet, 'salt keeps the rear spreader track clear');
assert.equal(sweptAt({ ...pos, x: 26 }), false, 'blade-only track refreezes sooner');
ag.motion[4] += 80;
trucks.update(.1, 62.7, 0, 0, 12, ctx);
assert.equal(sweptAt({ ...pos, x: 50 }), false, 'no line across a respawn');
trucks.update(81, 143.7, 0, 0, 12, ctx);
assert.equal(grip(), GRIP.ice, 'fresh snowfall covers the cleared lane');
trucks.dispose();
delete globalThis.__game;
console.log('Snow clearance and grip OK');

globalThis.__game = { weather: W };
const service = createNightServices({ THREE, scene, paths: ploughPaths.value });
const link = { id: 2, c: 3, w: 7 };
const cars = [12, 16, 20].map(x => ({
  kind: 'sedan', edge: link, active: true, lane: 0,
  motion: new Float64Array([x-12, 4, 0, 0, x, 0, 20, 1, 0])
}));
const road = { agents: cars };
cars[1].motion[1] = 0;
for (let i=0; i<5; i++) service.update(.5, i*.5, 0, 0, 12, road);
assert.equal(grip(), GRIP.ice, 'parked and repeated cars do not count');
cars[1].motion[1] = 5;
service.update(.5, 3, 0, 0, 12, road);
assert.equal(grip(), GRIP.wet, 'three moving cars on a narrow link');
assert.equal(roadGrip(W, coll, { ...pos, z: 23 }), GRIP.ice, 'adjacent lane');
service.dispose();
assert.equal(grip(), GRIP.ice);
delete globalThis.__game;
