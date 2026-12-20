// Exercise the asset compiler and the near mesh together. The shader's
// longitudinal distance is 5 * uv.y, including any asphalt end overhang.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BufferAttribute, BufferGeometry, Mesh, Raycaster, Vector3 } from 'three';
import { paintGraph } from '../scripts/lib/paint-paths.mjs';
import { createLaneMatcher } from '../scripts/lib/paint-count.mjs';
import { regionalChunk } from '../scripts/lib/paint-regions.mjs';
import { compileMedian, compileSplit, compileCorridor, compileApproach } from '../scripts/build-road-medians.mjs';
import { fitMojeongyo } from '../scripts/fit-mojeongyo-crossings.mjs';
import { fitStationCrossings } from '../scripts/fit-station-crossings.mjs';
import { MEDIANS,forkEdges,deckPaint,setPaint } from '../public/structs/road-paint.js';
import { supportSpan } from '../public/structs/overpass-grades.js';
import { hdChunk,hdNear } from '../public/traffic-ext/hd-roads.js';
import { paintKey } from '../public/traffic-ext/paint-key.js';
import { ChunkCollider, sampleTri, triHitY, initTerrainOverview } from '../src/streamer.js';
import { cellOf, plan } from '../public/nav/nav.js';
import { encodeTerrainOverview,decodeTerrainTile,decodeChunk,decodeTerrainOverview, encodeChunk, ROOF_PALETTE } from '../src/chunk-format.js';
import { getWorkerBridges, setHanBridgePacked } from '../src/han-geo.js';
import { WORKER_TABLES } from '../src/worker-tables.js';

const path=name=>new URL('../public/'+name,import.meta.url);
const ab=name=>new Uint8Array(fs.readFileSync(path(name))).buffer;
const json=name=>JSON.parse(fs.readFileSync(path(name)));
const manifest=json('chunks/manifest.json');
const r=(pts,flags=0,w=14)=>({c:2,w,flags,pts});
const compile=roads=>{
  const graph=paintGraph();
  graph.add({tx:0,tz:0,roads});
  return graph.bake();
};
const first=r([10,80,28,80]), reverse=r([51,80,28,80]);
const straight=compile([first,reverse]);
assert.equal(straight.stats.joins,1);
assert.equal(straight.out.get('0,0').get(paintKey(2,14,0,reverse.pts))[0],2*512);
for(const pair of [
  [first,reverse,r([28,80,28,130])], [first,r([28,80,28,130])],
  [first,r([28,80,60,80],1)], [first,r([28,80,60,80],0,15)],
  [r(first.pts,2),r(reverse.pts,2)], [first,r([28.1,80,60,80])],
  [first,reverse,r([28,20,28,80,28,100])]
])assert.equal(compile(pair).stats.joins,0);
{
  // At a slight width change keep the dash period, without snapping
  // both shoulders onto a single row as if their widths were equal.
  const a=r([40,100,101,100]),b=r([160,100,101,100],0,14.6);
  const {out,stats}=compile([a,b]);
  assert.equal(stats.continuity.widths,1);
  const p=[[40,100],[101,100]],q=p.slice();
  setPaint(q,p,{c:2,w:14,f:0,pts:p},out.get('0,0'));
  assert.equal(q.transition,2);
  assert.equal(q[1].n,undefined);
}
{
  // A deck continuation can be absent from the neighbouring worker's
  // buffers. A ground approach, a partial rise, and a full-height joint
  // must still agree on both sides of their tile boundary.
  const graph=paintGraph(),left=r([450,122,500,122],1),middle=r([500,122,750,122],1);
  const far=r([750,122,1000,122],1);
  graph.add({tx:0,tz:0,roads:[r([330,122,450,122]),left]},false);
  graph.add({tx:1,tz:0,roads:[middle,far]},false);
  const {out}=graph.bake();
  function ends(tx,{pts:[x,z,X,Z]}) {
    const pts=[[x,z],[X,Z]];
    return deckPaint({c:2,w:14,f:1,dh:6.8,pts},pts,out.get(tx+',0'));
  }
  assert.deepEqual(ends(0,left),[0,2.5]);
  assert.deepEqual(ends(1,middle),[2.5,6.8]);
  assert.deepEqual(ends(1,far),[6.8,undefined]);
  const pts=Array.from({length:101},(_,i)=>[3*i,122]),height=x=>32+.06*x;
  const ys=pts.map(([x])=>height(x)+.115);
  const fixed=[ys[0],ys.at(-1)];
  supportSpan(pts,ys,height,.115);
  assert.deepEqual([ys[0],ys.at(-1)],fixed);
  assert.ok(ys[50]-height(150)>5);
  for(let i=1;i<ys.length;i++)assert.ok(Math.abs(ys[i]-ys[i-1]-.18)<=.150001);
}
assert.throws(()=>createLaneMatcher(manifest,{sig:'other'}));
const shader=json('data/streamer-shaders.json').road.flat().join('\n');
assert.ok(shader.includes('rdCount(rdDet,') && !shader.includes('texture2D(uLn'));
assert.ok(shader.includes('nr-1.:-nr,3.') && shader.includes('dCStud=abs(absA-.145)') && shader.includes('dCStud=absA;') && !shader.includes('vRdGuide'));

let msg;
globalThis.self={postMessage:m=>msg=m};
globalThis.fetch=async url=>new Response(fs.readFileSync(new URL(url)));
await import('../src/chunk-worker.js');
const river=json('data/han-river.json');
setHanBridgePacked(river.packed,river.rail);
await self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,
  overview:decodeTerrainOverview(ab(manifest.terrain.overview)),hanBridges:getWorkerBridges(),
  roofPalette:ROOF_PALETTE,structs:ab('data/road-structures.bin'),sm:path('structs/road-structs.js').href}});
assert.equal(msg.type,'ready');
const raw=new Map();
async function read(tx,tz) {
  const k=tx+','+tz;
  if(!raw.has(k)) {
    const c=manifest.chunks[k], regional=c?null:await regionalChunk(tx,tz);
    raw.set(k,c?ab('chunks/'+c.file):regional?encodeChunk(tx,tz,[],regional.roads):null);
  }
  return raw.get(k);
}
async function build(tx,tz,{neighbours=true,paint=true,selectLanes,xw}={}) {
  const hd=await hdChunk({tx,tz}),nbBufs=[];
  if(!paint && hd)delete hd.paint;
  if(selectLanes)hd.lanes=hd.lanes.filter(selectLanes);
  if(neighbours) for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) if(i||j) {
    const b=await read(tx+i,tz+j);
    if(b)nbBufs.push(b);
  }
  const dem='chunks/height_'+(tx>>1)+'_'+(tz>>1)+'.bin';
  self.onmessage({data:{type:'build',lod:'near',buffer:await read(tx,tz),nbBufs,hd,xw,
    demBuf:fs.existsSync(path(dem))?ab(dem):null}});
  assert.equal(msg.type,'built',msg.message);
  return msg.road;
}
// Yongsan Station. Replay the client's actual SXWK stream and inspect only
// the indexed faces, including where the bus lane slopes across the DEM.
{
  const bytes=Buffer.from(ab('data/seoul-crossings.bin'));
  assert.ok(fitStationCrossings(bytes).equals(bytes),'station crossing bake is current');
  const xw=[],before=[Buffer.from(bytes.subarray(0,10))];
  for(let q=10;q<bytes.length;q+=14) {
    const x=bytes.readInt32LE(q)/10,z=bytes.readInt32LE(q+4)/10;
    if(!(x===-1077.2 && z===4165.7 || x===-1057.8 && z===4200.6))before.push(bytes.subarray(q,q+14));
    if(Math.floor(x/500)!==-3 || Math.floor(z/500)!==8)continue;
    const u=bytes.readInt16LE(q+8)/1e4,v=bytes.readInt16LE(q+10)/1e4;
    xw.push(x-u*1.8,z-v*1.8,u,v,bytes[q+12]/10,bytes[q+13]);
  }
  before[0].writeUInt32LE(before.length-1,6);
  assert.deepEqual(fitStationCrossings(Buffer.concat(before)),bytes,'repeatable bake, all other rows unchanged');
  for(const marks of [null,Float32Array.from(xw)]) {
    const {pos,uv,detail:d,idx}=await build(-3,8,{xw:marks});
    const g=new BufferGeometry();
    g.setAttribute('position',new BufferAttribute(pos,3));
    g.setAttribute('uv',new BufferAttribute(uv,2));
    g.setIndex(new BufferAttribute(idx,1));
    const mesh=new Mesh(g);
    function probe(x,z,expected) {
      const hits=new Raycaster(new Vector3(x,200,z),new Vector3(0,-1,0)).intersectObject(mesh);
      const street=hits.find(h=>d[h.face.a]===0 || d[h.face.a]>=10);
      const zebra=hits.find(h=>d[h.face.a]===2 && h.uv.y<=3.6);
      assert.ok(street,'missing street at '+[x,z]);
      assert.equal(!!zebra,expected,'crossing at '+[x,z]);
      if(zebra) {
        const gap=zebra.point.y-street.point.y;
        assert.ok(gap>.003 && gap<.065,'crossing clearance '+[x,z,gap]);
      }
    }
    probe(-1071.07,4181.46,!marks);
    probe(-1064.04,4186.62,!marks);
    probe(-1080.92,4193.55,true);
    probe(-1073.57,4198.97,true);
    for(const p of [[-1065.5,4174.6],[-1058.8,4179.8],[-1079.2,4164.2],
      [-1079.75,4165.50],[-1075.2,4167.1],[-1057.8,4200.6]])probe(...p,!!marks);
    g.dispose();
    mesh.material.dispose();
  }
  const d=decodeTerrainTile(ab('chunks/height_-2_4.bin'));
  const collider=new ChunkCollider();
  collider.setChunk('-3,8',msg.coll,msg.bounds);
  collider.setRoad('-3,8',msg.road,msg.roadSegs);
  const game={streamer:{collider},heightAt:(x,z)=>sampleTri(d.heights,d.n,d.n,d.x0,d.z0,d.cell,x,z,d.cover)};
  // The 19 m side crossing used to route via the artificial pad, 67 m.
  const a=[-1063.7,4208.9], b=[-1052.2,4193.7];
  for(const [from,to] of [[a,b],[b,a]]) {
    const {ok,pts,grid}=await plan(game,...from,...to,{cache:false});
    const length=pts.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-pts[i][0],z-pts[i][1]),0);
    assert.ok(ok && length>18 && length<22,'Yongsan side crossing route '+length);
    for(const [x,z,want] of [[-1057.8,4200.6,3],[-1075.2,4167.1,3],[-1071.07,4181.46,1]])
      assert.equal(grid.kind[cellOf(grid,x,z)],want,'Yongsan navigation grid at '+[x,z]);
  }
}

// Mojeongyo. Compare the compiled fit against the actual near-worker
// triangles, their stripe phase and both directions of the pedestrian grid.
{
  const hd=await hdChunk({tx:0,tz:-1}), ch=decodeChunk(await read(0,-1));
  const original=structuredClone(hd), fit=forkEdges(hd,ch).marks;
  const baked=fitMojeongyo(ch,hd);
  for(const k of ['crossings','stops'])assert.deepEqual(fit[k],Object.assign(hd[k].slice(),baked[k]));
  assert.deepEqual(hd,original);
  assert.equal(forkEdges({...hd,crossings:hd.crossings.slice(1)},ch).marks,undefined);
  assert.equal(forkEdges(hd,{...ch,roads:ch.roads.slice(1)}).marks,undefined);
  const {pos,uv,detail,col,idx}=await build(0,-1);
  const g=new BufferGeometry(), faces=[];
  g.setAttribute('position',new BufferAttribute(pos,3));
  g.setAttribute('uv',new BufferAttribute(uv,2));
  for(let i=0;i<idx.length;i+=3) {
    const j=3*idx[i];
    if(Math.abs(pos[j]-114)<85 && Math.abs(pos[j+2]+290)<85)faces.push(idx[i],idx[i+1],idx[i+2]);
  }
  g.setIndex(faces);
  const mesh=new Mesh(g);
  function probe(x,z,code) {
    const hits=new Raycaster(new Vector3(x,200,z),new Vector3(0,-1,0)).intersectObject(mesh);
    const road=hits.find(h=>detail[h.face.a]>=10);
    const paint=hits.filter(h=>detail[h.face.a]===3 ||
      detail[h.face.a]===2 && (h.uv.y<=3.6 || col[3*h.face.a+2]>.5));
    assert.equal(paint.length,+!!code,'unexpected paint coverage at '+[x,z]);
    if(!code)return;
    const hit=paint[0];
    assert.equal(detail[hit.face.a],code);
    assert.ok(road && Math.abs(hit.point.y-road.point.y-.022)<.002,'detached paint at '+[x,z]);
    return hit;
  }
  for(const row of Object.values(baked.crossings))if(row) {
    const [x,z,u,v,r,h]=row;
    for(const t of [-r+.72,.31,r-.72])for(const s of [-.7*h,.7*h]) {
      const hit=probe(x+t*v+s*u,z-t*u+s*v,2);
      // The shader's stripe phase depends on both abs(U) and red * 30.
      assert.ok(Math.abs(hit.uv.x-t)<.001 && Math.abs(30*col[3*hit.face.a]-r)<.001);
    }
    for(const t of [-r-1,r+1])probe(x+t*v,z-t*u,0);
  }
  for(const [x,z,X,Z] of Object.values(baked.stops))
    for(const s of [.03,.47,.97])probe(x+s*(X-x),z+s*(Z-z),3);
  probe(103.26,-310.1,0);
  probe(115.27,-320.33,0);
  g.dispose();
  mesh.material.dispose();

  const d=decodeTerrainTile(ab('chunks/height_0_-1.bin')),collider=new ChunkCollider();
  collider.setChunk('0,-1',msg.coll,msg.bounds);
  collider.setRoad('0,-1',msg.road,msg.roadSegs);
  const game={streamer:{collider},heightAt:(x,z)=>sampleTri(d.heights,d.n,d.n,d.x0,d.z0,d.cell,x,z,d.cover)};
  // The two eastern corners used to send walkers about 86 m and 77 m via the next block.
  for(const [a,b] of [[[122.24,-264.02],[124.59,-282.17]],[[126.75,-316.69],[125.85,-301.46]]])
    for(const [from,to] of [[a,b],[b,a]]) {
      const {ok,pts,grid}=await plan(game,...from,...to,{cache:false});
      const length=pts.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-pts[i][0],z-pts[i][1]),0);
      assert.ok(ok && length>14 && length<20,'Mojeongyo route '+length);
      for(let i=3;i<=17;i++) {
        const x=a[0]+(b[0]-a[0])*i/20,z=a[1]+(b[1]-a[1])*i/20;
        assert.equal(grid.kind[cellOf(grid,x,z)],3,'road interrupts crossing '+[x,z]);
      }
    }
}

// Yeongdong-daero, north of Samseong Station. The work site splits two
// offset crossing pairs. Preserve each axis and the unpainted space between
// the carriageways. Neither a new road survey nor a partial tile may inherit
// these six projections.
{
  const hd=await hdChunk({tx:14,tz:12}), ch=decodeChunk(await read(14,12));
  const original=structuredClone(hd), fit=forkEdges(hd,ch).marks;
  assert.deepEqual(hd,original);
  assert.ok(fit);
  assert.equal(forkEdges({...hd,stops:hd.stops.slice(1)},ch).marks,undefined);
  const changed=structuredClone(ch);
  changed.roads[40].pts[0]++;
  assert.equal(forkEdges(hd,changed).marks,undefined);
  const {pos,detail,idx}=await build(14,12);
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(pos,3));
  g.setIndex(new BufferAttribute(idx,1));
  const mesh=new Mesh(g);
  function probe(x,z,code) {
    const hits=new Raycaster(new Vector3(x,200,z),new Vector3(0,-1,0)).intersectObject(mesh);
    const paint=hits.find(h=>detail[h.face.a]===2 || detail[h.face.a]===3);
    if(!code)return assert.ok(!paint,'line beyond kerb at '+[x,z]);
    const street=hits.find(h=>detail[h.face.a]>=10);
    assert.ok(street && paint && detail[paint.face.a]===code,'missing marking at '+[x,z]);
    assert.ok(Math.abs(paint.point.y-street.point.y-.022)<.001);
  }
  for(const [ri,i,j] of [[50,34,24],[40,36,25]]) {
    const {pts:[a,b,c,d],w}=ch.roads[ri], len=Math.hypot(c-a,d-b);
    const tx=(c-a)/len,tz=(d-b)/len, offset=(x,z)=>(x-a)*tz-(z-b)*tx;
    for(const k of [i,i+1]) {
      const [x,z,u,v,,depth]=hd.crossings[k], [X,Z,U,V,r,h]=fit.crossings[k];
      assert.deepEqual([U,V,h],[u,v,depth]);
      assert.ok(Math.abs((X-x)*u+(Z-z)*v)<1e-6 && Math.abs(offset(X,Z))<.0001);
      const span=(w/2+h*Math.abs(u*tz-v*tx))/Math.abs(tx*u+tz*v);
      assert.equal(r,Math.ceil(span*100)/100);
      for(const t of [-12,-10.9,0,10.9,12])probe(X+t*v,Z-t*u,Math.abs(t)<11?2:0);
    }
    const [x,z,X,Z]=hd.stops[j], [l,m,p,q]=fit.stops[j];
    for(const [u,v] of [[l,m],[p,q]]) {
      assert.ok(Math.abs((X-x)*(v-z)-(Z-z)*(u-x))/Math.hypot(X-x,Z-z)<.001);
      assert.ok(Math.abs(Math.abs(offset(u,v))-w/2+.45)<.002);
    }
    for(const t of [.02,.5,.98])probe(l+t*(p-l),m+t*(q-m),3);
  }
  g.dispose();
  mesh.material.dispose();
  const d=decodeTerrainTile(ab('chunks/height_7_6.bin')),collider=new ChunkCollider();
  collider.setChunk('14,12',msg.coll,msg.bounds);
  collider.setRoad('14,12',msg.road,msg.roadSegs);
  const game={streamer:{collider},heightAt:(x,z)=>sampleTri(d.heights,d.n,d.n,d.x0,d.z0,d.cell,x,z,d.cover)};
  const a=[7352.4,6112.2],b=[7426.4,6102.8];
  for(const [from,to] of [[a,b],[b,a]]) {
    const {ok,grid}=await plan(game,...from,...to,{cache:false});
    assert.ok(ok);
    for(const [x,z,u,v] of fit.crossings.slice(34,38))for(let t=-10;t<=10;t++)
      assert.equal(grid.kind[cellOf(grid,x+t*v,z-t*u)],3,'road interrupts crossing '+[x,z,t]);
  }
}
function row(road,x,z,code,ac=0) {
  const {pos:p,col:c,uv,detail:d}=road;
  let best;
  for(let i=0;i<d.length;i++) {
    if(Math.floor(d[i])!==code || Math.abs(uv[i*2]*5-ac)>.055)continue;
    const dist=Math.hypot(p[3*i]-x,p[3*i+2]-z);
    if(!best || dist<best.dist) best={i,dist,y:p[3*i+1],x:p[3*i],z:p[3*i+2],
      count:Math.round((d[i]-code)*32),arc:uv[2*i+1]*5,j:c[3*i+1]*24-6,b:c[3*i+2],
      paint:(c[3*i+2]&255)+256*Math.floor(Math.max(0,-4*c[3*i]))};
  }
  assert.ok(best && best.dist<3,JSON.stringify({x,z,code,ac,best}));
  return best;
}
const phaseError=(a,b)=>Math.abs(a-b-8*Math.round((a-b)/8));
// The regional deck crosses a tile boundary. Its second segment and the
// exit road are digitized backwards. The surface normals and traffic count
// must remain separate from the new longitudinal phase.
{
  const segments=[r([410,80,447,80]),r([447,80,500,80],1),
    r([540,80,500,80],1),r([590,80,540,80])];
  const g=paintGraph();
  g.add({tx:0,tz:0,roads:segments.slice(0,2)},false);
  g.add({tx:1,tz:0,roads:segments.slice(2)},false);
  const {out,stats:{continuity:stats}}=g.bake();
  assert.equal(stats.approaches,2);
  assert.equal(stats.spans,1);
  assert.equal(stats.acrossTiles,1);
  const records=segments.map((s,i)=>out.get((i>>1)+',0').get(paintKey(s.c,s.w,s.flags,s.pts)));
  const [[a,,start],[b,at,join],[c,exit,other],[d]]=records;
  assert.deepEqual([start,at,join,exit,other],[65535,1,402,1,402]);
  assert.ok(records.every(r=>r[0]<4096),'no new lane count from bridge geometry');
  assert.ok(phaseError(a/512+37,b/512)<.002);
  assert.ok(phaseError(b/512+53,3-c/512-40)<.002);
  assert.ok(phaseError(c/512,d/512+50)<.002);
  for(const [left,right] of [[0,137],[145,169],[145,129],[0,3]]) {
    const result=compile([r([50,80,90,80],left),r([90,80,130,80],right)]);
    assert.equal(result.stats.continuity.approaches+result.stats.continuity.spans,0);
  }
}
// On ordinary streets the two surveys select a style per divider without
// adding raised faces or moving the pavement. Positive U points south here.
function street(roads,hd) {
  self.onmessage({data:{type:'build',lod:'near',buffer:encodeChunk(0,0,[],roads),hd}});
  assert.equal(msg.type,'built',msg.message);
  return msg;
}
const avenue=[r([40,100,160,100])],bare=street(avenue);
const city=[[60,100,140,100,112],[60,103.3,140,103.3,211],[60,96.7,140,96.7,212]];
const local=street(avenue,{city});
const national=street(avenue,{city,lanes:[
  [60,100,140,100,501,121],[60,103.5,140,103.5,503,212],[140,96.6,60,96.6,503,211]
]});
for(const sample of [local,national]) {
  assert.deepEqual(sample.roadSegs,bare.roadSegs);
  for(const key of ['idx','pos','detail','uv'])assert.deepEqual(sample.road[key],bare.road[key]);
}
const flags=m=>row(m.road,100,100,1120).paint|0;
assert.equal(flags(local)&(16384|192|32|2),16384|192|2);
assert.equal(flags(local)&16128,1024|2048);
assert.equal(flags(national)&(16384|192|32|2),34);
assert.equal(flags(national)&16128,8192|256);
assert.ok(shader.includes('vRdLine') && !shader.includes('pkM=') && !shader.includes('gnM='));
// A narrow access road must not erase the centre of an arterial. A
// cross-street of similar width or a measured zebra still takes priority.
const main=r([40,100,100,100,160,100],0,22);
const alley={...r([100,100,100,160],0,4),c:4};
const through=street([main,alley]).road;
assert.ok(row(through,100,100,1760).j>13.5);
assert.ok(row(through,100,111,1760,11).paint&32768);
assert.ok(!(row(through,100,89,1760,-11).paint&32768));
assert.ok(row(street([main,r([100,100,100,160])]).road,100,100,1760).j<0);
// A shallow branch joins an interior point. Keep the through path, hide
// only the facing edge and restore the far end of the slip. No centreline
// is ever extended through a grade separation or adjacent service road.
{
  const ramp=r([100,100,178,145],0,8);
  const split=street([main,ramp]).road;
  assert.ok(row(split,100,100,1760).j>13.5);
  assert.ok(row(split,117,111,1760,11).paint&32768);
  assert.ok(!(row(split,117,89,1760,-11).paint&32768));
  assert.ok(row(split,103,101.7,640).paint&65536);
  assert.ok(!(row(split,171,141,640).paint&65536));
  const raised=street([main,{...ramp,flags:1}]).road;
  assert.ok(!(row(raised,117,111,1760,11).paint&32768));
  const parallel=street([main,r([100,117,160,117],0,8)]).road;
  assert.ok(!(row(parallel,117,111,1760,11).paint&32768));
  self.onmessage({data:{type:'build',lod:'near',buffer:encodeChunk(0,0,[],[main]),
    xw:Float32Array.from([98.2,100,1,0,11,2])}});
  const mask=row(msg.road,100,100,1760).b;
  assert.ok((mask>>16)>=64 && (mask>>8&255)>=128,'clear the gap between estimated zebra bars');
}
const crossing=street(avenue,{crossings:[[100,100,1,0,7,2]]});
assert.ok((row(crossing.road,100,100,1120).b>>16)>=64);
assert.equal(row(crossing.road,115,100,1120).b>>16,0);
// Overlapping carriageways agree on the middle of the overlap, even if
// the model's two axes diverge. A measured pair can shift it within bounds.
const pair=[r([40,100,160,100],2,20),r([160,82,40,82],2,20)];
const median=street(pair).road;
const shift=(m,z)=>(row(m,100,z,1601).paint>>17)-1;
for(const z of [82,100])assert.equal(shift(median,z),20);
const tilted=street([pair[0],r([160,83,40,81],2,20)]).road;
assert.equal(shift(tilted,100),20);
const measured=street(pair,{lanes:[[60,91.2,140,91.2,501,111],[140,91.6,60,91.6,501,111]]}).road;
assert.equal(82+10-shift(measured,82)*.05,91.4);
assert.equal(100-10+shift(measured,100)*.05,91.4);
const separated=street([pair[0],r([160,78,40,78],2,20)]).road;
assert.equal(shift(separated,100),-1);
// A short bus-only paint gap must have both neighbours AND survey support.
const bus=[r([10,100,90,100],6,20),r([90,100,109,100],2,20),r([109,100,180,100],6,20)];
const central={city:[[85,93.65,115,93.65,17]]};
const missing=street(bus),connected=street(bus,central);
assert.deepEqual(connected.roadSegs,missing.roadSegs);
assert.ok(row(connected.road,100,100,1603));
assert.ok(row(missing.road,100,100,1601));
assert.ok(row(street(bus.slice(0,2),central).road,100,100,1601));
// Real asphalt overhangs on both sides of a reversed width transition.
const joined=street([r([40,100,101,100]),r([160,100,101,100],0,14.6),{...alley,pts:[101,100,101,160]}]).road;
const from=row(joined,103.2,100,1120),to=row(joined,98.8,100,1168);
assert.ok(phaseError(from.arc-(from.x-101),3-to.arc+(101-to.x))<.002);
for(const [from,to,x,z,w,flags] of [
  [[-5,-10],[-4,-10],-2000,-4679.7998046875,13.2,1],
  [[286,375],[286,374],143464.59375,187480.59375,21.6,0],
  [[366,534],[367,534],183561.296875,267264.09375,26,0]
]) {
  const code=Math.round(w*5)*16+flags;
  const left=await build(...from),right=await build(...to);
  const a=row(left,x,z,code), b=row(right,x,z,code);
  const halfCols=w>16?2:1;
  for(let k=-halfCols;k<=halfCols;k++)for(const axis of [0,2])
    assert.equal(left.pos[3*(a.i+k)+axis],right.pos[3*(b.i+k)+axis],'shared transverse row');
  if(x>100000){
    const oldA=row(await build(...from,{paint:false}),x,z,code);
    const oldB=row(await build(...to,{paint:false}),x,z,code);
    const before=phaseError(oldA.arc-oldA.dist,oldB.arc+oldB.dist);
    console.log(from,'dash error (m)',before,'->',phaseError(a.arc,b.arc));
    assert.ok(before>1);
  }
  assert.ok(a.dist<.001 && b.dist<.001);
  assert.equal(a.count,b.count);
  assert.ok(phaseError(a.arc,b.arc)<.0021);
}
// An orthogonal arm in the next chunk must clear the centre stripe.
const ix=-1290.73,iz=4479.86;
assert.equal(row(await build(-3,9,{neighbours:false}),ix,iz,624).j,18);
assert.ok(row(await build(-3,9),ix,iz,624).j<0);

// The parallel main road has five lanes. The unresolved 20.5 m branch must
// use its own six-lane width estimate across the old 2 m texture boundary.
const gangnam=await build(8,15);
{
  const {pos,detail}=gangnam;
  const near=(i,d)=>Math.hypot(pos[3*i]-4377,pos[3*i+2]-7605)<d;
  assert.ok(detail.some((k,i)=>k===6 && near(i,25)),'surveyed keep-clear perimeter');
  const corners=new Set();
  for(let i=0;i<detail.length;i++)if(detail[i]===7 && near(i,40)) {
    const x=pos[3*i]-4377,z=pos[3*i+2]-7605;
    assert.ok(Math.hypot(x,z)>20,'safety markings stay outside the box');
    const u=x*.93-z*.36,v=x*.36+z*.93;
    corners.add((u>0?1:0)+(v>0?2:0));
  }
  assert.equal(corners.size,4,'a separate safety marking at each surveyed slip');
  assert.ok(detail.some((k,i)=>k===3 && near(i,6)),'junction guidance dots');
  for(const [tx,tz] of [[393,523],[62,266]]) {
    const road=await build(tx,tz);
    assert.ok(road.detail.some(k=>k===8),'mapped exit with a striped gore');
    for(let i=0;i<road.detail.length;i++)if(road.detail[i]===8)
      assert.ok(Number.isFinite(road.pos[i*3+1]) && road.uv[i*2+1]>=0);
  }
}
const mid=row(gangnam,4346,7569.2,1649);
assert.ok(mid.paint&65536,'the short turning branch yields to the main carriageway');
assert.ok(row(gangnam,4352.5,7569.2,1731).j>6,'Gangnam through lanes stay visible');
const link=row(gangnam,4409.3,7666.8,1587);
assert.ok(link.j>13.5,'the 7.5 m slip does not cut the bus lane');
assert.equal(link.count,5,'no sixth lane on the 17.7 m gap between measured five-lane sections');
for(let i=mid.i-12;i<=mid.i+12;i++) assert.equal(gangnam.detail[i],1649);
assert.equal(Math.floor((2*10.3-1)/3.2+.35),6);

// At SNU station the surveyed yellow pair lies 0.86 and 1.27 m to the
// same side of the model centre. The visible pair must straddle U=0
// whether both, one or neither survey fit the worker budget.
for(const selectLanes of [undefined,([x,z])=>x===-2348.5 && z===9341.1,()=>false]) {
  const snu=await build(-5,18,{selectLanes});
  let measured=0;
  for(let k=0;k<=15;k++) {
    const {i,count,b,j}=row(snu,-2382.6+2.9*k,9337.94+.37*k,1760);
    assert.equal(count,3);
    assert.ok(j>13.5 && !(b&192),'uninterrupted centre through the straight');
    if(b&2)measured++;
    for(let t=i-2;t<=i+2;t++)
      assert.equal(snu.col[3*t+2]&28,0,'both sides keep their two equally spaced dividers');
    for(const col of [1,2]) {
      assert.ok(Math.abs(snu.uv[2*(i-col)]+snu.uv[2*(i+col)])<1e-6);
      for(const axis of [0,2]) {
        const midpoint=(snu.pos[(i-col)*3+axis]+snu.pos[(i+col)*3+axis])/2;
        assert.ok(Math.abs(midpoint-snu.pos[i*3+axis])<.001,'lane pair is on the road axis');
      }
    }
  }
  if(!selectLanes)assert.ok(measured>5,'real measured styles reach the shader');
  for(let i=0;i<snu.detail.length;i++) {
    if(snu.detail[i]!==3 && snu.detail[i]!==4)continue;
    const x=snu.pos[3*i],z=snu.pos[3*i+2];
    if(x> -2383 && x< -2339 && Math.abs(z-9337.94-(x+2382.6)*.1276)<9) {
      assert.ok(snu.col[3*i+2]>.1,'no separate yellow stripe over the original survey');
      assert.notEqual(snu.detail[i],4,'no displaced white dashes between the shader lanes');
    }
  }
}
// Keep the real phase context. A skewed dash can start in a legal lane
// yet cross a fixed stripe further along. A gap may cross it safely.
for(const [tx,tz,x,z,visible] of [
  [0,19,330.3882,9638.2602,false],    // Sadang, bus lane
  [2,-1,1250.5163,-385.245,false],    // Jongno 3-ga, white edge
  [1,-1,687.0822,-401.5668,false],    // Jongno, curbside bus lane
  [-1,10,-362.3913,5497.0719,false],  // Ichon, inner yellow on a one-way road
  [-4,12,-1691.8215,6003.9295,true],  // The gap falls on blue here
  [8,16,4408.5367,8213.0806,true]     // A valid taper crossing the edge in a gap
]) {
  const {pos,uv,detail,idx,col}=await build(tx,tz);
  const geom=new BufferGeometry();
  geom.setAttribute('position',new BufferAttribute(pos,3));
  geom.setAttribute('uv',new BufferAttribute(uv,2));
  geom.setIndex(new BufferAttribute(idx.filter(i=>detail[i]===4 || detail[i]>=10),1));
  const mesh=new Mesh(geom);
  const hits=new Raycaster(new Vector3(x,200,z),new Vector3(0,-1,0)).intersectObject(mesh);
  assert.ok(hits.some(h=>detail[h.face.a]>=10),'road under '+[tx,tz,x,z]);
  assert.equal(hits.some(h=>detail[h.face.a]===4 && h.uv.y%8<=3),visible,'white dash at '+[tx,tz,x,z]);
  // At Sadang an east T arm previously removed both the bus paint
  // and yellow lines for 18 m. Use the visible face, including the
  // section where the opposite carriageway overlaps from below.
  if(tx===0 && tz===19) {
    const sample=(x,z)=>{
      const h=new Raycaster(new Vector3(x,200,z),new Vector3(0,-1,0))
        .intersectObject(mesh).find(h=>detail[h.face.a]>=10);
      assert.ok(h,'Sadang road '+[x,z]);
      const {a,b,c}=h.face,w=h.barycoord;
      const g=w.x*col[3*a+1]+w.y*col[3*b+1]+w.z*col[3*c+1];
      return {ac:h.uv.x*5,j:24*g-6,code:detail[a]};
    };
    for(let z=9638;z<=9672;z+=.5) {
      const east=353.4-(z-9660.9)*(z<9660.9?1/75.4:1.3/38.8);
      const west=320.4-(z-9586.9)*3.8/121.8,mid=(west+east)/2;
      const center=sample(mid,z);
      assert.ok(Math.abs(center.ac)<.035 && center.j>5.05,'Sadang centre '+z);
      assert.equal(center.code,2818.125);
      for(const side of [-1,1]) {
        const bus=sample(mid+side*2,z);
        assert.ok(Math.abs(bus.ac-side*2)<.06 && bus.j>5.05,'Sadang bus '+[side,z]);
      }
    }
    assert.ok(sample(352.9,9661).j<.6,'Keep the east arm open');
    assert.ok(sample(337,9607).j<4.3,'Keep the real north stop clear');
  }
  geom.dispose();
  mesh.material.dispose();
}

// Cross the actual triangles along a fixed world X or Z and interpolate
// the three shader attributes, independent of either surface's draw order.
function section({pos,uv,col},ids,x,axis) {
  const cuts=[];
  for(let i=0;i<ids.length;i+=3)for(let j=0;j<3;j++){
    const a=ids[i+j],b=ids[i+(j+1)%3],p=pos[3*a+axis],q=pos[3*b+axis];
    if((p>x)===(q>x))continue;
    const t=(x-p)/(q-p),mix=(v,g,o)=>v[g*a+o]*(1-t)+v[g*b+o]*t;
    cuts.push([mix(pos,3,2-axis),5*mix(uv,2,0),5*mix(uv,2,1),24*mix(col,3,1)-6,
      ...[2,3,4].map(bit=>((col[3*a+2]>>bit)&1)*(1-t)+((col[3*b+2]>>bit)&1)*t)]);
  }
  const edges=cuts.map(r=>r[0]),mid=(Math.min(...edges)+Math.max(...edges))/2;
  function at(u) {
    const rows=[];
    for(let i=0;i<cuts.length;i+=2) {
      const a=cuts[i],b=cuts[i+1];
      if((a[1]>u)===(b[1]>u))continue;
      rows.push(a.map((p,k)=>p+(b[k]-p)*(u-a[1])/(b[1]-a[1])));
    }
    return rows;
  }
  return {mid,at};
}

// Samsung-ro. The facing paths are not equal in length. Check the actual
// mesh on both overlapping strips, including the cut into the long one.
{
  const ch=decodeChunk(await read(14,13)),hd=await hdNear(7250,6750,250);
  const [a,b]=[62,63].map(i=>ch.roads[i]),fit=compileApproach(ch,hd,a,b);
  assert.ok(fit);
  assert.deepEqual(fit,MEDIANS[14][13]);
  const [,,x,z,dx,dz,half,n,[[start,end]]]=fit;
  const project=(u,v)=>[(u-x)*dx+(v-z)*dz,(v-z)*dx-(u-x)*dz];
  const yellow=hd.lanes.filter(([x,z,u,v,k,h])=>k===501&&h===111).map(([x,z,u,v])=>[...project(x,z),...project(u,v)]);
  const inBand=([x,z])=>{const [s,d]=project(x,z);return s>50&&s<100&&Math.abs(d+5)<2;};
  const keep=p=>!(p[4]===501&&inBand(p));
  for(const change of [
    {lanes:hd.lanes.filter(keep)}, {crossings:[]}, {stops:hd.stops.slice(0,0)},
    {links:hd.links.filter(p=>p[4]!==91)}, {links:hd.links.filter(p=>p[4]!==1||!inBand(p))},
    {links:hd.links.concat([[x+70*dx,z+70*dz,x+70*dx+dz,z+70*dz-dx,91,0]])}
  ])assert.equal(compileApproach(ch,{...hd,...change},a,b),undefined,'unconfirmed Samsung-ro lanes');
  const next=await build(14,13);
  const fallback=await build(14,13,{selectLanes:keep});
  const code=16*half+n/32;
  assert.ok(!fallback.detail.includes(code));
  const {idx,uv,col,detail,pos}=next;
  const ids=[],q=new Float64Array(pos.length);
  for(let i=0;i<pos.length;i+=3){
    const [s,d]=project(pos[i],pos[i+2]);
    q[i]=s;q[i+2]=d;
  }
  assert.equal(detail.length-fallback.detail.length,12);
  assert.equal(idx.length,fallback.idx.length);
  for(let i=0;i<idx.length;i+=3){
    const k=idx[i],l=idx[i+1],m=idx[i+2];
    if([k,l,m].some(j=>detail[j]===code)){
      assert.ok([k,l,m].every(j=>detail[j]===code),'mixed material across seam');
      ids.push(k,l,m);
    }
    for(let j=i;j<i+3;j++){
      for(let h=0;h<3;h++)assert.equal(pos[3*idx[j]+h],fallback.pos[3*fallback.idx[j]+h]);
    }
  }
  assert.equal(ids.length,2*29*4*3);
  let maxOffset=0,minGap=Infinity,samples=0;
  for(let s=45.5;s<=112.25;s+=.25){
    const stripes=yellow.flatMap(([u,d,v,g])=>{
      if((u>s)===(v>s))return [];
      const p=d+(s-u)*(g-d)/(v-u);
      return Math.abs(p+5)<2?[p]:[];
    });
    assert.equal(stripes.length,2);
    const mid=(stripes[0]+stripes[1])/2;
    const sectionAt=section({pos:q,uv,col},ids,s,0);
    const hits=sectionAt.at(0);
    assert.equal(hits.length,2,'overlapping lane strips at '+s);
    assert.ok(Math.abs(hits[0][0]-hits[1][0])<.002);
    for(const [d,,t,opacity] of hits){
      assert.ok(opacity>=4.75&&Math.abs(t-s)<.002);
      maxOffset=Math.max(maxOffset,Math.abs(d-mid));
    }
    if(s<start+1||s>end-1)continue;
    for(const k of [-2,-1,1,2]){
      const stripe=sectionAt.at(k*(.1*half-.5)/n);
      assert.equal(stripe.length,1);
      const [d,,t,j]=stripe[0];
      assert.ok(j>5.95&&Math.abs(t-s)<.002,'dashes share phase and are visible');
      for(const [x,z,u,v,kind] of hd.links){
        const [a,l]=project(x,z),[b,r]=project(u,v);
        if(kind>3||(a>s)===(b>s))continue;
        minGap=Math.min(minGap,Math.abs(d-l-(s-a)*(r-l)/(b-a)));
      }
    }
    samples++;
  }
  assert.ok(maxOffset<.015&&minGap>1.4);
  for(const s of [35,40,44.9,112.8,114]){
    assert.ok(section({pos:q,uv,col},ids,s,0).at(0).every(p=>p[3]<4.3));
  }
  console.log('Samsung-ro',samples,maxOffset,minGap);
}

// Munseong-ro has overlapping one-way strips. The HD link graph gives two
// through lanes on each side. A missing centre segment must undo the fit.
{
  const file=manifest.chunks['-12,19'].file;
  const ch=decodeChunk(ab('chunks/'+file)),hd=await hdNear(-5750,9750,250);
  const [a,b]=[40,41].map(i=>ch.roads[i]);
  const fit=survey=>compileMedian(ch,survey,a,b);
  assert.deepEqual(fit(hd),MEDIANS[-12][19]);
  const intact=([x,z,,,kind])=>!(kind===501 && Math.abs(x+5581.9)<.01 && Math.abs(z-9857.8)<.01);
  for(const change of [
    {lanes:hd.lanes.filter(intact)}, {stops:[]},
    {links:hd.links.concat([[-5600,9857,-5606,9868,91,0]])},
    {crossings:hd.crossings.concat([[-5602,9862,1,0,8,1.5]])},
    {links:hd.links.filter(([x])=>Math.abs(x+5581.9)>.7)}
  ])assert.equal(fit({...hd,...change}),undefined,'invalid pair must not bake');

  const {pos,idx,uv,col,detail}=await build(-12,19);
  const old=await build(-12,19,{selectLanes:intact});
  assert.equal(Buffer.compare(Buffer.from(pos.buffer),Buffer.from(old.pos.buffer)),0);
  assert.equal(Buffer.compare(Buffer.from(idx.buffer),Buffer.from(old.idx.buffer)),0);
  const ids=[];
  for(let i=0;i<idx.length;i+=3) {
    const tri=idx.subarray(i,i+3);
    if(detail[tri[0]]===old.detail[tri[0]])continue;
    assert.ok(tri.every(k=>old.detail[k]===721 && detail[k]===1072+2/32));
    ids.push(...tri);
  }
  assert.ok(ids.length,'missing shared median');
  // Intersect the actual two meshes with vertical planes every metre. Never
  // trust draw order in the overlap, both faces must give the same paint.
  const bars=hd.stops.filter(([x])=>x===-5552.5||x===-5650.9);
  assert.equal(bars.length,2);
  for(let x=-5652;x<=-5551;x++) {
    const {mid,at}=section({pos,uv,col},ids,x,0);
    const axes=at(0);
    assert.equal(axes.length,2);
    assert.ok(axes.every(([z])=>Math.abs(z-mid)<.005),'median at x='+x);
    assert.ok(Math.abs(axes[0][2]-axes[1][2])<.001,'shared dash phase');
    const left=at(-3.1),right=at(3.1);
    assert.equal(left.length,1);
    assert.equal(right.length,1);
    assert.ok(Math.abs((left[0][0]+right[0][0])/2-mid)<.005,'lane spacing');
    // The bars are oblique. A fixed X can straddle a stop.
    for(const [z,u,,j] of [...axes,...left,...right]){
      const gap=Math.min(...bars.map(([p,q,r,t])=>
        ((p-x)*(t-q)+(z-q)*(r-p))/Math.hypot(r-p,t-q)));
      if(gap<-.1)assert.ok(j<4.3,'stop line at '+[x,z]);
      if(!u&&gap>.5)assert.ok(j>4.75,'double stripe');
      if(gap>1.25)assert.ok(j>5.95,'through lanes');
    }
  }
}

// Jangseungbaegi-ro. A through road opposite two shorter ribbons with a
// side street at their join. The material switch must stay off the paint.
{
  const ch=decodeChunk(ab('chunks/'+manifest.chunks['-7,12'].file));
  const hd=await hdNear(-3250,6250,250),ways=[28,29,27].map(i=>ch.roads[i]);
  const fit=(survey,tile=ch)=>compileSplit(tile,survey,...ways);
  assert.deepEqual(fit(hd),MEDIANS[-7][12]);
  const intact=([x,z])=>x!==-3339.9||z!==6408;
  for(const change of [
    {lanes:hd.lanes.filter(intact)}, {links:hd.links.filter(([x])=>x!==-3335.3)},
    {links:hd.links.concat([[-3338,6410,-3337,6402,91,0]])},
    {stops:hd.stops.concat([[-3339,6410,-3345,6410]])},
    {crossings:hd.crossings.concat([[-3339,6410,0,-1,8,1.5]])}
  ])assert.equal(fit({...hd,...change}),undefined,'split must reject a changed survey');
  assert.equal(fit(hd,{...ch,roads:[...ch.roads,{c:4,w:6,pts:[-3340,6410,-3360,6410]}]}),undefined);

  const road=await build(-7,12),old=await build(-7,12,{selectLanes:intact});
  const {pos,idx,detail,col}=road,ids=[];
  assert.equal(Buffer.compare(Buffer.from(pos.buffer),Buffer.from(old.pos.buffer)),0);
  assert.equal(Buffer.compare(Buffer.from(idx.buffer),Buffer.from(old.idx.buffer)),0);
  let transitions=0;
  for(let i=0;i<idx.length;i+=3) {
    const tri=idx.subarray(i,i+3);
    if(tri.every(k=>detail[k]===old.detail[k]))continue;
    assert.ok(tri.every(k=>old.detail[k]===881));
    if(tri.some(k=>detail[k]===881)) {
      assert.ok(tri.every(k=>col[3*k+1]===0),'material transition must be hidden');
      transitions++;
    } else {
      assert.ok(tri.every(k=>detail[k]===880+2/32));
      ids.push(...tri);
    }
  }
  assert.equal(transitions,8);
  for(let z=6276;z<=6441;z++){
    const {mid,at}=section(road,ids,z,2);
    const axes=at(0),lanes=[...at(-2.5),...at(2.5)],edges=[...at(-4.98),...at(4.98)];
    if(z>=6371&&z<=6435 || z>=6293&&z<=6337){
      assert.equal(axes.length,2);
      assert.ok(axes.every(([x,,,j])=>Math.abs(x-mid)<.005 && j>4.75),'median z='+z);
      assert.ok(Math.abs(axes[0][2]-axes[1][2])<.001);
      assert.equal(lanes.length,2);
      assert.ok(lanes.every(([x,,,j])=>Math.abs(Math.abs(x-mid)-3.3)<.15 && j>5.95));
      assert.equal(edges.length,2);
    }
    // Preserve the actual worker's crossing pads on either side of the
    // junctions, including their directional arrows and the stop bars.
    if(z>=6439 || z>=6365&&z<=6367 || z>=6342&&z<=6351 || z<=6287)
      assert.ok([...axes,...lanes,...edges].every(([,,,j])=>j<.6),'crossing z='+z);
  }
}

// Sejong-daero. A 390 m one-way source overlaps an opposite strip for
// only part of its length. Keep the surveyed dashes at either approach.
{
  const ch=decodeChunk(ab('chunks/'+manifest.chunks['-1,-2'].file));
  const hd=await hdNear(-250,-750,250);
  const intact=([x,z,,,k])=>k!==501||Math.abs(z+789.4)>.01||Math.abs(x+74.8)>.01;
  assert.deepEqual(compileCorridor(ch,hd),MEDIANS[-1][-2]);
  assert.equal(compileCorridor(ch,{...hd,stops:[]}),undefined);
  assert.equal(compileCorridor(ch,{...hd,links:hd.links.filter(([,z])=>z!==-817)}),undefined);
  assert.equal(compileCorridor(ch,{...hd,links:hd.links.concat([[-75,-780,-81,-778,91,0]])}),undefined);
  // A changed merge beyond the through section invalidates the cuts too.
  assert.equal(compileCorridor(ch,{...hd,links:hd.links.filter(([,z])=>z!==-713.2)}),undefined);
  const road=await build(-1,-2),old=await build(-1,-2,{selectLanes:intact});
  const bare=await build(-1,-2,{paint:false});
  assert.equal(bare.detail.includes(1552.125),false,'RPL1 material mismatch must skip the fit');
  const {pos,idx,detail,col,uv}=road,ids=[];
  assert.equal(Buffer.compare(Buffer.from(pos.buffer),Buffer.from(old.pos.buffer)),0);
  assert.equal(Buffer.compare(Buffer.from(idx.buffer),Buffer.from(old.idx.buffer)),0);
  let hidden=0,adjusted=0;
  for(let i=0;i<idx.length;i+=3){
    const tri=idx.subarray(i,i+3);
    if(tri.every(k=>detail[k]===old.detail[k]))continue;
    assert.ok(tri.every(k=>old.detail[k]===1553||old.detail[k]===881));
    if(tri.every(k=>detail[k]===1552+4/32))ids.push(...tri);
    else {
      assert.ok(tri.every(k=>col[3*k+1]*24-6<=-1),'visible transition');
      hidden++;
    }
  }
  assert.equal(hidden,16);
  for(let i=0;i<detail.length;i++){
    if(detail[i]>=2&&detail[i]<=4){
      assert.equal(detail[i],old.detail[i]);
      assert.equal(uv[2*i],old.uv[2*i]);
      if(uv[2*i+1]!==old.uv[2*i+1]){
        assert.equal(detail[i],4,'crossing or stop changed');
        assert.ok(Math.abs(uv[2*i+1]-old.uv[2*i+1])<1.1);
        adjusted++;
      }
    }
    const x=pos[3*i],z=pos[3*i+2];
    if(x>-95&&x< -55&&(z>=-859&&z<=-852 || z>=-678&&z<=-670)&&
      [1552.125,1553,1009.125,1153.125].includes(detail[i]))
      assert.ok(col[3*i+1]*24-6<.6,'crossing at '+[x,z]);
  }
  assert.ok(adjusted>0);
  for(let z=-840;z<=-713;z++){
    const {mid,at}=section(road,ids,z,2);
    const axes=at(0);
    assert.equal(axes.length,1);
    assert.ok(Math.abs(axes[0][0]-mid)<.005 && axes[0][3]>4.75,'median z='+z);
    const [west,east]=[at(9.18)[0],at(-9.18)[0]];
    assert.ok(Math.abs((west[0]+east[0])/2-mid)<.005);
    if(z>=-737&&z<=-733)assert.ok(east[3]<.6,'driveway must remain open');
    if(z>=-819&&z<=-718){
      const outer=at(-6.9),inner=at(-4.6);
      assert.ok(outer.length&&inner.length);
      if(z>=-782&&z<=-756)assert.ok(outer.every(p=>p[6]>.5),'HD outer double paint');
      if(z>=-745&&z<=-720)assert.ok(inner.every(p=>p[5]>.5),'HD middle double paint');
      if(z>=-812&&z<=-792)assert.ok(outer.every(p=>p[6]<.5)&&inner.every(p=>p[5]<.5));
      if(z>=-737&&z<=-733)assert.ok(outer.every(p=>p[3]>13.5),'false solid at entrance');
    }
  }
}
// Mapo north and Cheonho south. Trace each B2 divider and adjacent A2
// lane offsets under the real decks. A fallback stripe alone cannot pass.
for(const [tx,tz,ax,az,bx,bz,rise,offsets] of [
  [-7,6,-3129.5,3320.5,-3146.7,3289.4,-.443,[-14.43,-2.28,0,1.70,5.15]],
  [24,5,12347,2820.6,12334.3,2834.8,.45,[-23.83,-20.20,-2.12,0,1.73,5.27,8.66]]
]){
  const key=tx+','+tz, hd=await hdChunk({tx,tz});
  assert.ok(hd.lanes.some(([x,z,a,b,k,t])=>x===ax&&z===az&&a===bx&&b===bz&&k===503&&t===212),key);
  const tile=decodeTerrainTile(ab('chunks/height_'+(tx>>1)+'_'+(tz>>1)+'.bin'),1);
  // The collider's ceiling lookup also needs the loaded local terrain.
  initTerrainOverview(manifest.grid,encodeTerrainOverview({...tile,nx:tile.n,nz:tile.n}));
  const mesh=await build(tx,tz), collider=new ChunkCollider(), {pos,idx,detail}=mesh;
  collider.setRoad(key,mesh,msg.roadSegs);
  collider.setChunk(key,msg.coll,msg.bounds);
  // Both local forks must also arrive above the rendered terrain.
  const ramp=msg.roadSegs.find(r=>r.ys&&(tx===-7
    ? r.f===139&&Math.hypot(r.pts.at(-1)[0]+3137.6,r.pts.at(-1)[1]-3271.6)<.1
    : r.f===147&&Math.hypot(r.pts[0][0]-12269.2,r.pts[0][1]-2903.1)<.1));
  assert.ok(ramp,'missing fork '+key);
  for(let i=1;i<ramp.pts.length;i++){
    const [x,z]=ramp.pts[i-1],[a,b]=ramp.pts[i], n=Math.ceil(Math.hypot(a-x,b-z)/.5);
    for(let j=0;j<=n;j++){
      const t=j/n, y=ramp.ys[i-1]*(1-t)+ramp.ys[i]*t;
      const h=sampleTri(tile.heights,tile.n,tile.n,tile.x0,tile.z0,tile.cell,x+t*(a-x),z+t*(b-z),tile.cover);
      assert.ok(y>=h,'buried fork '+[key,i,j,y,h]);
    }
  }
  const stripes=[], len=Math.hypot(bx-ax,bz-az), dx=(bx-ax)/len, dz=(bz-az)/len;
  for(let i=0;i<idx.length;i+=3)if(detail[idx[i]]===4)
    stripes.push([3*idx[i],3*idx[i+1],3*idx[i+2]]);
  const x0=(ax+bx)/2,z0=(az+bz)/2, {links}=await hdNear(x0,z0,tx===-7?240:140);
  const local=(x,z)=>[(x-x0)*dx+(z-z0)*dz,(x-x0)*dz-(z-z0)*dx];
  const tracks=links.map(([x,z,a,b])=>[...local(x,z),...local(a,b)]);
  for(const u of offsets){
    const heights=[];
    let previous, roof=Infinity, marked=0, grade=0;
    // Include the Mapo split where the old barrier crossed lane 3.
    const through=tx===-7&&u!==0&&Math.abs(u)<6;
    for(let s=through?-120:-65;s<=(through?210:65);s+=.5){
      let v=0;
      if(u!==0){
        const [a,h,b,k]=tracks.find(([a,h,b,k])=>s>=a&&s<b&&Math.abs(h-u)<2.25&&Math.abs(k-u)<2.25);
        v=h+(k-h)*(s-a)/(b-a);
      }
      const x=x0+s*dx+v*dz,z=z0+s*dz-v*dx;
      const ref=previous??sampleTri(tile.heights,tile.n,tile.n,tile.x0,tile.z0,tile.cell,x,z,tile.cover);
      const y=collider.roadAt(x,z,ref+2.8,ref);
      assert.ok(Number.isFinite(y),'missing road '+[key,u,s]);
      if(previous!==undefined&&Math.abs(s)<=65)grade=Math.max(grade,2*Math.abs(y-previous));
      previous=y;
      roof=Math.min(roof,collider.roadCeilAt(x,z,y,y+20)-y);
      assert.ok(!collider.push({x,z},1.606,y+.6),'lane blocked '+[key,u,s]);
      if(u===0&&Math.abs(s)<=len/2){
        heights.push(y);
        if(stripes.some(([a,b,c])=>Math.abs(triHitY(pos,a,b,c,x,z)-y-.022)<.006))marked++;
      }
    }
    assert.ok(grade<.11&&roof>=4.5&&isFinite(roof),'grade/clearance '+[key,u,grade,roof]);
    if(u===0){
      assert.equal(marked,heights.length,'survey ribbon dropouts at '+key);
      assert.ok(Math.abs(heights.at(-1)-heights[0]-rise)<.09,'wrong sign or grade '+key);
      assert.ok(Math.max(...heights)-Math.min(...heights)<.55,'bump under lane '+key);
    }
  }
}
initTerrainOverview(manifest.grid,ab(manifest.terrain.overview));
console.log('[PASS] Seoul, Daegu and Busan counts, dash phase, joins and centred survey paint');
