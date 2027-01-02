// Synthetic input by default. --islands PACK also compares real game
// placements, surface samples and original streamed map in both orders.
import assert from 'node:assert/strict';
import { mkdtempSync,mkdirSync,realpathSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { mapAddress,mapFolder,mapIndex,installSurvey,digest,elevation,catalogue,
  imageData,tileKey,validTemplate } from '../tools/pc/world/map-tiles.mjs';
import { localAsset,openMap } from '../tools/pc/world/terrain.mjs';

const root=mkdtempSync(join(realpathSync(tmpdir()),'koop-survey-'));
const previous=[globalThis.fetch,globalThis.OffscreenCanvas,globalThis.createImageBitmap];
const unchanged=()=>assert.deepEqual([globalThis.fetch,globalThis.OffscreenCanvas,globalThis.createImageBitmap],previous);
const template=catalogue+'/20990101_040000_pt/{z}/{x}/{y}.pbf';
const [x,y]=[14193,6363],key=tileKey(x,y),vector=mapAddress(template,x,y),dem=elevation+'14/'+x+'/'+y+'.png';
try {
  for (const bad of ['.','hi/../there','a.b','../other','A path','',null]) assert.throws(()=>mapFolder(bad));
  for (const bad of [template+'?x',template.replace('org/','org.invalid/'),template.replace('{y}','../{y}')])
    assert(!validTemplate(bad));
  assert.throws(()=>tileKey(-1,8));
  assert.throws(()=>tileKey(16384,0));
  const folder=mapFolder('test',root);
  mkdirSync(folder);
  const png=new PNG({width:256,height:256});
  for(let i=0;i<png.data.length;i+=4)png.data.set([128,21,128,255],i);
  const bytes=PNG.sync.write(png),mvt=Buffer.from([26,0]);
  const forged=Buffer.from(bytes);
  forged.writeUInt32BE(257,16);
  assert.throws(()=>imageData(forged));
  writeFileSync(join(folder,key+'.png'),bytes);
  writeFileSync(join(folder,key+'.pbf'),mvt);
  const row=[x,y,digest(bytes),digest(mvt)];
  const index={schema:1,catalogue,elevation,template,tiles:[row,[x+1,y,null,null]]};
  const save=record=>writeFileSync(join(folder,'Index.json'),JSON.stringify(record));
  for (const bad of [{...index,tiles:[row,row]},{...index,tiles:[[x,y,'',null]]},
    {...index,schema:2},{...index,template:template.replace('https:','file:')}]) {
    save(bad);
    assert.throws(()=>mapIndex(folder));
    unchanged();
  }
  save(index);
  const survey=installSurvey('test',localAsset,root);
  try {
    assert.equal((await (await survey.lookup(catalogue)).json()).tiles[0],template);
    assert.deepEqual(Buffer.from(await (await survey.lookup(vector)).arrayBuffer()),mvt);
    const ctx=new OffscreenCanvas(256,256).getContext('2d');
    if (!previous[1]) assert.equal(new OffscreenCanvas(1024,64).getContext('2d'),null);
    ctx.drawImage(await createImageBitmap(await (await survey.lookup(dem)).blob()),0,0);
    assert.deepEqual(ctx.getImageData().data,png.data);
    for(const name of [mapAddress(template,x+1,y),mapAddress(template,x+2,y),
      vector+'.json',elevation+'../'+key+'.png',dem+'?nocache','https://example.org/'])
      assert.equal((await survey.lookup(name)).status,404);
    assert.deepEqual(survey.stats,{images:1,vectors:1,missing:1});
    survey.check();
    writeFileSync(join(folder,key+'.png'),mvt);
    await assert.rejects(survey.lookup(dem),/Changed PC map/);
    assert.throws(survey.check,/Changed PC map/);
  } finally { survey.restore(); }
  unchanged();
  console.log('[PASS] Offline survey index, file integrity, missing boundaries and restored image decoder');
} finally { rmSync(root,{recursive:true,force:true}); }

if (process.argv[2]==='--islands') {
  const {placements}=await import('../tools/pc/world/landmarks.mjs');
  const {surfaceAt}=await import('../tools/pc/surface.mjs');
  const name=process.argv[3];
  assert(name);
  async function sample(pack) {
    const map=await openMap(pack);
    try {
      const rows=[];
      for(const [x,z,id] of [[431,36,'ulleung-dokdo-lighthouse'],[-63,493,'seogwipo-marado-lighthouse']]) {
        const tile=await map.mesh(x,z),site=placements(x,z,tile).find(t=>t.id===id);
        assert(site && site.datum==='terrain');
        const [north,east,up]=site.location;
        const y=surfaceAt(tile)(1000*x+east/100,1000*z-north/100);
        assert(Number.isFinite(y));
        const chunk=await map.cell(x*2+Math.floor(east/50000),z*2+Math.floor(-north/50000));
        rows.push({id,north,east,up,ground:y,mesh:digest(tile.pos),raw:digest(new Uint8Array(chunk.buffer))});
      }
      if (pack) {
        map.survey.check();
        assert(map.survey.stats.images>0 && map.survey.stats.vectors>0);
        console.log('Local input counts',map.survey.stats);
      }
      return rows;
    } finally { map.restore(); unchanged(); }
  }
  const local=await sample(name),base=await sample(null);
  assert.deepEqual(await sample(name),local);
  const xy=({id,north,east})=>({id,north,east});
  for (let i=0;i<local.length;i++) {
    assert.deepEqual(xy(local[i]),xy(base[i]));
    assert.notEqual(local[i].mesh,base[i].mesh);
    assert.notEqual(local[i].raw,base[i].raw);
    console.log(local[i].id,'placement metres',base[i].up/100,local[i].up/100,'terrain',local[i].ground);
  }
  console.log('[PASS] Original landmark coordinates and deterministic offline ground and chunk replay');
}
