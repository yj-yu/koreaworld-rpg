// A missing local layer can be repaired while a PC map worker is alive.
// Reuse its actual file provider. Never remove or replace a checked-in map.
import assert from 'node:assert/strict';
import { openMap,manifest,localAsset } from '../tools/pc/world/terrain.mjs';
import { decodeTerrainTile } from '../src/chunk-decode.js';

import { Worker,isMainThread,parentPort } from 'node:worker_threads';
import { recipe } from '../tools/pc/world/build-inputs.mjs';

if (isMainThread) {
  await recovery();
  const worker=new Worker(new URL(import.meta.url),{workerData:{capture:true}});
  await new Promise((resolve,reject)=>{
    worker.once('error',reject);
    worker.once('exit',code=>code?reject(Error('Dependency check failed '+code)):resolve());
  });
} else {
  const kind='korea/sg_99991_99992.bin';
  assert.equal((await localAsset(kind)).status,404);
  assert.equal((await localAsset('korea/../not-a-map.bin')).status,404);
  assert.ok(recipe().includes('public/'+kind));
  assert.ok(!recipe().some(name=>name.includes('not-a-map')));
  console.log('[PASS] Missing ground file recorded as an atlas input');
  await seoulFringe();
  for (const name of [manifest.terrain.overview,manifest.terrain.template.replace('{tx}',-16).replace('{tz}',7)])
    assert.ok(recipe().includes('public/'+name),'Missing terrain dependency '+name);
  parentPort.close();
}

async function recovery() {
  const {lat,lon,kx,kz}=manifest.origin;
  let now=0;
  const clock=performance.now;
  performance.now=()=>now;
  const sourceFetch=globalThis.fetch;
  try {
    for (const [place,la,lo,kind,cover] of [
      ['Jagalchi',35.0955,129.027,'lc',3],
      ['Cheongseok and Wonbong',36.6145,127.5035,'sg',4],
    ]) {
      const x=Math.floor((lo-lon)*kx/1000),z=Math.floor((lat-la)*kz/1000);
      const file='korea/'+kind+'_'+Math.floor(x/16)+'_'+Math.floor(z/16)+'.bin';
      const cells=buf=>decodeTerrainTile(buf).cover.reduce((n,k)=>n+Number(k===cover),0);
      const clean=await openMap();
      const expected=await clean.ground(x,z);
      clean.restore();
      const map=await openMap(),fetch=globalThis.fetch;
      try {
        let calls=0;
        globalThis.fetch=async (name,...args)=>{
          if (name===file && ++calls===1) return new Response(null,{status:404});
          return fetch(name,...args);
        };
        const [a,b,adjacent]=await Promise.all([map.ground(x,z),map.ground(x,z),map.ground(x+1,z)]);
        assert.equal(a,b);
        assert.ok(adjacent && cells(a)<cells(expected),place+' must exercise fallback');
        assert.ok(map.korea.demMissed(x,z) && map.korea.demWait(x,z));
        assert.equal(await map.ground(x,z),a);
        assert.equal(calls,1);
        now+=3200;
        assert.ok(!map.korea.demWait(x,z));
        const one=map.ground(x+1,z);
        assert.equal(one,map.ground(x+1,z),'one shared retry');
        assert.notEqual(await one,adjacent,place+' neighbour still has a temporary tile');
        const restored=await map.ground(x,z);
        assert.deepEqual(restored,expected);
        assert.ok(!map.korea.demMissed(x,z));
        now+=60000;
        assert.equal(await map.ground(x,z),restored);
        assert.equal(calls,2);
        console.log('[PASS] PC local recovery',place,cells(a),'to',cells(restored),'cells,',calls,'file requests');
      } finally { map.restore(); }
    }
  } finally {
    globalThis.fetch=sourceFetch;
    performance.now=clock;
  }
}

// The web streamer has the Seoul overview before regional terrain loads.
// Just outside its last native tile a cold arrival must also blend the
// neighbouring edge, without first visiting the Seoul side.
async function seoulFringe() {
  const {readFileSync}=await import('node:fs');
  const {decodeTerrainOverview}=await import('../src/chunk-format.js');
  const {decodeSurfaceTile,sampleTri}=await import('../src/streamer.js');
  const {createKoreaStreamer}=await import('../src/korea-stream.js');
  const {surfaceAt}=await import('../tools/pc/surface.mjs');
  const raw=path=>Uint8Array.from(readFileSync(new URL('../public/'+path,import.meta.url))).buffer;
  const tiles=new Set(manifest.terrain.tiles);
  const map=await openMap();
  try {
    const web=createKoreaStreamer({scene:null,manifest,assetUrl:path=>path,
      seoulOv:decodeTerrainOverview(raw(manifest.terrain.overview)),
      seoulTile:(a,b)=>tiles.has(a+','+b) && decodeSurfaceTile(raw(
        manifest.terrain.template.replace('{tx}',a).replace('{tz}',b)))});
    await web.readyP;
    for (const [tx,tz,x,z] of [[-17,7,-16010,7560],[-18,7,-17507,7929]]) {
      assert.ok(!tiles.has(tx+','+tz));
      const expected=decodeTerrainTile(await web.buildTerrain(tx,tz),1);
      const {heights,n,x0,z0,cell,cover}=expected;
      const y=sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
      const actual=surfaceAt(await map.mesh(tx,tz))(x,z);
      assert.ok(Math.abs(y-actual)<.01,'ground at '+[x,z]+': web '+y+', PC '+actual);
      const native=decodeTerrainTile(await map.ground(tx,tz),1);
      assert.deepEqual(native.heights,heights);
      assert.deepEqual(native.cover,cover);
      console.log('[PASS] Seoul fringe terrain',tx,tz,y,actual);
    }
  } finally { map.restore(); }
}
