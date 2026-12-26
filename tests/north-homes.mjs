// Exercise the real chunk worker, including a KR build after a KP trip.
import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { bindings } from '../public/app-ext/north-film.js';
import { encodeChunk, packRoofFlags, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';

let result;
globalThis.self = { postMessage(m) { result=m; } };
await import('../src/chunk-worker.js');
await self.onmessage({data:{ type:'init', grid:{x0:0,z0:0,nx:2,nz:2,cell:500},
  tables:WORKER_TABLES, roofPalette:ROOF_PALETTE }});
const walls = new URL('../public/app-ext/north-homes.js', import.meta.url).href;
const rectangle = [19,24,35,24,35,32,19,32];
const ell = [19,24,35,24,35,32,29,32,29,28,19,28];
async function build(local, shape=0, idx=8, pts=rectangle, k=2, h=5, lod='near') {
  const flags = packRoofFlags(0,idx+16*shape);
  const buffer=encodeChunk(0,0,[{pts,k,h,flags,hEst:1}],[]);
  result=null;
  await self.onmessage({data:{type:'build',lod,buffer,walls:local ? walls : undefined}});
  assert.equal(result?.type,'built',result?.message);
  for (const mesh of [result.wall,result.det].filter(Boolean)) {
    for (const a of [mesh.pos,mesh.norm,mesh.uv,mesh.col,mesh.detail]) assert(a.every(Number.isFinite));
    assert.equal(mesh.pos.length/3,mesh.uv.length/2);
    assert(mesh.idx.every(i=>i*3<mesh.pos.length));
    assert.equal(mesh.idx.length%3,0);
  }
  return result;
}
const before=await build(false);
for (const pts of [rectangle,ell,[35,32,35,24,19,24,19,32]]) {
  for (const type of [0,1,2,3]) {
    const m=await build(true,type,8,pts);
    assert.equal(m.shop,null);
    assert.equal(m.coll.length,1);
    const b=m.coll[0];
    assert.ok(Math.abs(b.top-5)<.001);
    assert.equal(b.proceduralFacade,type===1?2:type===2?4:0);
    if (type) {
      assert.ok(b.ridge[4]>.5 && Math.abs(b.ridge[5]-4)<.01);
      assert.equal(b.ridge[6]>0,type===2);
      assert.equal(b.ridge[7],type===3);
    } else assert(!b.ridge);
    assert.equal(m.wall.detail.includes(-10000),type===2);
    const mid=await build(true,type,8,pts,2,5,'mid');
    assert.deepEqual(mid.wall.pos,m.wall.pos,'same roofs and facades through LOD change');
    assert(!mid.det && !mid.coll);
    if (pts===ell) {
      const {pos,idx}=m.wall;
      for (let j=0;j<idx.length;j+=3) {
        const avg=d=>(pos[3*idx[j]+d]+pos[3*idx[j+1]+d]+pos[3*idx[j+2]+d])/3;
        assert(!(avg(0)<28.98 && avg(2)>28.02),'re-entrant corner must stay clear');
      }
    }
  }
}
// Both ends of a hipped tile roof lift at the corners. Its middle
// course has a steeper pitch near the ridge than it has at the eaves.
for(const idx of [8,15]) {
  const {wall}=await build(true,2,idx);
  const tile=[];
  for(let i=0;i<wall.detail.length;i++)if(wall.detail[i]===-10000){
    const [x,y,z]=wall.pos.subarray(i*3,i*3+3);
    assert.ok(wall.norm[i*3+1]>0,'inverted tiles');
    tile.push({x,y,z});
  }
  for (const sign of [-1,1]) {
    const end=tile.filter(v=>(v.z-28)*sign>4);
    const mid=end.find(v=>v.x===27);
    assert.ok(mid && end.some(v=>v.x<20 && v.y>mid.y+.1) && end.some(v=>v.x>34 && v.y>mid.y+.1));
    const course=tile.find(v=>v.x===27 && (v.z-28)*sign>1 && (v.z-28)*sign<4);
    assert.ok(course.y<5+(mid.y-5)*(course.z-28)/(mid.z-28)-.05);
  }
}
const rotated=[30,19,42.8,28.6,38,35,25.2,25.4];
const tilted=await build(true,2,15,rotated);
const distant=await build(true,2,15,rotated,2,5,'mid');
assert.deepEqual(tilted.wall,distant.wall);
assert.ok(tilted.wall.detail.includes(-10000));
assert.ok(!distant.det && !distant.coll);

// A long livestock building has a high ventilation band and a
// single door in each end. It must never acquire office windows.
const byre=[18,18,69,18,69,27,18,27];
for(const pts of [byre,[18,27,69,27,69,18,18,18],rotated]){
  const m=await build(true,1,7,pts,6,4.5),mid=await build(true,1,7,pts,6,4.5,'mid');
  const [c]=m.coll;
  assert.equal(c.win,0);
  assert.equal(c.top,4.5);
  assert.equal(m.shop,null);
  assert.deepEqual(m.wall,mid.wall);
  assert.ok(!mid.det && !mid.coll);
  assert(m.det.idx.length/3<460);
  if(pts===rotated)continue;
  const windows=new Set(),doors=new Set(),foot=new Set(),corners=[];
  for(let i=0;i<m.det.pos.length;i+=3){
    const [x,y,z]=m.det.pos.subarray(i,i+3);
    if(z<18 && Math.abs(y-.47)<.001)foot.add(x.toFixed(3));
    if(Math.abs(x-17.921)<.001 && Math.abs(z-17.921)<.001)corners.push(y);
    if(z<17.87 && y>2 && y<2.3)windows.add(Math.round(x*100));
    if(y>.75 && y<1 && (x<17.7 || x>69.3))doors.add(Math.sign(x-43));
  }
  assert.equal(foot.size,8,'sample the grade along each 51 m plinth');
  assert.equal(corners.length,4,'both corner strips meet');
  assert.equal(windows.size,18,'nine flared sills along the row');
  assert.equal(doors.size,2,'both gable ends have a bolt');
}
assert.ok((await build(true,1,7,byre,6,8)).coll[0].win>0,'ordinary workshop retains its windows');

// Three-storey slab. The stairwell and door share an axis between
// two short balcony stacks, leaving windows clear at both ends.
const row=await build(true,1,6,[21,14,57,14,57,24,21,24],1,10.6);
assert.ok(row.wall.detail.includes(7000));
function frontAt(z) {
  const xs=new Set();
  for(let i=0;i<row.det.pos.length;i+=3)
    if(Math.abs(row.det.pos[i+2]-z)<.001)xs.add(row.det.pos[i]);
  return [...xs].sort((a,b)=>a-b);
}
assert.deepEqual(frontAt(24.87),[24,30,48,54]);
const cores=frontAt(24.058),door=frontAt(24.1);
assert.equal(cores.length,4);
assert.ok(cores[0]>30 && cores[3]<48);
assert.ok(Math.abs(door[0]+door[1]-cores[0]-cores[1])<.01);
const slab=await build(true,0,3,rectangle,1,28);
assert.ok(slab.det.idx.length>120 && slab.coll[0].win>20);
const shed=await build(true,1,6,rectangle,6,6);
assert.equal(shed.coll[0].proceduralFacade,2);
// Only the mapped 3.5 m utility arches carry tied plastic film. A
// warehouse at the same height and a large barrel vault keep their roofs.
for (const [shape,k,h] of [[1,6,3.5],[3,6,14],[3,2,3.5]]) {
  const {coll}=await build(true,shape,8,rectangle,k,h);
  assert(!coll.covers);
}
const cases=[rectangle,rotated,[19,24,48,24,50,25,49,30,21,32,18,31]];
const field=new T.Scene(),film=bindings(T,field);
for (const pts of cases) {
  const near=await build(true,3,8,pts,6,3.5);
  const mid=await build(true,3,8,pts,6,3.5,'mid');
  assert.deepEqual(mid.wall,near.wall);
  assert(!mid.coll && !mid.det);
  const group=structuredClone(near.coll);
  assert.equal(group.length,1);
  assert.equal(group.covers.length,1);
  const cover=group.covers[0], row=group[cover.index];
  assert.equal(row.win,0);
  assert.equal(row.ridge[7],true);
  assert.equal(row.top,3.5);
  assert(cover.panels.some(n=>n<0));
  assert.equal(cover.panels.reduce((n,k)=>n+Math.abs(k)*3,0),cover.points.length);
  assert.deepEqual(cover.points,near.wall.pos);
  assert(near.det && near.det.idx.length>=60,'door, braces and rolled skirt');
  // Project the roof triangles back onto the map. Neither the slant
  // nor the extra outline corners should leave a hole or a double layer.
  const {pos,idx,norm}=near.wall;
  const cross=(a,b,c,d)=>a*d-b*c;
  let roof=0,area=0;
  for(let i=0;i<pts.length;i+=2){
    const j=(i+2)%pts.length;
    area+=cross(pts[i],pts[i+1],pts[j],pts[j+1]);
  }
  for(let i=0;i<idx.length;i+=3) {
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    if(Math.min(pos[a+1],pos[b+1],pos[c+1])<0)continue;
    roof+=Math.abs(cross(pos[b]-pos[a],pos[b+2]-pos[a+2],pos[c]-pos[a],pos[c+2]-pos[a+2]));
  }
  assert(Math.abs(roof-Math.abs(area))<.002);
  for(let j=1;j<norm.length;j+=3)assert(norm[j]>.45,'film must not get the masonry finish');
  const rows=[{row,cover}];
  film.show({rows,radius:116});
  const mesh=field.getObjectByName('KP greenhouse bindings');
  const {position,cloth}=mesh.geometry.attributes;
  assert.deepEqual(position.array,cover.points);
  assert.equal(position.count,cloth.count);
  assert(cloth.array.every(Number.isFinite));
  assert(mesh.geometry.index.array.every(i=>i<position.count));
  assert(!mesh.material.depthWrite && mesh.material.forceSinglePass);
  film.show({rows,radius:66});
  assert.equal(field.children.length,1);
  assert.equal(field.children[0],mesh);
  assert.equal(mesh.material.uniforms.uRadius.value,66);
}
const m=field.children[0];
let releases=0;
for(const resource of [m.geometry,m.material])resource.addEventListener('dispose',()=>releases++);
film.dispose();
assert.equal(releases,2);
assert.equal(field.children.length,0);
assert.deepEqual(await build(false),before,'regional worker must not alter the Seoul build');
delete globalThis.self;
console.log('[PASS] Regional homes, roof profiles, courtyard, slabs, LOD continuity and KR round trip');
