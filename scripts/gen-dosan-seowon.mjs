// Reuse the checked-in KO-OP palace survey, shared tile/wood textures and local
// quantization. Use --source=<original.glb> in a shallow checkout. Photographic
// references (Commons, viewed 2026-12-20): Korea-Andong-Dosan_Seowon_3025-06.JPG,
// Korea-Andong-Dosan_Seowon-Jeongyodang-01.jpg and Korea-Andong-Dosan_Seowon-Gwangmyeogsil-01.jpg.
// Four by two bays, ondol room on the left and an open teaching floor. Member
// dimensions, hidden surfaces and terrace levels are estimates, in metres.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {MeshoptDecoder, MeshoptEncoder} from 'meshoptimizer';
import {Color, Vector3} from 'three';
import {readGlb, isWhite, DARK} from './darken-hanok-ridges.mjs';
import {buildGlbBuffer} from './lib/glb-watermark.mjs';
import {markHeritageGlb} from './lib/heritage-watermark.mjs';

const id='palace-kr-dosanseowon', path='public/models/heroes/'+id+'.glb';
const source=process.argv.find(a=>a.startsWith('--source='))?.slice(9);
const {json,bin}=readGlb(source ? fs.readFileSync(source) : execFileSync('git',[
  'show','f31354eb663e12812b9baf1bd1999cc64d3409bf:'+path
]));
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
const compression = v=>v.extensions.EXT_meshopt_compression;
const data=json.bufferViews.map(v=>{
  const e=compression(v), b=Buffer.alloc(v.byteLength);
  MeshoptDecoder.decodeGltfBuffer(b,e.count,e.byteStride,
    bin.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter);
  return b;
});
const [index,pos,norm,uv,colour]=data;
const [atlas,giwa]=json.accessors;
if(atlas.count!==18594 || giwa.count!==3660 || json.accessors[2].count!==10622)
  throw Error('Expected the original Dosan palace export');
const {translation,scale}=json.nodes[0];
const texture=json.materials[0].pbrMetallicRoughness.baseColorTexture.extensions.KHR_texture_transform;
const decode=i=>translation.map((v,k)=>v+pos.readInt16LE(i*8+k*2)*scale[k]/32767);
function frame(x,z,a) {
  const c=Math.cos(a),s=Math.sin(a);
  return {
    world:([u,y,v])=>[x+u*c-v*s,y,z+u*s+v*c],
    local:([u,y,v])=>[(u-x)*c+(v-z)*s,y,(v-z)*c-(u-x)*s]
  };
}
const hall=frame(6.48,-21.96,.071);
const libraries=[[frame(11.73,-1.59,.075),4.22],[frame(-2.25,-2.53,.075),1.29]];
const indices=[],removed=[0,0,0];
for(let i=0;i<atlas.count;i+=3) {
  const tri=[0,1,2].map(j=>index.readUInt16LE(2*(i+j)));
  const vertices=tri.map(decode);
  const inside=(f,w,d,lo,hi)=>vertices.every(p=>{
    const [x,y,z]=f.local(p);
    return Math.abs(x)<w && Math.abs(z)<d && y>=lo && y<hi;
  });
  // Keep the stone terrace, fascia and roof. Remove the closed hall shell
  // and the two solid library bases, including their old front steps.
  if(inside(hall,5.18,2.95,4.70,8.06) || inside(hall,2.46,4.91,1.78,4.15)) {removed[0]++;continue;}
  const k=libraries.findIndex(([f,y])=>inside(f,3.8,3.45,y-3.2,y+.01));
  if(k>=0){removed[k+1]++;continue;}
  indices.push(...tri);
}
console.log('Removed shell and plinth triangles',removed);
if(removed.some(n=>n<45)) throw Error('Palace layout changed');
for(let i=0;i<colour.length;i+=4) {
  if(isWhite(colour,i)) colour.set(DARK,i);
  if(colour[i]===67 && colour[i+1]===9 && colour[i+2]===5) colour.set([49,21,10],i);
}

// Append hard-edged faces to the existing Palace_Atlas draw. Strip V ranges
// follow gen_palaces.py, measured down from the top of the shared JPEG.
const extra=[[],[],[],[]];
let count=json.accessors[2].count;
const wood=0x71482f, dark=0x503021, red=0x853729, stone=0xc6bcab;
function face(f,points,hex,strip=[.991,.993]) {
  const pts=points.map(f.world), [a,b,c]=pts.map(p=>new Vector3(...p));
  const n=b.sub(a).cross(c.sub(a)).normalize().toArray();
  const rgb=new Color(hex).toArray().map(v=>Math.round(v*255));
  const st=[[.002,strip[1]],[.998,strip[1]],[.998,strip[0]],[.002,strip[0]]];
  for(let j=0;j<4;j++){
    const point=pts[j];
    extra[0].push(...point.map((v,k)=>Math.round((v-translation[k])*32767/scale[k])),0);
    extra[1].push(...n.map(v=>Math.round(v*127)),0);
    extra[2].push(...st[j].map((v,k)=>Math.round((v-texture.offset[k])*65535/texture.scale[k])));
    extra[3].push(...rgb,255);
  }
  indices.push(count,count+1,count+2,count,count+2,count+3);
  count+=4;
}
function box(f,l,r,b,t,z,w,hex) {
  const ring=y=>[[l,y,w],[r,y,w],[r,y,z],[l,y,z]];
  const lo=ring(b),hi=ring(t);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    face(f,[lo[i],lo[j],hi[j],hi[i]],hex);
  }
  face(f,hi,hex);
  face(f,lo.reverse(),hex);
}
function post(f,x,z,b,t,r,hex) {
  const pt=(i,y)=>[x+r*Math.cos(i*Math.PI/4),y,z+r*Math.sin(i*Math.PI/4)];
  for(let i=0;i<8;i++) face(f,[pt(i+1,b),pt(i,b),pt(i,t),pt(i+1,t)],hex);
}
const build=(...args)=>box(hall,...args);
const xs=[-4.94,-2.47,0,2.47,4.94];
for(const x of [-1.68,1.68]){
  for(let i=0;i<7;i++){
    const edge=3.52+i*.32;
    build(x-.84,x+.84,1.5,4.49-i*.23,edge,edge+.32,i%2?0xafa08a:0xb8ab96);
  }
}
for(let i=0;i<22;i++){
  const z=-2.75+i*.25;
  build(-5.01,5.01,4.715,4.81,z,z+.243,i%3===1?0x936a45:0x80573a);
}
for(const x of xs){
  for(const z of [-2.71,2.71]){
    build(x-.224,x+.224,4.71,4.94,z-.224,z+.224,stone);
    post(hall,x,z,4.92,8.07,.168,red);
    build(x-.255,x+.255,7.49,7.76,z-.26,z+.26,dark);
    build(x-.38,x+.38,7.74,7.95,z-.31,z+.31,wood);
  }
  build(x-.125,x+.125,7.84,8.06,-2.93,2.93,dark);
}
for(const z of [-2.71,2.71]) build(-5.12,5.12,7.58,7.93,z-.12,z+.12,red);
for(const x of [-4.94,-2.47,4.94]){
  post(hall,x,0,4.78,8.02,.14,wood);
  build(x-.072,x+.072,4.8,8,-2.7,2.66,0xcdbda6);
  build(x-.11,x+.11,5.12,5.24,-2.71,2.7,wood);
}
build(-4.94,4.94,4.8,8,-2.78,-2.63,0xb9aa8e);
function doors(l,r,z,b,t) {
  face(hall,[[l,b,z],[r,b,z],[r,t,z],[l,t,z]],0xfff5e6,[.004,.153]);
  for(let i=0;i<=4;i++){
    const x=l+(r-l)*i/4;
    build(x-.023,x+.023,b,t,z-.02,z+.045,dark);
  }
  for(const y of [b,t]) build(l,r,y-.055,y+.055,z-.04,z+.05,wood);
}
for(let i=0;i<4;i++){
  doors(xs[i]+.08,xs[i+1]-.08,-2.59,4.94,7.28);
  build(xs[i]+.04,xs[i+1]-.04,7.35,7.52,2.645,2.8,wood);
}
build(-4.91,-2.5,4.79,7.62,2.52,2.66,0x984236);
doors(-4.41,-3.00,2.68,4.97,7.26);
build(-.18,2.65,6.87,7.72,2.82,2.985,wood);
build(-.10,2.57,6.94,7.65,2.97,3.015,0xefe0bd);
for(let i=0;i<35;i++){
  const x=-5.87+i*.345;
  build(x-.074,x+.074,8.27+.008*x*x,8.46+.008*x*x,2.75,3.67,dark);
}

for(const [f,y] of libraries){
  const part=(...args)=>box(f,...args);
  part(-2.54,2.54,y-.24,y+.01,-1.51,1.51,wood);
  for(const x of [-2.14,0,2.14]){
    part(x-.1,x+.1,y-.4,y-.2,-1.63,1.63,dark);
    for(const z of [-1.13,1.13]){
      const foot=y-1.47+.21*x-.16*z;
      part(x-.28,x+.28,y-3.16,foot,z-.28,z+.28,stone);
      post(f,x,z,foot-.02,y-.37,.172,dark);
      part(x-.25,x+.25,y-.55,y-.38,z-.21,z+.21,wood);
    }
  }
  for(const z of [-1.48,1.48]){
    for(let i=-6;i<=6;i++)part(i*.41-.032,i*.41+.032,y,y+.6,z-.036,z+.036,red);
    part(-2.52,2.52,y+.55,y+.63,z-.052,z+.052,wood);
  }
  for(const x of [-2.46,2.46]) {
    part(x-.05,x+.05,y+.55,y+.63,-1.46,1.46,wood);
    for(let i=-2;i<=2;i++)part(x-.036,x+.036,y,y+.58,i*.5-.036,i*.5+.036,red);
  }
}

const joined=Buffer.from(Uint16Array.from(indices).buffer);
data[0]=Buffer.concat([joined,index.subarray(giwa.byteOffset)]);
atlas.count=indices.length;
giwa.byteOffset=joined.length;
for(const [k,Type] of [Int16Array,Int8Array,Uint16Array,Uint8Array].entries()){
  data[k+1]=Buffer.concat([data[k+1],Buffer.from(Type.from(extra[k]).buffer)]);
  json.accessors[2+k].count=count;
}
let decoded=0,packed=0;
const blocks=[];
json.bufferViews.forEach((view,i)=>{
  const e=compression(view), bytes=data[i];
  const encoded=i<5 ? MeshoptEncoder.encodeGltfBuffer(bytes,bytes.length/e.byteStride,e.byteStride,e.mode)
    : bin.subarray(e.byteOffset,e.byteOffset+e.byteLength);
  view.byteOffset=decoded;
  view.byteLength=bytes.length;
  decoded+=bytes.length;
  e.count=bytes.length/e.byteStride;
  e.byteOffset=packed;
  e.byteLength=encoded.length;
  const padding=Buffer.alloc((4-encoded.length%4)%4);
  blocks.push(encoded,padding);
  packed+=encoded.length+padding.length;
});
json.buffers[0].byteLength=packed;
json.buffers[1].byteLength=decoded;
fs.writeFileSync(path,buildGlbBuffer(json,Buffer.concat(blocks)));
console.log('Dosan Seowon',markHeritageGlb(id,path),'bytes',(atlas.count+giwa.count)/3,'triangles');
