// Rebuild the existing Toegye-ro to Seoul Station park and the Manri-dong end.
// node scripts/gen-seoullo.mjs --write (or --check to compare without writing)
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { parseGlbBuffer, buildGlbBuffer, watermarkGlbBuffer, passesLayer2Threshold } from './lib/glb-watermark.mjs';
import { heightAt } from './bake-props.mjs';

const stages=['seoullo-7017','mallidong-plaza'];
const read=file=>readFileSync(resolve('public',file));
const parse=file=>JSON.parse(read(file));
const westName='만리동광장';

function pack(file,key){
  const {json,bin}=parseGlbBuffer(readFileSync(file));
  const model=json.meshes.flatMap(m=>m.primitives);
  const triangles=model.reduce((v,m)=>v+json.accessors[m.indices].count/3,0);
  const mat=name=>json.materials.find(m=>m.name===name);
  const plants=mat('Botanical_Foliage'), lamps=mat('Promenade_glow'), glass=mat('Glass_Rail');
  assert.ok(plants && glass && lamps?.emissiveTexture && lamps.pbrMetallicRoughness?.baseColorTexture);
  plants.emissiveFactor=[.048,.064,.12];
  // Cutout foliage must write depth so the glazing remains visible in front.
  Object.assign(plants,{alphaMode:'MASK',alphaCutoff:.4,doubleSided:true});
  Object.assign(glass,{alphaMode:'BLEND',doubleSided:true});
  lamps.extras={...lamps.extras, receiveShadow:true};
  const glb=watermarkGlbBuffer(buildGlbBuffer(json,bin),key);
  console.log(key,{triangles,draws:model.length,bytes:glb.buffer.length,score:glb.zScore});
  assert.ok(glb.mode==='layer1+layer2'&&passesLayer2Threshold(glb.geomBits,glb.matchRate,glb.zScore));
  assert.ok(model.length<=6 && triangles<=60000 && glb.buffer.length<1536*1024);
  return glb.buffer;
}

// The first two vertices of each span are the two kerbs. A triangulated
// turn keeps these on its first face. Store only the cross-section indices.
export function walkSections(points, plat, x, z) {
  return points.map(([px,,pz])=>{
    const i=plat.findIndex(({pts:[a,b]})=>Math.hypot(
      x+(a[0]+b[0])/2-px,z+(a[1]+b[1])/2-pz)<.003);
    assert.ok(i>=0,'missing promenade section at '+[px,pz]);
    return i;
  });
}

export function bake(folder,write=false){
  const next=new Map(), o=parse('chunks/manifest.json').origin;
  const file='data/landmarks-meta.json', world='data/world-static.json', lang='i18n/en.json';
  const meta=parse(file), data=parse(world);
  const encode=d=>Buffer.from(JSON.stringify(d,(_,v)=>Object.is(v,-0)?'_neg_0_':v,d===data?2:0)
    .replaceAll('"_neg_0_"','-0')+(d===data?'\n':''));
  assert.ok(encode(meta).equals(read(file)) && encode(data).equals(read(world)),'review current JSON packing');
  const reg=data.heroLandmarks.filter(a=>a.id===stages[0]);
  assert.equal(reg.length,1);
  for(const id of stages){
    const sk=id===stages[0], prefix=join(folder,id), path='models/heroes/'+id+'.glb';
    const {anchor:[x,z,y],meta:{coll,plat},pots,lamps,routes}=JSON.parse(readFileSync(prefix+'.json'));
    assert.ok(Math.abs(heightAt(x,z)-y)<.002,'rebase on changed ground at '+id);
    const old=meta.meta.filter(m=>m.id===id||m.glb===path||!sk&&m.name===westName);
    assert.ok(old.length===1 && old[0].id===id && old[0].glb===path || !sk && !old.length);
    const record=old[0]||{id,inline:true,name:westName,gu:'중구',
      lat:+(o.lat-z/o.kz).toFixed(11),lon:+(o.lon+x/o.kx).toFixed(11),h:21,glb:path};
    const ref=sk?reg[0]:record;
    assert.ok(Math.hypot((ref.lon-o.lon)*o.kx-x,(o.lat-ref.lat)*o.kz-z)<.001);
    data.landmarkDemY[id]=y;
    Object.assign(record,{
      r:sk?358:158,far:false,near:sk?1200:940,pre:160,ev:500,
      approxDims:true,approxFacade:true,ry:0,emissiveNight:1.42,coll,plat,
    });
    record.stroll=walkSections(sk?routes.Toegye.slice(3,-1):routes.Malli.slice(1,-3),plat,x,z);
    if(!old.length)meta.meta.push(record);
    console.log(id,{pots,lamps,solids:coll.length,platforms:plat.length});
    next.set(path,pack(prefix+'.glb',path));
  }
  next.set(file,encode(meta));
  next.set(world,encode(data));
  const original=read(lang).toString();
  const updated=JSON.parse(original)[westName]?original:
    original.replace(/\n}(\n?)$/,',\n  "'+westName+'": "Mallidong Plaza"\n}$1');
  assert.equal(JSON.parse(updated)[westName],'Mallidong Plaza');
  next.set(lang,Buffer.from(updated));
  const changed=[...next].filter(([k,v])=>!existsSync(resolve('public',k))||!v.equals(read(k)));
  if(!write) assert.deepEqual(changed.map(([name])=>name),[],'outdated sky garden');
  for(const [k] of changed){
    const p=resolve('public',k);
    assert.equal(realpathSync(dirname(p)),dirname(p));
    if(existsSync(p)){
      const s=lstatSync(p);
      assert.ok(s.isFile() && s.nlink===1 && realpathSync(p)===p);
    }
  }
  for(const [k,v] of changed)writeFileSync(resolve('public',k),v);
  console.log('Seoullo', changed.length?'updated':'current');
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const flag=process.argv[2];
  assert.ok(flag==='--write'||flag==='--check');
  const folder=mkdtempSync(join(tmpdir(),'seoullo-'));
  try{
    execFileSync('blender',['-b','--factory-startup','-t','1','--python-exit-code','1',
      '-P','scripts/blender/gen_hero_seoullo7017.py','--',folder],
      {stdio:'inherit',env:{...process.env,OPENBLAS_NUM_THREADS:'1',PYTHONHASHSEED:'1'}});
    bake(folder,flag==='--write');
  }finally{
    rmSync(folder,{recursive:true,force:true});
  }
}
