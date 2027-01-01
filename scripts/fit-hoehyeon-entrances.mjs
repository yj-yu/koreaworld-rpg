// The two roof outlines in front of the post office belong to the underground
// shopping centre. Retain their chunk indices and all neighbouring records.
// Reapply after a source map rebuild with --write, or validate with --check.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, lstatSync, realpathSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk, encodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import { propHostTest } from './lib/carriageway-buildings.mjs';

export const layout = JSON.parse(readFileSync(new URL('blender/hoehyeon.json', import.meta.url)));
const { id, entrances, origin:[X, Z, Y] } = layout;
const root = fileURLToPath(new URL('../', import.meta.url));
const file = path => resolve(root,'public',path);
const read = path => readFileSync(file(path));
const sha = b => createHash('sha256').update(b).digest('hex');
const round = n => +n.toFixed(4);
const glb = 'models/heroes/'+id+'.glb';

// Coordinates in the canopy frame. d starts at the leading roof edge,
// increasing towards the covered end. u is right on approach.
export function point(e, u, d) {
  const angle = Math.atan2(...e.front), c = Math.cos(angle), s = Math.sin(angle);
  const v = e.length / 2 - d;
  return [e.center[0]+c*u+s*v, e.center[1]-s*u+c*v];
}

export function underCanopy(x, z, pad = 0) {
  return entrances.some(e=>{
    const angle = Math.atan2(...e.front), c = Math.cos(angle), s = Math.sin(angle);
    const u = x-e.center[0], v = z-e.center[1];
    return Math.abs(u*c-v*s)<e.width/2+pad && Math.abs(u*s+v*c)<e.length/2+pad;
  });
}

export function entranceChunk(raw) {
  const { tx, tz, buildings, roads } = decodeChunk(raw);
  assert.ok(tx===0 && tz===1);
  const encode = () => Buffer.from(encodeChunk(tx,tz,buildings,roads));
  for (const e of entrances) {
    const b = buildings[e.index];
    assert.deepEqual([b.h,b.k,b.hEst,b.flags,b.pts.length],[7,2,1,e.oldFlags,8]);
    b.pts.set(e.oldPoints);
  }
  const before = encode();
  // Identical corners are the worker's standard hideBuildings marker.
  for (const e of entrances) {
    const p = buildings[e.index].pts;
    for (let j=0; j<p.length; j++) p[j] = e.center[j % 2];
  }
  const after = encode();
  assert.ok(raw.equals(before) || raw.equals(after), 'Recheck the two Hoehyeon outlines');
  return { before, after };
}

// Cut a notch for the short entrance landing. The void behind the
// handrails is a depth cue, never a hole in the world's terrain.
function barrier(e) {
  const w = e.width/2 - e.overhang, a = w - e.post;
  const near = .88, stop = 1.76, end = e.length - .2;
  const ring = [[-w,near],[-a,near],[-a,stop],[a,stop],[a,near],[w,near],[w,end],[-w,end]];
  return { pts:ring.map(([u,d])=>{
    const [x,z]=point(e,u,d);
    return [round(x-X),round(z-Z)];
  }), h:round(e.height+e.landing-Y) };
}

function fit(write) {
  const edits = new Map();
  function set(path, data) {
    const b = Buffer.from(data);
    if (!read(path).equals(b)) edits.set(path,b);
  }
  function edit(path, apply) {
    const source=read(path).toString(), doc=JSON.parse(source);
    const emit=()=>JSON.stringify(doc,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v,
      source.startsWith('{\n')?2:0).replaceAll('"__NEG_ZERO__"','-0')+(source.endsWith('\n')?'\n':'');
    assert.equal(source===emit(),true,'Review formatting of '+path);
    apply(doc);
    set(path,emit());
  }

  assert.ok(lstatSync(file(glb)).isFile(), 'Build the two canopies first');
  const manifest = JSON.parse(read('chunks/manifest.json')), item=manifest.chunks['0,1'];
  const {lat,lon,kx,kz} = manifest.origin;
  assert.equal(item.file,'c_0_1.bin');
  const key='chunks/'+item.file, raw=read(key);
  const { before, after }=entranceChunk(raw), { buildings }=decodeChunk(before);
  assert.equal(raw.length, item.bytes);
  assert.equal(before.length,after.length);
  assert.equal(buildings.length,item.b);
  assert.ok(Math.abs(Y-heightAt(X,Z))<.001);
  const skyline=decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer);
  const attached=propHostTest(root,manifest.origin);
  const signs=JSON.parse(read('chunks/'+item.sFile));
  for (const e of entrances) {
    const [x,z]=e.center;
    assert.ok(!attached(buildings[e.index].pts),'Check a newly placed community prop at '+e.index);
    assert.ok(!skyline.some(p=>Math.hypot(p.cx-x,p.cz-z)<6),'Unexpected skyline at '+e.index);
    assert.ok(!signs.some(([u,v])=>Math.hypot(u-x,v-z)<e.length/2+16),'Review nearby signs at '+e.index);
  }
  set(key,after);
  const arch='data/arch-inst/0_1.bin', inst=read(arch);
  assert.equal(inst.toString('ascii',0,4),'ARCH');
  assert.equal(inst.readUInt16LE(14),buildings.length);
  assert.equal(inst.toString('hex',16,48),sha(raw));
  for (let i=48;i<inst.length;i+=28)
    assert.ok(!entrances.some(e=>e.index===inst.readUInt16LE(i+26)),'New archetype at Hoehyeon');
  inst.write(sha(after),16,'hex');
  set(arch,inst);
  edit('data/arch-map/index.json',doc=>{
    const ref=doc.chunks[item.file];
    assert.equal(ref.chunkSha256,sha(raw));
    ref.chunkSha256=sha(after);
  });

  // Only the two generated villa doorways depend on these rings. A full
  // street prop regeneration also omits them because there is no house.
  const files=JSON.parse(read('data/rooftop-props-meta.json')).files;
  assert.equal(files[17],'villa-stair-entry');
  for (const p of ['chunks/bake.json','chunks/bake_0_0.json']) {
    let text=read(p).toString();
    for (const e of entrances) {
      const exact=JSON.stringify(e.oldPorch)+',';
      const i=text.indexOf(exact);
      if (i<0) continue;
      assert.ok(raw.equals(before) && text.indexOf(exact,i+1)===-1,'Unexpected porch at '+e.index);
      text=text.slice(0,i)+text.slice(i+exact.length);
    }
    // Reject shifted porches and other objects here. Moving a neighbour
    // must always be a separate, explicit decision.
    for (const [,x,,z] of JSON.parse(text)) {
      if (Math.abs(x-X)<30 && Math.abs(z-Z)<30)
        assert.ok(!underCanopy(x,z,.15),'Check a new prop at '+[x,z]);
    }
    set(p,text);
  }
  const name='회현지하쇼핑센터 1번, 2번 출입구', english='Hoehyeon Underground Shopping Center, entrances 1 and 2';
  const coll = entrances.map(barrier);
  const site={id,name,gu:'중구',inline:true,lat:+(lat-Z/kz).toFixed(11),lon:+(lon+X/kx).toFixed(11),
    ry:0,h:Math.max(...coll.map(c=>c.h)),r:25,far:false,near:405,pre:130,ev:230,
    approxDims:true,approxFacade:true,walkableRoof:true,emissiveNight:1.35,glb,coll};
  edit('data/landmarks-meta.json',db=>{
    const matches=db.meta.filter(m=>m.id===id||m.glb===glb||m.name===name);
    assert.ok(!matches.length||matches.length===1 && matches[0].id===id && matches[0].glb===glb);
    if (matches.length) Object.assign(matches[0],site);
    else db.meta.push(site);
  });
  edit('data/world-static.json',db=>{
    assert.ok(!db.heroLandmarks.some(m=>m.id===id||m.name===name));
    db.landmarkDemY[id]=Y;
  });
  const dict='i18n/en.json', text=read(dict).toString();
  const en=JSON.parse(text)[name]?text:text.replace(/\n}(\n?)$/,',\n  '+JSON.stringify(name)+': '+JSON.stringify(english)+'\n}$1');
  assert.equal(JSON.parse(en)[name],english);
  set(dict,en);

  if (write) {
    for (const p of edits.keys()) {
      const path=file(p), stat=lstatSync(path);
      assert.ok(stat.isFile()&&stat.nlink===1&&realpathSync(path)===path,'Need private copy of '+p);
    }
    for (const [p,b] of edits) writeFileSync(file(p),b);
  } else assert.deepEqual([...edits.keys()],[],'Run node scripts/fit-hoehyeon-entrances.mjs --write');
  console.log('Hoehyeon underground entrances', {files:edits.size});
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) fit(process.argv.includes('--write'));
