// Songdo IBS Tower. KR -61,37 #6, OpenStreetMap contributors (ODbL).
// The off-axis points of the two broad wings are retained at street level.
import {ShapeUtils,Vector2} from 'three';
import {PNG} from 'pngjs';
import {createHeritageBuilder,addBox,addQuad,addStrut,mulberry32,BUCKET} from './lib/heritage-park-kit.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const id='songdo-ibs',x=-30356,z=18703,top=155,peak=141,deck=9,rows=33;
const plan=[[-8.3,-23.6],[-31.9,-17.4],[-26.9,-6.8],[-28.1,-4.5],[-4.5,45.4],
  [13.5,21.8],[29.3,16.2],[24.8,7.9],[25.9,6.3],[1.2,-41.6]];
const b=createHeritageBuilder({emissive:[1,1,1],waterOpts:{rough:.25,metal:.3}});
const steel=0xa1b3bb,ink=0x1c3040,slate=0x465e6d,uv=[];
const beam=(a,c,r=.13,color=steel)=>addStrut(b,a,c,r,color);
const cap=plan.map(([u,v])=>149+.17*u-.028*v);
let col=0;
for(let i=0;i<plan.length;i++){
  const j=(i+1)%plan.length,[a,c]=plan[j],[e,f]=plan[i],len=Math.hypot(e-a,f-c);
  const p=(s,h,d=0)=>[a+(e-a)*s+d*(f-c)/len,h,c+(f-c)*s-d*(e-a)/len];
  const panel=(l,r,y,h,d,color,m=0)=>addQuad(b,p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),color,m);
  const rim=(s,dy=0,d=0)=>p(s,cap[j]*(1-s)+cap[i]*s+dy,d);
  const bays=Math.max(1,Math.round(len/2.6));
  panel(0,1,-8,deck,0,ink);
  for(let k=0;k<bays;k++){
    const l=k/bays,r=(k+1)/bays;
    const lobby=(i===4||i===0)&&k>0&&k<bays-1;
    const lit=lobby||(k+2*i)%5===1;
    panel(l,r,.42,4.5,.08,lit?0xbaad84:0x415969,lit?BUCKET.GLOW:0);
    panel(l,r,5,7.8,.08,lobby?0xbaad84:0x415969,lobby?BUCKET.GLOW:0);
    panel(l,r,3.4,3.56,.14,ink);
    beam(p(l,-1,.22),p(l,deck,.22),.14);
  }
  panel(0,1,4.6,5,.23,ink);
  panel(0,1,8.1,deck,.26,steel);

  if(i===4||i===0){
    // A cantilevered canopy above two revolving doors.
    addQuad(b,p(.1,5.3),p(.9,5.3),p(.9,5.3,5),p(.1,5.3,5),0x6389a0);
    beam(p(.1,5.3,5),p(.9,5.3,5),.22);
    for(let k=0;k<=8;k++){
      const s=.1+k*.1;
      beam(p(s,5.3),p(s,5.3,5),.11);
      if(k%2===0)beam(p(s,8.2),p(s,5.3,4.6),.052);
    }
    for(const s of [.18,.82])beam(p(s,-1,4.4),p(s,5.3,4.4),.2);
    for(const s of [.36,.64]){
      const door=(theta,y)=>p(s+1.72*Math.cos(theta)/len,y,2+1.72*Math.sin(theta));
      for(let k=0;k<16;k++){
        const t=k*Math.PI/8,h=t+Math.PI/8;
        beam(door(t,3.6),door(h,3.6),.13);
        if(k%4===0){
          beam(door(t,0),door(t,3.6),.058);
          addQuad(b,p(s,0,2),p(s,3.54,2),door(t,3.54),door(t,0),0x506e81);
        }
      }
    }
  }
  const left=col/128,right=(col+bays)/128,t=1-(rows*12-.5)/512;
  panel(0,1,deck,peak,0,i===5||i===0?0xc7ddeb:0xa5c3dd,BUCKET.WATER);
  uv.push(left,1-.5/512,left,t,right,t,right,1-.5/512);
  col+=bays;
  for(let k=0;k<bays;k++)beam(p(k/bays,deck,.08),p(k/bays,peak,.08),.065,slate);
  for(let k=0;k<rows;k++){
    const y=deck+k*4;
    panel(0,1,y,y+.24,.11,ink);
  }
  // A silver-edged taper separates the darker blue blade from the
  // alternating double-height glazing facing Central Park.
  if(i===4||i===9){
    const edge=(y,side)=>p(.05+side*(.32-.00225*(y-deck)),y,.46);
    addQuad(b,edge(deck,0),edge(113,0),edge(113,1),edge(deck,1),slate);
    for(const s of [0,1])beam(edge(deck,s),edge(113,s),.28);
    for(let y=deck;y<113;y+=4)beam(edge(y,0),edge(y,1),.11);
    beam(edge(113,0),edge(113,1),.27);
  }
  if(i===5||i===0){
    for(let y=deck+8;y<124;y+=12){
      panel(0,1,y,y+5,.18,ink);
      panel(0,1,y+5,y+5.42,.23,steel);
    }
  }
  addQuad(b,p(0,peak),rim(0),rim(1),p(1,peak),0x658092);
  beam(rim(0),rim(1),.21);
  for(let h=1;h<4;h++)beam(rim(0,-h,.12),rim(1,-h,.12),.085,slate);
  for(let k=0;k<bays;k++)beam(p(k/bays,peak,.14),rim(k/bays,0,.14),.11);
}
if(col>128)throw Error('IBS facade UV overflow');
for(const tri of ShapeUtils.triangulateShape(plan.map(v=>new Vector2(...v)),[])){
  b.pushTri(0,...tri.reverse().map(i=>[plan[i][0],peak,plan[i][1]]),slate);
}
addBox(b,-8,8,peak,top,-10,6,slate);
for(let k=1;k<10;k++)addBox(b,-8.22,8.22,peak+k*1.36,peak+k*1.36+.24,-10.22,6.22,steel);
// Roof terrace with planting beds separated from the central machinery.
const gardenRandom=mulberry32(155);
for(const [a,c] of [[-10,12],[-5,12],[0,12],[5,12],[10,12],[-12,-9],[-12,-3],[-12,3]]){
  addBox(b,a-2.2,a+2.2,peak,peak+.65,c-1.7,c+1.7,0x977e61);
  for(let k=-1;k<=1;k++){
    const h=peak+1.04+gardenRandom()*1.1,u=a+k*1.33;
    addBox(b,u-.65,u+.65,peak+.65,h,c-1.36,c+1.36,k?0x427255:0x5c8251);
  }
}
for(const a of [-4,3]){
  addBox(b,a-2.9,a+2.9,peak,peak+.42,16,17.5,0xaa8a67);
  for(const u of [a-2.4,a+2.4])beam([u,peak,16],[u,peak+2.8,16],.09);
  for(let k=0;k<9;k++)beam([a-2.8,peak+2.8,15+k*.36],[a+2.8,peak+2.8,15+k*.36],.085);
}
for(const i of [1,4,6,9]){
  const [a,c]=plan[i];
  addBox(b,a-.35,a+.35,cap[i],cap[i]+.61,c-.35,c+.35,0xe42419,BUCKET.GLOW);
}

// Cool tenant lights in short runs, warm lobby and separate red beacons.
const day=new PNG({width:512,height:512}),night=new PNG({width:512,height:512});
const random=mulberry32(18703);
for(let r=0;r<rows;r++)for(let k=0;k<128;k+=4){
  const occupied=random()<(r===31?.83:.16);
  const light=random()<.78?[116,239,255]:[255,216,153];
  for(let n=0;n<4;n++){
    const lit=occupied&&random()>.11,tint=Math.floor(random()*16);
    for(let u=0;u<4;u++)for(let v=0;v<12;v++){
      const offset=((511-r*12-v)*512+(k+n)*4+u)*4;
      const edge=!u||v<2,c=tint+r*.92;
      day.data.set(edge?[49,84,117,255]:[41+c,89+c,130+c,255],offset);
      night.data.set(lit&&!edge?[...light.map(x=>x*(v===10?1:v>8?.7:.46)),255]:[3,7,13,255],offset);
    }
  }
}
for(let k=0;k<512*96;k++)night.data.set(k%512<256?[255,21,8,255]:[240,183,105,255],k*4);
const far=[['f',0,-8,0,31,34,31,34,peak+8,6,.42,0x345877],
  ['f',0,peak,0,29,31,26,28,top-peak,6,.42,0x7893a4]];
await writeOffice({id,name:'송도 IBS타워',title:'Songdo IBS Tower',x,z,top,deck,plan,coll:[{pts:plan,h:top}],
  far,walls:[2,10],radius:52,b,uv,day,night,
  notes:'Original geometry by scripts/gen-songdo-ibs.mjs. Outline from OpenStreetMap contributors (ODbL). Height and floors from https://ko.wikipedia.org/wiki/송도_IBS타워. Facade, roof garden and lights estimated.'});
