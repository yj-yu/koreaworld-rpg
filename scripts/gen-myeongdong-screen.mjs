// Commercial display visible between NOON SQUARE and the Aloft hotel.
// North-facing emissive panel and inset poster frames:
// https://commons.wikimedia.org/wiki/File:Namdaemun-ro_and_Aloft_Seoul_Myeongdong_by_night.jpg
// Recessed roof, grey returns, rear steel cage and small cooling hoods:
// https://commons.wikimedia.org/wiki/File:Namdaemun-ro,_Seoul_02.jpg
// Adapt the 2019 proportions to the building in the streamed map. Its
// simplified lot differs from the Overture 816b04f6-5b34-472f-b4b2-614e13127672
// outline. Insets and framework dimensions are estimates, not a survey.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Vector3 } from 'three';
import { retailMesh } from './lib/myeong-retail.mjs';
import { fixed, installRetail, parcelAt } from './lib/retail-install.mjs';
import { cityScreen } from './lib/myeong-screen-art.mjs';

const id='myeongdong-screen';
const black=0x19232e, charcoal=0x3c4957, grey=0x88919a, stainless=0xb1bac1;
const top=8.42,walk=8.14;
// Leave the narrow strip above the north wall clear for the existing roof.
const rim=[[367.75,377.73],[380.12,376.52],[379.98,380.67],[368.26,381.79]];
export function screenSite(){
  return parcelAt(149,'547db536d7603d6ab0e224b0c1f6bd6928884d2e671c52d9e0000f26c59e4ab0');
}

export async function makeScreen({x,z,p,high}){
  const {strip,face,roof,finish}=retailMesh(id,x,z);
  const {uv,png}=cityScreen();
  const side=i=>strip(p[i],p[(i+1)%p.length]);
  function beam(a,b,r,c){
    // Open-ended rectangular structural section between two joined members.
    const dir=new Vector3(...b).sub(new Vector3(...a)).normalize();
    const u=dir.clone().cross(Math.abs(dir.y)>.96?new Vector3(1,0,0):new Vector3(0,1,0)).normalize();
    const v=dir.clone().cross(u);
    const ring=p=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>new Vector3(...p)
      .addScaledVector(u,r*i).addScaledVector(v,r*j).toArray());
    const A=ring(a),B=ring(b);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face([A[i],A[j],B[j],B[i]],c);
    }
  }
  // Structural piers straddle the existing core above the streamed roof.
  const front=strip(rim[0],rim[1]);
  const length=front.length;
  for(let j=0;j<8;j++){
    const t=.48+j*(length-.96)/7;
    front.extrusion(t-.116,t+.116,high-.01,high+.99,-3.48,-.37,grey);
  }
  front.extrusion(.06,length-.06,high+.41,high+.72,-3.51,-.12,black);
  for(let i=0;i<4;i++){
    const s=strip(rim[i],rim[(i+1)%4]),l=s.length;
    const c=i===0?black:0x86898f;
    s.extrusion(0,l,high+.7,high+top,-.49,0,c,grey,charcoal);
    s.surface(l,0,high+walk-.09,high+top,-.49,charcoal);
    if(i!==0){
      // Blank and deliberately opaque. The back is visible from the hotel.
      const count=Math.round(l/.83);
      for(let j=0;j<count;j++){
        const a=l*j/count,b=l*(j+1)/count;
        s.cap(a+.018,b-.018,high+top+.018,-.465,-.026,j%3?stainless:grey);
        s.surface(a+.016,b-.016,high+.81,high+top-.1,.016,j%2?0x959ca4:0x959aa0);
      }
      for(const t of [.082,l-.082])s.extrusion(t-.07,t+.07,high+.77,high+top,.016,.124,charcoal);
      s.extrusion(.02,l-.02,high+.7,high+.94,.016,.08,charcoal);
    }
  }
  const a=.245,b=length-.245;
  front.surface(a,b,high+1.08,high+8.11,.032,uv('flight'));
  front.extrusion(.11,length-.11,high+.846,high+1.01,0,.108,black);
  front.extrusion(.084,length-.084,high+8.17,high+8.33,0,.137,charcoal);
  front.cap(.21,length-.21,high+.812,.081,.011,uv('spill'));
  // Recessed service deck and braced maintenance frame. The upper walkway
  // supports roof landings rather than a false floor floating in an open void.
  roof(rim,high+walk,0x303a47);
  const pt=(s,d,y=walk-.02)=>front.p(s,high+y,-d);
  for(let j=0;j<6;j++){
    const t=.93+j*(length-1.91)/5;
    beam(pt(t,.345),pt(t,3.73),.049,stainless);
    front.extrusion(t-.21,t+.21,high+walk,high+top-.06,-.89,-.3,grey,stainless);
    if(j<5){
      const u=.93+(j+1)*(length-1.91)/5;
      beam(pt(t,j%2===0?.68:3.23),pt(u,j%2===0?3.23:.68),.036,grey);
    }
  }
  for(const d of [.68,3.24])beam(pt(.62,d,walk-.005),pt(length-.67,d,walk-.005),.046,stainless);

  // Upper storeys of the existing lot. Do not move the worker silhouette,
  // touch its first two retail levels, or put text over a live shop sign.
  for(const i of [1,2,3]){
    const s=side(i),w=s.length,n=Math.round(w/1.84);
    const sill=i===2?4.65:8.65;
    const left=i===2?-.12:0,right=i===2?w+.123:w;
    for(let k=0;k<n;k++){
      const t=left+(right-left)*k/n,u=left+(right-left)*(k+1)/n;
      s.surface(t,u,sill,12.1,.113,uv('loft'+(i===2?0:(k+1)%3)));
      for(let j=0;j<2;j++){
        const y=12.1+j*4.38;
        if(i===2)s.surface(t,u,y,y+4.38,.111,0xb8b5ad);
        else s.surface(t,u,y,y+4.38,.111,uv('loft'+(j===1?2:k%3)));
      }
      s.surface(t,u,20.86,high,.113,stainless);
      s.extrusion(t-.053,t+.053,sill,high,.074,.207,i===2?grey:charcoal);
      if(i!==2&&k%2===0)s.cap(t+.17,u-.18,20.945,.37,.21,uv('gold'));
    }
    for(const y of [sill,12.1,20.86,high-.3]){
      s.extrusion(left,right,y,y+.246,.005,.392,black,grey,charcoal);
      s.surface(left,right,y+.04,y+.104,.402,uv(y===sill?'gold':'steel'));
    }
    if(i!==2){
      s.extrusion(left,right,16.48,16.72,.036,.193,charcoal);
      for(let k=0;k<10;k++){
        const y=21.38+k*.211;
        s.extrusion(left,right,y,y+.063,.07,.191,grey,stainless,charcoal);
      }
    }
    // Keep a solid shadow gap at each end of the curtain wall.
    s.end(left,sill,high,0,.11,charcoal);
    s.end(right,sill,high,.11,0,charcoal);
  }
  const north=side(2),w=north.length;
  for(const [i,t] of [[0,1.2],[1,w-5.02]]){
    north.extrusion(t,t+3.82,13.02,20.02,.135,.278,charcoal);
    north.surface(t+.115,t+3.7,13.14,19.9,.289,uv('study'+i));
    for(const a of [t+.55,t+1.94,t+3.24]){
      north.extrusion(a-.19,a+.19,20.07,20.23,.115,.512,charcoal);
      north.cap(a-.153,a+.153,20.051,.5,.27,uv('gold'));
    }
  }
  const art=await finish(await png());
  assert.ok(art.tris<4200 && art.bytes<104*1024);
  return art;
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const lot=screenSite(),{x,z,high}=lot;
  const asset=await makeScreen(lot);
  const coll=[{pts:rim.map(([u,v])=>[fixed(u-x),fixed(v-z)]),h:fixed(high+walk)}];
  installRetail(lot,{
    id,name:'남대문로 옥상 전광판',h:fixed(high+top),r:20,near:570,pre:80,ev:345,
    walkableRoof:true,emissiveNight:1.54,coll
  },asset,null,'Namdaemun-ro rooftop display');
}
