// Exercise the asset compiler and the near mesh together. The shader's
// longitudinal distance is 5 * uv.y, including any asphalt end overhang.
import assert from 'node:assert/strict';
import { checkSamgakji,samgakjiBox,checkStationEdges,checkStationCrossings } from './helpers/samgakji.mjs';
import fs from 'node:fs';
import { checkSejong,checkSejongEast } from './helpers/sejong.mjs';
import { busCoordinate } from '../scripts/lib/gangnam-strokes.mjs';
import { checkGangnam } from './helpers/gangnam.mjs';
import { checkTeheran } from './helpers/teheran.mjs';
import { BufferAttribute, BufferGeometry, Mesh, Raycaster, Vector3 } from 'three';
import { paintGraph } from '../scripts/lib/paint-paths.mjs';
import { createLaneMatcher } from '../scripts/lib/paint-count.mjs';
import { regionalChunk } from '../scripts/lib/paint-regions.mjs';
import { compileMedian, compileSplit, compileCorridor, compileApproach } from '../scripts/build-road-medians.mjs';
import { fitMojeongyo } from '../scripts/fit-mojeongyo-crossings.mjs';
import { fitStationCrossings } from '../scripts/fit-station-crossings.mjs';
import { MEDIANS,entrances,forkEdges,deckPaint,setPaint,stationSignature,streetSignature,medianSignature } from '../public/structs/road-paint.js';
import { STATIONS, SAMSEONG, PLATFORM_WALKS, SIDE_STREETS } from '../public/structs/station-paint.js';
import { platformPads, streetPads } from '../public/traffic-ext/crossing-paint.js';
import { throughStreets, sideCrossing } from '../scripts/lib/through-streets.mjs';
import { medianWalks } from '../scripts/lib/median-walks.mjs';
import { platformWalks, accessOffset } from '../scripts/lib/platform-walks.mjs';
import { supportSpan } from '../public/structs/overpass-grades.js';
import { hdChunk,hdNear } from '../public/traffic-ext/hd-roads.js';
import { stopBoxes } from '../scripts/lib/bus-junctions.mjs';
import { turnCaps } from '../public/traffic-ext/turn-caps.js';
import { paintKey, stripeFlags } from '../public/traffic-ext/paint-key.js';
import { ChunkCollider, sampleTri, triHitY, initTerrainOverview } from '../src/streamer.js';
import { placeBoulevardTrees } from '../src/props/sidewalk-props-placement.js';
import { cellOf, plan } from '../public/nav/nav.js';
import { paintedCrossings } from '../public/npc/crosswalk.js';
import { encodeTerrainOverview,decodeTerrainTile,decodeChunk,decodeTerrainOverview, encodeChunk, ROOF_PALETTE } from '../src/chunk-format.js';
import { getWorkerBridges, setHanBridgePacked } from '../src/han-geo.js';
import { WORKER_TABLES } from '../src/worker-tables.js';

// A walk runs from kerb to kerb of our road, so its middle can slide along it from the surveyed one.
const slides=(p,x,z,d)=>Math.abs((p.x-x)*p.ux+(p.z-z)*p.uz)<3.1 && Math.abs((p.x-x)*p.uz-(p.z-z)*p.ux)<d;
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
{
  // A side road ends on the axis of a sloping divided carriageway.
  // Trim only its rendered strip, from either end, leaving a short
  // overlap at both corners and the same arc at the first visible row.
  const left=[-20,0,0,0,9,1,0,1,1,false],right=[0,0,20,0,10,1,0,2,1,false];
  const side=(pts,segs=[left,right],extra={})=>{
    const branch={c:4,w:8,f:0,pts,...extra},main={c:1,w:18,f:2,pts:[[-20,0],[0,0],[20,0]]};
    entrances({tx:88,tz:88},[branch,main,main,{c:4,w:8,f:0,pts:[[0,0],[0,-20]]}],()=>segs);
    return branch;
  };
  for(const reverse of [false,true]) {
    const pts=[[0,0],[0,38]];
    if(reverse)pts.reverse();
    const r=side(pts),p=[0,3,6,9,12,15,19,22,25,28,31,34,38].map(z=>[0,z]);
    assert.equal(r.mouth,reverse?-8.82:8.82);
    if(reverse)p.reverse();
    const q=p.slice(),i=reverse?q.length-1:0;
    q[i]=[0,-2.2];
    q.arc=1.5;
    setPaint(q,p,r);
    assert.deepEqual(q[i],[0,8.82]);
    assert.equal(p[i][1],0);
    assert.equal(r.pts.at(reverse?-1:0)[1],0);
    if(reverse)q.reverse();
    for(let a=1;a<q.length;a++)assert.ok(q[a][1]>q[a-1][1]);
    assert.equal(q[4][1],12);
    assert.ok(Math.abs(q.arc-(reverse?1.5:1.5+8.82+2.2))<1e-8);
  }
  const path=[[0,0],[0,40]];
  for(const segs of [[left],[right],[left,[...right.slice(0,9),true]],
    [left,[20,0,0,0,10,-1,0,2,1,false]],
    [left,[0,0,-20,0,10,-1,0,2,1,false]],
    [left,right,[0,0,0,-20,4,0,-1,3,4,false]]])
    assert.equal(side(path,segs).mouth,undefined);
  for(const extra of [{f:1},{f:2},{f:64},{beforeClip:path},{paintPath:path},{w:13}])
    assert.equal(side(path,undefined,extra).mouth,undefined);
  for(const p of [[[0,0],[0,12]],[[0,0],[9,31]]])assert.equal(side(p).mouth,undefined);
  const bend=[[0,0],[0,4],[2,9],[5,20]],q=bend.slice();
  setPaint(q,bend,{...side(path),pts:bend});
  assert.deepEqual(q,bend);
  // An uncut Han overlay has additional intermediate points. A
  // genuine cut or a missing bend must not inherit the full fit.
  const full=[[0,0],[0,20],[0,40]],dense=[[0,0],[0,5],[0,20],[0,30],[0,40]];
  assert.equal(side(dense,undefined,{paintPath:full}).mouth,8.82);
  assert.equal(side(full.slice(),undefined,{paintPath:full}).mouth,undefined);
  assert.equal(side(dense.slice(0,-1),undefined,{paintPath:full}).mouth,undefined);
  assert.equal(side(path,undefined,{paintPath:full}).mouth,undefined);
}
const first=r([10,80,28,80]), reverse=r([51,80,28,80]);
const straight=compile([first,reverse]);
assert.equal(straight.stats.joins,1);
assert.equal(straight.out.get('0,0').get(paintKey(2,14,0,reverse.pts))[0],2*512);
// A blue line can start or end with no change of road direction,
// centre, width or lane count. Keep the longitudinal coordinate.
{
  const pair=(a,b)=>compile([r(first.pts,a),r([28,80,57,80],b)]);
  for(const [a,b] of [[2,6],[2,10],[6,10],[4,8]]) {
    assert.deepEqual(pair(a,b).out,pair(a&2,b&2).out);
    assert.equal(pair(a,b).stats.joins,1);
  }
  for(const f of [1,5,9,16,18,50,130,138,147])
    assert.equal(stripeFlags(2,14,f),f,'keep deck and continuation flags');
  assert.equal(pair(2,4).stats.joins,0);
  assert.equal(pair(130,138).stats.joins,0);
}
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
assert.ok(shader.includes('nr-1.:-nr,3.') && shader.includes('dCStud=abs(absA-max(.145,island))') && shader.includes('dCStud=absA;') && !shader.includes('vRdGuide'));

// Use the measured island only on double-centre, two-way ribbons.
// The median on a shared one-way bus lane uses another coordinate system.
assert.ok(shader.includes('island=(1.-isOne)*med*step(.5,vHdPaint.x)'));
assert.ok(shader.includes('sideW=max(2.2,hw-.5-island)') && shader.includes('(absA-island)/lw'));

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
async function build(tx,tz,{neighbours=true,paint=true,selectLanes,xw,hd=undefined}={}) {
  hd??=await hdChunk({tx,tz});
  const nbBufs=[];
  if(!paint && hd)delete hd.paint;
  if(selectLanes)hd.lanes=hd.lanes.filter(selectLanes);
  if(neighbours) for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) if(i||j) {
    const b=await read(tx+i,tz+j);
    if(b)nbBufs.push(b);
  }
  const dem='chunks/height_'+(tx>>1)+'_'+(tz>>1)+'.bin';
  const key=tx+','+tz;
  await self.onmessage({data:{type:'build',key,lod:'near',buffer:await read(tx,tz),nbBufs,hd,xw,
    demBuf:fs.existsSync(path(dem))?ab(dem):null}});
  assert.equal(msg.key,key);
  assert.equal(msg.type,'built',msg.message);
  return msg.road;
}
// Daegu. Two unmarked 4 m ramps continue 5.4 m one-way decks.
// Omitting them from the height pass created a 5.8 m step on both routes.
{
  const tx=288,tz=366,hd=await hdChunk({tx,tz});
  const {roads}=decodeChunk(await read(tx,tz));
  const bake=roads=>{
    const g=paintGraph();
    g.add({tx,tz,roads},false);
    return g.bake().out.get(tx+','+tz);
  };
  const narrow=r=>r.w===4 && r.flags===51;
  const records=bake(roads);
  for(const [key,[phase]] of bake(roads.filter(r=>!narrow(r))))
    assert.equal(records.get(key)?.[0],phase,'keep lane count and dash phase');
  const ramps=roads.filter(narrow);
  assert.equal(ramps.length,2);
  for(const r of ramps) {
    const key=paintKey(r.c,r.w,r.flags,r.pts);
    assert.ok(records.has(key),'bake the unmarked ramp');
    assert.deepEqual(hd.paint.get(key),records.get(key),'published ramp heights');
  }
  for(const neighbours of [false,true]) {
    await build(tx,tz,{hd:structuredClone(hd),neighbours});
    for(const [x,z,from,to] of [[144291.4,183225,5.4,4],[144302.9,183180.5,4,5.4]]) {
      const edge=(w,i)=>msg.roadSegs.find(r=>r.ys && r.w===w && r.f===51 &&
        Math.hypot(r.pts.at(i)[0]-x,r.pts.at(i)[1]-z)<.1);
      const a=edge(from,-1),b=edge(to,0);
      assert.ok(a && b,'missing Daegu through connection');
      assert.ok(Math.abs(a.ys.at(-1)-b.ys[0])<.01,'common deck height at '+x);
      assert.equal((from===4?a:b).pts.arc,undefined,'unmarked ramp');
    }
  }
}
// At these longer ramps the 5% rise from ground exceeds the narrow
// deck's 5.8 m limit. The 5.4 m road must use the same cap.
{
  await build(-6,115);
  for(const [x,z] of [[-2939.8,57658.3],[-2934.7,57664.1]]) {
    const h=[];
    for(const r of msg.roadSegs)if(r.ys && r.f===51)for(const i of [0,-1])
      if(Math.hypot(r.pts.at(i)[0]-x,r.pts.at(i)[1]-z)<.1)h.push(r.ys.at(i));
    assert.equal(h.length,2);
    assert.ok(Math.abs(h[0]-h[1])<.01,'shared height cap at '+x);
  }
}
const midblock=new Map();
// Yongsan Station. Replay the client's actual SXWK stream and inspect only
// the indexed faces, including where the bus lane slopes across the DEM.
{
  const bytes=Buffer.from(ab('data/seoul-crossings.bin'));
  assert.ok(fitStationCrossings(bytes).equals(bytes),'station crossing bake is current');
  const before=[Buffer.from(bytes.subarray(0,10))];
  for(let q=10;q<bytes.length;q+=14) {
    const x=bytes.readInt32LE(q)/10,z=bytes.readInt32LE(q+4)/10;
    if(!(x===-1077.2 && z===4165.7 || x===-1057.8 && z===4200.6))before.push(bytes.subarray(q,q+14));
    const key=Math.floor(x/500)+','+Math.floor(z/500);
    if(!midblock.has(key))midblock.set(key,[]);
    const u=bytes.readInt16LE(q+8)/1e4,v=bytes.readInt16LE(q+10)/1e4;
    midblock.get(key).push(x-u*1.8,z-v*1.8,u,v,bytes[q+12]/10,bytes[q+13]);
  }
  before[0].writeUInt32LE(before.length-1,6);
  assert.deepEqual(fitStationCrossings(Buffer.concat(before)),bytes,'repeatable bake, all other rows unchanged');
  for(const marks of [null,Float32Array.from(midblock.get('-3,8'))]) {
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
      // The ends follow our kerb, here within a few decimetres of the survey.
      assert.ok(Math.abs(hit.uv.x-t)<.25 && Math.abs(30*col[3*hit.face.a]-r)<.3);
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
  for(const [a,b] of [[[122.2,-262],[123.4,-276.6]],[[126.5,-318.2],[125.9,-303.2]]])
    for(const [from,to] of [[a,b],[b,a]]) {
      const {ok,pts,grid}=await plan(game,...from,...to,{cache:false});
      const length=pts.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-pts[i][0],z-pts[i][1]),0);
      assert.ok(ok && length>14 && length<20,'Mojeongyo route '+length);
      for(let i=5;i<=15;i++) {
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
// NGII also records a double centre as two separate 501/111 traces
// (e.g. Hangang-daero 77-gil). Reuse the lane frame and the median
// spacing channel. An isolated hit or an overlapping copy stays single.
{
  const trace=(z,reverse=false,t=111)=>[reverse?140:60,100+z,reverse?60:140,100+z,501,t];
  const narrow=[trace(.18),trace(-.18,true)], wide=[trace(1.25),trace(-1.25,true)];
  const way=(a,b,flags=0)=>r([a,100,b,100],flags,15);
  const road=(lanes,roads=[way(40,160)])=>street(roads,{lanes}).road;
  const sample=(mesh,x)=>row(mesh,x,100,1200).paint;
  const half=k=>Math.max(.145,((k>>17)-1)*.05);
  const pair=road(narrow),single=road(narrow.slice(0,1));
  for(const name of ['pos','uv','detail','idx'])assert.deepEqual(pair[name],single[name]);
  assert.equal(sample(pair,100)&(16384|255),34);
  assert.ok(Math.abs(half(sample(pair,100))-.18)<.026);
  for(const lanes of [
    [trace(.18)], [trace(.06),trace(-.06,true)], [trace(.18),trace(-.18)],
    [trace(.18),trace(.35,true)], [trace(.2),trace(-.2,true),trace(.66)],
    [trace(.18),[101,99.82,99,99.82,501,111]]
  ])assert.equal(sample(road(lanes),100),sample(single,100));
  for(const t of [112,121,123,124]) {
    const explicit=trace(0,false,t);
    assert.equal(sample(road([explicit,...wide]),100),sample(road([explicit]),100));
  }
  // Hangang-daero 77-gil. One trace turns by 15 degrees for 6 m
  // before returning to parallel. Do not leave one single row there.
  const taper=road([trace(-1,true),[60,100.25,97,100.25,501,111],
    [97,100.25,103,101.85,501,111],[103,101.85,140,101.85,501,111]]);
  for(const x of [94,97,100,103,106])assert.equal(sample(taper,x)&34,34);
  const crossing=road([[95,98.04,105,100.84,501,111],[105,99.16,95,101.96,501,111]]);
  for(const x of [97,100])assert.equal(sample(crossing,x)&32,0);
  const m=road([trace(1.7),trace(-1.7,true)]);
  for(let x=61;x<=139;x+=3) {
    const d=half(sample(m,x));
    assert.ok((7-d)/2>=2.85,'room for both lanes');
    if(x>61)assert.ok(Math.abs(d-half(sample(m,x-3)))<=.59,'smooth ends');
  }
  assert.ok(half(sample(m,100))>1.2);
  assert.equal(half(sample(m,61)),.145);
  // The asphalt overlaps the cut by 2.2 m. Both overhangs should keep
  // the same width as the through lane, even with the other way reversed.
  for(const b of [way(100,160),way(160,100)]) {
    const split=road(wide,[way(40,100),b]);
    for(const x of [94,97,97.8,102.2,103,106]) {
      const p=row(split,x,100,1200);
      assert.ok(p.dist<.01);
      assert.equal(half(p.paint),1.25);
    }
  }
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
// The wide pair east of Samseong overlaps by more than eight metres.
const arterial=street([pair[0],r([160,88.5,40,88.5],2,20)]).road;
for(const z of [88.5,100])assert.equal(shift(arterial,z),85);
const stacked=street([pair[0],r([160,92,40,92],2,20)]).road;
assert.equal(shift(stacked,100),-1);
const tilted=street([pair[0],r([160,83,40,81],2,20)]).road;
assert.equal(shift(tilted,100),20);
const measured=street(pair,{lanes:[[60,91.2,140,91.2,501,111],[140,91.6,60,91.6,501,111]]}).road;
assert.equal(82+10-shift(measured,82)*.05,91.4);
assert.equal(100-10+shift(measured,100)*.05,91.4);
// A slight bend used to change V across one row, rotating the local axis
// used for projecting a stop or crossing. Opposing dash phases must match.
for(const m of [measured,tilted]) {
  const p=row(m,100,100,1601),q=row(m,100,82,1601);
  for(const {i} of [p,q])for(let j=i-2;j<=i+2;j++)
    assert.equal(m.uv[2*j+1],m.uv[2*i+1],'transverse row has one station');
  assert.ok(phaseError(p.arc+q.x-p.x+q.arc,3)<.002,'same dash on both sides');
}
// A shorter opposing street must not reset or reverse dash progress
// twice on the uninterrupted carriageway. The middle can still align.
{
  const road=street([r([57,100,148,100],2,20),pair[1]]).road;
  const {pos,uv,detail}=road;
  let last,checked=0;
  for(let i=0;i<detail.length;i++) {
    if(Math.floor(detail[i])!==1601 || pos[3*i+2]!==82)continue;
    if(last!=null) {
      const dx=pos[3*last]-pos[3*i],ds=5*(uv[2*i+1]-uv[2*last+1]);
      assert.ok(dx>0 && ds>.899*dx && ds<1.101*dx,'local dash spacing '+[dx,ds]);
      checked++;
    }
    last=i;
  }
  assert.ok(checked>=39);
  const p=row(road,100,100,1601),q=row(road,100,82,1601);
  assert.ok(phaseError(p.arc+q.x-p.x+q.arc,3)<.002);
}
const separated=street([pair[0],r([160,78,40,78],2,20)]).road;
assert.equal(shift(separated,100),-1);
// A measured bus pair can cover a narrow gap only with independent
// centre lines on the same road. Never extend surface across a deck.
{
  const roads=[r([40,100,160,100],6,20),r([160,78,40,78],2,20)];
  const lanes=[[42,89.4,158,89.4,501,111],[158,88.6,42,88.6,501,111]];
  const survey={medians:[[.8,3.2,42,89,158,89]]};
  const paved=(roads,hd)=>{
    const c=new ChunkCollider();
    const road=street(roads,hd).road;
    c.setRoad('0,0',{...road,idx:road.idx.filter(i=>road.detail[i]>=10 && !(road.detail[i]&8))});
    return Number.isFinite(c.roadAt(104,89));
  };
  assert.ok(paved(roads,{lanes,survey}));
  assert.ok(!paved(roads,{lanes}));
  assert.ok(!paved(roads,{lanes:lanes.slice(1),survey}));
  assert.ok(!paved(roads,{lanes,survey:{medians:[[.8,3.2,42,90,158,90]]}}));
  const split=[roads[0],{...roads[1],flags:3}];
  assert.ok(!paved(split,{lanes,survey}));
  assert.deepEqual(street(split,{lanes,survey}).road.pos,street(split,{lanes}).road.pos);
  // A wide separation requires two-sided clearance and the named
  // platform if the original reach stops at a kerb.
  const narrow=[r([40,100,160,100],6,8.6),r([160,81,40,81],2,9.3)];
  const pair=[[42,89.72,158,89.72,501,111],[158,88.28,42,88.28,501,111]];
  const verified=(sides,refs=[])=>({lanes:pair,survey:{
    medians:[Object.assign([1.44,3.25,42,89,158,89],{sides,refs})]
  }});
  assert.ok(paved(narrow,verified([5,8])),'directed road widths');
  assert.ok(!paved(narrow,verified([8,5])),'clearance on the wrong side');
  assert.ok(!paved(narrow,verified([5,8],[[103,93]])),'missing platform');
}
// On an undivided road, change the paint at the projected station.
// Preserve both lane widths even if the surveyed street is offset.
{
  const survey={turns:[[2,80,101,96,101,111,101],[2,111,101,97,101,80,101],
    [2,130,92,130,108],[2,55,109,66,109]]};
  const u=street(avenue,{survey});
  for(const key of ['idx','pos','detail','uv'])assert.deepEqual(u.road[key],bare.road[key]);
  for(const x of [85,99,107])assert.equal(row(u.road,x,100,1120).b&1,1);
  for(const x of [60,75,116,130])assert.equal(row(u.road,x,100,1120).b&1,0);
  // One matched opening on both sides of a centre bus lane.
  const busPair=[pair[0],r([160,82,40,82],6,20)];
  const fitted=street(busPair,{survey:{turns:[[2,112,91,101,91],[2,101,91,80,91]]}}).road;
  for(const [z,code] of [[100,1601],[82,1603]]) {
    const a=row(fitted,100,z,code),b=row(fitted,135,z,code);
    assert.ok((a.paint&16384) && (a.b&2) && (a.paint>>17)>0);
    assert.ok(!(b.paint&16384) && (b.paint>>17)>0);
  }
}
// Two nine metre carriageways do not automatically imply a median.
// On the same pair, continue a confirmed double line to the nearby bar.
{
  const roads=[r([40,100,160,100],2,9),r([160,92,40,92],2,9)];
  const none=street(roads).road,marked=street(roads,{city:[[80,96,120,96,121]]}).road;
  for(const z of [92,100]) {
    const mask=(m,x)=>row(m,x,z,721).paint>>17;
    assert.equal(mask(none,100),0);
    assert.ok(mask(marked,100)>0 && mask(marked,127)>0);
    assert.equal(mask(marked,148),0);
  }
}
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
// Two surface bus flag changes plus a measured median on a curved
// approach. Only a change of designation should change the surface code.
for(const [ax,az,bx,bz,x,z,c,delta=2,ac=0] of [
  [6,-2,5,-2,2987.9,-613,993],[14,1,14,0,7244.5,498.7,1233],
  [-2,-1,-1,-1,-518,-398,1075,0,-.206]
]) {
  const first=await build(ax,az),next=await build(bx,bz);
  const a=row(first,x,z,c,ac),b=row(next,x,z,c+delta,ac);
  assert.ok(a.dist<.001 && b.dist<.001);
  assert.ok(phaseError(a.arc,b.arc)<.002);
  assert.equal(a.count,b.count);
  for(const t of [-1,0,1])for(const axis of [0,2])
    assert.equal(first.pos[3*(a.i+t)+axis],next.pos[3*(b.i+t)+axis]);
}
// In one tile an opposing street sets the phase. In the next one
// it is a neighbour only. The last case passes the Han deck mask,
// which subdivides this surface road before the paint lookup.
for(const [tx,tz,X,Z,x,z,c,C,ac] of [
  [12,-1,12,-2,6039.3,-500,1411,1409,0],
  [20,3,19,3,10015.1,1855.9,1635,1633,-.142],
  [21,4,22,4,11014.8,2334.3,1635,1633,-.058]
]) {
  const first=await build(tx,tz),next=await build(X,Z);
  const a=row(first,x,z,c,ac),b=row(next,x,z,C,ac);
  assert.ok(a.dist<.001 && b.dist<.001);
  assert.ok(phaseError(a.arc,b.arc)<.002,'phase at '+[x,z]);
  for(const axis of [0,2])assert.equal(first.pos[3*(a.i-2)+axis],next.pos[3*(b.i-2)+axis]);
}
// An orthogonal arm in the next chunk must clear the centre stripe.
const ix=-1290.73,iz=4479.86;
assert.equal(row(await build(-3,9,{neighbours:false}),ix,iz,624).j,18);
assert.ok(row(await build(-3,9),ix,iz,624).j<0);

function liveWalks(road) {
  const live=paintedCrossings(road);
  let result=live.next();
  while(!result.done)result=live.next();
  return result.value;
}
// Align both pedestrian axes on the actual 14.5 metre road,
// including the narrow break between two halves of a raised crossing.
{
  const match=(p,x,z)=>slides(p,x,z,.05);
  const bars=liveWalks(await build(-6,-21));
  const a=bars.find(p=>match(p,-2642.04,-10270.11));
  const b=bars.find(p=>match(p,-2639.63,-10272.34));
  assert.ok(a && b && a.ux*b.ux+a.uz*b.uz<-.999 && Math.abs(a.w-7.25)<.02);
  const dx=a.x-b.x,dz=a.z-b.z;
  assert.ok(Math.abs(dx*a.ux+dz*a.uz)<.02);
  const gap=Math.abs(dx*a.uz-dz*a.ux)-a.depth-b.depth;
  assert.ok(gap>.39 && gap<.58);
  // At Jeju latitudes, reconstructing the walking axis on a thin
  // centre triangle needs the exact positions sent to the GPU.
  const jeju=liveWalks(await build(-80,901)).filter(p=>Math.hypot(p.x+39685,p.z-450970)<5);
  assert.equal(jeju.length,2);
  assert.ok(jeju.every(p=>Math.abs(p.w-6.5)<.03 && Math.abs(p.depth-1.255)<.03));
  // A ground surface and the paired regional underpass belong to
  // different road tiles. The halo can read both B3 polygons in each.
  for(const tz of [72,73]) {
    const pair=liveWalks(await build(14,tz)).filter(p=>
      Math.hypot(p.x-7326,p.z-36514)<5);
    assert.equal(pair.length,tz===73?2:0,'no pedestrian route inside the tunnel');
  }
}
// Two facility points alone give no evidence that an arterial can
// be crossed. Keep an uninterrupted median or an existing B3 intact.
{
  const points=[[100,90,'이단'],[100,110,'이단']];
  const stops=[[92,100,92,117],[108,83,108,100]];
  const west=[.8,3.25,65,100,94,100],east=[.8,3.25,106,100,135,100];
  const fit=(data={},city=points)=>medianWalks(city,{stops,crossings:[],survey:{medians:[west,east]},...data},0,0);
  assert.deepEqual(fit(),[[100,100,1,0,16.7,1.95,1,94,100,106,100]]);
  assert.deepEqual(fit({},[points[0],[100,110,'일단']]),[]);
  assert.deepEqual(fit({stops:stops.slice(1)}),[]);
  assert.deepEqual(fit({stops:[stops[0],[108,100,108,117]]}),[]);
  assert.deepEqual(fit({survey:{medians:[west]}}),[]);
  assert.deepEqual(fit({survey:{medians:[west,east,[.8,3.25,94,100,106,100]]}}),[]);
  assert.deepEqual(fit({survey:{medians:[west,[.8,3.25,106,104,135,104]]}}),[]);
  assert.deepEqual(fit({crossings:[[102,90,1,0,8,2]]}),[]);
}
const gangnam=await build(8,15);
const samseong=[];
let medianPairs=0;
// Check both bands as the pedestrian code sees them. A closed junction
// must not keep extra estimated crossings from its short internal ways.
for(const [key,fit] of Object.entries(STATIONS)) {
  const [tx,tz]=key.split(',').map(Number);
  const road=key==='8,15'?gangnam:await build(tx,tz);
  const paths=liveWalks(road);
  if(key==='-9,10') {
    // Saetgang. The one-lane connector used to carry a synthetic yellow
    // edge across 525 B223BG018726 and a divider over B223BG018727.
    const {detail,col,pos,uv}=road;
    const at=(x,z,test)=>detail.some((d,i)=>test(d,i) && Math.hypot(pos[3*i]-x,pos[3*i+2]-z)<.16);
    const yellow=(d,i)=>d===3 && col[3*i]>.6 && col[3*i+2]<.1;
    assert.ok(at(-4378.95,5445.39,yellow) && at(-4387.7,5439.86,yellow),'both 501 arms');
    assert.ok(at(-4369.43,5442.56,(d,i)=>d===3 && col[3*i+2]>.5),'505 white nose');
    assert.ok(at(-4373.98,5442.02,(d,i)=>d===4 && uv[2*i]<1),'503 divider end');
    for(const [x,z] of [[-4376.62,5443.62],[-4373.68,5442.32]])
      assert.ok(at(x,z,(d,i)=>d===4 && uv[2*i]>=2),'retain the 525 guide');
    let hits=0;
    for(let i=0;i<detail.length;i++)if(Math.floor(detail[i])===1761 &&
        Math.hypot(pos[3*i]+4374.36,pos[3*i+2]-5446.29)<4) {
      const b=col[3*i+2];
      assert.ok((b>>8&255)>=128 && b>>16>=64,'suppress only the estimated stripes');
      hits++;
    }
    assert.ok(hits,'22 m slip ribbon at the guide crossing');
  }
  if(fit.corridor) {
    medianPairs+=fit.walks?.length||0;
    const hd=await hdChunk({tx,tz}),ch=decodeChunk(await read(tx,tz));
    assert.equal(forkEdges(hd,ch).marks.station,fit);
    assert.ok(!forkEdges({...hd,survey:{...hd.survey,medians:[]}},ch).marks?.station);
    if(key==='18,2') {
      const near=p=>Math.hypot(p.x-9492,p.z-1297)<12;
      assert.equal(paths.filter(near).length,2);
      assert.equal(liveWalks(await build(tx,tz,{neighbours:false})).filter(near).length,0);
      assert.deepEqual(fit.walks,STATIONS['19,2'].edges);
    }
    if(key==='19,2')assert.ok(!paths.some(p=>Math.hypot(p.x-9492,p.z-1297)<12));
    if(key==='-20,3')assert.equal(paths.filter(p=>Math.hypot(p.x+9717,p.z-1899)<52).length,4);
  }
  const at=(x,z)=>paths.find(p=>Math.hypot(p.x-x,p.z-z)<.025);
  const walks=fit.walks?.slice()||[];
  if(key==='-1,-2') {
    // Short crossings between the surveyed kerbs and the refuge.
    assert.ok(!at(-56.44,-863.68) && !at(-56.67,-876.24),'retire both road-width estimates');
    walks[6]=[-56.45,-863.81,.99315,-.116848,2.52,1.8,0];
    walks[7]=[-56.75,-877.06,-.99572,.092416,3.23,1.8,0];
  }
  for(const [x,z,u,v,w,h,split] of walks)for(const t of split?[-h-.2,h+.2]:[0]) {
    const bar=at(x+t*u,z+t*v);
    assert.ok(bar && Math.abs(bar.w-w)<.01 && Math.abs(bar.ux*v-bar.uz*u)>.995,'city crossing '+[x,z,t]);
  }
  for(const [x,z] of fit.duplicates||[])assert.ok(!at(x,z),'no duplicate at '+[x,z]);
  if(key==='-7,2') {
    // Both side roads have a registered single crossing. A third
    // crossing on the dual carriageway would point into the platform.
    const near=paths.filter(p=>Math.hypot(p.x+3352,p.z-1154)<23);
    assert.equal(near.length,2);
    assert.ok(near.every(p=>p.w<3 && Math.abs(p.ux)>.9));
  }
  if(fit.works) {
    const g=new BufferGeometry();
    g.setAttribute('position',new BufferAttribute(road.pos,3));
    g.setAttribute('uv',new BufferAttribute(road.uv,2));
    g.setIndex(new BufferAttribute(road.idx,1));
    const mesh=new Mesh(g);
    mesh.userData.detail=road.detail;
    samseong.push(mesh);
    const central=paths.filter(p=>Math.hypot(p.x-7515,p.z-6394)<55);
    assert.equal(central.length,fit.walks.length*2,'only the Samseong perimeter on '+key);
    for(const [x,z,X,Z] of fit.works.bars)
      assert.ok(road.detail.some((d,i)=>d===3 && Math.hypot(road.pos[3*i]-x,road.pos[3*i+2]-z)<.5),
        'Samseong stop bar '+[x,z,X,Z]);
  } else if(key==='-1,-1') {
    // The raised crossing and the registered south arm are a pair
    // across the side street. No crossing of Saemunan-ro here.
    assert.deepEqual(fit.junction,[-475,-405,17.5]);
    const near=paths.filter(p=>Math.hypot(p.x+475,p.z+405)<25);
    assert.equal(near.length,2,'Salvation Army Hall');
    for(const [x,z] of [[-476.4,-424.8],[-473.7,-386.85]]) {
      const p=near.find(p=>slides(p,x,z,.05));
      assert.ok(p && p.w>5.2 && p.w<5.4 && Math.abs(p.ux)>.995);
    }
  } else if(fit.junction) {
    const [x,z,r]=fit.junction;
    assert.equal(paths.filter(p=>Math.hypot(p.x-x,p.z-z)<r).length,20,'Jamsil perimeter');
    const g=new BufferGeometry();
    g.setAttribute('position',new BufferAttribute(road.pos,3));
    g.setIndex(new BufferAttribute(road.idx,1));
    const mesh=new Mesh(g);
    for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++) {
      const hits=new Raycaster(new Vector3(x+a,200,z+b),new Vector3(0,-1,0)).intersectObject(mesh);
      assert.ok(hits.some(h=>road.detail[h.face.a]>=10),'pavement under Jamsil turns '+[a,b]);
    }
    g.dispose();
    mesh.material.dispose();
  }
  if(fit.turn) {
    const [x,z,X,Z]=fit.turn;
    assert.ok(road.detail.some((d,i)=>d>10 && (road.col[3*i+2]&2) && road.col[3*i]<0 &&
      (Math.floor(-4*road.col[3*i])&64) && Math.hypot(road.pos[3*i]-(x+X)/2,road.pos[3*i+2]-(z+Z)/2)<4),
    'white U-turn line '+key);
  }
}
// Both tiles clip the same movement to their own surfaces. Probe the
// combined result, including the section over the central road opening.
assert.equal(medianPairs,5,'registered pairs at Gangdong, Gangseo, Gwangjang and Simin Church');
assert.equal(SAMSEONG.length,20);
for(const line of SAMSEONG) {
  let len=0,painted=0;
  for(let i=3;i<line.length;i+=2) {
    const [x,z,X,Z]=line.slice(i-2,i+2),n=Math.ceil(Math.hypot(X-x,Z-z)/3);
    for(let j=0;j<n;j++) {
      const t=(j+.5)/n,p=new Vector3(x+t*(X-x),200,z+t*(Z-z));
      const hits=new Raycaster(p,new Vector3(0,-1,0)).intersectObjects(samseong);
      const kind=h=>h.object.userData.detail[h.face.a];
      assert.ok(hits.some(h=>kind(h)>=10) && !hits.some(h=>kind(h)===2),'Samseong clearance');
      if(hits.some(h=>kind(h)===4 && h.uv.x>=1.99))painted++;
      len++;
    }
  }
  assert.ok(painted>=len*.9,'continuous Samseong path '+line.slice(1,3));
}
for(const mesh of samseong) {
  mesh.geometry.dispose();
  mesh.material.dispose();
}
// Match the vertex shader. The shared part of a turning branch
// sits below the through lanes in the depth buffer.
function visiblePositions(road) {
  const position=road.pos.slice();
  for(let i=0;i<road.detail.length;i++) {
    const bits=Math.floor(Math.max(0,-4*road.col[3*i]));
    if((bits&256) && bits<512)position[3*i+1]-=.025;
  }
  return new BufferAttribute(position,3);
}
function paintedLayers(meshes) {
  return (x,z)=>{
    const ray=new Raycaster(new Vector3(x,150,z),new Vector3(0,-1,0));
    return ray.intersectObjects(meshes).flatMap(({object:{userData:r},face:{a},uv})=>{
      const k=r.detail[a],blue=r.col[3*a+2];
      if(k===4 && uv.y-8*Math.floor(uv.y/8)>(uv.x<1?3:4))return [];
      // Use the PC surface tags for a red strip or skewed zebra.
      const tag=(k===2 || k===3) && blue<-.39?k+4:k===2 && r.col[3*a+1]<-.5?2.25:k;
      return [[tag,Math.round(100*blue)]];
    });
  };
}
// Both halves of the Teheran-ro seam must be loaded to catch a
// stripe hidden underneath the adjacent tile's asphalt.
{
  const meshes=[];
  for(const tz of [14,15]) {
    const hd=await hdChunk({tx:9,tz}),ch=decodeChunk(await read(9,tz));
    const original=structuredClone(hd);
    const marks=forkEdges(hd,ch).marks;
    assert.equal(marks.station.bands.length,tz===14?12:6);
    assert.notEqual(marks.crossings,hd.crossings);
    assert.deepEqual(hd,original);
    assert.ok(!forkEdges({...hd,stops:hd.stops.slice(1)},ch).marks?.station);
    assert.ok(!forkEdges({...hd,crossings:hd.crossings.slice(1)},ch).marks?.station);
    assert.ok(!forkEdges(hd,{...ch,roads:ch.roads.slice(1)}).marks?.station);
    const road=await build(9,tz,{hd,xw:Float32Array.from(midblock.get('9,'+tz))});
    const geo=new BufferGeometry();
    geo.setAttribute('position',visiblePositions(road));
    geo.setAttribute('uv',new BufferAttribute(road.uv,2));
    geo.setIndex(new BufferAttribute(road.idx,1));
    const mesh=new Mesh(geo);
    mesh.userData=road;
    meshes.push(mesh);
  }
  checkTeheran(paintedLayers(meshes));
}
// Yeouinaru. Test both sides of the shared row after applying the
// actual RPL1 normals. Both B3 pairs must span their full road width.
{
  const meshes=[];
  for(const [tx,tz] of [[-9,8],[-8,9],[-8,8]]) {
    const road=await build(tx,tz,{xw:Float32Array.from(midblock.get(tx+','+tz)||[])});
    const geo=new BufferGeometry();
    geo.setAttribute('position',visiblePositions(road));
    geo.setAttribute('uv',new BufferAttribute(road.uv,2));
    geo.setIndex(new BufferAttribute(road.idx,1));
    const mesh=new Mesh(geo);
    mesh.userData=road;
    meshes.push(mesh);
  }
  const u=1/Math.hypot(1,.96),v=.96*u,layers=paintedLayers(meshes);
  const top=(s,t)=>layers(-4011.5+u*s-v*t,4397.2+v*s+u*t)[0];
  for(const s of [35.9,36,36.1,36.2])for(const t of [-1.78,-1.51])
    assert.deepEqual(top(s,t),[3,3],'Yeouinaru double yellow '+[s,t]);
  for(const [s,t] of [[-60,-1.81],[30,-1.84],[65,-1.47],[-4.9,55.5]])assert.deepEqual(top(s,t),[3,3]);
  for(const [s,t] of [[-17.4,0],[26.1,-5],[3.07,20.2],[3.03,20.5],[2.9,21.2]])assert.deepEqual(top(s,t),[3,62]);
  for(const d of [-9,-7,-4,0,4,7,9]) {
    assert.ok([2,2.25].includes(top(1.12+d,11.22)[0]));
    assert.ok([2,2.25].includes(top(.565+d,6.985)[0]));
  }
  for(const d of [-4,-2,0,2,4]) {
    assert.ok([2,2.25].includes(top(18.87,-4.11+d)[0]));
    assert.ok([2,2.25].includes(top(21.59,-4.41+d)[0]));
  }
}
function checkBus(pair,roads,from=-Infinity,to=Infinity,minProbes=160) {
  let probes=0;
  const surfaces=roads.map(road=>{
    const g=new BufferGeometry();
    g.setAttribute('position',visiblePositions(road));
    g.setAttribute('uv',new BufferAttribute(road.uv,2));
    g.setIndex(new BufferAttribute(road.idx.filter(i=>road.detail[i]>=10),1));
    const mesh=new Mesh(g);
    mesh.userData=road;
    return mesh;
  });
  for(let k=4;k<pair.length;k+=2) {
    const [x,z,X,Z]=pair.slice(k-2,k+2),d=Math.hypot(X-x,Z-z),u=(Z-z)/d,v=(x-X)/d;
    const [gap,width]=pair,h=gap/2;
    for(let s=k===4?2:0;s<d;s+=1)for(const off of [0,h,-h,h+width,-h-width]) {
      const a=x+u*off-v*s,b=z+v*off+u*s;
      if(a<from || a>to)continue;
      probes++;
      const [hit]=new Raycaster(new Vector3(a,200,b),new Vector3(0,-1,0)).intersectObjects(surfaces);
      assert.ok(hit,'continuous pavement '+[a,b]);
      const {face,barycoord:w,object:{userData:m}}=hit;
      const blend=fn=>w.x*fn(face.a)+w.y*fn(face.b)+w.z*fn(face.c);
      const code=i=>Math.floor(-4*m.col[3*i]);
      assert.ok(blend(i=>code(i)&131072?1:0)>.5 && blend(i=>24*m.col[3*i+1]-6)>4.75,
        'paired bus corridor '+[a,b]);
      const packed=i=>(code(i)>>9&255)-1;
      const med=.5+.05*blend(i=>{
        const q=3+packed(i)%9;
        return q===11?19:q>=8?3*q-15:q;
      }),hw=Math.floor(m.detail[face.a]/16)*.1;
      const extra=blend(i=>{
        const band=Math.floor(packed(i)/9);
        return .5*(band-13+Math.max(0,band-20));
      });
      const distance=Math.abs(hit.uv.x*5+hw+extra-med);
      const stripe=off===0?0:med-.5+(Math.abs(off)>h?3.15:0);
      assert.ok(Math.abs(distance-stripe)<.15,'bus stripe alignment '+[a,b,distance,stripe]);
    }
  }
  for(const m of surfaces){m.geometry.dispose();m.material.dispose();}
  assert.ok(probes>=minProbes,'both sides of a surveyed bus median');
}
// A designation-only refresh elsewhere in a tile cannot retire its
// station walks. Keep the stricter signature for baked lane meshes.
{
  const hd={stops:[],crossings:[],bumps:[],lanes:[],survey:{medians:[]}};
  const road=(flags,w=17)=>({roads:[{c:1,w,flags,pts:[10,12,10,36]}]});
  for(const signature of [stationSignature,streetSignature]) {
    const key=signature(road(2),hd);
    for(const flags of [6,10])assert.equal(signature(road(flags),hd),key);
    for(const flags of [0,8,18,130])assert.notEqual(signature(road(flags),hd),key);
    assert.notEqual(signature(road(130),hd),signature(road(138),hd));
    assert.notEqual(signature(road(2,17.1),hd),key);
    assert.notEqual(signature(road(2),{...hd,stops:[[9,15,11,15]]}),key);
  }
  assert.notEqual(medianSignature(road(6),hd),medianSignature(road(2),hd));
}
// Only an outward T with a measured through median can keep the full
// lane mask. A register point or stop protects even an unpainted walk.
{
  const main=[r([-25,0,0,0],2),r([0,0,25,0],2)];
  const side={...r([0,0,0,30],0,6),c:4};
  const hd={survey:{medians:[[.4,3,-16,-6,16,-6]]},crossings:[],stops:[]};
  const streets=(p=side,d=hd,city=[])=>throughStreets([...main,p],d,city);
  assert.equal(streets()[0].at(-1),0);
  assert.deepEqual(streets({...side,pts:[0,0,0,-30]}),[]);
  assert.deepEqual(streets(side,{...hd,survey:{medians:[[.4,3,-16,-6,-1,-6],[.4,3,1,-6,16,-6]]}}),[]);
  assert.equal(streets(side,hd,[[9,1]])[0].at(-1),1);
  assert.equal(streets(side,{...hd,stops:[[12,-4,12,6]]})[0].at(-1),1);
  assert.equal(streets(side,{...hd,crossings:[[9,0,1,0,6,2]]})[0].at(-1),1);
  const mouth={x:0,z:0,u:1,v:0,first:main[0],next:main[1],lo:-8,hi:8,nearest:1,y:4};
  const pads=[-1,1].map(dx=>({i:dx,x:6*dx,z:0,dx,dz:0,hw:7,len:12.2,y:4,dy:0}));
  function retired(rows=pads,changes={},bands=[]) {
    const gone=[];
    streetPads([{...mouth,...changes}],rows,new Set(),p=>gone.push(p.i),bands);
    return gone;
  }
  assert.deepEqual(retired(),[-1,1]);
  assert.deepEqual(retired([pads[0]]),[]);
  assert.deepEqual(retired([...pads,{...pads[1],len:3.6}]),[]);
  assert.deepEqual(retired([pads[0],{...pads[1],y:9}]),[]);
  assert.deepEqual(retired(pads,{keep:1}),[]);
  assert.deepEqual(retired(pads,{lo:1}),[]);
  const city=[[0,8,'일단']],arm=streets(side,hd,city)[0],ch={roads:[...main,side]};
  const fit=(d=hd,c=city)=>sideCrossing(arm,ch,d,c);
  const [x,z,u,v,w]=fit();
  assert.ok(!x && z>9 && z<10 && !u && v===1 && w===3);
  assert.deepEqual(fit({...hd,stops:[[10,-7,10,-10]]}),fit());
  assert.equal(fit({...hd,stops:[[10,-7,10,3]]}),undefined);
  assert.equal(fit({...hd,stops:[[-3,11,3,11]]}),undefined);
  assert.equal(fit(hd,[...city,[7,2,'일단']]),undefined);
  assert.equal(fit(hd,[[0,8,'이단']]),undefined);
  assert.deepEqual(fit({...hd,crossings:[[0,8,0,1,3,2]]}),[0,8]);
  assert.equal(fit({...hd,crossings:[[0,8,1,0,3,2]]}),undefined);
  const guard={keep:1,side:{w:5},mark:[x,z]},band={x,z,u,v,lo:4,hi:4.2};
  const snapped={...pads[1],i:3,x:-1.8,len:3.6};
  assert.deepEqual(retired([...pads,snapped],guard),[]);
  assert.deepEqual(retired([...pads,snapped],guard,[band]),[-1,1,3]);
  assert.deepEqual(retired([snapped],{...guard,side},[band]),[]);
  assert.deepEqual(retired([pads[1]],{...guard,nearest:9},[band]),[]);
  assert.deepEqual(retired(pads,guard,[{...band,lo:7,hi:8}]),[]);
  assert.deepEqual(retired(pads,guard,[{...band,u:1,v:0}]),[]);
}
// Replay every guarded T with the same SXWK points the worker sees.
// Inspect pedestrian paths so a duplicate invisible to the road shader
// cannot direct pedestrians across the bus median.
{
  let measured=0,added=0;
  for(const [key,[signature,...arms]] of Object.entries(SIDE_STREETS)) {
    const [tx,tz]=key.split(',').map(Number);
    const hd=await hdChunk({tx,tz});
    assert.equal(streetSignature(decodeChunk(await read(tx,tz)),hd),signature,
      'Rebuild station paint after median changes at '+key);
    const fitted=arms.filter(row=>row[9]);
    if(!fitted.length)continue;
    const paths=liveWalks(await build(tx,tz,{hd,xw:Float32Array.from(midblock.get(key)||[])}));
    for(const [,,,x,z,u,v,,,[X,Z,,,w]] of fitted) {
      // The walk runs to our kerbs, so its middle can slide along it.
      const near=paths.filter(p=>slides(p,X,Z,.05));
      assert.equal(near.length,1,'one crossing at '+[X,Z]);
      const [walk]=near;
      assert.ok(Math.abs(u*walk.ux+v*walk.uz)>.84);
      if(w) {
        assert.ok(Math.abs(walk.w-w)<3.1);
        added++;
      } else measured++;
      assert.ok(!paths.some(p=>Math.hypot(p.x-x,p.z-z)<9 &&
        Math.abs(p.ux*u+p.uz*v)<.15),'no false crossing on the avenue at '+[x,z]);
    }
  }
  assert.equal(measured,4);
  assert.equal(added,18);
}
// The central lanes west of the Sinchon platforms were missing even
// where the A4 polygons show neither a platform nor a traffic island.
{
  const hd=await hdChunk({tx:-8,tz:2}),{survey}=hd;
  const pair=survey.medians.find(p=>Math.hypot(p[2]+3971,p[3]-1111)<4);
  assert.ok(pair && pair.clearance>5);
  const road=await build(-8,2);
  const walks=liveWalks(road).filter(p=>Math.hypot(p.x+3874,p.z-1151)<29);
  assert.equal(walks.length,5,'two double crossings and the short side street at Sinchon');
  const ref=PLATFORM_WALKS['-3865,1152'];
  const register=[[-3855.97,1148,'이단'],[-3862.86,1163.53,'이단'],[-3883.42,1165.97,'일단']];
  const joins=rows=>platformWalks(rows,async()=>hd);
  assert.deepEqual((await joins(register))['-3865,1152'],ref);
  assert.deepEqual(await joins(register.slice(1)),{},'a single registered arm is insufficient');
  const street={roads:[r([-40,0,40,0],0,12)]};
  assert.ok(accessOffset(street,0,6,0,1,3,1.8,false)>2);
  assert.equal(accessOffset(street,0,0,0,1,3,1.8,false),undefined);
  const bands=[0,2,4,6].map(i=>{
    const [x,z,u,v]=hd.crossings.find(([x,z])=>x===ref[i] && z===ref[i+1]);
    assert.ok(walks.some(p=>slides(p,x,z,.03)));
    return {x,z,u,v,lo:24,hi:24.1};
  });
  const pad={i:1,x:-3880,z:1139,hw:6.3,dx:-.93,dz:-.368,y:24.1,dy:0};
  function retired(data=hd,rows=bands,changes={}) {
    const gone=[];
    platformPads(data,rows,[{...pad,...changes}],new Set(),p=>gone.push(p.i));
    return gone.length;
  }
  assert.equal(retired(),1);
  assert.equal(retired({...hd,crossings:hd.crossings.filter(([x,z])=>x!==ref[4] || z!==ref[5])}),0);
  assert.equal(retired(hd,bands.slice(1)),0,'missing band on this side');
  assert.equal(retired(hd,bands,{y:29}),0,'another deck');
  assert.equal(retired(hd,bands,{dx:-.368,dz:.93}),0,'another street');
  assert.equal(retired(hd,bands,{x:-3875,z:1163}),0,'lost a neighbouring registered crossing');
  checkBus(pair,[road],-3956,-3916);
  // Hold the tree grid and terrain flat to isolate the geometry test.
  // The mapped widths leave space for trees where the fitted bus lane runs.
  const ground=new ChunkCollider();
  ground.setRoad('-8,2',road,msg.roadSegs);
  const args={roads:msg.roadSegs,blds:[],cx:-3875,cz:1140,R:145,heightAt:()=>24,coverAt:()=>0};
  const inTrafficLane=(x,z,y,median)=>ground.inTrafficLane(x,z,y,median);
  const blocked=({x,z,y})=>inTrafficLane(x,z,y);
  assert.ok(placeBoulevardTrees(args).some(blocked),'old estimates enter a traffic lane');
  const trees=placeBoulevardTrees({...args,inTrafficLane});
  assert.ok(trees.length>8 && !trees.some(blocked),'keep verge trees clear of the fitted lane');
  // The westbound platform includes a lowered edge at the paired
  // crossing. Both directions keep their centre through the platform
  // taper, including the far nose where the road narrows again.
  const p=survey.platforms.find(s=>s.owned && s.profile[0][0]<-3780).profile;
  const g=new BufferGeometry(),mesh=new Mesh(g);
  g.setAttribute('position',new BufferAttribute(road.pos,3));
  g.setIndex(new BufferAttribute(road.idx,1));
  let high=0,low=0;
  for(let i=1;i<p.length-1;i+=2) {
    const [x,z,X,Z]=p[i];
    const at=(x,z)=>new Raycaster(new Vector3(x,150,z),new Vector3(0,-1,0)).intersectObject(mesh);
    const hits=at((x+X)/2,(z+Z)/2);
    const top=hits.find(h=>road.detail[h.face.a]===1),base=hits.find(h=>road.detail[h.face.a]>=10);
    assert.ok(top && base,'platform over continuous pavement '+i);
    const lift=top.point.y-base.point.y;
    if(lift>.09)high++;
    if(lift<.08)low++;
    assert.ok(lift>.005 && lift<.23,'kerb height '+[i,lift]);
  }
  assert.ok(low>=2 && high>=17,'dropped kerb at the platform crossing');
  const [x,z,X,Z]=p[p.length>>1],platform=[(x+X)/2,(z+Z)/2,24];
  assert.ok(!inTrafficLane(...platform) && inTrafficLane(...platform,true),'keep trees off the bus platform');
  assert.ok(!inTrafficLane(platform[0],platform[1],30,true),'ignore pavement at a different level');
  g.dispose();
  mesh.material.dispose();
  const west=survey.medians.find(p=>Math.hypot(p[2]+3799,p[3]-1187)<2);
  checkBus(west,[road],-3845,-3806);
  for(const [start,n] of [[-3888,85],[-3774,55],[-3786,60]]) {
    const section=survey.medians.find(p=>Math.abs(p[2]-start)<.5 && Math.abs(p[3]-1170)<35);
    checkBus(section,[road],-Infinity,Infinity,n);
  }
  const east=r=>liveWalks(r).filter(p=>Math.hypot(p.x+3778,p.z-1196)<28);
  assert.equal(east(road).length,1,'only the side street crosses east of the platform');
  assert.ok(east(road)[0].w<3.6);
  const missing=await build(-8,2,{hd:{...hd,survey:{...survey,medians:[]}}});
  assert.equal(east(missing).length,5,'unconfirmed street ends retain the original estimates');
}
// Both yellow lines and both blue dividers at 1 m intervals. Cover
// unequal platform widths, wider centre pairs and a strip where the
// road join previously overrode the fitted width on just one side.
for(const [tx,tz,x,z,probes] of [
  [-10,2,-4851.94,1131.50,320],
  [-19,4,-9226.64,2166.18,460],
  [21,4,10788.84,2225.54,440],
  [-15,20,-7013.92,10150.74,80],
  [26,6,13442.04,3325.84,40],
  [27,6,13474.08,3337.32,95],
  [-5,-3,-2059.94,-1253.94,25],
  [-5,5,-2467.86,2649.30,120],
  [-3,1,-1354.66,736.46,120],
]) {
  const hd=await hdChunk({tx,tz});
  const p=hd.survey.medians.find(p=>Math.hypot(p[2]-x,p[3]-z)<.03);
  assert.ok(p,'surveyed centre '+[x,z]);
  if(tx===-10)assert.equal(p.refs.length,1);
  const section=tx===-15?[...p.slice(0,2),...p.slice(10,16)]:p;
  checkBus(section,[await build(tx,tz,{hd})],-Infinity,Infinity,probes);
}
// South of Samgakji. The same two A2 lanes cross a survey-year seam.
// Both stops are east of the tile edge, both approaching ribbons west.
{
  const tx=-2,tz=7,hd=await hdChunk({tx,tz}),ch=decodeChunk(await read(tx,tz));
  const p=hd.survey.medians.find(q=>Math.hypot(q[2]+495.78,q[3]-3618.58)<.03);
  assert.deepEqual(p.sides,[9.1,10.5]);
  const pairs=stopBoxes(ch.roads,hd),station=STATIONS['-2,7'];
  assert.equal(pairs.length,1);
  assert.deepEqual(station.stopPairs,[pairs[0].axis]);
  assert.deepEqual(station.aprons,[pairs[0].strip]);
  // Both halves must reject old or partial traffic data. The same
  // painted stops alone do not establish clearance for a bus pair.
  for(const x of [-2,-1]) {
    const tile=x===tx ? ch : decodeChunk(await read(x,tz));
    const data=x===tx ? hd : await hdChunk({tx:x,tz});
    const fit=STATIONS[x+',7'];
    assert.ok(fit.corridor);
    assert.equal(fit.corridor,streetSignature(tile,data,true));
    assert.equal(forkEdges(data,tile).marks.station,fit);
    const {survey}=data;
    const widths=structuredClone(survey),refs=structuredClone(survey);
    widths.medians.find(r=>r.sides).sides[0]+=.25;
    refs.medians.find(r=>r.refs).refs.push([-490,3611]);
    for(const replacement of [
      {movements:undefined},{movements:data.movements.filter(r=>r[4]!==2)},{city:[]},
      {survey:widths},{survey:refs},
      {survey:{...survey,platforms:[{profile:[[-490,3611,-489,3612]]}]}}
    ])assert.ok(!forkEdges({...data,...replacement},tile).marks?.station,'stale bus approach '+x);
  }
  for(const missing of [{movements:hd.movements.filter(r=>r[4]!==2)},{stops:[]},
    {crossings:[[-490,3611,.6,-.8,6,2]]},{survey:{...hd.survey,
      platforms:[{profile:[[-490,3611,-489,3612]]}]}}])
    assert.deepEqual(stopBoxes(ch.roads,{...hd,...missing}),[]);
  const roads=[await build(tx,tz,{hd}),await build(-1,7)];
  checkBus(p,roads,-547,-497,410);
  // A gap between two stop bars is a break in paint, never in asphalt.
  const meshes=roads.map(road=>{
    const g=new BufferGeometry();
    g.setAttribute('position',visiblePositions(road));
    g.setIndex(new BufferAttribute(road.idx.filter(i=>road.detail[i]>=10),1));
    return new Mesh(g);
  });
  for(let d=0;d<=26;d++)for(const s of [-5,-1.9,0,1.8,7.7]) {
    const x=p[2]+.6*d+.8*s,z=p[3]-.8*d+.6*s;
    const ray=new Raycaster(new Vector3(x,150,z),new Vector3(0,-1,0));
    assert.ok(ray.intersectObjects(meshes).length,'pavement between stop bars at '+[x,z]);
  }
  // From B2198F020929 to the A2 lane 1/2 split. Include both
  // median lanes and the former 11 m hole north of the junction.
  for(let d=27;d<=94;d+=3)for(const s of [-7.5,-2.2,0,2,8.5]) {
    const x=p[2]+.6*d+.8*s,z=p[3]-.8*d+.6*s;
    const ray=new Raycaster(new Vector3(x,150,z),new Vector3(0,-1,0));
    assert.ok(ray.intersectObjects(meshes).length,'northbound pavement at '+[x,z]);
  }
  // Include the curb and walk in the depth check. A 530 projected
  // underneath a raised sidewalk would pass an asphalt-only probe.
  for(const [i,m] of meshes.entries()) {
    m.userData=roads[i];
    m.geometry.setIndex(new BufferAttribute(roads[i].idx,1));
  }
  function layers(x,z) {
    const ray=new Raycaster(new Vector3(x,150,z),new Vector3(0,-1,0));
    return ray.intersectObjects(meshes).map(({object:{userData:r},face:{a}})=>
      [r.detail[a],Math.round(100*r.col[3*a+2])]);
  }
  // One B3 keep-clear outline across two cells. A long automatic
  // pad used to cut straight across the right half of this box.
  const [owner,...ring]=station.keepClear;
  assert.ok(owner && !STATIONS['-1,7'].keepClear[0]);
  assert.deepEqual(STATIONS['-1,7'].keepClear.slice(1),ring);
  const [fallback]=stopBoxes(ch.roads,{...hd,city:[]});
  assert.ok(!fallback.zone && fallback.strip[4]<pairs[0].strip[4]);
  assert.deepEqual(ring,samgakjiBox);
  checkSamgakji(layers);
  checkStationCrossings(layers);
  // B3 524 and the municipal 014 box agree. No pedestrian graph
  // edge should terminate in the middle of either traffic stream.
  const phantom=({x,z})=>Math.hypot(x+484.81,z-3610.31)<.2 || Math.hypot(x+473.43,z-3609.75)<.2;
  const walks=roads.flatMap(liveWalks);
  assert.ok(!walks.some(phantom));
  assert.ok(walks.some(q=>Math.hypot(q.x+522.97,q.z-3580.69)<.2),'keep adjacent side-road crossing');
  // A missing city edge must not retire the estimate. A short SXWK
  // record inside the box is never an automatically generated pad.
  const east=await hdChunk({tx:-1,tz});
  const city=east.city.filter(([x,z,,,k])=>k!==14 || Math.hypot(x+465.56,z-3611.97)>3);
  assert.equal(east.city.length-city.length,1);
  // The widened road already suppresses the western estimate at
  // generation. Without all four city edges the eastern pad survives.
  const recovered=liveWalks(await build(-1,tz,{hd:{...east,city}})).filter(phantom);
  assert.equal(recovered.length,1);
  assert.ok(Math.hypot(recovered[0].x+473.43,recovered[0].z-3609.75)<.02);
  const xw=new Float32Array([-483.44,3611.48,-.763,-.64638,3.6,4]);
  const explicit=liveWalks(await build(-1,tz,{xw})).filter(phantom);
  assert.equal(explicit.length,1);
  assert.ok(Math.hypot(explicit[0].x+484.81,explicit[0].z-3610.31)<.02);
  checkStationEdges(p,(x,z)=>{
    const ray=new Raycaster(new Vector3(x,150,z),new Vector3(0,-1,0));
    const road=roads[1],hit=ray.intersectObject(meshes[1]).find(q=>road.detail[q.face.a]>=10);
    assert.ok(hit);
    const {face,barycoord}=hit;
    return {face,barycoord,style:road.detail[face.a],width:i=>road.uv[2*i],
      mask:i=>road.col[3*i+2]|0,code:i=>Math.floor(Math.max(0,-4*road.col[3*i]))};
  });
  for(const m of meshes){m.geometry.dispose();m.material.dispose();}
}
// The island continues across the cell edge at Samgakji. Check the
// finished mesh, including footways drawn ahead of the paint fit.
{
  const south=await hdChunk({tx:-1,tz:7}),north=await hdChunk({tx:-1,tz:6});
  const platform=north.survey.platforms.find(({owned,profile:[p]})=>owned &&
    Math.hypot(p[0]+420.78,p[1]-3522.76)<.04);
  assert.ok(platform);
  assert.deepEqual(south.survey.platforms.find(({profile:[p]})=>
    Math.hypot(p[0]+420.78,p[1]-3522.76)<.04),{...platform,owned:false});
  const east=await build(-1,7,{hd:south}),eastWays=msg.roadSegs,path=eastWays[39];
  const roads=[east,await build(-1,6,{hd:north})];
  const mesh=roads.map(road=>{
    const g=new BufferGeometry();
    g.setAttribute('position',visiblePositions(road));
    g.setIndex(new BufferAttribute(road.idx,1));
    const m=new Mesh(g);
    m.userData=road;
    return m;
  });
  const hits=(x,z)=>new Raycaster(new Vector3(x,150,z),new Vector3(0,-1,0)).intersectObjects(mesh);
  const code=h=>h.object.userData.detail[h.face.a];
  const walks=h=>code(h)===1;
  // A footway next to the island cannot occupy the outer lanes.
  assert.equal(path.c,7);
  assert.equal(path.pts.length,4);
  for(const [i,x,z] of [[0,-436.8,3582.7],[3,-370.1,3500.6]])
    assert.ok(Math.hypot(path.pts[i][0]-x,path.pts[i][1]-z)<.01);
  const [[x,z],[X,Z]]=path.pts.slice(1);
  for(let j=0;j<=12;j++)for(const s of [-1.25,0,1.25]) {
    const a=hits(x+(X-x)*j/12+.8*s,z+(Z-z)*j/12+.6*s);
    assert.ok(a.length && !a.some(h=>code(h)>=10),'east footway in driving lane '+[j,s]);
  }
  // A2241C800422 outer wheel envelope, 530 B2198F020260 and
  // the east ends of both B3 bands, B323AF023089 / B323AF023090.
  const at=(t,s)=>hits(-495.78+.6*t+.8*s,3618.58-.8*t+.6*s);
  for(const [t,s] of [[165.9,27.48],[166.1,27.5]])assert.ok(code(at(t,s)[0])>=10);
  // Independent sections across the B2 503 seam. The old south
  // shoulder supported only 43.5% of B2198F021134. Its left stripe
  // is solid, its right stripe broken. Do not double them in the overlap.
  function stripe(t,s,kind) {
    const q=at(t,s);
    assert.equal(code(q[0]),kind,'Samgakji marking '+[t,s]);
    assert.equal(q.filter(h=>code(h)===kind).length,1);
    const {object:{userData:{uv}},face:{a,b,c},barycoord:w}=q[0];
    return (w.x*uv[2*a+1]+w.y*uv[2*b+1]+w.z*uv[2*c+1])%8;
  }
  for(const [t,s] of [[149,25.17],[156.9,25.26],[157.6,25.27],[165,25.38]]) {
    stripe(t,s-.145,3);
    stripe(t,s+.145,4);
  }
  for(const s of [9.44,12.63,15.74,18.87,21.96]) {
    const before=stripe(156.9,s,4),after=stripe(157.6,s,4);
    assert.ok(Math.abs(after+8-before-.7)<.08,'dash phase at '+s);
  }
  // A 12 m unpainted gap once crossed the lanes at the slip. Check
  // both shader phases in that opening, then the five solid 506s.
  for(const [s,end] of [[9.36,9.31],[12.59,12.57],[15.74,15.71],[18.89,18.82],[21.96,21.92]]) {
    assert.ok(stripe(170.75,s,4)>3 && stripe(173.5,s,4)<3,'slip dash at '+s);
    stripe(178.75,end,3);
  }
  // B2 505 flanks and five 506s before the north stop. Only the
  // procedural white dividers should be suppressed on the bus road.
  for(const s of [6.18,9.19,12.46,15.58,18.66,21.79,25.8])stripe(194,s,3);
  for(const t of [149,156.9,157.6,165,194]) {
    const [a,b]=masks(-495.78+.6*t+.8*2,3618.58-.8*t+.6*2);
    assert.ok(a<0 || b<0,'keep the bus-lane material at '+t);
    for(const h of at(t,16).filter(h=>[1569,1633].includes(code(h)))) {
      const {object:{userData:{col}},face:{a,b,c}}=h;
      for(const i of [a,b,c])assert.equal(col[3*i+2]&28,28,'no duplicate divider');
    }
  }

  assert.equal(code(at(212.72,25.76)[0]),3,'north stop reaches kerb');
  for(const [t,s] of [[217.5,26.1],[220.7,25.7],[221.55,25.54]])assert.equal(code(at(t,s)[0]),2,'east zebra');
  // Beyond 3090 the pavement must meet the asphalt corner fan under
  // the last B2 505 (B223AF023577), not leave a strip of bare terrain.
  for(const [t,s] of [[223.6,25.9],[225.8,25.4],[227.4,25.1],[229.5,24.8]])
    assert.ok(at(t,s).some(h=>code(h)>=10),'kerb fan gap '+[t,s]);
  // At the split, keep the outside line on asphalt and close the
  // wedge down to footway 39. Paint by itself cannot support a foot.
  for(const [t,s] of [[155,26.63],[156.3,26.91],[157,27.07],[158,27.1],[160,27.04],
    [162,27.01],[164,27.01],[165.9,27.14]]) {
    assert.ok(code(at(t,s)[0])>=10,'east shoulder '+t);
    for(const d of [.43,.57,.76,.93])
      assert.ok(at(t,s+d).some(h=>code(h)<=1 && code(h)>=0 || code(h)>=10),'pavement gap '+[t,s+d]);
  }
  // Northbound class-1 chains after cutAtZebras. A centre-only
  // probe misses the inside shoulder entering the fitted carriageway.
  const ground=new ChunkCollider();
  ground.setRoad('-1,6',roads[1],msg.roadSegs);
  ground.setChunk('-1,6',msg.coll,msg.bounds);
  ground.setRoad('-1,7',east,eastWays);
  // The east path must descend to the side street without a kerb-height drop.
  // A kerb is 13 cm. The pavement beside it ends 2.5 m further on since tapering streets keep theirs, 8.7 cm up.
  const [[u,v],[U,V]]=path.pts.slice(-2),len=Math.hypot(U-u,V-v);
  for(const k of [-.4,0,.4]) {
    let prev;
    for(let j=0;j<=36;j++) {
      const d=j*.25;
      const y=ground.sidewalkAt(u+((U-u)*d-(V-v)*k)/len,v+((V-v)*d+(U-u)*k)/len);
      assert.ok(Number.isFinite(y) && (!j || Math.abs(y-prev)<.09),'footway transition '+[j,k,y,prev]);
      prev=y;
    }
  }
  const kerb=[[-352.85483,3474.72709],[-341.52349,3458.21552],
    [-340.48595,3456.70366],[-338.01095,3452.90367]];
  for(let i=1;i<kerb.length;i++)for(const s of [-.46,0,.46]) {
    const [x,z]=kerb[i-1],[X,Z]=kerb[i],d=Math.hypot(X-x,Z-z);
    const point=([u,v])=>{
      const a=u-(Z-z)*s/d,b=v+(X-x)*s/d,y=ground.sidewalkAt(a,b);
      assert.ok(Number.isFinite(y) && !ground.inTrafficLane(a,b,y));
      assert.ok(!ground.push({x:a,z:b},.4,y),'clear pedestrian approach');
      return [a,b,y];
    };
    assert.ok(ground.crossingPaved(point(kerb[i-1]),point(kerb[i]),true),
      'continuous east pavement '+[i,s]);
  }
  // Under each hand-over to the measured path the bus material
  // remains, with both procedural paint margins nonnegative.
  function masks(x,z) {
    const h=hits(x,z).find(h=>code(h)>=10);
    const {face,barycoord:w,object:{userData:{col}}}=h;
    const channel=f=>w.x*f(col[3*face.a+2])+w.y*f(col[3*face.b+2])+w.z*f(col[3*face.c+2]);
    return [channel(c=>(c>>8&255)-128),channel(c=>(c>>16)-64)];
  }
  for(let t=28;t<=92;t+=4) {
    const q=-.012*(t-26);
    for(const s of [-3.9,-.4,.4,3.6]) {
      const x=-495.78+.6*t+.8*(q+s),z=3618.58-.8*t+.6*(q+s);
      const [a,b]=masks(x,z);
      assert.ok(a>=0 && b>=0,'measured paint over the bus lane '+[t,s,a,b]);
    }
    for(const s of [-7,10]) {
      const x=-495.78+.6*t+.8*(q+s),z=3618.58-.8*t+.6*(q+s);
      const [a,b]=masks(x,z);
      // The incoming B2 506 and 503 stripes replace both dividers
      // to the west. Leave estimates on the outgoing eastern half.
      if(s<0)assert.ok(a>=0 && b>=0,'incoming survey '+[t,s,a,b]);
      else assert.ok(a<0 || b<0,'outgoing lanes '+[t,s,a,b]);
    }
  }
  let high=0,low=0;
  for(const [x,z,X,Z] of platform.profile.slice(1,-1)) {
    const a=hits((x+X)*.5,(z+Z)*.5);
    const top=a.find(walks),base=a.find(h=>code(h)>=10);
    assert.ok(top && base,'platform pavement '+[x,z]);
    const h=top.point.y-base.point.y;
    if(h>.09)high++;
    if(h<.08)low++;
    assert.ok(h>.005 && h<.23,'platform lift '+[x,z,h]);
  }
  assert.ok(high>=43 && low>=5,'continuous raised kerb and dropped crossing');
  for(const [hd,x,z,count] of [[north,-390,3472.12,245],[north,-389.72,3471.7,130],
    [south,-421.04,3516.26,220],[south,-449.24,3555.48,240]]) {
    const p=hd.survey.medians.find(q=>Math.hypot(q[2]-x,q[3]-z)<.04);
    assert.deepEqual(p.sides,[10.5,10.5]);
    // Keep the full geometry check below. At the last 35 cm the B2
    // stop bar takes precedence over the procedural longitudinal paint.
    const stripe=p.slice();
    if(x===-449.24) {
      const d=Math.hypot(stripe[4]-x,stripe[5]-z);
      stripe[4]+=(x-stripe[4])*.35/d;
      stripe[5]+=(z-stripe[5])*.35/d;
    }
    checkBus(stripe,roads,-Infinity,Infinity,count);
    for(let i=4;i<p.length;i+=2) {
      const [a,b,A,B]=p.slice(i-2,i+2),d=Math.hypot(A-a,B-b);
      for(let j=.5;j<d;j++)for(const s of [-2,0,2]) {
        const u=(A-a)/d,v=(B-b)/d;
        const q=hits(a+u*j-v*s,b+v*j+u*s);
        assert.ok(q.some(h=>code(h)>=10) && !q.some(walks),'clear bus lanes '+[a,b,j,s]);
      }
    }
  }
  for(const m of mesh){m.geometry.dispose();m.material.dispose();}
}
// Saemunan-ro between the museum platform and the Salvation Army.
// The original routes left part of the bend without any pavement.
{
  const {survey}=await hdChunk({tx:-2,tz:-1});
  const meshes=[await build(-2,-1),await build(-1,-1)];
  for(const [x,n] of [[-583.86,35],[-577.26,420],[-503.48,50]]) {
    const pair=survey.medians.find(p=>Math.abs(p[2]-x)<.02);
    assert.ok(pair);
    checkBus(pair,meshes,-Infinity,-491,n);
  }
}
// A double zebra west of Gwanghwamun. Both yellow lines and the blue
// line must stop. Asphalt must continue through the gap in the 501s.
{
  const {pos,idx,col,detail}=await build(-1,-1);
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(pos,3));
  g.setIndex(new BufferAttribute(idx,1));
  const mesh=new Mesh(g);
  for(let i=0;i<32;i++) {
    const x=-385.5+i*.3,z=-405.25-i*.004;
    const hits=new Raycaster(new Vector3(x,160,z),new Vector3(0,-1,0)).intersectObject(mesh);
    const road=hits.find(h=>detail[h.face.a]>=10);
    assert.ok(road,'asphalt beneath the zebra at '+x);
    const {face,barycoord:w}=road;
    const blend=fn=>w.x*fn(col[3*face.a+2])+w.y*fn(col[3*face.b+2])+w.z*fn(col[3*face.c+2]);
    assert.ok(blend(c=>(c>>8&255)-128)>=0 && blend(c=>(c>>16)-64)>=0,'lane clearance at '+x);
    if(Math.min(Math.abs(x+383.4),Math.abs(x+378.1))<1.8)
      assert.ok(hits.some(h=>detail[h.face.a]===2),'zebra at '+x);
  }
  mesh.geometry.dispose();
  mesh.material.dispose();
}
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
  const curve=(k,i)=>k===4 && gangnam.uv[2*i]===2;
  assert.ok(detail.some((k,i)=>curve(k,i) && near(i,6)),'junction guidance dots');
  assert.ok(detail.filter((k,i)=>curve(k,i) && near(i,12)).length>=40,
    'surveyed junction curves through the middle of Gangnam Station');
  // Losing the national pack must preserve supported city guidance,
  // without inventing islands or a keep-clear box from the older loop.
  const full=await hdChunk({tx:8,tz:15}),{city}=full;
  // Follow the two 501 boundaries and adjacent blue lines through
  // changes of mesh width and across the northern tile seam. The
  // original surfaces left a slit as wide as 1.9 m on this approach.
  const pair=full.survey.medians.find(p=>Math.hypot(p[2]-4372,p[3]-7582)<.25);
  assert.ok(pair && pair.at(-1)<7500);
  const north=await build(8,14);
  checkBus(pair,[gangnam,north]);
  // The bus lane survey pauses at the crossing north of the station. Lanes
  // must still count from the bus lane there. They used to count from the
  // centre line instead, which bent the wheel tracks by one to two metres.
  for(const [x,z,X,Z] of [[4279,7374.6,4289.6,7401.6],[4311.4,7397.4,4302.1,7373.1]]) {
    let rows=0;
    for(let i=0;i<north.pos.length/3;i++) {
      if(north.detail[i]<10 || Math.floor(north.detail[i]/16)!==110)continue;
      const L=Math.hypot(X-x,Z-z),u=(X-x)/L,v=(Z-z)/L,a=north.pos[3*i]-x,b=north.pos[3*i+2]-z;
      const s=a*u+b*v,d=a*v-b*u;
      if(s<0 || s>L || Math.abs(d)>12.5)continue;
      rows++;
      assert.ok(Math.floor(-4*north.col[3*i])&131072,'lanes keep the bus lane frame at '+[x+a,z+b]);
    }
    assert.ok(rows>=40,'both carriageways at the crossing, '+rows);
  }
  // Both short bus bars are staggered back from the wide regular
  // stops. The overlap must not suppress the markings on either side.
  const bars=full.stops.filter(([x,z,X,Z])=>Math.hypot(x-X,z-Z)<3.5 &&
    Math.hypot(x-4377,z-7605)<32);
  assert.equal(bars.length,2);
  const pavement=new BufferGeometry();
  pavement.setAttribute('position',visiblePositions(gangnam));
  pavement.setAttribute('uv',new BufferAttribute(gangnam.uv,2));
  pavement.setIndex(new BufferAttribute(gangnam.idx,1));
  const roadMesh=new Mesh(pavement);
  roadMesh.userData=gangnam;
  checkGangnam(paintedLayers([roadMesh]));
  // Read the shader distance from the pavement under each dash end.
  // The inbound direction reverses the painted 3 m of the 8 m period.
  const {uv}=gangnam;
  let seams=0;
  for(const {cut:[x,z,u,v]} of STATIONS['8,15'].busArms)for(let i=0;i<detail.length;i++) {
    if(detail[i]!==4 || uv[2*i]>=0)continue;
    const a=(pos[3*i]+pos[3*i+3])/2,b=(pos[3*i+2]+pos[3*i+5])/2;
    const across=(a-x)*v-(b-z)*u;
    if(Math.abs(across)>19 || Math.abs((a-x)*u+(b-z)*v)>.02)continue;
    const ray=new Raycaster(new Vector3(a,150,b),new Vector3(0,-1,0));
    const floor=ray.intersectObject(roadMesh).find(p=>detail[p.face.a]>=10);
    const actual=uv[2*i+1],estimated=5*floor.uv.y;
    const lane=3.15*Math.round((Math.abs(across)-.4)/3.15);
    assert.ok(Math.abs(busCoordinate(gangnam,floor)-lane)<.05,'dash offset at '+[a,b]);
    const shift=actual-(across>0?3-estimated:estimated);
    assert.ok(Math.abs(shift-8*Math.round(shift/8))<.03,'dash phase at '+[a,b]);
    seams++;
  }
  assert.equal(seams,15,'Gangnam north and south dash ends');
  for(const [x,z,X,Z] of bars)for(let i=0;i<25;i++) {
    const t=(i+.5)/25;
    const ray=new Raycaster(new Vector3(x+t*(X-x),200,z+t*(Z-z)),new Vector3(0,-1,0));
    const [top]=ray.intersectObject(roadMesh),j=top.face.a;
    assert.ok(detail[j]===3 && gangnam.col[3*j]>.6 && gangnam.col[3*j+2]>.6,
      'bus stop bar is visible '+[x,z,t]);
  }
  // Both 501s end at different 525s. A single yellow observation,
  // an old stop or an absent 502 must not connect through the box.
  const caps=turnCaps(full);
  assert.equal(caps.length,2);
  assert.equal(turnCaps({...full,stops:[]}),undefined);
  assert.equal(turnCaps({...full,survey:{...full.survey,paths:[]}}),undefined);
  const doubled=full.survey.turns.flatMap(t=>[t,t]);
  assert.equal(turnCaps({...full,survey:{...full.survey,turns:doubled}}).length,2);
  for(const {a,b} of caps) {
    const lanes=full.lanes.filter(([x,z])=>x!==a.x || z!==a.z);
    assert.equal(turnCaps({...full,lanes}).length,1);
    for(const line of [a,b])for(const t of [.2,.5,.8]) {
      const x=line.x+t*(line.X-line.x),z=line.z+t*(line.Z-line.z);
      const [hit]=new Raycaster(new Vector3(x,200,z),new Vector3(0,-1,0)).intersectObject(roadMesh);
      const i=hit.face.a;
      assert.ok(detail[i]===3 && gangnam.col[3*i+2]<.05 && Math.abs(hit.uv.x)<.01,'two short yellow ends');
    }
  }
  // Measure the shared axis on the visible road, including the change
  // of carriageway under the first dashes east of the junction.
  const {x,z,u,v}=caps.find(q=>q.x>4377);
  for(let s=.9;s<=8;s+=.4) {
    const hits=new Raycaster(new Vector3(x+s*u,200,z+s*v),new Vector3(0,-1,0)).intersectObject(roadMesh);
    const {face:f,barycoord:w,uv}=hits.find(h=>detail[h.face.a]>=10);
    const weight=fn=>w.x*fn(f.a)+w.y*fn(f.b)+w.z*fn(f.c);
    const median=weight(i=>.05*((Math.floor(-4*gangnam.col[3*i])>>9)-1));
    assert.ok(Math.abs(5*uv.x+.1*Math.floor(detail[f.a]/16)-median)<.12,'U-turn follows the 502');
    assert.ok(weight(i=>gangnam.col[3*i+2]&2)>1,'retain white U-turn dashes');
  }
  pavement.dispose();
  roadMesh.material.dispose();
  // Each sampled rim must follow the actual 531 arc. Check the
  // surface below the paint, including the gaps on the two east slips.
  const ground=new ChunkCollider(),{idx,col}=gangnam;
  ground.setRoad('8,15',{...gangnam,idx:idx.filter(i=>detail[i]>=10)});
  const islands=[];
  for(let i=0;i<detail.length;i++)if(detail[i]===7 && near(i,95)) {
    const [x,y,z]=pos.slice(3*i,3*i+3);
    islands.push([x,z]);
    assert.ok(Math.abs(y-ground.roadAt(x,z)-.022)<.001,'Gangnam safety area above pavement');
    const u=uv[2*i],v=uv[2*i+1],w=col[3*i]-u-v;
    if(Math.min(u,v,w)<0)continue;
    for(const [a,b,A,B] of full.movements) {
      const dx=A-a,dz=B-b;
      const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
      assert.ok(Math.hypot(x-a-t*dx,z-b-t*dz)>1.7,'clear of the vehicle path');
    }
  }
  for(const [, ...arc] of STATIONS['8,15'].safety)for(const [a,b] of arc)
    assert.ok(islands.some(([x,z])=>Math.hypot(x-a,z-b)<1.01),'follow the surveyed bend');
  for(let j=0;j<idx.length;j+=3)if(detail[idx[j]]===7) {
    const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3;
    assert.ok((pos[b]-pos[a])*(pos[c+2]-pos[a+2])<(pos[b+2]-pos[a+2])*(pos[c]-pos[a]),
      'all safety triangles face up');
  }
  const dots=({detail,uv,pos,col})=>{
    let count=0;
    for(let i=0;i+3<detail.length;i++)if(detail[i]===3 && col[3*i]>.6 && uv[2*i]===0 &&
      uv[2*i+1]===0 && uv[2*i+2]===1 && uv[2*i+5]===1 &&
      Math.hypot(pos[3*i]-4377,pos[3*i+2]-7605)<12)count++;
    return count;
  };
  const backup=await build(8,15,{hd:{city,stops:[],lanes:[],crossings:[],bumps:[]}});
  const local=await build(8,15,{hd:{...full,survey:undefined}});
  assert.ok(dots(local)>35 && dots(backup)>35,'city guidance inside Gangnam without the new curves');
  assert.equal(dots(gangnam),0,'do not mix the two white guide layouts');
  const west=m=>m.detail.some((k,i)=>k>=10 && m.col[3*i]<0 && m.col[3*i+2]&2 &&
    Math.floor(-4*m.col[3*i])&64 && Math.hypot(m.pos[3*i]-4344,m.pos[3*i+2]-7615.5)<4);
  assert.ok(west(gangnam) && !west(local),'two 502 segments at the western Gangnam approach');
  const blue=(m,i)=>m.col[3*i+2]>.635 && m.col[3*i]<.1;
  const cityBus=m=>m.detail.filter((d,i)=>d===3 && blue(m,i) && m.uv[2*i]===0).length;
  const curvedBus=m=>m.detail.filter((d,i)=>d===4 && blue(m,i) && m.uv[2*i]===2).length;
  assert.ok(curvedBus(gangnam)>=18 && !cityBus(gangnam),'no duplicate A058 dashes beside B2');
  assert.ok(cityBus(local)>=60 && !cityBus(backup),'two city bus guides require the surveyed outline');
  // A stale B2 endpoint cannot mint a parallel white line that erases
  // part of the existing A058 guide. Keep the unrelated white turns.
  const shifted=full.survey.paths.map(p=>p[1]===4369.68 && p[2]===7586.32 ?
    [p[0],p[1]+.04,...p.slice(2)] : p);
  const drift=await build(8,15,{hd:{...full,survey:{...full.survey,paths:shifted}}});
  const white=m=>m.detail.filter((d,i)=>d===4 && !blue(m,i) && m.uv[2*i]===2).length;
  assert.ok(cityBus(drift)>=30 && curvedBus(drift)>0 && curvedBus(drift)<curvedBus(gangnam));
  assert.equal(white(drift),white(gangnam));
  // A stale stripe on one approach cannot turn off the other side,
  // the municipal fallback or the independently surveyed guide paths.
  const arm=(m,sign)=>m.detail.some((d,i)=>d===3 && blue(m,i) &&
    Math.abs(m.uv[2*i]-.08)<1e-5 && (m.pos[3*i+2]-7605)*sign>22);
  const partial=await build(8,15,{hd:{...full,lanes:full.lanes.filter(([x,z,,,k])=>
    k!==501 || Math.hypot(x-4371.7,z-7582.3)>2)}});
  assert.ok(arm(gangnam,-1) && !arm(partial,-1) && arm(partial,1));
  const stale=await build(8,15,{hd:{...full,survey:{...full.survey,medians:[]}}});
  assert.ok(!arm(stale,-1) && !arm(stale,1));
  for(const m of [partial,stale])assert.equal(curvedBus(m),curvedBus(gangnam));
  assert.ok(liveWalks(gangnam).some(p=>p.w<3 && slides(p,4322.9,7650.9,.01)));
  const wide=p=>slides(p,4320.9,7633.5,.2);
  assert.ok(!liveWalks(gangnam).some(wide) && liveWalks(backup).some(wide),'keep original if the fit is stale');
  assert.ok(!backup.detail.includes(6) && !backup.detail.includes(7));
  assert.equal(dots(await build(8,15,{hd:{city:city.filter(a=>a[4]!==14)}})),0,
    'no unanchored dots');
  for(const [tx,tz] of [[393,523],[62,266]]) {
    const road=await build(tx,tz);
    assert.ok(road.detail.some(k=>k===8),'mapped exit with a striped gore');
    for(let i=0;i<road.detail.length;i++)if(road.detail[i]===8)
      assert.ok(Number.isFinite(road.pos[i*3+1]) && road.uv[i*2+1]>=0);
  }
}
// The parallel main road has five lanes. The unresolved 20.5 m branch must
// use its own six-lane width estimate across the old 2 m texture boundary.
const mid=row(gangnam,4346,7569.2,1649);
assert.ok(mid.paint&65536,'the short turning branch yields to the main carriageway');
// These unchanged road nodes have new transverse offsets from the
// paired bus paint. Check visibility both with and without that fit.
const noBus=await build(8,15,{hd:{...await hdChunk({tx:8,tz:15}),survey:undefined}});
assert.ok(row(noBus,4352.5,7569.2,1731).j>6 && row(gangnam,4352.5,7569.2,1731,.17).j>6,
  'Gangnam through lanes stay visible');
assert.ok(row(noBus,4409.3,7666.8,1587).j>13.5);
const link=row(gangnam,4409.3,7666.8,1587,.07);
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
  // The A4 footway west of Sejong-daero reaches the zebra directly.
  // No road or approach sidewalk crosses the plaza lawn.
  for(const {c,flags,pts} of ch.roads)if(c<=4 && !(flags&1))
    for(let i=2;i<pts.length;i+=2) {
      const [x,z,X,Z]=pts.slice(i-2,i+2);
      if((x<-115)!==(X<-115))
        assert.ok(Math.abs(z+(-115-x)*(Z-z)/(X-x)+865)>16,'road through Gwanghwamun Square');
    }
  const hd=await hdNear(-250,-750,250);
  const intact=([x,z,,,k])=>k!==501||Math.abs(z+789.4)>.01||Math.abs(x+74.8)>.01;
  assert.deepEqual(compileCorridor(ch,hd),MEDIANS[-1][-2]);
  assert.equal(compileCorridor(ch,{...hd,stops:[]}),undefined);
  assert.equal(compileCorridor(ch,{...hd,links:hd.links.filter(([,z])=>z!==-817)}),undefined);
  assert.equal(compileCorridor(ch,{...hd,links:hd.links.concat([[-75,-780,-81,-778,91,0]])}),undefined);
  // A changed merge beyond the through section invalidates the cuts too.
  assert.equal(compileCorridor(ch,{...hd,links:hd.links.filter(([,z])=>z!==-713.2)}),undefined);
  const measured=await build(-1,-2),old=await build(-1,-2,{selectLanes:intact});
  const meshes=[];
  for(const [tx,tz] of [[-1,-1],[-1,-2],[0,-2]]) {
    const marks=midblock.get(tx+','+tz);
    const part=marks?await build(tx,tz,{xw:Float32Array.from(marks)}):
      tx===-1 && tz===-2?measured:await build(tx,tz);
    const g=new BufferGeometry();
    g.setAttribute('position',visiblePositions(part));
    g.setAttribute('uv',new BufferAttribute(part.uv,2));
    g.setIndex(new BufferAttribute(part.idx,1));
    const mesh=new Mesh(g);
    mesh.userData=part;
    meshes.push(mesh);
  }
  checkSejong(paintedLayers(meshes.slice(0,2)));
  checkSejongEast(paintedLayers(meshes.slice(2)));
  for(const m of meshes){m.geometry.dispose();m.material.dispose();}
  // Exercise the same indexed triangles used for walking, including
  // the overlapping portions of the two Sejong-daero carriageways.
  // A stripe can reach the kerbs on its axis but leave gaps beside it.
  const refuge=new ChunkCollider();
  refuge.setRoad('-1,-2',measured);
  for(let i=0;i<=20;i++) {
    const x=-57.5+i/10,point=z=>[x,z,refuge.sidewalkAt(x,z)];
    assert.ok(refuge.crossingPaved(point(-882),point(-860)),'continuous Sejong crossing at '+x);
  }
  const paths=liveWalks(measured);
  for(const [x,z] of [[-78.4,-933.2],[-81.4,-939.4],[-76.7,-858.1],[-76.2,-853.8],
    [-68.8,-671.6],[-68.6,-674.1],[-69.1,-677.4],[-66.7,-559.1],[-66.2,-555.9]])
    assert.ok(paths.some(p=>p.w>=10 && slides(p,x,z,.02)),'surveyed crossing at '+[x,z]);
  assert.ok(measured.detail.some((k,i)=>k===3 && Math.hypot(measured.pos[3*i]+321,measured.pos[3*i+2]+942)<5),
    'a fitted corridor does not remove guidance from the rest of the tile');
  // Keep testing the procedural fit, including all its phase and slot
  // checks, when just the new northern 3D supplement is unavailable.
  const block=STATIONS['-1,-2'].forecourt;
  assert.equal(STATIONS['-1,-2'].continuation,undefined,'cached readers must not paint the north on the old kerb');
  // Older workers know only the two-arm corner in verge[3]. Keep
  // the new geometry separate until the whole fit can be applied.
  const fullHD=await hdChunk({tx:-1,tz:-2});
  const fallback=forkEdges(fullHD,ch).marks.station;
  const ready=forkEdges(fullHD,ch,{forecourt:true}).marks.station;
  assert.equal(ready.continuation,block);
  assert.equal(fallback.continuation,null);
  assert.equal(fallback.verge.length,3);
  assert.equal(ready.verge[3],block.corner);
  const worker={forecourt:true,turnBay:true,kerbed:true};
  const bay=forkEdges(fullHD,ch,worker).marks.station;
  // The eastern side road crosses a surveyed stop. Both edge strips
  // must survive on old workers and when a lane in this arm changes.
  function sideArm(data,capabilities) {
    const fit=forkEdges(data,ch,capabilities);
    const {c,w,flags,pts}=ch.roads[53],points=[];
    for(let i=0;i<pts.length;i+=2)points.push([pts[i],pts[i+1]]);
    fit.add(points,{c,w,f:flags,pts:points},16);
    return fit.marks.undivided?.find(row=>row.start===16);
  }
  const arm=sideArm(fullHD,worker);
  assert.equal(arm.paths.length,7);
  assert.deepEqual(arm.kerbs,[[16,arm.end],[18,arm.end]]);
  assert.equal(sideArm(fullHD,{forecourt:true}),undefined);
  assert.equal(sideArm(fullHD,{forecourt:true,turnBay:true}),undefined);
  const nearStop=fullHD.lanes.filter(([x,z])=>Math.hypot(x+46.5,z+690)>6);
  assert.ok(nearStop.length<fullHD.lanes.length);
  assert.equal(sideArm({...fullHD,lanes:nearStop},worker),undefined);
  assert.equal(bay.turnBay.paths.length,21);
  assert.equal(bay.verge[4],bay.turnBay.footway);
  assert.equal(bay.islands.length,1);
  assert.equal(ready.turnBay,null);
  assert.equal(ready.islands,undefined);
  assert.equal(fallback.turnBay,null);
  const lanes=fullHD.lanes.filter(([x,z,X,Z,k])=>k!==501 || z>=-910 && Z>=-910 || x< -90 || x> -74);
  assert.ok(lanes.length<fullHD.lanes.length);
  const stale=forkEdges({...fullHD,lanes},ch,worker).marks.station;
  assert.equal(stale.turnBay,null);
  assert.equal(stale.continuation,block);
  assert.equal(stale.verge.length,4);
  assert.equal(stale.walks,ready.walks);
  assert.equal(stale.islands,undefined);
  assert.ok(block.corner.west.length && block.corner.east.length);
  assert.equal(STATIONS['-1,-2'].verge.length,3,'do not mutate the cached tile');
  let road;
  const sig=block.sig;
  try {
    block.sig=0;
    road=await build(-1,-2);
  } finally { block.sig=sig; }
  assert.ok(road.detail.includes(1552.125));
  assert.ok(!measured.detail.includes(1552.125),'no estimated median beneath the B2 pair');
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
