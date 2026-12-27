// Local models, the production decoder and real room builders. Use a deferred
// transport to exercise arrivals in a known order without a DOM, GPU or network.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { parseGlbGeometries, loadGlbGeometries } from '../src/glb-lite.js';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { homeGeometry } from '../public/home/home.js';

const read = path => readFileSync(new URL('../public/'+path,import.meta.url));
const assets = {
  'bakery-oven': [150000,5200,['left','right']],
  'home-cushion': [320000,13000,['cushion']],
  'home-duvet': [80000,3200,['duvet']],
  'home-dining': [40000,1600,['couple','family','chair']]
};
const model = id => 'zones/interior-'+id+'.glb';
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
assert.ok(totalBytes<=520000 && totalTris<=24000,'indoor model budget');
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
// Keep sources shared, as they are in production. Do not give a room a fresh
// geometry unless the room itself clones or merges the cached buffer.
const jobs=new Map(), requests=[];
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
const T=THREE;
const ctx=new Proxy({measureText:()=>({width:30})},{get:(obj,k)=>obj[k]??(()=>{})});
const originalsGlobal=new Map(['document','__koopLib'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
const node=(room,name)=>room.group.getObjectByName(name);
const active=room=>room.group.children.filter(o=>o.isMesh && o.visible && (!o.isInstancedMesh || o.count));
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
  room.group.traverse(o => {
    if (o.geometry) owned.add(o.geometry);
    if (o.isInstancedMesh) owned.add(o);
    if (o.material?.map?.isCanvasTexture) { owned.add(o.material.map); if (o.parent===room.group) owned.add(o.material); }   // the kit keeps its materials for the next room
  });
  const counts=[...owned].map(disposals);
  room.dispose(); room.dispose();
  assert.ok(counts.every(count=>count()===1),'room-owned resources must be released once');
}

function draws(mesh) {
  return Array.isArray(mesh.material) ? mesh.geometry.groups.filter(g=>g.count && mesh.material[g.materialIndex]?.visible).length : +mesh.material.visible;
}
function checkSeats(room) {
  const cafe=room.kind==='cafe';
  assert.equal(room.seats.length,cafe ? 11 : 28);
  const table=[]; room.group.traverse(o=>{ if (o.name.startsWith('room-') && o.name!=='room-glass') table.push(o); });
  const ray=new T.Raycaster();
  ray.layers.set(LAYER);
  const top=(x,y,z)=>{
    ray.ray.origin.set(x+.003,y+.055,z+.002); // beside the point where the faces of a round seat meet
    ray.ray.direction.set(0,-1,0); ray.far=.11;
    return ray.intersectObjects(table,false)[0]?.point.y;
  };
  for (const [x,z,yaw,h] of room.seats) {
    assert.ok(Math.abs(top(x,h,z)-h)<.012,'seat at '+[x,z]);
    const bar=cafe && x>room.W/2-.9;
    const d=bar ? .45 : cafe ? .54 : .43, y=bar ? 1.02 : cafe ? .77 : .75;
    assert.ok(Math.abs(top(x+d*Math.sin(yaw),y,z+d*Math.cos(yaw))-y)<.012,'dish at '+[x,z]);
  }
}
async function shops() {
  globalThis.__koopLib=library;
  // Restaurants and cafes are built on the spot with the room kit: no download, three layouts, and a surface under every
  // guest and every plate whatever the place sells.
  const kinds=[['cafe','cafe'],...['food','noodle','snack','meat','chicken','pub','burger'].map(sk=>['rest',sk])];
  for (const [kind,sk] of kinds) {
    const positions=new Set();
    for (let x=0; x<24 && positions.size<3; x++) {
      const room=enter(kind,sk,x%2===0,{x,z:125});
      const key=JSON.stringify(room.seats);
      if (!positions.has(key)) {
        positions.add(key);
        room.group.updateMatrixWorld(true);
        checkSeats(room);
        if (kind==='rest') assert.deepEqual(room.seatTables,room.seats.map((_,i)=>i-i%4),'four guests share a table');
      }
      leave(room);
    }
    assert.equal(positions.size,3,sk+' seat layout count');
  }
  assert.equal(requests.length,0,'restaurants and cafes need no download');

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
