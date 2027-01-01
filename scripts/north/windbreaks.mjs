// Run windbreaks.py first in the source cache. Read the same near tiles
// the walker sees. Do not add trees in front of a bridge, on an apron or
// in the path of a tram. The mapped geometry is a line, not a tree count.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {deflateRawSync,inflateRawSync} from 'node:zlib';
import {createKoreaStreamer} from '../../src/korea-stream.js';
import {streetSampler} from './street-sampler.mjs';

// Sample at eight metres over the entire line, with an inset at both ends.
function stakes(line){
  const points=[];
  let length=0;
  for(let i=1;i<line.length;i++)length+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);
  if(length<32)return points;
  const count=Math.round(length/8);
  let start=0,idx=0;
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z,L=Math.hypot(dx,dz);
    if(!L)continue;
    while(idx<count&&(idx+.5)*length/count<=start+L){
      const q=((idx+.5)*length/count-start)/L;
      points.push([Math.round((x+q*dx)*10)/10,Math.round((z+q*dz)*10)/10]);
      idx++;
    }
    start+=L;
  }
  return points;
}

function gaps(limits){
  const spans=[];
  for(const line of limits){
    for(let i=1;i<line.length;i++){
      const [a,b]=line[i-1],[c,d]=line[i],u=c-a,v=d-b;
      spans.push({a,b,u,v,length:u*u+v*v||1,
        left:Math.min(a,c)-6,right:Math.max(a,c)+6,
        top:Math.min(b,d)-6,bottom:Math.max(b,d)+6});
    }
  }
  return ({x,z})=>spans.some(s=>{
    if(x<s.left||x>s.right||z<s.top||z>s.bottom)return false;
    const a=x-s.a,b=z-s.b;
    const t=Math.min(1,Math.max(0,(a*s.u+b*s.v)/s.length));
    return (a-s.u*t)**2+(b-s.v*t)**2<5.75**2;
  });
}

function select(data,limits) {
  const blocked=gaps(limits);
  const picked=[],strips=[],seen=new Map();
  function cell(x,z) { return Math.floor(x/8)*131072+Math.floor(z/8); }
  function apart({x,z},accepted) {
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const group=seen.get(cell(x+i*8,z+j*8));
      if(group?.some(q=>(q.x-x)**2+(q.z-z)**2<24))return false;
    }
    return !accepted.some(q=>(q.x-x)**2+(q.z-z)**2<24);
  }
  // Prefer continuous runs. Trim at lanes, yard entrances, interchanges
  // and water. Require a field on the line or within 30 m of its roots.
  for(const [id,list] of Object.entries(data)) {
    const run=[];
    function cut() {
      if(run.length>=4){
        const group=run.splice(0);
        strips.push({id,group});
        for(const t of group){
          const k=cell(t.x,t.z);
          if(!seen.has(k))seen.set(k,[]);
          seen.get(k).push(t);
          picked.push(t);
        }
      }
      run.length=0;
    }
    for(const p of list) {
      const ok=p.ok && p.built<=3 && (p.fields>=2||p.cv===11) &&
        p.d>=26 && (p.cls<0||p.cls>3||p.d>=145) && !blocked(p);
      if(!ok||!apart(p,run)){cut();continue;}
      run.push(p);
    }
    cut();
  }
  return {picked,strips};
}

function pack({picked,strips}){
  // Store the centre of each trunk in decimetres, the game surface
  // height in centimetres and a shared silhouette seed for the row.
  const buffer=Buffer.alloc(4+16*picked.length);
  buffer.write('KTR1');
  const cells=new Set();
  let n=4;
  for(const {id,group} of strips){
    const key=Number(id.slice(1))&32767;
    for(const {x,y,z,d,sx,sz} of group){
      buffer.writeInt32LE(Math.round(x*10),n);
      buffer.writeInt32LE(y,n+4);
      buffer.writeInt32LE(Math.round(z*10),n+8);
      // Two signed gradients tilt the foot of the tree with the field.
      buffer.writeInt32LE(key|(d<84?32768:0)|((sx&255)<<16)|(sz<<24),n+12);
      n+=16;
      // Leave a margin around each root, including across a cell corner.
      for(let i=Math.floor((x-246)/2000);i<=Math.floor((x+246)/2000);i++)
        for(let j=Math.floor((z-246)/2000);j<=Math.floor((z+246)/2000);j++)cells.add(i*1024+j);
    }
  }
  const sorted=[...cells].sort((a,b)=>a-b),lines=[];
  for(let j=0;j<sorted.length;j+=12)lines.push('  '+sorted.slice(j,j+12).join(','));
  return {bytes:deflateRawSync(buffer,{level:9}),index:'const beltCells=new Set([\n'+lines.join(',\n')+'\n]);'};
}

async function fit(world,manifest,raw){
  const rows=new Map(),data={},north=world.north;
  const cell=(x,z)=>(Math.floor(x/1000)*2048+Math.floor(z/1000));
  for(const [id,line] of raw){
   const list=stakes(line);
   const a=data['w'+id]=[];
   for(const [x,z] of list){
      const tx=Math.floor(x/500),tz=Math.floor(z/500),key=cell(x,z);
      const q={x,z}; a.push(q);
      if(!north.owns(tx,tz)||north.capitalAt(x,z))continue;
      if(!rows.has(key))rows.set(key,[]);
      rows.get(key).push(q);
   }
  }
  const near=Array.from({length:12},(_,k)=>[Math.cos(k*Math.PI/6),Math.sin(k*Math.PI/6)]);

  for(const a of rows.values()){
   const points=a.map(q=>[q.x,q.z]);
   const {ground,trees,collider,coverAt,roadsOfChunk,surfaceAt}=await streetSampler(world,manifest,points,north);
   const ways=[],picked=new Set();
   for(const id of new Set(a.map(p=>Math.floor(p.x/500)+','+Math.floor(p.z/500)))){
    const [u,v]=id.split(',').map(Number);
    for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++)for(const r of roadsOfChunk(i,j)||[]){
     if(picked.has(r))continue;
     picked.add(r);
     for(let i=1;i<r.pts.length;i++)ways.push([...r.pts[i-1],...r.pts[i],r.c,r.w]);
    }
   }
   function roadside(x,z){
     let d=150,cls=-1;
     for(const [x1,z1,x2,z2,c,w] of ways){
      if(x<Math.min(x1,x2)-d-15||z<Math.min(z1,z2)-d-15||x>Math.max(x1,x2)+d+15||z>Math.max(z1,z2)+d+15)continue;
      const u=x2-x1,v=z2-z1,t=Math.max(0,Math.min(1,((x-x1)*u+(z-z1)*v)/(u*u+v*v||1)));
      const e=Math.hypot(x-x1-t*u,z-z1-t*v)-w*.5;
      if(e<d){d=e;cls=c}
     }
     return {cls,d:Math.round(10*d)};
   }
   for(const q of a){
     const {x,z}=q,cv=q.cv=coverAt(x,z),y=ground(x,z);
     q.y=Math.round(y*100);
     if(north.blocked(x,z,6)||north.deck(x,z)!=null||![11,1,2,12].includes(cv))continue;
     const covers=near.map(([u,v])=>coverAt(x+u*30,z+v*30));
     q.fields=covers.filter(c=>c===11).length;
     q.built=covers.filter(c=>c===0).length;
     if(trees.some(([u,v])=>Math.hypot(x-u,z-v)<3.65))continue;
     if(collider.push({x,z},2.38,y+.47)||Number.isFinite(collider.roadAt(x,z)))continue;
     if(near.some(([u,v])=>Number.isFinite(collider.roadAt(x+u*1.46,z+v*1.46))||Math.abs(y-ground(x+u*1.24,z+v*1.24))>.52))continue;
     if(Math.abs(surfaceAt(x,z)-y)>.07)continue;
     q.sx=Math.round((ground(x+.625,z)-ground(x-.625,z))*200);
     q.sz=Math.round((ground(x,z+.625)-ground(x,z-.625))*200);
     if(Math.max(Math.abs(q.sx),Math.abs(q.sz))>127)continue;
     Object.assign(q,roadside(x,z));q.ok=true;
   }
  }
  return data;
}

const base=new URL('../../public/',import.meta.url);
const read=p=>readFileSync(new URL(p,base));
const manifest=JSON.parse(read('chunks/manifest.json'));
globalThis.fetch=async p=>{
  try{return new Response(read(p));}
  catch(e){if(e.code==='ENOENT')return new Response(null,{status:404});throw e;}
};
const [raw,limits]=JSON.parse(readFileSync('rows-and-gaps.json'));
const world=createKoreaStreamer({manifest,assetUrl:s=>s,scene:null});
await world.readyP;
await world.enableNorth();
const data=await fit(world,manifest,raw);
world.dispose?.();
const result=select(data,limits),{bytes,index}=pack(result);
if(process.argv.includes('--check')){
  assert.deepEqual(inflateRawSync(read('north/windbreaks.bin')),inflateRawSync(bytes));
  assert.ok(read('app-ext/north-world.js').toString().includes(index));
}else{
  writeFileSync('windbreaks.bin',bytes);
  writeFileSync('belt-cells.txt',index+'\n');
}
console.log(raw.length,'mapped lines,',result.strips.length,'runs,',result.picked.length,'trees,',bytes.length,'bytes');
