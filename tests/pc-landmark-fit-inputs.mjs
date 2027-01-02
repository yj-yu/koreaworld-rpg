// Sparse live-editor invalidation, independent of a native build or saves.
import assert from 'node:assert/strict';
import { mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import { join,dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { Worker,isMainThread,parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { liveArt } from '../tools/pc/sync.mjs';
import { landmarkFitInputs } from '../tools/pc/world/landmark-fit-inputs.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
if (!isMainThread) {
  const {locations}=await import('../tools/pc/world/landmarks.mjs');
  const {landmarkFits}=await import('../tools/pc/world/landmark-fit.mjs');
  const {recipe}=await import('../tools/pc/world/build-inputs.mjs');
  await landmarkFits(locations,id=>readFileSync(join(root,'public',id+'.glb')));
  parentPort.postMessage(recipe());
} else {
  const folder=mkdtempSync(join(tmpdir(),'fitted-hero-'));
  const put=(path,data)=>{
    const file=join(folder,path);
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,JSON.stringify(data));
  };
  try {
    // Keep the test house at its original metre coordinates. Use an
    // ordinary projection so Seoul's three live outdoor yards do not
    // collapse onto the synthetic house and mask its dependency changes.
    const {terrain:{template},origin:{kx,kz}}=JSON.parse(readFileSync(join(root,'public/chunks/manifest.json')));
    const id='fixture',origin={kx,kz,lat:38,lon:127};
    const model=(east,fitProps)=>put('public/data/landmarks-meta.json',{
      meta:[{inline:true,glb:'models/fixture.glb',id,lat:origin.lat-200/kz,lon:origin.lon+east/kx,r:50,fitProps}],skyline:[]});
    put('public/data/world-static.json',{heroLandmarks:[],landmarkDemY:{[id]:3}});
    put('public/chunks/manifest.json',{origin,chunks:{},terrain:{template,tiles:['0,0','-1,0','10,0']}});
    model(50,false);
    const idle=liveArt(folder);
    put('public/chunks/height_-1_0.bin','not in use');
    assert.equal(liveArt(folder),idle);
    model(50,true);
    for(const path of ['public/chunks/height_-1_0.bin','public/chunks/height_0_0.bin',
      'public/props/landmark-ground.js','public/data/korea-overview.bin','public/korea/lc_-1_0.bin']) {
      const before=liveArt(folder);
      put(path,'change');
      assert.notEqual(liveArt(folder),before,path);
    }
    const before=liveArt(folder);
    put('public/chunks/height_10_0.bin','distant');
    put('public/korea/r_11_16.bin','distant');
    assert.equal(liveArt(folder),before);
    model(16200,true);
    const moved=liveArt(folder);
    put('public/chunks/height_-1_0.bin','previous owner');
    assert.equal(liveArt(folder),moved);
    put('public/korea/r_1_0.bin','new owner');
    assert.notEqual(liveArt(folder),moved);
    rmSync(join(folder,'public/korea/r_1_0.bin'));
    assert.equal(liveArt(folder),moved);
  } finally {rmSync(folder,{recursive:true,force:true});}
  if(process.argv.includes('--country')) {
    const inputs=new Set(landmarkFitInputs(root));
    const tracked=await new Promise((resolve,reject)=>{
      const worker=new Worker(new URL(import.meta.url),{workerData:{capture:true}});
      worker.on('message',resolve).on('error',reject).on('exit',n=>reject(Error('Worker exited '+n)));
    });
    const grids=tracked.filter(f=>/^public\/(?:chunks\/height_|korea\/(?!m_)|data\/lm-coll\/)/.test(f));
    assert(grids.some(f=>f.includes('/height_')) && grids.some(f=>f.includes('/lc_')));
    for(const grid of grids) assert(inputs.has(grid),grid);
    console.log('Checked original terrain and outlines',grids.length);
  }
  console.log('[PASS] Live art tracks fitted terrain, neighbours, moves and missing inputs');
}
