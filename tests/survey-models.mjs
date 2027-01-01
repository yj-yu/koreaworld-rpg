import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {decodeChunk} from '../src/chunk-decode.js';
import {survey} from '../public/palaces/survey.js';
import {routes,sideTours} from '../src/palace-sites.js';
const source=id=>new URL('../public/models/khs/survey/'+id,import.meta.url);
const ids=new Set();
for(const s of survey){
  const id='survey-'+s.id;
  const route=routes[id];
  assert.equal(route.length,2);
  assert.equal(sideTours[id][2].length,2);
  assert(route.flat().every(Number.isFinite));
  assert(s.pivot.every(Number.isFinite)&&s.scale>0);
  if(s.h)assert(s.h>s.base&&s.back<s.door&&s.door<s.size[2]/2);
  const runs=JSON.parse(readFileSync(source(s.id+'.json')));
  assert.equal(runs.length%2,0);
  assert(runs.every((v,i)=>Number.isInteger(v)&&v>=0&&(!i||v>runs[i-1])));
  assert(runs.at(-1)<=s.cols*(Math.floor(s.size[2]*6)+2));
  for(const code of [s.id,s.alternate].filter(Boolean)){
    assert(!ids.has(code));ids.add(code);
    const b=readFileSync(source(code+'.glb'));
    assert.equal(b.toString('ascii',0,4),'glTF');
    assert.equal(b.length,b.readUInt32LE(8));
    const length=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+length));
    assert(j.asset.copyright.includes(code));
    for(const m of j.meshes)for(const p of m.primitives){
      assert.equal(j.accessors[p.attributes.TEXCOORD_0].count,j.accessors[p.attributes.POSITION].count);
      const tex=j.materials[p.material].pbrMetallicRoughness.baseColorTexture;
      const image=j.images[j.textures[tex.index].extensions.EXT_texture_webp.source];
      const view=j.bufferViews[image.bufferView];
      const start=28+length+(view.byteOffset||0);
      assert.equal(b.toString('ascii',start+8,start+12),'WEBP');
      assert(start+view.byteLength<=b.length);
    }
  }
}
assert.equal(ids.size,84);
assert.equal(survey.length,82);
const precincts=survey.filter(s=>s.precinct);
assert.equal(precincts.filter(s=>s.precinct==='munmyo').length,6);
assert.equal(precincts.filter(s=>s.precinct==='jongmyo').length,20);
for(const s of precincts){
  assert(s.estimated);
  if(s.cut)assert(s.cut.length===2&&s.cut.every(n=>Number.isFinite(n)&&n>0));
  const [a,b]=routes['survey-'+s.id];
  assert(Math.hypot(b[0]-a[0],b[1]-a[1])>=4.99,s.id);
  // Keep the whole approach outside adjacent surveyed building cores.
  for(const other of survey){
    if(other===s)continue;
    const c=Math.cos(other.yaw),t=Math.sin(other.yaw);
    for(let i=0;i<=32;i++){
      const x=a[0]+(b[0]-a[0])*i/32-other.x,z=a[1]+(b[1]-a[1])*i/32-other.z;
      assert(Math.abs(c*x-t*z)>other.size[0]*other.scale*.43||
        Math.abs(t*x+c*z)>other.size[2]*other.scale*.4,s.id+' crosses '+other.id);
    }
  }
}
const gallery=survey.find(s=>s.id==='15114526');
// A concave city footprint can cover the gallery even when its centre is outside.
const tile=readFileSync(new URL('../public/chunks/c_3_-3.bin',import.meta.url));
const {buildings}=decodeChunk(tile.buffer.slice(tile.byteOffset,tile.byteOffset+tile.length));
function covers(points,x,z){
  let inside=false;
  for(let i=0,j=points.length-2;i<points.length;j=i,i+=2){
    const a=points[i+1],b=points[j+1];
    if((a>z)!==(b>z)&&x<points[i]+(z-a)*(points[j]-points[i])/(b-a))inside=!inside;
  }
  return inside;
}
for(const offset of [-15,0,15]){
  const x=gallery.x+offset*Math.cos(gallery.yaw),z=gallery.z-offset*Math.sin(gallery.yaw);
  assert(!buildings.some(b=>covers(b.pts,x,z)), 'City building covers south gallery at '+x+','+z);
}
const [w,,d]=gallery.size;
const runs=JSON.parse(readFileSync(source(gallery.id+'.json')));
assert(runs.length>0);
const [start,end]=routes['survey-'+gallery.id];
assert(start[1]<end[1] && end[1]<gallery.z);
function outside([x,z]){
  const dx=x-gallery.x,dz=z-gallery.z,c=Math.cos(gallery.yaw),s=Math.sin(gallery.yaw);
  return Math.abs(dx*c-dz*s)>w/2+.4 || Math.abs(dx*s+dz*c)>d/2+.4;
}
for(const path of [[start,end], routes.changgyeonggung, routes['survey-15114544']]){
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.25);
    for(let k=0;k<=steps;k++)assert(outside(a.map((v,j)=>v+(b[j]-v)*k/steps)));
  }
}
console.log(ids.size,'assets,',survey.length,'tour stops,',survey.filter(s=>s.h).length,'entrances');

// The legacy precinct collision polygons remain active underneath the scans.
// Check entire connecting legs, including the returns through Jaegung.
const {paths}=await import('../scripts/lib/precinct-paths.mjs');
const {pointInPoly}=await import('../src/streamer.js');
const {meta}=JSON.parse(readFileSync(new URL('../public/data/landmarks-meta.json',import.meta.url)));
for(const [id,ox,oz] of [['jongmyo',1432.88,-906.13],['munmyo',1575.03,-2119.15]]){
  const walls=meta.find(m=>m.id==='palace-'+id).coll.filter(c=>c.pts).map(c=>c.pts.flat());
  assert(walls.length);
  const path=paths[id];
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],n=Math.ceil(Math.hypot(u-x,v-z)/.15);
    for(let k=0;k<=n;k++){
      assert(!walls.some(w=>pointInPoly(x-ox+(u-x)*k/n,z-oz+(v-z)*k/n,w)),id+' wall at leg '+i);
    }
  }
}
for(const code of [87,73,75,78,81]){
  const gate=survey.find(s=>s.id==='151145'+code);
  assert(gate.gate&&Number.isFinite(gate.portal));
  assert(paths.jongmyo.some(([x,z])=>Math.hypot(x-gate.x,z-gate.z)<.1));
}

// The lower terrace and both flights used on the walk must stay walkable.
// gen_hero_jongmyo.py defines a 1.40 m upper level and -0.55 m lower level.
const shrine=meta.find(m=>m.id==='jongmyo');
const onTerrace=(p,x,z)=>pointInPoly(x-1409.95,z+936.2,p.pts.flat());
const [frontX,frontZ]=paths.jongmyo.find(([, ,code])=>code===0);
assert(shrine.plat.some(p=>onTerrace(p,frontX,frontZ)&&Math.abs(p.h+.55)<.05));
for(const sign of [-1,1]){
  const u=sign*34,v=46,c=Math.cos(shrine.ry),s=Math.sin(shrine.ry);
  const x=1409.95+u*c+v*s,z=-936.2+v*c-u*s;
  assert(shrine.plat.some(p=>p.slope&&onTerrace(p,x,z)));
}
const eastGate=survey.find(s=>s.id==='15114573');
const subokbang=survey.find(s=>s.id==='15114577');
assert(subokbang.z<eastGate.z&&subokbang.x>eastGate.x);

// Compare game positions to map polygon centroids, not to rounded coordinates.
// This tolerance checks the projection and storage, not survey accuracy.
const {SEOUL_ORIGIN:origin}=await import('../src/districts.js');
const footprints=JSON.parse(readFileSync(new URL('../data/palaces/overture-palaces.json',import.meta.url))).buildings;
function centre(ring){
  const q=ring.map(([lat,lon])=>[(lon-origin.lon)*origin.kx,(origin.lat-lat)*origin.kz]);
  let area=0,x=0,z=0;
  for(let i=0,j=q.length-1;i<q.length;j=i++){
    const [a,b]=q[j],[u,v]=q[i],w=a*v-b*u;
    area+=w;x+=(a+u)*w;z+=(b+v)*w;
  }
  return [x/(3*area),z/(3*area)];
}
const centres=footprints.filter(b=>b.osm).map(b=>centre(b.ring));
const aligned=survey.filter(s=>s.footprint);
assert.equal(new Set(aligned.map(s=>s.footprint)).size,23);
assert.equal(survey.find(s=>s.id==='15114587').footprint,170403782);
for(const s of aligned){
  assert(centres.some(([x,z])=>Math.hypot(x-s.x,z-s.z)<.02),s.title);
}
// The gate and bath are two separate meshes in one survey. Check the
// geographic anchors separately so an empty space cannot stand in for the gate.
const jaegung=survey.find(s=>s.id==='15114578');
for(const [x,z] of [[jaegung.x,jaegung.z],jaegung.wing]){
  assert(centres.some(([u,v])=>Math.hypot(u-x,v-z)<.02));
}
const file=readFileSync(source(jaegung.id+'.glb'));
const scan=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
assert.deepEqual(scan.scenes[0].nodes,[0,1]);
for(const node of scan.nodes){
  const prim=scan.meshes[node.mesh].primitives[0],pos=scan.accessors[prim.attributes.POSITION];
  const [u,,v]=pos.min.map((lo,i)=>(lo+pos.max[i])*.5*node.scale[i]);
  const angle=2*Math.atan2(node.rotation?.[1]||0,node.rotation?.[3]||1)+jaegung.yaw;
  const dx=node.translation[0]-jaegung.pivot[0],dz=node.translation[2]-jaegung.pivot[2];
  const x=jaegung.x+jaegung.scale*(Math.cos(jaegung.yaw)*dx+Math.sin(jaegung.yaw)*dz+Math.cos(angle)*u+Math.sin(angle)*v);
  const z=jaegung.z+jaegung.scale*(Math.cos(jaegung.yaw)*dz-Math.sin(jaegung.yaw)*dx+Math.cos(angle)*v-Math.sin(angle)*u);
  const [cx,cz]=node.mesh?jaegung.wing:[jaegung.x,jaegung.z];
  assert(Math.hypot(x-cx,z-cz)<.4,'Jaegung mesh centre');
}
const {westPath,gravel}=await import('../public/palaces/footpaths.js');
const T=await import('three');
const height=(x,z)=>.025*x-.03*z;
const mesh=gravel(T,height);
const {position,normal}=mesh.geometry.attributes;
assert(mesh.geometry.index.count<10000);
for(let k=0;k<position.count;k++){
  const y=height(mesh.position.x+position.getX(k),mesh.position.z+position.getZ(k));
  assert(Math.abs(position.getY(k)-y)<.06);
  assert(normal.getY(k)>0);
}
for(const [x,z] of westPath){
  assert(paths.jongmyo.some(([u,v])=>Math.hypot(x-u,z-v)<7));
}
for(const [id,path] of Object.entries(paths)){
  assert.deepEqual(path.at(-1).slice(0,2),path[0].slice(0,2));
  for(let k=1;k<path.length;k++){
    const [x,z]=path[k-1],[u,v]=path[k];
    assert(Math.hypot(x-u,z-v)<75,id+' long leg '+k);
  }
}

// A palace that holds measured halls has to hide its plain ones under them (hostPattern). The Secret Garden was missing: two roofs in one place.
const host=new RegExp(readFileSync(new URL('../src/landmarks/palace-detail.js',import.meta.url),'utf8').match(/hostPattern=\/(.+)\/;/)[1]);
const {heroLandmarks}=JSON.parse(readFileSync(new URL('../public/data/world-static.json',import.meta.url)));
for(const e of meta.filter(e=>e.id.startsWith('palace-')&&e.coll)){
  const at=heroLandmarks.find(q=>q.id===e.id);if(!at)continue;
  const X=(at.lon-origin.lon)*origin.kx,Z=(origin.lat-at.lat)*origin.kz;
  const under=survey.find(s=>e.coll.some(q=>q.pts?.length>3&&Math.hypot(q.pts.reduce((a,p)=>a+p[0],0)/q.pts.length+X-s.x,q.pts.reduce((a,p)=>a+p[1],0)/q.pts.length+Z-s.z)<1));
  if(under&&!e.id.startsWith('palace-gate-'))assert(host.test(e.id),e.id+' does not hide its plain hall under '+under.en);
}

// Seoul OA-22241, 1:5,000 N3P_F002 spot heights. See docs/KHS-SEOUL.md.
// Test the shipped grid at the observation coordinates, also outside the fit.
const {sampleTri}=await import('../src/streamer.js');
const {decodeTerrainTile}=await import('../src/chunk-decode.js');
const tiles=new Map();
function elevationError([x,z,expected]){
  const tz=Math.floor(z/1000);
  if(!tiles.has(tz)){
    const bytes=readFileSync(new URL('../public/chunks/height_1_'+tz+'.bin',import.meta.url));
    tiles.set(tz,decodeTerrainTile(Uint8Array.from(bytes).buffer,1));
  }
  const t=tiles.get(tz);
  return Math.abs(sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover)-expected);
}
function checkHeights(name,limit,points){
  const errors=points.map(elevationError);
  const mean=errors.reduce((sum,v)=>sum+v,0)/errors.length;
  console.log(name,points.length,'MAE',mean.toFixed(3));
  assert(mean<limit,name+' elevation error '+mean);
}
checkHeights('jongmyo',1.5,[
  [1258.93,-1000.678,28.78],
  [1264.568,-1075.712,31.35],
  [1321.804,-814.367,35.43],
  [1386.034,-901.232,28.68],
  [1246.146,-866.713,28.86],
  [1448.637,-674.474,23.53],
  [1352.668,-677.967,25.78],
  [1243.974,-678.088,25.65],
]);
checkHeights('munmyo',1,[
  [1497.809,-2196.698,44.57],
  [1628.027,-2038.979,36.95],
  [1547.427,-2046.953,38.63],
  [1514.047,-2104.052,40.2],
  [1576.304,-2148.949,40.51],
]);
checkHeights('jongmyo perimeter',3.8,[
  [1388.364,-1162.881,45.62],
  [1192.073,-1030.192,31.15],
  [1220.87,-1150.723,34.13],
  [1559.306,-1160.142,26.62],
  [1554.883,-1109.919,27.69],
  [1425.939,-582.115,23.76],
  [1218.103,-576.411,24.47],
]);
checkHeights('munmyo perimeter',1.25,[
  [1503.95,-2239.784,47.35],
  [1680.024,-2094.702,35.76],
  [1629.776,-2016.527,36.69],
  [1646.502,-2237.711,38.77],
  [1686.803,-2226.366,42.44],
]);
