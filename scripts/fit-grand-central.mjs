// Fit SG Tower, now Grand Central. Keep each legacy building index and
// the size of each chunk. Restore is local even if other parcels change.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk, encodeChunk, decodeHLOD, encodeHLOD, BFLAG_GLASS, rnd } from '../src/chunk-format.js';
import { minAreaRect } from '../src/footprint-metrics.js';
import { GLASS } from '../src/worker-tables.js';
import { updateArchStorefrontCoverage } from './lib/arch-storefronts.mjs';
import { propHostTest } from './lib/carriageway-buildings.mjs';
import { decodeSurfaceTile, sampleTri } from '../src/streamer.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const file = path => root+'public/'+path;
const read = path => readFileSync(file(path));
const hash = b => createHash('sha256').update(b).digest('hex');
const id = 'grand-central', glb = 'models/heroes/'+id+'.glb';
const name = '그랜드센트럴', english = 'Grand Central';
export const survey = JSON.parse(readFileSync(new URL('blender/grand_central.json',import.meta.url)));
export const [X,Y,Z] = survey.anchor;
const c = Math.cos(survey.yaw), s = Math.sin(survey.yaw);
export const local = (x,z) => [c*(x-X)+s*(z-Z),-s*(x-X)+c*(z-Z)];
export const world = (u,v) => [X+c*u-s*v,Z+s*u+c*v];
const terrain = [0,1].map(z=>decodeSurfaceTile(Uint8Array.from(read('chunks/height_-1_'+z+'.bin')).buffer));
export function ground(x,z) {
  const t = terrain[z < 1000 ? 0 : 1];
  return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
}

// The 3 extra points on the wings keep the far-cull centres symmetric
// and split the inner walls exactly at both ends of the shopping gallery.
// Retire three repeat points from obsolete #174 in the same chunk.
export function parcel(input) {
  const {tx,tz,buildings,roads} = decodeChunk(input);
  const rows = survey.old[tx+'_'+tz];
  function encode() { return Buffer.from(encodeChunk(tx,tz,buildings,roads)); }
  for (const [i,h,k,hEst,flags,p] of rows) Object.assign(buildings[i], {
    h:h/10,k,hEst,flags,pts:Float32Array.from(p,(v,j)=>500*(j%2?tz:tx)+v/10)
  });
  const before = encode();
  for (const [i] of rows) {
    const b = buildings[i], next = tz===1 && survey.next[i];
    if (next) {
      Object.assign(b,{h:next.h,k:3,hEst:1,flags:i===185?0:BFLAG_GLASS,pts:Float32Array.from(next.p)});
    } else {
      const p=b.pts;
      let x=0, z=0;
      for (let j=0;j<p.length;j+=2) { x+=p[j]; z+=p[j+1]; }
      for (let j=0;j<p.length;j+=2) { p[j]=2*x/p.length; p[j+1]=2*z/p.length; }
      if (i===174) b.pts=p.slice(0,-6);
    }
  }
  const after = encode();
  assert.equal(before.length,after.length);
  assert.ok(input.equals(before)||input.equals(after),'Review changed Grand Central building in '+tx+','+tz);
  return {before,after};
}

// Same fit and glass palette as hlod-add-tall.mjs and recolor-hlod.mjs.
// Only these three blocks change. The existing binary order stays intact.
export function skyline(buildings) {
  const add = [196,249,253].map(i=>{
    const {pts:p,h,k,flags} = buildings[i];
    assert.ok((flags&BFLAG_GLASS) && h>100);
    let cx=0,cz=0;
    for (let j=0;j<p.length;j+=2) { cx+=p[j]; cz+=p[j+1]; }
    cx/=p.length/2; cz/=p.length/2;
    const {w,d,yaw} = minAreaRect(p);
    assert.ok(Math.min(w,d)>4 && Math.max(w,d)<120);
    const t = .93 + rnd(Math.round(cz*5),Math.round(cx*2))*.14;
    const tw = (rnd(Math.round(cx*17),Math.round(cz*19))-.5)*-.04;
    const [r,g,b] = GLASS[Math.floor(rnd(Math.round(cx*3),Math.round(cz*3))*GLASS.length)]
      .map((v,j)=>Math.round(Math.min(1,Math.max(0,v*t+(j-1)*tw))*.86*255));
    return {cx,cz,w,d,yaw,h,kind:k,r,g,b};
  });
  return decodeHLOD(encodeHLOD(add));
}

// Only consider the 14 known wall fixtures. Each sits at a surveyed
// pre-2020 edge midpoint with its mounting line parallel to that edge.
function checkHosts(buildings) {
  const files=JSON.parse(read('data/rooftop-props-meta.json')).files;
  for (const [i,edge,[slot,x,,z,a]] of survey.props) {
    assert.equal(files[slot],({5:'commercial-awning',17:'villa-stair-entry',18:'seoul-convenience-front'})[slot]);
    assert.ok(survey.old['-1_1'].some(r=>r[0]===i));
    const p=buildings[i].pts, j=edge*2, k=(j+2)%p.length;
    const dx=p[k]-p[j], dz=p[k+1]-p[j+1];
    const t=((x-p[j])*dx+(z-p[j+1])*dz)/(dx*dx+dz*dz);
    assert.ok(Math.abs(t-.5)<.015 && Math.hypot(x-p[j]-dx*t,z-p[j+1]-dz*t)<.075,'Review wall prop at '+i);
    assert.ok((Math.cos(a)*dx-Math.sin(a)*dz)/Math.hypot(dx,dz)<-.98);
  }
}

// Preserve unrelated rows, optional part tags and the original sort order
// used by bake-props.mjs (500 m chunks inside the 1 km runtime tile).
export function propRows(rows,fitted,restore) {
  const targets=new Set(survey.props.map(([, ,r])=>r.join()));
  assert.equal(targets.size,14);
  const seen=new Set();
  const out=rows.filter(r=>{
    if (r[1]<-395 || r[1]>-245 || r[3]<875 || r[3]>1000) return true;
    const key=r.join();
    if (!targets.has(key)) return true;
    assert.ok(!seen.has(key),'Duplicated Grand Central fixture '+key);
    seen.add(key);
    return false;
  });
  assert.equal(seen.size,fitted?0:targets.size,'Review changed Grand Central fixtures');
  if (restore) {
    const cmp = (a,b)=>Math.floor(a[1]/500)-Math.floor(b[1]/500) || Math.floor(a[3]/500)-Math.floor(b[3]/500)
      || a[0]-b[0] || a[1]-b[1] || a[3]-b[3] || a[2]-b[2] || a[4]-b[4];
    for (const [, ,row] of survey.props) {
      let lo=0,hi=out.length;
      while (lo<hi) { const m=(lo+hi)>>1; if (cmp(row,out[m])>0) lo=m+1; else hi=m; }
      out.splice(lo,0,row);
    }
  }
  return out;
}

export function propTile(rows) {
  return rows.filter(([,x,,z])=>Math.floor(x/1000)===-1 && Math.floor(z/1000)===0)
    .map(r=>typeof r.at(-1)==='string' ? r.slice(0,-1) : r);
}

export function fit(restore=false,write=false) {
  const updates=new Map();
  const set = (key,b) => {
    const data=Buffer.from(b);
    if (!data.equals(read(key))) updates.set(key,data);
  };
  function edit(key,fn) {
    const path=key+'.json', src=read(path).toString(), data=JSON.parse(src);
    const emit=()=>JSON.stringify(data,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v,
      src.startsWith('{\n')?2:0).replaceAll('"__NEG_ZERO__"','-0')+(src.endsWith('\n')?'\n':'');
    assert.ok(src===emit(),'Review formatting of '+path);
    fn(data);
    set(path,emit());
  }
  const manifest=JSON.parse(read('chunks/manifest.json')), {lat,lon,kx,kz}=manifest.origin;
  if (!restore) assert.ok(lstatSync(file(glb)).isFile(),'Build the Grand Central mesh first');
  const attached=propHostTest(root,manifest.origin), states=new Set(), changes=[];
  let sky, maxH;
  edit('data/arch-map/index',({chunks})=>{
    for (const [key,rows] of Object.entries(survey.old)) {
      const meta=manifest.chunks[key.replace('_',',')];
      const path='chunks/'+meta.file, raw=read(path), {before,after}=parcel(raw);
      const out=restore ? before : after;
      states.add(raw.equals(after));
      assert.equal(meta.bytes,raw.length);
      const {buildings}=decodeChunk(before);
      assert.equal(meta.b,buildings.length);
      if (key==='-1_1') {
        checkHosts(buildings);
        sky=skyline(decodeChunk(after).buildings);
        maxH=Math.round(Math.max(...decodeChunk(out).buildings.map(b=>b.h)));
      }
      const ref=chunks[meta.file], arch='data/arch-inst/'+key+'.bin', source=read(arch);
      assert.equal(ref.chunkSha256,hash(raw));
      assert.equal(ref.count,buildings.length);
      assert.equal(source.toString('ascii',0,4),'ARCH');
      assert.equal(source.toString('hex',16,48),ref.chunkSha256);
      assert.equal(source.readUInt16LE(14),buildings.length);
      assert.equal(source.length,48+28*source.readUInt16LE(12));
      const records=new Map();
      for (let j=48;j<source.length;j+=28) records.set(source.readUInt16LE(j+26),source.subarray(j,j+28));
      assert.equal(records.size,source.readUInt16LE(12));
      for (const [i,,,,,,instance] of rows) {
        assert.ok(!attached(buildings[i].pts),'Review community prop at '+key+'/'+i);
        if (!instance) { assert.ok(!records.has(i)); continue; }
        const row=Buffer.from(instance,'hex');
        assert.equal(row.readUInt16LE(26),i);
        assert.ok(raw.equals(before) ? records.get(i)?.equals(row) : !records.has(i));
        if (restore) records.set(i,row); else records.delete(i);
        if (!out.equals(raw)) changes.push(row.readUInt16LE(24));
      }
      const head=Buffer.from(source.subarray(0,48));
      ref.chunkSha256=hash(out);
      head.write(ref.chunkSha256,16,'hex');
      head.writeUInt16LE(records.size,12);
      set(path,out);
      set(arch,Buffer.concat([head,...[...records.keys()].sort((a,b)=>a-b).map(i=>records.get(i))]));
    }
  });
  assert.equal(states.size,1,'Mixed Grand Central parcel versions');
  const fitted=states.has(true);
  if (changes.length) edit('data/building-archetypes',cat=>{
    const counts=new Map(cat.archetypes.map(a=>[a.id,a.activatedAdditional]));
    const d=restore ? 1 : -1;
    for (const kind of changes) if (kind>=21) counts.set(kind,counts.get(kind)+d);
    const {records,bytes,files}=cat.instanceData;
    updateArchStorefrontCoverage(cat,counts,{},records+d*changes.length,files,bytes+28*d*changes.length);
  });

  const props='chunks/bake.json', tile='chunks/bake_-1_0.json';
  const rows=JSON.parse(read(props)), runtime=JSON.parse(read(tile));
  assert.deepEqual(propTile(rows),runtime,'Review pre-existing prop tile drift');
  const selected=propRows(rows,fitted,restore), small=propRows(runtime,fitted,restore);
  assert.deepEqual(propTile(selected),small);
  for (const [key,doc,out] of [[props,rows,selected],[tile,runtime,small]]) {
    assert.ok(JSON.stringify(doc)===read(key).toString(),'Review '+key+' formatting');
    set(key,JSON.stringify(out));
  }

  const hf=manifest.hlod.file, raw=read(hf), blocks=decodeHLOD(Uint8Array.from(raw).buffer);
  for (const item of sky) {
    const i=blocks.findIndex(b=>Math.hypot(b.cx-item.cx,b.cz-item.cz)<.6);
    assert.equal(i>=0,fitted,'Review skyline at '+item.cx+','+item.cz);
    if (i>=0) {
      assert.deepEqual(blocks[i],item);
      if (restore) blocks.splice(i,1);
    } else if (!restore) blocks.push(item);
  }
  const out=Buffer.from(encodeHLOD(blocks));
  set(hf,out);
  edit('chunks/manifest',({chunks,hlod,stats})=>{
    assert.equal(hlod.bytes,raw.length);
    chunks['-1,1'].maxH=maxH;
    hlod.blocks=stats.hlodBlocks=blocks.length;
    hlod.bytes=stats.hlodBytes=out.length;
    stats.initialBootBytes=stats.initial3x3Bytes+stats.initialTerrainBytes+out.length;
  });

  const dem=+ground(X,Z).toFixed(4);
  edit('data/landmarks-meta',({meta})=>{
    const matches=meta.filter(m=>m.id===id||m.name===name||m.glb===glb), [prev]=matches;
    assert.ok(!matches.length || matches.length===1 && prev.id===id && prev.glb===glb);
    if (restore) { if (prev) meta.splice(meta.indexOf(prev),1); return; }
    const entry={id,name,gu:'중구',inline:true,lat:+(lat-Z/kz).toFixed(11),lon:+(lon+X/kx).toFixed(11),
      ry:0,yOff:+(Y-dem).toFixed(4),h:124.38,r:68,near:960,pre:180,ev:480,far:false,
      approxDims:true,approxFacade:true,coll:[],emissiveNight:.82,glb};
    if (prev) Object.assign(prev,entry); else meta.push(entry);
  });
  edit('data/world-static',({heroLandmarks,landmarkDemY})=>{
    assert.ok(!heroLandmarks.some(m=>m.id===id||m.name===name));
    if (restore) delete landmarkDemY[id]; else landmarkDemY[id]=dem;
  });
  const language='i18n/en.json', src=read(language).toString();
  const pair=',\n  '+JSON.stringify(name)+': '+JSON.stringify(english);
  const text=restore ? src.replace(pair,'') :
    JSON.parse(src)[name] ? src : src.replace(/\n}(\n?)$/,pair+'\n}$1');
  assert.equal(JSON.parse(text)[name],restore?undefined:english);
  set(language,text);

  if (write) {
    for (const key of updates.keys()) {
      const path=file(key), st=lstatSync(path);
      assert.ok(realpathSync(path)===path && st.isFile() && st.nlink===1,'Need private copy of '+key);
    }
    for (const [key,data] of updates) writeFileSync(file(key),data);
  } else assert.deepEqual([...updates.keys()],[],'Run node scripts/fit-grand-central.mjs --write');
  return [...updates.keys()];
}

if (process.argv[1]===fileURLToPath(import.meta.url))
  console.log('Grand Central',fit(process.argv.includes('--restore'),process.argv.includes('--write')));
