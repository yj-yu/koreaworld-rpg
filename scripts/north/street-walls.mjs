// Run street-walls.py first in the northern source cache.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {deflateRawSync,inflateRawSync} from 'node:zlib';
import {createKoreaStreamer} from '../../src/korea-stream.js';
import {streetSampler} from './street-sampler.mjs';

const {PI,floor,round,abs,sin,cos,hypot,ceil}=Math;
const dry=new Set([0,1,2,11,12]);

async function survey(world,manifest,lines,trace){
  const groups=new Map(),north=world.north;
  for(const [fid,kind,x,z,angle,L,gap,key,type,farm,town,count] of lines){
    if(!north.owns(floor(x/500),floor(z/500))||north.capitalAt(x,z))continue;
    const zone=floor(x/1000)*2048+floor(z/1000);
    if(!groups.has(zone))groups.set(zone,[]);
    groups.get(zone).push({fid,kind,x,z,angle,L,gap,key,type,farm,town,count});
  }
  const possible=[];
  let index=0;
  for(const [zone,rows]of [...groups].sort(([a],[b])=>a-b)){
    const points=rows.map(({x,z})=>[x,z]);
    const plot=await streetSampler(world,manifest,points,north);
    for(const r of rows){
      const strip=walk(plot,north,r);
      if(strip)possible.push(strip);
    }
    if(trace&&++index%20===1)trace(index,groups.size,zone,possible.length);
  }
  return possible;
}

function walk({collider,trees,ground,surfaceAt,coverAt},north,row){
  const {x,z,angle,L}=row;
  const h=L*.05,c=cos(angle*PI/32768),s=sin(angle*PI/32768);
  const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  const start=pt(-h,0),end=pt(h,0);
  const y=round(ground(...start)*100),rise=round(ground(...end)*100)-y;
  if(!Number.isFinite(y+rise)||abs(rise)>.745*L)return;
  // A wall must neither cover an entrance nor run across a tree.
  // Check both faces as well as the line itself on the rendered slope.
  for(const [a,b] of trees){
    const dx=a-x,dz=b-z;
    if(abs(c*dx+s*dz)<h+1.24&&abs(c*dz-s*dx)<1.42)return;
  }
  const n=ceil(h*4);
  let error=0,edge=0,cover=0;
  collider.warm(2000,x,z);
  for(let j=-1;j<=n+1;j++){
    const u=h*(2*j/n-1);
    for(const v of [-.61,0,.61]){
      const [a,b]=pt(u,v),t=surfaceAt(a,b);
      if(!Number.isFinite(t)||!dry.has(coverAt(a,b))||north.blocked(a,b,1.7)
        ||north.deck(a,b)!=null||Number.isFinite(collider.roadAt(a,b))
        ||collider.push({x:a,z:b},.58,t+.5))return;
      const dh=abs((y+rise*j/n)*.01-t);
      if(!v)error=Math.max(error,dh);
      edge=Math.max(edge,dh);
      if(!v&&coverAt(a,b)===0)cover++;
    }
  }
  if(error>.073||edge>.143)return;
  // Avoid long free-standing screens in open country, and front walls in
  // the doorway of a very close house. The rendered block must be behind it.
  let near=96,homes=0;
  for(const list of collider.byChunk.values())for(const b of list){
    if(b.x0>x+65||b.x1<x-65||b.z0>z+65||b.z1<z-65)continue;
    const dx=(b.x0+b.x1)/2-x,dz=(b.z0+b.z1)/2-z;
    const d=hypot(Math.max(b.x0-x,x-b.x1,0),Math.max(b.z0-z,z-b.z1,0));
    near=Math.min(near,d);
    if(d<=49&&c*dz-s*dx<0&&abs(c*dx+s*dz)<35)homes++;
  }
  if(near<2.75||!homes||near>37)return;
  return {...row,y,rise,error:Math.round(error*1000),edge:round(edge*1000),cover,
    near:round(near*10),homes};
}

// A rectangular separation test on the four axes of a pair. Even on the
// same line leave a walkable break between sections of masonry.
function separate(a,b){
  const dx=b.x-a.x,dz=b.z-a.z;
  if(abs(dx)>23||abs(dz)>23)return true;
  for(const r of [a,b]){
    const k=r===a?b:a;
    const t=r.angle*PI/32768,s=sin(t),c=cos(t),h=(k.angle-r.angle)*PI/32768;
    if(abs(c*dx+s*dz)>.05*(r.L+k.L*abs(cos(h)))+2.7||
       abs(c*dz-s*dx)>.05*k.L*abs(sin(h))+2.7)return true;
  }
  return false;
}

function select(rows){
  const answer=[];
  const score=r=>r.error*.2+r.edge*.11+r.gap*.14+r.near*.09-r.L*.1;
  for(const a of rows.sort((a,b)=>score(a)-score(b)||a.fid-b.fid||a.z-b.z||a.x-b.x)){
    if(a.kind==='hedge'||!answer.every(b=>separate(a,b)))continue;
    // The map distinguishes fences from walls, but not the colour
    // of the bricks. Use the same finish along a mapped frontage.
    const n=(Math.imul(a.fid,2654435761)>>>0)%11;
    a.style=a.kind==='fence'?3:n<6?0:n<9?1:2;
    answer.push(a);
  }
  return answer.sort((a,b)=>a.x-b.x||a.z-b.z);
}

function pack(sites){
  const buf=Buffer.alloc(4+17*sites.length);
  buf.write('KCW1');
  const cells=new Set();
  for(let i=0;i<sites.length;i++){
    const {x,y,z,angle,L,rise,style}=sites[i],j=4+17*i;
    buf.writeInt32LE(round(x*10),j);
    buf.writeInt32LE(y,j+4);
    buf.writeInt32LE(round(z*10),j+8);
    buf.writeUInt16LE(angle,j+12);
    buf.writeUInt8(L,j+14);
    buf.writeInt8(rise,j+15);
    buf.writeUInt8(style,j+16);
    cells.add(floor(x/256)*8192+floor(z/256));
  }
  const sorted=[...cells].sort((a,b)=>a-b),lines=[];
  for(let j=0;j<sorted.length;j+=12)lines.push('  '+sorted.slice(j,j+12).join(','));
  const index='const courtWallCells=new Set([\n'+lines.join(',\n')+'\n]);';
  return {bytes:deflateRawSync(buf,{level:9}),index};
}

const base=new URL('../../public/',import.meta.url);
const read=p=>readFileSync(new URL(p,base));
const manifest=JSON.parse(read('chunks/manifest.json'));
globalThis.fetch=async p=>{
  try{return new Response(read(p));}
  catch(e){if(e.code==='ENOENT')return new Response(null,{status:404});throw e;}
};
const raw=JSON.parse(readFileSync('wall-frontages.json'));
const world=createKoreaStreamer({manifest,assetUrl:s=>s,scene:null});
await world.readyP;
await world.enableNorth();
const sites=select(await survey(world,manifest,raw));
world.dispose?.();
const {bytes,index}=pack(sites);
if(process.argv.includes('--check')){
  assert.deepEqual(inflateRawSync(read('north/street-walls.bin')),inflateRawSync(bytes));
  assert.ok(read('app-ext/north-world.js').toString().includes(index));
}else{
  writeFileSync('street-walls.bin',bytes);
  writeFileSync('street-wall-cells.txt',index+'\n');
}
console.log(sites.length,'walls,',bytes.length,'bytes');
