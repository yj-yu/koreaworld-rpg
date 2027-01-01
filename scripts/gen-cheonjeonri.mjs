// Cheonjeonri, Ulju. Reference only: Commons Amlou2518 울주 천전리 각석.jpg.
// 9.5 m by 2.7 m, 15 degree forward rake. Original illustrative motifs,
// not an epigraphic transcription or a photographic reproduction.
import sharp from 'sharp';
import {NodeIO} from '@gltf-transform/core';
import {weld} from '@gltf-transform/functions';
import {addBlob,addQuad,createHeritageBuilder,exportHeritageGlb,mulberry32} from './lib/heritage-park-kit.mjs';
import {stoneWash} from './lib/stone-wash.mjs';
import {finishStone} from './lib/stone-grain.mjs';

const id='ancient-ulsan-cheonjeonri';
const b=createHeritageBuilder({waterOpts:{metal:0,rough:.94}});
const rand=mulberry32(147);
const {sin,cos,floor}=Math;
const W=2048,H=512;
let marks='';
function line(path,width=2){
  marks+='<path d="'+path+'" stroke-width="'+width+'"/>';
}
function motif(x,y,k,draw){
  marks+='<g transform="translate('+x+' '+y+') scale('+k+')">';
  draw();
  marks+='</g>';
}
function deer(){
  line('M0 13 Q15 6 34 12 L44 -3 L55 -3 L55 0 L48 2 L39 22 Q28 28 5 22 Z M4 21 L0 38 M10 22 L13 37 M32 23 L34 39 M38 21 L46 36 M1 14 L-4 9 M46 -3 L41 -15 M42 -10 L37 -12 M46 -4 L50 -13 L48 -17 M50 -13 L56 -16',2.6);
  for(let i=5;i<34;i+=4)line('M'+i+' 12l-2 10',2.8);
}
function rider(){
  line('M0 8 L24 8 L30 0 L36 2 L32 4 L26 13 L4 14 Z M4 13 L1 24 M6 13 L11 24 M22 14 L20 25 M26 13 L32 23 M0 8 L-4 17 M14 7 L14 -4 M11 -5 L11 -10 L17 -10 L17 -5 Z M14 0 L24 3 L30 0 M18 2 L22 -15',1.65);
}
for(const a of [[85,130,1.22],[178,146,.83],[573,92,1.06],[656,109,.9],[732,104,.72],[1254,166,1.14],[1351,141,.86]])motif(...a,deer);
for(const a of [[294,92,.86],[390,103,1.24],[472,89,.85],[813,166,.84],[911,158,1.16],[1020,143,.97],[1099,143,.68],[1530,148,1.08],[1640,148,1.26],[1750,146,.93],[1860,152,.98]]){
  motif(...a,()=>{for(const r of [18,30,42])line('M0 '+(-r)+' L'+r+' 0 L0 '+r+' L'+(-r)+' 0 Z',2.7)});
}
for(const [x,y] of [[364,198],[596,197],[1160,73],[1222,68],[1431,186],[1840,250]]){
  for(const r of [8,17,26])marks+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+r*.84+'" stroke-width="2.6"/>';
}
for(let j=0;j<4;j++)for(const x of [486,1450,1930]){
  line('M'+(x+j*7)+' 48 q-14 18 0 36 t0 36 t0 36 t0 36',2.3);
}
for(let j=0;j<7;j++)motif(648+j*48+6*sin(j*4),329-8*sin(j),.81+.13*cos(j*3),rider);
for(const x of [408,1190]){
  motif(x,369,1,()=>{
    line('M0 -12 Q50 13 117 -14 L97 8 L24 9 Z M50 -3 V-44 L76 -33 L50 -26');
    for(let i=14;i<110;i+=11)line('M'+i+' -7 l-4 -12 m-3 0 l6 -1 m-1 15 l11 21',1.6);
  });
}
// Short year designations only. No invented continuous historical text.
for(const [x,year] of [[1050,'乙巳年'],[1114,'己未年']]){
  [...year].forEach((c,j)=>{marks+='<text x="'+x+'" y="'+(300+j*26)+'" font-family="Noto Serif CJK KR" font-size="24" fill="white" stroke="none">'+c+'</text>'});
}
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="512"><g fill="none" stroke="white" stroke-linejoin="round" stroke-linecap="round">'+marks+'</g></svg>';
const cut=await sharp(Buffer.from(svg)).ensureAlpha().extractChannel(3).blur(.57).raw().toBuffer();
const values=Float32Array.from({length:65536},()=>rand()-.5);
const at=(x,y)=>values[(x&255)+((y&255)<<8)];
function noise(x,y){
  const u=floor(x),v=floor(y),a=x-u,d=y-v;
  return (1-d)*((1-a)*at(u,v)+a*at(u+1,v))+d*((1-a)*at(u,v+1)+a*at(u+1,v+1));
}
const pixels=Buffer.alloc(W*H*3);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=x+W*y, u=x+.21*y+noise(x/32,y/16)*11;
  const v=y+.037*x+noise(x/46,y/29)*13;
  const mottling=noise(u/118,v/75), streak=noise(u/12,v/137);
  const mineral=noise(u/89,v/8)+.4*noise(u/37,v/3);
  const joint=Math.min(Math.abs(noise(u/162,v/107)),Math.abs(noise(u/302,v/45)));
  const patina=43*mottling+26*mineral+25*streak+13*noise(x/4,y/4)+24*(rand()-.5)
    -(joint<.005?12:0)-45*(y/H)**9;
  const tool=cut[i]/255*(.84+.45*noise(x/14,y/14)), bevel=((cut[i-W-1]||0)-(cut[i+W+1]||0))/255;
  const tone=patina-tool*(30+23*rand())+bevel*42;
  const green=noise(u/185,v/119)*45;
  [166+tone-green,142+tone,107+tone+green*.4].forEach((c,k)=>pixels[3*i+k]=Math.max(0,Math.min(255,c)));
}
// Stack the two halves with replicated gutters for mipmaps.
const atlas=Buffer.alloc(1024*1024*3);
for(let side=0;side<2;side++)for(let y=0;y<512;y++)for(let x=0;x<1024;x++){
  const source=(side*1024+Math.round(Math.max(0,Math.min(1,(x-4)/1015))*1023)
    +W*Math.round(Math.max(0,Math.min(1,(y-4)/503))*511))*3;
  atlas.set(pixels.subarray(source,source+3),3*((side*512+y)*1024+x));
}
const surface=await sharp(atlas,{raw:{width:1024,height:1024,channels:3}}).jpeg({quality:90}).toBuffer();
const uv=[],nx=96,ny=27;
const vertex=(i,j)=>{
  const u=i/nx,v=j/ny;
  const x=u*9.5-4.75+.16*(.5-v)*Math.abs(2*u-1)**6;
  const h=j/10+.14*(v**7+(1-v)**7)*noise(i*.39,j)+.077*sin(12*u)*v**5;
  const depth=.034*noise(x*4,h*4)+.078*noise(x*1.4,h*1.3)+.04*sin(x*2.8);
  return [x,.21+h,Math.tan(Math.PI/12)*h+depth];
};
const rock=0x716552;
for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  const corners=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];
  addQuad(b,...corners.map(([x,y])=>vertex(x,y)),0xffffff,1);
  const side=i<nx/2?0:1;
  for(const [x,y] of corners)uv.push((4.5+(2*x/nx-side)*1015)/1024,(side*512+4.5+(1-y/ny)*503)/1024);
}
// Continuous fractured cap, ends and buried back of outcrop.
for(let i=0;i<nx;i++){
  const cap=k=>[k/nx*9.5-4.75,3.16+.24*sin(k*.14)+.14*noise(k*.33,1),-1.28];
  const foot=k=>[k/nx*9.5-4.75,-2,-2.19];
  addQuad(b,vertex(i,ny),vertex(i+1,ny),cap(i+1),cap(i),rock);
  addQuad(b,cap(i),cap(i+1),foot(i+1),foot(i),0x625c54);
  addQuad(b,vertex(i,0),vertex(i+1,0),[(i+1)/nx*9.5-4.75,-2,0],[i/nx*9.5-4.75,-2,0],rock);
  if(i===0||i===nx-1){
    const k=i===0?0:nx;
    addQuad(b,vertex(k,0),vertex(k,ny),cap(k),foot(k),rock);
    b.pushTri(0,vertex(k,0),foot(k),[k/nx*9.5-4.75,-2,0],rock);
  }
}
function stone(x,y,z,rx,ry,rz,hex){
  addBlob(b,{x,y,z,rx,ry,rz,hex,jit:.21,sub:1,seed:floor(rand()*1e7)});
}
for(const s of [-1,1])for(let i=0;i<4;i++){
  stone(s*(5.46+i*.74),.7,-.76-i*.43,1.24,2.5-.29*i,1.39,0x665e59);
}
for(let i=0;i<11;i++){
  stone(i-.5*10,2.87+.22*sin(i),-1.37,.92,.45+rand()*.31,1,rock);
  stone(i-5,-.09,.48,.73,.24,.47,0x999081);
}
for(let i=0;i<26;i++){
  const x=rand()*12-6,z=1+rand()*.6;
  stone(x,-.24*z-.06,z,.21+rand()*.29,.15,.22,0x887967);
}
const outPath='public/models/heroes/'+id+'.glb';
console.log(await exportHeritageGlb(b,{prefix:id,outPath}));
const io=new NodeIO(),doc=await io.read(outPath);
stoneWash(doc,5,10,[.19,.16,.13]);
finishStone(doc);
const face=doc.getRoot().listMeshes()[1].listPrimitives()[0];
const tex=doc.createTexture('Weathered shale and incisions').setImage(surface).setMimeType('image/jpeg');
face.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setBuffer(doc.getRoot().listBuffers()[0]).setArray(new Float32Array(uv)));
face.getMaterial().setName('Cheonjeonri engraved face').setBaseColorTexture(tex)
  .setEmissiveTexture(tex).setEmissiveFactor([.19,.155,.115]).setExtras({receiveShadow:true});
await doc.transform(weld());
await io.write(outPath,doc);
