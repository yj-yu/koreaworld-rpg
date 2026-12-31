// Verify PC worker inputs against a second instance of the shipped loader
// with direct file reads. Also exercise the real regional DEM/road provider.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openMap,manifest,locate } from './terrain.mjs';
import { roadAsset,roadInputs } from './streets.mjs';
import { localWorker } from './local-worker.mjs';
import { decodeChunk } from '../../../src/chunk-format.js';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildRegion } from './region.mjs';
import { checkSejong,checkSejongEast } from '../../../tests/helpers/sejong.mjs';
import { checkGangnam } from '../../../tests/helpers/gangnam.mjs';
import { checkTeheran } from '../../../tests/helpers/teheran.mjs';
import { BufferAttribute,BufferGeometry,Mesh,Raycaster,Vector3 } from 'three';
import { checkSamgakji,checkStationEdges,checkStationCrossings } from '../../../tests/helpers/samgakji.mjs';
import { compile } from '../../../scripts/lib/cxx.mjs';

const root=new URL('../../../public/',import.meta.url);
const read=name=>readFileSync(new URL(name,root));
const nodeul=JSON.parse(read('data/world-static.json')).heroLandmarks.find(x=>x.id==='nodeul-island');
const cells=[[-1,-1],[2,-2],[25,15],[11,-16],[367,535],[385,533],[36,1],
  locate(nodeul.lat,nodeul.lon).chunk,[96,-522]];
const outside=['https://example.org/data/hd/index.json','file:///etc/passwd','data/paint/anything.bin',
  'data/hd/index.json/../other.bin','data/hd/../../app-ext/north-world.js','data/hd/%2e%2e/extra/index.json'];
for (const path of outside) assert.equal(roadAsset(new URL(path,root)).status,404,path);
assert.equal(roadAsset('data/hd/index.json').status,404);
const source=await import('../../../public/traffic-ext/hd-roads.js?reference');
const original=globalThis.fetch,expected=[];
let station;
try {
  globalThis.fetch=async path=>{
    assert.ok(path.href.startsWith(new URL('data/',root).href));
    return new Response(readFileSync(path));
  };
  if (process.argv.includes('--all')) {
    const west=await source.hdChunk({tx:-2,tz:7});
    station=west.survey.medians.find(q=>Math.hypot(q[2]+495.78,q[3]-3618.58)<.03);
    assert.ok(station);
  }
  for (const [tx,tz] of cells) {
    const meta={tx,tz,kr:!manifest.chunks[tx+','+tz]};
    expected.push({near:await source.hdChunk(meta),mid:await source.paintChunk(meta)});
  }
} finally { globalThis.fetch=original; }
assert.ok(expected[0].near?.lanes?.length>0 && expected[0].near?.survey);
assert.ok(expected[4].mid?.size>0);
assert.ok(expected[4].near?.arrows?.some(a=>a[5]===1),'surveyed arrows at Seomyeon');
assert.ok(expected[4].near?.zones?.some(z=>z.own),'local safety zone at Seomyeon');
const map=await openMap();
const total={stops:0,crossings:0,lanes:0,city:0,neighbours:0,links:0};
try {
  for (const [i,[x,z]] of cells.entries()) {
    const key=x+','+z;
    const {near,mid}=expected[i];
    const cell=await map.cell(x,z);
    assert.deepEqual(cell.hd,near,key);
    for (const item of ['stops','crossings','lanes','city']) total[item]+=near?.[item]?.length??0;
    const adjacent=cell.nbBufs;
    assert.equal(adjacent.length,8,key);
    total.neighbours+=adjacent.length;
    let index=0;
    for (let a=x-1;a<=x+1;a++) for (let b=z-1;b<=z+1;b++) {
      if (a===x && b===z) continue;
      const raw=adjacent[index++],source=manifest.chunks[a+','+b];
      const decoded=decodeChunk(raw,true);
      assert.deepEqual([decoded.tx,decoded.tz],[a,b]);
      if (source) assert.equal(Buffer.compare(Buffer.from(raw),read('chunks/'+source.file)),0);
    }
    const distant=await map.cell(x,z,'mid');
    assert.equal(distant.nbBufs,undefined);
    assert.deepEqual(distant.hd,manifest.chunks[key] || !mid?undefined:{paint:mid});
    if (distant.hd?.paint) total.links+=distant.hd.paint.size;
  }
  const empty=await roadInputs(1000,-1000,'near',true,()=>undefined);
  assert.equal(empty.nbBufs.length,0);
} finally { map.restore(); }
assert.equal(globalThis.fetch,original);
console.log('[PASS] Shipped road decisions and unmodified neighbours in',cells.length,'cells',total);

await import('../../../tests/pc-road-paint.mjs');

// Two owner chunks overlap here. In particular, at the eastern inside
// shoulder the neighbouring apron is roughly 5 mm above the lane. Test
// both the final depth order and the relevant lane of the owning chunk.
async function sourceApproaches() {
  const map=await openMap(),meshes=[];
  try {
    const send=await localWorker(manifest);
    for (const x of [-2,-1]) {
      const {road}=await send({id:1,...await map.cell(x,7)},'built');
      const pos=road.pos.slice();
      for (let i=0;i<road.detail.length;i++) {
        const bits=Math.floor(Math.max(0,-4*road.col[3*i]));
        if ((bits&256) && bits<512) pos[i*3+1]-=.025;
      }
      const geo=new BufferGeometry();
      geo.setAttribute('position',new BufferAttribute(pos,3));
      geo.setIndex(new BufferAttribute(road.idx.filter(i=>road.detail[i]>=10),1));
      const m=new Mesh(geo);
      m.userData={x,detail:road.detail};
      meshes.push(m);
    }
    return meshes;
  } finally {map.restore();}
}

// Inspect the final KWR1 bytes. The raw worker arrays cannot detect
// lost tags, centimetres versus metres, or paint cut in the converter.
async function checkJunction(bytes,x,z) {
  const source=z===3?await sourceApproaches():[];
  const meshes=[];
  assert.equal(bytes.toString('ascii',0,4),'KWR1');
  for(let j=0,offset=16;j<bytes.readUInt32LE(12);j++) {
    const kind=bytes.readUInt32LE(offset),size=bytes.readUInt32LE(offset+4),base=offset+8;
    offset=base+size;
    if (kind!==2) continue;
    assert.equal(bytes.toString('ascii',base,base+4),'KWM1');
    const n=bytes.readUInt32LE(base+4),m=bytes.readUInt32LE(base+8);
    assert.equal(bytes.readUInt32LE(base+12),14);
    assert.equal(size,16+56*n+4*m);
    const pos=new Float32Array(n*3),idx=new Uint32Array(m);
    for (let i=0,k=base+16;i<n;i++,k+=56) {
      pos[i*3]=x*1000+bytes.readFloatLE(k+4)/100;
      pos[i*3+1]=bytes.readFloatLE(k+8)/100;
      pos[i*3+2]=z*1000-bytes.readFloatLE(k)/100;
    }
    for (let i=0;i<m;i++) idx[i]=bytes.readUInt32LE(base+16+n*56+4*i);
    const geo=new BufferGeometry();
    geo.setAttribute('position',new BufferAttribute(pos,3));
    geo.setIndex(new BufferAttribute(idx,1));
    const mesh=new Mesh(geo);
    mesh.userData.base=base+16;
    meshes.push(mesh);
  }
  let probes=0;
  try {
    function rayAt(east,south) {
      probes++;
      const ray=new Raycaster(new Vector3(east,150,south),new Vector3(0,-1,0));
      return ray.intersectObjects(meshes);
    }
    function layers(east,south) {
      return rayAt(east,south).map(({object,face:{a}})=>{
        const at=object.userData.base+56*a;
        const kind=bytes.readFloatLE(at+32);
        return [kind===6.25?6:kind,Math.round(100*bytes.readFloatLE(at+48))];
      });
    }
    if(z===-1 && x===0)checkSejongEast(layers);
    else if(z===-1)checkSejong(layers);
    else if(z===7) {
      checkGangnam(layers);
      checkTeheran(layers);
    }
    else {
      checkSamgakji(layers);
      // Identify the eastern approach at the exposed outer kerb as well as
      // by raycasting the two original chunks. Both must name the same mesh.
      const ownerHits=rayAt(station[2]+.6*22+.8*21.85,station[3]-.8*22+.6*21.85)
        .filter(({object,face})=>bytes.readFloatLE(object.userData.base+56*face.a+32)>=10);
      assert.equal(new Set(ownerHits.map(h=>h.object)).size,1,'unique eastern approach');
      const owner=ownerHits[0].object;
      checkStationEdges(station,(east,south)=>{
        const survey=new Raycaster(new Vector3(east,150,south),new Vector3(0,-1,0)).intersectObjects(source);
        const kind=({object,face})=>bytes.readFloatLE(object.userData.base+56*face.a+32);
        const hits=rayAt(east,south).filter(h=>kind(h)>=10);
        assert.equal(hits.length,survey.length,'missing pavement at '+[east,south]);
        for (const [i,q] of survey.entries()) {
          assert.equal(kind(hits[i]),q.object.userData.detail[q.face.a],'draw order at '+[east,south]);
          assert.ok(Math.abs(hits[i].point.y-q.point.y)<.0005,'height at '+[east,south]);
        }
        const hit=hits[survey.findIndex(q=>q.object.userData.x===-1)];
        assert.ok(hit,'missing owner lane at '+[east,south]);
        assert.equal(hit,hits.find(q=>q.object===owner),'station approach owner at '+[east,south]);
        const {object,face,barycoord}=hit;
        const value=(i,channel)=>bytes.readFloatLE(object.userData.base+56*i+channel);
        return {face,barycoord,style:value(face.a,32),width:i=>value(i,24),
          mask:i=>Math.round(value(i,52)*2**24),code:i=>Math.round((value(i,44)-.125)*2**22)};
      });
      checkStationCrossings(layers);
    }
  } finally {
    for (const mesh of [...meshes,...source]) {mesh.geometry.dispose();mesh.material.dispose();}
  }
  const location=z===-1?(x===0?'Sejong-daero east':'Sejong-daero'):z===7?'Gangnam':'Samgakji';
  console.log('[PASS] PC',location,'surface probes',probes);
}

if (process.argv.includes('--region')) {
  const folder=mkdtempSync(join(tmpdir(),'koop-lanes-'));
  try {
    const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/streets.cpp',import.meta.url));
    const bin=join(folder,'streets');
    const flags=process.argv.includes('--sanitize')
      ? ['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:['-O3'];
    compile(['-std=c++17','-Wall','-Wextra','-Werror',...flags,cpp,'-o',bin],{stdio:'inherit'});
    const tiles=process.argv.includes('--all')?[[-1,-1],[0,-1],[-1,3],[12,7],[183,267],[-2,4],[4,7]]:[[-1,-1]];
    // Same cells as scripts/north/verify.mjs. KWR1 covers four
    // worker chunks. The third field is the original surface code.
    if (process.argv.includes('--all')) tiles.push([48,-167,1],[48,-261,2],[-20,-87,3],[-42,-48,1]);
    for(const [x,z,bed] of tiles) {
      const inspect=process.argv.includes('--visit');
      const packet=await buildRegion(x,z,folder,inspect);
      if (bed) {
        if (inspect) for(const path of ['public/north/cart-roads.bin','public/app-ext/north-cart-traces.js',
          'public/app-ext/north-cart-grids.js','public/app-ext/north-cart-book.js'])
          assert.ok(packet.inputs.includes(path),path);
        execFileSync(bin,[join(folder,x+'_'+z+'.kwr'),String(x),String(z),String(bed)],{stdio:'inherit'});
        continue;
      }
      if (inspect) for(const path of ['public/traffic-ext/hd-roads.js','public/data/hd/index.json',
        'public/data/hd-guides/index.json','public/data/paint/index.json','tools/pc/world/road-surface.mjs',
        'src/region-roofs.js','src/streamer.js','src/chunk-worker.js'])
        assert.ok(packet.inputs.includes(path),path);
      if (inspect && x===-1 && z===-1)
        assert.ok(packet.inputs.includes('public/data/seoul-district-boundaries.json'));
      if (x===-1 && (z===3 || z===-1) || x===0 && z===-1 || x===4 && z===7) {
        if (inspect) for (const path of ['public/structs/road-structs.js','public/structs/road-paint.js',
          'public/structs/station-paint.js','public/traffic-ext/street-lines.js'])
          assert.ok(packet.inputs.includes(path),path);
        await checkJunction(readFileSync(join(folder,x+'_'+z+'.kwr')),x,z);
      }
      execFileSync(bin,[join(folder,x+'_'+z+'.kwr'),String(x),String(z)],{stdio:'inherit'});
    }
  } finally { rmSync(folder,{recursive:true,force:true}); }
}
