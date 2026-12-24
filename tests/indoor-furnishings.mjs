// Local models, the production decoder and real room builders. Use a deferred
// transport to exercise arrivals in a known order without a DOM, GPU or network.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { parseGlbGeometries, loadGlbGeometries } from '../src/glb-lite.js';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { homeGeometry } from '../public/home/home.js';

const read = path => readFileSync(new URL('../public/'+path,import.meta.url));
const assets = {
  'cafe-bar': [400000,12000,['bar']],
  'cafe-floor': [500000,18000,['floor']],
  'shopfront': [350000,11000,['frame','glass']],
  'kitchen': [360000,13000,['kitchen']],
  'dining': [240000,8500,['bap','grill','pub','chicken']],
  'bakery-oven': [150000,5200,['left','right']],
  'home-cushion': [320000,13000,['cushion']],
  'home-duvet': [80000,3200,['duvet']],
  'home-dining': [40000,1600,['couple','family','chair']]
};
const model = id => 'zones/interior-'+id+'.glb';
const sheet = layout => 'textures/interior-'+layout+'-light.webp';
const packs = {}, originals = new Map();
function disposals(obj) {
  let count = 0;
  obj.addEventListener('dispose',()=>count++);
  return () => count;
}
const fingerprint = g => {
  const hash = createHash('sha256');
  for (const attr of [g.index,...Object.values(g.attributes)]) hash.update(attr.array);
  return hash.digest('hex');
};

let totalBytes=0, totalTris=0;
for (const [id,[bytes,limit,keys]] of Object.entries(assets)) {
  const file = read(model(id));
  assert.ok(file.length<=bytes,id+' source size');
  totalBytes+=file.length;
  const json=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  assert.equal(json.images?.length ?? 0,0,id+' unexpected image');
  assert.equal(json.textures?.length ?? 0,0,id+' unexpected material texture');
  assert.ok(json.buffers.every(b=>!b.uri),id+' external buffer');
  const parts=packs[id]=parseGlbGeometries(Uint8Array.from(file).buffer);
  for (const key of keys) assert.ok(parts[key],id+' missing '+key);
  let tris=0;
  for (const [key,g] of Object.entries(parts)) {
    const {position,normal,color,uv}=g.attributes;
    assert.ok(g.index?.array instanceof Uint16Array && g.index.count>0 && g.index.count%3===0,key);
    assert.ok(position.count>0 && position.count===normal.count && position.count===color.count,key);
    if (['duvet','cushion','frame'].includes(key)) assert.equal(uv?.count,position.count,key+' UVs');
    for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite),key);
    assert.ok(g.index.array.every(i=>i<position.count),key+' invalid triangle index');
    tris+=g.index.count/3;
    originals.set(g,{sha:fingerprint(g),disposed:disposals(g)});
  }
  assert.ok(tris<=limit,id+' decoded triangle budget');
  totalTris+=tris;
}
assert.ok(totalBytes<=2200000 && totalTris<=80000,'indoor model budget');
// Run on the production files, including the browser decoder deployed alongside
// them. Vertex data must survive the two transport codecs bit for bit. The
// triangle index codec can rotate a triangle but must not reverse its winding.
if (process.argv[2] === '--packed') {
  const baseURI=pathToFileURL(resolve(process.argv[3]||'dist','index.html')).href;
  const {fetch,document}=globalThis;
  let transfer=0;
  try {
    globalThis.document={baseURI};
    globalThis.fetch=async file=>{
      const raw=readFileSync(new URL(file,baseURI));
      transfer+=raw.length;
      return new Response(raw);
    };
    for (const [id,source] of Object.entries(packs)) {
      const decoded=await loadGlbGeometries(model(id));
      assert.deepEqual(Object.keys(decoded),Object.keys(source),id);
      for(const [part,g] of Object.entries(source)) {
        const other=decoded[part];
        assert.deepEqual(Object.keys(other.attributes),Object.keys(g.attributes),id);
        for (const [k,attr] of Object.entries(g.attributes)) {
          const a=other.attributes[k];
          assert.equal(a.itemSize,attr.itemSize);
          assert.equal(a.normalized,attr.normalized);
          assert.deepEqual(a.array,attr.array,id+' '+part+' '+k);
        }
        const a=g.index.array,b=other.index.array;
        assert.equal(a.length,b.length);
        for(let i=0;i<a.length;i+=3) {
          let ok=false;
          for (let j=0;j<3&&!ok;j++) ok=a[i]===b[i+j] && a[i+1]===b[i+(j+1)%3] && a[i+2]===b[i+(j+2)%3];
          assert.ok(ok,id+' '+part+' '+i);
        }
        other.dispose();
      }
    }
  } finally {
    globalThis.fetch=fetch;
    if (document === undefined) delete globalThis.document;
    else globalThis.document=document;
  }
  assert.ok(transfer<totalBytes*.35,'interior delivery regression '+transfer);
  console.log('Interior delivery',transfer,'of',totalBytes,'bytes');
}
for (const layout of ['cafe','bap','grill']) {
  const file=read(sheet(layout)), image=sharp(file);
  assert.ok(file.length<=240*1024,layout+' lighting sheet budget');
  const {width,height,format}=await image.metadata();
  assert.deepEqual([width,height,format],[512,1024,'webp']);
  const {channels}=await image.stats();
  assert.ok(channels.length>=3 && channels.slice(0,3).every(c=>c.max>c.min),layout+' empty light channel');
  assert.equal(channels.length,4,layout+' missing window projections');
  const alpha=await image.extractChannel(3).raw().toBuffer();
  // The wrapping droplet field has its own neutral level. The remaining
  // quarters encode reflected fittings and lamps relative to a dark wall.
  for (const [y,h,neutral,peak] of [[0,512,176,221],[512,256,96,125],[768,256,96,240]]) {
    const band=alpha.subarray(y*width,(y+h)*width);
    assert.ok(band.includes(neutral) && band.some(v=>v>=peak),layout+' empty glass band at '+y);
  }
}

// Keep sources shared, as they are in production. Do not give a room a fresh
// geometry unless the room itself clones or merges the cached buffer.
const jobs=new Map(), requests=[], images=[], textures=[];
const library={
  assetUrl:p=>'/game/'+p,
  loadGlbGeometries(src) {
    const id=Object.keys(assets).find(k=>src==='/game/'+model(k));
    assert.ok(id && !jobs.has(id),'unexpected or duplicate request '+src);
    requests.push(id);
    return new Promise((resolve,reject)=>jobs.set(id,{resolve,reject}));
  },
  mergeGeometries,
};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function settle(id,parts=packs[id]) {
  const job=jobs.get(id);
  assert.ok(job,'missing request '+id);
  jobs.delete(id);
  if (parts instanceof Error) job.reject(parts);
  else job.resolve(parts);
  await flush();
}
class Sheet {
  set src(url) { this.url=url; images.push(this); }
  finish(width=512) {
    this.width=width; this.height=1024;
    this.onload?.();
  }
}
const T={...THREE,Texture:class extends THREE.Texture {
  constructor(image,...args) {
    super(image,...args);
    if (image instanceof Sheet) textures.push({image,texture:this,disposed:disposals(this)});
  }
}};
const ctx=new Proxy({measureText:()=>({width:30})},{get:(obj,k)=>obj[k]??(()=>{})});
const originalsGlobal=new Map(['document','Image','__koopLib'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
const node=(room,name)=>room.group.getObjectByName(name);
const active=room=>room.group.children.filter(o=>o.isMesh && o.visible && (!o.isInstancedMesh || o.count));
const fallback=room=>active(room).reduce((n,o)=>n+(o.isInstancedMesh && !o.name ? o.count : 0),0);
const state=({door,counter,seats,seatTables,spots,solid,cast})=>({door,counter,seats,seatTables,spots,solid,cast});
const snapshots=new WeakMap();
function enter(kind,sk='food',low=true,shop) {
  const room=buildInterior(T,kind,'동네 가게',[['커피',3500]],sk,
    {real:true,low,shop,hour:14,board:[['비빔밥',9000]]});
  snapshots.set(room,structuredClone(state(room)));
  if (low) assert.ok(!room.group.children.some(o=>o.isLight),'unexpected low-spec light');
  return room;
}
function leave(room) {
  assert.deepEqual(state(room),snapshots.get(room),'furnishings changed interactions');
  const owned=new Set();
  for (const o of room.group.children) {
    if (o.geometry) owned.add(o.geometry);
    if (o.isInstancedMesh) owned.add(o);
    if (o.material?.map?.isCanvasTexture) { owned.add(o.material); owned.add(o.material.map); }
    if (o.name==='glass') owned.add(o.material);
  }
  const counts=[...owned].map(disposals);
  room.dispose(); room.dispose();
  assert.ok(counts.every(count=>count()===1),'room-owned resources must be released once');
}

// Follow the wall material's binding hook. The test only observes which
// texture is bound, independent of GLSL names and the daylight curve.
function sheetReader(room) {
  const wall=active(room).find(o=>o.isInstancedMesh && o.geometry.type==='BoxGeometry');
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  wall.material.onBeforeCompile(shader);
  wall.onBeforeRender();
  return () => Object.values(shader.uniforms).find(u=>u.value?.image instanceof Sheet)?.value;
}
const boundSheet = room => sheetReader(room)();
function windowReader(room) {
  const pane=node(room,'glass');
  const shader={...THREE.ShaderLib.basic,uniforms:{}};
  pane.material.onBeforeCompile(shader);
  const {uPane,uSheet,uDay}=shader.uniforms;
  return () => {
    pane.onBeforeRender();
    return [uSheet.value,uDay.value,...uPane.value.toArray()];
  };
}
function draws(mesh) {
  return Array.isArray(mesh.material) ? mesh.geometry.groups.filter(g=>g.count && mesh.material[g.materialIndex]?.visible).length : +mesh.material.visible;
}
function inspectRoom(room,variant) {
  const cafe=room.kind==='cafe';
  const expected={shopfront:packs.shopfront.frame,glass:packs.shopfront.glass,...(cafe
    ? {'cafe-bar':packs['cafe-bar'].bar,'cafe-floor':packs['cafe-floor'].floor}
    : {kitchen:packs.kitchen.kitchen,dining:packs.dining[variant]})};
  let calls=0,tris=0;
  for (const [id,src] of Object.entries(expected)) {
    const mounted=active(room).filter(o=>o.name===id);
    assert.equal(mounted.length,1,id+' installation');
    const [mesh]=mounted;
    assert.equal(mesh.layers.mask,1<<LAYER,id+' render layer');
    assert.ok(mesh.geometry!==src,id+' room owns geometry');
    assert.equal(fingerprintPosition(mesh.geometry),fingerprintPosition(src),id+' variant');
    const copies=mesh.isInstancedMesh ? mesh.count : 1;
    assert.equal(copies,id==='dining' ? 7 : 1,id+' instance count');
    const cost=draws(mesh);
    assert.ok(cost>0,id+' invisible fixture');
    calls+=cost; tris+=copies*mesh.geometry.index.count/3;
  }
  assert.ok(calls<=4 && tris<=42000,room.kind+' visible furniture budget');
  const glass=node(room,'glass').material;
  assert.ok(glass.transparent && !glass.depthWrite,'opaque pane');
  checkSeats(room);
}
function checkSeats(room) {
  const cafe=room.kind==='cafe';
  assert.equal(room.seats.length,cafe ? 11 : 28);
  const table=node(room,cafe ? 'cafe-floor' : 'dining'), ray=new T.Raycaster();
  ray.layers.set(LAYER);
  const top=(x,y,z)=>{
    ray.ray.origin.set(x,y+.055,z); ray.ray.direction.set(0,-1,0); ray.far=.11;
    return ray.intersectObject(table,false)[0]?.point.y;
  };
  for (const [x,z,yaw,h] of room.seats) {
    assert.ok(Math.abs(top(x,h,z)-h)<.012,'seat at '+[x,z]);
    const bar=cafe && x>room.W/2-.9;
    const d=bar ? .45 : cafe ? .54 : .43, y=bar ? 1.02 : cafe ? .77 : .75;
    assert.ok(Math.abs(top(x+d*Math.sin(yaw),y,z+d*Math.cos(yaw))-y)<.012,'dish at '+[x,z]);
  }
}
function fingerprintPosition(geo) {
  return createHash('sha256').update(geo.attributes.position.array).update(geo.index.array).digest('hex');
}

async function shops() {
  delete globalThis.__koopLib;
  const simple=enter('cafe');
  assert.ok(fallback(simple)>0 && !node(simple,'cafe-bar'));
  leave(simple);
  globalThis.__koopLib=library;
  const store=enter('conv');
  assert.equal(requests.length,0,'unrelated rooms must not download these models');
  const early=enter('cafe'), partial=enter('cafe');
  assert.equal(requests.length,3,'one shared in-flight request per pack');
  leave(early);
  const closed=early.group.children.map(o=>o.id);
  const full=fallback(partial);
  await settle('cafe-floor');
  const left=fallback(partial);
  assert.ok(left>0 && left<full && node(partial,'cafe-floor'));
  await settle('cafe-bar',new Error('offline'));
  await settle('shopfront',{frame:packs.shopfront.frame});
  assert.equal(fallback(partial),left,'keep simple counter and panes');
  assert.ok(!node(partial,'shopfront') && !node(partial,'glass') && !node(partial,'cafe-bar'));
  assert.deepEqual(early.group.children.map(o=>o.id),closed,'closed room accepted a late model');
  assert.equal(boundSheet(partial),undefined);
  leave(partial);

  // A successful decode can still omit part of a fixture. No half-mounted
  // storefront and no shadows cast by a kitchen that failed to arrive.
  const broken=enter('rest');
  const frame=packs.shopfront.frame.clone().deleteAttribute('uv');
  await settle('shopfront',{...packs.shopfront,frame});
  const kitchen=packs.kitchen.kitchen.clone().deleteAttribute('normal');
  await settle('kitchen',{kitchen});
  await settle('dining');
  assert.ok(node(broken,'dining') && !node(broken,'kitchen') && !node(broken,'glass'));
  assert.equal(images.length,0);
  leave(broken); frame.dispose(); kitchen.dispose();

  const cafe=enter('cafe'), rest=enter('rest');
  await flush();
  assert.ok(node(cafe,'cafe-floor') && node(rest,'dining'),'successful packs were not cached');
  await settle('cafe-bar');
  await settle('kitchen');
  assert.equal(images.length,0,'lighting committed before the front');
  const before=fallback(cafe);
  await settle('shopfront');
  assert.ok(fallback(cafe)<before,'simple panes remain behind the new facade');
  const fetched=requests.slice();
  assert.deepEqual(fetched.slice().sort(),[
    'cafe-bar','cafe-bar','cafe-floor','dining','kitchen','kitchen','shopfront','shopfront','shopfront'
  ],'retry only failed or incomplete packs');
  inspectRoom(cafe); inspectRoom(rest,'bap');
  const frameA=node(cafe,'shopfront').geometry, frameB=node(rest,'shopfront').geometry;
  assert.ok(frameA.attributes.color.array!==frameB.attributes.color.array);
  const colors=fingerprint(frameB);
  for (const hour of [21,1,14]) cafe.setStreetHour(hour);
  assert.equal(fingerprint(frameB),colors,'one room tinted another');
  assert.equal(images.length,2);
  const find=layout=>images.find(i=>i.url==='/game/'+sheet(layout));
  assert.equal(boundSheet(cafe),undefined);
  find('bap').finish(); find('cafe').finish();
  assert.equal(textures.length,2);
  assert.ok(images.every(i=>!i.onload && !i.onerror),'stale lighting callbacks after success');
  const [meal,coffee]=textures;
  assert.equal(boundSheet(cafe),coffee.texture);
  const windowA=windowReader(cafe),windowB=windowReader(rest);
  const wall=active(cafe).find(o=>o.isInstancedMesh && o.geometry.type==='BoxGeometry');
  const surface={...THREE.ShaderLib.standard,uniforms:{}};
  wall.material.onBeforeCompile(surface);
  const clear=()=>{wall.onBeforeRender();return surface.uniforms.uClear.value;};
  cafe.setStreetHour(14,{wet:0});
  assert.deepEqual(windowA(),[coffee.texture,1,0,2.5]);
  assert.equal(clear(),1);
  cafe.setStreetHour(14,{wet:1});
  assert.deepEqual(windowA(),[coffee.texture,1,1,2.5],'rain began within same five minutes');
  assert.equal(clear(),0);
  assert.deepEqual(windowB(),[meal.texture,1,0,2.38],'different room inherited wet glass or lamp height');
  cafe.setStreetHour(23);
  assert.deepEqual(windowA(),[coffee.texture,0,1,2.5],'late light change lost the weather');
  cafe.setStreetHour(13,{wet:0,snow:1});
  assert.deepEqual(windowA(),[coffee.texture,1,0,2.5]);
  assert.equal(clear(),0,'clearing the water should not cast a sunbeam through snow');
  cafe.setStreetHour(13,{wet:0,cloudO:0});
  assert.equal(clear(),1);
  // The convenience store has its own materials: nothing in it may ask for the sheet of a dining room.
  store.group.traverse(o => assert.ok(!o.isMesh || o.material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile, 'a store surface reads the dining light'));
  const current=sheetReader(rest);
  assert.equal(current(),meal.texture);
  leave(cafe);
  assert.equal(coffee.disposed(),1);
  assert.equal(meal.disposed(),0);
  assert.equal(current(),meal.texture,'another room cleared the active sheet');
  leave(store);

  // Reuse only the immutable CPU pack. Exercise missing, wrongly sized and
  // late lighting sheets in different dining layouts.
  for (const [sk,variant] of [['meat','grill'],['pub','pub'],['chicken','chicken']]) {
    const room=enter('rest',sk,false);
    await flush();
    inspectRoom(room,variant);
    const image=images.at(-1);
    assert.equal(image.url,'/game/'+sheet(sk==='meat'?'grill':'bap'));
    if (sk==='meat') image.onerror?.(new Error('offline'));
    if (sk==='pub') image.finish(1024);
    if (sk!=='chicken') assert.ok(!image.onload && !image.onerror,'stale lighting callbacks after failure');
    assert.equal(boundSheet(room),undefined);
    leave(room);
    if (sk==='chicken') image.finish();
    assert.ok(!image.onload && !image.onerror,'stale lighting callbacks');
    assert.equal(textures.length,2,'a failed or late image allocated a texture');
  }
  leave(rest);
  assert.equal(meal.disposed(),1);
  const next=enter('cafe');
  await flush();
  inspectRoom(next);
  assert.ok(node(next,'shopfront').geometry!==frameA);
  assert.deepEqual(requests,fetched,'re-entry made a new model request');
  images.at(-1).finish();
  const last=sheetReader(next);
  assert.equal(last(),textures.at(-1).texture);
  leave(next);
  assert.equal(last(),undefined,'disposed lighting is still bound');
  // Turned tables must still support every seat and plate after decoding.
  // Check all triangle edges to catch partially moved or stretched fixtures.
  for (const sk of ['cafe','food','meat']) {
    const positions=new Set(), cafe=sk==='cafe';
    for (let x=0; x<24 && positions.size<3; x++) {
      const room=enter(cafe?'cafe':'rest',sk,x%2===0,{x,z:125});
      const key=JSON.stringify(room.seats);
      if (!positions.has(key)) {
        positions.add(key);
        await flush();
        checkSeats(room);
        if (cafe) {
          const g=node(room,'cafe-floor').geometry, src=packs['cafe-floor'].floor;
          const a=g.attributes.position.array, b=src.attributes.position.array;
          assert.deepEqual(g.index.array,src.index.array);
          const edge=(p,i,j)=>Math.hypot(p[i]-p[j],p[i+1]-p[j+1],p[i+2]-p[j+2]);
          const ix=g.index.array;
          for (let k=0;k<ix.length;k++) {
            const i=3*ix[k], j=3*ix[k%3===2?k-2:k+1];
            assert.ok(Math.abs(edge(a,i,j)-edge(b,i,j))<2e-5,'split cafe fixture');
          }
        }
        images.at(-1).finish();
      }
      leave(room);
    }
    assert.equal(positions.size,3,sk+' seat layout count');
  }
  assert.deepEqual(requests,fetched,'layouts must reuse the same packs');
  assert.ok(textures.every(t=>t.disposed()===1),'leaked lighting sheet');

  // The bakery is built on the spot with the room kit: three layouts, no download, and an oven room behind a wall that
  // nobody walks into (the glowing oven windows lie behind the partition).
  const layouts=new Set(), bakeryRequests=requests.length;
  for(let x=0;x<24 && layouts.size<3;x++) {
    const room=enter('bakery','food',x%2===0,{x,z:125});
    const key=JSON.stringify(room.spots);
    if(!layouts.has(key)) {
      layouts.add(key);
      const back=room.solid.find(([a,b,c,d]) => c-a>room.W-.1 && b<=-room.D/2 && d<0);
      assert.ok(back && back[3]>-room.D/2+1.2,'bakery oven room');
      const lit=[]; room.group.traverse(o=>{ if(o.name==='room-print') lit.push(...o.geometry.attributes.position.array.filter((v,i)=>i%3===2)); });
      assert.ok(lit.filter(z=>z<back[3]-.2).length>=12,'bakery oven windows');
    }
    leave(room);
  }
  assert.equal(layouts.size,3,'bakery layout count');
  assert.equal(requests.length,bakeryRequests,'bakery needs no download');
}

async function homes() {
  const catalog=JSON.parse(read('data/life-ui.json'));
  const items=Object.fromEntries(catalog.items.map(row=>[row[0],row]));
  const {build,fabrics}=homeGeometry(T,items,()=>new T.MeshBasicMaterial());
  const room=build({type:'apt59',items:[]});
  const names=['home-duvet','home-cushion','home-dining'];
  const disposed=names.map(id=>disposals(node(room,id).geometry));
  const before=room.group.children.length, count=requests.length;
  const cancelled=fabrics('apt59',library)(()=>null);
  const activeRoom=fabrics('apt59',library)(()=>room);
  assert.equal(requests.length-count,3,'home in-flight cache');
  for (const id of names) await settle(id);
  await Promise.all([cancelled,activeRoom]);
  assert.equal(room.group.children.length,before,'home overlays provisional furniture');
  assert.ok(disposed.every(get=>get()===1),'home fallback was not retired once');
  for (const id of names) {
    const meshes=active(room).filter(o=>o.name===id);
    assert.equal(meshes.reduce((sum,o)=>sum+draws(o),0),1,id+' should batch to one draw');
  }
  const second=build({type:'studio',items:[]});
  await fabrics('studio',library)(()=>second);
  assert.equal(requests.length-count,3,'home re-entry fetched an existing model');
  assert.ok(node(room,'home-duvet').geometry!==node(second,'home-duvet').geometry);
}

try {
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  globalThis.Image=Sheet;
  await shops();
  await homes();
  assert.equal(jobs.size,0);
  for (const [geo,{sha,disposed}] of originals) {
    assert.equal(disposed(),0,'disposed a cached source');
    assert.equal(fingerprint(geo),sha,'mutated a cached source');
  }
} finally {
  for (const [k,desc] of originalsGlobal) {
    if (desc) Object.defineProperty(globalThis,k,desc);
    else delete globalThis[k];
  }
}
console.log('[PASS] Indoor furnishings, '+totalBytes+' bytes, '+totalTris+' source triangles, service and cleanup');
