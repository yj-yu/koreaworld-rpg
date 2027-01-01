// Set Heunginjimun on its real spot and bearing in its real width, and build its bailey, stairs and wall stubs beside it.
// The gate stood 10.6 degrees off with a bailey of half the size. The small one is cut from the model: scripts/lib/heunginjimun-walls.mjs builds the real one.
//   node scripts/fit-heunginjimun.mjs --write | --check
import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
import { decodeTerrainOverview, decodeTerrainTile, encodeTerrainOverview, encodeTerrainTile } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import { installSlab } from './lib/slab-site.mjs';
import { BASE, GATE, LEVEL, RY, TURN, heunginjimunWalls } from './lib/heunginjimun-walls.mjs';

const write=process.argv.includes('--write'), late=[];
const save=(file,next)=>{if(Buffer.from(next).equals(readFileSync(file)))return;late.push(file);if(write)writeFileSync(file,next);};
const WIDER=1.15, OLD={w:28,d:12,top:6.4};

// ---- the model: the base takes the outline of the map, the pavilion grows about its floor, the small bailey goes ----
{
  const file='public/models/heroes/heunginjimun.glb', io=new NodeIO().registerExtensions(ALL_EXTENSIONS), doc=await io.read(file), [node]=doc.getRoot().listNodes();
  if(!node.getRotation()[1]){
    const k=node.getScale()[0], t=node.getTranslation(), prims=node.getMesh().listPrimitives(), e=[], shapes=[];
    for(const p of prims){
      const pos=p.getAttribute('POSITION'), ix=p.getIndices().getArray(), n=pos.getCount(), P=Array.from({length:n},(_,i)=>pos.getElement(i,e).map((v,j)=>v*k+t[j]));
      const to=Uint32Array.from({length:n},(_,i)=>i), root=i=>{while(to[i]!==i)i=to[i]=to[to[i]];return i;}, same=new Map();
      P.forEach((q,i)=>{const s=q.map(v=>v.toFixed(3)).join();if(same.has(s))to[root(i)]=root(same.get(s));else same.set(s,i);});
      for(let i=0;i<ix.length;i+=3){to[root(ix[i])]=root(ix[i+1]);to[root(ix[i+1])]=root(ix[i+2]);}
      const box=new Map();P.forEach((q,i)=>{const r=root(i),b=box.get(r)??box.set(r,[1e9,1e9,-1e9,-1e9]).get(r);b[0]=Math.min(b[0],q[1]);b[1]=Math.min(b[1],q[0]);b[2]=Math.max(b[2],q[0]);b[3]=Math.max(b[3],q[1]);});
      // Pieces of the base start below its top or stand on its rim; the bailey reaches beyond x = 7.
      const part=P.map((q,i)=>{const [low,x0,x1,high]=box.get(root(i));return x1>7&&low<8&&high<8?0:low<6.35||high<8.2&&(x0<-5||x1>5)?1:2;});
      p.setIndices(p.getIndices().setArray(Uint16Array.from(ix.filter((_,i)=>part[ix[i-i%3]]))));
      shapes.push(P.map((q,i)=>part[i]===1?[q[0]*BASE.d/OLD.d,q[1],q[2]*BASE.w/OLD.w]:part[i]===2?[q[0]*WIDER,OLD.top+(q[1]-OLD.top)*WIDER,q[2]*WIDER]:[0,1,0]));
    }
    // Same 16 bit grid as before, stretched over the new extent.
    const all=shapes.flat(), low=[0,1,2].map(j=>all.reduce((m,q)=>Math.min(m,q[j]),1e9)), high=[0,1,2].map(j=>all.reduce((m,q)=>Math.max(m,q[j]),-1e9)), step=Math.max(...high.map((v,j)=>v-low[j]))/65535;
    prims.forEach((p,n)=>p.setAttribute('POSITION',p.getAttribute('POSITION').clone().setArray(Uint16Array.from(shapes[n].flatMap(q=>q.map((v,j)=>Math.round((v-low[j])/step)))))));
    // The tiles were drawn blue; in daylight they are a warm dark grey.
    prims[0].getMaterial().setBaseColorFactor([1,.93,.84,1]);
    const c=Math.cos(TURN), s=Math.sin(TURN);
    node.setScale([step,step,step]).setTranslation([low[0]*c+low[2]*s,low[1],low[2]*c-low[0]*s]).setRotation([0,Math.sin(TURN/2),0,Math.cos(TURN/2)]);
    await doc.transform(prune({keepAttributes:true,keepLeaves:true}));
    save(file,await io.writeBinary(doc));
  }
}
const edit=(name,change)=>{const file='public/data/'+name,text=readFileSync(file,'utf8'),data=JSON.parse(text);change(data);const next=JSON.stringify(data,(k,v)=>Object.is(v,-0)?'~-0~':v).replaceAll('"~-0~"','-0'); // the files hold -0, which stringify would drop
  save(file,next+(text.endsWith('\n')?'\n':''));};
const m=v=>+v.toFixed(2), up=y=>m(OLD.top+(y-OLD.top)*WIDER);
edit('landmarks-meta.json',d=>{const g=d.specs.HANYANG_GATE_SPECS.heunginjimun;if(!g.ongseong)return;
  Object.assign(g,{ry:RY,baseW:BASE.w,baseD:BASE.d,passW:m(g.passW*BASE.w/OLD.w),ongseong:null});
  for(const part of [g.l1,g.roof1,g.l2,g.roof2]){part.y=up(part.y);for(const key of ['w','d','h'])part[key]=m(part[key]*WIDER);}});
edit('world-static.json',d=>{
  const g=d.heroLandmarks.find(e=>e.id==='heunginjimun');
  g.lat=+(37.5665-GATE[1]/110950).toFixed(7);g.lon=+(126.978+GATE[0]/88237.38).toFixed(7);g.h=23;
  d.landmarkDemY.heunginjimun=+heightAt(...GATE).toFixed(2);
});

// ---- the ground: the elevation grid holds a false hollow of 2.4 m under the gate and its lawn ----
{
  const level=(x,z)=>x>=2790&&x<=2880&&z>=-540&&z<=-470?LEVEL-Math.max(0,x-2835)*.03:-1e9;
  const fill=(t,w,h)=>{const heights=t.heights.slice();for(let i=0;i<w*h;i++){const y=level(t.x0+i%w*t.cell,t.z0+Math.floor(i/w)*t.cell);if(heights[i]<y-.051)heights[i]=y;}return {...t,heights};};
  const load=(file,decode)=>{const b=readFileSync(file);return decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));};
  let file='public/chunks/height_2_-1.bin', t=load(file,decodeTerrainTile);save(file,Buffer.from(encodeTerrainTile(fill(t,t.n,t.n))));
  file='public/chunks/terrain_overview.bin';t=load(file,decodeTerrainOverview);save(file,Buffer.from(encodeTerrainOverview(fill(t,t.nx,t.nz))));
}
const x=2806,z=-515;
const site={id:'heunginjimun-walls',name:'흥인지문 옹성',english:'Ongseong Bailey of Heunginjimun',gu:'종로구',x,z,h:8,r:46,near:900,tile:'5_-2',pins:[],ground:+(LEVEL-heightAt(x,z)).toFixed(2)}; // run twice after the ground changed
const {asset,coll}=await heunginjimunWalls(site,heightAt);
console.log(site.name,{tris:asset.tris,low:asset.low,bytes:asset.buffer.length,coll:coll.length});
installSlab(site,asset,coll,[[0,-5,0,.1,1,.1,0,0xc6c2b8]],[0]);
if(late.length)console.log(write?'written':'stale',late);
if(late.length&&!write)process.exitCode=1;
