// Offline integration check against the same fetch/decode/mesh input path as the game.
import { strict as assert } from 'node:assert';
import { blocks as changjon } from './changjon-outlines.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import * as THREE from 'three';
import { treeSeason, seasonTint } from '../../src/season.js';
import * as runtimeThree from '../../src/three-ns.js';
import { ambRand, classWeight, createAmbientSim } from '../../public/npc/ambient-crowd.js';
import { eojeok } from '../../public/app-ext/north-world.js';
import { sindo } from '../../public/app-ext/north-world.js';
import { phungo } from '../../public/app-ext/north-world.js';
import { wihwaFarm } from '../../public/app-ext/north-world.js';
import * as land from '../../public/app-ext/north-land.js';
import { shallows } from '../../public/dmz/heron.js';
import { verge } from '../../public/dmz/water-deer.js';
import { musanCentre } from '../../public/app-ext/north-world.js';
import { musanMarket } from '../../public/app-ext/north-world.js';
import { lookouts } from '../../public/app-ext/north-guide.js';
import { paddyLane } from '../../public/app-ext/north-world.js';
import { fuelCourts } from '../../public/app-ext/north-world.js';
import { fishSoup } from '../../public/app-ext/north-world.js';
import { jadeRow } from '../../public/app-ext/north-world.js';
import { foodStreet } from '../../public/app-ext/north-world.js';
import { pasture } from '../../public/app-ext/north-world.js';
import { pukan } from '../../public/app-ext/north-world.js';
import { ragwon } from '../../public/app-ext/north-world.js';
import { pujon } from '../../public/app-ext/north-world.js';
import { hyoksin } from '../../public/app-ext/north-world.js';
import { sokhyon } from '../../public/app-ext/north-world.js';
import { jangja } from '../../public/app-ext/north-world.js';
import { onjong } from '../../public/app-ext/north-world.js';
import { tungam } from '../../public/app-ext/north-world.js';
import { insam } from '../../public/app-ext/north-world.js';
import { kumgol } from '../../public/app-ext/north-world.js';
import { chilbo } from '../../public/app-ext/north-world.js';
import { kowon } from '../../public/app-ext/north-world.js';
import { unhung } from '../../public/app-ext/north-world.js';
import { myongsasimni } from '../../public/app-ext/north-world.js';
import { songgok } from '../../public/app-ext/north-world.js';
import { sabong } from '../../public/app-ext/north-world.js';
import { munak } from '../../public/app-ext/north-world.js';
import { hwangju } from '../../public/app-ext/north-world.js';
import { tongchon } from '../../public/app-ext/north-world.js';
import { raksan } from '../../public/app-ext/north-world.js';
import { pochon } from '../../public/app-ext/north-world.js';
import { songo } from '../../public/app-ext/north-world.js';
import { jongju } from '../../public/app-ext/north-world.js';
import { restaurantRow } from '../../public/app-ext/north-world.js';
import { phungdok } from '../../public/app-ext/north-world.js';
import { pegae } from '../../public/app-ext/north-world.js';
import { taechon } from '../../public/app-ext/north-world.js';
import { sasum } from '../../public/app-ext/north-world.js';
import { changsonggak } from '../../public/app-ext/north-world.js';
import { kumyaLane } from '../../public/app-ext/north-world.js';
import { harvestYard } from '../../public/app-ext/north-world.js';
import { sunchonLane } from '../../public/app-ext/north-world.js';
import { rajinHall } from '../../public/app-ext/north-world.js';
import { countrySchool } from '../../public/app-ext/north-world.js';
import { chonsamLane } from '../../public/app-ext/north-world.js';
import { rimhanLane } from '../../public/app-ext/north-world.js';
import { kioskSites, taebong, hotelSteps } from '../../public/app-ext/north-world.js';
import { kilju } from '../../public/app-ext/north-world.js';
import { tanchonStation } from '../../public/app-ext/north-world.js';
import { verifyShelters, verifyStopPads } from './verify-stops.mjs';
import { paintedCrossings } from '../../public/npc/crosswalk.js';
import { tactileEnd } from '../../public/props-ext/road-covers.js';
import { streetSampler } from './street-sampler.mjs';
import { checkCrossings } from './verify-crossings.mjs';
import { verifyTrolley, verifyTrolleySwitch } from './verify-trolley.mjs';
import { facade, verifyCounters } from './verify-fronts.mjs';
import { chongsanStore } from '../../public/app-ext/north-world.js';
import { loadNorth, unpackCars, unpackDetail, vectorSlots, unpackField, majon, chongjinLake, chongbongWalk, ryonphoGardens } from '../../public/app-ext/north-world.js';
import { sinanju } from '../../public/app-ext/north-world.js';
import { modelGroups } from './models.mjs';
import { detailPlanes, Model } from './model-kit.mjs';
import { site as sinhung } from '../../public/app-ext/north-sinhung-form.js';
import { jangsusan } from '../../public/app-ext/north-world.js';
import { plazaTrips } from '../../public/app-ext/north-plaza.js';
import { parkedCabs, stationTaxis } from './station-taxis.mjs';
import { taechong } from '../../public/app-ext/north-world.js';
import { hwado } from '../../public/app-ext/north-world.js';
import { hotel as huichon } from '../../public/app-ext/north-huichon-form.js';
import { namyang } from '../../public/app-ext/north-world.js';
import { service, streetcars } from '../../public/app-ext/north-transit.js';
import { locate, crossing } from '../../public/app-ext/crossing.js';
import { possible, regionTravel } from '../../src/region-travel.js';
const { seaWalk, shore, front } = land;
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { ricePaths } from '../../public/app-ext/north-world.js';
import { samjigang } from '../../public/app-ext/north-world.js';
import { coachYard } from '../../public/app-ext/north-world.js';
import { jongphyong } from '../../public/app-ext/north-world.js';
import { unbong } from '../../public/app-ext/north-world.js';
import { taehongdan } from '../../public/app-ext/north-world.js';
import { withinRoofRange } from '../../src/autofly.js';
import { decodeChunk, decodeTerrainTile } from '../../src/chunk-decode.js';
import { ChunkCollider, sampleTri, pointInPoly } from '../../src/streamer.js';
const read = path => readFileSync(new URL('../../public/' + path, import.meta.url));
// Check every content-addressed shard, including the ones outside the demo cities.
const inflate = name => inflateRawSync(read('north/'+name+'.bin'));
// The header is followed by one 16 byte root per sampled point. Check
// the gate on both sides of every tile boundary, including diagonals.
{
  const buf=inflate('windbreaks');
  assert.equal(buf.toString('ascii',0,4),'KTR1');
  assert.equal(buf.length,4+2340*16);
  const keys=new Set(),roots=new Set();
  const source=read('app-ext/north-world.js').toString();
  const gate=source.match(/const beltCells=new Set\(\[([^\]]+)\]\)/);
  assert.ok(gate);
  for(let i=4;i<buf.length;i+=16){
    const x=buf.readInt32LE(i)*.1,z=buf.readInt32LE(i+8)*.1;
    const k=x+','+z;
    assert.ok(!roots.has(k));
    roots.add(k);
    assert.ok(Math.hypot(buf.readInt8(i+14),buf.readInt8(i+15))<125);
    for(let u=Math.floor((x-246)/2000);u<=Math.floor((x+246)/2000);u++)
      for(let v=Math.floor((z-246)/2000);v<=Math.floor((z+246)/2000);v++)keys.add(u*1024+v);
  }
  assert.deepEqual(new Set(gate[1].match(/-?\d+/g).map(Number)),keys);
  assert.ok(!keys.has(Math.floor(-107900/2000)*1024+Math.floor(-161100/2000)));
}
const atlas = JSON.parse(inflate('atlas'));
const all = new Set(), active = new Set(), layers = ['t','r','rw','m'];
// During a rebuild, exercise the game's decoders on every macro against
// the intermediate files. Published copies need only the checks below.
const compareTiles = process.argv.includes('--compare-tiles');
let checkedBytes = 0, publishedBytes = 0, previousBytes = 0;
function compareTile(layer, key, blob) {
  const original = readFileSync('tiles/'+key+'.bin');
  const source = inflateRawSync(original), wire = inflateRawSync(blob);
  const buf = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  const same = (x,y) => x.length === y.length &&
    Buffer.from(x.buffer,x.byteOffset,x.byteLength).equals(Buffer.from(y.buffer,y.byteOffset,y.byteLength));
  if (layer === 't') {
    const src = unpackField(buf(source)), got = unpackField(buf(wire));
    assert.equal(got.cell,src.cell,key);
    assert.equal(got.res,src.res,key);
    assert.ok(same(got.values,src.values) && same(got.cover,src.cover),key);
  } else if (layer === 'rw') {
    assert.ok(same(source,wire),key);
  } else {
    const get = vectorSlots(buf(wire),layer === 'm');
    // Visit all 32 by 32 slots out of order and then revisit the first.
    for (let i=0;i<1024;i++) get((511-i*7)&1023);
    assert.ok(same(get(511).u8,source),key);
  }
  checkedBytes += source.length;
  previousBytes += original.length;
  publishedBytes += blob.length;
}
for (const [hash,...row] of atlas.pages) {
  const file = 'p_'+hash+'.bin', bytes = read('north/'+file);
  assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,16), hash, file);
  assert.equal(row.length%4,0);
  let offset=0;
  for(let i=0;i<row.length;i+=4) {
    const [layer,x,z,end] = row.slice(i,i+4), key = [layers[layer],x,z].join('_');
    assert.ok(layers[layer] && !all.has(key) && end>offset && end<=bytes.length,key);
    if (compareTiles) compareTile(layers[layer],key,bytes.subarray(offset,end));
    all.add(key);
    offset=end;
  }
  assert.equal(offset,bytes.length,file);
  active.add(file);
}
assert.deepEqual(active,new Set(readdirSync(new URL('../../public/north/',import.meta.url)).filter(f=>f.startsWith('p_'))));
for (const layer of layers) {
  const a = atlas.tiles[layer];
  for (let i=0;i<a.length;i+=2) assert(all.delete([layer,a[i],a[i+1]].join('_')));
}
assert.equal(all.size,0);
console.log(active.size,'verified pages');
if (compareTiles) console.log({ checkedBytes, previousBytes, publishedBytes });
const avenue=['ryomyong','ryomyong70','ryomyong55','ryomyong50','ryomyong40','ryomyong35'];
const central=new Set(['tv','unha','study','arch','station','juche','rungrado','ryugyong','theatre','park','island','koryo','yanggakdo','science','atom',...avenue]);
// Keep the approach mask and the actual street wall file in sync. In
// particular, check the south and west edges against floor, not truncation.
{
  const data=inflate('street-walls');
  assert.equal(data.toString('ascii',0,4),'KCW1');
  assert.equal(data.length,4+331*17);
  const cells=new Set(),positions=new Set(),counts=[0,0,0,0];
  for(let i=4;i<data.length;i+=17){
    const x=data.readInt32LE(i)/10,z=data.readInt32LE(i+8)/10;
    assert.ok(!positions.has(x+','+z));
    positions.add(x+','+z);
    cells.add(Math.floor(x/256)*8192+Math.floor(z/256));
    ++counts[data[i+16]];
    const dm=data[i+14];
    assert.ok(dm>=55&&dm<=174);
    assert.ok(Math.abs(data.readInt8(i+15))<=.745*dm);
  }
  assert.deepEqual(counts,[174,56,40,61]);
  const src=read('app-ext/north-world.js').toString();
  const gate=src.match(/const courtWallCells=new Set\(\[([^\]]+)\]\)/);
  assert.deepEqual(gate[1].split(',').map(Number),[...cells].sort((a,b)=>a-b));
}


const movingParts=new Map();
const crowns=new Map();
const grassRanges=new Map();
// Keep the approach mask and the actual farmyard file in sync. In
// particular, check the south and west edges against floor, not truncation.
{
  const data=inflate('grain-yards');
  assert.equal(data.toString('ascii',0,4),'KGY1');
  assert.equal(data.length,4+919*17);
  const cells=new Set(),positions=new Set(),counts=[0,0,0];
  for(let i=4;i<data.length;i+=17){
    const x=data.readInt32LE(i)/10,z=data.readInt32LE(i+8)/10;
    assert.ok(!positions.has(x+','+z));
    positions.add(x+','+z);
    cells.add(Math.floor(x/256)*8192+Math.floor(z/256));
    ++counts[data[i+16]];
    assert.ok(Math.hypot(data.readInt8(i+14),data.readInt8(i+15))<=28);
  }
  assert.deepEqual(counts,[299,318,302]);
  const src=read('app-ext/north-world.js').toString();
  const gate=src.match(/const yardCells=new Set\(\[([^\]]+)\]\)/);
  assert.deepEqual(gate[1].split(',').map(Number),[...cells].sort((a,b)=>a-b));
}

// An older loader should never mistake a delta plane for raw geometry.
assert.equal(atlas.detail,undefined);
assert.throws(()=>unpackDetail(new Uint8Array(13)),/length/);
assert.throws(()=>detailPlanes(Buffer.alloc(38)),/triangle/);
const triangle=Buffer.concat([Buffer.alloc(13,255),Buffer.alloc(13,0),Buffer.alloc(13,1)]);
assert.deepEqual(detailPlanes(triangle),Buffer.from(Array.from({length:39},(_,i)=>i%3?1:255)));
assert.ok(triangle.equals(unpackDetail(detailPlanes(triangle))));
const streams = new Map(), slopes=new Map(), platforms=new Map(), details=new Map(), counts=new Map();
for(const s of atlas.sites) {
  const key=s.pack || (s.city?'cities':'models');
  if(!streams.has(key))streams.set(key,[]);
  const group=streams.get(key);
  if(group.length)assert.equal(s.finish,atlas.sites.find(p=>p.key===group[0]).finish,key);
  group.push(s.key);
}
assert.equal(new Set(atlas.sites.map(s=>s.key)).size,atlas.sites.length);
// Loading the shipped meshes alone misses broken imports and missing
// recipes. Check the complete generator registry without rebuilding it.
const groups=modelGroups(atlas.sites);
assert.deepEqual(new Set(groups.map(([key])=>key)),new Set(streams.keys()));
for(const [key,group,recipes] of groups){
  assert.deepEqual(group.map(p=>p.key),streams.get(key),key);
  for(const p of group)assert.equal(typeof recipes[p.key],'function','Missing model '+p.key);
}
// A missing detail file must leave a usable room. Test the shipped
// triangles at the collision surfaces, including the entrance sightline.
// The district already blocks solid furniture while optional detail is still loading.
// Cast in the shipped 2 cm vertex stream, inside each room, in both levels.
function checkStationSurfaces(entry,level,source,offset,count){
  const tag=entry.key+' '+level,vertices=[];
  for(let i=offset;i<offset+13*count;i+=13)
    vertices.push(new THREE.Vector3(source.readInt16LE(i)/50,source.readInt16LE(i+2)/50,source.readInt16LE(i+4)/50));
  const ray=new THREE.Ray(),hit=new THREE.Vector3();
  function surface(x,z,y,dx=0,dz=0){
    const r=Math.hypot(dx,dz)||.04;
    ray.origin.set(x+dx,y+(dx||dz?0:r),z+dz);
    ray.direction.set(-dx,dx||dz?0:-r,-dz).normalize();
    for(let i=0;i<vertices.length;i+=3){
      if(ray.intersectTriangle(vertices[i],vertices[i+1],vertices[i+2],false,hit)
        &&hit.distanceTo(ray.origin)<=2*r)return true;
    }
    return false;
  }
  function test(x,z,y,dx,dz){
    const solid=entry.colliders.some(([t,b,...ring])=>y<=t+.1 && (b==null||y>=b-.1) && pointInPoly(x,z,ring));
    assert.ok(solid,tag+' missing obstacle at '+[x,z,y]);
    assert.ok(surface(x,z,y,dx,dz),tag+' missing mesh at '+[x,z,y]);
  }
  if(entry.key==='sinuiju'){
    test(.815-10.21,5.395,1.908);
    test(.815+10.156,6.43,1.943);
    for(const s of [-1,1]){
      for(const z of [-4.477,.793])test(.815+s*5.437,z,1.448);
      test(.815+s*10.235,-2.487,1.448);
      test(.815+s*2.671,-8.804,2,0,.15);
      test(.815+s*3.764,-6.122,1.974);
    }
    test(.815-3.167,.791,1.591);
    test(.815+3.077,-4.431,1.519);
    for(const x of [-17.08,-5.72,5.72,17.08])test(x+.61,-15.26,1.39);
    test(11.812,-15.517,1.567);
    test(1.2,-40.865,1.668);
    assert.ok(!surface(.815,-8.8,2,0,.5),tag+' blocked platform exit');
  }
  if(entry.key==='sinuijuMuseum'){
    for(const s of [-1,1]){
      for(const j of [5.805,10.071])test(-3.55+s*j,29.941,1.966);
      for(const j of [5,14])test(-3.55+s*j,19.41,1.516);
      test(9.63+s*8.85,-18.968,1.428);
      test(9.63+s*(8.85-3.878+.08),-19.403,1.516);
    }
    test(-3.55-7.294,25.206,1.754);
    test(-3.55+7.294,25.206,1.763);
    for(const x of [-25.591,-14.56,18.491])test(x,13.352,1.45);
  }
  if(entry.key==='sinuijuInn'){
    test(7.62,3.981,1.584);
    for(let i=0;i<5;i++)test(1.626+i*.65,3.634+i%2*.41,1.31);
    for(const z of [2.12,5.736])test(-5.263,z-.08,1.066);
    test(-5.263,3.836,1.085);
    for(const x of [15.538,19.557,23.542])for(const z of [2.311,5.596]){
      test(x,z,1.434);
      for(const s of [-1,1])test(x,z+s*.89,1.132);
    }
  }
  if(entry.key==='sinuijuReading'){
    for(const s of [-1,1]){
      test(s*4.156,10.985,1.066);
      for(const z of [-6.452,-.272,6.292])test(s*6.637,z,2,.3,0);
      for(const z of [-3.259,2.864])assert.ok(!surface(s*6.637,z,2,.3,0),tag+' blocked cross aisle');
      test(s*3.843,-7.236,2.658);
    }
    for(const x of [-10.634,-15.016,-19.398,-22.631])for(const z of [-4.269,4.27])test(x,z,2.658);
    for(const x of [11.162,19.526])for(const z of [-7.183,7.177])test(x,z,2.658);
    for(const x of [11.182,19.566])for(const z of [-3.056,3.067]){
      test(x,z,1.368);
      for(const s of [-1,1])test(x,z+1.075*s,1.07);
    }
    test(0,-2.19,1.56);
    test(0,-6.041,2.02,.65,0);
  }
  if(entry.key==='sinuijuSquare')for(const s of [-1,1]){
    for(const j of [19.116,24.171])test(s*j,13.674,.466);
    for(const j of [-1,1])test(11.174*s+j*3.143,-21.125,.494);
    for(const z of [-18.214,1.784,22.68])test(s*26.511,z,.4,.3,0);
    for(const i of [0,1])test(s*(2.478+3.811*i),12.022,.895+(i?.696:.852)*1.85,0,.35);
  }
  if(entry.key==='yanggakdo'){
    const hall=(x,z,y)=>test(7.28+(x-z)*Math.SQRT1_2,51.31+(x+z)*Math.SQRT1_2,y);
    for(let i=0;i<30;i++)hall(-24.061,-3.355-(i+.5)*.353,.123+(i+1)*(5.037-.123)/30);
    for(let i=0;i<4;i++)hall(-18.007+i*3.221,-13.357,level==='near'?1.315:1.28);
    for(const z of [-13.513,-6.142]){
      hall(18.853,z,.532);
      for(const s of [-1,1])hall(18.853,z+s*1.596,.528);
    }
    for(const s of [-1,1])hall(12.148+s*1.092,-17.966-.093,.988);
  }
}
function checkInteriorSurfaces(entry,level,source,offset,count){
  const vertices=[];
  for(let i=offset;i<offset+count*13;i+=13)
    vertices.push(new THREE.Vector3(source.readInt16LE(i)/50,source.readInt16LE(i+2)/50,source.readInt16LE(i+4)/50));
  const ray=new THREE.Ray(),point=new THREE.Vector3(),tag=entry.key+' '+level;
  function hits(x,y,z,length,forward=false){
    ray.origin.set(x,y,z);
    ray.direction.set(0,forward?0:-1,forward?1:0);
    for(let i=0;i<count;i+=3)
      if(ray.intersectTriangle(vertices[i],vertices[i+1],vertices[i+2],false,point)
          &&point.distanceTo(ray.origin)<=length)return true;
    return false;
  }
  const top=(x,y,z)=>assert.ok(hits(x,y+.04,z,.08),tag+' missing surface '+[x,y,z]);
  if(entry.key==='kaestamp'){
    // The camera arm crosses the threshold. Check both meshes directly so
    // a quick detail download cannot hide a solid wall in the base model.
    for(const x of [-1.48,-.5,.48])assert.ok(!hits(x,1.9,2.72,7,true),tag+' camera blocked');
    // Sample both halves of the forecourt quads. At the diagonal a
    // reversed winding would leave a triangular gap undetected.
    for(const i of entry.treads){
      const [y,,x0,z0,,,x2,z2]=entry.colliders[i];
      if(y===.065)for(const t of [.25,.75])top(x0+(x2-x0)*t,y,(z0+z2)/2);
    }
    top(-.5,.301,2.72);
    top(-.5,.302,6.97);
    top(-.5,1.073,-4.687);
    for(const d of [-3.446,3.446])top(-.5+d,1.154,.591);
  }
  if(entry.key==='masikryongHotel'){
    for(const x of [-32.53,-31.53,-30.53])
      assert.ok(!hits(x,2.36,39,9,true),tag+' blocked front door');
    top(-31.53,4.99,18.88);
    top(-31.53,2.03,20.11);
  }
  if(entry.key==='masikLodge'){
    const tables=entry.colliders.filter(([t,b])=>b!=null&&Math.abs(t-b-1.132)<.001);
    assert.equal(tables.length,31,tag);
    for(const [,y,x0,z0,x1,z1,x2,z2] of tables){
      const x=(x0+x2)/2,z=(z0+z2)/2;
      top(x,y+.736,z);
      // The two seats lie on the long axis of this rotated footprint.
      for(const s of [-.873,.873])top(x+s*(x2-x1)/2.19,y+.48,z+s*(z2-z1)/2.19);
    }
  }
  if(entry.key==='masikBase'){
    top(4.11,1.658,0);
    top(-16.581,1.773,-22.119);
  }
  if(entry.key==='masikPeak'){
    top(-3.162,1.658,17.42);
    top(18.436,.926,-6.392);
  }
  for(const i of entry.treads){
    const [y,,x0,z0,,,x2,z2]=entry.colliders[i];
    top((x0+x2)/2,y,(z0+z2)/2);
  }
}
for (const [key,wanted] of streams) {
  const models = inflate(key), start=4+models.readUInt32LE(0);
  const entries = JSON.parse(models.subarray(4,start));
  assert.deepEqual(entries.map(e=>e.key),wanted);
  let bytes=0;
  for (const entry of entries) {
    if(entry.treads)platforms.set(entry.key,entry.treads.map(i=>entry.colliders[i]));
    assert.equal(entry.detail?.hash,atlas.detailPlanes[entry.key]);
    let extra;
    if(entry.detail){
      assert.deepEqual(entry.near,entry.far);
      assert.equal(entry.nearShine,entry.farShine);
      const {hash,count,shine}=entry.detail;
      entry.near=[0,count];
      entry.nearShine=shine;
      assert.match(hash,/^[0-9a-f]{16}$/);
      const path='north/detail/'+hash+'.bin',data=read(path);
      assert.equal(createHash('sha256').update(data).digest('hex').slice(0,16),hash);
      details.set(entry.key,path);
      extra=Buffer.from(unpackDetail(inflateRawSync(data)).buffer);
      assert.equal(extra.length,count*13);
    }
    counts.set(entry.key,[entry.far[1],entry.near[1]]);
    if(entry.motion){
      const expected=entry.key==='songdowonAquarium'?3:entry.key==='kaesonPark'?4:0;
      assert.ok(expected>0,entry.key);
      assert.equal(entry.motion.length,expected);
      let end=0;
      for(const {start,pivot,axis,period} of entry.motion){
        assert.ok(start%3===0 && start>end && start<entry.near[1]);
        assert.ok([...pivot,...axis,period].every(Number.isFinite));
        assert.ok(Math.abs(Math.hypot(...axis)-1)<.0001);
        end=start;
      }
      movingParts.set(entry.key,entry.motion);
    }
    if(entry.turf){
      for(const [i,n] of entry.turf.entries()) {
        if(n==null)continue;
        const end=entry.leaves?.[i]??counts.get(entry.key)[i];
        assert.ok(n>0&&n%3===0&&n<end,'Turf overlaps leaves '+entry.key);
      }
      grassRanges.set(entry.key,entry.turf);
    }
    if(entry.leaves) {
      assert.ok(!entry.farShine && !entry.nearShine);
      for(const [i,n] of entry.leaves.entries()){
        if(n==null)continue;
        assert.ok(n>0 && n%3===0 && n<counts.get(entry.key)[i],entry.key);
      }
      crowns.set(entry.key,entry.leaves);
    }
    for (const level of ['far','near']) {
      const [offset,count]=entry[level];
      const outside=level==='near' && extra;
      const source=outside || models.subarray(start);
      if(!outside)assert.equal(offset,bytes);
      assert.ok(count>0 && count%3===0);
      if(key==='masikryong'||key==='masik-ski'||entry.key==='kaestamp')checkInteriorSurfaces(entry,level,source,offset,count);
      if(central.has(entry.key) || key!=='models' && key!=='cities') {
        // Quantisation must not erase fine reliefs or leave a zero normal.
        for(let i=offset,end=i+count*13;i<end;i+=39){
          const u=source.readInt16LE(i),v=source.readInt16LE(i+2),w=source.readInt16LE(i+4);
          const a=source.readInt16LE(i+13)-u,b=source.readInt16LE(i+15)-v,c=source.readInt16LE(i+17)-w;
          const x=source.readInt16LE(i+26)-u,y=source.readInt16LE(i+28)-v,z=source.readInt16LE(i+30)-w;
          if(a*y===b*x && c*x===a*z && b*z===c*y)assert.fail('Collapsed face '+entry.key);
        }
      }
      if(key==='sinuiju'||key==='sinuiju-square'||entry.key==='yanggakdo')
        checkStationSurfaces(entry,level,source,offset,count);
      if(entry.key==='square'){
        // A change to the walking surface must also reach both shipped meshes.
        const y=atlas.sites.find(p=>p.key==='square').y;
        const hit=new THREE.Vector3(),down=new THREE.Vector3(0,-1,0);
        const vertex=i=>new THREE.Vector3(source.readInt16LE(i)/50,source.readInt16LE(i+2)/50,source.readInt16LE(i+4)/50);
        for(const v of [185,217,247]){
          const ray=new THREE.Ray(new THREE.Vector3(front(v)-8,0,v),down);
          let paving;
          for(let i=offset;i<offset+count*13;i+=39){
            if(ray.intersectTriangle(vertex(i),vertex(i+13),vertex(i+26),false,hit)){
              paving=y+hit.y;
              break;
            }
          }
          assert.ok(Math.abs(paving-land.level)<.011,level+' promenade height at '+v+' is '+paving);
        }
      }
      if(entry.key==='hwasonggak'){
        // A missing detail stream must not turn solid tables or open door
        // leaves into invisible walls. Match a top face to each footprint.
        const missing=new Set(entry.colliders.filter(([top,low])=>low==null && (top===2.485 || top===6.32)));
        assert.equal(missing.size,28);
        for(let i=offset;missing.size && i<offset+count*13;i+=39){
          const h=source.readInt16LE(i+2);
          if((h!==110 && h!==313) || source.readInt16LE(i+15)!==h || source.readInt16LE(i+28)!==h)continue;
          const x=(source.readInt16LE(i)+source.readInt16LE(i+13)+source.readInt16LE(i+26))/150;
          const z=(source.readInt16LE(i+4)+source.readInt16LE(i+17)+source.readInt16LE(i+30))/150;
          for(const box of missing){
            const [top,,...ring]=box;
            if(Math.abs(top-h/50)<.31 && pointInPoly(x,z,ring))missing.delete(box);
          }
        }
        assert.equal(missing.size,0,level+' invisible Hwasonggak furniture '+JSON.stringify([...missing]));
      }
      if(key==='changjon'){
        const plan=changjon[entry.key],heights=new Set();
        assert.equal(entry.colliders.length,plan.length*2);
        for(let i=offset;i<offset+count*13;i+=13)heights.add(source.readInt16LE(i+2));
        for(const [i,[name,x,z,y,,levels,h,outline]] of plan.entries()){
          const [top,,...ring]=entry.colliders[i*2];
          assert.ok(heights.has(Math.round((y+h)*50)),level+' roof '+name);
          assert.ok(levels>=15&&levels<=45&&top<y+h&&top>y+h-5);
          assert.equal(ring.length,outline.length*2);
          assert.ok(pointInPoly(x,z,ring),'Missing tower '+name);
          if(name==='5'&&level==='near'){
            // The generic facade no longer has a footprint. Check the
            // replacement lettering on the road side of the curved wall.
            const a=plan[i][4]*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
            let lettering=0;
            for(let j=offset;j<offset+count*13;j+=13){
              const h=source.readInt16LE(j+2)/50-y;
              if(h<2.92||h>3.76)continue;
              const u=source.readInt16LE(j)/50-x,v=source.readInt16LE(j+4)/50-z;
              if(Math.abs(u*c+v*s+.14)<1.22&&Math.abs(v*c-u*s-11.32)<.024)lettering++;
            }
            assert(lettering>=84,'Missing restaurant sign at Changjon 5');
          }
        }
      }
      if(entry.key==='rungnaDolphin'&&level==='near'){
        let seats=0;
        for(let i=offset+6;i<offset+count*13;i+=13){
          const c=source.readUIntBE(i,3);
          if(c===0xc63b2c||c===0xca432e)seats++;
        }
        assert.equal(seats,1460*6,'Each red seat must retain its two pan triangles');
      }
      if(entry.key==='unha'){
        // The two storeys behind the entrance glazing share a cornice.
        // Every residential band above them must survive in both meshes.
        const levels=new Set();
        for(let i=offset;i<offset+count*13;i+=13)levels.add(source.readInt16LE(i+2));
        for(const [first,last,base,top] of [[2,29,10,110],[29,41,110,155],[41,53,155,197.74]]){
          for(let i=first;i<=last;i++){
            const height=base+(i-first)/(last-first)*(top-base);
            assert.ok(levels.has(Math.round(height*50)),level+' Unha floor '+i);
          }
        }
        assert.equal(Math.max(...levels),230*50);
      }
      if(entry.key==='miraeResidences'){
        // The side block, two-storey shops and all three roofs retain
        // their distinct elevations when the near mesh is replaced.
        const heights=new Set();
        for(let i=offset;i<offset+count*13;i+=13)heights.add(source.readInt16LE(i+2));
        for(const h of [10,70,120,148,172])assert.ok(heights.has(h*50),level+' Mirae roof '+h);
        if(level==='far')assert.ok(count<=1800*3,'Mirae housing triangle budget');
      }
      if(entry.key==='miraeScience'){
        const heights=new Set();
        for(let i=offset;i<offset+count*13;i+=13)heights.add(source.readInt16LE(i+2));
        for(const h of [15,22,28,35,42.84])assert.ok(heights.has(Math.round(h*50)),level+' Mirae rotundas '+h);
        assert.ok(count<=(level==='near'?38000:5600)*3,level+' Mirae rotundas triangle budget');
      }
      if(!outside)bytes+=count*13;
    }
    if(entry.nearShine!=null)for(const level of ['near','far']){
      const k=entry[level+'Shine'];
      assert.ok(k>0 && k<entry[level][1] && !(k%3));
    }
    if(entry.inclines){
      const taken=new Set([...(entry.treads||[]),...(entry.lofts||[])]);
      slopes.set(entry.key,entry.inclines.map(([i,delta])=>{
        assert.ok(!taken.has(i) && Number.isFinite(delta) && Math.abs(delta)<=.2);
        taken.add(i);
        const [h,low,...pts]=entry.colliders[i];
        assert.ok(pts.length===8 && low===null);
        return [h-Math.max(0,delta),delta,...pts];
      }));
    }
    if(entry.key==='chongjinWalk'){
      assert.ok(extra && !entry.nearShine && !entry.farShine);
      assert.ok(entry.far[1]<=2200*3 && entry.near[1]<=9800*3);
      assert.equal(entry.treads.length,48,'five central beds, 32 side plots and eleven chords');
      assert.equal(entry.colliders.filter(([h])=>h===4.96).length,12,'double lamps');
      assert.equal(entry.colliders.filter(([h])=>h===.972).length,24,'benches');
      assert.ok(entry.near[1]*44+699048<2e6,'buffers and both mipmapped 256 px sheets');
    }
    if(entry.key==='inpungwon'){
      assert.ok(extra && !entry.nearShine && !entry.farShine);
      assert.ok(entry.far[1]<=2200*3 && entry.near[1]<=9800*3);
      assert.equal(entry.treads.length,11,'porch and ten steps');
      const stairs=entry.treads.map(i=>entry.colliders[i][0]);
      assert.equal(stairs[0],1.62);
      for(let i=1;i<=10;i++)assert.ok(Math.abs(stairs[i]-.162*i)<.001);
      assert.ok(entry.near[1]*44+699048<2e6,'two mipmapped 256 px sheets and buffers');
    }
    if(entry.key==='jangchonwon'){
      assert.ok(extra && !entry.nearShine && !entry.farShine);
      assert.ok(entry.far[1]<=2800*3 && entry.near[1]<=9400*3);
      assert.equal(entry.colliders.filter(([,low])=>low!=null).length,2,'roof over the passage');
      assert.equal(entry.colliders.filter(([h])=>h===1.06).length,2,'both water lines');
      assert.equal(entry.near[1]*44+699048<2e6,true,'buffers and two mipmapped 256 px sheets');
    }
    if(entry.key==='chongjinTheatre'){
      assert.ok(extra && entry.nearShine && entry.farShine);
      assert.ok(entry.far[1]<=2200*3 && entry.near[1]<=18000*3);
      assert.equal(entry.treads.length,37);
      const steps=entry.treads.slice(3).map(i=>entry.colliders[i][0]);
      for(const flight of [steps.slice(0,17),steps.slice(17)]){
        assert.equal(flight[0],2.56);
        assert.ok(Math.abs(flight.at(-1)-.16)<.001);
        for(let i=1;i<flight.length;i++)assert.ok(flight[i-1]-flight[i]<=.161);
      }
    }
    if(entry.key==='tv'){
      assert.ok(entry.nearShine && entry.farShine && extra);
      assert.ok(entry.far[1]<=1000*3 && entry.near[1]<=28000*3);
      for(const level of ['near','far']){
        const [offset,count]=entry[level],mesh=level==='near'?extra:models.subarray(start);
        const radii=new Map();
        let top=0;
        for(let i=offset;i<offset+count*13;i+=13){
          const h=mesh.readInt16LE(i+2)/50;
          const r=Math.hypot(mesh.readInt16LE(i),mesh.readInt16LE(i+4))/50;
          radii.set(h,Math.max(radii.get(h)||0,r));
          top=Math.max(h,top);
        }
        assert.equal(top,150);
        assert.ok(radii.get(99.54)>8.9 && radii.get(105.6)<7.76);
        for(const d of [34.5,65,67.5,85])assert.ok(radii.get(d+.9)>3.8);
      }
    }
    if(entry.key==='pyongyangMaternity'){
      assert.ok(entry.far[1]<=3000 && entry.detail.count<=81000);
      assert.ok(entry.treads.length===21 && entry.inclines.length>40);
    }
    for(const t of entry.treads || [])assert.equal(entry.colliders[t].length,10);
    for(const i of entry.lofts || []) {
      assert.ok(entry.colliders[i].length===10 && entry.colliders[i][1]!=null);
      assert.ok(!entry.treads?.includes(i),'An elevated floor cannot seal its passage');
    }
    if(entry.key==='station'){
      // The forecourt travels with the station detail file. A rebuild
      // must update the parked bodies and their collision rings together.
      const cabs=new Model({key:'station'},true);
      stationTaxis(cabs);
      const body=cabs.finish();
      assert.equal(cabs.obstacles.length,3);
      assert.ok(body.length>0 && body.equals(extra.subarray(0,body.length)));
      assert.deepEqual(entry.colliders.slice(0,3),cabs.obstacles);
      const far=new Model({key:'station'},false);
      stationTaxis(far);
      assert.equal(far.data.length,0);
    }
    if(entry.key==='jongbang')assert.equal(entry.lofts?.length,3);
    if(entry.key==='hoemunStones'){
      // Three rows of eight basalt supports rise above the earthen base.
      const stones=entry.colliders.filter(([top,,x,z])=>top>1.1 && Math.abs(x)<6 && Math.abs(z)<7);
      assert.equal(stones.length,24);
      for(const x of [-3.9,0,3.9])for(let j=0;j<8;j++){
        assert.ok(stones.some(([,,...ring])=>pointInPoly(x,-5+j*10/7,ring)),'Hoemun-ri missing stone '+[x,j]);
      }
    }
    if(entry.key==='kumgwangGate'||entry.key==='songhwaWest'){
      assert.ok(entry.lofts?.length>0,'Lost the passage under '+entry.key);
    }
    if(['chollima','haebang'].includes(entry.key)){
      assert.ok(entry.near[1]>2*entry.far[1] && entry.nearShine>0);
      for(const level of ['near','far']){
        const [offset,count]=entry[level],source=level==='near'&&extra||models.subarray(start);
        let h=-Infinity;
        for(let i=offset;i<offset+count*13;i+=13)h=Math.max(h,source.readInt16LE(i+2)/50);
        assert.ok(Math.abs(h-(entry.key==='chollima'?46:30))<.04,'Ridge profile '+entry.key+' '+h);
      }
    }
    for(const [top,low,...xy] of entry.colliders) {
      assert.ok(Number.isFinite(top) && (low==null || low<top) && xy.length>=6 && xy.length%2===0 && xy.every(Number.isFinite));
    }
  }
  assert.equal(bytes+start,models.length,key);
}
assert.equal(details.size,Object.keys(atlas.detailPlanes).length);
assert.deepEqual(new Set(details.values()),new Set(
  readdirSync(new URL('../../public/north/detail/',import.meta.url)).map(f=>'north/detail/'+f)));
console.log(details.size,'near model files verified');
const requests = [];
globalThis.fetch = async path => {
  requests.push(String(path));
  try { return new Response(path instanceof URL && path.protocol==='file:'?readFileSync(path):read(path)); }
  catch { return new Response(null, { status: 404 }); }
};
const manifest = JSON.parse(read('chunks/manifest.json'));
const w = createKoreaStreamer({ manifest, assetUrl: s => s, scene: null });
await w.readyP;
const original = w.kov;
assert.equal(w.north, null);
assert.equal(requests.filter(url=>url.startsWith('north/')).length,0);
assert.equal(w.detectRegion(37.57,126.98)?.countryCode === 'KP', false);
const [first,second]=await Promise.all([w.enableNorth(),w.enableNorth()]);
assert.ok(first === second && w.north === first);
assert.equal(requests.filter(url=>url==='north/surface.bin').length,1);
assert.ok(w.kov.nx*w.kov.nz > original.nx*original.nz);
const o = manifest.origin, xy = (lat, lon) => [(lon-o.lon)*o.kx, (o.lat-lat)*o.kz];
const sample = async (a, b) => {
  const [x,z] = xy(a,b), tx = Math.floor(x/1000), tz = Math.floor(z/1000);
  const { heights, cover } = decodeTerrainTile(await w.buildTerrain(tx,tz));
  const q = Math.round((x-tx*1000)/10)+2 + (Math.round((z-tz*1000)/10)+2)*105;
  return [heights[q],cover[q],w.getLakeData(tx,tz)?.pos?.length || 0];
};
assert.ok(w.north);
// Distinct road pages on both sides of the origin. Only a tagged
// class 5 entrance can acquire wheel marks. The side table is optional.
{
  const {fit}=await import('../../public/app-ext/north-cart-traces.js');
  const loads=()=>requests.filter(p=>p==='north/cart-roads.bin').length;
  assert.equal(loads(),0);
  assert.equal(w.north.cartRoads(0,0),undefined);
  for(const [tx,tz,kind] of [[97,-334,1],[96,-522,2],[-40,-174,3],[-83,-96,1]]){
    const decoded=decodeChunk((await w.buildChunk(tx,tz)).raw);
    const job=w.north.cartRoads(tx,tz);
    assert.ok(job?.list.length);
    fit(decoded.roads,job.list);
    const marks=decoded.roads.filter(r=>r.trackBed);
    assert.equal(marks.length,job.list.length);
    assert.ok(marks.some(r=>r.trackBed===kind));
    assert.ok(marks.every(r=>r.c===5&&!(r.flags&1)&&r.flags>>6!==1));
  }
  assert.equal(loads(),1);
}

const inside=await locate(), grid=inflate('surface');
const x0=grid.readInt32LE(4), z0=grid.readInt32LE(8);
const nx=8*grid.readUInt16LE(12), nz=8*grid.readUInt16LE(14);
const start=16+7*nx*nz/64;
// Every cell, including islands and the holes between them. An overzealous
// coarse reject would let a player cross the line without asking.
for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const x=x0+i*250,z=z0+j*250, owned=!!grid[start+j*nx+i];
  if(inside(x,z)!==owned || (owned&&!possible(x+249,z+249)))
    assert.fail('Unreachable border cell '+[x,z]);
}
const pins=JSON.parse(read('data/peninsula.json'));
assert.deepEqual(pins.cities,atlas.cities);
assert.deepEqual(pins.places.map(r=>r[0]),[...atlas.places.map(r=>r[0]),...atlas.sites.map(p=>p.name)]);
for (const [, ,a,b] of [...pins.cities,...pins.places]) assert.ok(inside(...xy(a,b)));
for(const p of [[37.57,126.98],[38.205,128.591],[37.89,126.742],[38.15,127.308],[37.96,124.68],[37.66,125.7]])
  assert.ok(!inside(...xy(...p)),p);
// Test the occupied cell and both edges of its neighbours. A tiny
// lighthouse island can disappear in the ordinary 250 m coast sampling.
for(const [key,code] of [['pibaldo',14],['jamaedo',5],['suundo',3]]){
  const p=atlas.sites.find(p=>p.key===key);
  const [x,z]=xy(p.lat,p.lon);
  const a=Math.floor((x-x0)/250),b=Math.floor((z-z0)/250);
  assert.equal(grid[start+nx*b+a],code);
  assert.equal(p.city,atlas.provinces[code]);
  assert.ok(inside(...xy(...p.view)));
  for(let j=b-2;j<=b+2;j++)for(let i=a-2;i<=a+2;i++){
    const land=!!grid[start+nx*j+i];
    for(const u of [.002,125,249.998])for(const v of [.002,125,249.998]){
      assert.equal(inside(x0+i*250+u,z0+j*250+v),land,key);
    }
  }
}
assert.equal(w.north.regions.length,28);
assert.equal(w.regions.length,134);
assert.equal(w.places.length,97);
assert.equal(w.detectRegion(39.0197,125.7533).countryCode,'KP');
assert.notEqual(w.detectRegion(37.57,126.98)?.countryCode,'KP');
assert.equal(w.detectRegion(37.9717,126.5528).countryCode,'KP');
assert.equal(w.north.has(...xy(37.9478,127.0739)),false);
assert.equal(w.north.has(...xy(37.57,126.98)),false);
const river = await sample(39.01832,125.76023);
const island = await sample(39.049697,125.77534);
const py = await sample(39.0197,125.75336);
const peak = await sample(41.9934043,128.0783021);
console.log({ river, island, py, peak });
assert.equal(river[1],3);
assert.ok(river[2] > 0);
assert.ok(island[0] < 16 && island[1] !== 3);
assert.ok(peak[0] > 2600);
assert.equal(w.north.walls(0,0),undefined);
assert.equal(w.north.skipProps('hanok-roofs',0,0),false);
const profiles=new Set();
for (const p of w.north.regions) {
  assert.equal(w.detectRegion(p.lat,p.lon).countryCode,'KP',p.sigungu);
  const tx = Math.floor(p.x/500), tz = Math.floor(p.z/500);
  assert(w.hasLandChunk(tx, tz));
  const c = decodeChunk((await w.buildChunk(tx,tz)).raw);
  assert(c.buildings.length || c.roads.length, p.sigungu);
  assert.equal(w.north.walls(tx,tz),facade(atlas,tx,tz));
  assert.ok(w.north.skipProps('hanok-roofs',tx,tz));
  for(const b of c.buildings) profiles.add(b.flags>>>6);
  if (p.en === 'Pyongyang') console.log(p.en,c.buildings.length,c.roads.length);
}
for(const shape of [0,1,2])assert.ok(profiles.has(shape),'missing roof profile '+shape);
const sites = Object.fromEntries(w.north.sites.map(s=>[s.key,s]));
function world(p,u,v) {
  const a=p.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return [p.x+c*u-s*v,p.z+s*u+c*v];
}
for(let i=1;i<seaWalk.length;i++) {
  const [x,z]=seaWalk[i-1], [a,b]=seaWalk[i];
  for (let t=0;t<=1;t+=.03125) {
    const p=world(sites.walkway,x+t*(a-x),z+t*(b-z));
    assert.equal(w.north.deck(...p),sites.walkway.y);
  }
}
assert.equal(w.north.deck(...world(sites.walkway,0,50)),undefined);
assert.equal(w.north.deck(...world(sites.wonsan,42,5)),sites.wonsan.y);
assert.equal(w.north.deck(...world(sites.wonsan,0,7)),undefined);
for (let z=shore[0][1]+1;z<shore.at(-1)[1];z+=3) {
  assert.equal(w.north.deck(...world(sites.square,front(z)-3,z)),land.level);
  assert.equal(w.north.deck(...world(sites.square,front(z)+2,z)),undefined);
}
// City and mountain shortcuts land at the same authored approaches as
// their detailed entries. Coordinate links still use the original position.
const cityKeys={
    평양:'square',개성:'namdae',원산:'walkway',신의주:'friendship',
    문천:'munchon',해주:'puyong',강계:'inpung',남포:'namphoStation',
    함흥:'hgrand',청진:'pohangPlaza',라선:'rajinHotel',혜산:'gwaegung',
    사리원:'folkstreet',회령:'hoeryongStation',송림:'songstad',삼지연:'samjiyonHotel',
    만포:'manpoRail',정주:'jongjuStation',구성:'kuju',안주:'paeksang',
    평성:'pyongsong',덕천:'tokchonStreet',김책:'songjinStation',
    순천:'sunchon',희천:'huichon',단천:'tanchon',개천:'kaechon',신포:'sinpho',
};
assert.deepEqual(new Set(Object.keys(cityKeys).map(k=>k+'시')),new Set(atlas.cities.map(c=>c[0])));
for (const [name,key] of Object.entries(cityKeys)) {
  const city=w.north.regions.find(v=>v.sigungu===name+'시'),s=sites[key];
  assert.ok(city && s,name);
  const expected=w.north.view(s.name,s.x,s.z);
  assert.ok(Math.hypot(city.x-expected[0],city.z-expected[1])<2500,name);
  for(const title of [name,city.sigungu,'북한 '+city.sigungu])
    assert.deepEqual(w.north.view(title,city.x,city.z),expected,title);
}
// The loading screen only takes a view's orientation within two metres.
// Check the actual coordinates in the pin list as well as the search aliases.
const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const menu=html.split('const NORTH = [')[1].split('];')[0];
const startPins=[...menu.matchAll(/\['([^']+)',\s*([\d.]+),\s*([\d.]+),/g)];
assert.equal(startPins.length,11);
for(const [,name,lat,lon] of startPins){
  const [x,z]=xy(+lat,+lon);
  const s=sites[name==='백두산'?'janggunPeak':cityKeys[name]];
  const view=w.north.view(name,x,z);
  assert.deepEqual(view,w.north.view(s.name,s.x,s.z),name);
  assert.ok(view && Math.hypot(x-view[0],z-view[1])<.1,name);
}
for (const s of w.north.sites) {
  const p=w.north.view(s.name,s.x,s.z);
  if (s.pack)assert.ok(p && s.estimated && s.en && s.city,s.name);
  assert.ok(p && p.every(Number.isFinite) && w.north.has(...p),s.name);
}
for (const [nx,nz] of [[-112,-161],[-111,-161],[-108,-161],[-112,-162],[-111,-162],
    [-108,-162],[-109,-162],[-109,-161],[39,-179],[40,-179],[-38,-46],[96,-491]]) {
  const [a,b,c] = await Promise.all([[nx,nz],[nx+1,nz],[nx,nz+1]].map(([x,z])=>w.buildTerrain(x,z).then(buf=>decodeTerrainTile(buf))));
  if(nz===-179 && (nx===39||nx===40)){
    // No stepped freshwater surface at the Jangdok causeway. The ocean
    // plane continues beneath the deck, while the western shore stays dry.
    for(let x=39800;x<=40880;x+=40){
      if(Math.floor(x/1000)!==nx)continue;
      for(let z=-178640;z<=(x<39880?-178520:-178480);z+=40){
        const k=2+(x-1000*nx)/10+105*(2+(z-1000*nz)/10);
        assert.equal(a.cover[k],3);
        assert.equal(a.heights[k],0);
      }
    }
    if(nx===39)assert.notEqual(a.cover[86+105*54],3);
  }
  for (const prop of ['heights','cover']) for(let i=0;i<105;i++) for(let j=0;j<5;j++){
    assert.equal(a[prop][i*105+100+j],b[prop][i*105+j]);
    assert.equal(a[prop][(100+j)*105+i],c[prop][j*105+i]);
  }
}
// Exercise the actual Three.js geometry, switching from the capital to
// smaller cities with no skyline layer, then leaving the map. Only paint is stubbed.
const scene = new THREE.Scene(), boxes = [];
const motion={matches:false};
globalThis.matchMedia=q=>q==='(prefers-reduced-motion: reduce)'?motion:{matches:false};
// Canvas gradient factories return an object. Validate its stop positions
// even when the geometric checks run without a browser or a GPU.
function gradient(...coords) {
  assert.ok(coords.every(Number.isFinite));
  return {addColorStop(t,colour){
    assert.ok(Number.isFinite(t) && t>=0 && t<=1);
    assert.ok(typeof colour==='string' && colour.length>0);
  }};
}
// A concrete shelter uses the lower right of the same 512 px sheet
// as the four landscape paintings. Exercise the actual generated pixels.
let paintedSlabs=0;
const ctx = new Proxy({
  createLinearGradient:gradient,createRadialGradient:gradient,
  createImageData(width,height){
    return {width,height,data:new Uint8ClampedArray(4*width*height)};
  },
  putImageData({width,height,data},x,y){
    if(width!==160||height!==92)return;
    assert.ok(x>=343 && x+width<=512 && y>=336 && y+height<478,
      'Keep the concrete off both paintings and the solid white sample');
    let low=255,high=0;
    for(let i=0;i<data.length;i+=4){
      assert.equal(data[i+3],255);
      low=Math.min(low,data[i]);high=Math.max(high,data[i]);
    }
    assert.ok(high-low>48,'Rain marks on the Haeju slab');
    paintedSlabs++;
  }
},
  {get:(o,k)=>o[k]??(()=>{})});
globalThis.document = { baseURI:new URL('../../public/',import.meta.url).href, createElement:()=>({ getContext:()=>ctx }) };
let closed=0, displayHour=12;
// Lazy scene modules receive only the exports included in the game bundle.
globalThis.__game = { THREE:runtimeThree, clockH:()=>displayHour };
globalThis.createImageBitmap=async blob=>{
  const file=Buffer.from(await blob.arrayBuffer());
  assert.equal(file.toString('ascii',8,12),'WEBP');
  assert.ok(file.length < 24000);
  return { close(){closed++} };
};
let arenaPanels=0,palacePanels=0,hallPanels=0,stationPanels=0,portPanels=0;
let pendingCorn;
let pendingFilm;
let pendingEdge;
let skiSigns=0,hotelSigns=0;
let sinuijuSigns=0;
let rajinSigns=0;
let courtPanels=0,stadiumPanels=0,hamPanels=0,bowlingPanels=0,iceSigns=0,wardSigns=0,hyesanSigns=0,riverSigns=0,squareSigns=0,shoreSigns=0,reefSigns=0,yardSigns=0,hallSigns=0,rungnaSigns=0,splashSigns=0,daesongSigns=0,yokjonSigns=0,hwasongSigns=0,gakSigns=0;
const local = await loadNorth({ toXZ:xy, scene, land, sampleTri,
  loadScenery:()=>import('../../public/app-ext/pyongyang.js'),
  loadTransit:()=>import('../../public/app-ext/north-transit.js'),
  loadStops:()=>import('../../public/app-ext/north-stops.js'),
  loadHeritage:async name=>{
    if(name==='north-corn-strings.js')return new Promise(resolve=>{pendingCorn=resolve;});
    if(name==='north-film.js')return new Promise(resolve=>{pendingFilm=resolve;});
    if(name==='north-skaters.js')return import('../../public/app-ext/north-skaters.js');
    if(name==='north-plaza.js')return import('../../public/app-ext/north-plaza.js');
    if(name==='north-chongjin-walk.js')return import('../../public/app-ext/north-chongjin-walk.js');
    if(name==='north-field-edges.js')return new Promise(resolve=>{pendingEdge=resolve;});
    if(name==='north-inpungwon.js')return import('../../public/app-ext/north-inpungwon.js');
    if(name==='north-jangchonwon.js')return import('../../public/app-ext/north-jangchonwon.js');
    if(name==='north-cycles.js')return import('../../public/app-ext/north-cycles.js');
    if(name==='north-court-walls.js')return import('../../public/app-ext/north-court-walls.js');
    if(name==='north-signals.js')return import('../../public/app-ext/north-signals.js');
    if(name==='north-fair.js')return import('../../public/app-ext/north-fair.js');
    if(name==='north-seafood.js')return import('../../public/app-ext/north-seafood.js');
    if(name==='north-anglers.js')return import('../../public/app-ext/north-anglers.js');
    if(name==='north-forecourt.js')return import('../../public/app-ext/north-forecourt.js');
    if(name==='north-park.js')return import('../../public/app-ext/north-park.js');
    if(name==='north-waiting.js')return import('../../public/app-ext/north-waiting.js');
    if(name==='north-grain-yards.js')return import('../../public/app-ext/north-grain-yards.js');
    if(name==='north-trains.js')return import('../../public/app-ext/north-trains.js');
    if(name==='north-trolley.js')return import('../../public/app-ext/north-trolley.js');
    // Count painted panels without dropping the factories used on approach.
    const part=await import('../../public/app-ext/'+name);
    const {paintHeritage}=part;
    if(!paintHeritage)return part;
    return {...part,paintHeritage(g,cell,lamps,art) {
      const painted=paintHeritage(g,cell,lamps,art);
      if(name==='north-regional.js' && cell===15 && art && painted)arenaPanels++;
      if(name==='north-sights.js' && cell===15 && art && painted)palacePanels++;
      if(name==='north-sosan-stadium.js' && cell===8 && painted)stadiumPanels++;
      if(name==='north-songdowon-hall.js' && [2,6,7,9].includes(cell) && painted)hallSigns++;
      if(name==='north-songdowon-field.js' && [3,6,11,15].includes(cell) && painted)yardSigns++;
      if(name==='north-songdowon-aquarium.js' && (cell===5 || cell>=9&&cell<=11) && painted)reefSigns++;
      if(name==='north-songdowon-shore.js' && cell>=8 && cell<=11 && painted)shoreSigns++;
      if(name==='north-masik-ski.js' && cell>0 && cell<=11 && painted)skiSigns++;
      if(name==='north-masikryong.js' && cell>=7 && cell<=15 && cell!==13 && painted)hotelSigns++;
      if(name==='north-sinuiju-square.js' && cell>0 && cell<=15 && painted)sinuijuSigns++;
      if(name==='north-rajin-square.js' && cell>0 && cell<=15 && painted)rajinSigns++;
      if(name==='north-hwasonggak.js' && cell>0 && cell<=15 && painted)gakSigns++;
      if(name==='north-hwasong-homes.js' && cell>0 && cell<=15 && painted)hwasongSigns++;
      if(name==='north-yokjon-store.js' && cell>0 && cell<=15 && painted)yokjonSigns++;
      if(name==='north-daesong-store.js' && cell>0 && cell<=15 && painted)daesongSigns++;
      if(name==='north-rungna-water.js' && cell>0 && cell<=13 && painted)splashSigns++;
      if(name==='north-rungna-park.js' && cell>0 && cell<=15 && painted)rungnaSigns++;
      if(name==='north-hyesan-square.js' && cell>=8 && cell<=12 && painted)squareSigns++;
      if(name==='north-ryanggang-river.js' && cell>=8 && cell<=11 && painted)riverSigns++;
      if(name==='north-hyesan-station.js' && cell>=8 && cell<=11 && painted)hyesanSigns++;
      if(name==='north-general-hospital.js' && cell>=8 && cell<=11 && painted)wardSigns++;
      if(name==='north-river-ice.js' && cell>=9 && cell<=11 && painted)iceSigns++;
      if(name==='north-gold-lane.js' && cell===11 && painted)bowlingPanels++;
      if(name==='north-hamhung-quarter.js' && cell===8 && painted)hamPanels++;
      if(name==='north-chongchun-courts.js' && cell===15 && painted)courtPanels++;
      if(name==='north-courts.js' && cell===15 && art && painted)hallPanels++;
      if(name==='north-relics.js' && cell===9 && art && painted)stationPanels++;
      if(name==='north-crafts.js' && cell===8 && art && painted)portPanels++;
      return painted;
    }};
  } });
const collider={ addExtra: list => boxes.push(...list), removeExtra(list) {
  for (const b of list) { assert.ok(boxes.includes(b)); boxes.splice(boxes.indexOf(b),1); }
} };
// Landing may finish on the base model. Advance frames without priming
// again so a missing or abandoned request still fails the near-mesh check.
async function displayedDetail(p,spot) {
  const end=performance.now()+8000;
  const [far,near]=counts.get(p.key);
  let obj=scene.getObjectByName(p.name);
  while(far!==near && obj?.geometry.attributes.position.count===far && performance.now()<end){
    await new Promise(resolve=>setTimeout(resolve,16));
    local.update(spot,new Map(),collider);
    obj=scene.getObjectByName(p.name);
  }
  return obj;
}
// A distant landing never requests the fine mesh. While that request is
// pending, an approach must preserve the silhouette and collision boxes.
// Turning away cancels just that detail, returning must still succeed.
{
  const p=sites.kaesimTemple, far={x:p.x+1240,z:p.z};
  const originalFetch=globalThis.fetch,detail=details.get(p.key);
  let cancelled=false,held=false;
  const load=async spot=>{
    await local.prime(spot.x,spot.z,collider);
    local.update(spot,new Map(),collider);
    return scene.getObjectByName(p.name);
  };
  const low=await load(far);
  assert.equal(low.geometry.attributes.position.count,counts.get(p.key)[0]);
  assert(!requests.includes(detail));
  const baseline=boxes.length;
  globalThis.fetch=(path,opts)=>{
    if(path!==detail)return originalFetch(path,opts);
    held=true;
    return new Promise((resolve,reject)=>opts.signal.addEventListener('abort',()=>{
      cancelled=true;
      reject(opts.signal.reason);
    },{once:true}));
  };
  const pending=local.prime(p.x,p.z,collider);
  local.update(p,new Map(),collider);
  assert(held);
  // A slow mesh must not trap the player on the loading screen. Keep
  // that request alive until leaving its district.
  let limit;
  try {
    const stalled=new Promise((_,reject)=>{
      limit=setTimeout(()=>reject(Error('Landing blocked by optional detail')),8000);
    });
    await Promise.race([pending,stalled]);
    assert(!cancelled);
  } finally { clearTimeout(limit); }
  local.update(p,new Map(),collider);
  assert.equal(scene.getObjectByName(p.name),low);
  assert.equal(boxes.length,baseline);
  await load(far);
  assert(cancelled);
  await pending;
  // Return and let the second request finish late. A stationary player
  // must see the detailed mesh without another teleport or download.
  let deliver;
  globalThis.fetch=(path,opts)=>path!==detail ? originalFetch(path,opts) :
    new Promise(resolve=>{deliver=()=>resolve(originalFetch(path,opts));});
  const waiting=await load(p);
  assert.equal(waiting.geometry.attributes.position.count,counts.get(p.key)[0]);
  assert.equal(boxes.length,baseline);
  globalThis.fetch=originalFetch;
  deliver();
  const high=await displayedDetail(p,p);
  assert.notEqual(high,waiting);
  assert.notEqual(high,low);
  assert.equal(high.geometry.attributes.position.count,counts.get(p.key)[1]);
  assert.equal(boxes.length,baseline);
  await load({x:p.x+p.near+34,z:p.z});
  await load(p);
  assert.equal(requests.filter(path=>path===detail).length,1);
}
assert.equal(sites.goeup.footprintEstimated,true);
assert.equal(requests.includes('north/station-art.webp'),false);
assert.equal(requests.includes('north/stops.bin'),false,'Mountain approach must not load city shelters');
assert(!requests.includes('north/stop-passengers.bin'));
assert(!requests.includes('north/fair-stall.bin'));
assert(!requests.includes('north/seomun-flowers.bin'));
assert(!requests.includes('north/okryu-signal.bin'));
assert(!requests.includes('north/hamhung-pair.bin'));
for (const id of ['kaesimTemple','namdae','station','square','walkway','wonsan','friendship','kwaksan','goeup','ryugyong']) {
  const p=sites[id], city=p.city || '평양';
  if(id==='walkway')displayHour=23;
  await local.prime(p.x,p.z,collider);
  local.update(p,new Map(),collider);
  assert.deepEqual(scene.children.filter(v=>v.visible && !v.name.startsWith('KP ')).map(v=>v.name),p.pack?[]:[city]);
  if(id==='square'){
    assert(!requests.includes('north/trolley.bin'));
    assert(!requests.includes('north/trolley-cars.bin'));
    assert(!requests.includes('north/hamhung-trolley.bin'));
    assert(!requests.includes('north/hamhung-trolley-cars.bin'));
  }
  if(id==='kaesimTemple'){
    assert(requests.includes('north/kaesim.bin'));
    assert(requests.includes(details.get(id)));
    assert(!requests.includes(details.get('mansu')));
    assert.equal(arenaPanels,0);
    assert(!requests.includes('north/py-arena.bin'));
    assert(!requests.includes('north/kae-city.bin'));
    assert(!requests.includes('north/station-art.webp'));
  }
  if(id==='namdae'){
    assert(requests.includes('north/kae-city.bin'));
    assert(!requests.includes('north/summit.bin'));
    assert(!requests.includes('north/sinuiju.bin'));
    assert(!requests.includes('north/hamhung.bin'));
    assert(!requests.includes('north/mansu.bin'));
  }
  const obj=scene.getObjectByName(p.name);
  assert.ok(obj?.geometry.boundingSphere.radius>1,p.name);
  assert.ok(Math.hypot(obj.position.x-p.x,obj.position.z-p.z)<.01);
  if (id==='namdae')assert(!requests.includes('north/station-art.webp'));
  if(id==='walkway'){
    // The first approach to the pier is already in range of the sitter.
    // Earlier cities and the closed waterfront must not request this model.
    assert(!requests.includes('north/shore-fishing.bin'));
    const [x,z]=local.view(p.name,p.x,p.z),positions=new Map(),spot=land.pierSpots[0];
    const point={x:p.x+spot.x,z:p.z+spot.z},name='KP seated angler';
    assert.equal(displayHour,23);
    local.update({x,z},positions,collider);
    assert(!requests.includes('north/shore-fishing.bin'));
    displayHour=12;
    for(let j=0;j<80&&!scene.getObjectByName(name);j++){
      local.update({x,z},positions,collider);
      await new Promise(done=>setTimeout(done,10));
    }
    local.update({x,z},positions,collider);
    const person=scene.getObjectByName(name);
    assert(person?.visible&&requests.includes('north/shore-fishing.bin'));
    assert(!scene.getObjectByName('KP standing angler'));
    const testDeck=visible=>{
      const around=new ChunkCollider();
      around.addExtra(boxes);
      assert.equal(!!around.push({...point},.27,p.y+.36),visible);
      // Follow each segment of the centre line with the angler and pail
      // present. A visitor in either direction must reach the next span.
      for(let j=1;j<seaWalk.length;j++){
        const [u,v]=seaWalk[j-1],[a,b]=seaWalk[j];
        const n=Math.ceil(Math.hypot(a-u,b-v)/.24);
        for(let t=0;t<=n;t++){
          const q={x:p.x+u+(a-u)*t/n,z:p.z+v+(b-v)*t/n};
          assert(!around.push(q,.36,p.y+.44),'Obstacle on the sea walk');
        }
      }
    };
    testDeck(true);
    displayHour=22;
    local.update({x,z},positions,collider);
    assert(!person.visible);
    testDeck(false);
    displayHour=12;
    local.update({x,z},positions,collider);
    assert(person.visible);

    // Moving 200 m releases each mesh independently. Both should read the
    // same file until we leave the waterfront, even on a return walk.
    const casts=()=>requests.filter(k=>k==='north/shore-fishing.bin').length;
    async function approach(i){
      const spot=land.pierSpots[i],q={x:p.x+spot.x-3,z:p.z+spot.z};
      const target=i?'KP standing angler':name;
      for(let j=0;j<80&&!scene.getObjectByName(target)?.visible;j++){
        local.update(q,positions,collider);
        await new Promise(done=>setTimeout(done,10));
      }
      assert(scene.getObjectByName(target)?.visible);
      assert(!scene.getObjectByName(i?name:'KP standing angler'));
    }
    const catchFile='north/wonsan-seafood.bin',stallName='KP Wonsan seafood';
    assert(!requests.includes(catchFile),'The bridge approach should not fetch the seafood table');
    const bay=land.seafoodBay(),path={x:p.x+bay.x,z:p.z+bay.z-4};
    displayHour=23;
    local.update(path,positions,collider);
    assert(!requests.includes(catchFile),'The closed stall should not load on arrival');
    displayHour=12;
    for(let j=0;j<80&&!scene.getObjectByName(stallName)?.visible;j++){
      local.update(path,positions,collider);
      await new Promise(done=>setTimeout(done,10));
    }
    assert(scene.getObjectByName(stallName)?.visible && requests.includes(catchFile));
    testDeck(false);
    await approach(1);
    testDeck(false);
    await approach(0);
    testDeck(true);
    assert.equal(casts(),1);
    local.update({x:p.x+550,z:p.z},positions,collider);
    assert(!scene.getObjectByName(stallName));
    assert(!scene.getObjectByName(name));
    await approach(0);
    assert.equal(casts(),2);
  }
  if(id==='wonsan')assert(!scene.getObjectByName('KP seated angler'));
  if (id==='station') {
    assert(requests.includes(details.get('station')));
    assert(!requests.includes(details.get('rungrado')),'Distant stadium detail at central station');
    const clock=scene.getObjectByName('Station clock');
    assert.equal(clock.count,8);
    const hands=clock.instanceMatrix.array;
    assert.ok([...hands].every(Number.isFinite));
    const dial=hands.slice();
    displayHour=15.25;
    local.update(p,new Map(),collider);
    for(let i=0;i<8;i++){
      const off=i*16;
      assert.notDeepEqual(hands.slice(off,off+16),dial.slice(off,off+16));
      assert.ok(Math.abs(hands[off+13]-33)<1.16);
    }
    displayHour=12;
  }
}
// A non-station panel must get both maps even with a plain regional pack loaded first.
await local.prime(sites.pyArena.x,sites.pyArena.z,collider);
assert.ok(arenaPanels>=2,'Indoor Stadium day and night panels');
// Use actual walking radius and shin clearance on the four stands. Check
// the aisles and both ends as well as every riser in both directions.
const walk=new ChunkCollider();
walk.addExtra(boxes);
for (const [x,z,yaw] of [[-81.25,-77.26,-.012],[-36.2,-77.86,-.022],[-36.2,118.2,Math.PI-.012],[-94.5,118.75,Math.PI-.007]]) {
  for(const u of [-14,0,14]) {
    let prev=12, high=12;
    for(let j=0;j<=220;j++){
      const v=Math.abs(110-j)*.05-2.28;
      const [a,b]=world(sites.square,x+u*Math.cos(yaw)-v*Math.sin(yaw),z+u*Math.sin(yaw)+v*Math.cos(yaw));
      const deck=local.deck(a,b) ?? 12;
      assert.ok(Math.abs(deck-prev)<.23,'step '+[x,z,u,v,deck,prev]);
      assert(!walk.push({x:a,z:b},.35,prev+.5),'blocked '+[x,z,u,v]);
      prev=deck;
      high=Math.max(high,deck);
    }
    assert.equal(high,14);
  }
}
for(const [u,v] of [[-59,-77],[-65,118]])for(const direction of [1,-1]){
  let prev=local.deck(...world(sites.square,u,v-4.2*direction)) ?? 12;
  for(let i=-42;i<=42;i++){
    const [x,z]=world(sites.square,u,v+direction*i*.1);
    assert(!walk.push({x,z},.35,prev+.5),'aisle '+[u,v,i]);
    const h=local.deck(x,z) ?? 12;
    assert.ok(Math.abs(prev-h)<.23,'aisle step '+[u,v,i]);
    prev=h;
  }
}
// Walk down the three boarding stairs and back. Crossing the short side
// gaps at either end must not drop a player into water or hit the rail.
for(const [v,end,h] of [[185,290.24,5],[247,290.24,5],[510,276.83,3.5]]) {
  for(const off of [-1.12,0,1.12]){
    const start=front(v)-2;
    let prev=land.level;
    for(let i=0;i<=800;i++){
      const u=start+(end-start)*(1-Math.abs(i-400)/400);
      const [x,z]=world(sites.square,u,v+off);
      const y=local.deck(x,z);
      assert.ok(Math.abs(y-prev)<.21,'Boarding step '+[u,v,off,y,prev]);
      assert(!walk.push({x,z},.35,prev+.5),'Boarding barrier '+[u,v,off,y]);
      if(i===400)assert.equal(y,h);
      prev=y;
    }
    assert.equal(prev,land.level);
  }
}
for(const key of ['ship','launch']) {
  const p=sites[key],{beam,length,deck}=key==='ship'?land.cruise:land.ferry;
  for(const sign of [-1,1]){
    for(const t of [-.95,-.5,0,.5,.95])
      assert.equal(local.deck(...world(p,t*length/2,0)),deck);
    assert.equal(local.deck(...world(p,0,sign*(beam/2-.08))),deck);
    assert.equal(local.deck(...world(p,sign*length*.5,sign*beam*.16)),undefined);
  }
}
assert.equal(requests.filter(p=>p==='north/station-art.webp').length,1);
assert.equal(requests.filter(p=>p==='north/cities.bin').length,1);
assert.equal(requests.filter(p=>p==='north/models.bin').length,1);
assert.ok(boxes.length && boxes.every(p=>p.x0<p.x1 && p.z0<p.z1 && Number.isFinite(p.top)));
const heritage=Object.values(sites).filter(s=>s.pack);
assert.ok(heritage.length>=265);
assert.ok(heritage.filter(s=>s.finish==='antiquities').length>=8);
assert.ok(heritage.filter(s=>s.finish==='relics').length>=18);
assert.ok(heritage.filter(s=>s.finish==='places').length>=19);
assert.ok(heritage.filter(s=>s.finish==='monuments'||(s.key==='masikryongHotel'&&s.finish==='masikryong')).length>=22);
assert.ok(heritage.filter(s=>s.finish==='courts').length>=12);
assert.ok(crowns.get('kumyaGinkgo')?.every(v=>v>0));
for(const key of ['taechonYanghwa','paengmaHyonchung']){
  const grass=grassRanges.get(key);
  assert.ok(grass?.[0]>0&&grass?.[1]>0);
}
assert.ok(heritage.filter(s=>s.finish==='grounds').length>=17);
assert.ok(heritage.filter(s=>s.finish==='outings').length>=15);
assert.ok(heritage.filter(s=>s.finish==='landscape').length>=20);
assert.ok(heritage.filter(s=>s.finish==='sights').length>=19);
assert.ok(heritage.filter(s=>s.finish==='culture').length>=21);
assert.ok(heritage.filter(s=>s.finish==='regional').length>=18);
assert.ok(heritage.filter(s=>s.finish==='crafts').length>=8);
assert.ok(heritage.filter(s=>s.finish==='galleries').length>=9);
assert.ok(heritage.filter(s=>s.finish==='headlands').length>=9);
assert.ok(heritage.some(s=>s.key==='miraeScience' && s.finish==='riverside'));
assert.ok(heritage.some(s=>s.key==='miraeResidences' && s.finish==='riverside'));
for (const pack of new Set(heritage.map(s=>s.pack))) {
  const finishes=new Set(heritage.filter(s=>s.pack===pack).map(s=>s.finish));
  assert.equal(finishes.size,1,'Inconsistent paint atlas in '+pack);
}
// Check every corner and the interior of broad walking surfaces against
// the terrain triangles the player sees, including adjacent terrain tiles.
const fields=new Map();
let samples=0;
async function groundAt(x,z) {
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000),id=tx+'_'+tz;
  if(!fields.has(id))fields.set(id,decodeTerrainTile(await w.buildTerrain(tx,tz)));
  const f=fields.get(id);
  return sampleTri(f.heights,f.n,f.n,f.x0,f.z0,f.cell,x,z,f.cover);
}
// Terrain tile compression rounds heights to decimetres. Check the decoded
// triangles against the paving beside both boarding stairs.
for(let v=178;v<=259;v+=.5)for(let d=5;d<=12;d++){
  const [x,z]=world(sites.square,front(v)-d,v);
  const floor=local.deck(x,z);
  assert.equal(floor,land.level);
  assert.ok(floor-(await groundAt(x,z))>.028,'Quay paving meets terrain at '+[v,d]);
}
function checkKerb(p,traffic,x,z,yaw,pitch) {
  // Keep the whole camera arm on the same pedestrian area as the player.
  for(let d=0;d<=7;d+=.25)for(const r of traffic) {
    const a=x+d*Math.sin(yaw)*Math.cos(pitch)-r.u;
    const b=z+d*Math.cos(yaw)*Math.cos(pitch)-r.v;
    const t=r.len2?Math.min(1,Math.max(0,(a*r.dx+b*r.dz)/r.len2)):0;
    assert.ok((a-t*r.dx)**2+(b-t*r.dz)**2>=r.r2,p.key+' approach crosses a traffic lane');
  }
}

// The third-person camera starts seven metres behind the player. A clear
// spawn can still put a crest between the character and the camera.
async function checkApproach(p,x,z,y,yaw,pitch) {
  const range=7*Math.cos(pitch),dx=range*Math.sin(yaw),dz=range*Math.cos(yaw);
  const focus=y+1.6;
  const floorAt=async (x,z)=>Math.max(local.deck(x,z)??-Infinity,await groundAt(x,z));
  const eye=Math.max(focus+7*Math.sin(pitch),await floorAt(x+dx,z+dz)+.8);
  // A gate lintel, tree trunk or lantern can also hide the player even
  // when the terrain and staircase are completely clear.
  scene.updateMatrixWorld(true);
  const ray=new THREE.Raycaster(), delta=new THREE.Vector3(-dx,focus-eye,-dz);
  // The nearest site cell must retain every nearby obstacle, including
  // the same geometry after an asynchronous pack replacement.
  assert.ok(collider.siteWalls?.length,'Missing camera walls '+p.key);
  for(const b of boxes){
    if(!b._landmark || b.x0>x+9 || b.z0>z+9 || b.x1<x-9 || b.z1<z-9)continue;
    const id=Math.floor((b.x0+b.x1)/128)*65536+Math.floor((b.z0+b.z1)/128);
    assert.ok(collider.siteWalls.some(map=>map.get(id)?.includes(b)),'Stale camera wall '+b.name);
  }
  ray.far=delta.length()-.15;
  ray.set(new THREE.Vector3(x+dx,eye,z+dz),delta.normalize());
  const hit=ray.intersectObjects(scene.children,true).find(h=>h.object.visible && h.object.parent.visible);
  assert.ok(!hit,'Object between camera and player at '+p.key+' '+hit?.object.name);
  for(let i=1;i<16;i++){
    const t=i/16;
    assert.ok(await floorAt(x+t*dx,z+t*dz)<focus+(eye-focus)*t-.1,'Obscured approach '+p.key);
  }
}
async function checkSurface(p) {
  // Check both triangles and the common diagonal. Linear projection
  // onto the centreline gives the wrong foot height inside a bend.
  for(const [h,r,x,z,a,b,u,v,c,d] of slopes.get(p.key)||[]){
    for(const [s,t,w,e] of [[.45,.35,0,.2],[0,.22,.61,.17],[0,.5,0,.5]]){
      const [px,pz]=world(p,s*x+t*a+w*u+e*c,s*z+t*b+w*v+e*d);
      const deck=local.deck(px,pz);
      assert.ok(Math.abs(deck-p.y-h-r*(w+e))<.002,'Ramp height '+[p.key,px,pz,deck]);
      assert.ok((await groundAt(px,pz))<=deck+.03,'Buried ramp '+p.key);
      samples++;
    }
  }
  for(const [top,,x,z,a,b,,,u,v] of platforms.get(p.key)||[]){
    const n=Math.ceil(Math.hypot(a-x,b-z)/4),m=Math.ceil(Math.hypot(u-x,v-z)/4);
    assert.ok(n>0 && m>0,p.key);
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const [px,pz]=world(p,x+(a-x)*i/n+(u-x)*j/m,z+(b-z)*i/n+(v-z)*j/m);
      const y=local.deck(px,pz),ground=await groundAt(px,pz);
      if(!local.has(px,pz) || !(y>=p.y+top-.001 && ground<=y+.03))
        assert.fail('Inaccessible platform '+[p.key,px,pz,ground,y,p.y+top]);
      samples++;
    }
  }
}
// Start outside the stairs and walk both ways, including the first and
// last riser. The two Yonggwang entrances descend below the pavement.
async function checkStairs(p,collider,x,start,end,change) {
  let prev,first;
  for(let i=0;i<=480;i++){
    const f=1-Math.abs(240-i)/240;
    const [u,v]=world(p,x,start+(end-start)*f);
    const h=local.deck(u,v)??await groundAt(u,v);
    if(!i)first=prev=h;
    assert.ok(Math.abs(h-prev)<.235,'riser '+[p.key,i,h,prev]);
    assert(!collider.push({x:u,z:v},.35,prev+.5),'stair obstacle '+[p.key,x,i]);
    if(i===240)assert.ok(Math.abs(h-first-change)<.13,'landing '+[p.key,h,first,change]);
    prev=h;
  }
}
// Walk both storeys on the live collision index. A high deck is reachable
// from an adjacent landing or flight but cannot lift someone in its arch.
async function crossSite(p,collider,waypoints) {
  for(const way of [waypoints,[...waypoints].reverse()]){
    let prev;
    for(let k=1;k<way.length;k++){
      const [a,b,h]=way[k-1],[c,d,end]=way[k],n=Math.ceil(Math.hypot(c-a,d-b)/.09);
      for(let i=0;i<=n;i++){
        const x=a+(c-a)*i/n,z=b+(d-b)*i/n,[u,v]=world(p,x,z);
        const floor=Math.max(local.deck(u,v)??-Infinity,await groundAt(u,v));
        const feet=prev??p.y+h;
        const top=feet>floor+1?Math.max(floor,collider.roofAt(u,v,feet)):floor;
        if(!Number.isFinite(top)||Math.abs(top-feet)>.235)assert.fail('Step '+[p.key,x,z,top,feet]);
        if(collider.push({x:u,z:v},.35,feet+.5))assert.fail('Blocked footpath '+[p.key,x,z,feet]);
        if(i===n && Math.abs(top-p.y-end)>.07)assert.fail('Wrong floor '+[p.key,x,z,top,p.y+end]);
        prev=top;
      }
    }
  }
}
// An ordinary house may sit in a camera path even when none of the
// landmark's own obstacles do. Read all nine neighbouring game chunks.
const neighbours=new Map();
async function streetBuildings(x,z,traffic) {
  const b=new ChunkCollider(),cx=Math.floor(x/500),cz=Math.floor(z/500);
  for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++) {
    if(!w.north.owns(i,j))continue;
    const k=i+','+j;
    if(!neighbours.has(k)) {
      const c=decodeChunk((await w.buildChunk(i,j)).raw),list=[];
      for(const {pts} of c.buildings) {
        let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
        for(let n=0;n<pts.length;n+=2) {
          x0=Math.min(x0,pts[n]); x1=Math.max(x1,pts[n]);
          z0=Math.min(z0,pts[n+1]); z1=Math.max(z1,pts[n+1]);
        }
        if(x0<x1 && z0<z1)list.push({pts,x0,z0,x1,z1,top:Infinity});
      }
      neighbours.set(k,{list,roads:c.roads.filter(r=>r.c<6)});
    }
    const {list,roads}=neighbours.get(k);
    b.setChunk(k,list);
    if(traffic)for(const {pts,w} of roads)for(let n=2;n<pts.length;n+=2) {
      const u=pts[n-2],v=pts[n-1],a=pts[n],d=pts[n+1],dx=a-u,dz=d-v;
      // Leave room for the walker's lateral motion, body and sample spacing.
      const r=w*.5+1.1;
      traffic.push({u,v,dx,dz,r2:r*r,len2:dx*dx+dz*dz,
        x0:Math.min(u,a)-r,x1:Math.max(u,a)+r,z0:Math.min(v,d)-r,z1:Math.max(v,d)+r});
    }
  }
  return b;
}
// Exercise the actual anonymous walkers and both edges of each paved path.
// Stepping off a curb, or turning around an obstacle, needs shin clearance.
let promenades=0,footfalls=0;
// Once a visitor becomes visible close up, a previous half-second sample
// interval must not carry them across two steps without an elevation update.
for(const ticks of [0,8]){
  const stairs={p:[0,0,78,0],u:[0,78],l:78,c:4,v:1.3,plaza:true,kp:true,x:39,z:0,
    n0:[],n1:[],groundDelay:.075};
  const crowd=createAmbientSim(1,ambRand(877));
  let height=0,queries=0;
  const day={nets:[{chs:[stairs]}],px:39,pz:64,ok:()=>true,density:()=>.05,
    oldShare:0,pairs:0,ground:()=>{queries++;return height;}};
  for(let i=0;i<60;i++)crowd.frame(.05,day);
  assert.equal(crowd.live,1);
  queries=0;
  for(let j=0;j<24&&!queries;j++)crowd.frame(.05,day);
  assert.ok(queries>0);
  // Test a fresh sample and a timer with just over 100 ms left.
  for(let i=0;i<ticks;i++)crowd.frame(.05,day);
  queries=0;
  day.px=crowd.x[0];
  day.pz=crowd.z[0]+53;
  height=-.16;
  crowd.frame(.05,day);
  crowd.frame(.05,day);
  assert.ok(queries>0 && crowd.y[0]<0,'Late ground update near a flight of steps');
  day.pz=20;
  queries=0;
  for(let j=0;j<30;j++)crowd.frame(.05,day);
  assert.equal(queries,15,'75 ms timer should not trigger on every 50 ms frame');
}

async function checkPromenades(p,collider,px,pz,traffic,bridge) {
  const lookup=()=>{
    const nets=[];
    local.addPromenades(nets,px,pz);
    return nets.find(n=>n.site===p.key);
  };
  const net=lookup();
  assert.ok(net,p.key);
  assert.equal(net,lookup(),'walkers must retain the same network between frames');
  assert.equal(net.chs.length,p.walks.length);
  // Clear segments can still leave the indoor crowd cut off from the street.
  if(['rajinNamsan','rajinSquare','triangleBank','jangchonwon','inpungwon','chongjinWalk'].includes(p.key)){
    const reached=new Set([net.chs[0]]);
    for(const ch of reached)for(const [next] of ch.n0.concat(ch.n1))reached.add(next);
    assert.equal(reached.size,net.chs.length,'Disconnected promenade '+p.key);
  }
  for(const [k,ch] of net.chs.entries()) {
    // Walking towards a side path must not evict its network.
    const here=[];
    local.addPromenades(here,ch.x,ch.z);
    assert.ok(here.includes(net),'Path outside crowd range at '+[p.key,k]);
    assert.ok(ch.groundDelay>0 && ch.groundDelay<=.1);
    assert.ok(ch.kp && ch.l>0 && ch.u.at(-1)===ch.l && ch.p.length===ch.u.length*2);
    for(const links of [ch.n0,ch.n1])for(const [next,e,cross] of links) {
      assert.ok(!cross && net.chs.includes(next));
      assert.ok(next[e?'n1':'n0'].some(([c])=>c===ch));
    }
    for(let j=1;j<ch.u.length;j++) {
      const i=j*2,u=ch.p[i-2],v=ch.p[i-1],dx=ch.p[i]-u,dz=ch.p[i+1]-v,L=ch.u[j]-ch.u[j-1];
      assert.ok(L>0 && Math.abs(Math.hypot(dx,dz)-L)<.00001);
      const n=Math.ceil(L/.15);
      const lanes=traffic.filter(r=>r.x0<=Math.max(u,u+dx)&&r.x1>=Math.min(u,u+dx)
        &&r.z0<=Math.max(v,v+dz)&&r.z1>=Math.min(v,v+dz));
      const margin=p.key==='taedongSpan'?.4:.62;
      assert.ok(margin>=ch._wr+.025 && margin>=ch._wl+.025);
      for(const offset of [-margin,0,margin]) {
        let last;
        for(let step=0;step<=n;step++) {
          const x=u+dx*step/n-dz*offset/L,z=v+dz*step/n+dx*offset/L;
          const h=bridge?bridge.collider.sidewalkAt(x,z,1):local.deck(x,z)??await groundAt(x,z);
          if(bridge)assert.ok(h>5,'River footway '+[p.key,x,z,h]);
          const at=[p.key,k,j,offset,Math.round(L*step/n*10)/10];
          if(!Number.isFinite(h)||last!=null&&Math.abs(h-last)>.235)
            assert.fail('Plaza step '+[...at,last,h]);
          if(collider.push({x,z},.35,(last??h)+.5))assert.fail('Plaza barrier '+at);
          if(!offset)for(const r of lanes) {
            const a=x-r.u,b=z-r.v;
            const t=r.len2?Math.min(1,Math.max(0,(a*r.dx+b*r.dz)/r.len2)):0;
            if((a-t*r.dx)**2+(b-t*r.dz)**2<r.r2){
              // A bank road passing underneath must be physically separate
              // from the upper route. Its clear height is tested on both meshes.
              if(bridge){
                const low=bridge.heightAt(x,z);
                if(h-bridge.surfaceAt(x,z,low,.63)>5)continue;
              }
              assert.fail('Plaza traffic '+at);
            }
          }
          last=h;
          footfalls++;
        }
      }
    }
    promenades++;
  }
  const sim=createAmbientSim(360,ambRand(401));
  const env={nets:[net],px,pz,ok:c=>c.kp,density:c=>.028*c.v*classWeight(c.c),
    oldShare:0,pairs:.12,ground:(x,z)=>bridge?bridge.collider.sidewalkAt(x,z,1):local.deck(x,z)??p.y};
  // Near a bend, the few frames between distant updates must share
  // a stride. A single full correction here used to move a walker 90 cm.
  const steps=p.key==='changjonArc'?new Map():null;
  let turns=0;
  for(let i=0;i<300;i++){
    sim.frame(.05,env);
    if(!steps)continue;
    for(let j=0;j<sim.N;j++)if(sim.ch[j]){
      const old=steps.get(j),x=sim.x[j],z=sim.z[j];
      if(old&&old.frame===i-1&&old.seed===sim.seed[j]){
        assert.ok(Math.hypot(x-old.x,z-old.z)<.18,'Skipped a stride at '+[p.key,i,j]);
        if(sim.ch[j]!==old.path)turns++;
      }
      steps.set(j,{x,z,frame:i,seed:sim.seed[j],path:sim.ch[j]});
    }
  }
  if(steps)assert.ok(turns>0,'No turn exercised');
  // On short paths everyone can pause at once. Require a real stride
  // by one of the same people. A replacement or sideways drift cannot pass.
  if(sim.live && sim.stats.stop===sim.live && !sim.stats.walk) {
    const paused=[];
    for(let j=0;j<sim.N;j++)if(sim.ch[j])paused.push({j,seed:sim.seed[j]});
    // At 20 Hz, allow the 2.5 s turn pause and a four-frame distant update.
    // An ordinary stop by a building (STOP) may take another 12 seconds.
    const limit=54+(paused.some(({j})=>sim.st[j]===sim.STATES.STOP)?240:0);
    let resumed=false;
    for(let t=0;t<limit && !resumed;t++){
      for(const a of paused){a.path=sim.ch[a.j];a.s=sim.s[a.j];}
      sim.frame(.05,env);
      resumed=paused.some(({j,seed,path,s})=>{
        if(!path || sim.ch[j]!==path || sim.seed[j]!==seed || sim.st[j]!==sim.STATES.WALK)return false;
        const stride=(sim.s[j]-s)*sim.d[j];
        return stride>=.02 && stride<.4;
      });
    }
    assert.ok(resumed,'No stride after pause at '+p.key);
  }
  assert.ok(sim.live && sim.stats.walk,p.key);
  assert.equal(sim.stats.taxis+sim.stats.hails,0);
  for(let i=0;i<sim.N;i++)if(sim.ch[i]) {
    assert.ok(sim.ch[i].kp && [sim.x[i],sim.y[i],sim.z[i],sim.yaw[i]].every(Number.isFinite));
    if(bridge){
      assert.ok(sim.y[i]>5);
      assert.ok(Math.abs(sim.y[i]-bridge.collider.sidewalkAt(sim.x[i],sim.z[i],1))<.12,'Low footway at '+p.key);
    }
  }
  if(p.key==='station'||p.key==='square') {
    // A low-spec arrival has 40% of the regular spacing budget. Check both
    // populations against the same path network, including a return trip.
    const [, ,yaw]=local.view(p.name,p.x,p.z);
    const seen=(x,z)=>(px-x)*Math.sin(yaw)+(pz-z)*Math.cos(yaw)>.77*Math.hypot(px-x,pz-z);
    for(const scale of [1,.4])for(let seed=0;seed<16;seed++){
      const visitors=createAmbientSim(160,ambRand(seed*97));
      const here={...env,seen,arrival:local.firstPasser,netsChanged:true,density:c=>env.density(c)*scale};
      for(let visit=0;visit<2;visit++){
        visitors.frame(.05,here);
        let near=Infinity;
        for(let i=0;i<visitors.N;i++)if(visitors.ch[i]){
          assert.ok(net.chs.includes(visitors.ch[i]));
          if(seen(visitors.x[i],visitors.z[i]))
            near=Math.min(near,Math.hypot(px-visitors.x[i],pz-visitors.z[i]));
        }
        assert.ok(near<28,'Empty foreground at '+[p.key,scale,seed,visit,near]);
        assert.ok(visitors.live<=visitors.stats.target);
        assert.equal(visitors.stats.target,visitors.stats.want);
        visitors.frame(.05,{...here,px:px+1500});
        assert.equal(visitors.live,0);
      }
    }
  }
  if(['tongsin','puyong','science'].includes(p.key)) {
    for(const kp of [true,false]) {
      sim.frame(.016,{...env,px:px+1500,netsChanged:true});
      assert.equal(sim.live,0);
      const target=kp?net:{...net,chs:net.chs.map(c=>({...c,kp:false}))};
      sim.frame(.016,{...env,nets:[target],ok:()=>true,netsChanged:true});
      assert.ok(sim.live,p.key);
      for(let i=0;i<sim.N;i++)if(sim.ch[i])assert.equal(sim.fade[i]===1,kp,p.key);
    }
  }
}
// A map pin may sit over water or inside a building. Check every city
// approach on foot, including the vessels and all six Ryomyong views.
assert.equal(new Set(avenue.map(k=>sites[k].view.slice(0,2).join(','))).size,6);
assert.ok(avenue.reduce((n,k)=>n+counts.get(k)[0],0)<=6300*3,'Distant Ryomyong triangle budget');
// A single refresh can recolour a treeless burial mound and nearby trees.
const seasonalSites=Object.values(sites).filter(s=>crowns.has(s.key)||grassRanges.has(s.key));
seasonalSites.push({...samjigang,key:'samjigang'});
// Nearby street scenes can share one season update with a landmark.
seasonalSites.push({...chongsanStore,key:'chongsanStore'});
seasonalSites.push({...chongjinLake,key:'chongjinLake'},{...chongbongWalk,key:'chongbongWalk'},
  {...eojeok,key:'eojeok'},
  {...huichon,key:'huichon'},
  {...ryonphoGardens,key:'ryonphoGardens'},{...taebong,key:'taebong'},
  {...kilju,key:'kilju'},
  {...paddyLane,key:'paddyLane'},
  {...fishSoup,key:'fishSoup'},
  {...jadeRow,key:'jadeRow'},
  {...foodStreet,key:'foodStreet'},
  {...pasture,key:'pasture'},
  {...pukan,key:'pukan'},
  {...ragwon,key:'ragwon'},
  {...pujon,key:'pujon'},
  {...hyoksin,key:'hyoksin'},
  {...jangja,key:'jangja'},
  {...onjong,key:'onjong'},
  {...tungam,key:'tungam'},
  {...insam,key:'insam'},
  {...kumgol,key:'kumgol'},
  {...chilbo,key:'chilbo'},
  {...kowon,key:'kowon'},
  {...unhung,key:'unhung'},
  {...myongsasimni,key:'myongsasimni'},
  {...songgok,key:'songgok'},
  {...munak,key:'munak'},
  {...tongchon,key:'tongchon'},
  {...raksan,key:'raksan'},
  {...songo,key:'songo'},
  {...jongju,key:'jongju'},
  {...restaurantRow,key:'restaurantRow'},
  {...phungdok,key:'phungdok'},
  {...pegae,key:'pegae'},
  {...taechon,key:'taechon'},
  {...sasum,key:'sasum'},
  {...changsonggak,key:'changsonggak'},
  {...kumyaLane,key:'kumyaLane'},
  {...sunchonLane,key:'sunchonLane'},
  {...rajinHall,key:'rajinHall'},
  {...chonsamLane,key:'chonsamLane'},
  {...sinhung,key:'sinhung'},
  {...hotelSteps,key:'hotelSteps'});
seasonalSites.push({...musanCentre,key:'musanCentre'});
seasonalSites.push({...coachYard,key:'coachYard'});
seasonalSites.push({...jongphyong,key:'jongphyong'});
seasonalSites.push({...unbong,key:'unbong'});
seasonalSites.push({...sindo,key:'sindo'});
for(const p of kioskSites)if(!p.dry)seasonalSites.push({...p,key:'drinks-'+p.x});
function checkSeasons(p,x,z,obj) {
  const leaves=crowns.get(p.key)?.[1];
  const turf=grassRanges.get(p.key)?.[1];
  if(leaves || turf) {
    const cut=leaves??obj.geometry.attributes.position.count;
    const original=obj.geometry.attributes.color.array;
    const samples=new Set();
    const season=(_,lat,h)=>{
      const site=seasonalSites.find(s=>s.lat===lat && s.y===h);
      assert.ok(site,'Unknown seasonal surface elevation '+[lat,h]);
      samples.add(site.key);
      return treeSeason(Date.UTC(2026,0,5),lat,h);
    };
    // The district caches geometry by Korean calendar day. Compare two
    // updates on one day, then cross midnight deliberately. Hold the
    // seasonal palette fixed to isolate the cache from colour changes.
    const midnight=Date.UTC(2026,0,5,15);
    let stamp=midnight-1;
    const show=fn=>{
      const real=Date.now;
      try {
        Date.now=()=>stamp;
        local.update({x,z},new Map(),collider,fn,seasonTint);
        return scene.getObjectByName(p.name).geometry;
      } finally {
        Date.now=real;
      }
    };
    const winter=show(season);
    assert.ok(samples.has(p.key));
    assert.equal(winter.drawRange.count,leaves??Infinity);
    assert.equal(show(season),winter,p.key+' reused before midnight');
    // Cover the turn of the day once at the ivy on Namdaemun.
    if(p.key==='namdae'){
      stamp=midnight;
      samples.clear();
      const tomorrow=show(season);
      assert.ok(samples.has(p.key),p.key+' resampled at midnight');
      assert.notEqual(tomorrow,winter,p.key+' updated on the new day');
      assert.equal(tomorrow.drawRange.count,leaves??Infinity);
      assert.equal(show(season),tomorrow,p.key+' reused after midnight');
    }
    assert.equal(show().drawRange.count,Infinity);
    const start=turf??cut;
    if(start<cut)for(const k of ['spring','summer']) {
      const green=show(()=>({k,a:0})).attributes.color.array;
      // Only the reed and sedge range changes at the posts. Paths and
      // house walls, and the turf on other sites, keep their own colours.
      if(p.finish==='frontier'){
        assert.deepEqual(green.subarray(0,start*3),original.subarray(0,start*3));
        assert.ok(green[start*3]<original[start*3],p.key+' '+k+' reeds');
      }else assert.deepEqual(green.subarray(0,cut*3),original.subarray(0,cut*3));
      show();
    }
    const gold=show(()=>({k:'autumn',a:1})).attributes.color.array;
    assert.deepEqual(original.subarray(0,start*3),gold.subarray(0,start*3));
    if(start<cut) {
      const grass=a=>a.subarray(start*3,cut*3);
      const bare=winter.attributes.color.array;
      assert.deepEqual(original.subarray(0,start*3),bare.subarray(0,start*3));
      assert.notDeepEqual(grass(original),grass(bare));
      assert.notDeepEqual(grass(original),grass(gold));
      const game=globalThis.__game,before=game.weather;
      try {
        let seen=false;
        game.weather={snowLine(t,lat,lon){
          if(lat===p.lat&&lon===p.lon)seen=true;
          return 0;
        }};
        show();
        const snow=show(season),colors=snow.attributes.color.array;
        assert.ok(seen,'Expected site coordinates at the snow line');
        assert.deepEqual(colors.subarray(0,start*3),original.subarray(0,start*3));
        assert.equal(snow.drawRange.count,leaves??Infinity);
        assert.equal(show(season),snow);
        // At the same snow line a low garden sees much less snow than a
        // high pass. Settled snow can cover the flat parts at either site.
        game.weather.snowCover=1;
        show();
        const deep=show(season).attributes.color.array;
        const {position,normal}=snow.attributes;
        const step=THREE.MathUtils.smoothstep;
        let flat=0;
        for(let v=start;v<cut;v++) {
          const slope=step(Math.abs(normal.getY(v)),.45,.88);
          const depth=.85*step(p.y+position.getY(v),0,150);
          const i=v*3+2,delta=slope*(.96-bare[i]);
          assert.ok(Math.abs((colors[i]-bare[i])-depth*delta)<1e-5,p.key+' snow line');
          assert.ok(Math.abs((deep[i]-bare[i])-delta)<1e-5,p.key+' snow cover');
          if(slope===1&&delta>.32)flat++;
        }
        assert.ok(flat>0,p.key+' has an exposed level patch');
        assert.deepEqual(deep.subarray(0,start*3),original.subarray(0,start*3));
      } finally {
        game.weather=before;
      }
    }
    if(p.key==='reedGP'){
      assert.ok(turf>0 && leaves>turf,'The wall vine needs its own seasonal range');
      const shader={uniforms:{},vertexShader:THREE.ShaderLib.lambert.vertexShader};
      obj.material.onBeforeCompile(shader);
      assert.equal(shader.uniforms.kpFirstGrass.value,turf);
      assert.equal(shader.uniforms.kpEndGrass.value,leaves);
    }
    if(p.key==='namdae') {
      // Cell 10 holds the dressed blocks. In cell 9 only the ivy swatch
      // on the two portal faces should follow the seasonal colour.
      const {position,uv}=obj.geometry.attributes;
      let blocks=0,low=Infinity,high=-Infinity;
      const arch=new Set();
      for(let i=0;i<position.count;i++) {
        const u=uv.getX(i)*1024, v=(1-uv.getY(i))*1024;
        if(u>=512&&u<768&&v>=512&&v<768) {
          assert.ok(i<cut,'Gate masonry must stay visible through winter');
          blocks++;
        }
        const x=Math.abs(position.getX(i)),z=Math.abs(position.getZ(i));
        if(u<259||u>381||v<515||v>619||z<5.47||z>5.7||x>11.25)continue;
        assert.ok(i>=cut,'Gate ivy must drop its leaves');
        if(x<2.9)arch.add(Math.round(u));
        if(x>3.2 && position.getY(i)<3.8){
          low=Math.min(low,position.getY(i));
          high=Math.max(high,position.getY(i));
        }
      }
      assert.ok(blocks>0 && arch.size>20,'Use one continuous pattern across the arch');
      assert.ok(low>.2 && low<.8 && high>1.4 && high<3.5,'Expose irregular courses below the ivy');
    }
    if(leaves)assert.ok(gold[cut*3]>original[cut*3]);
    assert.deepEqual(show().attributes.color.array,original);
  }
}
for(const p of Object.values(sites).filter(s=>!s.pack)){
  const [x,z,yaw,pitch]=local.view(p.name,p.x,p.z);
  await local.prime(x,z,collider);
  local.update({x,z},new Map(),collider);
  const y=local.deck(x,z)??await groundAt(x,z);
  const lanes=[];
  const nearby=await streetBuildings(x,z,lanes);
  for(let i=0;i<=28;i++) {
    const back=i*.25*Math.cos(pitch);
    const at={x:x+back*Math.sin(yaw),z:z+back*Math.cos(yaw)};
    assert.ok(!nearby.push(at,.34),'Street building at '+p.key);
  }
  nearby.addExtra(boxes);
  assert.ok(Number.isFinite(y) && !nearby.push({x,z},.35,y+.5),'Blocked view at '+p.key);
  checkKerb(p,lanes,x,z,yaw,pitch);
  if(crowns.has(p.key)||grassRanges.has(p.key)) {
    // prime() can resolve with a silhouette. Like the district checks
    // below, compare near foliage offsets only after that mesh arrives.
    const detailed=await displayedDetail(p,{x,z});
    assert.equal(detailed.geometry.attributes.position.count,counts.get(p.key)[1],'Missing seasonal detail '+p.key);
    checkSeasons(p,x,z,detailed);
  }
  if(p.key==='station') {
    // At this scale the old four grass pixels stuck through the stone
    // kerb. The separate lawn beside the benches must keep its cover.
    const field=decodeTerrainTile(await w.buildTerrain(-110,-160));
    const cover=(x,z)=>field.cover[(z-field.z0)/field.cell*field.n+(x-field.x0)/field.cell];
    for(const dx of [-109480,-109470])for(const dz of [-159640,-159630])assert.equal(cover(dx,dz),0);
    assert.equal(cover(-109450,-159570),2);
    const apron=await streetSampler(w,manifest,parkedCabs.map(([u,v])=>world(p,u,v)));
    for(const [u,v,angle] of parkedCabs) {
      const [cx,cz]=world(p,u,v),a=angle*Math.PI/180;
      assert.ok(nearby.push({x:cx,z:cz},.35,p.y+.5),'Missing parked cab');
      // Sample both ends, the two axles and the mirrors. Roads include
      // a margin for the sideways motion of passing traffic.
      for(const w of [-1.02,1.02])for(const d of [-2.12,-1.33,.76,1.28,2.19]){
        const [x,z]=world(p,u+w*Math.cos(a)-d*Math.sin(a),v+w*Math.sin(a)+d*Math.cos(a));
        const floor=apron.surfaceAt(x,z);
        assert.ok(Math.abs(floor-p.y)<.04,'Cab off level ground '+[u,v,w,d,floor]);
        assert.notEqual(apron.collider.kindAt(x,z),1,'Cab on roadway');
        for(const r of lanes) {
          if(x<r.x0||x>r.x1||z<r.z0||z>r.z1)continue;
          const i=x-r.u,j=z-r.v;
          const t=r.len2?Math.min(1,Math.max(0,(i*r.dx+j*r.dz)/r.len2)):0;
          assert.ok((i-t*r.dx)**2+(j-t*r.dz)**2>=r.r2,'Parked cab in traffic');
        }
      }
    }
    await crossSite(p,nearby,[[24,-20,0],[24,0,0],[29,0,0]]);
    await crossSite(p,nearby,[[24,20,0],[24,0,0],[22.53,0,0]]);
  }
  if(p.key==='tv'){
    await crossSite(p,nearby,[[0,17,0],[0,11,0],[0,9.9,.107],[0,7.47,.554]]);
    const at=(r,t)=>{
      const [u,v]=world(p,r*Math.cos(t),r*Math.sin(t));
      return {x:u,z:v};
    };
    for(let j=0;j<96;j++){
      const t=j*Math.PI/48,a=at(5.31,t);
      assert.ok(Math.abs(nearby.roofAt(a.x,a.z,p.y+107)-p.y-106)<.01,'Missing TV tower landing');
      assert.ok(!nearby.push(a,.35,p.y+106.5),'Blocked observation roof');
      assert.ok(nearby.push(at(7.12,t),.35,p.y+106.5),'Gap in the observation rail');
    }
  }
  if(central.has(p.key)) {
    await checkSurface(p);
    assert.ok(details.has(p.key) && counts.get(p.key)[1]>counts.get(p.key)[0]*2,p.key);
    // Test the top against the walking camera after the ground raises
    // the eye on an incline. Merely aiming at the crown is insufficient.
    const range=7*Math.cos(pitch),u=x+range*Math.sin(yaw),v=z+range*Math.cos(yaw);
    const eye=Math.max(y+1.6+7*Math.sin(pitch),(local.deck(u,v)??await groundAt(u,v))+.8);
    const tilt=Math.atan2(y+1.6-eye,range);
    const top=Math.atan2(p.y+p.h-eye,Math.hypot(p.x-u,p.z-v));
    assert.ok(top-tilt<32*Math.PI/180,'Cropped crown at '+p.key);
  }
  if(p.key==='square'){
    // The avenue photographs show pavement where two extracted roofs
    // used to sit. Test both the kerb side and the column side of the trees.
    for(const u of [38.01,41.64,43.2]){
      await crossSite(p,nearby,[[u,-73,.17],[u,-41,0]]);
      await crossSite(p,nearby,[[u,82,0],[u,111,.05]]);
    }
    // The long colonnades face one another. Enter from the square on
    // both sets of stairs and follow the arcades to the two ends.
    for(const [u,v,s] of [[93.57,-37.95,1],[90.54,80.7,-1]]) {
      for(const end of [-27,27])for(const offset of [-7.55,-2.52,2.52]){
        const x=offset*s;
        await crossSite(p,nearby,[[u+x,v+s*3.12,0],[u+x,v+s*.2,1.05],
          [u+x,v-s*2.83,1.05],[u+end,v-s*2.83,1.05]]);
      }
    }
    const stand=(u,v,h)=>[-187.16+u*Math.sin(.011)+v*Math.cos(.011),
      21.8-u*Math.cos(.011)+v*Math.sin(.011),h];
    // Both edges of the viewing terrace and each side of the lawn.
    for(const s of [-1,1]){
      for(const u of [s*34.25,s*55.32])
        await crossSite(p,nearby,[stand(u,29,0),stand(u,1.72,7),stand(u,-17.64,11)]);
      await crossSite(p,nearby,[stand(s*9.9,29,0),stand(s*9.9,2.2,3.2)]);
    }
    for(const u of [-6,0,6]){
      await crossSite(p,nearby,[stand(u,-79.4,13.5),stand(u,-71,15.79),stand(u,-39,15.79)]);
    }
    // The raised connection to the west crosses a service road.
    for(let u=-18;u<=18;u+=.5){
      const [x,z]=world(p,...stand(u,-45.2));
      const g=await groundAt(x,z);
      assert.equal(local.deck(x,z),undefined);
      assert.ok(nearby.roofAt(x,z,Infinity)>g+5);
      assert.ok(!nearby.push({x,z},1,g+.5));
    }
  }
  if(p.key==='study') {
    assert.equal(p.h,63.6);
    const clock=scene.getObjectByName('Study Hall clocks');
    assert.ok(clock.visible && clock.count===4);
    const hands=clock.instanceMatrix.array, before=hands.slice();
    const wall=scene.getObjectByName(p.name).material;
    const daylight=wall.emissiveIntensity;
    try {
      globalThis.__game.env={pinnedTod:'night'};
      local.update({x,z},new Map(),collider);
      assert.ok(wall.emissiveIntensity>daylight*8);
      assert.deepEqual(hands,before,'Sky lock changed the clock');
      displayHour=22;
      globalThis.__game.env.pinnedTod='noon';
      local.update({x,z},new Map(),collider);
      assert.equal(wall.emissiveIntensity,daylight);
      assert.notDeepEqual(hands,before);
    } finally {
      delete globalThis.__game.env;
      displayHour=12;
    }
    displayHour=15.25;
    local.update({x,z},new Map(),collider);
    for(let i=0;i<4;i++){
      const k=i*16;
      assert.notDeepEqual(hands.slice(k,k+16),before.slice(k,k+16));
      assert.ok(Math.abs(hands[k+12]-84.76-.06*(i%2))<.001);
      assert.ok(Math.abs(hands[k+13]-21.88)<.76 && Math.abs(hands[k+14]-(i<2?-54:54))<.76);
    }
    displayHour=12;
  }
  if(p.key==='arch') {
    assert.ok(p.axisEstimated);
    // The two carriageways run at ground level under the arch. Check
    // the rendered road vectors on both sides of all four map joins.
    for(const side of [-1,1])for(let i=-112;i<=112;i++){
      const [u,v]=world(p,side*4,i*.25);
      assert.ok(lanes.some(r=>{
        if(r.len2===0 || Math.abs(Math.sqrt(r.r2)-4.75)>.02)return false;
        const t=Math.max(0,Math.min(1,((u-r.u)*r.dx+(v-r.v)*r.dz)/r.len2));
        return Math.hypot(u-r.u-t*r.dx,v-r.v-t*r.dz)<.55;
      }),'Gap under the arch at '+[side,i]);
      for(const offset of [-2.2,0,2.2]){
        const [x,z]=world(p,side*4+offset,i*.25);
        const base=await groundAt(x,z);
        assert.ok(!nearby.push({x,z},1.35,base+1),'Narrow carriageway at '+[side,i,offset]);
      }
    }
  }
  if(p.key==='yanggakdo'){
    const [far,near]=counts.get(p.key);
    assert.ok(far<=11200 && near<=168000,'Island hotel mesh budget');
    assert.ok(p.walks.length>=67);
    // Entrance, tea lounge, business booths, lift lobby and the upper gallery.
    const hall=(x,z,y=.123)=>[7.28+(x-z)*Math.SQRT1_2,51.31+(x+z)*Math.SQRT1_2,y];
    const walk=(...v)=>crossSite(p,nearby,v.map(q=>hall(...q)));
    await walk([0,13.71],[0,2.225],[0,-6.871],[0,-16.111]);
    await walk([0,-9.871],[-15.333,-9.871],[-15.333,-11.538]);
    await walk([0,-6.77],[11.531,-6.77],[11.066,-14.834],[13.272,-14.834]);
    await walk([0,-9.51],[4.84,-9.51],[4.84,-7.476],[10.841,-7.476],[10.841,-9.635],[18.853,-9.635]);
    await walk([0,-2.647],[-24.061,-2.647],[-24.061,-14.84,5.037],[-24.061,-16,5.037],[-7.611,-16,5.037]);
  }
  if(p.key==='ship'){
    const [far,near]=counts.get(p.key),deck=land.cruise.deck;
    assert.ok(far<=1800 && near<=96000 && details.has(p.key),'Mujigae mesh budget');
    const obj=await displayedDetail(p,{x,z});
    assert.equal(obj.geometry.attributes.position.count,near);
    const h=deck-p.y;
    await crossSite(p,nearby,[[-33,12.79,h],[-33,11.12,h],[29,11.12,h],[29,12.79,h]]);
    // A decorative strip can block a gangway even when the collider is clear.
    obj.updateWorldMatrix(true,false);
    const faceAt=(u,s,above)=>{
      const [a,b]=world(p,u,s*12),[c,d]=world(p,u,0);
      const ray=new THREE.Raycaster(new THREE.Vector3(a,deck+above,b),
        new THREE.Vector3(c-a,0,d-b).normalize(),0,5);
      return 12-ray.intersectObject(obj,false)[0]?.distance;
    };
    for(const u of [-33,29]){
      const [a,b]=world(p,u,9.25);
      assert.ok(nearby.push({x:a,z:b},.35,deck+.5),'Cabin wall');
      for(const dx of [-.7,.7])assert.ok(Math.abs(faceAt(u+dx,1,1.36)-9.73)<.05,'Obstructed door');
    }
    for(const s of [-1,1]){
      assert.ok(Math.abs(faceAt(5.75,s,2.84)-9.68)<.05,'Lower arcade');
      assert.ok(Math.abs(faceAt(5.75,s,6.44)-9.24)<.05,'Upper arcade');
    }
  }
  if(p.walks)await checkPromenades(p,nearby,x,z,lanes);
  if(p.key==='launch')assert.ok(y>6 && Math.hypot(x-p.x,z-p.z)<40,'Stay on the embankment');
  await checkApproach(p,x,z,y,yaw,pitch);
}
for(const p of heritage) {
  const start=requests.length;
  const [x,z,yaw,pitch]=local.view(p.name,p.x,p.z);
  await local.prime(x,z,collider);
  local.update({x,z},new Map(),collider);
  const obj=await displayedDetail(p,{x,z});
  assert.ok(obj?.geometry.boundingSphere.radius>1,p.key);
  assert.equal(obj.parent.name,'KP '+p.pack);
  assert.equal(obj.geometry.attributes.position.count,counts.get(p.key)[1],'Missing near detail '+p.key);
  assert.ok(obj.parent.visible);
  checkSeasons(p,x,z,obj);
  const field=decodeTerrainTile(await w.buildTerrain(Math.floor(x/1000),Math.floor(z/1000)));
  const y=local.deck(x,z) ?? sampleTri(field.heights,field.n,field.n,field.x0,field.z0,field.cell,x,z,field.cover);
  assert.ok(Number.isFinite(y));
  const traffic=[],nearby=await streetBuildings(x,z,traffic);
  for(let i=0;i<=28;i++) {
    const back=i*.25*Math.cos(pitch),at={x:x+back*Math.sin(yaw),z:z+back*Math.cos(yaw)};
    assert.ok(!nearby.push(at,.34),'Street building at '+[p.key,i*.25]);
  }
  nearby.addExtra(boxes);
  assert(!nearby.push({x,z},.35,y+.5),'blocked view '+[p.key,x,z,y]);
  if(p.key==='amrokpark'){
    assert(Math.abs(yaw+134.862*Math.PI/180)<.001);
    const [far,near]=counts.get(p.key);
    assert(far<=3200*3&&near>43000*3&&near<46200*3);
    assert.ok(crowns.has(p.key)&&grassRanges.has(p.key));
    const sweep=(...pts)=>crossSite(p,nearby,pts);
    // The landing faces the wheel. Go round either side of the small ride.
    await sweep([12.521,30.9,.13],[12.521,22.68,.116],[-39.932,22.68,.122],
      [-39.932,-22,.122],[-39.932,.634,.14],[28.04,.634,.14]);
    for(const u of [-13.225,1.925,21.693])
      await sweep([u,22.68,.122],[u,u>10?-4.36:-22,.122]);
    await sweep([-13.225,.634,.14],[-7.92,.634,.14],[-7.92,-2.724,.149],
      [-7.92,.634,.14],[1.925,.634,.14],[1.925,-4.663,.153],[21.615,-4.663,.153]);
    // Four steps up to the safety rail, with a narrow margin on both sides.
    const a=5.45*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    for(const u of [-1.37,0,1.37]){
      const step=(v,h)=>[14.3525+c*u-s*v,-13.9514+s*u+c*v,h];
      await sweep(step(9.661,.153),step(5.257,.832));
    }
    for(const [u,v] of [[14.352,-13.951],[-26.008,-12.597],[-24.338,12.273],[12.716,11.878],[-6.72,-6.162]]){
      const [x,z]=world(p,u,v);
      assert(nearby.push({x,z},.35,p.y+1.38),'Fairground barrier '+[u,v]);
    }
  }
  if(p.key==='samjiyonHotel'){
    assert.equal(scene.getObjectByName('KP Chongbong lamps')?.count,12);
    assert.equal(scene.getObjectByName('KP Chongbong birches')?.count,20);
  }
  if(p.key==='chongjinWalk'){
    assert.ok(p.estimated && p.walks.length>=18);
    for(const tex of [obj.material.map,obj.material.emissiveMap]){
      assert.equal(tex.image.width,256);
      assert.equal(tex.image.height,256);
    }
    // Walk into the patterned court between the paired hedges, then cross
    // the gaps in the side beds. The clipped shrubs and seats remain solid.
    await crossSite(p,nearby,[[-11.56,-46,0],[0,-46,.14],[11.56,-46,0],
      [11.56,-36.1,0],[20.68,-36.1,0]]);
    for(const f of [-1,1])for(const [u,v] of [[18.25,-46.1],[21.12,-49.06],[22.73,-46]]){
      const [x,z]=world(p,f*u,v);
      assert.ok(nearby.push({x,z},.35,p.y+.5),'hedge, seat or light '+[f*u,v]);
    }
    // The two old blocks in the last garden and the houses along the
    // transverse walks no longer stand in the middle of the planted strip.
    const chunks=new Map();
    for(const [u,v] of [[-2.5,-226.7],[-1.7,-123.1],[3.1,-47.8],[-20.9,12.5],
      [2.4,40.3],[-29.4,66.3],[-5.1,72.1],[-20.8,170.8],[4.4,172.9],
      [-28.1,187.6],[-1.8,204.8],[-19,214.2]]){
      const [x,z]=world(p,u,v);
      const a=Math.floor(x/500),b=Math.floor(z/500),key=a+','+b;
      if(!chunks.has(key))chunks.set(key,decodeChunk((await w.buildChunk(a,b)).raw));
      assert.ok(!chunks.get(key).buildings.some(o=>pointInPoly(x,z,o.pts)),'Old block on seafront '+[u,v]);
    }
  }
  if(p.key==='inpungwon'){
    assert.ok(p.estimated && p.walks.length>=8);
    for(const tex of [obj.material.map,obj.material.emissiveMap]){
      assert.equal(tex.image.width,256);
      assert.equal(tex.image.height,256);
    }
    // Cross through a gap in the rail, then walk from the riverside to the doors.
    await crossSite(p,nearby,[[-39.65,29.24,0],[-39.65,25.4,0],[5.4,25.4,0],
      [5.4,20.82,1.62],[5.4,15.94,1.62]]);
    for(const x of [-3.09,5.4,9.645])await checkStairs(p,nearby,x,25.54,20.7,1.62);
    for(const [u,v] of [[-26,27.36],[46,27.36],[-32,22.28],[34,22.28]]){
      const [x,z]=world(p,u,v);
      assert.ok(nearby.push({x,z},.35,p.y+.5),'railing or planter '+[u,v]);
    }
    const [x,z]=world(p,5.4,2);
    const chunk=decodeChunk((await w.buildChunk(Math.floor(x/500),Math.floor(z/500))).raw);
    assert.ok(!chunk.buildings.some(o=>pointInPoly(x,z,o.pts)),'No ordinary block inside Inpungwon');
  }
  if(p.key==='jangchonwon'){
    assert.ok(p.estimated && p.walks.length>=13);
    for(const tex of [obj.material.map,obj.material.emissiveMap]){
      assert.equal(tex.image.width,256);
      assert.equal(tex.image.height,256);
    }
    // The two mapped pools sit on a finer grid than the lake mask.
    // Approach from the ring path and cross the deck between them.
    for(const path of [
      [[18.58,21.24],[18.1,18.36],[16.81,16.55],[10.05,11.4],[6.97,8.97],[5.98,6.69],[2.34,6.64],[-1.11,7.19],[-3.48,8.03]],
      [[-8.8,-3.9],[-4,-3.9],[0,-3.69],[3.4,-4.78],[8.3,-4.91]]
    ])await crossSite(p,nearby,path.map(([x,z])=>[x,z,0]));
    for(const [u,v] of [[0,1],[0,-8],[-7,1],[7,1],[-3,-7.5],[3,-8]]){
      const [x,z]=world(p,u,v);
      assert.ok(nearby.push({x,z},.35,p.y+.5),'No walking on the pool '+[u,v]);
    }
    const [x,z]=world(p,0,14.4);
    const chunk=decodeChunk((await w.buildChunk(Math.floor(x/500),Math.floor(z/500))).raw);
    assert.ok(!chunk.buildings.some(o=>pointInPoly(x,z,o.pts)),'Remove the old simplified ring');
  }
  if(p.key==='chongjinTheatre'){
    // A failed terrain sample in a neighbouring display can leave the
    // theatre visible and its entire lakeside approach missing.
    for(const name of ['KP Chongjin lake','KP Chongjin riding track']){
      assert.ok(scene.getObjectByName(name)?.geometry.index.count>0,name);
    }
    assert.ok(p.estimated && p.walks.length>=20);
    assert.equal(obj.geometry.groups.length,2);
    assert.ok(obj.material[1].isMeshStandardMaterial && obj.material[1].metalness<.3);
    // Enter between and beside the two planted strips. The stair on the
    // flank should connect to the same terrace, right around the drum.
    for(const x of [-20,0,20])await crossSite(p,nearby,[[x,80,0],[x,63,2.56],[x,61,2.56]]);
    await crossSite(p,nearby,[[-35.34,8.12,0],[-35.34,21,2.56],[-35.34,51,2.56],
      [-32.73,52,2.56],[-32.73,63.23,2.56],[0,63.23,2.56]]);
    for(const [a,b] of [[0,40],[-35.34,22],[-20,79],[22,86],[0,102]]){
      const [u,v]=world(p,a,b);
      const raw=await w.buildChunk(Math.floor(u/500),Math.floor(v/500));
      const roofs=decodeChunk(raw.raw).buildings.filter(o=>pointInPoly(u,v,o.pts));
      assert.equal(roofs.length,0,'Ordinary roof in theatre forecourt '+[a,b]);
    }
  }
  if(p.pack==='changjon'){
    const plan=changjon[p.key],walls=boxes.filter(b=>b.name===p.name);
    assert.equal(walls.length,plan.length*2);
    assert.ok(p.walks.length>=10&&p.estimated);
    for(const [i,[name,u,v]] of plan.entries()){
      const pos={x:p.x+u,z:p.z+v};
      assert.ok(nearby.push(pos,.35,p.y+.5),'Missing wall at '+name);
      assert.ok(walls[i*2+1].top>p.y-1,'Missing porch at '+name);
    }
    // Keep this street view out of the enclosed court across the road.
    if(p.key==='changjonRound')for(const [,u,v] of plan){
      for(let i=1;i<=20;i++){
        const t=i*.04,q={x:x+(p.x+u-x)*t,z:z+(p.z+v-z)*t};
        assert.ok(!nearby.push(q,.1,y+1.6),'Obscured round tower '+[u,v]);
      }
    }
  }
  if(p.key==='chongsan'){
    assert.ok(p.estimated && details.has(p.key));
    assert.equal(p.walks.length,12);
    const [u,v]=world(p,31.34,-49.32);
    const raw=await w.buildChunk(Math.floor(u/500),Math.floor(v/500));
    const back=decodeChunk(raw.raw).buildings.filter(o=>pointInPoly(u,v,o.pts));
    assert.equal(back.length,1,'Retain the small rear footprint');
    assert.ok(back[0].hEst && Math.abs(back[0].h-6.5)<.01);
    // Arrive from the square and reach all three paired doors. Check
    // both staircases in both directions, and the route to the annex.
    for(const x of [-3.42,0,3.42]){
      await crossSite(p,nearby,[[x,54,0],[x,42,.16],[x,35.55,.86],[x,27.45,1.98]]);
    }
    await crossSite(p,nearby,[[0,35.55,.86],[-38.2,35.55,.92],[-38.2,21.87,1.65]]);
    await crossSite(p,nearby,[[-48.22,35.55,1.19],[-43,35.55,1.05],[-38.2,35.55,.92]]);
  }
  if(p.key==='chongsanHall'){
    assert.ok(p.estimated && details.has(p.key));
    assert.equal(p.walks.length,8);
    // Use decoded geometry and the actual terrain, including the paired
    // trailer axles. An upright model leaves tyres floating on this grade.
    const a=obj.geometry.attributes.position;
    for(const [dx,w]of [[-2.11,.79],[0,.84],[3.43,.91],[6.51,.91]])for(const side of [-1,1]){
      const x=-18.56+dx,z=45.50+side*w;
      let contact=Infinity;
      for(let i=0;i<a.count;i++)if(Math.abs(a.getX(i)-x)<.23&&Math.abs(a.getZ(i)-z)<.23)
        contact=Math.min(contact,a.getY(i));
      const ground=await groundAt(...world(p,x,z))-p.y;
      assert.ok(Math.abs(ground-contact)<.031,'Tractor tyre '+[x,z,ground,contact]);
    }
    // A short flight from the village road, then the three separate doors.
    for(const x of [-2.12,0,2.12]){
      await crossSite(p,nearby,[[x,38.9,-.815+x*.023],[x,35.48,-.38],
        [x,30.72,.60],[x*1.53,27.74,.60],[x*1.53,24.95,1.72]]);
    }
    // The mapped side approaches meet either end of the paved court.
    await crossSite(p,nearby,[[-21.72,28.97,-.85],[-15.4,28.97,.6],
      [15.26,28.97,.6],[17.81,28.97,.045]]);
  }

  if(p.pack==='chongchun-east'){
    assert.ok(details.has(p.key)&&p.estimated);
    assert.ok(counts.get(p.key)[0]<=700*3&&counts.get(p.key)[1]<=18000*3);
    assert.ok(p.walks.length>=7);
    const [start,end,h,u,a,b,t]={
      athleticsHall:[50.4,41.13,2.55,3.83,0,0,29.64],
      athletesDorm:[29.98,21.96,1.87,3.96,0,14.2,48.59],
      tableTennisHall:[48.9,36.911,2.55,3.57,0,0,23.03]
    }[p.key];
    const [rx,rz]=world(p,a,b);
    const raw=await w.buildChunk(Math.floor(rx/500),Math.floor(rz/500));
    assert.ok(!decodeChunk(raw.raw).buildings.some(o=>pointInPoly(rx,rz,o.pts)));
    assert.ok(nearby.push({x:rx,z:rz},.35,p.y+.68));
    const roof=nearby.roofAt(rx,rz,p.y+t+1);
    assert.ok(Math.abs(roof-p.y-t)<.06,'Missing roof '+[p.key,roof,t]);
    assert.ok(!nearby.push({x:rx,z:rz},.4,roof+.5),'Blocked roof '+p.key);
    for(const x of [-u,0,u])await crossSite(p,nearby,[[x,start,0],[x,end,h]]);
    if(p.key==='athleticsHall'){
      // The other end joins a separate building. No path through it.
      for(const z of [-4.3,0,4.3])await crossSite(p,nearby,[[81.7,z,0],[70.91,z,2.72]]);
    }
    if(p.key==='tableTennisHall'){
      for(const [x,z] of [[12.94,80.06],[-21.44,51.63],[-14.61,53.59]]){
        const [a,b]=world(p,x,z),[u,v]=world(p,x,z+4);
        assert.ok(nearby.push({x:a,z:b},.36,p.y+1.54));
        checkKerb(p,traffic,a,b,Math.atan2(u-a,v-b),0);
      }
    }
  }
  if(p.key==='eyeHospital'){
    assert.ok(details.has(p.key)&&p.estimated);
    assert.ok(counts.get(p.key)[0]<=500*3&&counts.get(p.key)[1]<=17400*3);
    assert.ok(p.walks.length>=8);
    // A car can pass left to right under the canopy. Walking to a
    // door from the forecourt stays under it until the last low sill.
    await crossSite(p,nearby,[[-7.17,21.47,0],[-2.79,20.09,0],[7.05,19.92,0],[11.58,21.28,0]]);
    for(const x of [-.67,2.14,4.95])await crossSite(p,nearby,[[x,23.92,0],[x,17.37,.09]]);
    for(const x of [-1.61,.01,5.82])for(let i=-4;i<=4;i++){
      const [u,v]=world(p,x,20+i*.37);
      assert.ok(!nearby.push({x:u,z:v},.4,p.y+3.81),'Low canopy '+[x,i]);
      assert.ok(nearby.push({x:u,z:v},.27,p.y+4.7),'Missing slab '+[x,i]);
    }
    for(const [x,z,h] of [[0,1,19.28],[-29.32,28.75,34.26],[8,-23.7,7.78],[2.14,20.2,4.94]]){
      const [u,v]=world(p,x,z);
      const raw=await w.buildChunk(Math.floor(u/500),Math.floor(v/500));
      assert.ok(!decodeChunk(raw.raw).buildings.some(o=>pointInPoly(u,v,o.pts)));
      const top=nearby.roofAt(u,v,p.y+h+1);
      assert.ok(Math.abs(top-p.y-h)<.05,'Missing roof '+[p.key,top,h]);
    }
  }
  if(p.key==='pyongyangMaternity'){
    assert.ok(details.has(p.key)&&p.estimated);
    for(const x of [-19.49,-15.8,-12.11]){
      await crossSite(p,nearby,[[x,58,0],[x,46.63,3.4],[x,20.2,3.4]]);
    }
    // Follow the actual bends up, across the landing and down again.
    // Keep both sides of the lane usable as well as the centre line.
    const lane=[[-41.8,75,.01],[-41.6,73.3,.06],[-40.1,61.2,.57],[-42.6,55.9,1.08],
      [-43.4,51.4,1.53],[-42.7,47.1,1.98],[-41.2,44.2,2.3],[-37.9,41.6,2.69],
      [-32.5,40.1,3.11],[-23.4,39.8,3.4],[-8.2,39.8,3.4],[1.9,39.8,3.05],
      [5.9,40.4,2.76],[9.8,42.7,2.35],[12.3,45.8,1.97],[13.6,48.7,1.65],
      [14,52.6,1.26],[13.2,56.9,.85],[11.7,62.1,.43],[10.4,72.5,.06],[10.2,74.4,.01]];
    for(const offset of [-1.35,0,1.35]){
      await crossSite(p,nearby,lane.map(([x,z,h],i)=>{
        const a=lane[Math.max(0,i-1)],b=lane[Math.min(lane.length-1,i+1)];
        const t=Math.atan2(b[1]-a[1],b[0]-a[0]);
        return [x-offset*Math.sin(t),z+offset*Math.cos(t),h];
      }));
    }
    await crossSite(p,nearby,[[-77.8,9,.77],[-77.8,-2,.73],[-77.8,-9,.74]]);
    await crossSite(p,nearby,[[43.8,9,.34],[43.8,-2,.36],[43.8,-9,.48]]);
    for(const [a,b,h] of [[-105.86,46.15,1.16],[72.94,44.58,1.23],[89.08,20.4,1.41]]){
      await crossSite(p,nearby,[[a,b,h],[a,b-2.52,h+.04]]);
    }
    for(const u of [-7.43,7.43]){
      const [a,b]=world(p,-15.8+u,30.5);
      assert.ok(nearby.push({x:a,z:b},.35,p.y+3.9),'Missing porch rail');
    }
    const jets=scene.getObjectByName('KP maternity fountains');
    assert.ok(jets?.visible && jets.isPoints);
    const season=k=>local.update({x,z},new Map(),collider,()=>({k,a:0}),seasonTint,12);
    season('bare');
    assert.ok(!jets.visible);
    motion.matches=true;
    season('green');
    assert.ok(jets.visible && jets.material.uniforms.time.value===0);
    motion.matches=false;
    local.update({x,z},new Map(),collider);
    assert.ok(jets.material.uniforms.time.value>0);
  }
  if(p.pack==='chongchun-courts'){
    assert.equal(p.finish,'chongchuncourts');
    assert.ok(courtPanels>=2,'Court facade and night mask must load');
    assert.ok(details.has(p.key) && p.estimated && p.walks.length>=8);
    const [far,near]=counts.get(p.key);
    assert.ok(far<=300*3 && near<=12000*3,'Chongchun sports hall triangle budget');
  }
  if(p.key==='handballHall'){
    for(const a of [-31.94,30.86])for(const d of [-2.94,0,2.94])
      await crossSite(p,nearby,[[a+d,40,0],[a+d,32.31,.48],[a+d,25.89,.48]]);
  }
  if(p.key==='basketballHall'){
    for(const a of [-4.49,-1.46,1.57])await crossSite(p,nearby,[[a,58,0],[a,39.2,0],[a,35.38,.648],[a,33.12,.648]]);
    await crossSite(p,nearby,[[42,-.2,.99],[40.62,-.2,1.01]]);
    await crossSite(p,nearby,[[-43.19,-1.73,.93],[-41.54,-1.73,.9]]);
  }
  if(p.key==='sportsFactory'){
    await crossSite(p,nearby,[[19.3,59,.01],[19.3,29,.33],[20.3,6,1.05],[20.3,-20,.93]]);
    const [u,v]=world(p,1,27);
    assert.ok(!nearby.push({x:u,z:v},.35,p.y+1.19),'Courtyard filled');
    const [a,b]=world(p,11.67,55.62);
    assert.ok(nearby.push({x:a,z:b},.35,p.y+.51),'Missing equipment trolley');
    for(const a of [-5.83,-3.31,-.79])await crossSite(p,nearby,[[a,61.19,0],[a,53,.01]]);
  }
  if(p.key==='riverGardens'){
    // The four arms of a lamp used to appear as the walls of a house.
    // Check the streamed building chunks as well as the district mesh.
    const lights=[
      [-81.449,89.939,8.97],[77.996,94.531,8.43],
      [80.031,-80.472,10.72],[-83.776,-82.048,10.93],
      [93.759,151.575,5.26],[44.779,150.544,5.26],
      [-49.922,147.744,5.26],[-98.922,145.632,5.26],
      [-96.52,-7.2,10.78],[76.08,30.03,10.78],
    ];
    const {position,uv}=obj.geometry.attributes;
    assert.ok(position.count<=370000 && counts.get(p.key)[0]<54000);
    assert.equal(p.finish,'eastbank');
    const tops=lights.map(()=>-Infinity);
    for(let i=0;i<position.count;i++){
      // Glass in the left portion of cell 9, shared by the night map.
      if(Math.floor(uv.getY(i)*4)!==1 || uv.getX(i)<.25 || uv.getX(i)>.35)continue;
      const u=position.getX(i)+89.08,v=position.getZ(i)-33.6;
      for(const [j,[a,b]] of lights.entries()){
        if(Math.abs(a-u)<2.62 && Math.abs(b-v)<2.62)tops[j]=Math.max(tops[j],p.y+position.getY(i));
      }
    }
    for(const [j,[a,b,h]] of lights.entries()){
      const [u,v]=world(p,a-89.08,b+33.6);
      const chunk=decodeChunk((await w.buildChunk(Math.floor(u/500),Math.floor(v/500))).raw);
      assert.ok(!chunk.buildings.some(o=>pointInPoly(u,v,o.pts)),'House over a lamp '+j);
      assert.ok(nearby.push({x:u,z:v},.12,h+.73),'Missing lamp base '+j);
      assert.ok(Math.abs(tops[j]-h-(j<4?5.44:j<8?8.43:1.91))<.06,'Unlit lamp '+[j,tops[j]]);
      if(j>=4)continue;
      for(const du of [-1.72,1.72])for(const dv of [-1.72,1.72]){
        const ground=await groundAt(...world(p,a+du-89.08,b+dv+33.6));
        assert.ok(ground>h-.38 && ground<h+.317,'Plinth off the ground '+[j,ground,h]);
      }
      for(const du of [-2.28,2.28]){
        const [x,z]=world(p,a+du-89.08,b+33.6);
        assert.ok(!nearby.push({x,z},.34,h+.77),'Blocked passage past the lamp '+j);
      }
    }
  }
  if(p.key==='sosanStadium'){
    assert.equal(p.finish,'sosanstadium');
    assert.ok(details.has(p.key) && p.estimated && p.walks.length>=9);
    assert.ok(stadiumPanels>=2,'Scoreboard surface and night mask');
    const [far,near]=counts.get(p.key);
    assert.ok(far<=6000 && near<=114000,'Stadium vertex budget');
    for(const x of [-52,-26,0,26,52])
      await crossSite(p,nearby,[[x,101.8,.12],[x,108.3,.12],[x,131.78,10.64]]);
    await crossSite(p,nearby,[[0,102,.12],[0,53,.12],[0,-6.98,.12],[0,-49.21,15.84]]);
    for(const u of [-85.94,86.68])
      await crossSite(p,nearby,[[u,142,.12],[u,104,.12],[u,51,.12],[Math.sign(u)*56,51,.12]]);
  }
  if(p.pack==='hamhung-quarter'){
    assert.equal(p.finish,'hamhungquarter');
    assert.ok(details.has(p.key) && p.estimated && p.walks.length>=6);
    assert.ok(hamPanels>=2,'Hamhung shop front and night mask');
    const [far,near]=counts.get(p.key);
    const limits={
      hamhungCorner:[2400,90000],hamhungGallery:[1300,11000],hamhungShops:[920,26800]
    }[p.key];
    assert.ok(limits && far<=limits[0] && near<=limits[1],'Hamhung vertex budget at '+p.key);
    const landings={
      hamhungCorner:[[-20.8,4,28],[-38,-17,25.1],[-26,-34,25.05],[39,0,24.98],[27,-1,23.54]],
      hamhungGallery:[[-4,1,16.79]],
      hamhungShops:[[-23,0,16.26],[-5.51,1,6.59],[18,0,14.57]]
    }[p.key];
    for(const [a,b,h] of landings){
      const [u,v]=world(p,a,b);
      const chunk=decodeChunk((await w.buildChunk(Math.floor(u/500),Math.floor(v/500))).raw);
      assert.ok(!chunk.buildings.some(o=>pointInPoly(u,v,o.pts)),'Overlapping block at '+p.key);
      assert.ok(nearby.push({x:u,z:v},.35,p.y+.68));
      const roof=nearby.roofAt(u,v,p.y+h+1);
      assert.ok(Math.abs(roof-p.y-h)<.025,'Roof landing '+[p.key,a,b,roof,h]);
      assert.ok(!nearby.push({x:u,z:v},.35,roof+.5),'Blocked roof at '+p.key);
    }
    if(p.key==='hamhungCorner'){
      await crossSite(p,nearby,[[-21.1,4,28],[-13.6,2.33,28],[-1.76,2.33,28]]);
      await crossSite(p,nearby,[[-20.32,20.65,0],[-18.68,11.66,.316]]);
      await crossSite(p,nearby,[[-6.55,19.7,0],[-6.57,14.45,.122]]);
    }else if(p.key==='hamhungGallery'){
      for(const x of [-19.71,-1.435,16.846])await crossSite(p,nearby,[[x,15,0],[x,6.26,.196]]);
      await crossSite(p,nearby,[[34.63,15,0],[34.63,8.06,.186]]);
    }else{
      await crossSite(p,nearby,[[-5.51,13.3,0],[-5.51,4.75,.495]]);
      for(const x of [-35.635,-14.335,7.453,34.907])await crossSite(p,nearby,[[x,10,0],[x,6,.286]]);
    }
  }
  if(p.key==='goldLane'){
    assert.equal(p.finish,'goldLane');
    assert.ok(bowlingPanels>=2,'Lane masking unit and illuminated numbers');
    assert.ok(details.has(p.key) && p.estimated && p.walks.length>=20);
    const [far,near]=counts.get(p.key);
    assert.ok(far<=2400 && near<=144000,'Pyongyang Gold Lane vertex budget');
    // The hall floor and the solid annexe have separate landing surfaces.
    for(const [a,b,h] of [[0,22.73,10.75],[8.9,19.15,6.05],[57.7,27.64,6.22],[43.7,-15,6.11],[0,-30,6]]){
      const [u,v]=world(p,a,b);
      assert.ok(Math.abs(nearby.roofAt(u,v,Infinity)-p.y-h)<.12,'Roof at '+[a,b,h]);
    }
    for(const a of [-2.15,0,2.15])
      await crossSite(p,nearby,[[a,48,0],[a,36,.78],[a,28,.78],[a,15,.78],[a,8.16,.78]]);
    await crossSite(p,nearby,[[0,8.16,.78],[0,0,.78],[0,-18.67,.78]]);
    await crossSite(p,nearby,[[-27,8.16,.78],[28.9,8.16,.78]]);
    await crossSite(p,nearby,[[0,22.66,.78],[-15.13,22.66,.78]]);
    await crossSite(p,nearby,[[51.9,47,.03],[51.9,38,.755],[51.9,35.99,.755]]);
    for(const [a,b,h] of [[23.39,43.87,.51],[3.04,4.6,1.32],[-16.36,22.7,1.32]]){
      const [u,v]=world(p,a,b);
      assert.ok(nearby.push({x:u,z:v},.35,p.y+h),'Missing shuttle, console or service desk');
    }
    // The narrow part of the rack is lower than the hood. Sample both at
    // the actual walker's height, including the clear space on each side.
    const contact=(u,v)=>{
      const [x,z]=world(p,u,v);
      return !!nearby.push({x,z},.35,p.y+.78+.5)?.b?._landmark;
    };
    for(let i=0;i<20;i++){
      const x=(i-9.5)*3.08;
      for(const z of [2.87,3.39,3.64,3.89,4.22]){
        assert.ok(contact(x,z),'Missing ball return '+[i,z]);
        for(const d of [-.71,.71]){
          // One scoring terminal is offset to keep the central aisle open.
          const terminal=i===10 && d<0 && z>=3.89;
          assert.equal(contact(x+d,z),terminal,'Beside ball return '+[i,d,z]);
        }
      }
    }
  }
  if(p.key==='songdowonHall'){
    assert.ok(details.has(p.key) && p.estimated && hallSigns>=6);
    assert.equal(p.finish,'songdowonHall');
    assert.equal(p.walks.length,60);
    const [far,near]=counts.get(p.key);
    assert.ok(far<6900 && near<49000);
    for(let i=0;i<6;i++){
      const a=6.45+(i-2.5)*5.37;
      await crossSite(p,nearby,[[a,48.2,.068],[a,41.47,.48]]);
    }
    await crossSite(p,nearby,[[70.9,144,0],[70.9,111,-.073],[70.9,26.64,0],[81.73,26.64,.27]]);
    await crossSite(p,nearby,[[38.7,102,.068],[38.7,113.47,.34]]);
    await crossSite(p,nearby,[[-21.62,14.53,0],[-28.74,14.53,.22]]);
    for(const [a,b,h] of [[6.3,42.2,16.56],[8,-21,23.39],[70.9,126.7,5.24],[54.72,107.41,19.49]]){
      const [u,v]=world(p,a,b);
      assert.ok(Math.abs(nearby.roofAt(u,v,Infinity)-p.y-h)<.021,p.key+' roof '+[a,b]);
    }
  }
  if(p.key==='songdowonField'){
    assert.ok(details.has(p.key) && p.estimated && yardSigns>=8);
    assert.equal(p.finish,'songdowonField');
    assert.equal(p.walks.length,62);
    const [far,near]=counts.get(p.key);
    assert.ok(far<6500 && near<=96000);
    // Check the packed handrail and the player's collision radius together.
    obj.updateWorldMatrix(true,false);
    function guard(a,b,da,db){
      const [x,z]=world(p,a,b),feet=local.deck(x,z);
      assert.ok(nearby.push({x,z},.35,feet+.5),'Open edge of stand '+[a,b]);
      const [u,v]=world(p,a+da,b+db);
      const ray=new THREE.Raycaster(new THREE.Vector3(u,feet+1.3,v),new THREE.Vector3(0,-1,0),0,.6);
      assert.ok(ray.intersectObject(obj,false).length,'Missing rail mesh '+[a,b]);
    }
    for(const s of [-1,1]){
      const first=s>0?46:-38.7;
      const rear=-52+first+s*9.417;
      await crossSite(p,nearby,[[-35.72,rear,2.814],[35.72,rear,2.814]]);
      for(const a of [-35.72,-25.62,-10.98,0,10.98,25.62,35.72]){
        await crossSite(p,nearby,[[a,-52,.11],[a,-52+first-s*.19,.11],[a,-52+first+s*7.04,2.814]]);
        guard(a,-52+first+s*10.51,0,s*.22);
      }
      for(const x of [-1,1]){
        for(const d of [3.4,7.04])guard(x*36.48,-52+first+s*d,x*.24,0);
        // Side rails need a return post above the landing as well.
        const z=-52+first+s*9.411;
        const [a,b]=world(p,x*36.48,z),[u,v]=world(p,x*36.72,z);
        const dir=new THREE.Vector3(u-a,0,v-b).normalize();
        const probe=new THREE.Raycaster(new THREE.Vector3(a,p.y+2.814+.63,b),dir,0,.32);
        assert.ok(probe.intersectObject(obj,false).length,'Unsupported side rail '+[x,s]);
      }
    }
    // Check the six steps at the back and the shorter flights at the
    // service lane. The ground rises towards the last eastern joint.
    for(const a of [-59,-48,43,56,63])
      await crossSite(p,nearby,[[a,-94.51,-.9],[a,-89.03,.11]]);
    for(const [a,start] of [[-60,-.426],[-48,-.429],[44,-.361],[61,-.179],[68,-.041]])
      await crossSite(p,nearby,[[a,-3.71,start],[a,-7.214,.11]]);
    for(const [a,b,height] of [[10.91,-96.21,8.291],[-76.337,-41.353,8.907],[-13.56,32.731,11.82]]){
      const [u,v]=world(p,a,b);
      assert.ok(Math.abs(nearby.roofAt(u,v,Infinity)-p.y-height)<.021,p.key+' roof '+[a,b,nearby.roofAt(u,v,Infinity),p.y+height]);
    }
    await crossSite(p,nearby,[[-61,-41.353,.11],[-70.42,-41.353,.11],[-76,-41.353,1.374]]);
  }
  if(p.key==='songdowonAquarium'){
    assert.ok(p.estimated && details.has(p.key));
    assert.equal(p.finish,'songdowonAquarium');
    assert.ok(reefSigns>=4);
    assert.ok(nearby.roofAt(x,z,Infinity)<y+.5,'Aquarium entrance');
    const parts=movingParts.get(p.key);
    assert.deepEqual(parts.map(k=>k.period),[27,-34,42]);
    assert.equal(obj.children.length,3);
    let tail=obj.geometry.drawRange.count;
    for(const part of obj.children){
      assert.equal(part.name,'Songdowon shoal');
      assert.equal(part.geometry.attributes.position,obj.geometry.attributes.position);
      assert.equal(part.geometry.drawRange.start,tail);
      tail+=part.geometry.drawRange.count;
      assert.ok(part.geometry.boundingSphere.radius>1);
    }
    assert.equal(tail,obj.geometry.attributes.position.count);
    assert.ok(tail<44000);
    // Rotating a close range may never sweep into the player's tube.
    // Bound the entire orbit from the radius of each packed vertex.
    const {position}=obj.geometry.attributes;
    for(const [i,{geometry}] of obj.children.entries()){
      const {pivot:[a,,b]}=parts[i],{start,count}=geometry.drawRange;
      for(let j=start;j<start+count;j++){
        const radius=Math.hypot(position.getX(j)-a,position.getZ(j)-b);
        const h=position.getY(j);
        if(i===2)assert.ok(h>4.53 && h<6.91 && radius<8.95);
        else assert.ok(Math.abs(a-.318)-radius>3.16 && Math.abs(a-.318)+radius<9.24 &&
          Math.abs(b+9.999)+radius<10.07 && h>.39);
      }
    }
    const {animateRides}=await import('../../public/app-ext/north-songdowon-aquarium.js');
    const show=new THREE.Mesh(obj.geometry,obj.material),tick=animateRides(THREE,show,parts);
    for(const [i,child] of show.children.entries()){
      tick(0);
      const begin=child.quaternion.clone();
      tick(Math.abs(parts[i].period)/2);
      assert.ok(begin.angleTo(child.quaternion)>3.14);
      tick(Math.abs(parts[i].period));
      assert.ok(begin.angleTo(child.quaternion)<.0001);
      child.geometry.dispose();
    }
    let released=0;
    for(const child of obj.children)child.geometry.addEventListener('dispose',()=>released++);
    motion.matches=true;
    local.update({x,z},new Map(),collider);
    const still=scene.getObjectByName(p.name);
    assert.equal(released,3);
    assert.equal(still.children.length,0);
    assert.equal(still.geometry.drawRange.count,Infinity);
    motion.matches=false;
    local.update({x,z},new Map(),collider);
    assert.equal(scene.getObjectByName(p.name).children.length,3);
    for(const x of [-1.212,.318,1.848]){
      await crossSite(p,nearby,[[x,-36.756,0],[x,-33.379,.324],[x,-27,.324],[x,-20.351,.324],[x,-.134,.324],[x,5.437,.324]]);
    }
    for(const s of [-1,1]){
      const [u,v]=world(p,.318+s*3.179,-9.999);
      assert.ok(nearby.push({x:u,z:v},.35,p.y+.79),'Aquarium tank wall');
    }
    for(const [a,b,h] of [[.318,-9.999,12.614],[.318,-32.158,5.222],[.31,23.81,6.104]]){
      const [u,v]=world(p,a,b);
      assert.ok(Math.abs(nearby.roofAt(u,v,Infinity)-p.y-h)<.11,'Aquarium roof '+[a,b,h,nearby.roofAt(u,v,Infinity)-p.y]);
    }
  }
  if(p.pack==='songdowon-shore'){
    assert.equal(p.finish,'songdowonShore');
    assert.ok(shoreSigns>=4);
    assert.ok(p.estimated && details.has(p.key));
    const paths={songdowonHotel:53,tongmyongHotel:69,songdowonPavilion:43,songdowonStage:120};
    assert.equal(p.walks.length,paths[p.key]);
    // The search landing must not invoke safeTeleport's nearest-road
    // fallback under the rim of the stage or a projecting entrance roof.
    assert.ok(nearby.roofAt(x,z,Infinity)<y+.5,'Shore arrival under roof '+p.key);
    const [far,near]=counts.get(p.key);
    assert.ok(far<4200&&near<105000,'Wonsan shore '+p.key+' '+far+' '+near);
    function roof(x,z,h){
      const [u,v]=world(p,x,z),top=nearby.roofAt(u,v,Infinity)-p.y;
      assert.ok(Math.abs(top-h)<.109,'Shore roof '+[p.key,x,z,h,top]);
    }
    function solid(x,z,h=0){
      const [u,v]=world(p,x,z);
      assert.ok(nearby.push({x:u,z:v},.35,p.y+h+.53),'Shore obstacle '+[p.key,x,z]);
    }
    if(p.key==='songdowonHotel'){
      roof(11.558,49.131,38.142);roof(-29.775,74.046,6.38);
      roof(-84.467,9.47,7.483);roof(55.41,-82.704,9.534);
      solid(-1.623,80.123,.46);solid(-29.775,66.095);solid(-34.71,72.642);
      for(const [x,z] of [[-34.15,36.4],[-6.36,27.531]]){
        const [u,v]=world(p,x,z);
        assert.ok(nearby.roofAt(u,v,Infinity)<p.y+.213,'Songdowon courtyard');
      }
      for(const x of [-31.741,-27.809]){
        await crossSite(p,nearby,[[x,78.642,0],[x,67.736,.358]]);
      }
      for(const dx of [-3.356,3.711])for(const dz of [-1.146,1.146]){
        const [u,v]=world(p,-1.623+dx,80.123+dz);
        assert.ok(Math.abs((await groundAt(u,v))-p.y)<.077,'Coach wheels');
      }
    }
    if(p.key==='tongmyongHotel'){
      roof(-13,-10,34.994);roof(2.15,18,4.913);roof(39,-3,7.926);
      solid(2.064,14.619);solid(-3.461,17.486);solid(-11.94,-14);
      for(const x of [-1.217,2.064,5.38]){
        await crossSite(p,nearby,[[x,20.986,0],[x,15.84,.501]]);
      }
    }
    if(p.key==='songdowonPavilion'){
      roof(-4.948,7.719,10.939);roof(9.982,1.549,8.97);roof(-14.664,-3.675,8.291);
      solid(-4.948,14.866);solid(3.866,14.654);solid(9.917,14.141);solid(10.032,19.734);
      for(const x of [-6.106,-3.79]){
        await crossSite(p,nearby,[[x,19.49,0],[x,15.947,.692]]);
      }
    }
    if(p.key==='songdowonStage'){
      roof(0,3.025,15.724);roof(-17.434,1.41,14.191);roof(27.74,-4.455,9.232);
      solid(0,13.65,1.77);solid(19.447,6.567);solid(12.866,15.621,-.18);
      for(const s of [-1,1]){
        await crossSite(p,nearby,[[s*27.7,12.78,0],[s*27.7,3.271,1.77],[s*2.37,3.271,1.77],[s*2.37,16.4,1.77]]);
      }
      for(let i=-3;i<=3;i++){
        const a=i*.256;
        await crossSite(p,nearby,[[41.56,0],[54.232,1.98],[67.276,4.14],[79.381,6.12]].map(([r,h])=>[r*Math.sin(a),r*Math.cos(a)-16,h]));
      }
    }
  }
  if(p.pack==='masik-ski'){
    assert.equal(p.finish,'masikSki');
    assert.ok(skiSigns>=22);
    const [far,near]=counts.get(p.key);
    assert.ok(far<=5800&&near<80000&&p.estimated&&p.walks.length>=12);
    function landing(u,v,h){
      const [a,b]=world(p,u,v);
      assert.ok(Math.abs(nearby.roofAt(a,b,Infinity)-p.y-h)<.11,'Lift roof '+[p.key,u,v,h]);
    }
    const route=points=>crossSite(p,nearby,points);
    if(p.key==='masikBase'){
      landing(0,6,8.161);
      landing(4.24,14.43,7.692);
      landing(-13.446,-7.38,9.93);
      landing(-13.416,-22.318,4.223);
      await route([[-13.49,-25,0],[-13.49,-22,.6],[-6.177,-22,.6],[-6.177,-20,.6],[-5.247,-19.772,.6],[-5.247,18.13,.6]]);
    }
    if(p.key==='masikPeak'){
      landing(7.323,-.892,8.161);
      landing(1,16,5.144);
      await route([[15.75,3.5,0],[11.8,3.5,.6],[11.8,9.02,.6],[1.79,8.739,.6],[1.79,19.82,.6],[2.4,19.966,.6],[16.8,26.63,-2.1],[19.07,27.68,-2.1]]);
    }
    if(p.key==='masikLodge'){
      landing(0,0,14.231);
      await route([[-8.227,-10.732,.6],[-7,-9.96,.6],[-7,7,.6],[9.35,6.97,.6]]);
      await route([[0,17,0],[0,12,.6],[0,6.97,.6],[9.35,6.97,.6],[9.35,5.41,.6],[9.35,-5.25,4.74],[9.35,-7,4.74],[0,-7,4.74]]);
      await route([[-10.53,-12.06,.6],[-7,-9.96,.6],[-4,-9.96,.6],[0,-7.44,.6]]);
    }
  }
  if(p.key==='masikBase'){
    const {skiCourses,createTrails,markersFor}=await import('../../public/app-ext/north-masik-course.js');
    const routes=p.pistes, {runs,lines}=skiCourses(routes);
    assert.equal(runs.size,26);
    assert.ok(lines.length===11 && lines.reduce((n,q)=>n+q.count,0)===50);
    const fixtures=markersFor(runs);
    assert.deepEqual(['signs','posts','rim','fences','lights'].map(k=>fixtures[k].length),[19,439,250,242,12]);
    const {x:ox,z:oz}=routes;
    // Check both tree batches at segment midpoints, including runs that
    // leave the lodge tile. The same slopes stay open for walking.
    function tree(x,z){
      const a=new Float32Array(16);
      a[12]=x;a[14]=z;
      const tile={tx:Math.floor(a[12]/500),tz:Math.floor(a[14]/500),trees0Mats:a,trees1Mats:a.slice()};
      w.north.clearTrees(tile);
      return [tile.trees0Mats,tile.trees1Mats];
    }
    for(const way of routes.ways)for(let i=3;i+3<way.length;i+=2){
      const x=ox+(way[i]+way[i+2])*.5,z=oz+(way[i+1]+way[i+3])*.5;
      assert.deepEqual(tree(x,z),[null,null]);
    }
    assert.ok(tree(ox+2983,oz-1270).every(Boolean));
    for(const l of lines){
      assert.ok(l.from>2 && l.to<l.track.length && l.span/l.count>19);
      let prev;
      for(let i=0;i<=50;i++){
        const p=l.pose(l.from+i*l.span/50);
        const height=await groundAt(ox+p.x,oz+p.z);
        assert.ok(height>=l.floor && (prev==null||height-prev<.22),'Masik descent at '+[l.track.way,i,height,prev]);
        assert.ok(Math.abs(p.lean)<=.44&&Math.abs(Math.hypot(p.u,p.v)-1)<.00001);
        prev=height;
      }
    }
    const stage=new THREE.Group(),play=createTrails(runtimeThree,stage,routes);
    const mobile=stage.getObjectByName('Masik downhill');
    const course=stage.getObjectByName('Masik course edges');
    const point=lines[0].pose(lines[0].from+65), pos={x:ox+point.x,z:oz+point.z};
    let available=true,drift=0,limit=0;
    const game={streamer:{hasTerrainAt:()=>available,terrainHeightAt:(a,b)=>700+drift+(b-oz)*.072},
      weather:{mode:'clear',snowLine:()=>limit}};
    const bare=()=>({k:'bare'}),leaves=()=>({k:'green'});
    play(pos,0,false,bare,11,game);
    // Skiers within 20 m of the walker carry a second, rounder set.
    assert.ok(mobile.visible&&(mobile.children.length===4||mobile.children.length===8));
    const ski=stage.getObjectByName('Masik skis');
    const poles=stage.getObjectByName('Masik piste poles');
    const net=stage.getObjectByName('Masik red netting');
    const bulbs=stage.getObjectByName('Masik floodlights');
    const nums=stage.getObjectByName('Masik run numbers');
    assert.ok(net.count>0&&bulbs.count>0);
    const matches=()=>[...mobile.children,...course.children].map(o=>
      o.isInstancedMesh?o.instanceMatrix.version:o.geometry.attributes.position.version);
    const start=ski.instanceMatrix.array.slice(0,16);
    play(pos,.11,false,bare,11,game);
    assert.notDeepEqual(ski.instanceMatrix.array.slice(0,16),start);
    play(pos,.22,true,bare,11,game);
    const frozen=matches();
    play(pos,4,true,bare,11,game);
    assert.deepEqual(matches(),frozen);
    drift=3;
    play(pos,7,true,bare,11,game);
    assert.notDeepEqual(matches(),frozen);
    available=false;
    play(pos,10,true,bare,11,game);
    assert.ok(!mobile.visible&&!poles.count&&!net.count);
    available=true;
    play(pos,13,false,bare,10,game);
    assert.ok(mobile.visible&&net.count>0);
    for(const a of [...course.children,...mobile.children]){
      if(!a.isInstancedMesh)continue;
      assert.ok(a.count<=a.instanceMatrix.count&&a.instanceMatrix.array.every(Number.isFinite));
    }
    for(const mode of ['storm','rain']){
      game.weather.mode=mode;
      play(pos,14,false,bare,10,game);assert.ok(!mobile.visible);
    }
    game.weather.mode='clear';
    play(pos,15,false,bare,2,game);assert.ok(!mobile.visible);
    limit=3000;
    play(pos,23,false,bare,10,game);assert.ok(!mobile.visible&&!net.count);
    limit=0;
    play(pos,29,false,leaves,10,game);assert.ok(!mobile.visible&&!net.count);
    play(pos,35,false,bare,10,game);assert.ok(mobile.visible);
    const sign=fixtures.signs[0];
    play({x:ox+sign.x,z:oz+sign.z},36,false,bare,10,game);
    assert.ok(nums.geometry.drawRange.count>0&&nums.geometry.drawRange.count%12===0);
    play(pos,37,false,bare,10,null);assert.ok(!mobile.parent.visible);

    // At 217 m the second skier reaches the walker about 1.87 s after
    // launch. Read the midpoint of the two ski shadows after steering.
    const bend=lines.find(l=>l.track.way===241550919).pose(217);
    for(const speed of [0,1.36]){
      const slope=new THREE.Group(),ride=createTrails(runtimeThree,slope,routes);
      let closest=Infinity,approach=false,passed=false;
      for(let i=0;i<=90;i++){
        const t=i/30,side=.5+speed*(t-1.87);
        const x=bend.x+side*bend.v,z=bend.z-side*bend.u;
        ride({x:ox+x,z:oz+z},t,false,bare,11,game);
        const shadows=slope.getObjectByName('Masik ski shadows');
        assert.ok(shadows?.visible);
        const m=shadows.instanceMatrix.array;
        for(let j=0;j<shadows.count;j+=2){
          const k=j*16;
          const dx=(m[k+12]+m[k+28])*.5-x,dz=(m[k+14]+m[k+30])*.5-z;
          const gap=Math.hypot(dx,dz),along=dx*bend.u+dz*bend.v;
          closest=Math.min(closest,gap);
          if(gap<4&&along<-1)approach=true;
          if(gap<4&&along>1&&approach)passed=true;
        }
      }
      assert.ok(passed&&closest>1.2,'Masik bend clearance '+[speed,closest]);
    }
  }

  if(p.key==='masikBase'||p.key==='masikPeak'){
    const {cableways,traceCable,cablePosition}=await import('../../public/app-ext/north-masik-cable.js');
    const way=cableways.find(r=>r.key===p.key),path=traceCable(way);
    const line=obj.parent.getObjectByName(p.key+' ropeway');
    const cars=line.children.filter(m=>m.name.startsWith(p.key+' carriers'));
    const total=key=>cars.reduce((n,m)=>n+key(m),0),stamps=()=>total(m=>m.instanceMatrix.version);
    const fixed=line.getObjectByName(p.key+' cables');
    assert.ok(line.visible&&cars.some(m=>m.visible)&&cars.every(m=>m.isInstancedMesh)&&fixed.isInstancedMesh);
    assert.equal(total(m=>m.count),way.gondola?52:34);
    assert.ok(fixed.count<=820&&fixed.count>340);
    const at=cablePosition(path,0),end=cablePosition(path,path.period-.0001);
    assert.ok(Math.hypot(at.x-end.x,at.y-end.y,at.z-end.z)<.01);
    const ray=new THREE.Raycaster(),dir=new THREE.Vector3(0,-1,0);
    const models=obj.parent.children.filter(t=>t.isMesh);
    scene.updateMatrixWorld(true);
    // Sample both strands including slow turns around the return wheels.
    const steps=Math.ceil(path.period*6),interval=path.period/way.count;
    for(let i=0;i<steps;i++){
      const time=i*path.period/steps,v=cablePosition(path,time),b=cablePosition(path,time+interval);
      const [u,w]=world(p,v.x,v.z);
      const ground=await groundAt(u,w),y=v.y-(way.gondola?4.07:3.121);
      const height=Math.max(ground,local.deck(u,w)??-Infinity);
      assert.ok(y-height>.03,'Lift at ground '+[p.key,i]);
      assert.ok(Math.hypot(v.x-b.x,v.y-b.y,v.z-b.z)>4.35,'Lift spacing '+[p.key,i]);
      const between=way.gondola?v.z>58&&v.z<2112:v.x>57&&v.x<735;
      if(between)assert.ok(y-height>3.72,'Slope overrun '+[p.key,i]);
      if(i%3===0&&way.gondola&&(v.z<28||v.z>2212)){
        for(const r of [-.929,0,.929]){
          const [x,z]=world(p,v.x+r,v.z);
          ray.set(new THREE.Vector3(x,v.y-.115,z),dir);ray.far=3.922;
          assert.ok(!ray.intersectObjects(models,false).length,'Blocked carrier '+[p.key,i,r]);
        }
      }
    }
    motion.matches=true;
    local.update({x,z},new Map(),collider);
    const stamp=stamps();
    local.update({x,z},new Map(),collider);
    assert.equal(stamps(),stamp);
    motion.matches=false;
    local.update({x,z},new Map(),collider);
    assert.ok(stamps()>stamp);
  }

  if(p.key==='masikryongHotel'){
    assert.equal(p.finish,'masikryong');
    assert.ok(hotelSigns>=16&&p.walks.length>=28);
    const [far,near]=counts.get(p.key);
    assert.ok(far<5500&&near<120000,'Masikryong Hotel mesh budget '+[far,near]);
    const route=points=>crossSite(p,nearby,points.map(([x,z,h=.85])=>[x-31.53,z+25.48,h]));
    await route([[0,29,0],[0,21],[0,10.82],[0,1.58],[0,-3.61]]);
    for(const s of [-1,1]){
      await route([[0,10.82],[12.35*s,10.82],[12.35*s,9.32],[12.35*s,-.56,4.99],[12.35*s,-6.6,4.99],[0,-6.6,4.99]]);
      await route([[0,10.82],[5.18*s,10.82],[5.18*s,1.58],[9.49*s,1.58]]);
    }
  }

  if(p.pack==='sinuiju-square'){
    assert.equal(p.finish,'sinuijuSquare');
    assert.ok(sinuijuSigns>=30);
    const [far,near]=counts.get(p.key);
    const [farLimit,nearLimit,walks,roofs]={
      sinuijuMuseum:[5000,82500,108,[[-3.55,37.3,15.94],[10.817,.15,14.43],[10.817,-40,14.43]]],
      sinuijuInn:[5200,86000,45,[[7.62,6.513,18.56],[-18.06,-15.628,18.56],[7.62,16.03,4.715]]],
      sinuijuReading:[2400,68500,71,[[0,.14,13.685],[0,11.319,4.834]]],
      sinuijuSquare:[5000,52500,86,[]]
    }[p.key];
    assert.ok(far<=farLimit&&near<=nearLimit,'Sinuiju mesh budget '+p.key);
    assert.ok(p.estimated&&p.walks.length>=walks);
    for(const [u,v,h]of roofs){
      const [x,z]=world(p,u,v);
      assert.ok(Math.abs(nearby.roofAt(x,z,Infinity)-p.y-h)<.1,'Sinuiju landing '+[p.key,u,v,h]);
    }
    if(p.key==='sinuijuMuseum'){
      await crossSite(p,nearby,[[-3.55,47,0],[-3.55,36.436,1.05],[-3.55,11.732,1.05],
        [10.817,11.732,1.05],[10.817,-27.232,1.05]]);
      // Both open courtyards are accessible at grade, not capped by a single roof.
      for(const x of [-3.782,23.09]){
        await crossSite(p,nearby,[[10.817,-10.976,1.05],[x,-10.976,1.05],[x,-27.232,1.05]]);
        const [u,v]=world(p,x,-17.4);
        assert.ok(!(nearby.roofAt(u,v,Infinity)>p.y+2),'Covered courtyard '+x);
      }
    }else if(p.key==='sinuijuInn'){
      await crossSite(p,nearby,[[7.62,20.471,0],[7.62,6.071,.6]]);
      for(const x of [-1.139,17.687]){
        await crossSite(p,nearby,[[7.62,8.601,.6],[x,8.601,.6],[x,1.741,.6]]);
      }
    }else if(p.key==='sinuijuReading'){
      await crossSite(p,nearby,[[0,16,0],[0,.198,.6]]);
      await crossSite(p,nearby,[[0,2.834,.6],[-8.522,2.834,.6],[-8.522,.032,.6],[-12.825,.032,.6],[-12.825,-4.919,.6]]);
      await crossSite(p,nearby,[[0,2.834,.6],[8.182,2.834,.6],[8.182,.083,.6],[22.831,.083,.6]]);
    }else{
      for(const s of [-1,1]){
        await crossSite(p,nearby,[[0,20.75,0],[0,13.574,.9],[9.102*s,13.574,.9],[9.102*s,-2.421,0]]);
        await crossSite(p,nearby,[[16.56*s,8.912,0],[9.102*s,8.912,.9]]);
      }
    }
  }
  if(p.key==='sinuiju'){
    assert.equal(p.finish,'culture');
    assert.ok(p.walks.length>=99);
    assert.ok(counts.get(p.key)[1]<=120000);
    for(const [a,b,h] of [[.815,2.706,24.159],[-2.135,16.212,7.94],[8,-14.696,13.452],[17,-47.441,12.04],[4,-69.61,10.05]]){
      const [u,v]=world(p,a,b);
      assert.ok(Math.abs(nearby.roofAt(u,v,Infinity)-p.y-h)<.1,'Station roof '+[a,b,h,nearby.roofAt(u,v,Infinity)-p.y]);
    }
    await crossSite(p,nearby,[[.815,25,.122],[.815,14.875,.982],[.815,3.493,.982],[.815,-4.8,.982],[.815,-12.683,.62]]);
    await crossSite(p,nearby,[[-5.82,5.859,.982],[.815,5.859,.982],[6.782,5.859,.982]]);
    await crossSite(p,nearby,[[-17.571,-38.333,.721],[-4.112,-38.333,.721],[-4.112,-40.827,.721],[-1.182,-40.827,.721],[-1.182,-38.333,.721],[10.565,-38.333,.721]]);
    await crossSite(p,nearby,[[-23.811,-12.683,.62],[.815,-12.683,.62],[23.811,-12.683,.62]]);
  }
  if(p.pack==='rajin-square'){
    assert.equal(p.finish,'rajinSquare');
    assert.ok(rajinSigns>=30);
    const [far,near]=counts.get(p.key);
    const [farLimit,nearLimit,walks,roofs]={
      rajinNamsan:[12000,87500,27,[[12.54,6.12,9.36],[14.41,19.49,6.33]]],
      rajinSquare:[7800,40500,54,[[8.75,-58.73,21.65],[2,-27.82,3.716]]],
      triangleBank:[3600,22500,28,[[0,-4.4,21.84],[0,16.84,6.316]]]
    }[p.key];
    assert.ok(far<=farLimit&&near<=nearLimit,'Rajin mesh budget '+p.key);
    assert.ok(p.estimated&&p.walks.length>=walks);
    for(const [u,v,h]of roofs){
      const [x,z]=world(p,u,v);
      assert.ok(Math.abs(nearby.roofAt(x,z,Infinity)-p.y-h)<.1,'Rajin landing '+[p.key,u,v,h]);
    }
    // Use the walker's shin height on the approach side of each fixture.
    const solid=(u,v,h)=>{
      const [x,z]=world(p,u,v);
      assert.ok(nearby.push({x,z},.35,p.y+h+.5)?.b?._landmark,'Missing contact '+[p.key,u,v,h]);
    };
    if(p.key==='rajinNamsan'){
      solid(.434,9.39,5.1); // bed
      solid(12.82,12.69,1.05); // left door leaf
      for(const x of [15.84,18.93])solid(x,9.8,1.05); // lower rails
      await crossSite(p,nearby,[[14.41,32,0],[14.41,24.2,1.05],[14.41,11.68,1.05],
        [17.375,11.68,1.05],[17.375,1.19,5.1],[12.62,1.19,5.1],[12.62,4.19,5.1],[7.777,4.19,5.1],
        [7.777,10.764,5.1],[1.96,10.764,5.1]]);
      await crossSite(p,nearby,[[-4.76,7.85,1.05],[12.044,7.85,1.05],[12.044,11.694,1.05],
        [19.41,11.694,1.05],[19.41,7.85,1.05],[29.518,7.85,1.05]]);
    }
    if(p.key==='rajinSquare'){
      // Enter through each gap in the glazing and cross between all three aisles.
      const a=26.33*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
      const aisle=(x,z,h=.15)=>[2+x*c-z*s,-27.82+x*s+z*c,h];
      solid(...aisle(5.03,3.3)); // front bench
      await crossSite(p,nearby,[aisle(-20.6,-3.13),aisle(20.6,-3.13)]);
      for(const x of [-15.378,0,15.378]){
        await crossSite(p,nearby,[aisle(x,7.81,0),aisle(x,3.41),aisle(x,-.401)]);
      }
      await crossSite(p,nearby,[aisle(-15.378,-.401),aisle(15.378,-.401)]);
      await crossSite(p,nearby,[[-37,9.884,.108],[17.4,9.884,.108]]);
    }
    if(p.key==='triangleBank'){
      solid(1.59,13.91,.9); // right door leaf
      for(const side of [-1,1]){
        const x=side*4.199;
        await crossSite(p,nearby,[[x,22.403,0],[x,16.31,.9],[0,16.31,.9],[0,6.472,.9],[side*7.17,6.472,.9]]);
      }
    }
  }
  if(p.key==='hwasonggak'){
    assert.equal(p.finish,'hwasonggak');
    assert.ok(gakSigns>=30);
    const [far,near]=counts.get(p.key);
    assert.ok(far<=6750&&near<=126000,'Hwasonggak mesh budget');
    assert.ok(p.estimated&&p.walks.length>=92);
    await crossSite(p,nearby,[[0,47.77,0],[0,41.57,1.384],[0,30.823,1.384],[0,18.49,1.384],
      [0,2.66,1.384],[0,-7.195,1.543],[0,-19.599,1.711]]);
    for(const s of [-1,1]){
      await crossSite(p,nearby,[[0,18.49,1.384],[s*17.963,18.49,1.384],[s*17.963,30.823,1.384],[0,30.823,1.384]]);
      await crossSite(p,nearby,[[0,23.2,1.384],[s*6.981,23.2,1.384]]);
      const [x,z]=world(p,s*6.981,22.84);
      assert.ok(nearby.push({x,z},.35,p.y+1.884),'Hwasonggak chair row');
    }
    for(const [u,v,h]of [[0,17.428,20.184],[0,38.086,9.363],[-42.311,39.011,9.899],[-34.679,28.479,9.733]]){
      const [x,z]=world(p,u,v);
      assert.ok(Math.abs(nearby.roofAt(x,z,Infinity)-p.y-h)<.1,'Hwasonggak landing '+[u,v,h,nearby.roofAt(x,z,Infinity)]);
    }
  }
  if(p.key==='hwasongRed'||p.key==='hwasongRound'){
    assert.equal(p.finish,'hwasongHomes');
    assert.ok(hwasongSigns>=30);
    const [far,near]=counts.get(p.key);
    assert.ok(far<=3600&&near<=132000,'Hwasong mesh budget');
    assert.ok(p.estimated && p.walks.length>=(p.key==='hwasongRed'?52:40));
    const red=p.key==='hwasongRed';
    if(red){
      await crossSite(p,nearby,[[-49.49,8.22,.833],[-49.49,11.89,.563],[-24.23,11.89,.451],[-24.23,7.37,.819]]);
      await crossSite(p,nearby,[[.91,22.17,.826],[.91,26.48,.127],[25.94,26.48,.127],[25.94,21.74,.826]]);
    }else{
      await crossSite(p,nearby,[[-11.68,36.37,.824],[-11.68,41.46,.153],[13.06,41.46,.203],[13.06,36.37,.824]]);
      await crossSite(p,nearby,[[-2.38,61.06,.385],[-2.38,66.42,.449],[-2.38,82.83,.58]]);
    }
    for(const [u,v,h] of red?
      [[-35.83,-20.86,140.05],[17.7,-6.65,140.05],[-50,2,12.48],[32,11,12.48]]:
      [[-20.71,-18.42,105.242],[25.44,-18.41,105.242],[1.01,1.02,14.211],[5,28,8.76],[1.04,14.68,12.334],[-16,14,8.76]]){
      const [x,z]=world(p,u,v);
      assert.ok(Math.abs(nearby.roofAt(x,z,Infinity)-p.y-h)<.1,'Hwasong landing '+[p.key,u,v,h,nearby.roofAt(x,z,Infinity)]);
    }
  }
  if(p.key==='yokjonStore'){
    assert.equal(p.finish,'yokjonStore');
    assert.ok(yokjonSigns>=30);
    const [far,near]=counts.get(p.key);
    assert.ok(far<=5700&&near<=136000,'Yokjon mesh budget');
    assert.ok(p.walks.length>=109);
    for(const [u,v,h] of [[-20.43,30.58,3.876],[3.9,30.58,3.876],[-21.1,-21.1,20.55],
      [-21.11,10.92,19.41],[41.53,4,19.54],[7.13,24,16.49],[33,23.64,16.49],[50,2,16.49]]){
      const [x,z]=world(p,u,v);
      assert.ok(Math.abs(nearby.roofAt(x,z,Infinity)-p.y-h)<.1,'Yokjon landing '+[u,v,h]);
    }
    await crossSite(p,nearby,[[-20.43,37.25,-.066],[-20.43,26.81,.61],[-20.43,15.62,.61],[3.9,15.62,.61],[3.9,26.81,.61],[3.9,37.25,.3]]);
    await crossSite(p,nearby,[[-30.3,20.54,.61],[20.12,20.54,.61]]);
    await crossSite(p,nearby,[[14,15.62,.61],[14,26.81,.61],[-30.3,26.81,.61],[-30.3,20.54,.61]]);
    await crossSite(p,nearby,[[-30.3,37.25,-.18],[32,37.25,.576]]);
    // The mapped footway west of the doors is separate from the plaza paths.
    await crossSite(p,nearby,[[-32.84,32.13,-.203],[-23.63,32.61,-.093]]);
    for(const x of [-21.54,-13.12,15.72,23.8]){
      const [u,v]=world(p,x,43.5);
      assert.ok(nearby.push({x:u,z:v},.35,local.deck(u,v)+.5),'Yokjon bench '+x);
    }
  }
  if(p.key==='daesongStore'){
    assert.equal(p.finish,'daesongStore');
    assert.ok(daesongSigns>=30);
    const [far,near]=counts.get(p.key);
    assert.ok(far<=4200&&near<=125000,'Daesong mesh budget');
    assert.ok(p.walks.length>=103);
    await crossSite(p,nearby,[[-8.14,33.2,.57],[14.72,33.2,.57]]);
    for(const [x,z,h] of [[-4.3,34.04,.57],[.76,34.04,.57],[-21.8,4.41,5.73]]){
      const [u,v]=world(p,x,z);
      assert.ok(nearby.push({x:u,z:v},.35,p.y+h+.5),'Daesong display or brace '+[x,z]);
    }
    for(const [u,v,h] of [[-14.89,29.91,4.88],[6.1,29.97,24.32],[-9,10.9,21.89],
      [34.54,33.22,12.15],[-24.4,-36,15.87],[-24.82,23.78,22.99]]){
      const [x,z]=world(p,u,v);
      assert.ok(Math.abs(nearby.roofAt(x,z,Infinity)-p.y-h)<.1,'Daesong landing '+[u,v,h]);
    }
    // The landing above the food hall must be accessible in both
    // directions. The same X and Z still carry the lower floor.
    for(const x of [-16.46,-13.9]){
      await crossSite(p,nearby,[[x,38,.039],[x,28.42,.57],[x,20.93,.57],[x,9.02,5.73],[x,6.58,5.73]]);
    }
    await crossSite(p,nearby,[[-15.18,38,.039],[-15.18,25,.57],[14.4,25,.57]]);
    await crossSite(p,nearby,[[-24.52,38,.039],[24.23,38,.039],[33,38,.03],[33,25.5,0]]);
    await crossSite(p,nearby,[[-16.46,6.58,5.73],[14.46,6.58,5.73],[14.46,19.21,5.73],[-8.76,19.21,5.73]]);
    // Keep both sides of the upper stairwell guarded even at its
    // lower end. The same span must stay open on the food floor.
    for(const [x,dir] of [[-17.94,1],[-12.42,-1]])for(const z of [12,16,20,21.3]){
      const [a,b]=world(p,x-dir*.18,z),pos={x:a,z:b};
      assert.ok(nearby.push(pos,.35,p.y+6.23),'Unguarded escalator edge '+[x,z]);
      assert.ok(Math.abs(nearby.roofAt(pos.x,pos.z,p.y+5.73)-p.y-5.73)<.01);
    }
    await crossSite(p,nearby,[[-19,21.82,.57],[-11.24,21.82,.57]]);
  }
  if(p.key==='rungnaWater'){
    assert.equal(p.finish,'rungnaWater');
    assert.ok(splashSigns>=26);
    const [far,near]=counts.get(p.key);
    assert.ok(far<=9000&&near<=115000,'Rungna water park mesh budget');
    assert.ok(p.walks.length>=83);
    // Feet must stop at the two basins and stay clear of the court posts.
    for(const [u,v] of [[-13.4,.7],[34,.62],[-40,2],[24,6]]){
      const [x,z]=world(p,u,v);
      assert.ok(nearby.push({x,z},.35,p.y+.5),'Open pool at '+[u,v]);
    }
    for(const x of [-48,-16,14,52]){
      await crossSite(p,nearby,[[x,17,0],[x,28.73,-1.9]]);
    }
    for(const h of [[-39,37],[-24,39.3],[34,39.7],[46.75,42.4],[-3.2,39.2],[10.82,43.09]]){
      const [x,z]=world(p,...h);
      assert.ok(!nearby.push({x,z},.35,p.y-1.4),'Court barrier at '+h);
    }
    // A standing player meets the mesh even where no post supports it.
    for(const [u,v,d] of [[-32.3,39.75,4.5],[40.3,39.76,4]]){
      for(const offset of [-3,0,3]){
        const [x,z]=world(p,u,v+offset);
        assert.ok(nearby.push({x,z},.35,p.y-1.4),'Walk through net at '+[u,v+offset]);
      }
      for(const side of [-1,1]){
        const z=v+side*(d+1.5);
        await crossSite(p,nearby,[[u-1,z,-1.9],[u+1,z,-1.9]]);
      }
    }
    // The upper cantilever must not hide the lower lookout in third person.
    // Sweep past both sides of the avatar and over the rails at eye height.
    scene.updateMatrixWorld(true);
    const ray=new THREE.Raycaster();
    const probe=(u,v,h)=>{
      const [x,z]=world(p,u,v);
      return new THREE.Vector3(x,p.y+h,z);
    };
    // The posts are in the collider, the diagonal braces are mesh only.
    for(const v of [-29.39,-20.28])for(const u of [-30.36,-29.74,-29.12]){
      ray.set(probe(u,v,.3),new THREE.Vector3(0,1,0));
      ray.far=1.8;
      assert.equal(ray.intersectObject(obj).length,0,'Headroom under launch tower '+[u,v]);
    }
    const eye=probe(50.21,6.12,9.5);
    for(const h of [1.31,1.6,1.9])for(let i=-10;i<=10;i++){
      const d=probe(43.29,6.12+i*.32,7.1+h).sub(eye);
      ray.set(eye,d.clone().normalize());
      ray.far=d.length()-.08;
      assert.equal(ray.intersectObject(obj).length,0,'Sightline under diving board '+[h,i]);
    }
    for(const level of [4,6]){
      const steps=[[53.71,9,0]],heights=[1.775,3.55,5.325,7.1,8.6,10.1];
      for(let i=0;i<level;i++){
        const z=i%2?6.12:.04,h=heights[i];
        steps.push([i%2?51.65:53.71,z,h],[i%2?53.71:51.65,z,h]);
      }
      steps.push([43.12,6.12,heights[level-1]]);
      await crossSite(p,nearby,steps);
    }
    await crossSite(p,nearby,[[47.47,3,0],[47.47,11,0]]);
    // Turn on each rest, climb the alternating stairs and return below
    // the launch platform. A simple roof or a single deck cannot pass both.
    const rise=[[-35.67,-19,0]];
    for(let i=0;i<8;i++){
      const x=i%2?-33.33:-35.67,z=i%2?-21.21:-27.54;
      rise.push([x,z,2*i+2],[i%2?-35.67:-33.33,z,2*i+2]);
    }
    rise.push([-29.74,-21.21,16],[-29.74,-28.06,16]);
    await crossSite(p,nearby,rise);
    await crossSite(p,nearby,[[-29.74,-18.5,0],[-29.74,-31.6,0]]);
  }
  if(p.key==='rungnaGate'){
    assert.equal(p.finish,'rungnaPark');
    assert.ok(rungnaSigns>=30);
    const [far,near]=counts.get(p.key);
    assert.ok(far<=6000&&near<=51000,'Rungna gate mesh budget');
    assert.ok(p.walks.length>=38);
    scene.updateMatrixWorld(true);
    const ray=new THREE.Raycaster();
    // Read all three centrelines from the road chunks. The two links
    // have not yet diverged at the ribs. Sample the signs and soffits.
    const angle=p.angle*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
    const tracks=traffic.flatMap(r=>{
      const a=-(r.u-p.x)*s+(r.v-p.z)*c,b=r.dz*c-r.dx*s;
      if(Math.abs(b)<.5 || -a/b<0 || -a/b>=1)return [];
      const centre=(r.u-p.x-r.dx*a/b)*c+(r.v-p.z-r.dz*a/b)*s;
      if(Math.abs(centre)>14)return [];
      return [{centre,width:2*(Math.sqrt(r.r2)-1.1)}];
    }).sort((a,b)=>a.centre-b.centre);
    assert.equal(tracks.length,3,'Rungna entrance roads');
    let clearance=Infinity,steps=0;
    for(const {centre,width}of tracks){
      for(const part of [-.47,-.28,0,.28,.47]){
        const a=centre+width*part;
        for(const b of [-2.39,0,2.39]){
          const [u,v]=world(p,a,b),floor=await groundAt(u,v);
          ray.set(new THREE.Vector3(u,floor+.28,v),new THREE.Vector3(0,1,0));
          const hit=ray.intersectObject(obj,false)[0];
          assert.ok(hit && hit.distance>4.35,'Road headroom '+[a,b,hit?.distance]);
          clearance=Math.min(clearance,hit.distance);
        }
      }
      for(let i=-52;i<=52;i++){
        const [u,v]=world(p,centre,i*.085),y0=await groundAt(u,v);
        assert.ok(!nearby.push({x:u,z:v},width*.47,y0+.76),'Pier in roadway '+[centre,i]);
        assert.ok((local.deck(u,v)??y0)<=y0+.3,'Arch blocks a walk below');
        steps++;
      }
    }
    console.log('Rungna road passages',steps,'minimum clearance',clearance.toFixed(2));
  }

  if(p.key==='rungnaDolphin'){
    const [far,near]=counts.get(p.key);
    assert.ok(far<=3100&&near<=105000,'Dolphinarium mesh budget');
    assert.equal(p.finish,'rungnaPark');
    assert.ok(p.walks.length>=47&&rungnaSigns>=30);
    for(const [a,b,h] of [[0,14,24.45],[-17,0,23.78],[0,40,22.12],[-37,-22,7.53]]){
      const [u,v]=world(p,a,b),roof=nearby.roofAt(u,v,Infinity)-p.y;
      assert.ok(Math.abs(roof-h)<.2,'Lost dolphinarium roof '+[a,b,h,roof]);
    }
    // The front steps, the foyer and the blue entrance under the
    // back row must all stay at floor level under the canopy.
    for(const a of [-1.04,0,1.04]){
      await crossSite(p,nearby,[[a,59,-.53],[a,51.4,1.35],[a,33,1.35],[a,8.14,1.35]]);
    }
    function polar(angle,r,h){
      return [r*Math.sin(angle),r*Math.cos(angle)-11.7,h];
    }
    for(const s of [-1,1]){
      for(const angle of [.477,.863]){
        const a=angle*s;
        await crossSite(p,nearby,[polar(a,20.84,1.35),polar(a,38.11,7.35)]);
      }
      // Check the spectator barrier from the aisle, not just the mesh.
      const [x,z]=world(p,s*6,4.85);
      assert.ok(nearby.push({x,z},.35,p.y+1.91),'Lost the pool railing');
    }
    const way=[];
    for(let i=-19;i<=19;i++)way.push(polar(.045*i,38.23,7.35));
    await crossSite(p,nearby,way);
  }
  if(p.pack==='hyesan-square'){
    assert.equal(p.finish,'hyesanSquare');
    assert.ok(squareSigns>=10);
    assert.ok(details.has(p.key)&&p.estimated&&p.walks.length>=30);
    const [far,near]=counts.get(p.key);
    assert.ok(far<3400&&near<72700,'Hyesan Square '+p.key+' '+far+' '+near);
    function roof(x,z,h){
      const [u,v]=world(p,x,z),top=nearby.roofAt(u,v,Infinity)-p.y;
      assert.ok(withinRoofRange(p.y+top+1,p.y));
      assert.ok(Math.abs(top-h)<.109,'Square roof '+[p.key,x,z,h,top]);
    }
    function solid(x,z,h=0){
      const [u,v]=world(p,x,z);
      assert.ok(nearby.push({x:u,z:v},.35,p.y+h+.53),'Square obstacle '+[p.key,x,z]);
    }
    if(p.key==='kwangjangStore'){
      roof(-7.64,-.114,15.27);roof(23.8,.4,14.013);
      // Walk both ways along the 3 m sidewalk generated beside the
      // 10.5 m road, including room for passing on either side.
      for(const side of [-1,0,1]){
        await crossSite(p,nearby,[[-49,10.96+side,0],[49,9.29+side,0]]);
      }
      solid(-11.88,6.58);solid(-21,7.221);
      for(const [x,z,h] of [[28.913,76.247,.34],[34.456,74.191,.34],
        [-32.423,64.33,1.09],[-27.008,63.921,1.09],[-21.365,64.394,1.09]]){
        solid(x,z,h);
        for(const dx of [-.74,.74])for(const dz of [-1.36,1.36]){
          const [u,v]=world(p,x+dx,z+dz);
          assert.ok(Math.abs((await groundAt(u,v))-p.y-h)<.072,'Parked wheels '+[x,z]);
        }
      }
      for(const x of [-13.288,-10.468,-7.648,-4.828,-2.008]){
        await crossSite(p,nearby,[[x,10.25,0],[x,5.862,.48]]);
      }
    }else if(p.key==='hyesanHall'){
      roof(-10,-5.388,16.14);roof(11.72,13.877,11.063);roof(11.644,-14.962,10.738);
      // Preserve the open inner ring, including the route under the wing.
      for(const x of [10.53,11.719,12.76]){
        const [u,v]=world(p,x,.585);
        assert.ok(nearby.roofAt(u,v,Infinity)<p.y+.213);
        await crossSite(p,nearby,[[x,27.945,0],[x,12.023,0],[x,-7.85,0]]);
      }
      solid(-8.493,23.573);solid(9.296,9.115);solid(8.092,-5.64);
      for(const x of [-17.898,-14.136,-10.374,-6.612,-2.85]){
        await crossSite(p,nearby,[[x,28.278,0],[x,22.378,1.106]]);
      }
    }else if(p.key==='hyesanOctagon'){
      roof(0,0,20.8);roof(7.2,3.75,19.321);
      for(const [x,z] of [[-14,4],[.31,-14.3],[14,-4.3],[3,14.1]])roof(x,z,13.284);
      solid(-1,16.22);solid(18.011,-1.24);
      for(const x of [-3.973,-1.112,1.756]){
        await crossSite(p,nearby,[[x,22.59,0],[x,18.312,.616]]);
        await crossSite(p,nearby,[[x+2.625,-22.592,0],[x+2.625,-18.35,.616]]);
      }
    }else{
      assert.equal(p.key,'ryanggangLibrary');
      roof(-31.75,-7.677,15.527);roof(-.3,9.38,15.64);roof(32.118,-5.218,15.527);
      roof(-24.467,-14.61,11.958);roof(2.76,-2.01,12.945);
      for(const x of [-5.552,-2.075,1.421,4.898])solid(x,13.957);
      for(const x of [-3.819,-.327,3.165]){
        await crossSite(p,nearby,[[x,17.051,0],[x,13.35,.735]]);
      }
    }
  }
  if(p.pack==='ryanggang-river'){
    assert.equal(p.finish,'ryanggangRiver');
    assert.ok(riverSigns>=8);
    assert.ok(details.has(p.key)&&p.estimated&&p.walks.length>=26&&crowns.has(p.key));
    const [far,near]=counts.get(p.key);
    assert.ok(far<8800&&near<77000,'Riverfront '+p.key+' '+far+' '+near);
    function roof(x,z,h){
      const [u,v]=world(p,x,z),top=nearby.roofAt(u,v,Infinity)-p.y;
      assert.ok(withinRoofRange(p.y+top+1,p.y));
      assert.ok(Math.abs(top-h)<.102,'Riverfront roof '+[p.key,x,z,h,top]);
    }
    function solid(x,z){
      const [u,v]=world(p,x,z);
      assert.ok(nearby.push({x:u,z:v},.35,p.y+.53),'Riverfront obstacle '+[p.key,x,z]);
    }
    if(p.key==='ryanggangTheatre'){
      // OSM w425918112. The old 10 m mask cut through the road at the
      // theatre and on both sides of the bend. Check every vertex of
      // each terrain cell below the carriageway, across the tile seam.
      const bank=[
        [-9.051,222.498],[38.364,88.89],[68.679,3.469],[124.967,-155.138],
        [149.275,-224.697],[211.784,-403.565],[222.939,-429.851],[251.531,-463.416],
        [266.764,-498.767],[293.376,-594.366],[310.183,-650.452],[336.344,-766.235],
        [337.162,-831.553],[325.454,-886.756],[285.09,-957.978],[238.505,-1068.525],
        [177.379,-1231.559],[120.308,-1418.633],[80.347,-1533.151],[38.982,-1680.194],
        [28.366,-1698.81],[-13.219,-1928.677],[-21.176,-2011.966],[-37.744,-2151.982],
        [-48.016,-2202.398],[-85.053,-2289.401],[-118.466,-2334.113]
      ];
      let count=0,water=0,verge=0;
      for(let j=1;j<bank.length;j++){
        const [x,z]=bank[j-1],[u,v]=bank[j],len=Math.hypot(u-x,v-z),c=(u-x)/len,s=(v-z)/len;
        for(const offset of [-4.25,0,4.25,49]){
          let last;
          for(let k=0;k<=Math.ceil(len);k++){
            const d=Math.min(k,len);
            const [a,b]=world(p,x+c*d-s*offset,z+s*d+c*offset);
            const y=await groundAt(a,b);
            const f=fields.get(Math.floor(a/1000)+'_'+Math.floor(b/1000));
            const i=Math.floor((a-f.x0)/f.cell)+f.n*Math.floor((b-f.z0)/f.cell);
            if(offset===49){
              if(f.cover[i]===3)water++;
              continue;
            }
            for(const q of [i,i+1,i+f.n,i+f.n+1])assert.notEqual(f.cover[q],3,'Amnok road underwater '+[j,k,offset]);
            if(k)assert.ok(Math.abs(y-last)<.057,'Amnok road step '+[j,k,offset,y,last]);
            if(offset===4.25&&f.cover[i]===2)verge++;
            last=y;
            count++;
          }
        }
      }
      assert.equal(count,8214);
      assert.ok(verge>800,'Lost the planted part of the Amnok road');
      assert.ok(water>2100,'Amnok water lost beside river road');
      roof(18.4,-1.35,24.17);roof(18.4,21.529,18.513);roof(-20.3,11.9,17.133);
      roof(-19.54,36.4,13.45);roof(-46.1,2.6,13.45);
      solid(55.47,-.075);solid(-38.96,43.87);solid(-27.561,44.291);solid(-34.05,44.174);solid(-43.95,29.78);
      for(let i=-2;i<=2;i++){
        const u=-19.54+i*4.126,z=2.6+i*4.862;
        await crossSite(p,nearby,[[u,42.127,0],[u,39.43,.32],[u,34.845,.64]]);
        await crossSite(p,nearby,[[-52.173,z,0],[-48.172,z,.64],[-44.183,z,.64]]);
      }
      await crossSite(p,nearby,[[23.776,-48.775,0],[23.776,-45.165,.471]]);
    }else if(p.key==='hyesanCourt'){
      roof(13.11,-24.21,14.496);roof(-11.82,3.61,14.469);roof(12,31.63,14.423);
      solid(-11.17,22.341);solid(-1.745,-8.15);solid(2.74,-3.624);
      await crossSite(p,nearby,[[9.85,-8.23,0],[9.85,-13.92,.306]]);
      await crossSite(p,nearby,[[26.1,8.631,0],[19.214,8.631,.306]]);
    }else{
      assert.equal(p.key,'hyesanBend');
      for(const [x,z] of [[-39.18,28.41],[-12.468,27.61],[-7.701,26.4],[1.54,12.93],[15.31,-22.41]])roof(x,z,24.586);
      solid(13.273,24.671);solid(-30.287,20.777);solid(-35.761,20.766);solid(-8,24.95);solid(-12,33.742);
      const enter=async(a,b,c,d,n,i)=>{
        const s=(i+.5)/n,L=Math.hypot(c-a,d-b);
        const x=a+(c-a)*s,z=b+(d-b)*s;
        const point=r=>[x-r*(d-b)/L,z+r*(c-a)/L];
        const [u,v]=world(p,...point(5.987));
        const ground=(local.deck(u,v)??await groundAt(u,v))-p.y;
        await crossSite(p,nearby,[[...point(5.987),ground],[...point(1.459),.306]]);
      };
      for(const i of [6,15])await enter(3.142,24.34,32.717,-50.204,22,i);
      for(const i of [3,10,17])await enter(19.747,-54.471,-8.187,18.199,21,i);
      await crossSite(p,nearby,[[-22.57,16.23,.04],[-22.57,22.04,.306]]);
    }
  }
  if(p.pack==='hyesan-station'){
    assert.equal(p.finish,'hyesanStation');
    assert.ok(hyesanSigns>=8);
    assert.ok(details.has(p.key)&&p.estimated&&p.walks.length>=40);
    const [far,near]=counts.get(p.key);
    assert.ok(far<6500&&near<102000,'Hyesan station '+far+' '+near);
    for(const [a,b,h] of [[7.32,-.65,13.54],[36,-.45,10.01],[-15.63,.05,10.01],[-36.94,1.748,10.01],[19.2,-35.31,4.735],[63.175,.647,18.48]]){
      const [u,v]=world(p,a,b);
      const top=nearby.roofAt(u,v,Infinity)-p.y;
      assert.ok(withinRoofRange(p.y+top+1,p.y),'Hyesan roof above the query range '+[a,b,top]);
      assert.ok(Math.abs(top-h)<.135,'Hyesan roof '+[a,b,h,top]);
    }
    for(const [a,b] of [[29.12,11.16],[34.77,10.09],[-26.47,12.73],[19.2,-35.31],[53.63,6.619]]){
      const [u,v]=world(p,a,b);
      assert.ok(nearby.push({x:u,z:v},.35,p.y+.53),'Cart, bicycle or platform pillar '+[a,b]);
    }
    await crossSite(p,nearby,[[63.18,11.85,.07],[63.18,6.276,.302]]);
    for(const x of [2.42,4.87,7.32,9.77,12.22]){
      await crossSite(p,nearby,[[x,16,0],[x,12.95,0],[x,9.98,.492]]);
      const [u,v]=world(p,x,-14.57);
      const ground=(local.deck(u,v)??await groundAt(u,v))-p.y;
      await crossSite(p,nearby,[[x,-14.57,ground],[x,-11.28,.656]]);
    }
  }
  if(p.pack==='general-hospital'){
    assert.equal(p.finish,'generalHospital');
    assert.ok(wardSigns>=8);
    assert.ok(details.has(p.key)&&p.estimated&&p.walks.length>=20);
    const [far,near]=counts.get(p.key);
    assert.ok(far<6800&&near<119000,'General hospital '+far+' '+near);
    for(const [a,b,h] of [[-57.11,8.63,20.94],[67,8,30.35],[137.67,12,60.42],[108,-18,79.72],[156,36,79.72],[205,43.86,6.28]]){
      const [u,v]=world(p,a,b);
      const top=nearby.roofAt(u,v,Infinity)-p.y;
      assert.ok(Math.abs(top-h)<.12,'Ward roof '+[a,b,h,top]);
    }
    const [vx,vz]=world(p,223.64,-11.45);
    assert.ok(nearby.push({x:vx,z:vz},.35,p.y+.68),'Missing parked van');
    for(const a of [-1.43,0,1.43]){
      await crossSite(p,nearby,[[219,12.7+a,0],[184,12.7+a,0],[174,12.7+a,.513]]);
      await crossSite(p,nearby,[[216.36,34.46+a,0],[202.74,34.46+a,.054],[200.86,34.46+a,.28]]);
      await crossSite(p,nearby,[[-106.4,17.83+a,0],[-102,17.83+a,0],[-97,17.83+a,.684]]);
    }
  }
  if(p.pack==='river-ice'){
    assert.equal(p.finish,'riverIce');
    assert.ok(iceSigns>=6,'The three entry signs and their night masks');
    assert.ok(details.has(p.key)&&p.estimated&&p.walks.length>=20);
    const [far,near]=counts.get(p.key);
    assert.ok(far<4500&&near<124000,'Riverside skating complex '+p.key+' '+far+' '+near);
    if(p.key!=='ryugyongHealth'){
      const inline=p.key==='skatePark',label=inline?'KP inline skaters':'KP ice skaters';
      const {course,knee}=await import('../../public/app-ext/north-skaters.js');
      for(let lane=0;lane<2;lane++){
        const {at,lap}=course(inline,lane),step=lap/4096;
        for(let j=0;j<4096;j++){
          const [x,z,u,v]=at(j*step),[a,b]=at((j+1)*step);
          assert.ok(Math.abs(Math.hypot(u,v)-1)<1e-8);
          assert.ok(Math.abs(Math.hypot(a-x,b-z)-step)<1e-5,'Uneven course');
          assert.ok((a-x)*u+(b-z)*v>step-.00001,'Jump at the bend');
          // Leave room for a sidestep, the boots and a leaning shoulder.
          assert.ok(inline?Math.abs(x-2)<78&&Math.abs(z-.86)<25:Math.abs(x+5)<27&&Math.abs(z+.12)<12);
        }
      }
      for(const side of [-1,1]){
        const hip=[.11*side,.97,0],foot=[.34*side,.22,-.13];
        const joint=knee(hip,foot);
        assert.ok(joint[2]>0);
        for(const end of [hip,foot])
          assert.ok(Math.abs(Math.hypot(...joint.map((v,i)=>v-end[i]))-.419)<1e-8);
      }
      const pos={x,z,y:p.y+.8},current=()=>scene.getObjectByName(label);
      const refresh=async()=>{
        local.update(pos,new Map(),collider);
        for(let i=0;i<100&&!current();i++)await new Promise(done=>setTimeout(done,10));
        assert.ok(current(),label);
        return current();
      };
      const group=await refresh();
      assert.equal(group.children.length,4);
      assert.equal(scene.getObjectByName(inline?'KP ice skaters':'KP inline skaters'),undefined);
      const frame=t=>local.vehicles.frame(t,pos);
      frame(0);
      // The plain set stays in front. Anyone within 20 m adds a second set.
      const plain=group.children.slice(0,4);
      const snapshot=()=>plain.map(v=>v.instanceMatrix.array.slice(0,v.count*16));
      const first=snapshot();
      assert.ok(first.every(m=>m.length&&m.every(Number.isFinite)));
      for(const v of group.children)assert.ok(v.isInstancedMesh&&v.count<=v.instanceMatrix.count);
      assert.equal(plain.at(-1).count,inline?39:27,'Body and two contact shadows per person');
      for(let i=1;i<=45;i++)frame(i*40);
      assert.notDeepEqual(snapshot(),first);
      motion.matches=true;
      frame(1850);
      const frozen=snapshot();
      frame(1970);
      assert.deepEqual(snapshot(),frozen);
      motion.matches=false;
      frame(2010);
      assert.notDeepEqual(snapshot(),frozen);
      let freed=0;
      const sets=group.children.length;
      assert.ok(sets===4||sets===8);
      for(const m of group.children)m.geometry.addEventListener('dispose',()=>freed++);
      displayHour=22;
      local.update(pos,new Map(),collider);
      assert.equal(freed,sets);
      assert.ok(!current());
      displayHour=12;
      globalThis.__game.weather={mode:'rain'};
      if(inline){
        local.update(pos,new Map(),collider);
        await new Promise(done=>setTimeout(done,10));
        assert.ok(!current());
      }else await refresh();
      delete globalThis.__game.weather;
      await refresh();
      local.update({x:p.x-240,z:p.z-230},new Map(),collider);
      assert.ok(!current());
      local.update(pos,new Map(),collider);
    }
    const roofChecks={
      ryugyongHealth:[[-28.58,1,23.6],[31.42,-15,15.96],[59.63,8,19.29]],
      outdoorRink:[[-54.19,8,19.29],[-52,7,19.34],[-3,-5,15.38],[43,0,21.47]],
      skatePark:[[-63,-36,7.42],[-72,-33.3,6.34]]
    };
    for(const [a,b,h] of roofChecks[p.key]){
      const [u,v]=world(p,a,b);
      assert.ok(Math.abs(nearby.roofAt(u,v,Infinity)-p.y-h)<.16,'Roof at '+[p.key,a,b,h]);
    }
    if(p.key==='ryugyongHealth'){
      for(const a of [-2,0,2])
        await crossSite(p,nearby,[[-67,a,0],[-50.03,a,.51],[-45,a,.51]]);
      await crossSite(p,nearby,[[54.42,34,0],[54.42,24,.51],[54.42,-24,.51],[54.42,-33,0]]);
    }else if(p.key==='outdoorRink'){
      // The covered gap crosses the boundary of two separate search sites.
      await crossSite(p,nearby,[[-62,0,.51],[-58,0,.51],[-53,0,.51],[-39,0,.51]]);
      for(const v of [-1.12,0,1.12])
        await crossSite(p,nearby,[[52,v,0],[42,v,.51],[32,v,.51],[25.91,v,.51],[2,v,.59],[-34,v,.59],[-38,v,.51],[-51,v,.51]]);
      await crossSite(p,nearby,[[-5,-18,.51],[-5,0,.59],[-5,18,.51]]);
      for(const s of [-1,1]){
        await crossSite(p,nearby,[[-23,18.22*s,.51],[-38.52,18.22*s,4.326],[-39.46,18.22*s,4.326],[-39.46,0,4.326]]);
      }
    }else{
      await crossSite(p,nearby,[[-59.7,36,0],[-59.7,0,.14],[-59.7,-29.67,.14]]);
      for(const a of [-1.89,5.62,11.05])
        await crossSite(p,nearby,[[40.02,a,.14],[57.74,a,2.7]]);
    }
  }
  if(p.pack==='sports-village'){
    assert.ok(details.has(p.key)&&p.estimated);
    assert.ok(counts.get(p.key)[0]<=700*3 && counts.get(p.key)[1]<=15000*3);
    assert.ok(p.walks.length>=5);
    const entries={
      swimmingHall:[67.52,58.63,3.056,[-4.19,0,4.19]],
      badmintonHall:[43.6,33.17,2.88,[-5.06,0,5.06]],
      combatHall:[41.07,33.97,1.456,[-4.57,0,4.57]],
      weightsHall:[55.91,49.071,3.06,[-6.89,-1.635,3.62]]
    };
    const [start,end,h,doors]=entries[p.key];
    const [a,b,roofHeight]={
      swimmingHall:[7,2,18.04],
      badmintonHall:[-6,6,18.01],
      combatHall:[6.36,6,18.39],
      weightsHall:[-4,8,21.249]
    }[p.key];
    const [rx,rz]=world(p,a,b);
    const roof=nearby.roofAt(rx,rz,p.y+roofHeight+1);
    assert.ok(Math.abs(roof-p.y-roofHeight)<.06,'Missing roof '+[p.key,roof]);
    assert.ok(!nearby.push({x:rx,z:rz},.4,roof+.5),'Blocked roof '+p.key);
    // No anonymous shell behind the new wall. Enter from the pavement
    // and descend the same stairs again, including the first riser.
    for(const [u,v] of p.key==='weightsHall'?[[0,10],[1,-41]]:[[0,0]]){
      const [a,b]=world(p,u,v);
      const raw=await w.buildChunk(Math.floor(a/500),Math.floor(b/500));
      assert.ok(!decodeChunk(raw.raw).buildings.some(o=>pointInPoly(a,b,o.pts)));
      assert.ok(nearby.push({x:a,z:b},.35,p.y+.68));
    }
    for(const u of doors)await crossSite(p,nearby,[[u,start,0],[u,end,h]]);
    if(p.key==='combatHall'){
      // Keep the round marker on the verge, past the service road.
      const [a,b]=world(p,12.61,53.74);
      assert.ok(nearby.push({x:a,z:b},.35,p.y+1.72));
      const [u,v]=world(p,12.61,60.74);
      checkKerb(p,traffic,a,b,Math.atan2(u-a,v-b),0);
    }
    if(p.key==='weightsHall'){
      // The approach bends back towards the steps on their east end.
      const [a,b]=world(p,14.1,55.21),[u,v]=world(p,7.1,55.21);
      checkKerb(p,traffic,a,b,Math.atan2(u-a,v-b),0);
      await crossSite(p,nearby,[[40.15,10.192,.66],[32.26,10.192,3.06]]);
    }
  }
  if(p.pack==='chongchun'){
    assert.ok(details.has(p.key) && p.estimated && grassRanges.has(p.key));
    const youth=p.key==='chongnyonHotel';
    const axis=(x,z,degrees)=>(u,v,h=0)=>{
      const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
      return [x+c*u-s*v,z+s*u+c*v,h];
    };
    const enter=youth?axis(-14.365,26.685,46.81):axis(-8.83,-33.42,-173);
    // A replacement must displace the anonymous extrusion, including
    // its collision wall, even when the tower is far from the door.
    for(const [a,b] of youth?[[-19,-14],[13,39]]:[[-9,0],[-43,-21]]){
      const [u,v]=world(p,a,b);
      const raw=await w.buildChunk(Math.floor(u/500),Math.floor(v/500));
      assert.ok(!decodeChunk(raw.raw).buildings.some(o=>pointInPoly(u,v,o.pts)));
      assert.ok(nearby.push({x:u,z:v},.35,p.y+.65));
    }
    // Sample the upper walls as well as the ground floor. Only the
    // authored flat roof areas should stop a descending player.
    for(const [a,b,h] of youth?[[-19.5,-10,107],[1.82,-5.39,109],[-40.8,-22.58,109]]
      :[[-9,4,103],[-13,-5,97]]){
      const [u,v]=world(p,a,b);
      assert.ok(nearby.push({x:u,z:v},.6,p.y+65),'Missing high wall '+p.key);
      assert.ok(!nearby.push({x:u,z:v},.6,p.y+h+1),'Obstructed landing '+p.key);
      assert.equal(nearby.roofAt(u,v,p.y+h+2),p.y+h);
    }
    if(youth){
      assert.equal(p.walks.length,6);
      await crossSite(p,nearby,[enter(0,12),enter(0,1.73,.93)]);
    }else{
      assert.equal(p.walks.length,2);
      assert.ok(p.grassEstimated.includes(0) && crowns.has(p.key));
      await crossSite(p,nearby,[enter(-2.58,3.2),enter(-2.58,.94,.64)]);
      // Room for a car under the hotel canopy and a walker between
      // both rows of benches along the sloping garden trellis.
      for(const v of [2.51,4.1,5.49])await crossSite(p,nearby,[enter(-13,v),enter(13,v)]);
      const garden=axis(32,-96.18,3.85);
      for(const z of [-.75,0,.75]){
        await crossSite(p,nearby,[garden(-16.5,z,-3.031),garden(16.5,z,-4.549)]);
      }
    }
  }
  if(p.key==='chongsanHomes'){
    assert.ok(p.estimated && details.has(p.key));
    assert.equal(p.walks.length,15);
    assert.ok(grassRanges.has(p.key) && crowns.has(p.key));
    // Check both wings and both unbuilt corners, then walk between
    // each door and the lane through the open gates in both directions.
    for(const [x,z,y,end,low]of [
      [0,0,.46,14.8,-.905],[40.94,2.06,-1.72,54.65,-2.605],
      [-34.42,-1.22,2.075,-20.2,.735],[-33.61,-28.34,.61,-20.2,-.101],
      [1.22,-27.58,-.07,14.8,-.87],
    ]){
      for(const [a,b,blocked]of [[-5,4,true],[5,-3,true],[6,3,false],[-5,-5,false]]){
        const [u,v]=world(p,x+a,z+b);
        assert.equal(!!nearby.push({x:u,z:v},.35,p.y+y+.51),blocked,'Farm outline '+[x,z,a,b]);
      }
      await crossSite(p,nearby,[[x+4.97,z+1.77,y],[end,z+1.77,low]]);
    }
  }
  if(p.key==='sunan'){
    const floor=await streetSampler(w,manifest,[world(p,-32,53),world(p,64,53)],local);
    // Walk along each level, sample both edges of the road and measure
    // the step from the two lanes to the sloping departure pavement.
    let previous;
    for(let i=0;i<=470;i++){
      const u=-31+i*.2,z=52.95+u*.0037,[x0,z0]=world(p,u,z);
      const deck=floor.surfaceAt(x0,z0);
      assert.ok(deck-p.y>3.48 && deck-p.y<6.2,'Airport ramp '+u);
      if(previous!=null)assert.ok(Math.abs(deck-previous)<.04);
      previous=deck;
      assert.ok(!nearby.push({x:x0,z:z0},.35,p.y+.5),'Passage below departures '+u);
      for(const s of [-1,1]){
        const [a,b]=world(p,u,z+s*3.71);
        const h=nearby.roofAt(a,b,deck,.32);
        assert.ok(h>=deck-.014&&h<deck+.226,'Departures kerb '+[u,s,h,deck]);
        assert.ok(!nearby.push({x:a,z:b},.35,h+.5),'Upper path '+[u,s]);
        const [cx,cz]=world(p,u,z+s*2.85);
        assert.ok(!nearby.push({x:cx,z:cz},.37,deck+.5),'Blocked departures '+[u,s]);
      }
    }
    const [far,near]=counts.get(p.key);
    assert(far<4500*3 && near<28000*3 && near>far*3);
    assert.equal(p.walks.length,24);
    for(const [u,v] of [[-4.63,-79.84],[-.64,-98.23],[-8.62,-98.23],[-14.33,-76.33]]){
      const [x,z]=world(p,u,v);
      assert.equal(local.deck(x,z),p.y);
      assert(nearby.push({x,z},.3,p.y+.45),'Missing landing gear or tractor');
    }
    await crossSite(p,nearby,[[-39,-57,0],[67,-57,0]]);
    await crossSite(p,nearby,[[-28,-110,0],[-28,-76,0]]);
  }
  if(p.key==='pohangPlaza'){
    const name='KP plaza cyclists',pos={x,z};
    for(let i=0;i<80&&!scene.getObjectByName(name);i++)
      await new Promise(done=>setTimeout(done,10));
    const group=scene.getObjectByName(name);
    assert(group);
    for(let i=0;i<6;i++)local.vehicles.frame(i*45,pos);
    assert.equal(group.children.filter(m=>m.visible).length,5);
    assert.equal(requests.slice(start).some(v=>v.endsWith('/cycles.bin')),false);
    // Cast onto the decoded plaza floor. The near mesh includes the
    // exhibition stands, light poles and two rows of low paving blocks.
    const ray=new THREE.Raycaster();
    ray.ray.direction.set(0,-1,0);
    obj.updateWorldMatrix(true,false);
    const paths=new Set(plazaTrips(p).map(t=>t.path));
    for(const path of paths)for(let i=2;i<=path.length-2;i+=1.5)for(const offset of [-.77,0,.96]){
      const q=path.sample(i);
      q.x-=offset*q.dz;q.z+=offset*q.dx;
      const h=p.y-.10;
      ray.ray.origin.set(q.x,h+2,q.z);
      const hit=ray.intersectObject(obj,false)[0];
      assert(hit&&Math.abs(hit.point.y-h)<.026,'Off plaza floor '+[q.x,q.z,hit?.point.y]);
      assert(!nearby.push(q,.46,h+.44),'Blocked plaza crossing');
      assert(!nearby.push(q,.38,h+.05),'Paving block in bicycle path');
    }
    displayHour=19;
    local.update(pos,new Map(),collider);
    assert(!scene.getObjectByName(name));
    assert(!scene.getObjectByName('KP bicycle contacts'));
    displayHour=12;
    globalThis.__game.weather={mode:'rain'};
    local.update(pos,new Map(),collider);
    await new Promise(done=>setImmediate(done));
    assert(!scene.getObjectByName(name));
    delete globalThis.__game.weather;
    local.update(pos,new Map(),collider);
  }
  if(p.key==='electronicsHall'){
    const name='KP exhibition kiosk';
    for(let k=0;k<80&&!scene.getObjectByName(name);k++){
      await new Promise(done=>setTimeout(done,10));
      local.update({x,z},new Map(),collider);
    }
    const stall=scene.getObjectByName(name),[u,v]=world(p,15,43.5);
    assert(stall?.visible&&requests.includes('north/fair-stall.bin'));
    assert(Math.hypot(stall.position.x-u,stall.position.z-v)<.001);
    const h=stall.position.y;
    const solid=()=>{
      const near=new ChunkCollider();
      near.addExtra(boxes);
      return near.push({x:u,z:v},.34,h+.58);
    };
    assert(solid());
    displayHour=21;
    local.update({x,z},new Map(),collider);
    assert(!solid()&&!stall.visible);
    // Grid samples beneath the stall, plus an aisle around it. Keep the
    // handrails, stairs, all three approach paths and the road unobstructed.
    const surrounds=new ChunkCollider();
    surrounds.addExtra(boxes);
    for(let i=-70;i<=62;i++)for(let j=-33;j<=33;j++){
      const [a,b]=world(p,15+i*.05,43.5+j*.05);
      assert(Math.abs(local.deck(a,b)-h)<.001,'Step under fair stall');
      assert(!surrounds.push({x:a,z:b},.28,h+.52),'Blocked exhibition court');
    }
    displayHour=12;
    local.update({x,z},new Map(),collider);
    assert(stall.visible&&solid());
  }
  if(p.key==='hamhungRail'){
    const name='KP Hamhung travellers',pos={x,z};
    for(let i=0;i<80&&!scene.getObjectByName(name);i++){
      await new Promise(done=>setTimeout(done,10));
      local.update(pos,new Map(),collider);
    }
    const group=scene.getObjectByName(name);
    const [gx,gz]=world(p,-1.65,26.2);
    assert(group?.visible&&requests.includes('north/hamhung-pair.bin'));
    assert(Math.hypot(group.position.x-gx,group.position.z-gz)<.001);
    const apron=await streetSampler(w,manifest,[[gx,gz]],local);
    const h=group.position.y;
    // Front tyre, rider and visitor. Verify that all three obstacles
    // leave with the people, even if the station itself stays loaded.
    function occupied(on){
      const test=new ChunkCollider();
      test.addExtra(boxes);
      for(const [u,v] of [[-.54,.158],[.114,-.448],[-1.395,-.135]]){
        const [x,z]=world(p,-1.65+u,26.2+v);
        assert.equal(!!test.push({x,z},.18,h+.55),on);
      }
    }
    occupied(true);
    displayHour=21;
    local.update(pos,new Map(),collider);
    assert(!group.visible);
    occupied(false);
    for(let i=-35;i<=22;i++)for(let j=-15;j<=11;j++){
      const [u,v]=world(p,-1.65+i*.05,26.2+j*.05);
      assert(Math.abs(apron.surfaceAt(u,v)-h)<.02,'Uneven station paving');
      assert.notEqual(apron.collider.kindAt(u,v),1,'Keep the station lane free');
    }
    displayHour=12;
    local.update(pos,new Map(),collider);
    assert(group.visible);
    occupied(true);
  }
  if(p.key==='okryugwan'){
    // Sample the rendered pavement, not the map centreline. The officer
    // must neither stand on the carriageway nor block the arrival point.
    const px=p.x-42.4,pz=p.z-35.57;
    const sampler=await streetSampler(w,manifest,[[px,pz]]);
    const road=sampler.collider;
    for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
      const u=px+i*.09,v=pz+j*.09;
      assert.equal(road.kindAt(u,v),2,'Okryu signal off sidewalk');
      assert(Math.abs(sampler.surfaceAt(u,v)-14.86)<.02);
    }
    // Keep the landing and both types of tactile blocks clear. Include
    // the approach on the far side, even when furniture hasn't streamed.
    const marks=paintedCrossings(road.hasRoad(Math.floor(px/500),Math.floor(pz/500)));
    let step,pads=0;
    do step=marks.next();while(!step.done);
    const paved=(u,v)=>road.kindAt(u,v)===2?road.sidewalkAt(u,v):null;
    for(const bar of step.value||[])for(const dir of [-1,1]){
      if(Math.hypot(bar.x-px,bar.z-pz)>20)continue;
      for(const [u,v,,a,,l,b] of tactileEnd(bar,dir,paved)||[]){
        const dx=px-u,dz=pz-v,c=Math.cos(a),s=Math.sin(a);
        const across=Math.max(0,Math.abs(dx*c-dz*s)-l/2);
        const along=Math.max(0,Math.abs(dx*s+dz*c)-b/2);
        assert(Math.hypot(across,along)>1.2,'Leave the guidance strip clear');
        pads++;
      }
    }
    assert(pads>=2);
    assert(!nearby.push({x:px,z:pz},.39,15.2));
    collider.sidewalkAt=road.sidewalkAt.bind(road);
    const name='KP Okryu signal';
    for(let i=0;i<80&&!scene.getObjectByName(name);i++){
      await new Promise(done=>setTimeout(done,10));
      local.update({x,z},new Map(),collider);
    }
    const officer=scene.getObjectByName(name);
    assert(officer?.visible&&requests.includes('north/okryu-signal.bin'));
    assert(Math.abs(officer.position.y-sampler.surfaceAt(px,pz))<.01);
    const solid=()=>{
      const c=new ChunkCollider();
      c.addExtra(boxes);
      assert(!c.push({x,z},.35,y+.5));
      return c.push({x:px,z:pz},.33,15.22);
    };
    assert(solid());
    displayHour=21;
    local.update({x,z},new Map(),collider);
    assert(!solid()&&!officer.visible);
    displayHour=12;
    local.update({x,z},new Map(),collider);
    assert(solid()&&officer.visible);
    delete collider.sidewalkAt;
  }
  // Keep the rental stands on their own raised slabs. The two gates
  // on each small bay line up across the aisle between the bike banks.
  if(p.pack==='kwangbok-bikes'){
    const park=p.key==='kwangbokPark';
    // An open pavement can still put the camera on the tramway. Read
    // the actual decimetre track lines, including both directions.
    const gx=Math.floor(x/16000),gz=Math.floor(z/16000);
    const {t}=await w.north.rail(gx+'_'+gz);
    let rails=0;
    for(const [,path] of t){
      let u=0,v=0;
      for(let i=0;i<path.length;i+=3){
        const dx=path[i]*.1,dz=path[i+1]*.1;
        if(i && Math.abs(u-x)<Math.abs(dx)+40 && Math.abs(v-z)<Math.abs(dz)+40) {
          traffic.push({u,v,dx,dz,len2:dx*dx+dz*dz,r2:3.5**2});
          rails++;
        }
        u+=dx;v+=dz;
      }
    }
    if(!park)assert(rails>0,p.key+' beside the tramway');
    assert(details.has(p.key));
    const [far,bikes]=counts.get(p.key);
    assert(far<4300 && bikes>far*8 && bikes<78000);
    if(park){
      await crossSite(p,nearby,[[0,5.95,-.15],[0,5.1,0],[0,1.4,0],[-10.7,1.4,0]]);
      await crossSite(p,nearby,[[0,1.4,0],[11.6,1.4,0]]);
    }else{
      const h=p.key==='kwangbokWest'?-.19:-.09;
      await crossSite(p,nearby,[[1.84,3.4,h],[1.84,2.73,0],[1.84,0,0],[1.84,-2.73,0],[1.84,-3.4,h]]);
    }
  }
  if(p.key==='mansuFountainPark'){
    // The portrait is optional even in Pyongyang. Let the actual data
    // stream and module finish, then verify the visitor on the live path.
    const who='KP park photograph';
    for(let j=0;j<80&&!scene.getObjectByName(who);j++){
      await new Promise(done=>setTimeout(done,10));
      local.update({x,z},new Map(),collider);
    }
    const photo=scene.getObjectByName(who);
    assert(photo?.visible);
    assert(requests.includes('north/park-portrait.bin'));
    const [px,pz]=world(p,-44.991346,26.337198);
    // The rotated upper pool has a large bounding box over this path.
    // Use the live collision polygons at walking height, not their bounds.
    const present=()=>{
      const index=new ChunkCollider();
      index.addExtra(boxes);
      return index.push({x:px,z:pz},.35,p.y+.63);
    };
    assert(present());
    displayHour=21;
    local.update({x,z},new Map(),collider);
    assert(!photo.visible && !present());
    displayHour=12;
    local.update({x,z},new Map(),collider);
    assert(photo.visible && present());
    const [u,v]=world(p,-40.521346,26.476198);
    assert(nearby.push({x:u,z:v},.35,p.y+.63),'The lower pool needs a solid bank');
    // The OSM park pin is offset from the common theatre axes.
    const path=(x,z)=>[x+9.198654,z-189.803802,.13];
    await crossSite(p,nearby,[path(-58.9,220.6),path(-57.9,216.28),
      path(-57.9,202.27),path(-52,202.27),path(-52,216.28),path(-52,241.76),
      path(-57.9,241.76),path(-55,256)]);
  }
  if(p.key==='panmungak'){
    // Cross each aisle both ways. The drain grilles parallel to the huts
    // are only a finish. Neither those nor the stones obstruct the walk.
    for(const u of [-7.985,2.585]){
      await crossSite(p,nearby,[[u,32.4,.16],[u,39.7,.16],[u,40,.23],[u,40.3,.16],[u,47.6,.16]]);
      for(const z of [36,40,44]){
        const h=z===40?.23:.16;
        await crossSite(p,nearby,[[u-1.96,z,h],[u+1.96,z,h]]);
        const [x,y]=world(p,u,z);
        assert(Math.abs(local.deck(x,y)-p.y-h)<.002,'Wrong conference court level');
      }
    }
  }
  // From the end of the worn trail to each landing and back. In the
  // middle exhibit the path must also clear both leaves of the gate.
  if(p.key==='reedGP'){
    await crossSite(p,nearby,[
      [-3.8,39.5,-.1],[-6.1,33.3,-.1],[-5.7,25.48,-.1],[-4.4,19,-.1],
      [-2.12,14,-.1],[0,9.08,-.1],[0,5.8,-.1],[0,3.92,.56],[-.81,3.39,.56],
      [-.81,1.98,.56],[-.81,-.9,.56],[.52,-.9,.56],[.52,.07,.56],[.52,1.92,.56]]);
    // An open window offers a view of the summer pool but the sill,
    // bench and sketch table are solid. Check the rendered near model.
    for(const [u,v] of [[1.34,2.56],[-1.83,-1.08],[1.96,-.26]]){
      const [x,z]=world(p,u,v);
      assert(nearby.push({x,z},.35,p.y+1.06),'Missing reed room obstacle '+[u,v]);
    }
    obj.updateWorldMatrix(true,false);
    const [a,b]=world(p,shallows.x,shallows.z);
    for(const [u,v] of [[.52,.07],[.52,1.92]]){
      const [x,z]=world(p,u,v),eye=new THREE.Vector3(x,p.y+2.18,z);
      const delta=new THREE.Vector3(a-x,.55-2.18,b-z);
      const ray=new THREE.Raycaster(eye,delta.clone().normalize(),0,delta.length());
      assert.equal(ray.intersectObject(obj).length,0,'Obstructed view of shallows '+[u,v]);
    }
  }
  if(p.key==='hillGP'){
    // From the approach, climb the stairs and pass the retracted door.
    // Inspect the relief from both sides, then cross to the open bay.
    await crossSite(p,nearby,[
      [4.5,40,.53],[5.1,36.9,.30],[5.6,34.3,.11],[6.25,31,-.07],
      [5.8,27.7,-.1],[4.1,22.3,-.1],[2.39,17.8,-.1],[1.8,13.4,-.1],
      [1.8,8.64,-.1],[1.8,5.1,.93],[1.8,2.11,.93],[-2.45,1.25,.93],
      [-4.54,1.45,.93],[-4.54,-2.36,.93],[-2.47,-2.36,.93],[1.8,-2.36,.93],
      [1.8,.92,.93],[4.86,.92,.93],[4.86,3.12,.93]]);
    for(const [u,v] of [[4.86,3.81],[-2.485,-.43],[4.224,-1.258],[-.42,4.23],[3.08,5.43]]){
      const [x,z]=world(p,u,v);
      assert(nearby.push({x,z},.35,p.y+1.39),'Missing field room obstacle '+[u,v]);
    }
    obj.updateWorldMatrix(true,false);
    // The actual wire, handrail and window mullions must clear the
    // meadow at eye level even after the animal has moved to the left.
    for(const [u,v] of [[4.86,3.12],[4.91,3.03]]){
      const [x,z]=world(p,u,v),eye=new THREE.Vector3(x,p.y+2.55,z);
      for(const dx of [0,-1.77,-3.55]){
        const [a,b]=world(p,verge.x+dx,verge.z);
        const delta=new THREE.Vector3(a-x,.56-2.55,b-z);
        const ray=new THREE.Raycaster(eye,delta.clone().normalize(),0,delta.length());
        assert.equal(ray.intersectObject(obj).length,0,'Obstructed meadow view '+[u,v,dx]);
      }
    }
  }
  if(p.key==='pineGP')await crossSite(p,nearby,[
    [-13.5,39.3,-.01],[-9.9,33.3,-.08],[-7.8,26,-.1],[-6.6,20.6,-.1],
    [-5.14,17.03,-.1],[-2.77,13.42,-.1],[-1.13,9.55,-.1],[-1.13,3.5,1.75]]);
  if(p.key==='pineGP'){
    // Cross the stone terrace, climb the outer steps, enter through
    // the side door and walk between the benches to the open view.
    await crossSite(p,nearby,[[-1.13,4.45,1.75],[-7.21,4.45,1.75],
      [-7.21,3.8,1.75],[-7.21,-2.83,5.14],[-4.6,-2.83,5.14],
      [-4.6,-.5,5.14],[.94,-.5,5.14],[.94,1.79,5.14]]);
    // The open bays must frame the trail at eye height but still stop
    // the walker at the sill. Check the solid desk and bench as well.
    for(const [u,v] of [[.94,2.36],[3.55,-2.9],[-3.69,1.05]]){
      const [x,z]=world(p,u,v);
      assert(nearby.push({x,z},.35,p.y+5.64),'Missing pine room obstacle '+[u,v]);
    }
    obj.updateWorldMatrix(true,false);
    for(const [a,b,c,d,h] of [[.94,1.79,.94,10,6.76],[-6.81,-2.83,-4.6,-2.83,7.04]]){
      const [x,z]=world(p,a,b),[u,v]=world(p,c,d);
      const delta=new THREE.Vector3(u-x,0,v-z),eye=new THREE.Vector3(x,p.y+h,z);
      const ray=new THREE.Raycaster(eye,delta.clone().normalize(),0,delta.length());
      assert.equal(ray.intersectObject(obj).length,0,'Obstructed pine room opening '+[a,b]);
    }
  }
  // Walk both flights of the footbridge, the crossing above the road and the paths below it.
  if(p.key==='songhwa'){
    await crossSite(p,nearby,[[35.9,231.5,-0.607],[12,196.4,0],[14.7,194.2,0],[1.3,173.3,0],
      [-2.1,175.4,0],[-10.2,164,0],[-19.8,150.3,0],[-13.6845,154.1364,0.12]]);
    await crossSite(p,nearby,[[-1.4,43.3,0.121],[0.11,40.26,0.121]]);
    await crossSite(p,nearby,[[23.535,130.8712,0],[28.63,130,0],[31.32,124,0],[35.08,116.77,0]]);
  }
  if(p.key==='songhwaWest'){
    await crossSite(p,nearby,[[59.3202,-7.7236,0.12],[55.1379,-34.8025,9.48],[64.7729,-36.2895,9.48],[79.0829,-39.9795,9.48],
      [94.4729,-45.8795,9.48],[105.0029,-51.4295,9.48],[114.5229,-57.7095,9.48],[121.9229,-63.6895,9.48],
      [129.4929,-70.5095,9.48],[141.0949,-83.3905,9.48],[120.7583,-101.7531,0.12]]);
    await crossSite(p,nearby,[[117.6929,-101.0895,0.12],[124.2429,-91.8895,0],[132.3429,-80.4895,0],[135.7429,-82.5895,0],
      [149.1429,-61.6895,0]]);
    await crossSite(p,nearby,[[132.6429,-98.8895,0],[124.2429,-91.8895,0]]);
    await crossSite(p,nearby,[[24.9429,-63.4895,0],[29.3429,-61.4895,0],[40.4429,-54.3895,0],[51.9429,-41.4895,0],
      [60.1429,-46.3895,0],[73.4429,-54.5895,0]]);
    await crossSite(p,nearby,[[73.4429,-54.5895,0],[77.6429,-43.3895,0],[86.5429,-29.4895,0],[90.5429,-23.0895,0],
      [94.0429,-24.9895,0]]);
  }
  if(p.key==='mansu'){
    assert.equal(obj.geometry.groups.length,2);
    assert.ok(obj.material[1].isMeshStandardMaterial);
    assert.equal(local.deck(...world(p,0,28)),p.y+.06);
  }
  if(p.key==='hwanggumbolMetro') {
    const palace=scene.getObjectByName(sites.inmin.name);
    assert.equal(palace?.material?.[0]??palace?.material,obj.material,'Reuse the nearby culture atlas');
    const clock=scene.getObjectByName('Hwanggumbol clock');
    assert.ok(clock.visible && clock.count===2);
    const previous=clock.instanceMatrix.array.slice();
    displayHour=16.35;
    local.update({x,z},new Map(),collider);
    for(const i of [0,16])assert.notDeepEqual(clock.instanceMatrix.array.slice(i,i+16),previous.slice(i,i+16));
    displayHour=12;
    const [far,near]=counts.get(p.key);
    assert.ok(far<=1500*3 && near<=9800*3 && p.walks.length===5);
    // Clock and body must disappear together, even while the district
    // and its collision shapes are still cached on the return journey.
    local.update({x:p.x+p.horizon+1,z:p.z},new Map(),collider);
    assert.ok(!clock.visible && !scene.getObjectByName(p.name));
    local.update({x,z},new Map(),collider);
    assert.ok(clock.visible);
    await checkStairs(p,nearby,-.36,26,18.2,.3);
    const raw=await w.buildChunk(Math.floor(p.x/500),Math.floor(p.z/500));
    assert.ok(!decodeChunk(raw.raw).buildings.some(b=>pointInPoly(p.x,p.z,b.pts)),'Duplicate metro shell');
    for(const [a,b] of [[-2.705,20.03],[-.36,16.57],[-20.61,57.43],[.04,61.55],[17.82,62.32]]){
      const [u,v]=world(p,a,b);
      assert.ok(nearby.push({x:u,z:v},.31,await groundAt(u,v)+.38)?.b?._landmark,'Missing pier or planter '+[a,b]);
    }
  }
  if(p.key==='kaesonMetro') {
    const clock=scene.getObjectByName('Kaeson clock');
    assert.equal(clock.count,4);
    const dial=clock.instanceMatrix.array.slice();
    displayHour=16.35;
    local.update({x,z},new Map(),collider);
    for(let i=0;i<4;i++) {
      const offset=i*16;
      assert.notDeepEqual(clock.instanceMatrix.array.slice(offset,offset+16),dial.slice(offset,offset+16));
    }
    displayHour=12;
    await checkStairs(p,nearby,0,37.5,19,2.04);
    await checkStairs(p,nearby,-3.7,-26.5,-17.1,2.04);
  }
  if(p.grassEstimated) {
    assert.ok(p.estimated && new Set(p.grassEstimated).size===p.grassEstimated.length);
    for(const i of p.grassEstimated)assert.ok(p.pads[i] && i>=0 && Number.isInteger(i));
  }
  if(['kangso','sunchonDongam','anhakTombs'].includes(p.key)) {
    assert.ok(p.grassEstimated.includes(0));
    const [u,v]=world(p,...p.pads[0]);
    const f=decodeTerrainTile(await w.buildTerrain(Math.floor(u/1000),Math.floor(v/1000)));
    const j=Math.round((v-f.z0)/f.cell)*f.n+Math.round((u-f.x0)/f.cell);
    assert.equal(f.cover[j],2,'Bare concrete around '+p.key);
  }
  if(p.key==='choesung') {
    // Stay on the pavilion side of the road and walk up the plaque steps.
    await crossSite(p,nearby,[
      [-3.86,-9.62,0.7588],[-4.14,-8.204,0.4709],[-1.799,-8.15,0.203],[-1.799,-3.84,0.921],
      [0,-3.84,0.921],[0,3.391,0.921]
    ]);
  }
  if(p.key==='pakyon') {
    // From the lower pool, pass Pomsa Pavilion and walk through the gate to the upper pool.
    await crossSite(p,nearby,[
      [-8.0031,47.4977,0.077],[7.72,49.73,0.077],[15.5,49.73,0.2575],[35.72,49.73,9.28],
      [39.56,49.73,9.28],[39.56,65.6,11.597],[45.51,66.9,11.597],[49.8,66.42,11.7],
      [52.41,66.51,11.7],[52.4483,66.5489,11.7],[102.0801,16.9177,41.5],[109.7735,9.2244,41.5],
      [104.5763,1.368,41.5],[97.5552,-6.2054,41.5],[83.8158,-19.9721,40.86],[68.55,-29.87,39.8148],
      [48.19,-34.86,38.4423],[24.71,-34.91,37.3887],[6.618,-33.12,37.0637],[5.52,-25.4,36.968],
      [6.114,-16.3,37.115]
    ]);
  }
  if(p.key==='munchon') {
    assert.equal(p.estimated,true);
    assert.equal(p.city,'문천시');
    const city=w.north.regions.find(r=>r.sigungu===p.city);
    assert.deepEqual(local.view(p.city,city.x,city.z),local.view(p.name,p.x,p.z));
    // Cross the paved apron from the corner, then pass beneath the canopy.
    await crossSite(p,nearby,[[-51.8,44.2,0],[-42.29,21.25,.036],[-39.26,15.35,.138],
      [-37.79,12.95,.138],[-30.111,12.95,.138],[-11.5,13.2,.138],[-11.5,8.293,.138]]);
    await crossSite(p,nearby,[[-34.525,8.26,.138],[-29.88,8.26,.138],[16.06,8.26,.138],[22.181,9.363,.138]]);
    await crossSite(p,nearby,[[-39.11,12.95,.138],[93,12.95,.138]]);
  }
  if(p.key==='chongsok') {
    await crossSite(p,nearby,[[-26.1,-2.4,.018],[-13,-1.06,.018],[-6.2,-.29,.018],[-1.12,-.05,.81],[.72,.21,.81]]);
  }
  if(p.key==='sason') {
    // The pavilion landing is on a skerry. The red footbridge crosses a different channel to its south.
    await crossSite(p,nearby,[[-12.556,2.991,1.34],[-4.28,3.033,1.34],[-2.719,3.352,1.34],[-1.426,1.572,2.202],
      [1.942,-3.064,3.58],[4.231,-1.4,3.58],[5.072,.113,3.58]]);
    await crossSite(p,nearby,[[-392.58,532.14,8.7],[-369.383,581.125,8.6]]);
  }
  if(p.key==='sonjuk') {
    // The railings protect the old crossing. Leave the adjacent footbridge open at both ends.
    for(const z of [2.623,3.25])await crossSite(p,nearby,[[9.4,z,0],[-9.52,z,0]]);
    await crossSite(p,nearby,[[11.65,-4.54,0],[11.65,-6.491,0],[11.65,-7.195,.146]]);
  }
  if(p.key==='kaecheom') {
    assert.equal(p.h,2.985);
    await crossSite(p,nearby,[[.027,3.49,0],[.027,2.07,0],[2.33,2.07,0],[2.33,-2.28,0],
      [-2.39,-2.28,0],[-2.39,2.07,0],[.027,2.07,0]]);
  }
  if(p.key==='tangun') {
    // Leave room on either side of the offering table and the two censers.
    await crossSite(p,nearby,[[-9,32,0],[-5.62,32,0],[-5.62,26,0],
      [5.62,26,0],[5.62,32,0],[9,32,0]]);
    await crossSite(p,nearby,[[0,34,0],[0,30.68,0]]);
    for(const side of [-1,1]) {
      const [x,z]=world(p,side*3.981,29.772);
      assert.ok(nearby.push({x,z},.35,p.y+.5),'Solid censer at Tangun');
    }
  }
  if(p.key==='tongmyong') {
    // Both staircases, the gate and the path between the stone officers.
    await crossSite(p,nearby,[[3.3,69,-6.66],[3.3,55,-2.52],[3.3,3,-2.52],
      [2.57,-2,-2.52],[2.57,-9,.038],[.51,-10,.038],[.51,-24,.038]]);
  }
  if(p.key==='taejo'){
    for(const s of [-1,1])await crossSite(p,nearby,[[.06,26.88,-3.06],[s*8.64,26.88,-3.06],
      [s*8.64,14.88,0],[s*3.16,14.88,0],[s*3.16,11.52,0]]);
  }
  if(p.key==='hyonjong') {
    // The two balustrades meet in the middle. Reach the rear from the side.
    await crossSite(p,nearby,[[11.44,8.86,0],[11.44,9.448,0],[24.125,9.448,0],[24.125,-4.27,0],
      [22.215,-6.81,0],[18.195,-8.799,0],[15.235,-9.24,0],[13.465,-8.99,0],[10.445,-8.255,0],
      [7.185,-8.19,0],[7.185,-4.02,0]]);
    const [x,z]=world(p,7.185,0);
    assert.ok(nearby.push({x,z},.35,p.y+.5),'Open shortcut between the two mounds');
  }
  if(p.key==='wsLookout') {
    await crossSite(p,nearby,[[16.92,3.35,0],[16.92,17.6,5.26],[12.32,17.6,5.26]]);
  }
  if(p.key==='hamhungJewol') {
    // The same horizontal position must support both the paving and the gallery.
    await crossSite(p,nearby,[[-7.46,.213,0],[-4.056,.213,.114],[3.472,.213,.114],[7.17,.213,0]]);
    await crossSite(p,nearby,[[-4.056,.213,.114],[-4.056,-1.426,.114],[1.984,-1.426,2.5],
      [4.134,-1.426,2.5],[4.134,1.821,2.5],[-4.061,1.821,2.5],[-4.061,-1.55,2.5]]);
  }
  if(p.key==='paegunPulji') {
    await crossSite(p,nearby,[[0,10.41,0],[0,5.025,1.5],[-6.875,5.025,1.5],
      [-6.875,-4.849,1.5],[6.884,-4.849,1.5],[6.884,5.025,1.5],[0,5.025,1.5]]);
  }
  if(p.key==='kwijin') {
    await crossSite(p,nearby,[[24.5,35.15,-7.3],[9.6,35.15,-3.38],[9.6,24.37,.08],
      [9.6,11.9,.08],[0,11.9,.08],[0,5.37,1.6]]);
    await crossSite(p,nearby,[[9.6,35.15,-3.38],[.88,34.37,-3.38],[.88,27.15,-3.38],[-7.636,27.15,-3.38]]);
    await crossSite(p,nearby,[[-3.68,17,.08],[.88,17,.08],[.88,24.3,.08],[.88,31.05,.16]]);
  }
  if(p.key==='wonsanKiln') {
    // Follow both sides of the firing chamber, including its sloping access.
    for(const side of [-6.59,-12.94])await crossSite(p,nearby,[[-15.26,-9.8,2.751],
      [-15.26,side,2.751],[30.55,side,-5.431],[30.55,-9.8,-5.431]]);
    await crossSite(p,nearby,[[-5.27,-6.59,.917],[-5.27,6.743,.917],[5.27,6.743,-.917],[5.27,-6.59,-.917]]);
  }
  if(p.key==='taechonYanghwa') {
    await crossSite(p,nearby,[[-27.4,69.87,0.063],[-10.2,69.87,0.063],[-10.2,-9.79,10.566],
      [-8.04,-10.944,10.566],[-8.04,-14.014,10.566],[-10.2,-15.068,10.566],[-10.2,-20.374,12.178]]);
    await crossSite(p,nearby,[[-20.04,-9.204,11.083],[-16.978,-9.204,10.566],[-10.2,-9.319,10.566],
      [-3.342,-9.448,10.566],[-0.061,-9.448,11.098]]);
  }
  if(p.key==='paengmaHyonchung') {
    await crossSite(p,nearby,[[21.979,18.133,0.012],[20.889,18.58,0.012],[19.325,19.27,0.012],
      [18.392,20.998,0.012],[16.085,21.929,0.012],[14.456,21.97,0.012],[13.015,20.193,0.012],
      [12.318,14.922,0.012],[12.318,1.036,6.214],[12.318,-1.22,6.214],[4.46,-1.22,6.214],[4.477,0.694,6.214],
      [3.862,1.268,6.214],[-1.491,1.201,6.214],[-3.122,1.781,6.214],[-3.122,-1.758,6.89]]);
    await crossSite(p,nearby,[[-8.529,-0.432,6.89],[-3.122,-0.432,6.89],[2.121,-0.432,6.89]]);
  }
  if(p.key==='tongsin') {
    const [far,near]=counts.get(p.key);
    assert.ok(far>0&&near>far*3);
    assert.ok(p.walks.length>=50);
    // The two arcades sit at different levels above the riverbank path.
    await checkStairs(p,nearby,-128.27,57.5,55.83,.6);
    await checkStairs(p,nearby,123.88,52,51.1,.29);
  }
  if(p.key==='mansuBridge')await checkCrossings(w,manifest,local,p,world,boxes);
  if(p.key==='songdowonLake') {
    await checkCrossings(w,manifest,local,p,world,boxes);
    await crossSite(p,nearby,[[70.32,95.54,0.078],[74.3,93.29,0.098],[74.3,75.34,0.098],[78.74,75.34,0.106]]);
    await crossSite(p,nearby,[[71.667,46.145,0.074],[73.011,49.09,0.098],[74.42,52.26,0.098],[74.3,57.87,0.098],[74.3,77.5,0.098],[74.3,93.29,0.098],[74.3,106,0.098],[74.84,111.2,0.098],[77,119.45,0.098],[81.26,131.53,0.098],[84.12,136.66,0.098],[89,142.15,0.098],[92.51,144.18,0.098],[97.8,146.35,0.098],[100.4,151.88,0.098],[101.89,155.61,0.098],[104.5,158.63,0.098],[109.45,158.33,0.098]]);
    await crossSite(p,nearby,[[109.45,158.33,0.098],[112.99,155.18,0.098],[114.27,149.76,0.098],[114.84,132.43,0.098],[116.75,128.88,0.098],[119.86,125.52,0.098],[121.22,111.4,0.098],[121.71,105.73,0.098],[124.42,96.83,0.098],[128.29,93.1,0.098],[133.52,90.85,0.098],[149.7,84.31,0.098],[157.75,84.08,0.098],[159.56,82.01,0.098],[165.38,71.58,0.098],[171.61,63.59,0.098],[187.59,62.09,0.098],[197.87,63.19,0.098]]);
    await crossSite(p,nearby,[[109.45,158.33,0.098],[111.74,162.86,0],[112.6,165.71,0],[114.77,168.73,0.098],[115.33,168.96,0.126]]);
    await crossSite(p,nearby,[[115.33,168.96,0.126],[134.14,168.79,0.126],[145.13,168.79,0.126],[150.16,168.79,0.098],[153.84,171.4,0.098],[170.74,198.41,0.098],[193.69,220.4,0.098],[198.91,228.87,0.098]]);
    await crossSite(p,nearby,[[195.41,223.26,0.098],[194.04,224.12,0.18],[192.31,225.22,0.18],[190.87,224.62,0.18],[189.52,224.16,0.18],[188.61,226.48,0.18],[190.07,228.4,0.18],[193.26,227.44,0.18],[192.51,225.11,0.18],[195.41,223.26,0.098]]);
    await crossSite(p,nearby,[[115.33,168.96,0.126],[109.1,168.96,0.098],[106.42,172.5,0.098],[106.43,176.12,0.098],[109.61,187.16,0.098],[112.05,189.1,0.098],[124.19,194.93,0.098],[124.2,200.3,0.098],[125.29,207.49,0.098],[131.35,218.6,0.098],[131.64,231.8,0.098],[129.33,236.95,0.098],[129.45,238.25,0.098],[138.29,248.83,0.098],[146.17,258.02,0.098],[147.39,261.07,0.098],[146.99,263.17,0.098],[144.25,266.09,0.098],[137.96,266.16,0.098]]);
    await crossSite(p,nearby,[[124.42,96.83,0.098],[129.33,97.5,0],[137.5,96.35,0.062],[146.8,94.52,0.062],[152.3,94.3,0.062],[158,94.53,0.062],[161.3,91,0.062],[163.71,86.52,0.062],[165.5,80.42,0.062],[176.4,78.45,0.062],[188.1,78.11,0.062],[193.88,83.38,0.062],[193.96,90.06,0.062]]);
    await crossSite(p,nearby,[[191.8,110.6,0.062],[183.78,116.31,0.062],[181.68,121.63,0.062],[174.6,139.21,0.062],[165.99,141.06,0],[163.9,143.1,0.062]]);
    // Preserve the height estimate flag on the two small park buildings.
    // A dedicated model replaces the spurious 95 m tower at the aviary.
    for(const [a,b,height] of [[196,179,4],[206,197,5.5],[235,259,0]]){
      const [u,v]=world(p,a,b);
      const raw=await w.buildChunk(Math.floor(u/500),Math.floor(v/500));
      const found=decodeChunk(raw.raw).buildings.filter(q=>pointInPoly(u,v,q.pts));
      if(!height) {
        assert.equal(found.length,0,'Duplicate aviary shell');
        assert.ok(nearby.push({x:u,z:v},.34,p.y+1));
      }else{
        assert.equal(found.length,1,[a,b,height]);
        assert.ok(found[0].hEst && Math.abs(found[0].h-height)<.01,'Park pavilion '+[a,b]);
      }
    }
  }
  if (p.key==='kangso') {
    await crossSite(p,nearby,[[13,73.724,0.06],[13,69.42,0.06],[13,64.91,0.06],[13,60.47,0.06],[13,58.231,0.18]]);
    await crossSite(p,nearby,[[-39,-10,0.06],[-39,-13.768,0.06],[-39,-20.167,0.18],[-39,-21.901,0.18]]);
    await crossSite(p,nearby,[[41,-10,0.06],[41,-19.151,0.06],[41,-23.601,0.06],[41,-26.514,0.18],[41,-29.457,0.18]]);
    await crossSite(p,nearby,[[-15,-10,0.03],[-17,13,0.03],[-17,45,0.03],[-10,61,0.03],[1,69.5,0.03],[11.72,69.5,0.06],[13,69.5,0.06],[13,58.241,0.18]]);
    await crossSite(p,nearby,[[32.95,-22.279,0],[37.98,-22.279,0],[40.69,-22.279,0.06],[41,-29.171,0.18]]);
  }
  if (p.key==='somunWall') {
    await crossSite(p,nearby,[[0,14.87,0.048],[0,9.71,0.048],[0,3.1,1.19],[0,-3.13,1.19]]);
    await crossSite(p,nearby,[[-36.49,12.64,0.048],[-12.31,15.53,0.048],[0.53,18.09,0.048],[35.81,14.84,0.048]]);
    await crossSite(p,nearby,[[-37.53,-6.99,0],[-34.52,-0.67,0.048],[-25.02,2.14,0.048],[-10.66,8.95,0.048],[-7.77,12.61,0.048]]);
    await crossSite(p,nearby,[[-18.91,26.9,-4.696],[-16.71,22.91,-4.583],[1.21,21.03,-4.461],[23.17,18.91,-4.094],[36.79,17.98,-3.865]]);
  }
  if (p.key==='jangsuPond') {
    await crossSite(p,nearby,[[2.61,-25.397,0],[2.61,-19.494,1.392],[2.61,-14.91,1.84],[2.61,-12.621,1.84]]);
    await crossSite(p,nearby,[[-3.41,12.37,0.632],[-7.683,11.41,0.632],[-10.912,10.81,0.632],[-11.87,6.72,0.632],[-11.83,-6.58,0.632],[-10.31,-10.43,0.632],[-6.43,-10.65,0.632],[2.61,-10.147,0.632],[9.673,-10.93,0.632],[11.68,-9.741,0.632],[11.85,1.17,0.632],[12.15,9.31,0.632],[11.91,13.87,0.632],[5.94,13.86,0.632],[-3.41,12.37,0.632]]);
    await crossSite(p,nearby,[[-6.43,-10.65,0.632],[-3.51,-13.22,0.632],[-2.56,-16.96,0],[-1.82,-19.46,0],[0.751,-23.158,0],[2.61,-22.896,0],[2.61,-13.11,1.84]]);
  }
  if (p.key==='anhakTombs') {
    await crossSite(p,nearby,[[-18.4,24.1,-0.742],[-18.4,10.2,-0.307],[-25.3,11.42,-0.363],[-29.54,9.96,-0.33],[-29.54,6.32,-0.213]]);
    await crossSite(p,nearby,[[-18.4,15.4,-0.47],[-18.33,4.17,-0.118],[-18.71,-10.32,0.333]]);
  }
  if (p.key==='suyangWall') {
    await crossSite(p,nearby,[[-1.85,17.58,-4.382],[-1.85,1.35,-0.254],[2.716,-7.62,1.996],[2.72,-14.15,3.562]]);
    await crossSite(p,nearby,[[2.72,-13.34,3.359],[-11.38,-14.53,3.62],[-10.82,-1.45,4.432],[-19.63,-1.35,4.432]]);
    await crossSite(p,nearby,[[2.72,-13.34,3.359],[14.3,-12.65,3.166],[14.6,-1.6,3.328],[5.61,-1.71,3.328],[5.62,2.24,3.328],[1.21,2.24,3.328]]);
  }
  if (p.key==='yonanWall') {
    await crossSite(p,nearby,[[0.4,-10.74,0.038],[0.4,-7.7,0.496],[0.4,-4.6,1.281],[0.4,-0.91,1.668]]);
    await crossSite(p,nearby,[[-17.72,-1.46,0.372],[0.68,-1.46,1.668],[18.87,-1.46,2.964]]);
  }
  if (p.key==='cheonghaeWall') {
    await crossSite(p,nearby,[[-192,0,0],[-137,0,0]]);
    await crossSite(p,nearby,[[-180.72,38,0],[-162.7,38,0]]);
    await crossSite(p,nearby,[[-177.43,169,0],[-154.21,169,1.95]]);
  }
  if(p.key==='kaesonPark') {
    const parts=movingParts.get(p.key);
    const {towerHeight,animateRides}=await import('../../public/app-ext/north-places.js');
    assert.equal(obj.children.length,4);
    const {position}=obj.geometry.attributes;
    let end=obj.geometry.drawRange.count;
    for(const part of obj.children) {
      assert.equal(part.geometry.attributes.position,position);
      assert.equal(part.geometry.drawRange.start,end);
      end+=part.geometry.drawRange.count;
      assert.ok(part.geometry.boundingSphere.radius>1);
    }
    assert.equal(end,position.count);
    const demo=new THREE.Mesh(obj.geometry,obj.material);
    const tick=animateRides(THREE,demo,parts);
    let last=7;
    for(let i=0;i<=32*60;i++){
      tick(i/60);
      const y=towerHeight(i/60);
      assert.ok(y>=7 && y<=44 && Math.abs(y-last)<.35);
      last=y;
      demo.children.forEach((part,k)=>{
        const pivot=new THREE.Vector3(...parts[k].pivot);
        const target=pivot.clone();
        if(!parts[k].period)target.y=y;
        part.updateMatrix();
        assert.ok(pivot.applyMatrix4(part.matrix).distanceTo(target)<.0001);
      });
    }
    assert.equal(towerHeight(0),7);
    assert.equal(towerHeight(26),44);
    for(const part of demo.children)part.geometry.dispose();
    let freed=0;
    for(const part of obj.children)part.geometry.addEventListener('dispose',()=>freed++);
    motion.matches=true;
    local.update({x,z},new Map(),collider);
    const park=scene.getObjectByName(p.name);
    assert.equal(freed,4);
    assert.equal(park.children.length,0);
    assert.equal(park.geometry.drawRange.count,Infinity);
    motion.matches=false;
    local.update({x,z},new Map(),collider);
    assert.equal(scene.getObjectByName(p.name).children.length,4);
  }
  if(p.key==='chongjinStation') {
    const clock=scene.getObjectByName('Chongjin clock');
    assert.equal(clock.count,2);
    for(const hr of [12,15.25,18.5,21.75]) {
      displayHour=hr;
      local.update({x,z},new Map(),collider);
      const hands=clock.instanceMatrix.array;
      for(let k=0;k<2;k++){
        const radius=k ? 1.23 : .85;
        const angle=hr*2*Math.PI/(k?1:12);
        const [u,v,d]=hands.slice(16*k+12,16*k+15);
        assert.ok(Math.abs(u-Math.sin(angle)*radius/2)<.001);
        assert.ok(Math.abs(v-10.81-Math.cos(angle)*radius/2)<.001);
        assert.ok(Math.abs(d-(10.52+k*.055))<.001);
      }
    }
    const yard=scene.getObjectByName('KP Chongjin forecourt');
    const a=p.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const deck=(u,v)=>local.deck(p.x+u*c-v*s,p.z+u*s+v*c)-p.y;
    assert.ok(yard&&yard.material.emissiveMap);
    for(const [u,v,h] of [[-29.614,12.817,.12],[29.84,12.518,.12],
      [-19.204,-17.465,.28],[19.204,-17.465,.28],[0,12.2,.92],[0,-10.6,.92]]){
      assert.ok(Math.abs(deck(u,v)-h)<.001);
    }
    assert.ok(Number.isFinite(deck(0,-41)));
    const g=yard.geometry;
    local.update({x,z},new Map(),collider,()=>({k:'bare'}));
    assert.ok(yard.material.emissiveIntensity>1&&g.drawRange.count<g.index.count);
    const porter=scene.getObjectByName('KP Chongjin porter');
    const pos={x:p.x-2*c-51*s,z:p.z-2*s+51*c};
    local.vehicles.frame(17000,pos);
    assert.ok(porter&&!porter.visible);
    displayHour=12;
    local.update({x,z},new Map(),collider,()=>({k:'summer'}));
    assert.equal(g.drawRange.count,g.index.count);
    assert.ok(yard.material.emissiveIntensity<.25);
    local.vehicles.frame(17000,pos);
    assert.ok(porter.visible);
    const axle=porter.skeleton.bones[0].position,first=axle.clone();
    local.vehicles.frame(18000,pos);
    assert.ok(axle.distanceTo(first)>.9);
    local.vehicles.frame(17000,pos);
    assert.ok(axle.distanceTo(first)<1e-6);
  }
  if(p.key==='puhungMetro')await checkStairs(p,nearby,-.88,26,16.8,.8);
  if(p.key==='yonggwangMetro') {
    await checkStairs(p,nearby,.75,17,3.5,-2.82);
    await checkStairs(p,nearby,.75,-20,-11.3,-2.82);
  }
  if(p.key==='jongbang') {
    for(const x of [-1.21,0,1.21])await crossSite(p,nearby,[[x,8,0],[x,0,0],[x,-8,0]]);
    for(const z of [-.93,0,.92,-2.794,2.794]){
      const top=Math.abs(z)<1.71?9.104:8.876;
      await crossSite(p,nearby,[[-5.74,z,top],[0,z,top],[5.74,z,top]]);
    }
  }
  if(p.key==='folkstreet'){
    // The players sit off to one side. Keep both directions past the
    // serving hatches open, including the two steps between the posts.
    const [a,b]=world(p,43.28,57.85);
    const stall={x:a,z:b,y:p.y,key:p.key,angle:p.angle+180-.193*180/Math.PI};
    const [px,pz]=world(stall,-3.16,5.48);
    const saved=displayHour;
    const visit=h=>{
      displayHour=h;
      local.update({x:px,z:pz},new Map(),collider);
    };
    visit(12);
    const shop=scene.getObjectByName('KP Sariwon food row');
    const work=scene.getObjectByName('KP Sariwon visitors');
    assert.ok(shop?.visible&&work?.visible);
    assert.ok(Math.abs(shop.position.y-p.y-.879)<.001);
    assert.ok(Math.hypot(a-shop.position.x,b-shop.position.z)<.004);
    const street=await streetBuildings(a,b);
    street.addExtra(boxes);
    for(const u of [-8.011,0,8.011]){
      await crossSite(stall,street,[[u,6.88,.69],[u,5.31,.879],[u,4.287,.879]]);
    }
    await crossSite(stall,street,[[-11.27,5.177,.879],[9.25,5.177,.879],[9.31,6.324,.879]]);
    for(const [u,v]of [[10.941,4.827],[-3.925,4.007]]){
      const [x,z]=world(stall,u,v);
      assert.ok(street.push({x,z},.35,p.y+1.325));
    }
    visit(21);
    assert.ok(shop.visible&&!work.visible);
    visit(saved);
  }
  // All four crossings of the Ochon, including the step down at each bank.
  if(p.key==='folkhotel') {
    for(const path of [
      [[2,62.4,0],[4.4,61.9,0.106],[13.9,60.2,0.106],[14.6,60.1,0]],
      [[14.2,106.2,0],[16,106.2,0.106],[28.1,106.2,0.106],[29.3,106.2,0]],
      [[7.6,155.1,0],[9.5,155.3,0.106],[19.7,156.6,0.106],[21.3,157.1,0]],
      [[2.9,235.1,0],[4,234.9,0.106],[13.9,233.7,0.106],[16.1,233.4,0]]
    ])await crossSite(p,nearby,path);
  }
  // Both ends of the approach and the turn across the deck over the pond.
  if(p.key==='puyong') {
    await crossSite(p,nearby,[[-36,-11.1,0.891],[-12.84,-11.1,1.05],[0.577,-11.1,2.04],[0.577,6.212,2.04]]);
    await crossSite(p,nearby,[[0.53,6.053,2.04],[-0.38,1.12,2.04],[-8.23,1.12,2.04]]);
  }
  if(p.key==='janamgol')await crossSite(p,nearby,[[-73,2.9,-5.036],[26.4,2.94,4.59],[33.26,-4.7,6.61],[72,-2.56,15.389]]);
  if(p.key==='songbul')await crossSite(p,nearby,[
    [-6.8,30.528,0],[-6.358,21.4,0.04],[-5.782,9.075,0.04],[-8.642,6.874,0.04],[-8.642,-4.279,0.04],[-5.6,-4.279,0.04],[-5.6,-10.3,1.069]
  ]);
  if(p.key==='kangso')await crossSite(p,nearby,[[-15,-10,0.03],[-39,-10,0.06],[-39,-21.17,0.18]]);
  if(p.key==='anhak')await crossSite(p,nearby,[[0,72.016,-1.79],[-17.84,72.016,-1.79],[-17.84,78.01,-1.965],[0,78.01,-1.965]]);
  if(p.key==='kyongsongGate') {
    for(const z of [.12,3.11])await crossSite(p,nearby,[[-3.56,z,7],[0,z,7],[3.56,z,7]]);
    for(const x of [-.78,0,.78])await crossSite(p,nearby,[[x,8,0],[x,0,0],[x,-8,0]]);
  }
  if(p.key==='kuchonPavilion') {
    await crossSite(p,nearby,[[-2.46,5.04,7.21],[0,5.04,7.21],[2.46,5.04,7.21]]);
    await crossSite(p,nearby,[[0,7,3.22],[0,5.04,3.22],[0,-4.76,7.21]]);
  }
  if(p.key==='anak1')await crossSite(p,nearby,[
    [23.1,10.52,-.39],[19.61,10.52,-.38],[13.1,11.09,-.4],[6.72,9.67,-.35],[.17,7.68,-.28]
  ]);
  if(p.key==='anak2')await crossSite(p,nearby,[
    [27.91,-12.91,.21],[24.56,-11.68,.36],[20.98,-8.56,.27],[17.36,-4.48,.14],[16.24,-.94,.03],[14.36,9.25,-.29]
  ]);
  if(p.key==='tokhwa'){
    for(const dx of [-1.1,0,1.1])await crossSite(p,nearby,[
      [52.473+dx,59.769,-4.71],[52.684+dx,56.315,-4.24],[53.646+dx,40.595,-2.24],
      [53.757+dx,38.778,-2.15],[54.006+dx,34.696,-1.64],[55.105+dx,16.729,.63]
    ]);
    await crossSite(p,nearby,[[-66.74,-25.84,3.93],[-69.24,-29.59,4.25],[-71.126,-32.412,4.49]]);
  }
  if(p.key==='jinpa'){
    for(const x of [78.77,79.4,80.02])
      await crossSite(p,nearby,[[x,-82.1,9.26],[x,-87.84,10.946],[x,-89.72,10.946]]);
  }
  if(p.key==='chollima'){
    assert.equal(obj.geometry.groups.length,2);
    for(const s of [-1,1])await crossSite(p,nearby,[
      [s>0?13.74:9.04,s*31,-4.19],[s>0?11.33:10.62,s*10.215,-1.7],[-5,s*10.215,0],[-8.17,s*6,0]
    ]);
  }
  if(p.key==='haebang'){
    assert.equal(obj.geometry.groups.length,2);
    await crossSite(p,nearby,[[-2.76,75,-14.53],[-1.62,35.42,0],[.49,12,0],[.49,6.36,1.63]]);
    await crossSite(p,nearby,[[-3.42,84.1,-14.53],[-7.5,178.9,-16.74]]);
  }
  if(p.key==='taedong'){
    await crossSite(p,nearby,[[-25.99629,-9.99706,0.6538],[-13,-0.166,-0.0041],[13,-0.166,-0.099]]);
    await crossSite(p,nearby,[[-25.99629,-9.99706,0.6538],[-13,-22.84,0.1543],[0,-22.84,-0.0489],[0,22.38,-0.0059]]);
    for(const z of [-.87,0,.87])await crossSite(p,nearby,[[-9,z,.045],[0,z,.045],[9,z,.045]]);
    for(const x of [-.3,0,.3])await crossSite(p,nearby,[
      [x,21.97,-.01],[x,11.2,6.5],[x,0,8],[x,-11.2,6.5],[x,-22.11,-.05]
    ]);
  }
  if(p.key==='potong'){
    await crossSite(p,nearby,[[-8.99741,23.99934,0],[0,12,0],[0,-12,0]]);
    await crossSite(p,nearby,[[-8.99741,23.99934,0],[-19.47,13,0],[-19.47,0,0],[19.27,0,0]]);
    for(const x of [-.87,0,.87])await crossSite(p,nearby,[[x,9,.045],[x,0,.045],[x,-9,.045]]);
    for(const z of [-.3,0,.3])await crossSite(p,nearby,[
      [-19.36,z,0],[-8.43,z,6.16],[0,z,6.491],[8.43,z,6.16],[19.31,z,.013]
    ]);
  }
  if(p.key==='chilsong'){
    await crossSite(p,nearby,[[-3.99681,20.99776,-0.1935],[0,8,-0.1054],[0,-8,0.1532]]);
    await crossSite(p,nearby,[[-3.99681,20.99776,-0.1935],[12.66,11.14,0.4006],[12.15,-10.32,0.9708],[11.115,-16.62,1.5319],[6.82,-16.62,1.213],[6.82,0.879,4.88],[-7.23,0.879,4.88]]);
    for(const x of [-.61,0,.61])await crossSite(p,nearby,[[x,4.23,.048],[x,0,.048],[x,-4.23,.048]]);
    for(const z of [-.942,.942])await crossSite(p,nearby,[
      [6.82,-15,1.052],[6.82,z,4.88],[0,z,5.021],[-6.81,z,4.88],[-6.119,-4.919,4.88]
    ]);
  }
  if(p.key==='hyonmu'){
    await crossSite(p,nearby,[[4.00333,16.00208,-0.6255],[0,9,-0.6577],[0,-8,-0.3404]]);
    await crossSite(p,nearby,[[4.00333,16.00208,-0.6255],[0.44,13.671,-0.9631],[-7.684,12.171,-1.0862],[-7.684,-0.225,4.74],[6.93,-0.225,4.74]]);
    for(const x of [-.61,0,.61])await crossSite(p,nearby,[[x,4,-.018],[x,0,.048],[x,-4,-.032]]);
    for(const z of [-.48,0,.48])await crossSite(p,nearby,[
      [-7.684,11.13,-.891],[-7.684,z,4.74],[0,z,4.74],[7.1,z,4.74]
    ]);
  }
  if(p.key==='namdae'){
    await crossSite(p,nearby,[[4.22409,39.79884,-0.612],[0,20.31,0],[0,-18.1,0]]);
    await crossSite(p,nearby,[[4.22409,39.79884,-0.612],[-22.3,18.2,-0.0192],[-22.3,0,0],[-8.66,0,3.928],[-8.11,1.934,3.928],[-3.281,1.934,3.928],[-3.281,0,3.928],[3.31,0,3.928],[3.31,1.934,3.928],[8.084,1.934,3.928],[8.79,0,3.928],[17.54,0,0.08]]);
    for(const x of [-1.05,0,1.05])await crossSite(p,nearby,[[x,12,.108],[x,0,.108],[x,-12,.108]]);
    for(const z of [-1.934,1.934])await crossSite(p,nearby,[
      [-17.7,0,.08],[-8.68,0,3.928],[-8.11,z,3.928],[-3.31,z,3.928],
      [-3.31,0,3.928],[0,0,4.546],[3.31,0,3.928],[3.31,z,3.928],
      [8.08,z,3.928],[8.78,0,3.928],[17.55,0,.08]
    ]);
  }
  if(p.key==='bipaBridge') {
    for(const [u,v] of [[154.65,-24.77],[206.715,-16.23]]){
      const pt=world(p,u,v);
      assert.equal(local.codeAt(...pt),13);
      assert.equal(local.deck(...pt),2.44);
      assert.equal(local.detect(...pt).countryCode,'KP');
    }
    assert.equal(local.deck(...world(p,154.65,-44.77)),undefined);
    await crossSite(p,nearby,[[-149,30.88,-.14],[-147.4,30.75,0],[-107.25,23,0],
      [-38.24,5.73,0],[-9.4,1.37,0],[20,-3.07,0],[49.22,-7.49,0],[114.72,-22.43,0],
      [154.65,-24.77,0],[258.78,-7.69,0],[297,-5.28,0],[319,-3.9,0],
      [322,-3.7,-.14],[391.27,8.11,8.16],[425.49,10.83,12.95],[489.73,-2.78,21.94]]);
    // The coarser land polygon used to cut off the road here. Require
    // the centre of both approaches to meet the ordinary road surface.
    for(const [u,v] of [[-148,30.8],[320,-3.8],[338.84,-2.65],[391.27,8.11]]){
      const [x,z]=world(p,u,v);
      assert(traffic.some(r=>{
        const t=r.len2?Math.min(1,Math.max(0,((x-r.u)*r.dx+(z-r.v)*r.dz)/r.len2)):0;
        return Math.hypot(x-r.u-t*r.dx,z-r.v-t*r.dz)<.25;
      }),'Broken road at Bipa Island '+[u,v]);
    }
  }
  if(p.key==='jangdok') assert.equal(local.deck(x,z),p.y);
  if(['exhibitHouse','hungnamRail','kwandok','songchonGate','unpyongCairns','ansimStupas'].includes(p.key)){
    assert.ok(details.has(p.key));
    if(p.key==='exhibitHouse'||p.key==='hungnamRail'){
      // Neither the old exhibition hall nor the station has a second, generic roof.
      const [u,v]=world(p,0,0);
      const raw=await w.buildChunk(Math.floor(u/500),Math.floor(v/500));
      const roofs=decodeChunk(raw.raw).buildings.filter(b=>pointInPoly(u,v,b.pts));
      assert.equal(roofs.length,0,'Overlapping building at '+p.key);
    }
  }
  if(p.key==='exhibitHouse'){
    for(const x of [-10.48,-9.58,-8.68,8.68,9.58,10.48])
      await crossSite(p,nearby,[[x,15.38,.08],[x,9.53,2.78]]);
  }
  if(p.key==='hungnamRail'){
    for(const x of [-2.72,0,2.72]){
      await crossSite(p,nearby,[[x,12,.08],[x,7.51,1.52]]);
      await crossSite(p,nearby,[[x,-11.5,.08],[x,-7.55,1.44]]);
    }
  }
  if(p.key==='songchonGate'){
    // Pass under the gate, then turn up to the gallery on its west side.
    await crossSite(p,nearby,[[.05,3.79,.48],[.05,-3.5,.48]]);
    await crossSite(p,nearby,[[.18,3.394,.48],[-2.92,3.576,.48],[-4.015,3.53,.48],
      [-4.015,-2.557,3.68],[-2.53,-2.557,3.68],[-2.447,-1.046,3.68],[.261,.45,3.68]]);
  }
  if(p.key==='tokwonAcademy'){
    assert.equal(p.walks.length,39);
    assert.ok(details.has(p.key));
    // The two parts of the mapped main hall must only be drawn once.
    for(const a of [-18,8]){
      const [u,v]=world(p,a,0);
      const raw=await w.buildChunk(Math.floor(u/500),Math.floor(v/500));
      const roofs=decodeChunk(raw.raw).buildings.filter(b=>pointInPoly(u,v,b.pts));
      assert.equal(roofs.length,0,'Generic building left inside the abbey');
    }
  }
  if(p.key==='tokwonHall') {
    // Sample the neighbouring roofs on both sides of the school, including
    // the long block which once rose 113 m directly behind the front gable.
    for(const [a,b,h] of [
      [41.75,-68.48,10.5],[98.91,-37.74,9],[124.3,.09,5],[106.64,39.65,9],
      [-44.63,119.13,7.5],[25.13,109,7.5],[-60.34,21.73,5],[-54.87,109.6,3.5]
    ]) {
      const [u,v]=world(p,a,b);
      const raw=await w.buildChunk(Math.floor(u/500),Math.floor(v/500));
      const roofs=decodeChunk(raw.raw).buildings.filter(o=>pointInPoly(u,v,o.pts));
      assert.equal(roofs.length,1,'Tokwon campus footprint '+[a,b]);
      assert.ok(roofs[0].hEst && Math.abs(roofs[0].h-h)<.01,'Tokwon campus height '+[a,b]);
    }
  }
  if(p.key==='okryuSpan'||p.key==='taedongSpan'){
    const bridge=await checkCrossings(w,manifest,local,p,world,boxes,obj.geometry.getAttribute('position').array);
    await checkPromenades(p,nearby,x,z,traffic,bridge);
  }else if(p.walks)await checkPromenades(p,nearby,x,z,traffic);
  checkKerb(p,traffic,x,z,yaw,pitch);
  await checkSurface(p);
  await checkApproach(p,x,z,y,yaw,pitch);
  if(['pakyon','kuryongFalls','okryuValley','sangwon','ullim','suyang','rimyongsu','pibongFalls','chonsinFalls','kumgangFalls','myoYuson','myoPison','mansuFountainPark','rungnaWater'].includes(p.key)){
    // Seasonal foliage can replace the mesh. Observe the live water material
    // as motion is toggled, including the waterfall in the Pibong woods.
    const water=scene.getObjectByName(p.name);
    if(p.key==='pibongFalls'){
      assert.ok(crowns.get(p.key)?.[1]);
      assert.notEqual(water,obj);
      assert.equal(obj.parent,null);
      assert.equal(water.material.map,obj.material.map);
      assert.notEqual(water.material,obj.material);
    }
    assert.equal(water.material.customProgramCacheKey(),'north-falls');
    const shader={...THREE.ShaderLib.lambert,uniforms:{}};
    water.material.onBeforeCompile(shader);
    assert.match(shader.fragmentShader,/kpDrop.z>/);
    const {kpPatch,kpCrest,kpTime}=shader.uniforms;
    assert.ok(Number.isFinite(kpCrest.value));
    assert.ok(kpPatch.value instanceof Float32Array && kpPatch.value.length===4);
    const [u,v,width,height]=kpPatch.value;
    assert.ok(width>0 && height>0 && u>=0 && v>=0 && u+width<1 && v+height<1);
    water.material.onBeforeRender();
    assert.ok(kpTime.value>=0 && kpTime.value<100);
    let disposed=0;
    water.material.addEventListener('dispose',()=>disposed++);
    motion.matches=true;
    local.update({x,z},new Map(),collider);
    const still=scene.getObjectByName(p.name);
    assert.equal(disposed,1,p.key);
    assert.equal(still.material.map,water.material.map,'Still water must reuse the atlas');
    assert.notEqual(still.material.customProgramCacheKey(),'north-falls');
    motion.matches=false;
    local.update({x,z},new Map(),collider);
    assert.equal(scene.getObjectByName(p.name).material.customProgramCacheKey(),'north-falls');
  }
}
// The small steps have to reach the real surface sampler. An exposed
// porch changes the walking height even when the view is below roof level.
{
  const {x,z,y,angle}=chongsanStore,t=angle*Math.PI/180;
  const a=x-.43*Math.sin(t),b=z+.43*Math.cos(t);
  const previous=local.deck(a,b);
  await local.prime(x,z,collider);
  const shop=scene.getObjectByName('KP Chongsan Store');
  const actor=scene.getObjectByName('KP Chongsan grain raker');
  assert.ok(shop&&actor);
  assert.ok(Math.abs(local.deck(a,b)-y-.547)<.001);
  let observed=false;
  const harvest=(_,lat,height)=>{
    if(lat===chongsanStore.lat){
      assert.equal(height,y);
      observed=true;
    }
    return {k:'autumn',a:0};
  };
  const step=()=>local.update({x,z},new Map(),collider,harvest);
  const earlier=displayHour;
  displayHour=12;
  step();
  assert.ok(observed);
  assert.ok(actor.visible&&shop.geometry.drawRange.count===shop.geometry.index.count);
  const saved=globalThis.__game.weather;
  try{
    for(const mode of ['rain','storm','snow']){
      globalThis.__game.weather={mode};
      step();
      assert.ok(!actor.visible&&shop.geometry.drawRange.count<shop.geometry.index.count);
    }
  }finally{globalThis.__game.weather=saved;}
  step();
  assert.ok(actor.visible);
  displayHour=earlier;
  await local.prime(wihwaFarm.x,wihwaFarm.z,collider);
  assert.equal(scene.getObjectByName('KP Chongsan Store'),undefined);
  assert.equal(local.deck(a,b),previous);
}
// Exercise the same dispatch as the game, including the offline sky override.
// No worker or collision may pop in on top of a player at the packing table.
{
  await local.prime(wihwaFarm.x,wihwaFarm.z,collider);
  const actor=scene.getObjectByName('KP Wihwa packer');
  assert.ok(actor);
  const {x,z}=actor.position,summer=()=>({k:'summer',a:0});
  const step=dx=>local.update({x:x+dx,z},new Map(),collider,summer);
  displayHour=12;
  step(0);
  assert.equal(actor.visible,false);
  step(3);
  assert.equal(actor.visible,true);
  globalThis.__game.env={pinnedTod:'night'};
  step(3);
  assert.equal(actor.visible,false);
  delete globalThis.__game.env;
  step(3);
  assert.equal(actor.visible,true);
}
// The towers replace 17 ordinary skyline records. Approaching from across
// the river must reveal them before the nearer heritage packs load.
{
  const keys=Object.keys(changjon);
  assert.equal(keys.length,3);
  assert.equal(Object.values(changjon).flat().length,17);
  assert.ok(keys.reduce((sum,key)=>sum+counts.get(key)[0],0)<=10500*3);
  assert.ok(keys.reduce((sum,key)=>sum+counts.get(key)[1],0)<=85000*3);
  const {x,z}=sites.changjonArc;
  for(const distance of [6700,4810,6800]){
    const pos={x:x+distance,z};
    await local.prime(pos.x,pos.z,collider);
    local.update(pos,new Map(),collider);
    for(const k of keys){
      const mesh=scene.getObjectByName(sites[k].name);
      if(distance===4810){
        assert.ok(mesh?.parent.visible,k);
        assert.equal(mesh.geometry.attributes.position.count,counts.get(k)[0],k);
      }else assert.ok(!mesh,k);
    }
  }
}
// The two river pumps are visible across the water. Only the nearest
// court needs the lower, denser jets. Both effects leave with the district.
{
  local.update({x:0,z:0},new Map(),collider);
  const p=sites.riverGardens,visit=async dx=>{
    const pos={x:p.x+dx,z:p.z};
    await local.prime(pos.x,pos.z,collider);
    local.update(pos,new Map(),collider);
  };
  const named=name=>scene.getObjectByName('KP '+name);
  await visit(1820);
  assert(!named('river spray')&&!named('garden spray'));
  assert.equal(scene.getObjectByName(p.name).geometry.attributes.position.count,counts.get(p.key)[0]);
  await visit(1290);
  const river=named('river spray');
  assert(river?.isPoints&&!named('garden spray'));
  assert.equal(river.geometry.attributes.position.count,5980);
  const {launch,position}=river.geometry.attributes;
  let apex=0;
  const source=new Set();
  for(let i=0;i<position.count;i++){
    const rise=launch.getY(i);
    if(rise<10)continue;
    const x=position.getX(i),z=position.getZ(i);
    const [sx,sz]=x<0?[-251.367,335.778]:[277.74,356.94];
    assert(Math.abs(Math.hypot(x-sx,z-sz)-.16)<.0001);
    source.add(sx);
    apex=Math.max(apex,position.getY(i)+rise*rise/19.62);
    const t=launch.getW(i);
    assert(Math.abs(position.getY(i)+rise*t-4.905*t*t+8)<.001);
  }
  assert.deepEqual([...source],[-251.367,277.74]);
  assert(apex>96&&apex<=97.001);
  await visit(0);
  const garden=named('garden spray'),pool=named('garden ripples');
  assert(garden?.isPoints&&pool?.isMesh&&river.visible);
  assert.equal(garden.geometry.attributes.position.count,24*(85+149+33));
  const {crest}=pool.geometry.attributes;
  let falls=0,streams=0,rings=0;
  for(let i=0;i<crest.count;i++){
    const r=crest.getW(i);
    if(r<0)streams++;
    else if(r>0)rings++;
    else if(crest.getZ(i)===2)falls++;
  }
  assert.equal(falls,12);
  assert.equal(streams,48*16*12);
  assert.equal(rings,48*3*18*6);
  const {seconds,light}=garden.material.uniforms;
  const material=()=>scene.getObjectByName(p.name).material;
  const evening=material().emissiveMap;
  assert.ok(evening && material().emissiveIntensity<.1);
  assert(light.value===1&&seconds.value>0);
  globalThis.__game.env={pinnedTod:'night'};
  local.update(p,new Map(),collider);
  assert.equal(material().emissiveMap,evening);
  assert.ok(material().emissiveIntensity>.9);
  assert.equal(light.value,0);
  assert.ok(seconds.value>0);
  delete globalThis.__game.env;
  displayHour=22;
  motion.matches=true;
  local.update(p,new Map(),collider);
  assert.equal(light.value,0);
  assert.equal(seconds.value,0);
  assert.equal(river.material.uniforms.seconds,seconds);
  motion.matches=false;
  displayHour=12;
  await visit(785);
  assert(!garden.visible&&!pool.visible&&river.visible&&seconds.value>0);
  await visit(0);
  assert.equal(garden,named('garden spray'));
  let disposed=0;
  for(const o of [garden,pool,river,named('river ripples')]){
    o.geometry.addEventListener('dispose',()=>disposed++);
    o.material.addEventListener('dispose',()=>disposed++);
  }
  await visit(3400);
  assert.equal(disposed,8);
  assert(!named('river spray')&&!named('garden spray'));
}
// Kilju. Switch away during the request and on either side of sunset.
// Exercise both the local scenery and the live vehicle frame hook.
{
  const {x,z}=kilju,pos={x,z};
  const name='KP Kilju bridge',moving='KP Kilju cyclists';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  const saved=displayHour;
  for(const hour of [10,14]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    local.vehicles.frame(300,pos);
    const bridge=scene.getObjectByName(name),bike=scene.getObjectByName(moving);
    assert.ok(bridge&&bike?.visible&&bridge.geometry.drawRange.start===0);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(900,pos);
    assert.ok(!bike.visible&&bridge.geometry.drawRange.start>0);
    await local.prime(0,0,collider);
    assert.ok(!bridge.parent&&!bike.parent);
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  }
  displayHour=saved;
}

// Gaepung. The road through the paddies belongs to its tile.
// The crossing boards and the moving cart leave with the display.
{
  const {x,z}=paddyLane,pos={x,z};
  const name='KP Gaepung paddy lane',moving='KP Gaepung harvest cart';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  const saved=displayHour;
  for(const hour of [10,15]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'autumn'}));
    local.vehicles.frame(400,pos);
    const lane=scene.getObjectByName(name),team=scene.getObjectByName(moving);
    assert.ok(team?.visible&&lane?.geometry.drawRange.start>0);
    const autumn=lane.geometry.drawRange.count;
    assert.ok(local.deck(x,z)>5);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(800,pos);
    assert.ok(!team.visible&&lane.geometry.drawRange.count<autumn);
    await local.prime(0,0,collider);
    assert.ok(!team.parent&&!lane.parent);
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
    assert.equal(local.deck(x,z),undefined);
  }
  displayHour=saved;
}

// Leave on the first import and drive from one Wonsan court
// to the other. Retire the contact boxes and pavement together.
{
  const [a,b,c]=fuelCourts,name='KP fuel court';
  const pump=()=>scene.getObjectByName(name);
  assert.ok(!pump());
  const pending=local.prime(a.x,a.z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!pump());
  for(const site of [a,b,c,b,a]){
    const {x,z,y}=site;
    await local.prime(x,z,collider);
    const m=pump();
    assert.ok(m&&Math.abs(local.deck(x,z)-y-.173)<1e-5);
    assert.ok(Math.hypot(m.position.x-x,m.position.z-z)<.01);
    assert.equal(scene.children.filter(p=>p.name===name).length,1);
    for(const other of fuelCourts)if(other!==site){
      assert.equal(local.deck(other.x,other.z),undefined);
    }
  }
  await local.prime(0,0,collider);
  assert.ok(!pump());assert.equal(local.deck(a.x,a.z),undefined);
}

// Hamhung. Interrupt an approach, then return to the soup shop twice.
{
  const {x,z}=fishSoup;
  const pos={x:49498.38894,z:-259927.94245},game=globalThis.__game;
  const name='KP Hamhung kitchen',actors='KP Hamhung porters';
  function empty(){
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(actors));
    assert.equal(local.deck(pos.x,pos.z),undefined);
  }
  empty();
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;empty();
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    displayHour=12;game.env=undefined;game.weather={mode:'clear'};
    for(let i=0;i<2;i++){
      await local.prime(x,z,collider);
      const m=scene.getObjectByName(name),p=scene.getObjectByName(actors);
      const visit=k=>{
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(18601,pos);
      };
      visit('autumn');
      assert.ok(m&&p&&p.visible);
      assert.ok(Math.abs(local.deck(pos.x,pos.z)-10.15)<.16);
      displayHour=18;visit('autumn');assert.ok(!p.visible);
      game.env={pinnedTod:'noon'};visit('autumn');assert.ok(p.visible);
      displayHour=12;game.env={pinnedTod:'night'};visit('autumn');assert.ok(!p.visible);
      game.env=undefined;visit('autumn');assert.ok(p.visible);
      assert.equal(m.geometry.drawRange.count,m.geometry.index.count);
      visit('bare');
      assert.ok(p.visible&&m.geometry.drawRange.count<m.geometry.index.count);
      await local.prime(0,0,collider);
      empty();assert.ok(!m.parent&&!p.parent);
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}

// Rajin, abandon the first request, enter again and take the street
// through the end of business. Both figures and the display leave together.
{
  const {x,z}=jadeRow,pos={x,z};
  const name='KP Rajin jade row',moving='KP Rajin neighbours';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  const saved=displayHour;
  for(const hour of [10,15]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    local.vehicles.frame(400,pos);
    const row=scene.getObjectByName(name),people=scene.getObjectByName(moving);
    assert.ok(people?.visible&&row?.geometry.drawRange.start===0);
    assert.equal(people.geometry.drawRange.count,people.geometry.index.count);
    assert.equal(row.material.emissiveIntensity,0);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(800,pos);
    assert.ok(!people.visible&&row.material.emissiveIntensity>0);
    assert.ok(row.geometry.drawRange.count<row.geometry.index.count);
    await local.prime(0,0,collider);
    assert.ok(!row.parent&&!people.parent);
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  }
  displayHour=saved;
}

// Hoeryong. Approach from the footway, light the room, then unload
// the step surface, visitors and shop fronts with their tile.
{
  const {x,z,angle}=foodStreet;
  const a=angle*Math.PI/180,pos={x:x+19*Math.sin(a),z:z-19*Math.cos(a)};
  const name='KP Hoeryong food street',moving='KP Hoeryong shift';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  const saved=displayHour;
  for(const hour of [11,17]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    local.vehicles.frame(400,pos);
    const row=scene.getObjectByName(name),team=scene.getObjectByName(moving);
    assert.ok(team?.visible&&row&&!row.material.emissiveIntensity);
    const summer=row.geometry.drawRange.count;
    assert.ok(Math.abs(local.deck(pos.x,pos.z)-251.834)<.001);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(900,pos);
    assert.ok(!team.visible&&row.geometry.drawRange.count<summer&&row.material.emissiveIntensity>0);
    await local.prime(0,0,collider);
    assert.ok(!team.parent&&!row.parent);
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
    assert.equal(local.deck(pos.x,pos.z),undefined);
  }
  displayHour=saved;
}

// Sepho. An abandoned approach, two visits, a barn floor and a
// change of season. Release all the geometry and the raised walk.
{
  const {x,z,angle}=pasture;
  const a=angle*Math.PI/180,pos={x:x-4.99*Math.sin(a),z:z+4.99*Math.cos(a)};
  const name='KP Sepho pasture',moving='KP Sepho sheep';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  const saved=displayHour;
  for(const hour of [11,17]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    local.vehicles.frame(400,pos);
    const row=scene.getObjectByName(name),team=scene.getObjectByName(moving);
    assert.ok(team?.visible&&row);
    const summer=row.geometry.drawRange.count;
    assert.ok(Math.abs(local.deck(pos.x,pos.z)-645.362)<.001);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(900,pos);
    assert.ok(!team.visible&&row.geometry.drawRange.count<summer);
    await local.prime(0,0,collider);
    assert.ok(!team.parent&&!row.parent);
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
    assert.equal(local.deck(pos.x,pos.z),undefined);
  }
  displayHour=saved;
}

// Kaesong. Leave during loading, walk on the stones, leave the district
// and come back. The lamp turns on when the lane empties at night.
{
  const {x,z,angle}=pukan;
  const a=angle*Math.PI/180,pos={x:x+5.286*Math.sin(a),z:z-5.286*Math.cos(a)};
  const name='KP Pukan lane',moving='KP Pukan neighbours';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  const saved=displayHour;
  for(const hour of [11,17]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    local.vehicles.frame(400,pos);
    const row=scene.getObjectByName(name),team=scene.getObjectByName(moving);
    assert.ok(team?.visible&&row);
    const summer=row.geometry.drawRange.count;
    assert.ok(Math.abs(local.deck(pos.x,pos.z)-44.931)<.002);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(900,pos);
    assert.ok(!team.visible&&row.geometry.drawRange.count<summer&&row.material.emissiveIntensity>0);
    await local.prime(0,0,collider);
    assert.ok(!team.parent&&!row.parent);
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
    assert.equal(local.deck(pos.x,pos.z),undefined);
  }
  displayHour=saved;
}

// Ragwon. The launch stays moored at night while both crew and the
// cart leave. Confirm a cancelled visit and a second arrival on foot.
{
  const {x,z}=ragwon,pos={x,z:z+77.36};
  const name='KP Ragwon seafront',moving='KP Ragwon launch';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  const saved=displayHour;
  for(const hour of [11,17]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    local.vehicles.frame(400,pos);
    const row=scene.getObjectByName(name),team=scene.getObjectByName(moving);
    assert.ok(team?.visible&&row&&!row.material.emissiveIntensity);
    const summer=row.geometry.drawRange.count,day=team.geometry.drawRange.count;
    assert.ok(Math.abs(local.deck(pos.x,pos.z)-1.476)<.002);
    assert.ok(Math.abs(local.deck(x,z+85)-.781)<.002);
    assert.equal(local.deck(x+59,z+303),2.006);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(900,pos);
    assert.ok(team.visible&&team.geometry.drawRange.count<day);
    assert.ok(row.geometry.drawRange.count<summer&&row.material.emissiveIntensity>0);
    await local.prime(0,0,collider);
    assert.ok(!team.parent&&!row.parent);
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
    assert.equal(local.deck(pos.x,pos.z),undefined);
  }
  displayHour=saved;
}

// The worker, ox and cart share a seasonal schedule. A cancelled
// arrival must leave the farm lane ready for a second visit.
{
  const {x,z}=pujon,pos={x:x-4,z:z+22};
  const name='KP Pujon gardens',moving='KP Pujon harvest';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  const saved=displayHour;
  for(const hour of [11,17]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    local.vehicles.frame(400,pos);
    const row=scene.getObjectByName(name),team=scene.getObjectByName(moving);
    assert.ok(team?.visible&&row&&!row.material.emissiveIntensity);
    const summer=row.geometry.drawRange.count;
    const floor=local.deck(pos.x,pos.z);
    assert.ok(floor>1287&&floor<1293);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(900,pos);
    assert.ok(!team.visible);
    assert.ok(row.geometry.drawRange.count<summer&&row.material.emissiveIntensity>0);
    await local.prime(0,0,collider);
    assert.ok(!team.parent&&!row.parent);
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
    assert.equal(local.deck(pos.x,pos.z),undefined);
  }
  displayHour=saved;
}

// Keep the dial ticking after the flags go away. Reload the apron.
{
  const {x,z}=hyoksin,pos={x:x-14,z:z-24};
  const name='KP Hyoksin entrance',moving='KP Hyoksin clock';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  const saved=displayHour;
  for(const hour of [7,8]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    local.vehicles.frame(400,pos);
    const row=scene.getObjectByName(name),team=scene.getObjectByName(moving);
    assert.ok(team?.geometry.drawRange.count>150&&row&&!row.material.emissiveIntensity);
    const summer=row.geometry.drawRange.count;
    const floor=local.deck(pos.x,pos.z);
    assert.ok(floor>5&&floor<13);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(900,pos);
    assert.ok(team.geometry.drawRange.count===150);
    assert.ok(row.geometry.drawRange.count<summer&&row.material.emissiveIntensity>0);
    await local.prime(0,0,collider);
    assert.ok(!team.parent&&!row.parent);
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
    assert.equal(local.deck(pos.x,pos.z),undefined);
  }
  displayHour=saved;
}

// An approach from the bridge, a departure during terrain load
// and two visits without residual wire poles or tinted glazing.
{
  const px=sokhyon.x+14.464,pz=sokhyon.z+5.603;
  const car=()=>scene.getObjectByName('KP Sokhyon layover');
  const glass=()=>scene.getObjectByName('KP Sokhyon glass');
  const pending=local.prime(px,pz,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!car()&&!glass());
  const count=boxes.length;
  for(let i=0;i<2;i++){
    await local.prime(px,pz,collider);
    assert.ok(car()?.isMesh&&glass()?.material.transparent);
    assert.equal(car().material.transparent,false);
    assert.equal(!!glass().material.forceSinglePass,true);
    await local.prime(0,0,collider);
    assert.ok(!car()&&!glass());
    assert.equal(boxes.length,count);
  }
}
// Loading the quay alone never creates ice. A cold day adds a floor
// under the skaters. Thawing and evicting the tile both remove it.
{
  const game=globalThis.__game,saved=displayHour,weather=game.weather;
  const name='KP Jangja winter',current=()=>scene.getObjectByName(name);
  const [x,z]=world(jangja,-24.9,64.11),pos={x,z};
  const step=()=>local.deck(...world(jangja,-51,105));
  try{
    game.weather={lakeIce:1,mode:'clear'};
    displayHour=15;
    for(let i=0;i<2;i++){
      await local.prime(x,z,collider);
      local.update(pos,new Map(),collider,()=>({k:'summer'}));
      local.vehicles.frame(50,pos);
      assert.ok(!current()&&step()==null);
      local.update(pos,new Map(),collider,()=>({k:'bare'}));
      local.vehicles.frame(170,pos);
      // The scene, including its floor, arrives after the winter import.
      const end=performance.now()+8000;
      while(!current()&&performance.now()<end)await new Promise(r=>setTimeout(r,16));
      local.vehicles.frame(405,pos);
      const ice=current();
      assert.ok(ice&&Math.abs(step()-276.047)<.0001);
      assert.equal(ice.geometry.drawRange.count,ice.geometry.index.count);
      if(i===0){
        game.weather.lakeIce=.76;
        local.vehicles.frame(1671,pos);
        assert.ok(!ice.parent&&!current()&&step()==null);
        game.weather.lakeIce=1;
      }
      await local.prime(0,0,collider);
      assert.ok(!ice.parent&&!current()&&step()==null);
    }
  }finally{
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}

// Reload the landing, including its treads and hours.
{
  const {x,z,angle}=jangja,r=angle*Math.PI/180;
  const pos={x:x+4.34*Math.cos(r)-72.31*Math.sin(r),z:z+4.34*Math.sin(r)+72.31*Math.cos(r)};
  const name='KP Jangja landing',moving='KP Jangja tea';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  const saved=displayHour;
  for(const hour of [11,13]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    local.vehicles.frame(400,pos);
    const row=scene.getObjectByName(name),team=scene.getObjectByName(moving);
    assert.ok(team?.visible&&row&&!row.material.emissiveIntensity);
    const summer=row.geometry.drawRange.count;
    const floor=local.deck(pos.x,pos.z);
    assert.ok(Math.abs(floor-277.71)<.001);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(900,pos);
    assert.ok(!team.visible);
    assert.ok(row.geometry.drawRange.count<summer&&row.material.emissiveIntensity>0);
    await local.prime(0,0,collider);
    assert.ok(!team.parent&&!row.parent);
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
    assert.equal(local.deck(pos.x,pos.z),undefined);
  }
  displayHour=saved;
}

// Visit the moving courtyard twice, including a cancelled load.
{
  const {x,z}=onjong;
  const pos={x:-13880.893,z:-181756.305};
  const name='KP Onjong lane',moving='KP Onjong welcome';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  const saved=displayHour;
  for(const hour of [11,13]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    local.vehicles.frame(400,pos);
    const row=scene.getObjectByName(name),team=scene.getObjectByName(moving);
    assert.ok(team?.visible&&row&&!row.material.emissiveIntensity);
    const summer=row.geometry.drawRange.count;
    const floor=local.deck(pos.x,pos.z);
    assert.ok(floor>321&&floor<323);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(900,pos);
    assert.ok(!team.visible);
    assert.ok(row.geometry.drawRange.count<summer&&row.material.emissiveIntensity>0);
    await local.prime(0,0,collider);
    assert.ok(!team.parent&&!row.parent);
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
    assert.equal(local.deck(pos.x,pos.z),undefined);
  }
  displayHour=saved;
}

// Visit the hill twice, including a cancelled load.
{
  const {x,z}=tungam;
  const pos={x:-143281.95442,z:-17834.5702};
  const name='KP Tungam tea',moving='KP Tungam pickers';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  const saved=displayHour;
  for(const hour of [11,13]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    local.vehicles.frame(400,pos);
    const row=scene.getObjectByName(name),team=scene.getObjectByName(moving);
    assert.ok(team?.visible&&row);
    const summer=row.geometry.drawRange.count;
    const floor=local.deck(pos.x,pos.z);
    assert.ok(floor>8&&floor<9);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(900,pos);
    assert.ok(!team.visible);
    assert.ok(row.geometry.drawRange.count<summer);
    await local.prime(0,0,collider);
    assert.ok(!team.parent&&!row.parent);
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
    assert.equal(local.deck(pos.x,pos.z),undefined);
  }
  displayHour=saved;
}

// Visit the field twice, including a cancelled load.
{
  const {x,z}=insam;
  const pos={x:-35845.84283,z:-47149.63001};
  const name='KP Kaesong ginseng',moving='KP Insam growers';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  const saved=displayHour;
  for(const hour of [11,13]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    local.vehicles.frame(400,pos);
    const row=scene.getObjectByName(name),team=scene.getObjectByName(moving);
    assert.ok(team?.visible&&row);
    const summer=row.geometry.drawRange.count;
    const floor=local.deck(pos.x,pos.z);
    assert.ok(floor>52&&floor<54);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(900,pos);
    assert.ok(!team.visible);
    assert.ok(row.geometry.drawRange.count<summer);
    await local.prime(0,0,collider);
    assert.ok(!team.parent&&!row.parent);
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
    assert.equal(local.deck(pos.x,pos.z),undefined);
  }
  displayHour=saved;
}

// Visit the hillside twice, including a cancelled load.
{
  const {x,z}=kumgol;
  const pos={x:162196.58447,z:-373096.94356};
  const name='KP Kumgol terraces',moving='KP Kumgol street';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
  const saved=displayHour;
  for(const hour of [11,13]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    local.vehicles.frame(400,pos);
    const row=scene.getObjectByName(name),team=scene.getObjectByName(moving);
    assert.ok(team?.visible&&row);
    const summer=row.geometry.drawRange.count;
    const floor=local.deck(162204.802,-373106.50422);
    assert.ok(floor>633&&floor<635);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(900,pos);
    assert.ok(!team.visible);
    assert.ok(row.geometry.drawRange.count>summer);
    await local.prime(0,0,collider);
    assert.ok(!team.parent&&!row.parent);
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(moving));
    assert.equal(local.deck(162204.802,-373106.50422),undefined);
  }
  displayHour=saved;
}

// Cancel the approach from the coast. Revisit after the first
// request resolves and make sure the lodging stairs retire too.
{
  const {x,z}=chilbo,pos={x:241684.33802,z:-384639.02228};
  const name='KP Chilbo lodging',landing=[241661.57722,-384647.06812];
  assert.ok(!scene.getObjectByName(name));
  const team='KP Chilbo volleyball',pad='KP Chilbo court';
  const rad=chilbo.angle*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
  const centre=[x-28.86*c-29.37*s,z+29.37*c-28.86*s];
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  assert.ok(!scene.getObjectByName(pad)&&!scene.getObjectByName(team));
  const saved=displayHour;
  for(const hour of [11,13]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    const row=scene.getObjectByName(name);
    const match=scene.getObjectByName(team),court=scene.getObjectByName(pad);
    local.vehicles.frame(310,pos);
    assert.ok(row&&match.visible&&court);
    assert.ok(Math.abs(local.deck(...centre)-chilbo.y+.527)<.02);
    const summer=row.geometry.drawRange.count;
    assert.ok(Math.abs(local.deck(...landing)-7.81)<.016);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(710,pos);
    assert.ok(!match.visible);
    assert.ok(row.geometry.drawRange.count<summer);
    assert.ok(row.material.emissiveIntensity>.4);
    await local.prime(0,0,collider);
    assert.ok(!row.parent&&!scene.getObjectByName(name));
    assert.equal(local.deck(...landing),undefined);
    assert.ok(!match.parent&&!court.parent);
    assert.equal(local.deck(...centre),undefined);
  }
  displayHour=saved;
}

// Kowon. Turn away during loading and verify both return visits.
{
  const {x,z}=kowon,pos={x:23650.72622,z:-207929.21172};
  const name='KP Kowon shops',landing=[23636.43656,-207936.73734];
  const cart='KP Kowon vendor',yard='KP Kowon courtyard';
  const r=kowon.angle*Math.PI/180;
  const gate=[x-.4*Math.cos(r)+32.541*Math.sin(r),z-.4*Math.sin(r)-32.541*Math.cos(r)];
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(yard));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  assert.ok(!scene.getObjectByName(yard));
  const saved=displayHour;
  for(const hour of [11,13]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    const row=scene.getObjectByName(name);
    const server=scene.getObjectByName(cart),court=scene.getObjectByName(yard);
    local.vehicles.frame(322,pos);
    assert.ok(row&&server.visible&&court);
    assert.ok(Math.abs(local.deck(...gate)-kowon.y-.016)<.006);
    const summer=row.geometry.drawRange.count;
    assert.ok(Math.abs(local.deck(...landing)-4.791)<.016);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(912,pos);
    assert.ok(!server.visible);
    assert.ok(row.geometry.drawRange.count<summer);
    assert.ok(row.material.emissiveIntensity>.4);
    await local.prime(0,0,collider);
    assert.ok(!row.parent&&!scene.getObjectByName(name));
    assert.equal(local.deck(...landing),undefined);
    assert.ok(!server.parent&&!court.parent);
    assert.equal(local.deck(...gate),undefined);
  }
  displayHour=saved;
}

// Unhung. Turn away during loading and verify both return visits.
{
  const {x,z}=unhung,pos={x:-99369.25137,z:-198304.89632};
  const name='KP Unhung nursery',landing=[x,z];
  const stock='KP Unhung stock',actor='KP Unhung attendant';
  const r=unhung.angle*Math.PI/180;
  const path=[x+260*Math.cos(r)-40*Math.sin(r),z+260*Math.sin(r)+40*Math.cos(r)];
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(stock));
  const pending=local.prime(pos.x,pos.z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  assert.ok(!scene.getObjectByName(stock));
  const saved=displayHour;
  for(const hour of [11,13]){
    displayHour=hour;
    await local.prime(x,z,collider);
    assert.ok(scene.getObjectByName(name)&&!scene.getObjectByName(stock));
    await local.prime(pos.x,pos.z,collider);
    local.update(pos,new Map(),collider,()=>({k:'summer'}));
    const row=scene.getObjectByName(name);
    const yard=scene.getObjectByName(stock),worker=scene.getObjectByName(actor);
    local.vehicles.frame(3278,pos);
    assert.ok(row&&yard&&worker.visible);
    assert.ok(Math.abs(local.deck(...path)-55.939)<.009);
    const summer=row.geometry.drawRange.count;
    assert.ok(Math.abs(local.deck(...landing)-60.718)<.016);
    displayHour=22;
    local.update(pos,new Map(),collider,()=>({k:'bare'}));
    local.vehicles.frame(3916,pos);
    assert.ok(!worker.visible&&yard.geometry.drawRange.count<yard.geometry.index.count);
    assert.ok(row.geometry.drawRange.count<summer);
    assert.ok(row.material.emissiveIntensity>.4);
    await local.prime(0,0,collider);
    assert.ok(!row.parent&&!scene.getObjectByName(name));
    assert.equal(local.deck(...landing),undefined);
    assert.ok(!worker.parent&&!yard.parent);
    assert.equal(local.deck(...path),undefined);
  }
  displayHour=saved;
}

// Myongsasimni. Lighting presets may change the hall lights, but
// the entrance clock and the concourse board follow game time.
{
  const {x,z}=myongsasimni,pos={x:44641.52166,z:-175999.33438};
  const name='KP Myongsasimni concourse',game=globalThis.__game;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env;
  try{
    for(const start of [11,13]){
      displayHour=start;
      await local.prime(x,z,collider);
      const update=k=>local.update(pos,new Map(),collider,()=>({k}));
      update('summer');
      const row=scene.getObjectByName(name);
      assert.ok(row&&Math.abs(local.deck(x,z)-1.663)<.016);
      const g=row.geometry,attr=g.attributes;
      const full=g.drawRange.count;
      const light=row.material.emissiveIntensity;
      const version=[attr.position.version,attr.uv.version];
      game.env={pinnedTod:'night'};update('bare');
      assert.ok(g.drawRange.count<full&&row.material.emissiveIntensity>light);
      assert.deepEqual([attr.position.version,attr.uv.version],version);
      game.env={pinnedTod:'noon'};displayHour=19.25;
      update('summer');
      assert.equal(row.material.emissiveIntensity,light);
      assert.deepEqual([attr.position.version,attr.uv.version],version.map(v=>v+1));
      await local.prime(0,0,collider);
      assert.ok(!row.parent&&!scene.getObjectByName(name));
      assert.equal(local.deck(x,z),undefined);
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    displayHour=saved;
  }
}
// Songgok. The season affects fruit, workers and truck load.
// Time of day and wet weather affect the workers alone.
{
  const {x,z}=songgok,pos={x:-177197.10597,z:-94384.09938};
  const name='KP Songgok orchard',game=globalThis.__game;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const start of [9,15]){
      displayHour=start;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      function update(k){
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(280,pos);
      }
      update('autumn');
      const row=scene.getObjectByName(name),crew=scene.getObjectByName('KP Songgok sorters');
      assert.ok(row&&crew.visible);
      const g=row.geometry,uv=g.attributes.uv;
      const fall=uv.array.slice(),v=uv.version;
      assert.equal(g.drawRange.count,g.index.count);
      game.weather={mode:'rain'};update('autumn');
      assert.ok(!crew.visible&&g.drawRange.count===g.index.count);
      game.weather={mode:'clear'};update('spring');
      assert.ok(!crew.visible&&g.drawRange.count<g.index.count);
      assert.equal(uv.version,v+1);
      update('bare');update('autumn');
      assert.ok(crew.visible);
      assert.deepEqual(uv.array,fall);
      await local.prime(0,0,collider);
      assert.ok(!row.parent&&!crew.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}
// Sabong. Cross the range boundary while the module is in flight,
// then load both facades twice and check the seasonal cut.
{
  const {x,z}=sabong,pos={x:x+4,z:z+2};
  const name='KP Sabong',game=globalThis.__game;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const start of [9,15]){
      displayHour=start;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      function update(k){
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(280,pos);
      }
      update('autumn');
      const row=scene.getObjectByName(name),bike=scene.getObjectByName('KP Sabong cyclist');
      assert.ok(row&&bike.visible);
      const g=row.geometry,uv=g.attributes.uv;
      const fall=uv.array.slice(),v=uv.version;
      assert.equal(g.drawRange.count,g.index.count);
      game.weather={mode:'rain'};update('autumn');
      assert.ok(!bike.visible&&g.drawRange.count===g.index.count);
      game.weather={mode:'snow'};update('autumn');
      assert.ok(!bike.visible&&g.drawRange.count<g.index.count);
      game.weather={mode:'clear'};update('spring');
      assert.ok(bike.visible&&g.drawRange.count===g.index.count);
      assert.equal(uv.version,v+1);
      update('bare');update('autumn');
      assert.deepEqual(uv.array,fall);
      await local.prime(0,0,collider);
      assert.ok(!row.parent&&!bike.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}
// Munak. Schedule the moving joints only near the pasture.
// In rain the crop stays in the field and the roof mats disappear.
{
  const {x,z}=munak,pos={x:-58745.17852,z:-404328.3336};
  const name='KP Munak lane',game=globalThis.__game;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const start of [9,15]){
      displayHour=start;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      function update(k){
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(280,pos);
      }
      update('autumn');
      const row=scene.getObjectByName(name),crew=scene.getObjectByName('KP Munak pasture');
      assert.ok(row&&crew.visible);
      const g=row.geometry,uv=g.attributes.uv;
      const fall=uv.array.slice(),v=uv.version;
      assert.equal(g.drawRange.count,g.index.count);
      game.weather={mode:'rain'};update('autumn');
      assert.ok(!crew.visible&&g.drawRange.count<g.index.count);
      const standing=g.drawRange.count;
      game.weather={mode:'clear'};update('spring');
      assert.ok(crew.visible&&g.drawRange.count<standing);
      assert.ok(crew.geometry.drawRange.count<crew.geometry.index.count);
      assert.equal(uv.version,v+1);
      update('bare');assert.ok(!crew.visible);
      update('autumn');
      assert.ok(crew.visible);
      assert.deepEqual(uv.array,fall);
      await local.prime(0,0,collider);
      assert.ok(!row.parent&&!crew.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}
// A short visit and two returns to the Hwangju hives.
{
  const {x,z}=hwangju,name='KP Hwangju apiary';
  const start=boxes.length;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.equal(scene.getObjectByName(name),undefined);
  for(let i=0;i<2;i++){
    await local.prime(x,z,collider);
    const row=scene.getObjectByName(name);
    assert.ok(row?.isSkinnedMesh&&row.geometry.index.count>30000);
    assert.ok(boxes.length>=start+35);
    await local.prime(0,0,collider);
    assert.equal(row.parent,null);
    assert.equal(boxes.length,start);
  }
}

// Cancellation, separation of weather and season, two visits.
{
  const {x,z}=tongchon,pos={x:80552.41371,z:-153949.08438};
  const name='KP Tongchon lane',game=globalThis.__game;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const start of [9,15]){
      displayHour=start;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      function update(k){
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(280,pos);
      }
      update('autumn');
      const row=scene.getObjectByName(name),crew=scene.getObjectByName('KP Tongchon shoppers');
      assert.ok(row&&crew.visible);
      const g=row.geometry,color=g.attributes.color;
      const autumn=color.array.slice(),stamp=color.version;
      assert.equal(g.drawRange.count,g.index.count);
      game.weather={mode:'rain'};update('autumn');
      assert.ok(!crew.visible&&g.drawRange.count===g.index.count);
      game.weather={mode:'snow'};update('autumn');
      assert.ok(!crew.visible&&g.drawRange.count<g.index.count);
      const bare=g.drawRange.count;
      game.weather={mode:'clear'};update('spring');
      assert.ok(crew.visible&&g.drawRange.count===g.index.count);
      assert.notDeepEqual(color.array,autumn);
      assert.ok(color.version>stamp);
      update('bare');
      assert.ok(!crew.visible&&g.drawRange.count===bare);
      update('autumn');
      assert.ok(crew.visible);
      assert.deepEqual(color.array,autumn);
      await local.prime(0,0,collider);
      assert.ok(!row.parent&&!crew.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}
// Raksan. Cancel in flight, revisit and pack away the braids in wet weather.
{
  const {x,z}=raksan,pos={x:283160.25,z:-505647.7};
  const name='KP Raksan lane',game=globalThis.__game;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const weather=game.weather;
  try{
    for(let i=0;i<2;i++){
      await local.prime(x,z,collider);
      function update(k,mode='clear'){
        game.weather={mode};
        local.update(pos,new Map(),collider,()=>({k}));
      }
      update('autumn');
      const row=scene.getObjectByName(name),sea=scene.getObjectByName('KP Raksan shore');
      assert.ok(row&&sea);
      const g=row.geometry,h=sea.geometry,c=g.attributes.color;
      const fall=c.array.slice(),v=c.version;
      assert.equal(g.drawRange.count,g.index.count);
      update('autumn','rain');
      const wet=g.drawRange.count;
      assert.ok(wet<g.index.count&&h.drawRange.count===h.index.count);
      update('autumn','storm');
      assert.equal(g.drawRange.count,wet);
      update('autumn','snow');
      assert.ok(g.drawRange.count<wet&&h.drawRange.count<h.index.count);
      assert.equal(c.version,v);
      update('spring');
      assert.equal(g.drawRange.count,wet);
      assert.equal(c.version,v+1);
      update('autumn');
      assert.equal(g.drawRange.count,g.index.count);
      assert.deepEqual(c.array,fall);
      await local.prime(0,0,collider);
      assert.ok(!row.parent&&!sea.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(weather===undefined)delete game.weather;else game.weather=weather;
  }
}
// A short visit and two returns to the Pochon street.
{
  const {x,z}=pochon,name='KP Pochon courtyard';
  const start=boxes.length;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.equal(scene.getObjectByName(name),undefined);
  for(let i=0;i<2;i++){
    await local.prime(x,z,collider);
    const gate=scene.getObjectByName(name);
    assert.ok(gate?.isMesh&&gate.geometry.index.count>34000);
    assert.ok(boxes.length>=start+26);
    await local.prime(0,0,collider);
    assert.equal(gate.parent,null);
    assert.equal(boxes.length,start);
  }
}

// Songo-ri. Clear the mats in rain and remove all workers at night.
{
  const {x,z}=songo,pos={x:-128061.33604,z:-87973.812};
  const name='KP Songo yard',game=globalThis.__game;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const start of [9,15]){
      displayHour=start;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      function update(k){
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(280,pos);
      }
      update('autumn');
      const row=scene.getObjectByName(name),crew=scene.getObjectByName('KP Songo harvest');
      assert.ok(row&&crew.visible);
      const g=row.geometry,uv=g.attributes.color;
      const fall=uv.array.slice(),v=uv.version;
      assert.equal(g.drawRange.count,g.index.count);
      game.weather={mode:'rain'};update('autumn');
      assert.ok(!crew.visible&&g.drawRange.count<g.index.count);
      const standing=g.drawRange.count;
      game.weather={mode:'clear'};update('spring');
      assert.ok(!crew.visible&&g.drawRange.count===standing);
      assert.equal(uv.version,v+1);
      update('bare');assert.ok(!crew.visible&&g.drawRange.count<standing);
      update('autumn');
      assert.ok(crew.visible);
      assert.deepEqual(uv.array,fall);
      await local.prime(0,0,collider);
      assert.ok(!row.parent&&!crew.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}
// Jongju. Resume the rally after rain. Bare trees keep their branches.
{
  const {x,z}=jongju,pos={x:-156166.664,z:-235500.544};
  const name='KP Jongju gym courtyard',game=globalThis.__game;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const start of [9,15]){
      displayHour=start;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      function update(k){
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(280,pos);
      }
      update('autumn');
      const row=scene.getObjectByName(name),crew=scene.getObjectByName('KP Jongju badminton');
      assert.ok(row&&crew.visible);
      const g=row.geometry,uv=g.attributes.color;
      const fall=uv.array.slice(),v=uv.version;
      assert.equal(g.drawRange.count,g.index.count);
      game.weather={mode:'rain'};update('autumn');
      assert.ok(!crew.visible&&g.drawRange.count===g.index.count);
      const standing=g.drawRange.count;
      game.weather={mode:'clear'};update('spring');
      assert.ok(crew.visible&&g.drawRange.count===standing);
      assert.equal(uv.version,v+1);
      update('bare');assert.ok(!crew.visible&&g.drawRange.count<standing);
      update('autumn');
      assert.ok(crew.visible);
      assert.deepEqual(uv.array,fall);
      await local.prime(0,0,collider);
      assert.ok(!row.parent&&!crew.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}
// Changgwang. The customer leaves at dusk, when the two signs light up.
{
  const {x,z}=restaurantRow,pos={x:-109459.707,z:-160248.064};
  const name='KP Changgwang restaurants',game=globalThis.__game;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const h of [9,16]){
      displayHour=h;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      const update=k=>local.update(pos,new Map(),collider,()=>({k}));
      update('summer');
      const row=scene.getObjectByName(name),crew=scene.getObjectByName('KP Changgwang counter');
      const tubes=scene.getObjectByName('KP Changgwang tubes');
      assert.ok(row&&crew.visible&&!tubes.visible);
      const g=row.geometry,uv=g.attributes.color,active=g.drawRange.count;
      const green=uv.array.slice(),summer=crew.geometry.drawRange.count;
      assert.equal(active,g.index.count);
      game.weather={mode:'rain'};update('summer');
      assert.ok(!crew.visible&&!tubes.visible);
      game.weather={mode:'clear'};update('bare');
      assert.ok(crew.visible&&crew.geometry.drawRange.start===summer);
      assert.ok(g.drawRange.count<active);
      displayHour=21;update('winter');
      assert.ok(tubes.visible&&!crew.visible);
      displayHour=12;update('autumn');
      assert.ok(!tubes.visible&&crew.visible);
      assert.notDeepEqual(uv.array,green);
      update('summer');assert.deepEqual(uv.array,green);
      await local.prime(0,0,collider);
      assert.ok(!row.parent&&!crew.parent&&!tubes.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}

// Phungdok-ri. Late loads cannot leave steps or rails behind.
{
  const {x,z}=phungdok,pos={x:-95068.7985,z:-199597.0254};
  const name='KP Phungdok courts',game=globalThis.__game;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const hour of [10,15]){
      displayHour=hour;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      const update=k=>local.update(pos,new Map(),collider,()=>({k}));
      update('summer');
      const area=scene.getObjectByName(name),row=scene.getObjectByName('KP Phungdok cottages');
      assert.ok(area&&row?.count===15);
      const g=area.geometry,uv=g.attributes.color,green=uv.array.slice();
      const active=g.drawRange.count;
      update('autumn');
      assert.ok(g.drawRange.count>active);
      assert.notDeepEqual(uv.array,green);
      game.weather={mode:'rain'};update('autumn');
      const wet=g.drawRange.count;
      assert.ok(wet<active);
      game.weather={mode:'clear'};update('bare');
      assert.ok(g.drawRange.count<wet);
      displayHour=20;update('summer');
      assert.equal(g.drawRange.count,wet);
      assert.deepEqual(uv.array,green);
      game.env={pinnedTod:'noon'};update('summer');
      assert.equal(g.drawRange.count,active);
      await local.prime(0,0,collider);
      assert.ok(!row.parent&&!area.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}
// Approach the theatre twice, leave once while its street display loads.
{
  const hall=sites.ryanggangTheatre,game=globalThis.__game;
  const name='KP Hyesan theatre paving',company='KP Hyesan fan dance';
  const [x,z]=world(hall,-19.54,57),pos={x,z};
  const tread=()=>local.railPlatform(...world(hall,-19.54,51.34));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(company));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const start of [10,15]){
      displayHour=start;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      function update(k,h=start){
        displayHour=h;
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(380,pos);
      }
      update('summer');
      const step=scene.getObjectByName(name),dancers=scene.getObjectByName(company);
      assert.ok(step&&dancers.visible);
      assert.ok(Math.abs(tread()-hall.y-.109)<.001);
      for(const mode of ['snow','rain','storm','clear']){
        game.weather={mode};update('spring');
        assert.equal(dancers.visible,mode==='clear');
      }
      update('bare');
      assert.ok(!dancers.visible&&step.visible);
      for(const hour of [7.99,8,17.99,18]){
        update('autumn',hour);
        assert.equal(dancers.visible,hour>=8&&hour<18);
      }
      await local.prime(0,0,collider);
      assert.equal(tread(),undefined);
      assert.ok(!step.parent&&!dancers.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}

// Pegaebong. No floor in the cable span. The two station treads
// and the lift leave together, even after an interrupted approach.
{
  const {x,z,angle}=pegae,p={x,z},game=globalThis.__game;
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  const name='KP Pegaebong ski centre';
  const top='KP Pegaebong upper porches',people='KP Pegaebong downhill';
  const run=local.prime(x,z,collider);
  await local.prime(0,0,collider);await run;
  for(const key of [name,top,people])assert.ok(!scene.getObjectByName(key));
  const [xu,zu]=at(-797,0);
  const upper=local.prime(xu,zu,collider);
  await local.prime(0,0,collider);await upper;
  for(const key of [name,top,people])assert.ok(!scene.getObjectByName(key));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const offset of [0,-802.47]){
      const [px,pz]=at(offset,0);
      p.x=px;p.z=pz;
      displayHour=10;
      game.env=undefined;game.weather={mode:'clear',snowLine:()=>946};
      await local.prime(px,pz,collider);
      const hall=scene.getObjectByName(name),chairs=scene.getObjectByName('KP Pegaebong double chairs');
      const slope=scene.getObjectByName(people);
      assert.ok(hall&&chairs&&slope);
      assert.equal(!!scene.getObjectByName(top),offset<0);
      assert.ok(Math.abs(local.railPlatform(...at(0,-4.48))-1398.261)<.01);
      assert.ok(Math.abs(local.railPlatform(...at(-797,4.48))-1602.306)<.01);
      assert.equal(local.railPlatform(...at(-400,-3)),undefined);
      const g=chairs.geometry;
      let t=100;
      function update(k){
        local.update(p,new Map(),collider,()=>({k}));
        local.vehicles.frame(t+=223,p);
        assert.equal(slope.visible,g.drawRange.count===g.index.count);
        assert.equal(slope.count>0,slope.visible);
        return g.drawRange.count;
      }
      const empty=update('summer'),active=update('bare');
      assert.ok(active===g.index.count&&active>empty&&empty>0);
      const start=chairs.instanceMatrix.array.slice();
      assert.equal(update('bare'),active);
      assert.notDeepEqual(start,chairs.instanceMatrix.array);
      game.weather.mode='storm';
      assert.equal(update('bare'),empty);
      game.weather.mode='clear';game.env={pinnedTod:'night'};
      assert.equal(update('bare'),active);
      displayHour=17;game.env={pinnedTod:'noon'};
      assert.equal(update('bare'),empty);
      const stopped=chairs.instanceMatrix.array.slice();
      update('bare');assert.deepEqual(stopped,chairs.instanceMatrix.array);
      displayHour=12;game.weather.snowLine=()=>1724;
      assert.equal(update('bare'),empty);
      await local.prime(0,0,collider);
      assert.ok(!slope.parent&&!scene.getObjectByName(top));
      assert.ok(!hall.parent&&!chairs.parent&&!scene.getObjectByName(name));
      assert.equal(local.railPlatform(...at(0,-4.48)),undefined);
      assert.equal(local.railPlatform(...at(-797,4.48)),undefined);
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}

// Taechon. Leaving during the first request must also remove the
// indexed stair. Light follows the sky and leaves follow the season.
{
  const {x,z,angle}=taechon,pos={x:-130782.00631,z:-260790.7428};
  const r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const a=-177.13*Math.PI/180,offset=-2*39.99/7;
  const u=-17.68+offset*Math.cos(a)-.28*Math.sin(a);
  const v=15.30+offset*Math.sin(a)+.28*Math.cos(a);
  const floor=()=>local.railPlatform(x+c*u-s*v,z+s*u+c*v);
  const name='KP Taechon avenue',game=globalThis.__game;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  assert.equal(floor(),undefined);
  const saved=displayHour,env=game.env;
  try{
    for(const start of [8,21]){
      displayHour=start;
      game.env=undefined;
      await local.prime(x,z,collider);
      const mesh=scene.getObjectByName(name);
      assert.ok(mesh&&Math.abs(floor()-40.562)<.002);
      const g=mesh.geometry;
      const shader={uniforms:{},fragmentShader:'#include <emissivemap_fragment>'};
      mesh.material.onBeforeCompile(shader);
      function season(k){
        local.update(pos,new Map(),collider,()=>({k}));
        return g.drawRange.count;
      }
      const bare=season('bare'),spring=season('spring');
      const power=shader.uniforms.kpTownLight;
      assert.equal(power.value,start>=18?1:0);
      game.env={pinnedTod:'night'};
      assert.equal(season('summer'),g.index.count);
      assert.ok(power.value===1&&bare>0&&bare<spring&&spring<g.index.count);
      game.env={pinnedTod:'noon'};
      assert.equal(season('bare'),bare);
      assert.equal(power.value,0);
      await local.prime(0,0,collider);
      assert.ok(!mesh.parent&&!scene.getObjectByName(name));
      assert.equal(floor(),undefined);
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    displayHour=saved;
  }
}

// Cancellation, separation of weather and season, two visits.
{
  const {x,z}=sasum,pos={x:-53299.611006,z:-244795.656514};
  const name='KP Kumsong lakeside school',game=globalThis.__game;
  const a=sasum.angle*Math.PI/180;
  const floor=(u,v)=>local.railPlatform(x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const start of [9,15]){
      displayHour=start;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      function update(k){
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(280,pos);
      }
      update('autumn');
      assert.ok(Math.abs(floor(3.03,8.105)-sasum.y+.148)<.001);
      assert.ok(Math.abs(floor(8.275,20.387)-sasum.y+1.062)<.001);
      const row=scene.getObjectByName(name),crew=scene.getObjectByName('KP Kumsong playground');
      assert.ok(row&&crew.visible);
      const g=row.geometry,color=g.attributes.color;
      const autumn=color.array.slice(),stamp=color.version;
      assert.equal(g.drawRange.count,g.index.count);
      game.weather={mode:'rain'};update('autumn');
      assert.ok(!crew.visible&&g.drawRange.count===g.index.count);
      game.weather={mode:'snow'};update('autumn');
      assert.ok(!crew.visible&&g.drawRange.count<g.index.count);
      const bare=g.drawRange.count;
      game.weather={mode:'clear'};update('spring');
      assert.ok(crew.visible&&g.drawRange.count===g.index.count);
      assert.notDeepEqual(color.array,autumn);
      assert.ok(color.version>stamp);
      update('bare');
      assert.ok(!crew.visible&&g.drawRange.count===bare);
      update('autumn');
      assert.ok(crew.visible);
      assert.deepEqual(color.array,autumn);
      for(const h of [7.99,8,16.48,16.5,18]){
        displayHour=h;update('summer');
        assert.equal(crew.visible,h>=8&&h<16.5);
      }
      await local.prime(0,0,collider);
      assert.equal(floor(3.03,8.105),undefined);
      assert.equal(floor(8.275,20.387),undefined);
      assert.ok(!row.parent&&!crew.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}
// Cancellation, separation of weather and season, two visits.
{
  const {x,z}=changsonggak,pos={x:-155530.338722,z:-320026.077054};
  const name='KP Changsong restaurant court',game=globalThis.__game;
  const a=changsonggak.angle*Math.PI/180;
  const floor=(u,v)=>local.railPlatform(x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const start of [9,15]){
      displayHour=start;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      function update(k){
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(280,pos);
      }
      update('autumn');
      assert.ok(Math.abs(floor(0,11.824)-changsonggak.y-1.206)<.001);
      assert.ok(Math.abs(floor(0,15.664)-changsonggak.y-.446)<.001);
      const row=scene.getObjectByName(name),crew=scene.getObjectByName('KP bread counter');
      assert.ok(row&&crew.visible);
      const open=()=>crew.visible&&crew.geometry.drawRange.start>0;
      const g=row.geometry,color=g.attributes.color;
      const autumn=color.array.slice(),stamp=color.version;
      assert.equal(g.drawRange.count,g.index.count);
      game.weather={mode:'storm'};update('autumn');
      assert.ok(!open()&&g.drawRange.count===g.index.count);
      game.weather={mode:'snow'};update('autumn');
      assert.ok(!open()&&g.drawRange.count<g.index.count);
      const bare=g.drawRange.count;
      game.weather={mode:'clear'};update('spring');
      assert.ok(open()&&g.drawRange.count===g.index.count);
      assert.notDeepEqual(color.array,autumn);
      assert.ok(color.version>stamp);
      update('bare');
      assert.ok(!open()&&g.drawRange.count===bare);
      update('autumn');
      assert.ok(open());
      assert.deepEqual(color.array,autumn);
      for(const h of [7.99,8,16.99,17,18]){
        displayHour=h;update('summer');
        assert.equal(open(),h>=8&&h<17);
      }
      await local.prime(0,0,collider);
      assert.equal(floor(0,11.824),undefined);
      assert.equal(floor(0,15.664),undefined);
      assert.ok(!row.parent&&!crew.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}
// Cancellation, separation of weather and season, two visits.
{
  const {x,z}=kumyaLane,pos={x:21126.94338,z:-219858.59001};
  const name='KP Kumya maize lane',game=globalThis.__game;
  const a=kumyaLane.angle*Math.PI/180;
  const floor=(u,v)=>local.railPlatform(x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const start of [9,15]){
      displayHour=start;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      function update(k){
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(280,pos);
      }
      update('summer');
      const row=scene.getObjectByName(name),cart=scene.getObjectByName('KP Kumya oxcart');
      assert.ok(row&&cart.visible&&cart.material.opacity>.95);
      const g=row.geometry,total=g.index.count;
      assert.equal(g.drawRange.count,total);
      assert.ok(Number.isFinite(floor(-20.899,0)));
      assert.equal(floor(0,0),undefined);
      game.weather.mode='rain';update('summer');assert.ok(!cart.visible);
      game.weather.mode='clear';update('bare');
      assert.ok(!cart.visible&&g.drawRange.count>0&&g.drawRange.count<total);
      for(const h of [6.49,6.5,17.99,18]){
        displayHour=h;update('autumn');
        assert.equal(cart.visible,h>=6.5&&h<18);
        assert.equal(g.drawRange.count,total);
      }
      await local.prime(0,0,collider);
      assert.equal(floor(-20.899,0),undefined);
      assert.ok(!row.parent&&!cart.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}
// Cancellation, separation of weather and season, two visits.
{
  const {x,z}=sunchonLane,pos={x:-89552.593166,z:-207940.13805};
  const name='KP Ryonpho roofs',game=globalThis.__game;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const start of [9,15]){
      displayHour=start;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      function update(k){
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(280,pos);
      }
      update('summer');
      const row=scene.getObjectByName(name),court=scene.getObjectByName('KP Ryonpho courtyards');
      assert.ok(row&&court&&row.material===court.material);
      const g=court.geometry,total=g.index.count;
      assert.equal(g.drawRange.count,total);
      game.weather.mode='rain';update('summer');const bareLine=g.drawRange.count;
      assert.ok(bareLine>0&&bareLine<total);
      game.weather.mode='clear';update('bare');
      assert.ok(g.drawRange.count>0&&g.drawRange.count<bareLine);
      for(const h of [7.99,8,17.49,17.5]){
        displayHour=h;update('autumn');
        assert.equal(g.drawRange.count,h>=8&&h<17.5?total:bareLine);
      }
      await local.prime(0,0,collider);
      assert.ok(!row.parent&&!court.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}
// Check both visits and the change from winter to summer inside the hall.
{
  const {x,z}=rajinHall,pos={x:294404.11769,z:-519821.72786};
  const name='KP Rajin Market',game=globalThis.__game;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const start of [9,15]){
      displayHour=start;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      function update(k){
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(280,pos);
      }
      update('bare');
      const row=scene.getObjectByName(name);
      assert.ok(row);
      const g=row.geometry,total=g.index.count;
      assert.equal(g.drawRange.count,total);
      game.weather.mode='rain';update('summer');
      const staffed=g.drawRange.count;
      assert.ok(staffed>0&&staffed<total);
      for(const h of [7.99,8,17.99,18]){
        displayHour=h;update('summer');
        if(h>=8&&h<18)assert.equal(g.drawRange.count,staffed);
        else assert.ok(g.drawRange.count>0&&g.drawRange.count<staffed);
      }
      await local.prime(0,0,collider);
      assert.ok(!row.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}
// Cancellation, separation of weather and season, two visits.
{
  const {x,z}=chonsamLane,pos={x:44992.744217,z:-166539.898067};
  const name='KP Chonsam lane',game=globalThis.__game;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name));
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    for(const start of [9,15]){
      displayHour=start;
      game.env=undefined;game.weather={mode:'clear'};
      await local.prime(x,z,collider);
      function update(k){
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(280,pos);
      }
      update('autumn');
      const row=scene.getObjectByName(name);
      assert.ok(row);
      const g=row.geometry,total=g.index.count;
      assert.equal(g.drawRange.count,total);
      game.weather.mode='rain';update('autumn');const bareLine=g.drawRange.count;
      assert.ok(bareLine>0&&bareLine<total);
      game.weather.mode='snow';update('autumn');
      assert.equal(g.drawRange.count,bareLine);
      game.weather.mode='clear';update('bare');
      assert.ok(g.drawRange.count>0&&g.drawRange.count<bareLine);
      for(const h of [7.99,8,16.99,17]){
        displayHour=h;update('autumn');
        assert.equal(g.drawRange.count,h>=8&&h<17?total:bareLine);
      }
      await local.prime(0,0,collider);
      assert.ok(!row.parent&&!scene.getObjectByName(name));
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}
// Tanchon station. Unload while the apron module is in flight, then
// come back twice. The hall, plank crossing and stairs share one datum.
{
  const {x,z,angle,y}=tanchonStation,a=angle*Math.PI/180;
  const at=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)];
  const name='KP Tanchon platform',passenger='KP Tanchon passenger';
  assert.ok(!scene.getObjectByName(name));
  const first=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await first;
  assert.ok(!scene.getObjectByName(name)&&local.deck(x,z)==null);
  const saved=displayHour;
  for(const h of [9,14]){
    displayHour=h;
    await local.prime(x,z,collider);
    local.update({x,z},new Map(),collider,()=>({k:'summer'}));
    const hall=scene.getObjectByName(name),man=scene.getObjectByName(passenger);
    assert.ok(hall&&man?.visible);
    assert.ok(Math.abs(local.deck(...at(0,-5))-y-.492)<.001);
    assert.ok(Math.abs(local.deck(...at(-8.98,20))-y-.429)<.001);
    displayHour=22;
    local.update({x,z},new Map(),collider,()=>({k:'bare'}));
    assert.equal(man.visible,false);
    await local.prime(0,0,collider);
    assert.ok(!hall.parent&&!man.parent);
    assert.ok(local.deck(...at(-8.98,20))==null);
  }
  displayHour=saved;
}
// Extra angles must be usable as ordinary walking destinations. Check the
// complete camera arm, including obstructions in neighbouring street tiles.
for(const [title,name,lat,lon,bearing,pitch]of lookouts) {
  const p=Object.values(sites).find(s=>s.name===name);
  assert.ok(p && bearing>=0 && bearing<360 && Math.abs(pitch)<1,title);
  const [x,z]=xy(lat,lon),yaw=-bearing*Math.PI/180;
  const [a,b]=local.view(name,p.x,p.z);
  assert.ok(Math.hypot(x-a,z-b)>=5 && local.has(x,z),title);
  await local.prime(x,z,collider);
  local.update({x,z},new Map(),collider);
  const model=scene.getObjectByName(name);
  assert.ok(model?.parent.visible && model.visible,title);
  const y=local.deck(x,z)??await groundAt(x,z);
  const lanes=[],nearby=await streetBuildings(x,z,lanes);
  checkKerb(p,lanes,x,z,yaw,pitch);
  for(let i=0;i<=28;i++) {
    const back=i*.25*Math.cos(pitch);
    assert.ok(!nearby.push({x:x+back*Math.sin(yaw),z:z+back*Math.cos(yaw)},.34),title);
  }
  nearby.addExtra(boxes);
  assert.ok(Number.isFinite(y) && !nearby.push({x,z},.35,y+.5),title);
  assert.ok(!(nearby.roofAt(x,z,Infinity)>y+.5),title);
  await checkApproach(p,x,z,y,yaw,pitch);
}
assert.ok(hallPanels>=2,'April 25 House of Culture day and night panels');
assert.ok(palacePanels>=2,'Kumsusan day and night panels');
assert.ok(portPanels>=2,'Hamhung and Rajin station panels');
assert.ok(stationPanels>=2,'Jongju and Unjon station panels');
assert.ok(promenades>=604);
console.log(promenades,'anonymous paths and',footfalls,'footpath samples verified');
console.log(heritage.length,'heritage entrances,',samples,'platform samples and',streams.size,'model files verified');
local.update({x:0,z:0},new Map(),collider);
assert.equal(boxes.length,0);
const absent=[];
local.addPromenades(absent,sites.kumsusan.x,sites.kumsusan.z);
assert.equal(absent.length,0);
assert.equal(local.deck(...world(sites.mansu,0,28)),undefined);
assert.equal(scene.children.length,0);
assert.equal(collider.siteWalls,undefined);
assert.ok(scene.children.every(group=>!group.visible));
assert(!requests.includes('north/cars.bin'));
assert(!requests.includes('north/tram-cars.bin'));
const stops=JSON.parse(inflate('stops'));
verifyShelters(stops,atlas);
await verifyStopPads(stops,points=>streetSampler(w,manifest,points));
const [sx,sz]=stops[0].map(v=>v/100);
await local.prime(sx,sz,collider);
assert.ok(scene.getObjectByName('KP street shelter')?.count);
assert.equal(requests.filter(p=>p==='north/stops.bin').length,1);
assert.ok(paintedSlabs>0,'Haeju concrete texture missing');
// The stop renderer stays when the last passengers leave. Only an
// actual daylight approach should request the separate seated figures.
{
  const at={x:sx+2,z:sz+6},who='KP waiting passenger';
  const count=()=>requests.filter(p=>p==='north/stop-passengers.bin').length;
  const before=count();
  displayHour=22;
  local.update(at,new Map(),collider);
  assert.equal(count(),before);
  assert(!scene.getObjectByName(who));
  displayHour=12;
  for(let j=0;j<100&&!scene.getObjectByName(who);j++){
    local.update(at,new Map(),collider);
    await new Promise(done=>setTimeout(done,10));
  }
  assert(scene.getObjectByName(who)?.visible);
  assert.equal(count(),before+1);
  displayHour=22;
  local.update(at,new Map(),collider);
  assert(!scene.getObjectByName(who));
  assert(scene.getObjectByName('KP street shelter')?.count);
  displayHour=12;
}
local.update({x:0,z:0},new Map(),collider);
assert.equal(boxes.length,0);
assert.equal(scene.children.length,0);
// Cancel a visit to Hamhung and make sure the tread index has
// released the eight steps when returning to the south.
{
  const {x,z,y,angle}=sinhung,t=angle*Math.PI/180;
  const a=x-49.11*Math.sin(t),b=z+49.11*Math.cos(t);
  const label='KP Sinhung balcony and fountain';
  const first=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await first;
  assert.ok(!scene.getObjectByName(label));
  assert.equal(local.railPlatform(a,b),undefined);
  for(const visit of [1,2]){
    await local.prime(a,b,collider);
    const mesh=scene.getObjectByName(label);
    assert.ok(mesh);
    assert.ok(Math.abs(local.railPlatform(a,b)-y-.06)<.001);
    local.update({x:a,z:b},new Map(),collider,()=>({k:'summer'}));
    assert.equal(mesh.geometry.drawRange.count,mesh.geometry.index.count);
    const count=boxes.length;
    await local.prime(0,0,collider);
    assert.equal(local.railPlatform(a,b),undefined);
    assert.equal(mesh.parent,null);
    assert.ok(boxes.length<count);
  }
}
// The hotel has one sheltered stair, one car and two beds. Begin a
// load, turn back toward Seoul and return twice to the same landing.
{
  const {x,y,z,angle}=jangsusan,t=angle*Math.PI/180;
  const v=7.22,a=x-v*Math.sin(t),b=z+v*Math.cos(t);
  const name='KP Jangsusan entrance';
  assert.equal(local.railPlatform(a,b),undefined);
  assert.ok(!scene.getObjectByName(name));
  const first=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await first;
  assert.ok(!scene.getObjectByName(name));
  assert.equal(local.railPlatform(a,b),undefined);
  for(const visit of [1,2]){
    await local.prime(a,b,collider);
    const court=scene.getObjectByName(name);
    assert.ok(court);
    assert.equal(local.railPlatform(a,b),y);
    local.update({x:a,z:b},new Map(),collider,()=>({k:'summer'}));
    const {geometry:g}=court;
    assert.equal(g.drawRange.count,g.index.count);
    local.update({x:a,z:b},new Map(),collider,()=>({k:'bare'}));
    assert.ok(g.drawRange.count<g.index.count);
    await local.prime(0,0,collider);
    assert.equal(court.parent,null);
    assert.equal(local.railPlatform(a,b),undefined);
  }
}
const lines=JSON.parse(inflate('transit'));
assert.deepEqual(lines.map(l=>l.line),[1,2,3,0,0]);
assert.equal(lines.reduce((a,b)=>a+b.stops.length,0),102);
for (const row of lines) {
  const r=service(row);
  assert.deepEqual(row.path.slice(0,2),row.path.slice(-2),'loop must close');
  assert.ok(r.length>10000 && r.length<25000);
  for(let i=0;i<row.path.length-2;i+=2) {
    const segment=Math.hypot(row.path[i+2]-row.path[i],row.path[i+3]-row.path[i+1]);
    assert.ok(segment>0,'zero length link');
  }
  for (const mark of row.stops) {
    const p=mark/10,t=r.timeAt(p);
    assert.equal(r.opening(t-14),0,'stay closed while braking');
    assert.equal(r.opening(t-6),1,'open only during a dwell');
    assert.equal(r.opening(t-.2),0,'latch before departure');
    assert.equal(r.opening(t+1),0,'closed while moving');
    assert.ok(Math.abs(r.distance(t-6)-p)<.01,'tram dwells at the stop');
    assert.ok(Math.abs(r.distance(t+3)-p-3.96)<.03,'pull away without snapping');
  }
  for (let i=0;i<921;i++) {
    const d=r.length*(i+.3)/921;
    assert.ok(Math.abs(r.distance(r.timeAt(d))-d)<1e-5);
    assert.ok(r.xy(d).every(Number.isFinite));
  }
}
const run=service(lines[0]), station={x:-109435.53,z:-159653.7};
// Before, during and after dwell at a mapped stop, check the two folding
// designs and sliding pairs. Never deform geometry shared with another car.
{
  const bytes=inflate('tram-cars');
  const cars=unpackCars(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  const { decoder }=await import('../../public/app-ext/pyongyang.js');
  const { directory }=decoder(runtimeThree,cars);
  const sets=[['nose','middle','rear'],['swiftNose','swiftLink','swiftRear'],['cream'],['green']];
  for(const [line,keys] of sets.entries()){
    const yard=new THREE.Scene(),r=service(lines[line]);
    const set=streetcars({T:runtimeThree,scene:yard,lines:[lines[line]],cars,decode:decoder});
    const d=lines[line].stops[5]/10,[x,z]=r.xy(d-2),pos={x,z};
    set.rebuild([Array.from({length:151},(_,i)=>[...r.xy(d-150+i*2),12])],x,z);
    const departure=r.timeAt(d)-r.timeAt(r.nearest(x,z).arc-4);
    let elapsed=0;
    set.frame(0,pos,12);
    function sample(sec){
      const end=departure+sec;
      while(elapsed<end){
        elapsed=Math.min(end,elapsed+.15);
        set.frame(elapsed*1000,pos,12);
      }
      const list=yard.getObjectByName('KP streetcars').children.filter(m=>m.visible&&m.name.startsWith(lines[line].city));
      assert.equal(list.length,keys.length);
      return list.map(m=>m.geometry);
    }
    const closed=sample(-14),open=sample(-7);
    const versions=open.map(g=>g.attributes.position.version);
    const held=sample(-6);
    for(const [i,key] of keys.entries()){
      const entry=directory.get(key),arr=entry.motion,p=closed[i].attributes.position;
      const q=open[i].attributes.position;
      const leaves=line>=2?[4,4,4]:line===1?i===1?[2]:[2,2]:i===1?[4]:[4,3];
      assert.deepEqual(arr.map((v,k)=>((arr[k+1]?.start??p.count)-v.start)/6),leaves);
      assert.deepEqual(p.array.subarray(0,arr[0].start*3),q.array.subarray(0,arr[0].start*3));
      assert.equal(held[i],open[i]);assert(versions[i]>0);
      assert.equal(q.version,versions[i],'no uploads while held open');
      const ray=new THREE.Raycaster(),mesh=new THREE.Mesh(open[i],new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
      for(let k=0;k<arr.length;k++){
        const start=arr[k].start,end=arr[k+1]?.start??p.count;
        const left=p.getX(start),right=p.getX(end-2);
        for(const h of [.89,1.63,2.26]){
          ray.set(new THREE.Vector3((left+right)*.5,h,2),new THREE.Vector3(0,0,-1));
          const hit=ray.intersectObject(mesh,false)[0];
          assert.ok(hit&&hit.point.z<.8,'Strip crosses the open door on '+key);
        }
        for(let j=start;j<end;j++){
          const x=q.getX(j);
          if(leaves[k]===2){
            assert(x<left+.04||x>right-.04);
            assert(q.getZ(j)>p.getZ(j));
          }else{
            assert(Math.min(Math.abs(x-left),Math.abs(x-right))<.12);
            assert(q.getZ(j)>.8&&q.getZ(j)<=p.getZ(j));
          }
        }
      }
      mesh.material.dispose();
      assert.equal(p.version,0);
    }
    motion.matches=true;
    sample(-5).forEach((g,i)=>assert.equal(g,closed[i],'doors shut with reduced motion'));
    motion.matches=false;
    sample(-4).forEach((g,i)=>assert.equal(g,open[i],'reuse moving leaves'));
    sample(-.2).forEach((g,i)=>assert.equal(g,closed[i],'original on departure'));
    if(line===3){
      let disposed=0;
      open[0].addEventListener('dispose',()=>disposed++);
      set.rebuild([],0,0);
      assert.equal(disposed,1);
    }
    set.dispose();assert.equal(yard.children.length,0);
  }
  // Near the terminal curve, the front bogie and each of the two shared
  // hinges should sit on the drawn rail centre, including on a gradient.
  const yard=new THREE.Scene(),set=streetcars({T:runtimeThree,scene:yard,lines:[lines[0]],cars,decode:decoder});
  const [x,z]=run.xy(122),p={x,z},d=run.nearest(x,z).arc-4;
  set.rebuild([Array.from({length:321},(_,i)=>[...run.xy(i*.75),11+i*.003])],x,z);
  set.frame(0,p,12);
  const visible=yard.getObjectByName('KP streetcars').children.filter(o=>o.visible&&o.name.startsWith('평양시'));
  assert.equal(visible.length,3);
  const pivot=(i,x)=>visible[i].localToWorld(new THREE.Vector3(x,0,0));
  for(const [i,lo,hi] of [[0,-5.05,1.48],[1,-5.05,5.05],[2,-1.48,5.05]]){
    for(const crank of [lo,hi]){
      const [u,v]=run.xy(d-i*10.1+crank),q=pivot(i,crank);
      assert(Math.hypot(q.x-u,q.z-v)<.001,'bogie missed the curve');
    }
    if(i)assert(pivot(i,hi).distanceTo(pivot(i-1,-5.05))<.001,'gap at the hinge');
  }
  set.dispose();
  // The public track tile is a simplified chord. Test a 26 cm lateral
  // difference like the one at a stop on line 2. Service distance stays
  // on the OSM route but the three bodies ride the drawn rail centre.
  const straight={city:'평양시',line:2,path:[0,0,1000,0,1000,1000,0,1000,0,0],stops:[0,2000]};
  const placed=streetcars({T:runtimeThree,scene:yard,lines:[straight],cars,decode:decoder});
  placed.rebuild([[[0,.26,12],[100,.26,13]]],61,0);
  placed.frame(0,{x:61,z:0},12);
  const joined=yard.getObjectByName('KP streetcars').children.filter(o=>o.visible&&o.name.startsWith('평양시'));
  assert.equal(joined.length,3);
  for(const [i,lo,hi]of [[0,-4.98,1.36],[1,-3.13,3.13],[2,-1.36,4.98]]){
    for(const axle of [lo,hi]){
      const q=joined[i].localToWorld(new THREE.Vector3(axle,0,0));
      assert.ok(Math.abs(q.z-.26)<1e-6 && Math.abs(q.y-12.47-q.x*.01)<1e-6,'tram missed its rails');
    }
  }
  placed.dispose();
}
// A long way can begin far from the stop. The solid rails should still
// meet the wheels when the middle crosses raised paving. Ignore the
// viaduct above the track, retain bridge elevations and skip far probes.
{
  const row=[[-2833,0,8.69,0],[-16,0,8.69,0],[-8,0,8.69,0],[0,0,8.69,0],
    [8,0,8.69,0],[16,0,8.69,0],[23,0,15,1],[30,0,15,1]];
  let queries=0;
  local.tramGrade(row,0,0,220,{roadAt(x,z,top){
    queries++;
    return Math.max(-Infinity,...[15,x===0?9.24:9.09].filter(y=>y<top));
  }});
  assert.equal(queries,5);
  assert.deepEqual(row.map(s=>s[8]),[0,2,2,2,2,2,1,1]);
  for(const i of [2,3,4])assert.ok(Math.abs(row[i][2]+.47-9.28)<1e-6);
  for(const i of [0,1,5])assert.equal(row[i][2],8.69);
  assert.deepEqual(row.slice(-2).map(s=>s[2]),[15,15]);
  const field=[[10,0,8.69,0]];
  local.tramGrade(field,0,0,220);
  assert.equal(field[0][8],1);
  assert.equal(field[0][2],8.69);
}
// Both ground links meet the elevated line at the same height,
// even when the track writer happens to reverse a way.
{
  const west=[242345.5,-462720.3],east=[242482.3,-462662.8];
  const dx=east[0]-west[0],dz=east[1]-west[1],len=Math.hypot(dx,dz);
  function grade(start,end,deck,reverse){
    const path=Array.from({length:73},(_,j)=>{
      const arc=Math.abs(end-start)*j/72,t=(reverse?end-arc:start+arc)/len;
      return [west[0]+t*dx,west[1]+t*dz,deck?13.21:6.68,deck?1:0,arc];
    });
    local.tramGrade(path,...west,420);
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      assert(Math.abs(a[2]-b[2])<.056*(b[4]-a[4]));
    }
    return reverse?path.reverse():path;
  }
  for(const back of [false,true]){
    const before=grade(-140,0,false,back);
    const span=grade(0,len,true,!back),after=grade(len,len+140,false,back);
    assert.ok(Math.abs(before.at(-1)[2]-span[0][2])<1e-6);
    assert.ok(Math.abs(after[0][2]-span.at(-1)[2])<1e-6);
    assert.equal(before[0][2],6.68);
    assert.equal(after.at(-1)[2],6.68);
    assert(Math.max(...span.map(s=>s[2]))>13);
  }
}
// Three independent articulated sections stay on the rail when the terrain
// changes. An obsolete async response must not bring back a hidden fleet.
const {miss,arc}=run.nearest(station.x,station.z);
assert.ok(miss<40);
const sampleTrack=Array.from({length:171},(_,k)=>[...run.xy(arc-142+k*2),12+k*.005,0,k*2]);
const args=[[sampleTrack],station.x,station.z];
const preparing=local.tramTracks(...args);
local.tramTracks([],0,0);
await preparing;
assert.equal(requests.filter(p=>p==='north/tram-cars.bin').length,1);
assert(!requests.includes('north/cars.bin'));
local.vehicles.frame(0,station);
const fleet=scene.getObjectByName('KP streetcars');
assert.equal(fleet.children.length,0);
local.tramTracks(...args);
local.vehicles.frame(10,station);
const parts=fleet.children.filter(m=>m.visible && m.name.startsWith('평양시'));
assert.equal(parts.length,3);
const before=parts[0].position.clone();
for(let k=1;k<=100;k++)local.vehicles.frame(10+k*20,station);
assert.ok(before.distanceTo(parts[0].position)>10);
for(const mesh of parts)assert.ok(mesh.position.y>12 && mesh.position.y<14);
local.tramTracks([],0,0);
assert.ok(!fleet.children.some(m=>m.visible));
{
  const pyongyang=JSON.parse(inflate('trolley')),hamhung=JSON.parse(inflate('hamhung-trolley'));
  assert.equal(pyongyang.city,'평양시');
  assert.equal(hamhung.city,'함흥시');
  await verifyTrolley(local,scene,collider,pyongyang,requests);
  await verifyTrolley(local,scene,collider,hamhung,requests,async (i,j)=>
    decodeChunk((await w.buildChunk(i,j)).raw).roads);
  await verifyTrolleySwitch(local,scene,collider,pyongyang,hamhung);
}
// A departure during the initial import and two visits. The ticket
// hall and canopy are in a worker tile. Steps and the traveller join
// them only on approach, including their floor and contacts.
{
  const {x,y,z,angle}=sinanju,a=angle*Math.PI/180;
  const step=[x-Math.sin(a)*5.06,z+Math.cos(a)*5.06];
  const name='KP Sinanju square',passenger='KP Sinanju traveller';
  assert.ok(!scene.getObjectByName(name));
  const first=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await first;
  assert.ok(!scene.getObjectByName(name));
  assert.ok(local.deck(...step)==null);
  const saved=displayHour;
  for(const visit of [1,2]){
    displayHour=13;
    await local.prime(x,z,collider);
    local.update({x,z},new Map(),collider,()=>({k:'summer'}));
    const square=scene.getObjectByName(name),man=scene.getObjectByName(passenger);
    assert.ok(square&&man.visible);
    assert.ok(Math.abs(local.deck(...step)-(y+.68))<.001);
    assert.equal(square.material.emissiveIntensity,0);
    displayHour=21;
    local.update({x,z},new Map(),collider,()=>({k:'bare'}));
    assert.ok(square.material.emissiveIntensity>1&&!man.visible);
    await local.prime(0,0,collider);
    assert.equal(square.parent,null);
    assert.equal(man.parent,null);
    assert.ok(local.deck(...step)==null);
  }
  displayHour=saved;
}
// Seomun stop. Use the rendered sidewalk and a live vehicle route.
{
  const p=sites.hamhungCorner,x=p.x-57.226,z=p.z-49.072;
  const a=149.204*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const at=(u,v)=>({x:x+u*c-v*s,z:z+u*s+v*c});
  const apron=await streetSampler(w,manifest,[[x,z]],local);
  const sidewalkAt=(x,z)=>apron.collider.sidewalkAt(x,z);
  const kerb={...collider,sidewalkAt},name='KP Seomun florist';
  const start=requests.length;
  await local.prime(x,z,kerb);
  function view(u,v){local.update(at(u,v),new Map(),kerb);}
  const visible=()=>scene.getObjectByName(name)?.visible;
  displayHour=22;
  view(4,0);
  assert(!visible() && !requests.slice(start).includes('north/seomun-flowers.bin'));
  displayHour=12;
  for(let i=0;i<90 && !visible();i++){
    view(4,0);
    await new Promise(done=>setTimeout(done,10));
  }
  assert(visible() && requests.slice(start).includes('north/seomun-flowers.bin'));
  const mesh=scene.getObjectByName(name),h=mesh.position.y;
  assert.equal(h,sidewalkAt(x,z));
  const obstacles=on=>{
    const test=new ChunkCollider();
    test.addExtra(boxes);
    for(const [u,v] of [[0,.28],[1.1,.22],[.03,-.27],[-.435,-.368]])
      assert.equal(!!test.push(at(u,v),.165,h+.8),on);
    for(const v of [-1.45,1.22,3.62])for(let i=-27;i<=27;i++)
      assert(!test.push(at(i*.1,v),.32,h+.59),'Blocked kerb or cycleway');
  };
  obstacles(true);
  for(let i=-20;i<=28;i++)for(let j=-11;j<=13;j++){
    const pt=at(i/20,j/20);
    assert(Math.abs(sidewalkAt(pt.x,pt.z)-h)<.045,'Seomun table off the footway');
  }
  displayHour=22;
  view(4,0);
  assert(!visible());
  obstacles(false);
  displayHour=12;
  view(.1,0);
  assert(!visible(),'Table appeared around the player');
  view(4,0);
  assert(visible());
  obstacles(true);
  view(90,0);
  assert.equal(mesh.parent,null);
  obstacles(false);
  await local.prime(0,0,collider);
  console.log('Seomun flower table, 1225 sidewalk samples and both clear paths');
}
// Sariwon. Keep only the nearest lines in dry autumn weather and
// discard a late module after crossing to a different chunk.
{
  const x=-107855,z=-104582;
  const key=Math.floor(x/500)+','+Math.floor(z/500),game=globalThis.__game;
  const rows=[{x0:x-5,z0:z-5,x1:x+5,z1:z+5,top:23}];
  rows.cornRails=Array.from({length:7},(_,i)=>({
    x:x+6*i,y:21.56,z,nx:.3,nz:Math.sqrt(.91),width:2.11,seed:3320312917+i,
  }));
  const near=()=>scene.getObjectByName('KP maize under the eaves');
  const view=(dx,k='autumn',y=20)=>local.update({x:x+dx,z,y},new Map(),collider,()=>({k}));
  const module=await import('../../public/app-ext/north-corn-strings.js');
  const release=async()=>{
    assert.ok(pendingCorn);
    pendingCorn(module);
    pendingCorn=null;
    await new Promise(resolve=>setImmediate(resolve));
  };
  const weather=game.weather,mobile=game.mobile,previous=collider.byChunk;
  try{
    collider.byChunk=new Map([[key,rows]]);
    game.weather={mode:'clear'};
    game.mobile={lowSpecActive:false};
    view(-20,'bare');view(0,'summer');view(20,'spring');
    assert.ok(!near()&&!pendingCorn);
    view(0);
    view(152);
    await release();
    assert(!near());
    view(0);
    await release();
    const mesh=near(),m=mesh.material,g=mesh.geometry;
    assert.equal(mesh.count,5);
    assert.ok(g.index.count/3<2400&&g.attributes.position.array.every(Number.isFinite));
    const matrix=new THREE.Matrix4(),anchor=new THREE.Vector3();
    mesh.getMatrixAt(0,matrix);
    anchor.setFromMatrixPosition(matrix).add(mesh.position);
    assert.ok(anchor.distanceTo(new THREE.Vector3(x,21.56,z))<.001);
    const resources=[mesh,m,m.map,g],disposed=new Set();
    for(const r of resources)r.addEventListener('dispose',()=>disposed.add(r));
    game.mobile.lowSpecActive=true;
    view(18);
    assert.equal(near(),mesh);
    assert.equal(mesh.count,2);
    game.weather.mode='rain';
    view(0);
    assert.ok(!near()&&disposed.size===4);
    game.weather.mode='snow';view(20);
    game.weather.mode='storm';view(0);
    assert.ok(!pendingCorn);
    game.weather.mode='clear';view(18);
    await release();
    assert.equal(near().count,2);
    view(0,'autumn',160);
    assert(!near());
    collider.byChunk.clear();
    view(24);
    assert(!pendingCorn);
  }finally{
    if(previous===undefined)delete collider.byChunk;else collider.byChunk=previous;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    if(mobile===undefined)delete game.mobile;else game.mobile=mobile;
  }
}
// A delayed film request must not draw in a different tile. Repeat with
// an active sheet at Chongsan-ri, then climb above the visible radius.
{
  const [x,z]=xy(38.926913,125.50668), key=Math.floor(x/500)+','+Math.floor(z/500);
  const row={x0:x-12,x1:x+12,z0:z-4,z1:z+4,top:10,ridge:[x-12,z,x+12,z,2,4,0,true]};
  const rows=[row];
  rows.covers=[{index:0,panels:[4],points:new Float32Array([
    x-12,8,z-4,x+12,8,z-4,x+12,10,z,x-12,10,z,
  ])}];
  const near=()=>scene.getObjectByName('KP greenhouse bindings');
  const view=(dx,y)=>local.update({x:x+dx,z,y},new Map(),collider);
  assert(!pendingFilm);
  collider.byChunk=new Map([[key,rows]]);
  view(0,7);
  assert(pendingFilm);
  view(24,300);
  const module=await import('../../public/app-ext/north-film.js');
  pendingFilm(module);
  await new Promise(resolve=>setImmediate(resolve));
  assert(!near());
  pendingFilm=null;
  view(0,7);
  assert(pendingFilm);
  pendingFilm(module);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(near().geometry.index.count,6);
  view(24,300);
  assert(!near());
  delete collider.byChunk;
}
// A real field road north of Hamhung. The model must not attach
// from a late import once the camera is in Pyongyang or airborne.
{
  const x=46258,z=-270254,key='92,-541',game=globalThis.__game;
  const before={...game};
  const lane={c:3,w:7,pts:[[x-115,z],[x+115,z]]};
  const near=new Map([[key,{lod:'near',rs:[lane]}]]);
  const posts=()=>scene.getObjectByName('KP field markers');
  const bloom=()=>scene.getObjectByName('KP roadside cosmos');
  let ready=false,crop=11;
  const live=new Set();
  const fieldCollider={...collider,roadReady:()=>ready,kindAt:()=>0,hits:()=>false,
    addExtra(rows){for(const b of rows)live.add(b);},
    removeExtra(rows){for(const b of rows)assert.ok(live.delete(b));},
  };
  const view=(a,b,loaded=near,k='autumn',y=39.2)=>{
    local.update({x:a,z:b,y},loaded,fieldCollider,()=>({k}));
  };
  try{
    Object.assign(game,{coverAt:()=>crop,heightAt:()=>39.2,weather:{mode:'clear'},mobile:{}});
    view(x,z);
    assert.ok(!pendingEdge);
    ready=true;crop=3;
    view(x-18,z);
    crop=11;view(x,z,new Map());
    view(x+18,z,near,'summer',105);
    view(x,z,new Map([[key,{lod:'far',rs:[lane]}]]));
    assert.ok(!pendingEdge);
    view(x-18,z);
    assert.equal(typeof pendingEdge,'function');
    const module=await import('../../public/app-ext/north-field-edges.js');
    pendingEdge(module);pendingEdge=null;
    await new Promise(resolve=>setImmediate(resolve));
    view(...xy(39.02,125.75));
    assert.ok(!posts()&&!bloom()&&!live.size);
    view(x,z);
    assert.ok(posts()?.count>=8&&posts().count===live.size);
    assert.ok(bloom().count>18);
    game.mobile.lowSpecActive=true;
    view(x-18,z);
    assert.ok(bloom().count>0&&bloom().count<=18);
    view(x,z,near,'bare');
    assert.ok(!bloom().visible&&live.size===posts().count);
    game.weather.mode='snow';
    view(x-18,z);
    assert.ok(!bloom().visible);
    view(x,z,new Map());
    assert.ok(!bloom()&&!posts()&&!live.size);
    game.weather.mode='clear';
    view(x+18,z);
    assert.ok(live.size&&!pendingEdge);
    view(x,z,near,'summer',86);
    assert.ok(!posts()&&!bloom()&&!live.size);
  }finally{
    for(const attr of ['coverAt','heightAt','weather','mobile']){
      if(attr in before)game[attr]=before[attr];else delete game[attr];
    }
  }
}

// Interrupt the approach, then verify open bays and the daily
// routine twice before leaving the two streets.
{
  const {x,z,y,angle}=eojeok,a=angle*Math.PI/180;
  const at=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)];
  const name='KP Eojeok apartments',worker='KP Eojeok bicycle pump';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&local.deck(...at(25,-18))==null);
  const saved=displayHour;
  for(const hour of [10,15]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update({x,z},new Map(),collider,()=>({k:'summer'}));
    const flats=scene.getObjectByName(name),rider=scene.getObjectByName(worker);
    assert.ok(flats&&rider?.visible);
    assert.ok(Math.abs(local.deck(...at(25.22,-18.26))-y-.122)<.001);
    assert.ok(Math.abs(local.deck(...at(16.088,-8.98))-y-.931)<.002);
    assert.ok(Math.abs(local.deck(...at(-174.14,55.89))-y-.122)<.001);
    displayHour=21;
    local.update({x,z},new Map(),collider,()=>({k:'bare'}));
    assert.equal(rider.visible,false);
    assert.ok(flats.geometry.drawRange.count<flats.geometry.index.count);
    await local.prime(0,0,collider);
    assert.ok(!flats.parent&&!rider.parent);
    assert.equal(scene.getObjectByName(name),undefined);
    assert.ok(local.deck(...at(25,-18))==null);
  }
  displayHour=saved;
}

// The shed and harvest belong to the canal visit only. Confirm that
// the three aprons also leave the walkable surface index on departure.
{
  const {x,z,angle}=sindo,name='KP Sindo reeds',r=angle*Math.PI/180;
  const u=-3.58,v=5.34;
  const px=x+Math.cos(r)*u-Math.sin(r)*v,pz=z+Math.sin(r)*u+Math.cos(r)*v;
  const before=local.deck(px,pz);
  assert.ok(!scene.getObjectByName(name));
  const first=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await first;
  assert.ok(!scene.getObjectByName(name));
  assert.equal(local.deck(px,pz),before);
  for(const visit of [1,2]){
    await local.prime(x,z,collider);
    const field=scene.getObjectByName(name);
    assert.ok(field&&Number.isFinite(local.deck(px,pz)));
    local.update({x,z},new Map(),collider,()=>({k:'bare'}));
    assert.equal(field.geometry.drawRange.start,0);
    local.update({x,z},new Map(),collider,()=>({k:'summer'}));
    assert.ok(field.geometry.drawRange.start>0);
    await local.prime(0,0,collider);
    assert.equal(field.parent,null);
    assert.equal(local.deck(px,pz),before);
  }
}
// Approach from the field and leave while the first tile is loading.
// Re-enter, then check both batches have left the southern scene.
{
  const {x,z}=taechong,names=['KP Taechong houses','KP Taechong courtyards'];
  const first=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await first;
  for(const key of names)assert.ok(!scene.getObjectByName(key));
  for(const visit of [1,2]){
    await local.prime(x,z,collider);
    local.update({x,z},new Map(),collider,()=>({k:'summer'}));
    const [far,near]=names.map(k=>scene.getObjectByName(k));
    assert.equal(far.count+near.count,79);
    assert.ok(near.visible&&near.count<=12);
    const occupied=boxes.length;
    await local.prime(0,0,collider);
    assert.ok(boxes.length<occupied);
    assert.equal(far.parent,null);
    assert.equal(near.parent,null);
  }
}

// Reuse the actual railway renderer, KP page, station deck, crossing
// controller and optional fleet. A raised kerb once lifted the entire
// train when the shoulder samples landed on the platform.
{
  assert(!requests.includes('north/rail-lines.bin'));
  assert(!requests.includes('north/rail-cars.bin'));
  const {createRailways}=await import('../../public/props-ext/railways.js');
  const p=sites.station,[x,z]=world(p,-52,0);
  await local.prime(x,z,collider);
  const arrivals=()=>scene.children.filter(o=>o.name==='KP platform passenger');
  const visits=()=>requests.filter(v=>v==='north/stop-passengers.bin').length;
  const initial=visits();
  local.update(p,new Map(),collider);
  assert.equal(visits(),initial);
  displayHour=22;
  local.update({x,z},new Map(),collider);
  assert.equal(visits(),initial);
  displayHour=12;
  for(let j=0;j<75&&!arrivals().length;j++){
    local.update({x,z},new Map(),collider);
    await new Promise(done=>setTimeout(done,8));
  }
  assert.equal(visits(),initial+1);
  assert.equal(arrivals().length,8);
  for(const {position:q} of arrivals())assert.equal(q.y,local.deck(q.x,q.z));
  displayHour=22;
  local.update({x,z},new Map(),collider);
  assert.equal(arrivals().length,0);
  displayHour=12;
  local.update({x,z},new Map(),collider);
  const platform=local.deck(x,z);
  assert.ok(Math.abs(platform-p.y-1.028)<.004);
  const oldWindow=globalThis.window,oldFrame=globalThis.requestAnimationFrame,oldCancel=globalThis.cancelAnimationFrame;
  globalThis.window=globalThis;
  globalThis.requestAnimationFrame=()=>0;
  globalThis.cancelAnimationFrame=()=>{};
  const current=globalThis.__game.streamer;
  globalThis.__game.streamer={korea:{north:local}};
  const rail=createRailways({THREE},scene,(a,b)=>local.deck(a,b)??p.y);
  const vehicle=key=>scene.getObjectByName('KP regional trains')?.children.find(o=>o.name===key+' near'&&o.visible);
  try{
    for(let k=0;k<450&&!vehicle('coach');k++){
      rail.update(x,z);
      rail.trains?.tick(0);
      if(!vehicle('coach'))await new Promise(resolve=>setTimeout(resolve,8));
    }
    assert.equal(requests.filter(q=>q==='north/rail-cars.bin').length,1);
    assert.equal(vehicle('coach')?.count,4);
    assert.equal(vehicle('electric')?.count,1);
    const tr=rail.trains,matrix=new THREE.Matrix4();
    assert.equal(tr.runs.length,0,'A northern line entered the southern train pool');
    for(const [key,n] of [['six',2],['four',8]]){
      const trucks=vehicle(key);
      assert.equal(trucks.count,n);
      for(let i=0;i<n;i++){
        trucks.getMatrixAt(i,matrix);
        const [a,y,b]=matrix.elements.slice(12,15),bed=rail.trackNear(a,b,1.4);
        assert.ok(bed && Math.abs(bed[2]+.47-y)<.018);
        assert.ok(platform-y>.29 && platform-y<.33);
      }
    }
    // The existing crossing controller must see the local consist.
    vehicle('electric').getMatrixAt(0,matrix);
    const [a,y,b]=matrix.elements.slice(12,15);
    tr.setCrossings([{x:a,z:b,p:[[a,y,b]],posts:[]}]);
    tr.tick(.1);
    assert.equal(tr.shut().length,1);
    for(let i=0;i<1500&&!vehicle('gondola');i++)tr.tick(.1);
    assert.ok(vehicle('gondola'));
    assert.equal(tr.mesh.count,0);
    tr.setTracks([],[]);
    assert.equal(scene.getObjectByName('KP regional trains').visible,false);
    // A late fleet promise cannot replace the empty track set.
    tr.setTracks([],[],Promise.resolve(()=>assert.fail('Late rail attachment')));
    tr.setTracks([],[]);
    await Promise.resolve();
  }finally{
    rail.dispose();
    globalThis.window=oldWindow;
    globalThis.requestAnimationFrame=oldFrame;
    globalThis.cancelAnimationFrame=oldCancel;
    globalThis.__game.streamer=current;
  }
}
// Leave the basin during loading. Check the dry surface, open water,
// tied boats and walls on each return. Walking away must close both meshes.
{
  const {x,z,angle}=phungo,t=angle*Math.PI/180;
  const a=x+3*Math.cos(t)-118*Math.sin(t),b=z+3*Math.sin(t)+118*Math.cos(t);
  const label='KP Sinpho breakwaters';
  const first=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await first;
  assert.ok(!scene.getObjectByName(label));
  assert.equal(local.railPlatform(a,b),undefined);
  for(const visit of [1,2]){
    await local.prime(a,b,collider);
    const mesh=scene.getObjectByName(label);
    assert.ok(mesh);
    assert.equal(local.railPlatform(a,b),2.048);
    assert.equal(local.railPlatform(a+25*Math.cos(t),b+25*Math.sin(t)),undefined);
    local.update({x:a,z:b},new Map(),collider,()=>({k:'summer'}));
    assert.equal(mesh.children[0].count,20);
    const count=boxes.length;
    await local.prime(0,0,collider);
    assert.equal(local.railPlatform(a,b),undefined);
    assert.equal(mesh.parent,null);assert.equal(mesh.children.length,0);
    assert.ok(boxes.length<count);
  }
}
// Pyongsong. Interrupt an approach, then return to the coach yard twice.
{
  const {x,z}=coachYard;
  const pos={x:-98101.12131,z:-186450.12044},game=globalThis.__game;
  const name='KP Pyongsong coaches',actors='KP Pyongsong travellers';
  function empty(){
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(actors));
  }
  empty();
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;empty();
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    displayHour=12;game.env=undefined;game.weather={mode:'clear'};
    for(let i=0;i<2;i++){
      await local.prime(x,z,collider);
      const m=scene.getObjectByName(name),p=scene.getObjectByName(actors);
      const visit=k=>{
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(18601,pos);
      };
      visit('autumn');
      assert.ok(m&&p&&p.visible);
      displayHour=18;visit('autumn');assert.ok(!p.visible);
      game.env={pinnedTod:'noon'};visit('autumn');assert.ok(p.visible);
      displayHour=12;game.env={pinnedTod:'night'};visit('autumn');assert.ok(!p.visible);
      game.env=undefined;visit('autumn');assert.ok(p.visible);
      assert.equal(m.geometry.drawRange.count,m.geometry.index.count);
      visit('bare');
      assert.ok(p.visible&&m.geometry.drawRange.count<m.geometry.index.count);
      await local.prime(0,0,collider);
      empty();assert.ok(!m.parent&&!p.parent);
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}

// Jongphyong. Cancel a first approach, cross the cut twice and leave
// the repair area at three different clock settings.
{
  const {x,y,z,angle}=jongphyong,a=angle*Math.PI/180;
  const pos={x:37103.36684,z:-247690.97346},game=globalThis.__game;
  const floor=(u,v)=>local.railPlatform(x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a));
  const name='KP Jongphyong lane',actors='KP Jongphyong repair';
  function empty(){
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(actors));
    assert.equal(floor(-5.73,-19.86),undefined);
  }
  empty();
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;empty();
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    displayHour=12;game.env=undefined;game.weather={mode:'clear'};
    for(let i=0;i<2;i++){
      await local.prime(x,z,collider);
      const m=scene.getObjectByName(name),p=scene.getObjectByName(actors);
      const visit=k=>{
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(18601,pos);
      };
      visit('autumn');
      assert.ok(m&&p&&p.visible);
      displayHour=17;visit('autumn');assert.ok(!p.visible);
      game.env={pinnedTod:'noon'};visit('autumn');assert.ok(p.visible);
      displayHour=12;game.env={pinnedTod:'night'};visit('autumn');assert.ok(!p.visible);
      game.env=undefined;visit('autumn');assert.ok(p.visible);
      assert.equal(m.geometry.drawRange.count,m.geometry.index.count);
      assert.ok(floor(-5.73,-19.86)>y+1.12);
      assert.equal(floor(-5.7,-11.24),undefined);
      visit('bare');
      assert.ok(!p.visible&&m.geometry.drawRange.count<m.geometry.index.count);
      await local.prime(0,0,collider);
      empty();assert.ok(!m.parent&&!p.parent);
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}

// Unbong. The house and the green frontage use separate flights
// of stairs. Check cancellation and both sets on two return trips.
{
  const {x,y,z,angle}=unbong,a=angle*Math.PI/180;
  const pos={x:-129327.09156,z:-186136.9058},game=globalThis.__game;
  const floor=(u,v)=>local.railPlatform(x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a));
  const name='KP Unbong farm',actors='KP Unbong kimchi';
  function empty(){
    assert.ok(!scene.getObjectByName(name)&&!scene.getObjectByName(actors));
    assert.equal(floor(-2.229,6.914),undefined);
    assert.equal(floor(-9.472,45.834),undefined);
  }
  empty();
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;empty();
  const saved=displayHour,env=game.env,weather=game.weather;
  try{
    displayHour=12;game.env=undefined;game.weather={mode:'clear'};
    for(let i=0;i<2;i++){
      await local.prime(x,z,collider);
      const m=scene.getObjectByName(name),p=scene.getObjectByName(actors);
      const visit=k=>{
        local.update(pos,new Map(),collider,()=>({k}));
        local.vehicles.frame(18601,pos);
      };
      visit('autumn');
      assert.ok(m&&p&&p.visible);
      displayHour=17;visit('autumn');assert.ok(!p.visible);
      game.env={pinnedTod:'noon'};visit('autumn');assert.ok(p.visible);
      displayHour=12;game.env={pinnedTod:'night'};visit('autumn');assert.ok(!p.visible);
      game.env=undefined;visit('autumn');assert.ok(p.visible);
      assert.equal(m.geometry.drawRange.count,m.geometry.index.count);
      assert.ok(Math.abs(floor(-2.229,6.914)-y-.632)<.001);
      assert.ok(Math.abs(floor(-9.472,45.834)-y+.784)<.001);
      visit('bare');
      assert.ok(!p.visible&&m.geometry.drawRange.count<m.geometry.index.count);
      await local.prime(0,0,collider);
      empty();assert.ok(!m.parent&&!p.parent);
    }
  }finally{
    if(env===undefined)delete game.env;else game.env=env;
    if(weather===undefined)delete game.weather;else game.weather=weather;
    displayHour=saved;
  }
}

// At Taehongdan, check an interrupted request and a second visit.
// The dry autumn scene changes at dusk without removing the lorry.
{
  const {x,z}=taehongdan,name='KP Taehongdan rows',worker='KP Taehongdan harvest';
  const saved=displayHour;
  assert.ok(!scene.getObjectByName(name));
  const first=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await first;
  assert.ok(!scene.getObjectByName(name));
  for(const visit of [1,2]){
    displayHour=13;
    await local.prime(x,z,collider);
    const farm=scene.getObjectByName(name),picker=scene.getObjectByName(worker);
    local.update({x:x+5,z:z-11},new Map(),collider,()=>({k:'autumn'}));
    assert.ok(farm&&picker.visible);
    // The close view joins the frame queue after the field is ready.
    // Queue a marker behind it so a failed build still fails this test.
    await globalThis.__koopWork?.run((function*(){yield;})());
    const elevator=scene.getObjectByName('KP Taehongdan elevator');
    assert.ok(elevator?.parent===farm);
    const roller=elevator.skeleton.bones.find(b=>b.name==='drive');
    const spin=roller.rotation.z;
    local.vehicles.frame(1100,{x:x+5,z:z-11});
    assert.notEqual(roller.rotation.z,spin);
    assert.equal(farm.geometry.drawRange.start,0);
    displayHour=21;
    local.update({x,z},new Map(),collider,()=>({k:'autumn'}));
    assert.ok(!picker.visible);
    assert.equal(farm.geometry.drawRange.start,0);
    const stopped=roller.rotation.z;
    local.vehicles.frame(2700,{x,z});
    assert.equal(roller.rotation.z,stopped);
    await local.prime(0,0,collider);
    assert.equal(farm.parent,null);
    assert.equal(picker.parent,null);
    assert.ok(elevator.parent===null);
  }
  displayHour=saved;
}
// Field paths. An interrupted import must not restore a worker or a
// landing after leaving the district. Only the active site can return.
{
  const [a,b]=ricePaths,field='KP rice fields',labour='KP rice workers';
  const saved=displayHour;
  const waiting=local.prime(a.x,a.z,collider);
  await local.prime(0,0,collider);
  await waiting;
  assert.ok(!scene.getObjectByName(field)&&!scene.getObjectByName(labour));
  for(const site of [a,b,a]){
    const {x,z}=site;
    await local.prime(x,z,collider);
    const grass=scene.getObjectByName(field),crew=scene.getObjectByName(labour);
    assert.ok(grass&&crew);
    assert.equal(scene.children.filter(v=>v.name===field).length,1);
    assert.ok(Math.hypot(grass.position.x-x,grass.position.z-z)<.02);
    const pos={x:crew.position.x+4,z:crew.position.z+6};
    const show=(k,h)=>{
      displayHour=h;
      local.update(pos,new Map(),collider,()=>({k}));
      local.vehicles.frame(1753,pos);
    };
    show('spring',12);assert.ok(crew.visible);
    const wet=grass.geometry.drawRange.count;
    assert.ok(Math.abs(local.deck(crew.position.x,crew.position.z)-site.y-.043)<1e-4);
    show('summer',12);assert.ok(!crew.visible);
    show('autumn',14);assert.ok(crew.visible);
    assert.ok(grass.geometry.drawRange.count>wet);
    show('autumn',21);assert.ok(!crew.visible);
    show('bare',12);
    assert.equal(grass.geometry.drawRange.start,0);
    assert.ok(!crew.visible);
    await local.prime(0,0,collider);
    assert.equal(grass.parent,null);assert.equal(crew.parent,null);
    assert.equal(local.deck(crew.position.x,crew.position.z),undefined);
  }
  displayHour=saved;
}
// Samjigang. The flooded cut and the harvest share one mesh. Remove
// both the worker and the fish when moving away or changing season.
{
  const {x,z}=samjigang,name='KP Samjigang paddies',shoal='KP Samjigang scoop';
  const saved=displayHour;
  assert.ok(!scene.getObjectByName(name));
  const first=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await first;
  assert.ok(!scene.getObjectByName(name));
  for(const visit of [1,2]){
    displayHour=12;
    await local.prime(x,z,collider);
    const field=scene.getObjectByName(name),fish=scene.getObjectByName(shoal);
    const show=k=>local.update({x,z},new Map(),collider,()=>({k}));
    show('autumn');
    assert.ok(field&&fish.visible);
    const full=fish.geometry.drawRange.count;
    displayHour=22;
    show('summer');
    assert.ok(fish.visible&&fish.geometry.drawRange.count<full);
    show('bare');
    assert.equal(field.geometry.drawRange.start,0);
    assert.ok(!fish.visible);
    await local.prime(0,0,collider);
    assert.equal(field.parent,null);
    assert.equal(fish.parent,null);
  }
  displayHour=saved;
}
// The stair is indexed only while the foreshore model is present.
{
  const {x,y,z,angle}=majon,a=angle*Math.PI/180;
  const u=-2.708,v=17.262;
  const px=x+u*Math.cos(a)-v*Math.sin(a),pz=z+u*Math.sin(a)+v*Math.cos(a);
  await local.prime(x,z,collider);
  const mesh=scene.getObjectByName('KP Majon beach');
  assert.ok(mesh&&Math.abs(local.deck(px,pz)-(y-.224))<.001);
  local.update({x,z},new Map(),collider,()=>({k:'bare'}));
  const g=mesh.geometry;
  assert.ok(g.drawRange.count>0&&g.drawRange.count<g.index.count);
  await local.prime(0,0,collider);
  assert.equal(mesh.parent,null);
  assert.ok(local.deck(px,pz)==null);
}
// Cancel during loading and return twice to the two doors at Musan.
{
  const {x,z,angle,y}=musanCentre,a=angle*Math.PI/180;
  const at=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)];
  const name='KP Musan Service Centre',worker='KP Musan bear';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&local.deck(...at(0,0))==null);
  const saved=displayHour;
  for(const hour of [9,16]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update({x,z},new Map(),collider,()=>({k:'summer'}));
    const field=scene.getObjectByName(name),pair=scene.getObjectByName(worker);
    assert.ok(field&&pair?.visible);
    assert.ok(Math.abs(local.deck(...at(0,0))-y-.19)<.001);
    assert.ok(Math.abs(local.deck(...at(22.6,-5))-y-.265)<.001);
    displayHour=20;
    local.update({x,z},new Map(),collider,()=>({k:'summer'}));
    assert.equal(pair.visible,false);
    await local.prime(0,0,collider);
    assert.ok(!field.parent&&!pair.parent);
    assert.equal(scene.getObjectByName(name),undefined);
    assert.ok(local.deck(...at(0,0))==null);
  }
  displayHour=saved;
}

// Interrupted and repeated approaches to Musan, then an evening
// visit. The permanent roofs remain in the building worker.
{
  const {x,z,angle,y}=musanMarket,a=angle*Math.PI/180;
  const at=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)];
  const name='KP Musan stalls',pair='KP Musan grain stall';
  assert.ok(!scene.getObjectByName(name));
  const first=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await first;
  assert.ok(!scene.getObjectByName(name)&&local.deck(...at(0,30))==null);
  const saved=displayHour;
  for(const h of [10,16]){
    displayHour=h;
    await local.prime(x,z,collider);
    local.update({x,z},new Map(),collider,()=>({k:'summer'}));
    const rows=scene.getObjectByName(name),people=scene.getObjectByName(pair);
    assert.ok(rows&&people?.visible);
    assert.ok(Math.abs(local.deck(...at(0,30))-y-.037)<.001);
    assert.ok(Math.abs(local.deck(...at(0,39.427))-y-.214)<.001);
    displayHour=18;
    local.update({x,z},new Map(),collider,()=>({k:'bare'}));
    assert.equal(people.visible,false);
    await local.prime(0,0,collider);
    assert.ok(!rows.parent&&!people.parent);
    assert.ok(local.deck(...at(0,30))==null);
  }
  displayHour=saved;
}
// The two street scenes sit on the Nampho paving, not on the
// terrain below it. A change of hour closes both without a reload.
{
  const save=displayHour;
  for(const [p,u,v,name] of [
    [sites.namphoStation,-37.37,18.41,'KP Nampho bicycle repair'],
    [sites.namphoStreet,-26.15,9.57,'KP Nampho refreshments']
  ]){
    const [x,z]=world(p,u,v),summer=()=>({k:'summer'});
    const update=()=>local.update({x:x+4,z:z+2},new Map(),collider,summer);
    displayHour=10;
    await local.prime(x,z,collider);
    update();
    const mesh=scene.getObjectByName(name);
    assert.ok(mesh?.visible,name);
    assert.ok(Math.hypot(mesh.position.x-x,mesh.position.z-z)<.001);
    assert.ok(Math.abs(local.deck(x,z)-mesh.position.y)<.001);
    // Include the outer pedestrian line when the stalls are open,
    // even when the ordinary daytime promenade scan runs after hours.
    const test=new ChunkCollider();
    test.addExtra(boxes);
    if(p===sites.namphoStation){
      for(const t of [-38.49,-37.37,-36.58]){
        const [a,b]=world(p,t,16.74);
        assert.ok(!test.push({x:a,z:b},.35,p.y+.62));
      }
    }else{
      for(const t of [6.1,7.2,9.5,10.4]){
        const [a,b]=world(p,-23.72,t);
        assert.ok(!test.push({x:a,z:b},.35,p.y+.62));
      }
    }
    const count=boxes.length;
    displayHour=20;
    update();
    assert.ok(!mesh.visible&&boxes.length<count);
    await local.prime(0,0,collider);
    assert.equal(mesh.parent,null);
  }
  displayHour=save;
}
// Turn back while Hwado is still loading. Returning at a different
// hour must give the pan its own floor and just one working crew.
{
  const {x,z,angle,y}=hwado,a=angle*Math.PI/180;
  const at=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)];
  const name='KP Hwado salt pans',worker='KP Hwado raker';
  assert.ok(!scene.getObjectByName(name));
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.ok(!scene.getObjectByName(name)&&local.deck(...at(0,0))==null);
  const saved=displayHour;
  for(const hour of [8,16]){
    displayHour=hour;
    await local.prime(x,z,collider);
    local.update({x,z},new Map(),collider,()=>({k:'summer'}));
    const field=scene.getObjectByName(name),raker=scene.getObjectByName(worker);
    assert.ok(field&&raker?.visible);
    assert.ok(Math.abs(local.deck(...at(0,0))-y-.133)<.001);
    assert.ok(Math.abs(local.deck(...at(6,-11))-y-.037)<.001);
    displayHour=20;
    local.update({x,z},new Map(),collider,()=>({k:'summer'}));
    assert.equal(raker.visible,false);
    await local.prime(0,0,collider);
    assert.ok(!field.parent&&!raker.parent);
    assert.equal(scene.getObjectByName(name),undefined);
    assert.ok(local.deck(...at(0,0))==null);
  }
  displayHour=saved;
}

// A trip through the Kuju gate reuses the existing place and vault.
// Release the four new contacts on departure, even after a short visit.
{
  const {x,z}=sites.kuju,name='KP Kuju stonework';
  const start=boxes.length;
  const pending=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await pending;
  assert.equal(scene.getObjectByName(name),undefined);
  for(let i=0;i<2;i++){
    await local.prime(x,z,collider);
    const gate=scene.getObjectByName(name);
    assert.ok(gate?.isMesh&&gate.geometry.index.count>29000);
    assert.ok(boxes.length>=start+4);
    await local.prime(0,0,collider);
    assert.equal(gate.parent,null);
    assert.equal(boxes.length,start);
  }
}

// Cancel a visit to Huichon and make sure the tread index has
// released the landing when returning to the south.
{
  const {x,z,y,angle}=huichon,t=angle*Math.PI/180;
  const a=x+5.87*Math.cos(t)-1.92*Math.sin(t),b=z+5.87*Math.sin(t)+1.92*Math.cos(t);
  const label='KP Huichon portico';
  const first=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await first;
  assert.ok(!scene.getObjectByName(label));
  assert.equal(local.railPlatform(a,b),undefined);
  for(const visit of [1,2]){
    await local.prime(a,b,collider);
    const mesh=scene.getObjectByName(label);
    assert.ok(mesh);
    assert.ok(Math.abs(local.railPlatform(a,b)-y-1.414)<.001);
    local.update({x:a,z:b},new Map(),collider,()=>({k:'summer'}));
    assert.equal(mesh.geometry.drawRange.count,mesh.geometry.index.count);
    const count=boxes.length;
    await local.prime(0,0,collider);
    assert.equal(local.railPlatform(a,b),undefined);
    assert.equal(mesh.parent,null);
    assert.ok(boxes.length<count);
  }
}
// Cancel before the harvest arrives. On both visits keep the worker,
// vehicle and cloth shelter in one draw, with loose ears in the other.
{
  const {x,z}=harvestYard,name='KP Kaesong tractor and field shelter';
  const [px,pz]=[x+7.03,z+8.31];
  assert.ok(!scene.getObjectByName(name));
  const early=local.prime(px,pz,collider);
  await local.prime(0,0,collider);
  await early;
  assert.ok(!scene.getObjectByName(name));
  for(let i=0;i<2;i++){
    const before=boxes.length;
    await local.prime(px,pz,collider);
    const mesh=scene.getObjectByName(name);
    assert.ok(mesh?.isSkinnedMesh&&mesh.geometry.index.count>20000);
    const ears=scene.getObjectByName("KP Kaesong loose ears");
    assert.ok(ears?.isInstancedMesh&&ears.count===1066);
    await local.prime(0,0,collider);
    assert.equal(ears.parent,null);
    assert.equal(mesh.parent,null);
    assert.equal(boxes.length,before);
  }
}
// A cancelled visit leaves the yard free of stale gates. Check two
// loads, with the camera at the south entrance rather than the facade.
{
  const {x,z}=countrySchool,name='KP country school';
  const [px,pz]=[x-29.575,z+79.033];
  assert.ok(!scene.getObjectByName(name));
  const early=local.prime(px,pz,collider);
  await local.prime(0,0,collider);
  await early;
  assert.ok(!scene.getObjectByName(name));
  for(let i=0;i<2;i++){
    const before=boxes.length;
    await local.prime(px,pz,collider);
    const mesh=scene.getObjectByName(name);
    assert.ok(mesh?.isMesh&&mesh.geometry.index.count>40000);
    await local.prime(0,0,collider);
    assert.equal(mesh.parent,null);
    assert.equal(boxes.length,before);
  }
}
// The winter leaf cut and the gate collisions follow one local display.
{
  const {x,z}=rimhanLane;
  await local.prime(x,z,collider);
  const mesh=scene.getObjectByName('KP Rimhan courts');
  assert.ok(mesh);
  const {geometry:g}=mesh;
  local.update({x,z},new Map(),collider,()=>({k:'bare'}));
  assert.ok(g.drawRange.count>0&&g.drawRange.count<g.index.count);
  local.update({x,z},new Map(),collider,()=>({k:'summer'}));
  assert.equal(g.drawRange.count,g.index.count);
  await local.prime(0,0,collider);
  assert.equal(mesh.parent,null);
}
// Turn away while Namyang is still loading. Check two visits to the
// same threshing yard and leave no farm mesh behind on the southern map.
{
  const {x,z}=namyang,name='KP Namyang farm',flock='KP Namyang geese';
  const saved=displayHour;
  assert.ok(!scene.getObjectByName(name));
  const first=local.prime(x,z,collider);
  await local.prime(0,0,collider);
  await first;
  assert.ok(!scene.getObjectByName(name));
  for(const visit of [1,2]){
    displayHour=13;
    await local.prime(x,z,collider);
    local.update({x,z},new Map(),collider,()=>({k:'autumn'}));
    const pen=scene.getObjectByName(name),geese=scene.getObjectByName(flock);
    assert.ok(pen&&geese.visible);
    assert.equal(pen.geometry.drawRange.count,pen.geometry.index.count);
    displayHour=21;
    local.update({x,z},new Map(),collider,()=>({k:'bare'}));
    assert.ok(!geese.visible&&pen.geometry.drawRange.count<pen.geometry.index.count);
    await local.prime(0,0,collider);
    assert.equal(pen.parent,null);
    assert.equal(geese.parent,null);
  }
  displayHour=saved;
}
local.dispose();
await Promise.resolve();
assert.equal(closed,1);
assert.equal(collider.siteWalls,undefined);
delete globalThis.createImageBitmap;
assert.equal(scene.children.length,0);
assert.equal(boxes.length,0);
await verifyCounters(w,atlas,manifest);
w.disableNorth();
assert.equal(w.kov,original);
assert.equal(w.north,null);
assert.notEqual(w.detectRegion(39.0197,125.7533)?.countryCode,'KP');
assert(!requests.some(path => path.startsWith('http')));
let prompts=0, consent=false, enters=0, loads=0, pauses=0;
const demo={
  korea:{
    async enableNorth(){ enters++; this.north={warm:()=>{}}; },
    disableNorth(){ this.north=null; }
  },
  enableKorea(){return this.korea;},
  ensureInitial(){loads++;}
};
const gate=regionTravel(demo,()=>pauses++,assert.fail,async()=>({
  crossing:(...args)=>crossing(...args,async enter=>{
    prompts++;
    assert.ok(gate.busy);
    if(!consent)return false;
    await enter(); return true;
  },()=>inside)
}));
const pyongyang=xy(39.019,125.754), se=xy(37.566,126.978);
assert.equal(gate.needed(...se),false);
assert.equal(gate.needed(...pyongyang),true);
assert.equal(await gate.travel(...pyongyang),false);
assert.equal(enters+loads,0);
consent=true;
const trip=gate.travel(...pyongyang);
assert.equal(await gate.travel(...pyongyang),false);
assert.equal(await trip,true);
assert.equal(gate.needed(...xy(37.9717,126.5528)),false);
assert.equal(gate.needed(...se),true);
assert.equal(await gate.travel(...se),true);
assert.equal(demo.korea.north,null);
assert.equal(gate.needed(...pyongyang),true);
assert.equal(await gate.travel(...pyongyang,true),true);
assert.deepEqual([prompts,enters,loads,pauses],[2,2,2,2]);
// A first load can fail after the atlas is active, while the road and
// terrain tiles are still arriving. Roll it back and retry with the same
// frontier. A failed request must not leave the gate busy or auto-confirm.
let notices=0, confirmations=0, attempts=0, lookups=0;
const retry=regionTravel(demo,()=>{},()=>notices++,async()=>({
  crossing:(...args)=>crossing(...args,async enter=>{
    confirmations++;
    await enter();
    return true;
  },()=>{ lookups++;return inside; })
}));
demo.ensureInitial=()=>{ if(!attempts++)throw new Error('Unavailable terrain'); };
await gate.travel(...se);
assert.equal(await retry.travel(...pyongyang),false);
assert.equal(retry.busy,false);
assert.equal(demo.korea.north,null);
assert.equal(retry.needed(...pyongyang),true);
assert.equal(await retry.travel(...pyongyang),true);
assert.equal(retry.needed(...se),true);
assert.equal(await retry.travel(...se),true);
assert.equal(demo.korea.north,null);
assert.deepEqual([notices,confirmations,attempts,lookups],[1,2,2,1]);
console.log('North offline checks passed');
