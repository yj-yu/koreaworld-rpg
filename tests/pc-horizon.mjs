// The fast checks use synthetic lots and disposable cache entries.
// --atlas <Unreal folder> also checks all 17 source regions, one at a time.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import * as modules from 'node:module';
import { tmpdir } from 'node:os';
import { dirname,join } from 'node:path';
import { parseArgs } from 'node:util';
import { SEOUL_ORIGIN as origin } from '../src/districts.js';
import { windowBuildingSeed,windowUvOffset } from '../src/night-windows.js';
import { regionalBlocks,skylineMesh } from '../tools/pc/world/horizon-city.mjs';
import { extendInspection,horizonRadius } from '../tools/pc/world/horizon-worker.mjs';
import { outerRadius } from '../tools/pc/world/horizon-distant.mjs';
import { regionCache } from '../tools/pc/world/region-cache.mjs';
import { maps } from '../tools/pc/world/region-reach.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
const {values:{atlas,borders}}=parseArgs({options:{atlas:{type:'string'},borders:{type:'boolean'}}});
const lot=(x,h,w=42,d=40)=>({pts:[x,0,x+w,0,x+w,d,x,d],h,k:3,flags:0});
const lots=Array.from({length:9},(_,i)=>lot(i*45,35-i));
lots.push(lot(426,40,10,11),lot(460,90,10,10),lot(480,15));
const source=structuredClone(lots),blocks=regionalBlocks(lots);
assert.deepEqual(lots,source);
assert.deepEqual(blocks.map(b=>b.h),[35,34,33,32,31,30,29,28,40]);
assert.deepEqual(regionalBlocks(lots),blocks);
assert.equal(skylineMesh(blocks,0,0,()=>undefined).buildings,0);
const mesh=skylineMesh(blocks,0,0,x=>x*.25);
assert.equal(mesh.buildings,9);
assert.equal(mesh.pos.length,9*20*3);
assert.equal(mesh.idx.length,9*30);
assert(mesh.uv.some(v=>v>0));
for (const a of [mesh.pos,mesh.norm,mesh.col,mesh.uv]) assert(a.every(Number.isFinite));
for (const [i,b] of blocks.entries()) {
  const y=mesh.pos.slice(i*60,i*60+60).filter((_,j)=>j%3===1);
  assert(Math.abs(Math.max(...y)-(b.cx*.25+b.h))<.001);
  assert(Math.min(...y)<=(b.cx-Math.min(b.w,b.d)/2)*.25-1.49);
  const row=windowUvOffset(windowBuildingSeed(b.cx,b.cz),true);
  for (let j=20*i;j<20*(i+1);j++) {
    if (mesh.norm[3*j+1]!==0) continue;
    const floor=mesh.uv[2*j+1]-row;
    if (mesh.pos[3*j+1]===Math.max(...y)) assert.equal(floor,Math.round(b.h/3.8));
    else assert(floor>=-16 && floor<0);
  }
  const faces=new Set();
  for (let j=i*30;j<i*30+30;j+=3) {
    const tri=mesh.idx.slice(j,j+3);
    assert(tri.every(k=>k>=i*20 && k<(i+1)*20));
    assert.equal(new Set(tri).size,3);
    faces.add(String(tri.sort()));
  }
  assert.equal(faces.size,10);
}

function cacheChecks(root) {
  const put=(file,value='base')=>{
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,typeof value==='string'?value:JSON.stringify(value));
  };
  const ll=(x,z)=>({lat:origin.lat-z/origin.kz,lon:origin.lon+x/origin.kx});
  const site={id:'local',kr:1,exclusionRadius:5,...ll(5200,300)};
  const world=x=>put(join(root,maps[0]),{heroLandmarks:[{...site,...ll(x,300)}],landmarkDemY:{local:5}});
  world(5200);
  put(join(root,maps[1]),{meta:[{id:site.id,glb:'models/test.glb'}]});
  put(join(root,maps[2]),{circles:[[site.lat,site.lon,2]]});
  put(join(root,'public/chunks/manifest.json'),{origin});
  const files=['data/annexes.json','data/real-shops.json','scripts/snu-station/gwanak-ro-fronts.mjs',
    'scripts/jongno/avenue-fronts.mjs','tools/pc/world/horizon-ring.mjs','out/pc-sync/terrain/10_876_409.png'];
  for (const name of files) put(join(root,name));
  const stems=['0_0','-1_0','15_0','37_0'],missing='public/korea/m_9_11.bin',reach=horizonRadius+1;
  const elevation='out/pc-sync/terrain/10_876_410.png';
  function prepare(radius) {
    const out=join(root,'out'+radius,'pc-ue'),cache=regionCache(out,root,radius);
    for (const id of [...stems,'bad']) {
      for (const suffix of ['.json','.kwr']) put(join(out,id+suffix),id);
      cache.store(id,id==='bad'?['data/private.json']:[...maps,...files,...(id==='0_0'?[missing]:[]),
        ...(id==='-1_0'?[elevation]:[])],
        {layout:sha(id),geometry:sha(id)});
    }
    cache.finish();
    assert.equal(regionCache(out,root,radius).current('bad',join(out,'bad')),false);
    return (r=radius)=>{
      const next=regionCache(out,root,r);
      return stems.map(id=>next.current(id,join(out,id)));
    };
  }
  const far=prepare(reach),base=prepare(2),all=stems.map(()=>true),none=stems.map(()=>false);
  assert.deepEqual(far(),all);
  assert.deepEqual(far(2),none);
  assert.deepEqual(base(reach),none);
  world(15200);
  assert.deepEqual(far(),[false,false,false,true]);
  assert.deepEqual(base(),[true,true,false,true]);
  world(5200);
  for (const name of files) {
    put(join(root,name),'edited');
    assert.deepEqual(far(),none);
    put(join(root,name));
    assert.deepEqual(far(),all);
  }
  put(join(root,missing));
  assert.deepEqual(far(),[false,true,true,true]);
  put(join(root,elevation));
  assert.deepEqual(far(),[false,false,true,true]);
  rmSync(join(root,elevation));
  assert.deepEqual(far(),[false,true,true,true]);
}

// Read the on-disk channels independently. Compare the actual triangle
// edges, including colours, normals and shoreline masks at shared corners.
function parts(bytes,tile) {
  assert.equal(bytes.toString('ascii',0,4),'KWR1');
  assert.deepEqual([bytes.readInt32LE(4),bytes.readInt32LE(8)],tile);
  let cursor=16;
  const rows=[];
  for (let i=0;i<bytes.readUInt32LE(12);i++) {
    const kind=bytes.readUInt32LE(cursor),length=bytes.readUInt32LE(cursor+4);
    const body=bytes.subarray(cursor+8,cursor+8+length);
    assert.equal(body.toString('ascii',0,4),'KWM1');
    const v=body.readUInt32LE(4),n=body.readUInt32LE(8);
    assert.equal(body.readUInt32LE(12),14);
    assert.equal(length,16+v*56+n*4);
    assert.equal(n%3,0);
    const point=new Float32Array(body.buffer,body.byteOffset+16,v*14);
    const index=new Uint32Array(body.buffer,body.byteOffset+16+v*56,n);
    rows.push({kind,body,v,n,point,index});
    cursor+=length+8;
  }
  assert.equal(cursor,bytes.length);
  assert.equal(rows.filter(r=>r.kind===0).length,9);
  return rows;
}
function edges({body,index,point},start,end,set) {
  const vertex=i=>body.toString('hex',16+i*56,16+(i+1)*56);
  for (let i=start;i<end;i+=3) for (let k=0;k<3;k++) {
    const a=index[i+k],b=index[i+(k+1)%3],x=point[14*a+1],z=-point[14*a];
    const dx=point[14*b+1]-x,dz=-point[14*b]-z;
    if (Math.abs(dx)+Math.abs(dz)!==1000) continue;
    if ((!dx && (x===-100000 || x===200000)) || (!dz && (z===-100000 || z===200000)))
      set.add([vertex(a),vertex(b)].sort().join('|'));
  }
}

function coverage({body,point:p,index},wall) {
  let area=0,windows=0;
  const rim=new Map(),limit=(horizonRadius+.5)*100000;
  const vertex=k=>body.toString('hex',16+k*56,16+(k+1)*56);
  for (let i=60000;i<index.length;i+=3) {
    const a=14*index[i],b=14*index[i+1],c=14*index[i+2];
    const x=(p[a+1]+p[b+1]+p[c+1])/3,z=-(p[a]+p[b]+p[c])/3;
    assert(Math.max(Math.abs(x-50000),Math.abs(z-50000))>=150000);
    area+=Math.abs((p[b]-p[a])*(p[c+1]-p[a+1])-(p[c]-p[a])*(p[b+1]-p[a+1]));
    for (let j=0;j<3;j++) {
      const k=index[i+j],m=index[i+(j+1)%3],u=14*k,v=14*m;
      if (Math.max(Math.abs(p[u+1]-50000),Math.abs(p[u]+50000))!==limit ||
          Math.max(Math.abs(p[v+1]-50000),Math.abs(p[v]+50000))!==limit ||
          p[u]!==p[v] && p[u+1]!==p[v+1]) continue;
      assert.equal(Math.abs(p[u]-p[v])+Math.abs(p[u+1]-p[v+1]),10000);
      const edge=[vertex(k),vertex(m)].sort().join('|');
      rim.set(edge,1+(rim.get(edge)??0));
    }
  }
  assert.equal(rim.size,4*(2*horizonRadius+1)*10);
  for (const uses of rim.values()) assert.equal(uses,2);
  assert.equal(area,2*((2*outerRadius+1)**2-9)*100000**2);
  for (let i=0;i<wall.point.length;i+=14) {
    const block=wall.point[i+8],kind=wall.point[i+9];
    if (kind===-1 && block===0) continue;
    assert(kind===1 && block>=1 && block<=64);
    if (wall.point[i+7]>0) assert(Number.isInteger(wall.point[i+7]));
    windows++;
  }
  assert.equal(windows*5,wall.v*4);
  // A rotated source footprint may straddle a tile boundary. Its centre
  // must remain outside the street neighbourhood, within float precision.
  for (let i=0;i<wall.v;i+=20) {
    let north=0,east=0;
    for (let j=i;j<i+20;j++) {
      north+=wall.point[14*j];
      east+=wall.point[14*j+1];
    }
    assert(Math.max(Math.abs(north/20+50000),Math.abs(east/20-50000))>=149999.9);
  }
}

async function national(root) {
  const {places}=await import('../tools/pc/world/visits.mjs');
  const {horizonRing}=await import('../tools/pc/world/horizon-ring.mjs');
  await assert.rejects(horizonRing(Buffer.alloc(16),0,0,horizonRadius),/Invalid inspection/);
  const folder=join(atlas,'Visits'),data=JSON.parse(readFileSync(join(folder,'Index.json')));
  assert.equal(data.places.length,17);
  assert.deepEqual(data.places.map(r=>[r.key,r.tile]),places.map(r=>[r.key,r.site.tile]));
  let count=0,coastal=0;
  for (const {key,tile,geometry} of data.places) {
    const file=tile.join('_')+'.kwr',input=join(folder,'Regions',file),output=join(root,file);
    const raw=readFileSync(input),source=parts(raw,tile);
    assert.equal(sha(raw),geometry);
    const first=source.findIndex(r=>r.kind===0),baked=source[first].v>10201;
    let stats,rows=source;
    if (!baked) {
      stats=await extendInspection(input,output,...tile);
      assert.equal(stats.edges,1200);
      if (typeof modules.registerHooks==='function') {
        for (const path of ['horizon-worker','horizon-city','horizon-ring','horizon-distant','landscape','coast'])
          assert(stats.inputs.includes('tools/pc/world/'+path+'.mjs'),path);
        for (const path of ['public/chunks/hlod.bin','src/worker-tables.js','data/annexes.json'])
          assert(stats.inputs.includes(path),path);
        if (key==='daegu') assert(stats.inputs.some(s=>s.startsWith('public/korea/m_')));
        if (key==='busan') assert(stats.inputs.includes('out/pc-sync/terrain/10_879_405.png'));
        if (key==='jeju') assert(stats.inputs.some(s=>s.startsWith('public/korea/lc_')));
      }
      rows=parts(readFileSync(output),tile);
      assert.equal(rows.length,source.length+1);
      for (const [i,r] of source.entries()) {
        assert.equal(rows[i].kind,r.kind);
        if (i===first) {
          assert.deepEqual(rows[i].point.subarray(0,r.point.length),r.point);
          assert.deepEqual(rows[i].index.subarray(0,r.n),r.index);
        } else assert(rows[i].body.equals(r.body));
      }
      assert.equal(sha(readFileSync(input)),geometry);
    }
    const ground=rows[first],wall=rows.at(-1),buildings=stats?.buildings??wall.v/20;
    assert.equal(wall.kind,3);
    assert(Number.isInteger(buildings) && buildings>0);
    assert.equal(wall.v,20*buildings);
    assert.equal(wall.n,30*buildings);
    for (const r of [ground,wall]) {
      assert(r.point.every(Number.isFinite));
      assert(r.index.every(i=>i<r.v));
    }
    assert(ground.index.subarray(60000).every(i=>i>=10201));
    const old=new Set(),extra=new Set();
    for (const r of rows.filter(r=>r.kind===0)) edges(r,0,60000,old);
    edges(ground,60000,ground.n,extra);
    assert.equal(old.size,1200,key);
    assert.deepEqual(extra,old,key);
    coverage(ground,wall);
    let sea=0;
    const p=ground.point;
    for (let i=14*10201;i<p.length;i+=14) {
      if (Math.abs(p[i]+50000)<=150000 && Math.abs(p[i+1]-50000)<=150000) continue;
      if (p[i+8]<=0 || p[i+9]<=0) continue;
      assert.equal(p[i+2],0,key);
      assert(p[i+12]-Math.max(p[i+10],p[i+11])>.078,key);
      sea++;
    }
    if (['jeju','incheon','gangwon','gyeongnam','jeonnam','ulsan'].includes(key)) assert(sea>0,key);
    if (key==='seoul') assert.equal(sea,0);
    if (sea) coastal++;
    count+=buildings;
    console.log(key,extra.size,'edges',buildings,'buildings',sea,'sea vertices');
  }
  console.log('[PASS] 17 horizon regions,',count,'buildings,',coastal,'marine masks');
}

// Independently derive the owner(s) of every seam sample by probing its
// four neighbouring quadrants. A diagonal-only neighbour still counts.
function borderSeam(rows,tx,tz,radius,spacing,valid) {
  const limit=(radius+.5)*100000,step=spacing*100,owners=new Map(),sides=[new Map(),new Map()];
  const dist=(x,z)=>Math.max(Math.abs(x-50000),Math.abs(z-50000));
  for(let z=50000-limit;z<=50000+limit;z+=step)
    for(let x=50000-limit;x<=50000+limit;x+=step) {
      if(dist(x,z)!==limit) continue;
      let mask=0;
      for(const dx of [-1,1]) for(const dz of [-1,1]) {
        const a=Math.floor((x+dx)/100000),b=Math.floor((z+dz)/100000);
        if(valid(tx+a,tz+b)) mask|=Math.max(Math.abs(a),Math.abs(b))===radius?1:2;
      }
      if(mask) owners.set(x+','+z,mask);
    }
  for(const {body,point:p,index} of rows.filter(r=>r.kind===0)) {
    const count=index.length;
    for(let i=0;i<count;i+=3) {
      const a=index[i]*14,b=index[i+1]*14,c=index[i+2]*14;
      const side=dist((p[a+1]+p[b+1]+p[c+1])/3,-(p[a]+p[b]+p[c])/3)>limit?1:0;
      for(let j=i;j<i+3;j++) {
        const v=index[j],x=p[v*14+1],z=-p[v*14];
        if(dist(x,z)!==limit) continue;
        const k=x+','+z;
        if(!sides[side].has(k))sides[side].set(k,new Set());
        sides[side].get(k).add(body.toString('hex',16+56*v,16+56*(v+1)));
      }
    }
  }
  let matched=0;
  for(const [k,mask] of owners) {
    const a=sides[0].get(k),b=sides[1].get(k);
    assert.equal(Number(!!a)+2*Number(!!b),mask,'Missing seam owner at '+k);
    if(mask===3) {
      assert([...b].some(v=>a.has(v)),'Changed seam sample at '+k);
      matched++;
    }
    for(const m of sides)m.delete(k);
  }
  assert.equal(sides[0].size+sides[1].size,0);
  return matched;
}

async function northernBorders() {
  const {Document}=await import('@gltf-transform/core');
  const {encodeMesh}=await import('../tools/pc/ue-mesh.mjs');
  const {tileGeometry}=await import('../tools/pc/world/tile-geometry.mjs');
  const {bundle}=await import('../tools/pc/world/region.mjs');
  const {openLandscape}=await import('../tools/pc/world/landscape.mjs');
  const {validTile}=await import('../tools/pc/world/terrain.mjs');
  const {horizonRing}=await import('../tools/pc/world/horizon-ring.mjs');
  const {decodeSurfaceTile}=await import('../src/streamer.js');
  // In order: the mountain's outer edge, a missing diagonal, a missing
  // side on the coast and an inland city with a complete inner ring.
  for (const [tx,tz,wanted] of [[104,-477,1200],[248,-469,1200],[37,-180,1000],[-111,-164,1200]]) {
    const scene=await openLandscape(),near=[];
    try {
      const live=await scene.render(tx,tz,1);
      assert.equal(live.bytes.readUInt32LE(28),121);
      const raw=decodeSurfaceTile(await scene.map.ground(tx,tz));
      const grid=scene.ground(tx,tz);
      for(let j=0;j<10;j++)for(let i=0;i<10;i++) {
        const k=j*11+i,height=raw.heights[(raw.halo+j*10)*raw.n+raw.halo+i*10];
        assert.equal(grid.pos[3*k+1],height);
        assert.equal(live.bytes.readFloatLE(48+k*56),Math.fround(height*100));
      }
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++) {
        const mesh=await scene.map.mesh(tx+i,tz+j),doc=new Document(),group=doc.createScene();
        tileGeometry(doc,doc.createBuffer(),group,[tx*1000,0,tz*1000],true)('near','terrain',mesh);
        const node=group.listChildren()[0];
        near.push({kind:'terrain',bytes:encodeMesh(node,node.getMesh().listPrimitives()[0])});
      }
    } finally {scene.close();}
    const input=bundle(tx,tz,near);
    const result=await horizonRing(input,tx,tz,horizonRadius);
    assert.equal(result.edges,wanted);
    const rows=parts(result.packed,[tx,tz]),ground=rows.find(r=>r.kind===0);
    const fine=borderSeam(rows,tx,tz,1,10,validTile);
    const far=borderSeam(rows,tx,tz,horizonRadius,100,validTile);
    assert(fine>=wanted && far>0);
    let high=-Infinity;
    for(let i=10201;i<ground.v;i++) {
      const at=i*14;
      if(Math.max(Math.abs(ground.point[at+1]-50000),Math.abs(ground.point[at]+50000))>550000)
        high=Math.max(high,ground.point[at+2]/100);
    }
    assert(high>(tx===104?2000:100),'Flat northern horizon');
    if(tx===37) {
      assert(fine<1200 && far<440);
      // An unavailable outer cell cannot excuse a missing close sample.
      const damaged=Buffer.from(input);
      damaged.writeFloatLE(damaged.readFloatLE(40)+1,40);
      await assert.rejects(horizonRing(damaged,tx,tz,horizonRadius),/Incomplete terrain rim/);
    }
    console.log('[PASS] Northern seams',tx,tz,'fine',fine,'far',far,'peak',high);
  }
}

const root=mkdtempSync(join(tmpdir(),'koop-horizon-'));
try {
  cacheChecks(root);
  console.log('[PASS] Regional lot selection, sloping ground and inspection cache reach');
  if (atlas) await national(root);
  if (borders) await northernBorders();
} finally {
  rmSync(root,{recursive:true,force:true});
}
