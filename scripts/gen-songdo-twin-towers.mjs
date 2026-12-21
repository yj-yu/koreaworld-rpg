// Songdo POSCO E&C Tower. KR -61,38 #14, map tiles (V-World and Overture Maps, including OpenStreetMap contributors, ODbL).
// See audit/regional-landmarks/songdo-twin-towers.md for references and estimates.
import {writeOffice} from './lib/songdo-office.mjs';
import {ShapeUtils,Vector2} from 'three';
import {PNG} from 'pngjs';
import {createHeritageBuilder,addQuad,addStrut,mulberry32,BUCKET} from './lib/heritage-park-kit.mjs';

const id='songdo-twin-towers',name='송도 포스코 E&C 타워',title='Songdo POSCO E&C Tower';
const x=-30332,z=19312,deck=26,peak=174,top=185;
const plan=[[-31.4,6.1],[-47.6,-24.4],[-26.5,-35.5],[-30.6,-42.6],[-18,-49.6],[-23.2,-56.2],
  [-10.4,-68],[16,-18.7],[13,-16.8],[60.1,63.5],[58.5,68.1],[30.1,83.2],[26.9,79.9],[-6.1,12.2],[-16.9,-1.5]];
const b=createHeritageBuilder({emissive:[1,1,1],waterOpts:{rough:.27,metal:.28}});
const steel=0x95a5ae,ink=0x233444,slate=0x415362;
const lobbyRandom=mulberry32(30332);
const uv=[],coll=[{pts:plan,h:deck}],far=[];
const beam=(a,c,r=.12,color=steel,mat=0)=>addStrut(b,a,c,r,color,mat);
const strip=(p,a,c,y,h,d,color,mat=0)=>addQuad(b,p(a,y,d),p(a,h,d),p(c,h,d),p(c,y,d),color,mat);

// Five-storey common base, including the short returns at the north end.
for(const tri of ShapeUtils.triangulateShape(plan.map(v=>new Vector2(...v)),[])){
  b.pushTri(0,...tri.reverse().map(i=>[plan[i][0],deck,plan[i][1]]),slate);
}
for(let i=0;i<plan.length;i++){
  const [a,c]=plan[i],[e,f]=plan[(i+1)%plan.length],len=Math.hypot(e-a,f-c);
  const p=(s,h,d=0)=>[a+s*(e-a)+d*(f-c)/len,h,c+s*(f-c)-d*(e-a)/len];
  strip(p,0,1,-7,deck,0,ink);
  const n=Math.ceil(len/5);
  for(let j=0;j<n;j++){
    const l=j/n,r=(j+1)/n;
    beam(p(l,-1,.38),p(l,deck,.38),.22,steel);
    beam(p((l+r)/2,0,.19),p((l+r)/2,deck,.19),.084,ink);
    const foyer=i===8&&j>=2&&j<=7;
    for(let k=0;k<5;k++){
      const y=k*5+.64,lit=foyer||(!k&&len>15)||lobbyRandom()<.21;
      strip(p,l+.04/n,r-.04/n,y,y+3.9,.09,lit?0xd5b88c:0x57717e,lit?BUCKET.GLOW:0);
      if(lit)strip(p,l,r,y+2.6,y+2.81,.14,slate);
    }
  }
  if(i===6||i===8){
    // Raked outer frame above a steel and glass entrance canopy.
    for(const s of [.03,.34,.66,.97]){
      const end=s<.5?s-.026:s+.026;
      beam(p(s,-1,.64),p(end,deck,2.85),.37,steel);
      beam(p(end,deck,2.85),p(end,deck,0),.28,steel);
    }
    for(let k=1;k<=5;k++)beam(p(0,k*5,.64+k*.44),p(1,k*5,.64+k*.44),.17,steel);
    const l=i===8?.11:.36,r=i===8?.43:.83;
    addQuad(b,p(l,5),p(r,5),p(r,5,6),p(l,5,6),0x698698);
    beam(p(l,5,6),p(r,5,6),.27,steel);
    for(let j=0;j<=7;j++){
      const s=l+(r-l)*j/7;
      beam(p(s,5),p(s,5,6),.14);
      if(j%3===0)beam(p(s,0,5.6),p(s,5,5.6),.21);
    }
    for(let j=1;j<=3;j++){
      const s=l+(r-l)*j/4;
      strip(p,s-.02,s+.02,0,3.8,.52,slate);
      beam(p(s,0,.6),p(s,3.8,.6),.08);
    }
  }
  for(let k=1;k<=5;k++)strip(p,0,1,k*5-.5,k*5+.45,.32,steel);
  beam(p(0,deck,.2),p(1,deck,.2),.24);
}

// Local u increases south along the pair. Positive v points to the park.
const point=(u,h,v)=>[.47*u+.882666*v,h,.882666*u-.47*v];
const outline=[[-21,16],[21,16],[21,-16],[-21,-16]];
const rows=34;
for(const [index,center] of [-28,43].entries()){
  const sense=index?1:-1;
  const at=(u,h,v)=>point(center+u,h,v+4);
  const floor=outline.map(([u,v])=>at(u,deck,v));
  // Both slabs project beyond the surveyed podium. Close the underside
  // and keep the streets below them walkable, even before the GLB arrives.
  const low=deck-.06;
  addQuad(b,...floor.map(([a,,c])=>[a,low,c]),slate);
  coll.push({pts:floor.map(([a,,c])=>[a,c]),low,h:top});
  const [cx,,cz]=at(0,0,0);
  far.push(['f',cx,-5,cz,26,24,26,24,peak+5,4,.29,0x365475],
    ['f',cx,peak,cz,26,24,24,22,top-peak,4,.29,0x56768c]);
  const rim=outline.map(([u,v])=>at(u,top-.32-(u*sense<0?5:0)-(v>0?4:0),v));
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    const [a,c]=outline[i],[e,f]=outline[j],len=Math.hypot(e-a,f-c);
    const p=(s,h,d=0)=>at(a+s*(e-a)-d*(f-c)/len,h,c+s*(f-c)+d*(e-a)/len);
    strip(p,0,1,deck,peak,0,0xffffff,BUCKET.WATER);
    const left=(index*4+i)/8,right=left+1/8,t=1-(rows*12-.5)/512;
    uv.push(left,1-.5/512,left,t,right,t,right,1-.5/512);
    for(let k=0;k<rows;k++){
      const y=deck+k*(peak-deck)/rows;
      strip(p,0,1,y,y+.32,.11,slate);
    }
    beam(p(0,deck),rim[i],.25);
    addQuad(b,p(0,peak),rim[i],rim[j],p(1,peak),ink);
    beam(rim[i],rim[j],.17);
    for(let k=1;k<4;k++){
      const s=k/4,h=rim[i][1]*(1-s)+rim[j][1]*s;
      beam(p(s,peak),p(s,h),.13,slate);
    }
    // Inward service strip facing the lake, mirrored between the towers.
    if(i===0||i===2){
      const inner=(index===0)===(i===0)?1:0;
      const boundary=y=>inner?1-.18*(y-deck)/(peak-deck):.18*(y-deck)/(peak-deck);
      const edge=(y,d)=>p(boundary(y),y,d);
      addQuad(b,p(inner,deck,.21),p(inner,peak,.21),edge(peak,.21),edge(deck,.21),ink);
      beam(edge(deck,.26),edge(peak,.26),.17,steel);
      for(let k=0;k<rows;k++){
        const y=deck+k*(peak-deck)/rows;
        strip(p,Math.min(inner,boundary(y+.67)),Math.max(inner,boundary(y+.67)),y,y+.67,.27,steel);
      }
      const d=inner?1:-1;
      for(const y of [deck+1,101]){
        beam(p(1-inner,y,.38),p(1-inner+d*.8,y+72,.38),.21,0x8bc6dc,BUCKET.GLOW);
      }
    }
  }
  addQuad(b,...floor.map(([a,,c])=>[a,peak,c]),ink);
  // Equipment banks and the inclined lattice visible above the office floors.
  for(const u of [-10,0,10]){
    for(let k=0;k<6;k++)beam(at(u-3.4,peak+.3+k*.46,1),at(u+3.4,peak+.3+k*.46,1),.2,steel);
    for(const side of [-1,1])beam(at(u+side*3.5,peak,1),at(u+side*3.5,peak+3,1),.24,slate);
    addQuad(b,at(u-3.5,peak+3,1),at(u+3.5,peak+3,1),at(u+3.5,peak+3,-6),at(u-3.5,peak+3,-6),steel);
  }
  const mix=(i,j,t)=>rim[i].map((v,k)=>v*(1-t)+rim[j][k]*t);
  for(const t of [.25,.5,.75]){
    beam(mix(0,1,t),mix(3,2,t),.18);
    beam(mix(0,3,t),mix(1,2,t),.18);
  }
  beam(rim[0],rim[2],.31);
  beam(rim[1],rim[3],.31);
}

// Two independent strips of four elevations. Group office lights by floor
// and tenant bay. Reserve the unused rows above the grid for luminous trim.
const day=new PNG({width:512,height:512}),night=new PNG({width:512,height:512});
const random=mulberry32(19312);
for(let r=0;r<rows;r++)for(let k=0;k<128;k++){
  const active=k<64?[2,9,11,12,20,21,22,23,24,25]:[4,15,16,17,18];
  const lit=random()<(active.includes(r)?.86:.1),tint=Math.floor(random()*20);
  const light=random()<.8?[121,244,245]:[219,241,255];
  for(let u=0;u<4;u++)for(let v=0;v<12;v++){
    const offset=((511-r*12-v)*512+k*4+u)*4;
    const edge=!u||v<2,c=tint+r*.66;
    day.data.set(edge?[43,64,82,255]:[34+c,75+c,107+c,255],offset);
    night.data.set(lit&&!edge?[...light.map(x=>x*(v===10?1:v>8?.68:.44)),255]:[2,6,14,255],offset);
  }
}
for(let k=0;k<512*96;k++)night.data.set(k%512<256?[71,201,255,255]:[214,143,72,255],k*4);
await writeOffice({id,name,title,x,z,top,deck,plan,coll,far,walls:[2,10,2,10],radius:96,b,uv,day,night,glassShadow:true,
  notes:'Original geometry by scripts/gen-songdo-twin-towers.mjs. Outline from KR map tiles (V-World and Overture Maps, including OpenStreetMap contributors, ODbL). Height and floor count from https://ko.wikipedia.org/wiki/포스코E%26C타워. Tower spacing, elevations and lighting estimated.'});
