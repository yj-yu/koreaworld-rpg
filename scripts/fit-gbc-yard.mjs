// Reversible block fit. Keep indices and record lengths, including the original
// archive assignments and the two small structures outside the enclosure.
// The Blender mesh can be built before or after this command.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk, encodeChunk, decodeHLOD, encodeHLOD,
  decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { updateArchStorefrontCoverage } from './lib/arch-storefronts.mjs';
import { propHostTest } from './lib/carriageway-buildings.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));
const file = path => root+'public/'+path;
const read = path => readFileSync(file(path));
const hash = b => createHash('sha256').update(b).digest('hex');
const id = 'samseong-gbc', glb = 'models/heroes/'+id+'.glb';
const name = '삼성동 GBC 공사 현장', english = 'Samseong-dong GBC construction site';
export const survey = JSON.parse(readFileSync(new URL('blender/station_gbc_survey.json',import.meta.url)));
const angle = .408, c = Math.cos(angle), s = Math.sin(angle);
export const X = 7308+c*337-s*237, Z = 6353-s*337-c*237, floorY = 2;
export const local = (x,z) => [c*(x-X)-s*(z-Z),s*(x-X)+c*(z-Z)];

// Each changed sample stays over 14 m behind the fence. A 10 m grid cell
// projects to 10*(cos(.408)+sin(.408)) = 13.15 m along either local axis.
// Both copies of a sample at the 1 km seam use the same row.
// paint-yards-seoul.mjs lays bare soil (12) in the excavation, but not at these three points beside small structures.
const SOIL = 12, unpainted = new Set(['7550,5910','7480,5930','7440,5990']);
export function yardTile(input) {
  const t = decodeTerrainTile(input), {tx,tz,n,cell,x0,z0} = t;
  assert.ok(tx===7 && (tz===5 || tz===6) && n===105 && cell===10);
  const grass = new Set(survey.grass.map(p=>p.toString()));
  const before = { ...t, heights:t.heights.slice(), cover:t.cover.slice() };
  const after = { ...t, heights:t.heights.slice(), cover:t.cover.slice() };
  for (const [z,x,heights] of survey.heights) {
    const j = (z-z0)/cell;
    if (j<0 || j>=n) continue;
    heights.forEach((height,k)=>{
      const a = x+k*cell, [u,v] = local(a,z);
      assert.ok(Math.abs(u)<110 && Math.abs(v)<127 && height>100 && height<230);
      const i = j*n+(a-x0)/cell;
      before.heights[i] = height/10;
      before.cover[i] = grass.has([a,z].toString()) ? 2 : 0;
      after.heights[i] = floorY;
      after.cover[i] = unpainted.has([a,z].toString()) ? 0 : SOIL;
    });
  }
  const out = [before,after].map(row=>Buffer.from(encodeTerrainTile(row)));
  assert.ok(out.some(b=>b.equals(input)),'Review updated survey or mixed terrain at GBC');
  return {before:out[0],after:out[1]};
}

// Same point collapse as hide-buildings.mjs. Keeping the previous
// rings allows a dry run or a full restore without rewriting neighbours.
export function yardChunk(input) {
  const {tx,tz,buildings,roads} = decodeChunk(input);
  const rows = survey.rings[tx+'_'+tz];
  const encode = () => Buffer.from(encodeChunk(tx,tz,buildings,roads));
  const targets = [];
  for (const [i,height,kind,est,flags,coords] of rows) {
    const b = buildings[i];
    assert.deepEqual([Math.round(b.h*10),b.k,b.hEst,b.flags,b.pts.length],
      [height,kind,est,flags,coords.length]);
    const p = coords.map((v,j)=>500*(j%2 ? tz : tx)+v/10);
    b.pts.set(p);
    targets.push(b.pts);
  }
  const before = encode();
  for (const p of targets) {
    let x=0, z=0;
    for (let i=0;i<p.length;i+=2) { x+=p[i]; z+=p[i+1]; }
    for (let i=0;i<p.length;i+=2) { p[i]=x*2/p.length; p[i+1]=z*2/p.length; }
  }
  const after = encode();
  assert.ok(input.equals(before) || input.equals(after),'Review changed GBC footprint');
  return {before,after};
}

function fit(restore,write) {
  const updates = new Map();
  const set = (key,b) => {
    const bytes = Buffer.from(b);
    if (!bytes.equals(read(key))) updates.set(key,bytes);
  };
  function edit(key,fn) {
    const path = key+'.json', raw = read(path).toString(), data = JSON.parse(raw);
    const emit = () => JSON.stringify(data,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v,
      raw.startsWith('{\n')?2:0).replaceAll('"__NEG_ZERO__"','-0')+(raw.endsWith('\n')?'\n':'');
    assert.ok(raw===emit(),'Preserve formatting of '+path);
    fn(data);
    set(path,emit());
  }
  const manifest = JSON.parse(read('chunks/manifest.json'));
  const {lat,lon,kx,kz} = manifest.origin;
  const parcel = survey.parcel.map(([a,b])=>[(b-lon)*kx,(lat-a)*kz]);
  const attached = propHostTest(root,manifest.origin);
  // These four sign files cover the site plus its neighbouring streets.
  // Check each archived building before releasing its footprint. A new
  // nearby sign requires a fresh survey instead of silently deleting it.
  const signs = Object.keys(survey.rings).flatMap(key=>{
    const {sFile} = manifest.chunks[key.replace('_',',')];
    return sFile ? JSON.parse(read('chunks/'+sFile)) : [];
  });
  const changes = [];
  const states = new Set();
  const choose = (input,{before,after})=>{
    states.add(input.equals(after));
    return restore ? before : after;
  };
  for (const tz of [5,6]) {
    const path = 'chunks/height_7_'+tz+'.bin', raw = read(path);
    set(path,choose(raw,yardTile(raw)));
  }
  edit('data/arch-map/index',({chunks})=>{
    for (const [key,rows] of Object.entries(survey.rings)) {
      const meta = manifest.chunks[key.replace('_',',')];
      const path = 'chunks/'+meta.file, raw = read(path);
      const versions = yardChunk(raw), out = choose(raw,versions);
      const { buildings } = decodeChunk(versions.before);
      const ref = chunks[meta.file];
      assert.equal(ref.chunkSha256,hash(raw));
      assert.equal(ref.count,buildings.length);
      assert.equal(raw.length,meta.bytes);
      const arch = 'data/arch-inst/'+key+'.bin', source = read(arch);
      assert.equal(source.toString('ascii',0,4),'ARCH');
      assert.equal(source.toString('hex',16,48),ref.chunkSha256);
      assert.equal(source.readUInt16LE(14),buildings.length);
      assert.equal(source.length,48+28*source.readUInt16LE(12));
      const records = new Map();
      for (let i=48;i<source.length;i+=28) records.set(source.readUInt16LE(i+26),source.subarray(i,i+28));
      assert.equal(records.size,source.readUInt16LE(12));
      for (const archived of rows) {
        const index=archived[0], instance=archived[6];
        const {pts:p} = buildings[index];
        assert.ok(!attached(p),'New community prop at '+key+'/'+index);
        for (let i=0;i<p.length;i+=2) {
          const x=p[i],z=p[i+1];
          assert.ok(parcel.every(([a,b],k)=>{
            const [d,e]=parcel[(k+1)%parcel.length];
            return (x-a)*(e-b)-(z-b)*(d-a)>14*Math.hypot(d-a,e-b);
          }),'Outside the verified interior of the GBC parcel');
          const dx=p[(i+2)%p.length]-x, dz=p[(i+3)%p.length]-z;
          for (const [u,v] of signs) {
            const t=Math.max(0,Math.min(1,((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz||1)));
            assert.ok(Math.hypot(u-x-t*dx,v-z-t*dz)>16,'Review sign near '+key+'/'+index);
          }
        }
        const rec = records.get(index);
        if (!instance) { assert.ok(!rec); continue; }
        const row=Buffer.alloc(28), kind=instance[6];
        for (let j=0;j<6;j++) row.writeFloatLE(instance[j],j*4);
        row.writeUInt16LE(kind,24);
        row.writeUInt16LE(index,26);
        assert.ok(raw.equals(versions.before) ? rec && row.equals(rec) : !rec,'Review revised instance '+key+'/'+index);
        if (restore) records.set(index,row); else records.delete(index);
        if (!out.equals(raw)) changes.push(kind);
      }
      const head = Buffer.from(source.subarray(0,48));
      ref.chunkSha256 = hash(out);
      head.write(ref.chunkSha256,16,'hex');
      head.writeUInt16LE(records.size,12);
      set(path,out);
      set(arch,Buffer.concat([head,...[...records.keys()].sort((a,b)=>a-b).map(i=>records.get(i))]));
    }
  });
  assert.equal(states.size,1,'Mixed map versions. Check both terrain tiles and all four chunks.');
  if (changes.length) edit('data/building-archetypes',cat=>{
    const counts = new Map(cat.archetypes.map(a=>[a.id,a.activatedAdditional]));
    const d = restore ? 1 : -1;
    for (const kind of changes) if (kind>=21) counts.set(kind,counts.get(kind)+d);
    const {records,bytes,files} = cat.instanceData;
    updateArchStorefrontCoverage(cat,counts,{},records+d*changes.length,files,bytes+28*d*changes.length);
  });

  // Restore in the original draw order even if other districts changed.
  const hf = manifest.hlod.file, raw = read(hf);
  const blocks = decodeHLOD(Uint8Array.from(raw).buffer);
  const at = blocks.findIndex(b=>b.cx===survey.sky.cx && b.cz===survey.sky.cz);
  assert.equal(at===-1,states.has(true),'Review the old skyline block');
  if (at>=0) {
    assert.deepEqual(blocks[at],survey.sky);
    if (!restore) blocks.splice(at,1);
  } else if (restore) {
    const i = blocks.findIndex(b=>b.cx===survey.next[0] && b.cz===survey.next[1]);
    assert.ok(i>=0,'Review the changed skyline order');
    blocks.splice(i,0,survey.sky);
  }
  const sky = Buffer.from(encodeHLOD(blocks));
  set(hf,sky);
  edit('chunks/manifest',({hlod,stats})=>{
    assert.equal(hlod.bytes,raw.length);
    hlod.blocks=stats.hlodBlocks=blocks.length;
    hlod.bytes=stats.hlodBytes=sky.length;
  });

  edit('data/landmarks-meta',({meta})=>{
    const matches = meta.filter(m=>m.id===id || m.name===name || m.glb===glb);
    const [prev] = matches;
    assert.ok(!matches.length || matches.length===1 && prev.id===id && prev.glb===glb);
    if (restore) {
      if (prev) meta.splice(meta.indexOf(prev),1);
      return;
    }
    const h = +inspectGlb(read(glb)).max[1].toFixed(3);
    assert.ok(h>21 && h<50);
    const entry = {id,name,gu:'강남구',inline:true,lat:+(lat-Z/kz).toFixed(11),lon:+(lon+X/kx).toFixed(11),
      ry:angle,h,r:191,near:895,pre:190,ev:510,far:false,approxDims:true,approxFacade:true,glb,
      coll:[[-124,124,-141,141,24]]};
    if (prev) Object.assign(prev,entry); else meta.push(entry);
  });
  edit('data/world-static',({heroLandmarks,landmarkDemY})=>{
    assert.ok(!heroLandmarks.some(m=>m.id===id));
    if (restore) delete landmarkDemY[id]; else landmarkDemY[id]=floorY;
  });
  const language = 'i18n/en.json', src = read(language).toString();
  const pair = ',\n  '+JSON.stringify(name)+': '+JSON.stringify(english);
  const text = restore ? src.replace(pair,'') :
    JSON.parse(src)[name] ? src : src.replace(/\n}(\n?)$/,pair+'\n}$1');
  assert.equal(JSON.parse(text)[name],restore ? undefined : english);
  set(language,text);

  if (write) {
    for (const key of updates.keys()) {
      const path=file(key), st=lstatSync(path);
      assert.ok(realpathSync(path)===path && st.isFile() && st.nlink===1,'Make a private copy of '+key);
    }
    for (const [key,data] of updates) writeFileSync(file(key),data);
  } else assert.deepEqual([...updates.keys()],[],'Run fit-gbc-yard.mjs --write');
  console.log(id,{restore,updates:[...updates.keys()]});
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  fit(process.argv.includes('--restore'),process.argv.includes('--write'));
}
