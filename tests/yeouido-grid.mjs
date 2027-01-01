import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// Match the exports actually passed to createHanWater by src/lazy-entry.js.
import * as T from '../src/three-ns.js';
import {cruisePose,circuitSeconds} from '../public/hanriver/yeouido-cruise.js';
import {heightAt} from '../scripts/bake-props.mjs';
import cells from '../public/hanriver/yeouido-grid-data.js';
import {local as mulbitLocal} from '../public/nature/mulbit.js';
import {paint, pack, surfaceData} from '../public/hanriver/yeouido-primitives.js';
import {pavingSurface,tileHeight,buildGrid} from '../public/hanriver/yeouido-grid.js';
import {createYeouidoVisit,nearYeouido} from '../public/hanriver/han-water.js';
import {instanceView} from '../public/hanriver/park-view.js';
import {createYeouido,prepareYeouido} from '../public/hanriver/yeouido.js';

import {decodeTerrainTile} from '../src/chunk-format.js';
import {roadDepth} from '../src/street-surfaces.js';
const tiles=new Map();
function getMeter(i,j){
  const key=Math.floor(i/20)+'_'+Math.floor(j/20);
  if(!tiles.has(key))tiles.set(key,decodeTerrainTile(Uint8Array.from(readFileSync(new URL('../public/chunks/height_'+key+'.bin',import.meta.url))).buffer));
  return tiles.get(key).fine.get(i*2048+j);
}
// Blocks may only replace a piecewise linear surface within one centimetre.
// The fine triangles share the coarse diagonal. Check every covered vertex,
// including edges inherited by smaller neighbours, and the exact tile rim.
function checkSurface(source) {
  const { h, cells } = pavingSurface(source);
  for (let y=0; y<=50; y++) for (let x=0; x<=50; x++) {
    const i = x + y*51;
    const border = !x || !y || x===50 || y===50;
    assert.ok(Math.abs(source[i]-h[i]) <= (border ? 0 : 1));
    if (x===50 || y===50) continue;
    const step = cells[x+y*50];
    if (!step || x%step || y%step) continue;
    assert.ok((step===2 || step===4 || step===8) && x+step<=50 && y+step<=50);
    const a = h[i], b = h[i+step], c = h[i+step*51], d = h[i+step*52];
    for (let v=0; v<=step; v++) for (let u=0; u<=step; u++) {
      const expected = u+v<=step ? a*(step-u-v)+b*u+c*v : d*(u+v-step)+b*(step-v)+c*(step-u);
      assert.equal(h[i+u+51*v]*step, expected);
    }
  }
}
{
  // Shared floor corners may be reused. A seam in paint or shading must
  // survive even at identical positions, including the 32 to 16 bit switch.
  const g = surfaceData(paint, false), top = [[0,0,0],[0,0,1],[1,0,0]];
  for (let i=0; i<22000; i++) g.face(top,0xffffff);
  g.face(top,0xff0000);
  g.face([top[0],top[2],top[1]],0xffffff);
  const a = pack(g).value, {value:b, move} = pack(g,true);
  assert.ok(a.ix instanceof Uint32Array && b.ix instanceof Uint16Array);
  assert.equal(b.p.length, 9*3);
  assert.equal(a.ix.length, b.ix.length);
  assert.equal(new Set(move).size, 4);
  for (const key of ['p','normal','c']) {
    assert.ok(move.includes(b[key].buffer));
    for (let j=0; j<a.ix.length; j++) for (let k=0; k<3; k++)
      assert.equal(a[key][3*a.ix[j]+k], b[key][3*b.ix[j]+k]);
  }
}
const keys=new Set(),areas=new Map(),doors=[],sources=new Set();
let area=0,maxError=0;
for(const [x,z,h,polys,marks,rail,sq,axes] of cells){
  for(const [i,normal] of Object.entries(axes||{})){
    assert([31,32].includes(polys[i][0]));
    assert(Math.abs(Math.hypot(...normal)-1)<1e-6);
  }
  assert(!keys.has(x+','+z));keys.add(x+','+z);
  checkSurface(getMeter(x,z));
  assert.equal(getMeter(x,z).length,2601);assert.equal(h.length,36);assert(h.every(Number.isFinite));
  assert(sq>=0&&sq<=2500);area+=sq;
  for(const [kind,id,...rings] of polys){
    assert(kind>=0&&kind<=40);
    if(id)sources.add(id);
    for(const loop of rings){
      assert(loop.length>=6&&loop.length%2===0);
      assert(loop.every(n=>Number.isInteger(n)&&n>=0&&n<=5000));
    }
  }
  for(const [kind,a,b,v] of marks){if(kind>=11&&kind<=14)doors.push([kind,x*50+a/100,z*50+b/100]);if(kind===1)assert(v>=4&&v<=17);}
  for(const r of rail)assert.equal(r.length,4);
  for(const [u,v] of [[0,0],[50,50],[17.2,31.3],[49.3,39.7]]){
    maxError=Math.max(maxError,Math.abs(tileHeight(getMeter(x,z),u,v)-heightAt(50*x+u,50*z+v)));
  }
  areas.set(Math.floor(x/5)+','+Math.floor(z/5),[x*50,z*50]);
}
const survey=readFileSync(new URL('../scripts/yeouido-survey.csv',import.meta.url),'utf8').trimEnd().split(/\r?\n/).slice(1);
assert.equal(survey.length,477);
const surveyed=new Set();
let adjacent=0;
for(const [i,line] of survey.entries()){
  const [id,x,z,status,k,kDate,,n,nDate]=line.split(',');
  assert.equal(Number(id),i);
  const key=x+','+z;
  assert(keys.has(key)&&!surveyed.has(key));
  surveyed.add(key);
  for(const date of [kDate,nDate])assert.match(date,/^20\d\d-(0[1-9]|1[0-2])$/);
  assert(['칸 안 추정','인접 칸'].includes(k));
  assert(['칸 안 추정','인접 칸','항공 제외'].includes(n));
  assert.equal(status,[k,n].includes('칸 안 추정')?'칸 안 추정':'인접 칸만');
  if(status==='인접 칸만')adjacent++;
}
assert.equal(adjacent,5);
const fixtures=cells.flatMap(c=>c[4]);
// Surveyed trunks and poles are separate from the park's generated trees.
// Keep the stair rails (26) and the trees just beyond the upper landing.
{
  let rails=0,trees=0;
  for(const [i,j,,,marks] of cells)for(const [k,u,v] of marks){
    const x=i*50+u/100,z=j*50+v/100,[s,w]=mulbitLocal(x,z);
    if(s < -50||s > -12||Math.abs(w)>24)continue;
    if(k===26)rails++;
    if(k===1)trees++;
    if(![1,2,23,28,29].includes(k))continue;
    const side=12.25+(-22-s)/4;
    const tread=s>=-22?w>=-20.5&&w<=19.5:
      s>=-44&&((w>=12&&w<=20)||(w>=side&&w<=side+5));
    assert(!tread,'blocked Mulbit step at '+[x,z]);
  }
  assert(rails>0&&trees>0);
}
assert.equal(fixtures.filter(([k])=>k===17).length,1);
for(const k of [4,5,6,7,8,9,10,15,16,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34])assert(fixtures.some(([kind])=>kind===k));
for(const mark of fixtures.filter(([kind])=>kind===26)){
  assert(mark.every(Number.isFinite));
  assert(mark[4]>0&&mark[4]<=1.62);
  assert([0,1].includes(mark[5]));
}
assert(sources.has(1103219397)&&sources.has(1103219398)&&sources.has(628566353));
assert(Math.abs(area-1424265)<5);
assert(maxError<.011);
assert.equal(doors.length,4);
for(const [kind,x,z] of [[11,-4030.09,4387],[12,-4014.09,4375.67],[14,-3991.6,4423.66]]){
  assert(doors.some(([k,a,b])=>k===kind&&Math.hypot(a-x,b-z)<.1));
}
const coverage=new Set(cells.flatMap(c=>c[3].map(r=>r[0])));
for(let i=27;i<=40;i++)assert(coverage.has(i));
const shared=new Map();
for(const [x,z,h,,marks] of cells){
  for(let j=0;j<=50;j++)for(let i=0;i<=50;i++){
    if(j%10 && i%10)continue;
    const id=[x*50+i,z*50+j].join(','),y=getMeter(x,z)[j*51+i];
    if(shared.has(id))assert.equal(shared.get(id),y);
    shared.set(id,y);
    assert(Math.abs(y/100-heightAt(x*50+i,z*50+j))<.011);
  }
  for(const m of marks){
    assert(m.every(Number.isFinite));
    if(m[0]>=30&&m[0]<=33)assert(m[4]>0&&m[4]<=3.61);
  }
}
assert(cells.some(([x,z,,,m])=>x===-76&&z===89&&m.some(([k])=>k===34)));

assert(doors.some(([k,x,z])=>k===13&&Math.hypot(x+3979.64,z-4408.68)<.1));
assert(sources.has(617983159)&&sources.has(473697340));
// The shared worker completes asynchronously. Cross each centre once,
// checking every fixture even though distant batches have now been released.
function checkRange(x,z,r){
  for(let i=0;i<64;i++){
    const a=i*Math.PI/32;
    assert(nearYeouido(x+r*Math.sin(a),z+r*Math.cos(a)),[x,z,r,i].join(','));
  }
}
for(const key of areas.keys()){
  const [x,z]=key.split(',').map(Number);
  checkRange(x*250+125,z*250+125,615);
}
for(let i=0;i<256;i++){
  const {x,z}=cruisePose(circuitSeconds*i/256);
  checkRange(x,z,1170);
}
assert(!nearYeouido(-6600,5900));
assert(!nearYeouido(-2220,2790));
assert(!nearYeouido(-1880,4330));
assert(nearYeouido(-1880,4330,200));
// A 250 m patch can reach across the view. A turn hides one end at
// a time. Check the actual index runs with and without WEBGL_multi_draw.
function checkPaving(m,key){
  const g=m.geometry,{index}=g,pos=g.attributes.position;
  const version=index.version,stride=index.array.BYTES_PER_ELEMENT;
  const camera=new T.PerspectiveCamera(65,844/390,.1,5000);
  camera.position.set(-4659,18.2,4505);
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  const at=(v,j)=>v.fromBufferAttribute(pos,index.getX(j));
  function triangle(i){at(a,i);at(b,i+1);at(c,i+2);}
  for(let i=0;i<index.count;i+=3){
    triangle(i);
    if(a.equals(b)||a.equals(c)||b.equals(c))assert.fail('coincident paving corners at '+i);
  }
  function draw(yaw,multi){
    camera.rotation.set(8*Math.PI/180,yaw*Math.PI/180,0,'YXZ');
    camera.updateMatrixWorld();
    const view=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(m.matrixWorld);
    const planes=new T.Frustum().setFromProjectionMatrix(view).planes;
    m.onBeforeRender({extensions:{has:()=>multi}},scene,camera,g);
    let first,end=0,used=0;
    function outside(from,to){
      for(let i=from;i<to;i+=3){
        triangle(i);
        let hidden=false;
        for(const plane of planes){
          if(plane.distanceToPoint(a)<0&&plane.distanceToPoint(b)<0&&plane.distanceToPoint(c)<0){
            hidden=true;
            break;
          }
        }
        if(!hidden)assert.fail('visible pavement missing at '+i);
      }
    }
    for(let i=0;i<m._multiDrawCount;i++){
      const start=m._multiDrawStarts[i]/stride,n=m._multiDrawCounts[i];
      assert.equal(start%3,0);assert.equal(n%3,0);
      assert(start>=end&&n>0&&start+n<=index.count);
      outside(end,start);
      first??=start;
      end=start+n;used+=n;
    }
    outside(end,index.count);
    m.onAfterRender(null,scene,camera,g);
    assert.deepEqual(g.drawRange,{start:0,count:Infinity});
    assert.equal(m._multiDrawCount,1);
    assert.equal(m._multiDrawStarts[0],0);
    assert.equal(m._multiDrawCounts[0],index.count);
    assert.equal(index.version,version);
    return {first,end,used,total:index.count};
  }
  for(const multi of [true,false]){
    if(key==='-18,16'){
      const west=draw(30,multi),east=draw(270,multi),front=draw(0,multi);
      assert(west.used>0&&west.used<west.total/2&&west.first===0);
      assert(east.first>0&&east.end===east.total);
      assert.equal(front.used,front.total);
    }else assert.equal(draw(60,multi).used,0);
  }
}

const scene=new T.Scene(),before=scene.onBeforeRender;
const park=createYeouido(T,scene,getMeter);
const seenBatches=new Set(),seenCars=new Set(),treesInPark=fixtures.filter(([k])=>k===1).length;
let carCount=0,peak=0;
// The runtime first acquires the survey, then builds the nearest group.
park.update(.016,{x:-4318,z:3957});
await park.pending;
for(const key of areas.keys()){
  const [i,j]=key.split(',').map(Number),p={x:i*250+125,z:j*250+125};
  park.update(.016,p);
  await park.pending;
  for(const m of scene.children){
    if(m.name.startsWith('yeouido-grid-trunks')){
      assert(m.count<=m.instanceMatrix.count && m.instanceMatrix.count<treesInPark/2);
      const a=m.instanceMatrix.array;
      for(let q=0;q<m.count;q++){
        const x=a[q*16+12],z=a[q*16+14],i=Math.floor(x/50),j=Math.floor(z/50);
        const h=getMeter(i,j);
        assert(h && a[q*16+13]>=4.4-1e-5);
        assert(Math.abs(a[q*16+13]-tileHeight(h,x-i*50,z-j*50))<.005);
      }
    }
    if(m.name.startsWith('yeouido-grid-')&&!m.isInstancedMesh){
      assert(m.geometry.attributes.position.array.every(Number.isFinite));
      assert(m.geometry.attributes.normal.array.every(Number.isFinite));
      assert(m.geometry.attributes.normal.normalized && m.geometry.attributes.color.normalized);
      seenBatches.add(m.name);
    }
    if(m.name.startsWith('yeouido-grid-cars-')){
      assert(m.instanceMatrix.array.every(Number.isFinite));
      const {start,count}=m.geometry.drawRange;
      assert(count>0 && count%3===0 && start+count<=m.geometry.index.count);
      if(!seenCars.has(m.name)){seenCars.add(m.name);carCount+=m.count;}
    }
  }
  const pavement=scene.getObjectByName('yeouido-grid-'+key);
  assert(pavement?.visible,key);
  // An unbiased grid can lose the zebra stripes over the worker road
  // on the Seogang approach, especially at phone resolutions.
  for(const [k,v] of Object.entries(roadDepth))
    assert.equal(pavement.material[k],v,key+' should match the road '+k);
  if(key==='-18,16'||key==='-19,16')checkPaving(pavement,key);
  peak=Math.max(peak,scene.children.filter(m=>m.name.startsWith('yeouido-grid-')&&!m.isInstancedMesh).length);
}
assert.equal(seenBatches.size,areas.size);
// The car park west of Mulbit sits at the far edge of its 250 m group.
// Keep its poses, but do not draw every spoke from the plaza.
{
  const p={x:-4404,z:3994};
  const name='yeouido-grid-cars--19,15-0';
  for(let i=0;i<24 && !scene.getObjectByName(name)?.visible;i++){
    park.update(.016,p);
    await park.pending;
  }
  const car=scene.getObjectByName(name);
  assert(car?.visible);
  const {drawRange}=car.geometry, poses=car.instanceMatrix.array.slice();
  const far=drawRange.start;
  assert(far>0 && drawRange.count<far);
  const xs=[],zs=[];
  for(let i=0;i<car.count;i++){xs.push(poses[16*i+12]);zs.push(poses[16*i+14]);}
  const edge=Math.max(...xs),z=zs[xs.indexOf(edge)];
  for(const [offset,detail] of [[134,false],[112,true],[134,true],[164,false],[134,false],[0,true]]){
    park.update(.016,{x:edge+offset,z});
    assert(car.visible && car.parent);
    assert.equal(drawRange.start,detail?0:far);
    assert.equal(drawRange.count,detail?far:car.geometry.index.count-far);
    assert.deepEqual(car.instanceMatrix.array,poses);
    await park.pending;
  }
}
// Both tree batches follow the same calendar, including outside the pool
// area. Changing level of detail must not clone or lose a tree.
const now=Date.now;
try{
  const p={x:-4318,z:3957};
  const tree=k=>scene.getObjectByName('yeouido-grid-'+k);
  const trunks=[tree('trunks'),tree('trunks-far')],leaves=[tree('foliage'),tree('foliage-far')];
  assert(trunks.every((m,i)=>m.instanceMatrix===leaves[i].instanceMatrix));
  Date.now=()=>Date.UTC(2026,0,3,3);
  park.update(.016,p);
  assert(trunks.every(m=>m.visible && m.count>0));
  assert(leaves.every(m=>!m.visible));
  const poses=new Set();
  for(const m of trunks){
    const a=m.instanceMatrix.array;
    for(let i=0;i<m.count;i++)poses.add(a[i*16+12]+','+a[i*16+14]);
  }
  assert.equal(poses.size,trunks[0].count+trunks[1].count);
  assert(trunks[1].geometry.index.count<trunks[0].geometry.index.count);
  Date.now=()=>Date.UTC(2026,6,4,3);
  park.update(.016,p);
  assert(leaves.every((m,i)=>m.visible && m.count===trunks[i].count));
  await park.pending;
}finally{Date.now=now;}

// Turning away and back within the overlap cannot change the model.
// When a shadow pass needs all trees, keep the distance choice for later.
{
  const batch=()=>({visible:true,count:1,instanceMatrix:new T.InstancedBufferAttribute(new Float32Array(48),16)});
  const near=batch(),far=batch(),v=instanceView([near],1,Infinity,[far]);
  v.reset(1);
  const eye=new T.Matrix4().elements;
  function at(d,visible,n,f,casters=false){
    eye[12]=d;
    const plane={normal:{x:1,y:0,z:0},constant:visible?1:-3};
    v.draw(Array(6).fill(plane),eye,casters);
    assert.deepEqual([near.count,far.count,far.visible],[n,f,!!f]);
    for(const m of [near,far])if(m.count)assert.deepEqual(m.instanceMatrix.updateRanges,[{start:0,count:16}]);
  }
  at(150,true,1,0); at(169,true,0,1);
  at(150,false,0,0); at(150,true,0,1);
  near.castShadow=true;
  at(150,false,1,0,true); at(150,true,0,1);
  at(143,true,1,0); at(150,true,1,0);
  // A second town update may replace a shorter batch before either upload.
  v.reset(2);
  assert.deepEqual(near.instanceMatrix.updateRanges,[{start:0,count:32}]);
  v.reset(3);
  assert.deepEqual(near.instanceMatrix.updateRanges,[]);
}

// A rotating eye may trim rows, never tint a different tree or remove
// an offscreen shadow caster. An array camera gets the full set.
const eyes=new T.PerspectiveCamera(56,1.5,.1,1500);
const renderer={shadowMap:{enabled:false}},all=()=>({isArrayCamera:true});
const sample=scene.children.filter(m=>m.name==='yeouido-trunks'||m.name==='yeouido-cherries'||m.name.startsWith('yeouido-grid-trunks'));
const rows=sample.map(m=>[m.count,m.instanceMatrix.array.slice(),m.instanceColor?.array.slice()]);
const pair=['trunks','cherries'].map(k=>scene.getObjectByName('yeouido-'+k));
const far=pair.map(m=>scene.getObjectByName(m.name+'-far'));
const leaf=pair[1].material.map;
let sprays=0,reduced=0;
assert(leaf && far[1].material.map===leaf);
for(const k of ['foliage','foliage-far'])assert.equal(scene.getObjectByName('yeouido-grid-'+k).material.map,leaf);
leaf.addEventListener('dispose',()=>sprays++);
const map=scene.getObjectByName('yeouido-grid--18,15');
assert(map?.isBatchedMesh);
let smaller=0,trimmed=0,disposed=0;
for(const a of [map._matricesTexture,map._indirectTexture])a.addEventListener('dispose',()=>disposed++);
for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
  eyes.position.set(-4318,11,3957);
  eyes.lookAt(-4318+dx,11,3957+dz);
  eyes.updateMatrixWorld();
  scene.onBeforeRender(renderer,scene,eyes);
  for(const [i,m] of sample.entries()){
    const [n,a,c]=rows[i];
    if(m.count<n)smaller++;
    let j=0;
    for(let k=0;k<m.count;k++){
      const x=m.instanceMatrix.array[16*k+12],z=m.instanceMatrix.array[16*k+14];
      while(j<n && (x!==a[16*j+12]||z!==a[16*j+14]))j++;
      assert(j<n);
      if(c)assert.deepEqual(m.instanceColor.array.subarray(k*3,k*3+3),c.subarray(j*3,j*3+3));
      j++;
    }
  }
  // Each distance uses the same transform and tints as the authored row.
  const positions=new Set();
  for(const level of [pair,far]){
    assert.equal(level[0].instanceMatrix,level[1].instanceMatrix);
    assert.equal(level[0].count,level[1].count);
    for(let k=0;k<level[0].count;k++){
      const matrix=level[0].instanceMatrix.array.subarray(16*k,16*k+16);
      const id=matrix[12]+','+matrix[14];
      assert(!positions.has(id));positions.add(id);
      for(const [i,m] of level.entries()){
        const [n,a,c]=rows[sample.indexOf(pair[i])];
        let j=0;
        while(j<n && (matrix[12]!==a[16*j+12]||matrix[14]!==a[16*j+14]))j++;
        assert(j<n);
        assert.deepEqual(m.instanceMatrix.array.subarray(16*k,16*k+16),a.subarray(16*j,16*j+16));
        assert.deepEqual(m.instanceColor.array.subarray(3*k,3*k+3),c.subarray(3*j,3*j+3));
      }
    }
  }
  reduced+=far[0].count;
  map.onBeforeRender(renderer,scene,eyes);
  const index=map.geometry.index, stride=index.array.BYTES_PER_ELEMENT;
  let end=0,drawn=0;
  for(let i=0;i<map._multiDrawCount;i++){
    const start=map._multiDrawStarts[i]/stride,count=map._multiDrawCounts[i];
    assert(start>=end && !(start%3) && count>0 && !(count%3));
    end=start+count;
    assert(end<=index.count);
    drawn+=count;
  }
  if(drawn<index.count)trimmed++;
}
assert(smaller&&trimmed&&reduced);
assert(far.every((m,i)=>m.geometry.index.count<pair[i].geometry.index.count));
try{
  Date.now=()=>Date.UTC(2026,0,3,3);
  park.update(.016,{x:-4318,z:3957});
  assert(!pair[1].visible && !far[1].visible);
}finally{Date.now=now;}
pair[0].castShadow=renderer.shadowMap.enabled=true;
scene.onBeforeRender(renderer,scene,eyes);
assert.equal(pair[0].count,rows[sample.indexOf(pair[0])][0]);
assert(far.every(m=>!m.visible&&!m.count));
scene.onBeforeRender(renderer,scene,all());
for(const [i,m] of sample.entries()){
  const [n,a,c]=rows[i];
  assert.equal(m.count,n);
  assert.deepEqual(m.instanceMatrix.array.subarray(0,n*16),a.subarray(0,n*16));
  if(c)assert.deepEqual(m.instanceColor.array,c);
}
map.onBeforeShadow(renderer,null,eyes,all());
assert.equal(map._multiDrawCount,1);
assert.equal(map._multiDrawCounts[0],map.geometry.index.count);

assert(seenCars.size>0);
assert.equal(carCount,fixtures.filter(([k])=>k===18).length);
assert(peak<32,'Retained a distant terrain group');
const attached=scene.children.filter(m=>m.name.startsWith('yeouido-grid-')&&!m.isInstancedMesh);
park.update(.016,{x:0,z:0});
assert(attached.length && attached.every(m=>!m.visible&&!m.parent));
assert(!scene.children.some(m=>m.name.startsWith('yeouido-grid-cars-')));
park.update(.016,{x:-4318,z:3957});
const late=park.pending;
assert(late);
park.dispose();
assert.equal(disposed,2);
assert.equal(sprays,1);
assert(!map._matricesTexture && !map._indirectTexture && !map._multiDrawStarts && !map._multiDrawCounts);
assert.equal(scene.onBeforeRender,before);
await late;
assert.equal(scene.children.length,0);
// A region can be gone by the time the survey's group list arrives.
{
  let started=0;
  const stale=buildGrid(T,scene,{},()=>{started++;},[],getMeter);
  stale.update({x:-4318,z:3957},.016);
  const reply=stale.pending;
  assert(reply);
  stale.dispose();
  await reply;
  assert.equal(started,0);
  assert.equal(scene.children.length,0);
}
// Discard late imports, keep the ship controls live for a passenger,
// and release the entire visit when the player teleports away.
{
  const loads=[],scene=new T.Scene(),near={x:-4318,z:3957},away={x:0,z:0};
  const region=createYeouidoVisit({THREE:T,scene,getMeter},()=>new Promise(resolve=>loads.push(resolve)));
  region.update(.016,away);
  assert.equal(loads.length,0);
  region.update(.016,near);
  region.update(.016,near);
  region.update(.016,{x:-1880,z:4330});
  assert.equal(loads.length,1);
  region.update(.016,away);
  region.update(.016,near);
  assert.equal(loads.length,2);
  loads[0]({prepareYeouido});
  await Promise.resolve();
  assert.equal(scene.children.length,0);
  let dropped=0,steps=0;
  const ride={area:'deck'};
  loads[1]({*prepareYeouido(){return {ride,update(){steps++;},dispose(){dropped++;}};}});
  await Promise.resolve();
  region.update(.016,near);
  assert.equal(region.ride,ride);
  region.update(.016,away);
  assert.equal(steps,2);
  ride.area='';
  region.update(.016,away);
  assert(!region.ride);
  assert.equal(dropped,1);
  region.update(.016,near);
  region.dispose();
  loads[2]({prepareYeouido});
  await Promise.resolve();
  assert.equal(scene.children.length,0);
  assert.equal(dropped,1);
}
// Leave while one worker job is in flight and enter again. The older reply
// must neither release the waiting gate nor supply buffers to a new visit.
{
  const jobs=[],near={x:-3520,z:4500},away={x:10,z:10};
  let cancelled=0;
  function* prepareYeouido(){
    try{
      const name=yield new Promise(resolve=>jobs.push(resolve));
      return {ride:{name},update(){},dispose(){}};
    }finally{cancelled++;}
  }
  const region=createYeouidoVisit({THREE:T,scene},async()=>({prepareYeouido}));
  async function start(){
    region.update(.016,near);
    await Promise.resolve();
    region.update(.016,near);
  }
  await start();
  region.update(.016,away);
  assert.equal(cancelled,1);
  await start();
  assert.equal(jobs.length,2);
  jobs[0]('obsolete');
  await Promise.resolve();
  region.update(.016,near);
  assert(!region.ride);
  jobs[1]('return');
  await Promise.resolve();
  region.update(.016,near);
  assert.equal(region.ride.name,'return');
  region.dispose();
  assert.equal(cancelled,2);
}
// Cancel both before and after the cruise is assembled. Nothing becomes
// visible until the last step, and the generator owns partial geometry.
for(const n of [1,15]){
  const world=new T.Scene(),stages=prepareYeouido(T,world,getMeter);
  for(let i=0;i<n;i++)assert(!stages.next().done);
  assert.equal(world.children.length,0);
  assert(stages.return().done);
  assert.equal(world.children.length,0);
}
console.log({tiles:cells.length,parkTiles:cells.filter(c=>c[6]>0).length,area,maxError,groups:areas.size});
