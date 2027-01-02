// By default exercise a real park, the plaza, both DEM diagonals and
// failure/re-entry. --country uses the largest park owners in all seven
// source cities and both sides of the plaza. --all visits every owner.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ray,Vector3} from 'three';
import {ChunkCollider,initTerrainOverview,sampleTri} from '../src/streamer.js';
import {hash,isBldg,pip,run} from '../src/street-props.js';
import {chunkSpecies} from '../src/tree-species.js';
import {make} from '../public/props/small-parks.js';
import {SMALL_PARKS} from '../public/props/small-parks-data.js';
import {make as makeSquare} from '../public/props/plaza-sites.js';
import {SITES} from '../public/exhibits/places.js';
import {frameOf,gangway,buildRamp} from '../public/exhibits/frame.js';
import {kindsOf} from '../public/exhibits/kinds.js';
import {sculpt} from '../public/nature/kit.js';
import {manifest,openMap} from '../tools/pc/world/terrain.mjs';
import {localWorker} from '../tools/pc/world/local-worker.mjs';
import {roadLighting} from '../tools/pc/world/lamps.mjs';
import {placements} from '../tools/pc/world/landmarks.mjs';
import {shopRooms} from '../tools/pc/world/shop-rooms.mjs';
import {fitStreetTrees} from '../tools/pc/world/tree-clearance.mjs';
import {sampleSites,siteFinish} from '../tools/pc/world/site-surfaces.mjs';
import {pedStreets,hasPedStreets,pedNeighbours} from '../tools/pc/world/ped-streets.mjs';
import {marketSites,hasMarketSites} from '../tools/pc/world/market-sites.mjs';
import {stationSites,hasStationSites} from '../tools/pc/world/station-sites.mjs';
import {shopfrontSites,hasShopfrontSites} from '../tools/pc/world/shopfront-sites.mjs';
import {footprint} from '../tools/pc/world/ped-surface.mjs';
import {groundPaint,parkGround} from '../tools/pc/world/park-paving.mjs';
import {fixedParkObstacles} from '../tools/pc/world/park-clearance.mjs';
import {parkSites,hasParkSites,parkNeighbours,clearParkGrass} from '../tools/pc/world/park-fixtures.mjs';
import {parkSeat,benchAsset,stoneAsset} from '../tools/pc/world/park-seats.mjs';

const deps={hash,isBldg,pip,run},source=make(deps),BY=source.index(SMALL_PARKS);
const square=makeSquare(deps),sites=square.sitesOf(manifest.origin);
const owners=new Map(),cities=new Set(),utc=Date.UTC(2026,8,12,5);
const all=process.argv.includes('--all'),country=all || process.argv.includes('--country');
function own(x,z,amount=0) {
  const tx=Math.floor(x/2),tz=Math.floor(z/2),key=tx+'_'+tz;
  if(manifest.chunks[x+','+z]) return;
  if(!owners.has(key)) owners.set(key,{ring:new Set(),amount:0});
  const o=owners.get(key);
  o.amount+=amount;
  for(let i=x-1;i<=x+1;i++) for(let j=z-1;j<=z+1;j++)
    if(Math.floor(i/2)!==tx || Math.floor(j/2)!==tz) o.ring.add(i+','+j);
}
for(const [x,z,,city] of SMALL_PARKS) {
  own(Math.floor(x/500),Math.floor(z/500),1);
  cities.add(city);
}
for(const {box:[a,b,c,d]} of sites) for(let i=Math.floor(a/500);i<=Math.floor(c/500);i++)
  for(let j=Math.floor(b/500);j<=Math.floor(d/500);j++) own(i,j);
assert.equal(cities.size,7);
assert.equal(SMALL_PARKS.length,462);
assert.equal(owners.size,134);
for(const [key,{ring}] of owners) {
  const [x,z]=key.split('_').map(Number);
  assert(hasParkSites(x,z));
  assert.deepEqual(parkNeighbours(x,z),ring);
}
for(const [tx,tz] of [[0,0],[183,267],[-400,-51],[NaN,0]]) {
  assert(!hasParkSites(tx,tz));
  assert.equal(parkNeighbours(tx,tz).size,0);
  assert.deepEqual(parkSites({tx,tz,heightAt:assert.fail,surfaceAt:assert.fail}),[]);
}

// Rasterize the finished tops independently of the source runs. Every
// exterior metre must have exactly one outward facing strip, even around
// holes and where the terrain diagonal changes under a straight boundary.
function checkBank({pos,norm,idx,siteTags},ctx) {
  const filled=new Set(),boundary=new Set(),key=(x,z)=>x*1000000+z;
  const ox=ctx.tx*1000,oz=ctx.tz*1000;
  for(let k=0;k<idx.length;k+=3) {
    const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3;
    const x=pos[a],z=pos[a+2],u=pos[b],v=pos[b+2];
    if(norm[a+1]!==0) {
      if(![35,37].includes(siteTags[2*idx[k]])) continue;
      const s=pos[c],t=pos[c+2],area=(u-x)*(t-z)-(s-x)*(v-z);
      for(let p=Math.floor(Math.min(x,u,s))+.5;p<Math.max(x,u,s);p++)
        for(let q=Math.floor(Math.min(z,v,t))+.5;q<Math.max(z,v,t);q++) {
          const r=((p-x)*(t-z)-(q-z)*(s-x))/area,w=((u-x)*(q-z)-(v-z)*(p-x))/area;
          if(r>=-.0001 && w>=-.0001 && w+r<=1.0001) filled.add(key(p,q));
        }
      continue;
    }
    assert.deepEqual([...idx.subarray(k,k+6)],[a/3,b/3,b/3+1,a/3,b/3+1,a/3+1]);
    const m=Math.hypot(u-x,v-z),sx=(u-x)/m,sz=(v-z)/m;
    assert(Number.isInteger(m) && m>0 && sx*sz===0);
    for(const i of [a,b,a+3,b+3]) {
      assert(norm[i+1]===0 && norm[i]*sz-norm[i+2]*sx>.7);
      assert(Math.abs(Math.hypot(norm[i],norm[i+2])-1)<.00001);
      assert.equal(siteTags[2*i/3],37);
      assert.equal(siteTags[2*i/3+1],2/4096);
    }
    assert(pos[a+3]===x && pos[a+5]===z && pos[b+3]===u && pos[b+5]===v);
    const grid=ctx.surfaceAt?.(ox+x+.5*(sx-sz),oz+z+.5*(sz+sx));
    for(let j=0;j<=m;j++) {
      const px=x+sx*j,pz=z+sz*j;
      const h=grid?sampleTri(grid.heights,grid.n,grid.n,grid.x0,grid.z0,grid.cell,px+ox,pz+oz,grid.cover):
        ctx.heightAt(px+ox,pz+oz);
      const top=pos[a+1]+(pos[b+1]-pos[a+1])*j/m,foot=pos[a+4]+(pos[b+4]-pos[a+4])*j/m;
      assert(Math.abs(top-h-.04)<.0003 && Math.abs(foot-h+.01)<.0003);
      if(j===m)break;
      const id=key(px+sx*.5,pz+sz*.5);
      assert(filled.has(id+key(-sz*.5,sx*.5)));
      assert(!filled.has(id+key(sz*.5,-sx*.5)));
      assert(!boundary.has(id));
      boundary.add(id);
    }
    k+=3;
  }
  for(const id of filled) for(const d of [1,-1,1000000,-1000000])
    assert.equal(!filled.has(id+d),boundary.has(id+d*.5));
}

function checkGround(part,ctx,offset) {
  const {pos,idx,norm}=part;
  if(part.siteTags) checkBank(part,ctx);
  let area=0;
  for(let i=0;i<idx.length;i+=3) {
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    if(part.siteTags && norm[a+1]===0) continue;
    const x=ctx.tx*1000+(pos[a]+pos[b]+pos[c])/3,z=ctx.tz*1000+(pos[a+2]+pos[b+2]+pos[c+2])/3;
    const y=(pos[a+1]+pos[b+1]+pos[c+1])/3,h=ctx.heightAt(x,z);
    const measure=(pos[c]-pos[a])*(pos[b+2]-pos[a+2])-(pos[b]-pos[a])*(pos[c+2]-pos[a+2]);
    assert(measure>0 && norm[a+1]>0,'upward nondegenerate floor');
    area+=measure/2;
    assert(offset.some(t=>Math.abs(y-h-t)<.0004),'top must conform to the actual terrain at '+[x,z]);
    assert(ctx.coverAt?.(x,z)!==3,'park surface over water at '+[x,z]);
    assert(!ctx.coll?.hits({x,z},.000001),'park surface in a building at '+[x,z]);
    for(const coll of [ctx.coll,ctx.centreCollider]) if(coll)
      assert(!coll.kindAt(x,z,false,h),'road surface covered at '+[x,z]);
  }
  return area;
}

// A narrow painted line spans the regular and shoreline-flipped cells.
{
  const g={x0:0,z0:0,n:3,cell:10,heights:[1,2,3,4,1,0,0,1,2],cover:[3,0,0,0,3,0,0,0,0]};
  const ctx={tx:0,tz:0,surfaceAt:()=>g,heightAt:(x,z)=>sampleTri(g.heights,3,3,0,0,10,x,z,g.cover)};
  const rect=footprint({x:10,z:9,yaw:1.3,s:[.18,.02,17]});
  const {key,part}=groundPaint(ctx,'line',tile=>tile(rect,[.4,.5,.6],0,.028));
  assert.equal(key,'line');
  assert(Math.abs(checkGround(part,ctx,[.028])-.18*17)<.0001);
  assert.equal(groundPaint(ctx,'empty',()=>{}),undefined);
}

// A narrow sidewalk can miss all four plate corners and the centre yet
// cover one complete emitted face's centroid. Preserve the opposite face.
{
  const ctx={tx:0,tz:0,heightAt:()=>0};
  const plate={x:2,z:2,yaw:0,col:[.5,.4,.3],s:[2,.17,2]};
  const full=parkGround(ctx,[],[plate],()=>true,{plates:0});
  const {idx,pos}=full.part;
  const x=(pos[idx[0]*3]+pos[idx[1]*3]+pos[idx[2]*3])/3;
  const z=(pos[idx[0]*3+2]+pos[idx[1]*3+2]+pos[idx[2]*3+2])/3;
  const half=parkGround(ctx,[],[plate],(a,b)=>Math.hypot(a-x,b-z)>.1,{plates:0});
  assert.equal(checkGround(full.part,ctx,[.04]),4);
  assert.equal(checkGround(half.part,ctx,[.04]),2);
}

// Touching corners must not average opposite normals. One missing central
// cell needs a closed ring, while a seam between strips has no side at all.
{
  const patch={id:1,hubs:[],tints:new Map()},col=[.1,.3,.04],stats={};
  const strip=(x,z,w)=>({x:x+w/2,z:z+.5,s:[1.02,.3,w+.02],p:0,patch,col});
  const rows=[strip(7,4,3),strip(7,5,3),strip(7,6,3),strip(10,7,1)];
  const g={x0:0,z0:0,n:3,cell:10,heights:[1,2,3,4,1,0,0,1,2],cover:[3,0,0,0,3,0,0,0,0]};
  const ctx={tx:0,tz:0,surfaceAt:()=>g,heightAt:(x,z)=>sampleTri(g.heights,3,3,0,0,10,x,z,g.cover)};
  const canPaint=(x,z)=>x!==8.5 || z!==5.5;
  const result=parkGround(ctx,rows,[],canPaint,stats);
  assert.equal(stats.cells,9);
  const shown=siteFinish(result.part,utc);
  assert.equal(checkGround(shown,ctx,[.04]),9);
  assert.deepEqual(result,parkGround(ctx,rows,[],canPaint,{}));
  assert(shown.norm.every(Number.isFinite));

  // The two DEMs at 142_189 / 142_190 can differ by 30 cm on the same
  // edge. In either order both tops and outside strips follow their own
  // mesh. The source collision query continues to pick the south owner.
  const bank=height=>({x0:0,z0:990,n:4,cell:10,heights:Array(16).fill(height),cover:Array(16).fill(2)});
  const north=bank(65.4),south=bank(65.7);
  const seam={tx:0,tz:1,surfaceAt:(x,z)=>z<1000?north:south,heightAt:(x,z)=>z<1000?65.4:65.7};
  const halves=[strip(3,999,3),strip(3,1000,3)];
  for(const order of [halves,halves.toReversed()]) {
    const part=siteFinish(parkGround(seam,order,[],()=>true,{}).part,utc);
    assert.equal(checkGround(part,seam,[.04]),6);
    const levels=new Set();
    for(let i=0;i<part.pos.length;i+=3) if(part.pos[i+2]===0 && part.norm[i+1]>.99)
      levels.add(Math.round(part.pos[i+1]*100));
    assert.deepEqual(levels,new Set([6544,6574]));
    assert.equal(seam.heightAt(4,1000),65.7);
  }
}

const empty={tx:180,tz:275,coll:new ChunkCollider(),roads:[],trees:[],parkTrees:[],
  heightAt:()=>6,coverAt:()=>2};
const original=[];
for(let i=360;i<=361;i++) for(let j=550;j<=551;j++)
  original.push(...source.place({tx:i,tz:j,BY,H:empty.heightAt,bAt:()=>[],rd:()=>false,
    smooth:true,flush:true,lamps:true}));
let demo;
const prior=parkSites({...empty,inspect:r=>demo=r}),before=structuredClone(empty.parkTrees);
for(const {source:boxes} of demo.groups) for(const it of boxes)
  assert(original.some(a=>JSON.stringify(a)===JSON.stringify(it)),'retain original source boxes and tree transforms');
assert(demo.stats.pavilion && demo.stats.gym && demo.stats.lamp && before.length);
assert.deepEqual(parkSites(empty),prior);
assert.deepEqual(empty.parkTrees,before);
let visited=0;
assert.throws(()=>parkSites({...empty,heightAt:()=>{
  if(++visited===80) throw Error('late DEM');return 6;
}}),/late DEM/);
assert.equal(visited,80);
assert.deepEqual(empty.parkTrees,before,'a partial attempt must not publish trees');
assert.deepEqual(empty.trees,[]);
assert.deepEqual(parkSites(empty),prior);
const [{x,z,y}]=demo.groups.find(g=>g.type==='pavilion').items;
const loc={location:[(275000-z)*100,(x-180000)*100,y*100],scale:[1,1,1],asset:'models/park-bench-lamp'};
{
  // The original soil zone is still present when a pavilion is rejected.
  // The source east/south transforms cross zero and a kilometre edge.
  const tuft=(x,z)=>({asset:'nature/lawn',scale:[1,1,1],location:[-z*100,x*100,0]});
  for(const [tx,tz,u,v] of [[180,275,x-180000,z-275000],[207,223,997,335],[208,223,-3,335]]) {
    const a=tuft(Math.max(1,u),v),far=tuft(500,500),copy=structuredClone(far);
    const cover=[a,far],turf=new Uint8Array(250*250).fill(2);
    clearParkGrass(tx,tz,cover,turf);
    assert.deepEqual(cover,[copy]);
    assert.equal(turf[Math.floor(v/4)*250+Math.max(0,Math.floor(u/4))],0);
    assert.equal(turf[125*250+125],2);
    clearParkGrass(tx,tz,cover,turf);
    assert.deepEqual(cover,[copy]);
  }
  const near=tuft(12,13),far=tuft(15,12),unknown={...near,asset:'models/tree-zelkova'};
  const cover=[near,far,unknown];
  clearParkGrass(0,0,cover);
  assert.equal(cover.length,3);
  clearParkGrass(0,0,cover,undefined,[{x:12,z:12.7,r:.15}]);
  assert.deepEqual(cover,[far,unknown]);
}
for(const block of [{street:[loc]},{props:[loc]},{lamps:[loc]},{landmarks:[loc]},
  {trees:[{...loc,asset:'models/tree-pine',scale:[8,8,8]}]},
  {signs:[[[x,z,0,0,0,0,1,0,0,1],0,1,0,y-.5,y+1,1]]},
  {existing:[{part:{pos:[x-180000,y,z-275000,x-180000+1,y,z-275000,x-180000,y,z-275000+1],idx:[0,1,2]}}]},
  {roads:[{pts:[[x-10,z],[x+10,z]],c:3,w:4}]}]) {
  let blocked;
  parkSites({...empty,...block,parkTrees:[],inspect:r=>blocked=r});
  assert(!blocked.groups.some(g=>g.items[0].x===x && g.items[0].z===z),'omit the entire conflicting fixture');
}
assert.deepEqual(parkSites({...empty,coverAt:()=>3,parkTrees:[]}),[]);
const fixed=fixedParkObstacles(empty);
for(let i=0;i<2;i++) {
  assert.deepEqual(parkSites({...empty,fixedParkObstacles:fixed}),prior);
  assert.deepEqual(empty.parkTrees,before,'previous visits cannot reserve new trees');
}
const foreign=fixedParkObstacles({...empty,tx:181});
assert.deepEqual(parkSites({...empty,fixedParkObstacles:foreign}),prior);
console.log('[PASS] original owners, narrow strips, object groups, clearance and repeated visits');

// Independently read the actual lowest vertices on all authored GLBs.
// The source granite supports have a 14 mm bevel. Testing just the pivot
// can miss a visible crack along their outer edge on a slope.
function shape(asset,suffix) {
  const data=readFileSync(new URL('../public/'+asset+suffix+'.glb',import.meta.url));
  const n=data.readUInt32LE(12),g=JSON.parse(data.subarray(20,20+n));
  assert.equal(g.nodes.length,1);
  const primitive=g.meshes[0].primitives[0];
  const v=g.accessors[primitive.attributes.POSITION],view=g.bufferViews[v.bufferView];
  assert.equal(v.componentType,5126);
  const points=new Float32Array(data.buffer,data.byteOffset+n+28+(view.byteOffset||0)+(v.byteOffset||0),v.count*3);
  const feet=[],seat=[];
  for(let i=0;i<v.count;i++) {
    const [x,y,z]=points.subarray(3*i,3*i+3);
    if(y<=(asset===benchAsset?.004:.0141)) feet.push([x,y,z]);
    if(Math.abs(x)>v.max[0]-.04 && y>.4 && y<.5) seat.push([x,y,z]);
  }
  assert(feet.length>=8 && seat.length>=8);
  const top=Math.max(...seat.map(p=>p[1]));
  const depth=Math.max(...seat.map(p=>p[2]))-Math.min(...seat.map(p=>p[2]));
  const corners=[v.min[0],v.max[0]].flatMap(x=>[v.min[2],v.max[2]].map(z=>[x,0,z]));
  return {feet,top,depth,corners,width:v.max[0]-v.min[0]};
}
const models=new Map([benchAsset,stoneAsset].map(id=>[id,['','-hi','-far'].map(s=>shape(id,s))]));
function checkSeat(ctx,source,model) {
  const [n,e,up]=model.location,[d,w,h]=model.scale;
  const angle=-model.yaw*Math.PI/180,x=ctx.tx*1000+e*.01,z=ctx.tz*1000-n*.01;
  assert(Math.hypot(x-source.x,z-source.z)<.00001 && Math.abs(angle-source.yaw)<.00001);
  assert.equal(Math.floor(x/1000),ctx.tx);assert.equal(Math.floor(z/1000),ctx.tz);
  for(const mesh of models.get(model.asset)) {
    assert(Math.abs(source.s[0]-w*mesh.width)<.001);
    assert(Math.abs(source.s[2]-d*mesh.depth)<.001);
    assert(Math.abs(source.y+source.s[1]*.5-up*.01-h*mesh.top)<.001);
    for(const [r,y,t] of [[0,0,0],...mesh.corners,...mesh.feet]) {
      const u=x+Math.cos(angle)*w*r+Math.sin(angle)*d*t;
      const v=z-Math.sin(angle)*w*r+Math.cos(angle)*d*t;
      assert(up*.01+h*y<=ctx.heightAt(u,v)+.0001,'unsupported frame '+[model.asset,x,z,r,t]);
    }
  }
}
for(const [backed,width,depth] of [[true,1.6,.4],[true,1.6,.45],[false,1.8,.45]]) {
  const ctx={tx:0,tz:0,heightAt:(x,z)=>.019*x+.006*z};
  const seat={x:10,z:13,yaw:1.27,y:ctx.heightAt(10,13)+(backed?.45:.46),s:[width,.06,depth]};
  checkSeat(ctx,seat,parkSeat(ctx,seat,backed));
  assert.equal(parkSeat({...ctx,tx:1},seat,backed),undefined);
  assert.equal(parkSeat({...ctx,heightAt:x=>x-10},seat,backed),undefined);
}

// Read the actual metre vectors on the final triangles. Every transition
// must point to a source hub, with the same radius at all three corners
// regardless of rotation, tile origin, DEM split or local float precision.
function verifyLawn(ctx,{pos,idx,uv,siteTags}) {
  const hubs=new Set(),key=(x,z)=>Math.round(x*10)+','+Math.round(z*10);
  const ox=ctx.tx*1000,oz=ctx.tz*1000;
  for(let i=0;i<2;i++) for(let j=0;j<2;j++)
    for(const park of BY.get((2*ctx.tx+i)+','+(2*ctx.tz+j))??[])
      for(const [k,x,z] of park.props) if(k<=1) hubs.add(key(x,z));
  for(let i=0;i<idx.length;i+=3) {
    const j=idx[i];
    if(siteTags[j*2]===33) {assert.equal(siteTags[j*2+1],0);continue;}
    assert([35,37].includes(siteTags[j*2]));
    const noHub=[j,idx[i+1],idx[i+2]].every(n=>uv[n*2]===12 && uv[n*2+1]===12);
    const x=pos[3*j]-uv[2*j],z=pos[3*j+2]-uv[2*j+1];
    if(!noHub) assert(hubs.has(key(ox+x,oz+z)));
    for(let k=i;k<i+3;k++) {
      const n=idx[k];
      assert([1,2].includes(4096*siteTags[2*n+1]));
      if(noHub) continue;
      assert(Math.hypot(pos[3*n]-x-uv[2*n],pos[3*n+2]-z-uv[2*n+1])<.0002);
      if(siteTags[2*n]===37) assert(Math.hypot(uv[2*n],uv[2*n+1])<5.8);
    }
  }
}

function verifyCraft(ctx,{pos,norm,idx,siteTags},groups) {
  const roofs=groups.filter(g=>g.type==='pavilion').map(g=>({items:g.items,edge:0,top:0}));
  const ship=groups.find(g=>g.type==='ship')?.items;
  const ox=ctx.tx*1000,oz=ctx.tz*1000,spikes=new Set(),blades=new Set();
  const owners=[],slots=new Set();
  let below=false,deck=false;
  for(let i=0;i<pos.length/3;i++) {
    const slot=4096*siteTags[2*i+1],x=ox+pos[3*i],y=pos[3*i+1],z=oz+pos[3*i+2];
    slots.add(slot);
    assert.equal(siteTags[2*i],slot===9 || slot===12?38:34);
    assert(Math.abs(Math.hypot(...norm.subarray(i*3,i*3+3))-1)<.0001);
    if(slot<8) {
      const owner=roofs.find(({items:[a]})=>Math.hypot(a.x-x,a.z-z)<3.83);
      assert(owner,'roof detached from pavilion');
      owners[i]=owner;
      const {x:X,z:Z,y:Y,s,yaw}=owner.items[0],c=Math.cos(yaw),u=Math.sin(yaw);
      owner.edge=Math.max(owner.edge,Math.abs((x-X)*c-(z-Z)*u),Math.abs((x-X)*u+(z-Z)*c));
      owner.top=Math.max(owner.top,y);
      assert(y>Y+s[1]/2+2.49,'no steps or rails across the original entrances');
      continue;
    }
    assert.equal(ctx.coverAt(x,z),3,'visible display geometry over land');
    const a=ship[0],c=Math.cos(a.yaw),u=Math.sin(a.yaw);
    const w=(x-a.x)*c-(z-a.z)*u,d=(x-a.x)*u+(z-a.z)*c,h=y-a.y+.6;
    assert(Math.abs(w)<=5.0751 && d>=-15.001 && d<=17.401 && h>=-.501 && h<=4.101);
    if(slot===9) {
      assert(Math.abs(w)<=a.s[0]/2 && Math.abs(d)<=a.s[2]/2);
      below||=h<-.49;
      deck||=h>2.29;
    }
    if(slot===10) for(const it of ship.slice(4,26))
      if(Math.hypot(x-it.x,z-it.z,y-it.y-it.s[1]/2)<.001) spikes.add(it);
    if(slot===12 && h<.15) for(const it of ship.slice(28))
      if(Math.hypot(x-it.x,z-it.z)<1.5) blades.add(it);
  }
  if(ship) {
    assert(below && deck);
    assert.equal(spikes.size,22);
    assert.equal(blades.size,18);
  }
  assert.deepEqual(slots,new Set([...(roofs.length?[6,7]:[]),...(ship?[8,9,10,11,12]:[])]));
  for(const roof of roofs) {
    const {items:t}=roof;
    assert(Math.abs(roof.top-t[12].y-t[12].s[1]/2)<.0001);
    assert(Math.abs(roof.edge-t[9].s[0]/2)<.0001);
    roof.beam=t[5].y+t[5].s[1]/2;
    roof.support=t.slice(1,5).map(({x,z})=>({
      ray:new Ray(new Vector3(x-ox,roof.beam,z-oz),new Vector3(0,1,0)),pad:false,soffit:false
    }));
  }
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),v=new Vector3(),w=new Vector3();
  for(let i=0;i<idx.length;i+=3) {
    a.fromArray(pos,3*idx[i]);b.fromArray(pos,3*idx[i+1]);c.fromArray(pos,3*idx[i+2]);
    v.subVectors(b,a).cross(w.subVectors(c,a));
    assert(v.length()>1e-7,'degenerate detail triangle');
    for(let j=i;j<i+3;j++) assert(v.dot(w.fromArray(norm,idx[j]*3))>0,'inverted roof or hull');
    const owner=owners[idx[i]];
    if(!owner) continue;
    for(const support of owner.support) if(support.ray.intersectTriangle(a,b,c,false,w)) {
      const dy=w.y-owner.beam;
      if(Math.abs(dy-.19)<.0002) support.pad=true;
      else if(dy>0 && dy<.19) support.soffit=true;
    }
  }
  for(const {support} of roofs) for(const h of support) assert(h.pad && h.soffit,'daylight over a post');
}

function verify(ctx,report,parts) {
  const {stats,groups,trees,seats}=report;
  assert.equal(stats.parks,owners.get(ctx.tx+'_'+ctx.tz).amount);
  assert.equal(stats.tree,trees.length);
  assert.equal(stats.seatModels,seats.length);
  const hasCraft=stats.pavilion>0 || groups.some(g=>g.type==='ship');
  const exhibits=parts.filter(row=>row.key==='park-exhibit');
  assert.equal(exhibits.length,stats.ship-groups.filter(g=>g.type==='ship').length);
  assert(parts.length<=2+Number(hasCraft)+exhibits.length);
  assert.equal(parts.some(row=>row.key==='park-craft'),hasCraft);
  let area=0,triangles=0,blocks=0,t=0;
  for(const {type,source,items,model} of groups) {
    assert.equal(items.length,source.length);
    const base=items[0];
    if(type==='tree') {
      const [pine,h,yaw]=base.tree,a=trees[t++];
      assert.equal(a.asset,pine?'models/tree-pine':'models/tree-zelkova');
      assert.deepEqual(a.location,[(ctx.tz*1000-base.z)*100,(base.x-ctx.tx*1000)*100,base.y*100]);
      assert.equal(a.yaw,-yaw*180/Math.PI);
      assert.deepEqual(a.scale,[h,h,h]);
      assert.equal(base.y,ctx.heightAt(base.x,base.z));
      continue;
    }
    if(model) {
      assert.equal(type,'bench');
      assert.equal(model.asset,source.length===4?benchAsset:stoneAsset);
      checkSeat(ctx,source[0],model);
      continue;
    }
    if(type==='pavilion') assert.equal(items.length,13);
    blocks+=type==='ship'?0:type==='pavilion'?9:items.length;
    if(type==='ship') {
      assert.equal(items.length,46);
      for(const it of items) for(const [u,v] of [[it.x,it.z],...footprint(it)])
        assert.equal(ctx.coverAt(u,v),3,'display vessel must be on water');
      assert(!pip(base.x,base.z,sites[0].P));
      continue;
    }
    for(let i=0;i<items.length;i++) {
      const q=items[i],s=source[i];
      assert.equal(q.x,s.x);assert.equal(q.z,s.z);assert.equal(q.yaw,s.yaw);
      assert(Math.abs(q.y+q.s[1]/2-s.y-s.s[1]/2)<1e-6,'preserve tops and lamp anchors');
      if(type==='bench'?i>=items.length-2:i===0) for(const [u,v] of footprint(q))
        assert(q.y-q.s[1]/2<=ctx.heightAt(u,v)+1e-6,'exposed support');
    }
  }
  for(const {key,part} of parts) {
    for(const k of ['pos','norm','col','uv','siteTags']) assert(part[k].every(Number.isFinite));
    assert(part.idx.every(i=>3*i<part.pos.length));
    if(key==='park-ground') {
      area+=checkGround(part,ctx,[.04,.05]);
      verifyLawn(ctx,part);
      if(!stats.plates) assert(Math.abs(area-stats.cells)<.001);
    } else if(key==='park-craft') {
      verifyCraft(ctx,part,groups);
    } else if(key==='park-exhibit') {
      assert.equal(part.pos.length,part.idx.length*3);
      assert(part.siteTags.every((k,i)=>k===(i%2?0:32)));
    } else {
      assert.equal(key,'park-fittings');
      assert.equal(part.idx.length,blocks*36);
      let heads=0;
      for(let i=1;i<part.siteTags.length;i+=48) if(part.siteTags[i]>0 && part.siteTags[i-1]===32) {
        assert([8,Math.fround(1.4)].includes(part.siteTags[i]));
        heads++;
      }
      assert.equal(heads,stats.lamp);
    }
    triangles+=part.idx.length/3;
  }
  return {area:Math.round(area),triangles};
}

const keys=all?[...owners.keys()]:country?
  ['180_275','144_187','-31_10','-6_265','42_138','207_224','27_106','66_313','67_313']:
  ['180_275','66_313'];
const map=await openMap(),total={};
let sidewalkPlinth=false;
try {
  initTerrainOverview(manifest.grid,Uint8Array.from(readFileSync(
    new URL('../public/'+manifest.terrain.overview,import.meta.url))).buffer);
  const send=await localWorker(manifest);
  for(const key of keys) {
    const [tx,tz]=key.split('_').map(Number),signs=[],trees=[],parkTrees=[],parkSeats=[];
    await map.prepare(tx,tz);
    const light=roadLighting(manifest,map,tx,tz,await map.ground(tx,tz));
    const landmarks=placements(tx,tz,await map.mesh(tx,tz));
    // Include every source tree in the exclusion fixture, even those
    // subsequently culled by a neighbouring street at actual import.
    function keep(name,m) {
      for(let i=0;i<(m?.length??0);i+=16) {
        const w=Math.hypot(m[i],m[i+2]);
        trees.push({asset:'models/tree-'+name,scale:[w,w,m[i+5]],
          location:[(tz*1000-m[i+14])*100,(m[i+12]-tx*1000)*100,m[i+13]*100]});
      }
    }
    for(let i=tx*2;i<tx*2+2;i++) for(let j=tz*2;j<tz*2+2;j++) {
      const fronts={},job=await map.cell(i,j,'near',fronts);
      const chunk=await send({id:1,...job},'built');
      if(chunk.shop) chunk.shop.rooms=shopRooms(chunk,job,manifest,send,fronts.rows,signs);
      map.clearTrees(chunk);fitStreetTrees(chunk);
      keep('pine',chunk.trees0Mats);
      keep(chunkSpecies(i,j,chunk.trees1Mats,false),chunk.trees1Mats);
      light.include(job.key,chunk);
    }
    const {instances:lamps}=light.finish();
    const {street,props,cover,turf}=await light.furnish(lamps,trees,signs);
    const oldTrees=trees.length,oldColl=new Map(light.coll.byChunk),extra=light.coll.extra.slice();
    let ctx,report,elapsed=0;
    const parkClear=[];
    const collect=base=>{
      // sampleSites appends the returned parts to its own list. A replay
      // must see the earlier providers, not the just-rendered park itself.
      ctx={...base,existing:base.existing.slice(),trees,lamps,street,props,landmarks,parkTrees,parkSeats,parkClear};
      const start=performance.now();
      try {return parkSites({...ctx,inspect:r=>report=r});}
      finally {elapsed+=performance.now()-start;}
    };
    const out=await sampleSites({tx,tz,map,send,utc,signs,...light},[
      [hasMarketSites,marketSites,hasMarketSites],[hasStationSites,stationSites,hasStationSites],
      [()=>hasShopfrontSites(tx,tz,light.shops),shopfrontSites],[hasPedStreets,pedStreets,pedNeighbours],
      [hasParkSites,collect,parkNeighbours]
    ]);
    assert.equal(trees.length,oldTrees);
    assert.deepEqual(parkTrees,report.trees);
    assert.deepEqual(parkSeats,report.seats);
    assert.deepEqual(light.coll.extra,extra);
    assert.equal(oldColl.size,light.coll.byChunk.size);
    for(const [k,list] of oldColl) assert.equal(light.coll.byChunk.get(k),list);
    const parts=out.filter(row=>row.key.startsWith('park-'));
    const metrics=verify(ctx,report,parts);
    const grass=cover.length,clumps=turf?.reduce((n,k)=>n+!!k,0)??0,prior=structuredClone(parkClear);
    clearParkGrass(tx,tz,cover,turf,parkClear);
    metrics.tuftsTrimmed=grass-cover.length;
    metrics.cellsTrimmed=clumps-(turf?.reduce((n,k)=>n+!!k,0)??0);
    for(const {type,items:[a]} of report.groups) if(type==='pavilion'||type==='gym')
      for(const {location:[n,e]} of cover)
        assert(Math.hypot(e*.01+tx*1000-a.x,tz*1000-n*.01-a.z)>5.34);
    assert(metrics.triangles<80000);
    for(const [k,n] of Object.entries({...report.stats,...metrics})) total[k]=(total[k]??0)+n;
    if(key==='66_313') {
      assert.equal(report.stats.ship,1);
      // The optional coast pack contains a pedestrian path across the
      // original 8 m base. Independently probe the central road triangles,
      // which are absent from the neighbouring building-only index.
      const [px,pz]=sites[0].deep;
      const plate=square.placeSteps({sites,tx:Math.floor(px/500),tz:Math.floor(pz/500),
        H:ctx.heightAt,cover:ctx.coverAt}).find(it=>it.s[0]===8 && it.s[2]===8);
      assert(plate && ctx.centreCollider);
      const c=Math.cos(plate.yaw),s=Math.sin(plate.yaw);
      for(let i=-4;i<=4;i++) for(let j=-4;j<=4;j++) {
        const x=px+i*c+j*s,z=pz+j*c-i*s;
        if(ctx.centreCollider.kindAt(x,z,false,ctx.heightAt(x,z))===2) sidewalkPlinth=true;
      }
      assert.equal(report.stats.plinth,sidewalkPlinth?0:1);
      let clear;
      parkSites({...empty,tx,tz,parkTrees:[],inspect:r=>clear=r});
      assert.equal(clear.stats.plinth,1,'unobstructed source plinth');
      const [pedestal]=clear.groups.find(g=>g.type==='plinth').items;
      assert.deepEqual([pedestal.x,pedestal.z],[px,pz]);
      if (square.shipSteps) {
        const ship=report.groups.find(g=>g.type==='ship').items[0];
        const [u,v]=footprint(ship)[0];
        let dry;
        parkSites({...ctx,parkTrees:[],parkSeats:[],inspect:r=>dry=r,
          coverAt:(x,z)=>Math.hypot(x-u,z-v)<.08?8:ctx.coverAt(x,z)});
        assert.equal(dry.stats.ship,0,'one dry corner must remove the complete display vessel');
      } else {
        const {origin:o}=manifest,site=SITES.yeosu;
        const e=site.show.find(p=>p.kind==='turtle');
        assert.equal(e.on,'ground');
        const f=frameOf(e,(site.lon-o.lon)*o.kx,(o.lat-site.lat)*o.kz,ctx.heightAt);
        assert(pip(f.x,f.z,sites[0].P),'replica belongs on the plaza');
        const kind=(await kindsOf(site.show))[e.kind],shape=sculpt();
        shape.at(f.x,f.y,f.z,f.yaw);
        run(kind.build(shape,{...e,gates:[[e.gate.z,e.gate.side]]}));
        const ramp=gangway(e,f,kind.edge(e,e.gate.z),ctx.heightAt,(x,z)=>ctx.coverAt(x,z)===3);
        assert(ramp,'gangway must meet dry land');
        shape.at(ramp.x,ramp.y,ramp.z,ramp.yaw);
        buildRamp(shape,ramp,[.55,.58,.60],[.5,.4,.3],site.works);
        const {p,v,c,n}=shape.done(tx*1000,tz*1000);
        const {part}=parts.find(g=>g.key==='park-exhibit');
        assert.deepEqual(part.pos,p);
        assert.equal(n,part.idx.length);
        for(let i=0;i<n;i++) {
          assert.equal(part.idx[i],i);
          for(let j=0;j<3;j++) {
            assert.equal(part.norm[3*i+j],Math.fround(v[4*i+j]/127));
            assert.equal(part.col[3*i+j],Math.fround(c[4*i+j]/255));
          }
        }
      }
    }
    // The original groups were placed with an uncached collision index.
    // Reuse the immutable subset and compare all streams and instances.
    const fixed=fixedParkObstacles(ctx);
    const again=parkSites({...ctx,fixedParkObstacles:fixed});
    assert.deepEqual(parkTrees,report.trees);
    assert.deepEqual(parkSeats,report.seats);
    assert.deepEqual(parkClear,prior);
    assert.deepEqual(again.map(a=>a.key),parts.map(a=>a.key));
    for(const {key,part} of again) {
      const built=parts.find(p=>p.key===key).part;
      assert.deepEqual(siteFinish(part,utc),built);
    }
    console.log(key,metrics.area,'m2',metrics.triangles,'triangles',parkTrees.length,'trees',
      Math.round(elapsed),'ms');
  }
} finally {map.restore();}
if(all) assert.equal(total.parks,SMALL_PARKS.length);
assert.equal(total.plinth+Number(sidewalkPlinth),1);
for(const name of ['parks','gym','pavilion','bench','seatModels','lamp','ship','tree','plates','joints']) assert(total[name]>0);
console.log('[PASS] original park and plaza owners',keys.length,total);
