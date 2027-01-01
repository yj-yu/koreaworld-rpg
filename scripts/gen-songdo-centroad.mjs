// Songdo Centroad, KR tile -62,37. OpenStreetMap contributors (ODbL).
// See audit/regional-landmarks/songdo-centroad.md for the height discrepancy.
import {ShapeUtils,Vector2} from 'three';
import {PNG} from 'pngjs';
import {createHeritageBuilder,addBox,addQuad,addStrut,mulberry32,BUCKET} from './lib/heritage-park-kit.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const sites=[
  // #0
  {key:'north',side:'북측',x:-30747,z:18508,floors:34,top:148,
    plan:[[4.5,-30.0],[27.1,13.5],[-5.3,30.4],[-27.9,-13.1]]},
  // #2
  {key:'middle',side:'중앙',x:-30689,z:18579,floors:33,top:152,
    plan:[[-23.8,-85.9],[-40.1,-77.8],[-27.5,-52.5],[-35.6,-48.5],[-17.9,44.1],[-5.9,68.5],[28.4,51.7],[62.9,120.9],[45.8,60.5],[23.1,24.0],[14.6,28.1],[-4.0,-9.2],[1.1,-40.8],[-11.0,-34.8],[-17.2,-47.1]]},
  // #4
  {key:'south',side:'남측',x:-30656,z:18690,floors:45,top:163,
    plan:[[4.7,-26.3],[23.6,12.3],[-5.1,26.3],[-24.0,-12.3]]},
];

const silver=0x98a8ac,stone=0xdbcab3,shadow=0x29363e,blue=0x376074;
function atlas(seed,residential,rows){
  const day=new PNG({width:512,height:512}),night=new PNG({width:512,height:512});
  const random=mulberry32(seed);
  for(let r=0;r<rows;r++)for(let k=0;k<128;k+=4){
    const occupied=random()<(r===rows-2?.83:.09);
    for(let j=0;j<4;j++){
      const lit=residential?random()<.26:occupied&&random()>.12;
      const tint=Math.floor(random()*23);
      const light=random()<(residential?.85:.16)?[255,207,139]:[127,236,255];
      for(let u=0;u<4;u++)for(let v=0;v<10;v++){
        const offset=((511-r*10-v)*512+(k+j)*4+u)*4;
        const edge=!u||v<2,c=tint+r*.54;
        const frame=residential?[185,177,161]:[43,65,74];
        day.data.set(edge?[...frame,255]:[28+c,61+c,79+c,255],offset);
        night.data.set(lit&&!edge?[...light.map(x=>x*(v===8?1:v>6?.68:.54)),255]:[3,6,10,255],offset);
      }
    }
  }
  for(let k=0;k<512*72;k++)night.data.set(k%512<256?[255,20,9,255]:[249,176,81,255],k*4);
  return {day,night};
}

async function build({key,side,x,z,plan,floors,top}){
  const residential=key==='south',middle=key==='middle';
  const deck=middle?13:9,rows=floors-(middle?3:2),peak=top-(residential?8:10);
  const b=createHeritageBuilder({emissive:[1,1,1],waterOpts:{rough:.3,metal:.2}});
  const beam=(a,c,r=.14,color=silver)=>addStrut(b,a,c,r,color);
  const uv=[],coll=[{pts:plan,h:deck}];
  // The centre record includes the long low retail wing. Keep its roof
  // distinct from the office shaft and preserve the neighbouring buildings.
  const cx=middle?2.68:0,cz=middle?39.37:0;
  const pt=(u,h,v)=>[cx+.897*u+.442*v,h,cz-.442*u+.897*v];
  const w=residential?15.7:middle?14.8:17,d=residential?20.5:middle?21.7:22.5;
  const cut=residential?4:1.25;
  const outline=[[-w+cut,-d],[w-cut,-d],[w,-d+cut],[w,d-cut],[w-cut,d],[-w+cut,d],[-w,d-cut],[-w,-d+cut]]
    .map(([u,v])=>{const [a,,c]=pt(u,0,v);return [a,c];});
  coll.push({pts:outline,h:top});
  function edges(shape,visit){
    const path=ShapeUtils.isClockWise(shape.map(v=>new Vector2(...v)))?[...shape].reverse():shape;
    for(let i=0;i<path.length;i++){
      const [a,c]=path[i],[e,f]=path[(i+1)%path.length],len=Math.hypot(e-a,f-c);
      const p=(s,h,dist=0)=>[a+s*(e-a)+dist*(f-c)/len,h,c+s*(f-c)-dist*(e-a)/len];
      const band=(l,r,y,h,dist,color,m=0)=>addQuad(b,p(l,y,dist),p(l,h,dist),p(r,h,dist),p(r,y,dist),color,m);
      visit(i,len,p,band);
    }
  }
  function roof(shape,h){
    for(const tri of ShapeUtils.triangulateShape(shape.map(v=>new Vector2(...v)),[])){
      b.pushTri(0,...tri.reverse().map(i=>[shape[i][0],h,shape[i][1]]),shadow);
    }
  }
  const shop=mulberry32(z);
  roof(plan,deck);
  edges(plan,(i,len,p,band)=>{
    const n=Math.ceil(len/5);
    const entrance=len>30;
    const bay=entrance?Math.min(.32,13/len):0;
    band(0,1,-8,deck,0,shadow);
    for(let j=0;j<n;j++){
      const l=j/n,r=(j+1)/n;
      beam(p(l,-1,.16),p(l,deck,.16),.17,stone);
      for(let y=0;y<deck-2;y+=4){
        const lit=shop()<(y===0?.86:.32);
        band(l+.04/n,r-.04/n,y+.52,y+3.5,.08,lit?0xbeac84:blue,lit?BUCKET.GLOW:0);
        if(lit)band(l,r,y+2.72,y+2.87,.13,shadow);
      }
    }
    for(let y=4;y<deck;y+=4)band(0,1,y-.4,y+.32,.18,stone);
    band(0,1,deck-.7,deck,.23,silver);
    if(entrance){
      const l=.5-bay*.5,r=.5+bay*.5;
      band(l,r,.05,3.77,.29,shadow);
      for(let j=0;j<4;j++){
        const s=l+j*bay/4;
        band(s+.003,s+bay/4-.003,.28,3.39,.32,j===1||j===2?blue:stone,j===1||j===2?0:BUCKET.GLOW);
      }
      addQuad(b,p(l,4.3),p(r,4.3),p(r,4.3,3.7),p(l,4.3,3.7),silver);
      band(l,r,4,4.36,3.7,shadow);
      for(const s of [l,r]){
        beam(p(s,-1,3.25),p(s,4.3,3.25),.19,stone);
        beam(p(s,4,1),p(s,deck+1,1),.37,stone);
      }
      for(let j=0;j<n;j++){
        const s=j/n;
        if(s>l-.08&&s<r+.08)continue;
        beam(p(s,4.8,.3),p(s,deck-.8,.3),.19,silver);
      }
    }
  });

  let col=0;
  edges(outline,(i,len,p,band)=>{
    const n=Math.max(1,Math.round(len/(residential?3.3:2.4)));
    band(0,1,deck,peak,0,0xffffff,BUCKET.WATER);
    const l=col/128,r=(col+n)/128,t=1-(rows*10-.5)/512;
    uv.push(l,1-.5/512,l,t,r,t,r,1-.5/512);
    col+=n;
    for(let j=0;j<n;j++){
      if(residential||j%3===0)beam(p(j/n,deck,.17),p(j/n,peak,.17),residential?.28:.14,residential?stone:silver);
    }
    for(let j=0;j<rows;j++){
      const y=deck+(peak-deck)*j/rows;
      band(0,1,y,y+(residential?.77:.48),.12,residential?stone:shadow);
    }
    band(0,1,peak,peak+1,0,silver);
    if(i%2===0){
      if(!residential){
        for(const s of [.07,.5,.93])beam(p(s,deck,.27),p(s,peak,.27),.26,0x627b88);
        for(let j=1;j<rows;j+=3){
          const y=deck+(peak-deck)*j/rows;
          band(0,1,y,y+.26,.29,silver);
        }
      }
      const left=middle?.66:.16;
      band(left,left+.12,deck,peak,.21,residential?stone:blue);
      for(const s of [left,left+.12])beam(p(s,deck,.32),p(s,peak,.32),.23,silver);
    }
  });
  if(col>128)throw Error('Centroad window atlas overflow');
  roof(outline,peak);
  addBox(b,cx-7,cx+7,peak,top,cz-6,cz+6,shadow);
  for(let k=1;k<=6;k++)addBox(b,cx-7.2,cx+7.2,peak+k,peak+k+.25,cz-6.2,cz+6.2,silver);
  const screen=outline.map(([a,c])=>[cx+(a-cx)*.81,cz+(c-cz)*.81]);
  edges(screen,(i,len,p,band)=>{
    const h=top-1,n=Math.ceil(len/3.4);
    if(residential){
      band(0,1,peak,h-1,0,stone);
      band(0,1,h-3.25,h-1.52,.09,shadow);
      band(0,1,h-.94,h,.06,stone);
    }else{
      for(let j=1;j<6;j++)beam(p(0,peak+j),p(1,peak+j),.09,0x5c707a);
    }
    for(let k=0;k<n;k++)beam(p(k/n,peak,.19),p(k/n,h,.19),.18);
    for(const y of [peak+1,h-2,h])beam(p(0,y),p(1,y),.18);
    if(i%2===0){
      const [a,,c]=p(0,h);
      addBox(b,a-.38,a+.38,h,h+.71,c-.38,c+.38,0xe52a17,BUCKET.GLOW);
    }
  });
  for(const u of [-4,0,4]){
    const [a,,c]=pt(u,peak,11);
    addBox(b,a-1.52,a+1.52,peak,peak+1.94,c-1.5,c+1.5,silver);
    for(let j=-2;j<=2;j++)addBox(b,a-1.2,a+1.2,peak+1.94,peak+2,c+j*.5-.17,c+j*.5+.17,shadow);
  }
  const id='songdo-centroad-'+key;
  const far=[['f',cx,-8,cz,25,29,25,29,peak+8,4,.34,residential?0xc6baa4:0x3e5c69],
    ['f',cx,peak,cz,21,23,21,23,top-peak,4,.34,0x86939c]];
  await writeOffice({id,name:'송도 센트로드 '+side+' 타워',title:'Songdo Centroad '+key[0].toUpperCase()+key.slice(1)+' Tower',
    x,z,top,deck,plan,coll,far,walls:[2,10],radius:middle?141:36,b,uv,...atlas(x,residential,rows),
    notes:'Original geometry by scripts/gen-songdo-centroad.mjs. OpenStreetMap contributors (ODbL) outlines. Heights and floors from https://ko.wikipedia.org/wiki/송도_센트로드. Tower assignment, facade, roof, lighting and retail wing estimated.'});
}
for(const site of sites)await build(site);
