// Replay the worker independently. Check the KTF1 transforms against both
// its matrices and the reduced terrain after conversion to the native mesh.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,rmSync,writeFileSync,readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fineHeight } from '../../../src/chunk-decode.js';
import { ChunkCollider,decodeSurfaceTile,sampleTri } from '../../../src/streamer.js';
import { openLandscape } from './landscape.mjs';
import { localWorker } from './local-worker.mjs';
import { manifest,locate,openMap,localAsset } from './terrain.mjs';
import { decodeGates } from '../../../public/traffic-ext/toll-gates/codec.js';
import { decodeRests } from '../../../public/props/rest-survey/codec.js';
import { baysOf } from '../../../public/props/rest-survey/frame.js';
import { forest,treeAssets } from './trees.mjs';
import { surfaceAt } from '../surface.mjs';
import { propIds } from './landmarks.mjs';
import { compile } from '../../../scripts/lib/cxx.mjs';

const dir=mkdtempSync(join(tmpdir(),'koop-trees-'));
const fixtures=[];
assert.deepEqual(treeAssets,['models/tree-pine','models/tree-zelkova','models/tree-ginkgo']);
for(const id of treeAssets) assert.ok(propIds.includes(id),id);
assert.equal(forest(10,10,null,null,[]),undefined);
assert.throws(()=>forest(0,0,null,null,[{trees0Mats:[1]}]),/count/);
const quad={pos:[0,0,0,10,0,0,0,0,10],idx:[0,1,2]};
const single={trees0Mats:[3,0,0,0,0,3,0,0,0,0,3,0,4,0,4,1]};
const pine=forest(0,0,quad,null,[single]);
assert.equal(pine.bytes.length,36);
assert.deepEqual(pine.counts,[1,0,0]);
const leaf={x:0,z:0,trees1Mats:single.trees0Mats};
assert.deepEqual(forest(0,0,quad,null,[leaf]).counts,[0,1,0]);
assert.throws(()=>forest(0,0,quad,null,[{...leaf,x:2}]),/chunk/);
assert.throws(()=>forest(0,0,quad,null,[{...leaf,trees1Mats:[1]}]),/count/);
assert.equal(forest(0,0,quad,{...quad,pos:[0,1,0,10,1,0,0,1,10]},[single]),undefined);
assert.throws(()=>forest(1,0,quad,null,[single]),/transform/);

function groundAt(bytes) {
  assert.equal(bytes.readUInt32LE(16),0);
  const nv=bytes.readUInt32LE(28),ni=bytes.readUInt32LE(32);
  assert.equal(bytes.readUInt32LE(36),14);
  const pos=new Float64Array(3*nv),idx=new Uint32Array(ni);
  for (let i=0;i<nv;i++) {
    const j=40+56*i;
    pos.set([bytes.readFloatLE(j+4)/100,bytes.readFloatLE(j+8)/100,-bytes.readFloatLE(j)/100],i*3);
  }
  for(let i=0;i<ni;i++) idx[i]=bytes.readUInt32LE(40+56*nv+4*i);
  return surfaceAt({pos,idx});
}

const places=[[0,1],[-1,0],[-4,3],[5,-8],[-2,-4],[2,2],[-10,4],[14,1],[12,14],[23,24],[-11,-4],[-11,3],[21,86]];
if (process.argv.includes('--country')) for (const point of [[35.1578,129.0598],[33.5134,126.5214],
  [37.75,128.88],[35.85,128.55],[34.8,126.39],[36.62,127.48],[39.0047,125.7361]])
  places.push(locate(...point).tile);
let total=0,before=0,after=0,floating=0;
// The source worker has a process-wide reply target. Complete the
// independent source pass before opening the district renderer.
async function checkBank(map,send,lod) {
  const tile=decodeSurfaceTile(map.ground(-4,3));
  const row=await send({type:'build',id:1,lod,...await map.cell(-8,6,lod)},'built');
  const before=Object.fromEntries(['trees0Mats','trees1Mats'].map(key=>[key,row[key]?.slice()]));
  map.clearTrees(row);
  let removed=0,lowered=0;
  for(const [key,m] of Object.entries(before)) {
    if (!m?.length) continue;
    let next=0;
    for(let i=0;i<m.length;i+=16) {
      const x=m[i+12],z=m[i+14];
      if (x>=-3960 && x<=-3780 && z>=3190 && z<=3450) {
        const {heights,n,x0,z0,cell,cover}=tile;
        const y=fineHeight(tile,x,z) ?? sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
        const kind=cover[Math.round((z-z0)/cell)*n+Math.round((x-x0)/cell)];
        if(y<5.8 || kind===3) {removed++;continue;}
        if (m[i+13]-y>.1) lowered++;
        m[i+13]=y;
      }
      assert.deepEqual(row[key].subarray(next,next+16),m.subarray(i,i+16));
      next+=16;
    }
    assert.equal(row[key].length,next);
  }
  assert.ok(removed && lowered,'exercise the wet edge and the corrected bank');
  const settled=structuredClone(row);
  map.clearTrees(row);
  for(const key of Object.keys(before)) assert.deepEqual(row[key],settled[key]);
  console.log('Bamseom',lod,{removed,lowered});
}

async function checkPavement(map) {
  const read=name=>readFileSync(new URL('../../../public/'+name,import.meta.url));
  const gate=decodeGates(read('data/toll-gates.bin')).find(g=>!g.own && g.x>18000 && g.z>40000);
  const offset=gate.body().lanes[0].o;
  const rest=decodeRests(read('props/rest-survey/tiles/0_0.bin')).find(s=>s.kind===1 && s.z>45000 && s.runs.length);
  const bay=baysOf(rest)[0];
  for (const [x,z] of [[gate.x-Math.cos(gate.angle)*offset,gate.z+Math.sin(gate.angle)*offset],[bay.x,bay.z]]) {
    const tx=Math.floor(x/500),tz=Math.floor(z/500);
    await map.cell(tx,tz);
    const tree=new Float32Array(16);
    tree[12]=x;tree[14]=z;
    const row={tx,tz,trees0Mats:tree,trees1Mats:tree.slice()};
    map.clearTrees(row);
    assert.ok(!row.trees0Mats && !row.trees1Mats,'Paved ground should reject both tree batches');
  }
  for (const name of ['props/rest-areas.json','props/rest-survey/tiles/../store.js','props/rest-survey/tiles/other.bin'])
    assert.equal((await localAsset(name)).status,404);
  console.log('[PASS] No trees in a surveyed toll lane or a rest area parking bay.');
}

// Independent reference. Render all 16 owners rather than using the PC
// prefilter. Let the original game collider decide every exclusion.
function referenceCell(collider,chunk,{buildings,roads}) {
  const bounds=[];
  for (const {pts} of buildings) {
    if (pts.length<6) continue;
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for (let i=0;i<pts.length;i+=2) {
      x0=Math.min(x0,pts[i]);x1=Math.max(x1,pts[i]);
      z0=Math.min(z0,pts[i+1]);z1=Math.max(z1,pts[i+1]);
    }
    bounds.push({pts,x0,x1,z0,z1});
  }
  collider.setChunk(chunk.key,bounds);
  // District jobs have no roadSegs. Restore the original owner index
  // from the source polylines, including a road beyond the tile boundary.
  collider.setRoad(chunk.key,chunk.road,roads.map(({c,w,pts})=>({c,w,
    pts:Array.from({length:pts.length/2},(_,i)=>[pts[2*i],pts[2*i+1]])})));
}
let dropped=0;
async function references() {
  const map=await openMap();
  const rows=new Map();
  try {
    const send=await localWorker(manifest);
    if (process.argv.includes('--country')) await checkPavement(map);
    for (const lod of ['near','mid']) await checkBank(map,send,lod);
    for(const [tx,tz] of places) {
      await map.prepare(tx,tz);
      const transforms=[[],[],[]],collider=new ChunkCollider();
      for(let i=tx*2-1;i<=tx*2+2;i++)for(let j=tz*2-1;j<=tz*2+2;j++) {
        const job={type:'build',id:1,lod:'mid',...await map.cell(i,j,'mid')};
        const chunk=await send(job,'built');
        referenceCell(collider,chunk,job.ch);
        if (Math.floor(i/2)!==tx || Math.floor(j/2)!==tz) continue;
        map.clearTrees(chunk);
        if(chunk.trees0Mats?.length) transforms[0].push(chunk.trees0Mats);
        // Original near renderer and street export use this parity rule.
        const slot=(i*31+j*17)&1 ? 2 : 1;
        if(chunk.trees1Mats?.length) transforms[slot].push(chunk.trees1Mats);
      }
      const hidden=new Set();
      for (const m of transforms.flat()) for (let i=0;i<m.length;i+=16) {
        const x=m[i+12],y=m[i+13],z=m[i+14];
        if (collider.inTrafficLane(x,z,y) || collider.hits({x,y,z},0)) {
          hidden.add(x+','+z);
          dropped++;
        }
      }
      if (tx===21 && tz===86) assert.ok(hidden.size>0,'Cheonan overlapping road');
      rows.set(tx+'_'+tz,{transforms,hidden});
    }
    return rows;
  } finally {map.restore();}
}
const original=await references(),byKind=[0,0,0];
const source=await openLandscape();
try {
  for(const [tx,tz] of places) {
    const d=await source.render(tx,tz,2);
    assert.ok(d && !d.treeIssue,d?.treeIssue);
    const at=groundAt(d.bytes),terrain=await source.map.mesh(tx,tz);
    const water=terrain.lake?.idx?.length ? surfaceAt(terrain.lake) : null;
    let n=0;
    const file=d.trees;
    const counts=[0,0,0];
    const {transforms,hidden}=original.get(tx+'_'+tz);
    for(const [slot,group] of transforms.entries()) for(const m of group) {
      for(let k=0;k<(m?.length??0);k+=16) {
        const x=m[k+12],z=m[k+14];
        const ground=at(x-1000*tx,z-1000*tz);
        assert.ok(Number.isFinite(ground));
        if (water && water(x,z)>ground) continue;
        if (hidden.has(x+','+z)) continue;
        counts[slot]++;
        const i=16+20*n++;
        const X=file.readFloatLE(i+4)/100,Z=-file.readFloatLE(i)/100,Y=file.readFloatLE(i+8)/100;
        assert.ok(Math.abs(X-(x-tx*1000))<.0001 && Math.abs(Z-(z-tz*1000))<.0001,
          'Unexpected tree '+[tx,tz,n,x,z,X,Z]);
        assert.equal(file.readFloatLE(i+12),m[k+5]);
        assert.ok(Math.abs(file.readFloatLE(i+16)+Math.atan2(m[k+8],m[k])*180/Math.PI)<.00002);
        before=Math.max(before,Math.abs(m[k+13]-ground));
        if(Math.abs(m[k+13]-ground)>.12)floating++;
        after=Math.max(after,Math.abs(at(X,Z)-Y));
      }
    }
    if(!n) {assert.equal(file,undefined);assert.equal(d.treeCounts,undefined);continue;}
    assert.deepEqual(d.treeCounts,counts);
    counts.forEach((c,i)=>byKind[i]+=c);
    assert.equal(file.readUInt32LE(12),n);
    assert.equal(file.readInt32LE(4),tx);assert.equal(file.readInt32LE(8),tz);
    assert.equal(file.length,16+20*n);
    fixtures.push(join(dir,tx+'_'+tz+'.ktf'));
    writeFileSync(fixtures.at(-1),file);
    total+=n;
  }
  if(process.argv.includes('--country')) assert.ok(byKind.every(n=>n>0));
  console.log('Survey',{tiles:places.length,total,byKind,dropped,offsetAbove12cm:floating,beforeMetres:before,afterMetres:after});
  assert.ok(total>0 && Number.isFinite(after) && after<.001);
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/trees.cpp',import.meta.url));
  const flags=process.argv.includes('--sanitize')?['-O1','-fsanitize=address,undefined',
    '-fno-sanitize-recover=all','-fno-omit-frame-pointer']:['-O3'];
  const bin=join(dir,process.platform==='win32'?'trees.exe':'trees');
  compile(['-std=c++17','-Wall','-Wextra','-Werror',...flags,cpp,'-o',bin],{stdio:'inherit'});
  execFileSync(bin,fixtures,{stdio:'inherit'});
} finally {
  source.close();
  rmSync(dir,{recursive:true,force:true});
}
