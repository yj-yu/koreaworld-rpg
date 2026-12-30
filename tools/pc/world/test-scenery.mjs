// Original game data -> scenery -> the same standalone C++ reader UE uses.
// No editor, GPU or connected account is needed for this data-level test.
import assert from 'node:assert/strict';
import { mkdtempSync,readFileSync,writeFileSync,readdirSync,rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { Worker } from 'node:worker_threads';
import { once } from 'node:events';
import { surfaceAt,shoreChannels } from '../surface.mjs';
import { openLandscape,protectedVertices,simplifyTerrain } from './landscape.mjs';
import { aim,distances,landscapePlan,withScenery } from './scenery.mjs';
import { profile } from './detail.mjs';
import { locate,validTile } from './terrain.mjs';
import { buildRegion,liveRegions } from './region.mjs';
import { createHash } from 'node:crypto';
import { compile } from '../../../scripts/lib/cxx.mjs';

const folder=mkdtempSync(join(tmpdir(),'ko-op-land-')),args=process.argv.slice(2);
const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/scenery.cpp',import.meta.url));
const bin=join(folder,'review'+(process.platform==='win32'?'.exe':''));
const packetArgs=[];
const frame={tile:[5,-8],player:{position:[450,82,140]},camera:{quaternion:[0,0,0,1]}};
const at=aim(frame),mini=distances(profile('mini')),ultra=distances(profile('ultra'));
assert.deepEqual(at,[5,-8,1,0,0]);
assert.throws(()=>aim({...frame,tile:[5,NaN]}));
assert.throws(()=>distances({level:4}));
assert.deepEqual(distances(profile('shared')),{vista:0,district:0});
const stub={};
assert.equal(withScenery(stub,folder,profile('shared')),stub);
const plan=landscapePlan(at,mini,validTile);
assert.equal(plan.length,81+25);
assert.equal(landscapePlan(at,ultra,validTile).length,625+121);
assert.deepEqual([plan[0].x,plan[0].z,plan[0].level],[5,-8,1]);
assert.ok(plan.findIndex(p=>p.x===5 && p.z===-9)<plan.findIndex(p=>p.x===5 && p.z===-7));
assert.equal(plan.findIndex(p=>p.level===2),81);
const polar=landscapePlan(at,mini,x=>x>5);
assert.ok(polar.length && polar.every(p=>p.x>5));

async function crossing() {
  const worker=new Worker(new URL('./landscape-worker.mjs',import.meta.url),
    {workerData:{folder,range:{vista:1,district:0}},execArgv:[]});
  let mixed=false;
  async function visit(place) {
    const response=once(worker,'message',{signal:AbortSignal.timeout(180000)});
    worker.postMessage(place);
    const [message]=await response;
    assert.ok(!message.warning,message.warning);
    assert.deepEqual(message.centre,place);
    assert.deepEqual(message.ready,[9,1]);
    for (const [type,expected] of [['Vista',9],['District',1]]) {
      const files=readdirSync(join(folder,type));
      assert.ok(!files.some(f=>f.endsWith('.partial')));
      assert.equal(files.filter(f=>f.endsWith('.kwr')).length,expected);
      for (const file of files) if (/\.(json|ktf)$/.test(file))
        assert.ok(files.includes(file.replace(/\.[^.]+$/,'.kwr')),'Orphan sidecar '+file);
      for (const file of files.filter(f=>f.endsWith('.kwr'))) {
        const [x,z]=file.split('.')[0].split('_').map(Number);
        assert.ok(Math.abs(x-place[0])<=1 && Math.abs(z-place[1])<=1);
        const mesh=readFileSync(join(folder,type,file));
        assert.equal(mesh.toString('ascii',0,4),'KWR1');
        assert.equal(mesh.readInt32LE(4),x);assert.equal(mesh.readInt32LE(8),z);
        if(type==='District') {
          assert.ok(mesh.readUInt32LE(12)>1);
          const stem=x+'_'+z;
          const counts=files.includes(stem+'.json') ?
            JSON.parse(readFileSync(join(folder,type,stem+'.json'))).layout.treeCounts : undefined;
          if (!files.includes(stem+'.ktf')) {assert.equal(counts,undefined);continue;}
          const grove=readFileSync(join(folder,type,stem+'.ktf'));
          assert.equal(grove.toString('ascii',0,4),'KTF1');
          assert.equal(grove.readInt32LE(4),x);assert.equal(grove.readInt32LE(8),z);
          assert.equal(counts.length,3);
          assert.ok(counts.every(n=>Number.isInteger(n) && n>=0));
          assert.equal(counts.reduce((a,b)=>a+b),grove.readUInt32LE(12));
          assert.equal(grove.length,16+20*grove.readUInt32LE(12));
          if(counts.every(n=>n>0)) mixed=true;
        }
      }
    }
  }
  try {
    await visit(at);
    await visit([-41,449,3,1,3]);
    assert.ok(mixed,'Published a district with all three tree species');
    console.log('[PASS] Seoul to Jeju. Only the requested scenery remains.');
  } finally {await worker.terminate();}
}

function sampleGround(mesh) {
  const out=new Map();
  for(let k=0;k<mesh.pos.length;k+=3)
    out.set(mesh.pos[k]+','+mesh.pos[k+2],{h:mesh.pos[k+1],u:mesh.shore?.[k/3*2],v:mesh.shore?.[k/3*2+1]});
  return out;
}
async function compare(source,lat,lon,iEast=0,iSouth=0) {
  const [a,b]=locate(lat,lon).tile,x=a+iEast,z=b+iSouth;
  const tile=await source.map.mesh(x,z);
  const {land}=shoreChannels(tile);
  const detail=await simplifyTerrain(tile,land),samples=sampleGround(detail);
  const locks=protectedVertices(tile,land);
  const {pos,idx}=tile;
  let edge=0,water=0,max=0,sum=0;
  const height=surfaceAt(detail);
  for(let k=0;k<pos.length;k+=3) {
    const a=pos[k],h=pos[k+1],b=pos[k+2];
    const border=!(a%1000) || !(b%1000);
    if (border || locks[k/3]) {
      const sample=samples.get(a+','+b);
      assert.deepEqual(sample,{h,u:land?.[k/3*2],v:land?.[k/3*2+1]});
      if (border) edge++;
      if (locks[k/3]) water++;
    }
    const y=height(a,b);
    assert.ok(Number.isFinite(y));
    const delta=Math.abs(y-h);
    max=Math.max(max,delta);sum+=delta*delta;
  }
  assert.equal(edge,400);
  if(x===5 && z===-8) assert.ok(water>0);
  assert.ok(detail.idx.length<=idx.length);
  const relief=source.ground(x,z),other=sampleGround(source.ground(x+1,z));
  let shared=0;
  for (const [key,value] of sampleGround(relief)) {
    if(other.has(key)) { shared++; assert.deepEqual(other.get(key),value); }
  }
  assert.equal(shared,11);
  console.log([x,z],{edge,water,full:idx.length/3,coarse:detail.idx.length/3,max,rms:Math.sqrt(3*sum/pos.length)});
  for(const level of [1,2]) {
    const result=await source.render(x,z,level);
    assert.ok(result && result.bytes.length);
    const {bytes,instances}=result;
    assert.equal(new Set(instances.map(i=>i.id)).size,instances.length);
    if (level===1 && x===5 && z===-8) assert.ok(result.buildings>0);
    const dest=join(folder,x+'_'+z+'_'+level+'.kwr');
    writeFileSync(dest,bytes);packetArgs.push(String(x),String(z),dest);
  }
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
    if(!i&&!j) continue;
    const neighbour=await source.render(x+i,z+j,1);
    const dest=join(folder,x+'_'+z+'_edge_'+i+'_'+j+'.kwr');
    writeFileSync(dest,neighbour.bytes);
    packetArgs.push(String(x+i),String(z+j),dest);
  }
}

// Compare the session worker with a fresh game loader, including a return
// after changing providers. Keep this full-size replay off the fast CI path.
async function stream() {
  const source=liveRegions(),first=new Map(),seen=[];
  const digest=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
  try {
    assert.throws(()=>source.build(.5,0,folder),/Invalid region/);
    for (const [x,z] of [[0,0],[0,-1],[183,267],[-41,449],[-110,-160],[0,0]]) {
      const stem=join(folder,x+'_'+z);
      const output=base=>[digest(base+'.kwr'),digest(base+'.json')];
      if (!first.has(stem)) {
        const isolated=join(folder,'isolated');
        await buildRegion(x,z,isolated);
        first.set(stem,output(join(isolated,x+'_'+z)));
      }
      const start=performance.now(),job=source.build(x,z,folder);
      assert.throws(()=>source.build(x,z,folder),/Invalid region/);
      const record=await job;
      assert.deepEqual(record.tile,[x,z]);
      seen.push([x,z,Math.round(performance.now()-start)]);
      assert.deepEqual(output(stem),first.get(stem),'Different live output for '+[x,z]);
    }
    assert.ok(!readdirSync(folder).some(file=>file.endsWith('.partial')));
  } finally {await source.stop();}
  assert.throws(()=>source.build(0,0,folder),/Invalid region/);
  console.log('[PASS] Same live and isolated regions. Worker wall times in ms',seen);
}

try {
  const source=await openLandscape();
  try {
    await assert.rejects(source.render(5,-8,3));
    const places=[[37.6341,127.03827]],offsets=[[0,0]];
    if(args.includes('--country') || args.includes('--sweep'))
      places.push([37.5663,126.9779],[35.1578,129.0598],[33.5134,126.5214],[33.3617,126.5292],[37.4822,130.9053]);
    if(args.includes('--sweep')) offsets.push([2,0],[2,1],[0,2],[-2,0]);
    for(const [lat,lon] of places)
      for(const [dx,dz] of offsets) await compare(source,lat,lon,dx,dz);
  } finally {source.close();}
  const flags=args.includes('--sanitize')?['-fsanitize=address,undefined','-fno-omit-frame-pointer']:[];
  compile(['-std=c++17','-Wall','-Wextra','-Werror',...flags,cpp,'-o',bin],{stdio:'inherit'});
  execFileSync(bin,packetArgs,{stdio:'inherit'});
  await crossing();
  if (args.includes('--stream')) await stream();
} finally {rmSync(folder,{recursive:true,force:true});}
