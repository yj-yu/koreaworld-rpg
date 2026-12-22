// KNN Tower, Centum City. KR 379,531 #12, OpenStreetMap way 421026817.
// OpenStreetMap contributors (ODbL). See audit/regional-landmarks/busan-knn.md.
import {ShapeUtils,Vector2} from 'three';
import {PNG} from 'pngjs';
import {createHeritageBuilder,addBox,addQuad,addStrut,mulberry32,BUCKET} from './lib/heritage-park-kit.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const id='busan-knn',x=189742,z=265661,top=141,roof=124,peak=118,deck=25,rows=23;
const plan=[[1.6,-25.8],[9.2,-30.8],[52,31.4],[10.4,59],[-11.8,23.8],[-20.4,5.2],[-37.2,-20.8],[-7.8,-39.5]];
const b=createHeritageBuilder({emissive:[1,1,1],waterOpts:{rough:.27,metal:.27}});
const steel=0x95a7b0,stone=0xd7d0bd,ink=0x1b2a3a,slate=0x455664,uv=[];
const beam=(a,c,r=.14,color=steel)=>addStrut(b,a,c,r,color);
const box=(...args)=>addBox(b,...args);
const angle=Math.atan2(.835,.55),cos=Math.cos(angle),sin=Math.sin(angle);
const pt=(u,h,v)=>[cos*u-sin*v,h,sin*u+cos*v];
const outline=[[-35,-13],[27,-13],[27,14],[-35,14]].map(([u,v])=>{
  const [a,,c]=pt(u,0,v);
  return [a,c];
});
function cap(shape,y,color){
  for(const tri of ShapeUtils.triangulateShape(shape.map(v=>new Vector2(...v)),[])){
    b.pushTri(0,...tri.reverse().map(i=>[shape[i][0],y,shape[i][1]]),color);
  }
}
function edges(shape,visit){
  for(let i=0;i<shape.length;i++){
    const [a,c]=shape[i],[e,f]=shape[(i+1)%shape.length],len=Math.hypot(e-a,f-c);
    const p=(s,y,d=0)=>[a+s*(e-a)+d*(f-c)/len,y,c+s*(f-c)-d*(e-a)/len];
    const strip=(l,r,y,h,d,color,m=0)=>addQuad(b,p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),color,m);
    visit(i,len,p,strip);
  }
}
const shop=mulberry32(531);
cap(plan,deck,slate);
edges(plan,(i,len,p,strip)=>{
  strip(0,1,-9,deck,0,slate);
  const n=Math.ceil(len/4.8);
  for(let j=0;j<n;j++){
    const l=j/n,r=(j+1)/n;
    beam(p(l,-5,.18),p(l,deck,.18),.24);
    for(let k=0;k<5;k++){
      const lit=shop()<(k?.2:.61),y=k*5;
      strip(l,r,y+.35,y+4.32,.09,lit?0xb8ac89:0x385468,lit?BUCKET.GLOW:0);
      strip(l,r,y+3.54,y+3.73,.14,ink);
    }
  }
  for(let j=1;j<=5;j++)strip(0,1,j*5-.9,j*5,.26,stone);
  // Pale studio cladding with a narrow horizontal reveal and service grilles.
  if(len>20){
    strip(0,1,9,24.9,.34,stone);
    strip(.04,.95,14,15.25,.38,ink);
    for(let k=1;k<n;k++)strip(k/n-.002,k/n+.002,9,25,.4,steel);
    for(let k=0;k<7;k++)strip(.21,.52,19+k*.38,19.22+k*.38,.41,slate);
    for(let k=0;k<2;k++)strip(0,1,10+k*7,10.11+k*7,.43,steel);
  }
  if(i!==2)return;
  // South forecourt is about four metres below the terrain at the anchor.
  strip(.24,.76,-5,8.5,.46,ink);
  for(let k=0;k<12;k++){
    const l=.25+k/24;
    strip(l,l+.038,-4.6,3.8,.54,0x938067,BUCKET.GLOW);
    strip(l,l+.038,4.1,7.7,.54,0x40576b);
    strip(l,l+.038,-.72,-.45,.59,slate);
    beam(p(l,-5,.66),p(l,8,.66),.11);
  }
  addQuad(b,p(.22,2.2),p(.78,2.2),p(.78,2.2,5),p(.22,2.2,5),steel);
  addQuad(b,p(.22,2.1),p(.22,2.1,5),p(.78,2.1,5),p(.78,2.1),ink);
  strip(.22,.78,2.05,2.58,5,steel);
  strip(.22,.78,2.14,2.27,5.03,0xe2c487,BUCKET.GLOW);
  for(let j=0;j<=8;j++){
    const t=.22+.07*j;
    beam(p(t,2.3),p(t,2.3,5),.13);
    if(j%2===0)beam(p(t,6,.56),p(t,2.25,4.8),.09);
  }
});
let col=0;
cap(outline,peak,slate);
edges(outline,(i,len,p,strip)=>{
  const bays=Math.round(len/2);
  strip(0,1,deck,peak,0,0xffffff,BUCKET.WATER);
  const left=col/128,right=(col+bays)/128,t=1-(rows*12-.5)/512;
  uv.push(left,1-.5/512,left,t,right,t,right,1-.5/512);
  col+=bays;
  for(let j=0;j<rows;j++){
    const y=deck+(peak-deck)*j/rows;
    strip(0,1,y,y+.21,.09,steel);
  }
  // Clip the facade diagonals at the edges rather than projecting past
  // the four corners. Spacing is measured in metres on each elevation.
  for(let a=-48;a<len;a+=8){
    const lo=Math.max(0,-a/42),hi=Math.min(1,(len-a)/42);
    if(hi<=lo)continue;
    const point=t=>p((a+42*t)/len,deck+t*(peak-deck),.23);
    beam(point(lo),point(hi),.27,ink);
  }
  for(let a=-48;a<len;a+=8){
    const lo=Math.max(0,-a/42),hi=Math.min(1,(len-a)/42);
    if(hi<=lo)continue;
    const point=t=>p(1-(a+42*t)/len,deck+t*(peak-deck),.14);
    beam(point(lo),point(hi),.098,steel);
  }
  const n=Math.ceil(len/4);
  for(let j=0;j<n;j++){
    beam(p(j/n,peak),p(j/n,roof),.21);
    beam(p(j/n,peak),p((j+1)/n,roof),.14);
  }
  strip(0,1,peak+2,roof,-.42,0x879196);
  const [a,,c]=p(0,roof);
  box(a-.28,a+.28,roof-.32,roof+.21,c-.28,c+.28,0xf03925,BUCKET.GLOW);
  for(let j=1;j<=4;j++)beam(p(0,peak+j*1.45),p(1,peak+j*1.45),.19);
});
if(col>128)throw Error('Window atlas overflow');
const [mx,,mz]=pt(8,0,1);
const mast=(i,y,r)=>[mx+r*Math.cos(i*Math.PI/2),y,mz+r*Math.sin(i*Math.PI/2)];
for(let i=0;i<4;i++){
  beam(mast(i,peak,2.5),mast(i,138,1),.23);
  for(let j=0;j<8;j++){
    const at=(i,j)=>mast(i,peak+j*2.5,2.5-j*1.5/8);
    beam(at(i,j),at(i+1,j),.15);
    beam(at(i,j),at(i+1,j+1),.11);
  }
}
for(const y of [124,132,137]){
  const r=y===124?3:2;
  box(mx-r,mx+r,y,y+.48,mz-r,mz+r,slate,0,{bottom:true});
  for(let i=0;i<4;i++){
    const rim=(j,h)=>mast(j+.5,h,r*1.39);
    beam(rim(i,y+.48),rim(i,y+1.47),.11);
    beam(rim(i,y+1.47),rim(i+1,y+1.47),.095);
  }
}
for(const u of [-26,-17,-8,19]){
  const [a,,c]=pt(u,peak,0);
  box(a-3,a+3,peak,peak+3,c-3,c+3,steel);
  for(let j=0;j<9;j++)box(a-2.7,a+2.7,peak+3,peak+3.1,c-2.7+j*.6,c-2.36+j*.6,ink);
}
box(mx-.26,mx+.26,peak,140.5,mz-.26,mz+.26,steel);
box(mx-.36,mx+.36,140.5,top,mz-.36,mz+.36,0xf03925,BUCKET.GLOW);
// Cool tenant lights in short runs, warm lobby and separate red beacons.
const day=new PNG({width:512,height:512}),night=new PNG({width:512,height:512});
const random=mulberry32(265661);
for(let r=0;r<rows;r++)for(let k=0;k<128;k+=4){
  const occupied=random()<(r===21?.76:.23);
  const light=random()<.78?[153,220,255]:[255,216,153];
  for(let n=0;n<4;n++){
    const lit=occupied&&random()>.11,tint=Math.floor(random()*16);
    for(let u=0;u<4;u++)for(let v=0;v<12;v++){
      const offset=((511-r*12-v)*512+(k+n)*4+u)*4;
      const edge=!u||v<2,c=tint+r*1.74;
      day.data.set(edge?[79,102,119,255]:[81+c,107+c,121+c,255],offset);
      night.data.set(lit&&!edge?[...light.map(x=>x*(v===10?1:v>8?.7:.46)),255]:[3,7,13,255],offset);
    }
  }
}
for(let k=0;k<512*96;k++)night.data.set(k%512<256?[255,21,8,255]:[240,183,105,255],k*4);
const [cx,,cz]=pt(-4,0,.5);
const far=[['b',cx,-9,cz,62,peak+9,27,-angle,0x587084],
  ['b',cx,peak,cz,62,roof-peak,27,-angle,steel],
  ['b',mx,roof,mz,2.5,top-roof,2.5,0,ink]];
await writeOffice({id,name:'부산 KNN타워',title:'Busan KNN Tower',gu:'부산 해운대구',dem:27.4,
  x,z,top,deck,plan,coll:[{pts:plan,h:deck},{pts:outline,h:roof}],far,walls:[2,10,10],
  radius:65,b,uv,day,night,glassShadow:true,
  notes:'Original procedural geometry by scripts/gen-busan-knn.mjs. Outline and roof from OpenStreetMap contributors (ODbL), way 421026817. Overall height from https://ko.wikipedia.org/wiki/KNN타워. Upper plan, entrance, equipment and night lighting estimated.'});
