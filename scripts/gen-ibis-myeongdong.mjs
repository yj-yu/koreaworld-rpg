// 78 Namdaemun-ro. The hotel occupies the upper floors of the same building
// as the shops in the chunk. This mesh dresses the walls only.
// https://www.ambatel.com/ibis/myeongdong/ko/main.do (address, floors)
// https://commons.wikimedia.org/wiki/File:Namdaemun-ro,_Seoul_02.jpg
// https://commons.wikimedia.org/wiki/File:Namdaemun-ro,_Seoul_at_night.jpg
// https://all.accor.com/hotel/6317/index.en.shtml (image 1 at dusk)
// https://m.ahstatic.com/is/image/accorhotels/HCM_P_4103078:4by3?$1024_768$
// Overture Buildings 2026-11-18, OSM contributors,
// 08462ef9-b12b-4449-bed3-06b082e2e771 confirms the dogleg and 72 m height.
// Retain the map footprint. The panel pitches, occluded storeys and sides,
// night occupancy and the depths of the returns are visual estimates.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { retailMesh } from './lib/myeong-retail.mjs';
import { fixed, installRetail, parcelAt } from './lib/retail-install.mjs';
import { ibisWindows } from './lib/ibis-windows.mjs';

const id='ibis-myeongdong';
const {round,max}=Math;
const ink=0x29343b,bronze=0x755636,aluminium=0xb9b4a8,stone=0xb6a795;
const highlight=0xe4d3b3,shadow=0x665746;

export function ibisSite(){
  return parcelAt(117,'5eb2ad20cdbc159702833a1a3fce799894eba99a701ee5f2ed3b2d0be59de752');
}

export async function makeIbis(site){
  const {p,x,z,high}=site;
  const {face,strip,finish}=retailMesh(id,x,z);
  const {uv,png}=await ibisWindows();
  const walls=p.map((a,i)=>strip(a,p[(i+1)%p.length]));
  // Adjacent planes share the intersection of their parallel offsets even at
  // the 25-degree bend. Each sash and each metal cap has its own setback.
  const glass=.172,panel=.233,lip=.276;
  const floor=3.77,pane=2.18,crest=high-3.14;
  const base=crest-11*floor-pane;
  assert.ok(base>24 && base<26);

  for(const [i,s] of walls.entries()){
    const w=s.length,prev=walls[(i+walls.length-1)%walls.length],next=walls[(i+1)%walls.length];
    const m=other=>(s.dx*other.dz-s.dz*other.dx)/(1+s.dx*other.dx+s.dz*other.dz);
    const a=m(prev),b=m(next);
    const left=d=>a*d,right=d=>w+b*d;
    function span(y,Y,d,c){s.surface(left(d),right(d),y,Y,d,c);}
    function cap(y,d,D,c){
      face([s.p(left(d),y,d),s.p(right(d),y,d),s.p(right(D),y,D),s.p(left(D),y,D)],c);
    }
    function bays(d,n,fn){
      const start=left(d),width=(right(d)-start)/n;
      for(let j=0;j<n;j++)fn(start+j*width,start+(j+1)*width,j);
    }
    // Twelve reflecting ribbons. Angled rooms on the sunny face see the
    // brighter shopping block; the end rooms are cooler and more shaded.
    const count=max(1,round(w/2.98));
    const front=i===5,avenue=i===6,south=i<=5||i===14;
    const tint=south?i===4?1:0:avenue?3:2;
    function window(f,j){
      const seed=Math.imul(i*256+f*16+j+11,0x45d9f3b);
      const k=Math.imul(seed ^ seed>>>16,0x45d9f3b)>>>0;
      const lift=i===0||i===2||i===12;
      if(f===11 && !lift)return k%5===0?1:10+(k%4===0?1:0);
      if(f<3&&!lift&&k%9<3)return 6+k%4;
      if(k%100<15 && !lift)return 5+(k>>>3)%5;
      if(south&&f<7&&(i===4&&j>=count-2 || i===3&&j===1))return 4;
      return (k>>>4)%4;
    }
    for(let f=0;f<12;f++){
      const y=base+f*floor,Y=y+pane,top=f===11?high:y+floor;
      bays(glass,count,(l,r,j)=>s.surface(l,r,y,Y,glass,uv('room'+window(f,j))));
      cap(Y,panel,glass,ink);
      if(f===11&&front){
        // This one face is read from right to left along the polygon.
        span(Y,top,panel,uv('letters',1,0));
      }else{
        const modules=max(1,round(w/3.96));
        bays(panel,modules,(l,r,j)=>{
          const tone=j%4===2&&tint===0?1:tint;
          s.surface(l,r,Y,top,panel,uv('gold'+tone));
        });
      }
      cap(top,f===11?0:glass,panel,highlight);
    }
    // Satin top bead, soft shadow under the bottom casing, and a row of
    // separate window returns at the pedestrian side of the hotel.
    for(const h of [base,crest-floor+2.18,high-.12]){
      span(h-.064,h,lip,h===base?bronze:aluminium);
      cap(h-.064,lip,glass,shadow);
      cap(h,glass,lip,highlight);
    }
    if(front||avenue||i===4||i===7){
      for(let f=0;f<12;f++){
        const y=base+f*floor;
        bays(glass,count,(l,r,j)=>{
          if(j===0)return;
          const d=glass+.042;
          s.surface(l-.026,l+.026,y,y+pane,d,ink);
          s.end(l-.026,y,y+pane,glass,d,bronze);
          s.end(l+.026,y,y+pane,d,glass,ink);
        });
      }
    }
    // All game-generated signs stay below this independent cladding, even
    // the upper blades at the east end. First-floor glazing stays live.
    const sill=[4.36,10.55,4.36,6.9,6.82,3.72,2.57,3.98,4.54,4.89,7.65,4.6,4.32,4.27,4.34][i];
    const upper=base-.44;
    function rail(y,h,d,c){
      span(y,y+h,d,c);
      cap(y,d,0,shadow);
      cap(y+h,0,d,aluminium);
    }
    rail(upper,.314,.38,stone);
    span(upper+.314,base-.064,glass,ink);
    rail(sill,.28,.36,bronze);
    const start=sill+.28;
    if(i===4){
      // Two shallow vent grilles and a dark lift bank at the change of angle.
      const split=w*.345;
      s.surface(split,right(glass),start,upper,glass,uv('wall'));
      for(let j=0;j<5;j++){
        const y=start+(upper-start)*j/5;
        s.surface(left(glass),split,y,y+(upper-start)/5,glass,uv('shop3'));
      }
      for(const t of [split,.13,w-.16])
        s.extrusion(t-.11,t+.11,start,upper,glass,.33,stone,highlight,shadow);
      continue;
    }
    const floors=Math.max(3,round((upper-start)/3.84));
    const height=(upper-start)/floors,n=max(1,round(w/4.28));
    for(let j=0;j<floors;j++){
      const y=start+j*height,Y=y+height;
      const top=Y-(front||avenue ? .84 : .76);
      const grilled=(front||avenue||i===7)&&j===floors-2;
      bays(glass,n,(l,r,k)=>{
        const key=32*i+9*j+k+5;
        const tint=(Math.imul(key*key,0x45d9f3b)>>>13)%7;
        const skin=tint>3?3:tint;
        s.surface(l,r,y,top,glass,uv('shop'+skin));
        if(grilled)s.surface(l,r,top,Y,glass,uv('bronze'));
        else if(front||avenue||i===7||i===1){
          const u=l+(r-l)*.46,v=l+(r-l)*.75;
          s.surface(l,u,top,Y,glass,stone);
          s.surface(u,v,top,Y,glass,uv('bronze'));
          s.surface(v,r,top,Y,glass,aluminium);
        }else s.surface(l,r,top,Y,glass,stone);
      });
      if(j>0){
        span(y-.093,y+.045,panel,aluminium);
        cap(y-.093,panel,glass,shadow);
        cap(y+.045,glass,panel,highlight);
      }
      if(grilled){
        span(top,Y,.38,uv('bronze'));
        for(const h of [top,top+.16,top+.32,top+.48,top+.64]){
          span(h,h+.068,.42,bronze);
          cap(h+.068,.37,.42,aluminium);
        }
      }
    }
    bays(glass,n,(l,r,j)=>{
      if(j===0)return;
      const d=front||avenue ? .18 : .119;
      s.extrusion(l-d,l+d,start,upper,glass,.362,stone,highlight,shadow);
      s.surface(l-d,l-d+.042,start,upper,.366,aluminium);
    });
    // Glazed return and narrow rails over the avenue-side shop doors. The
    // underside is lit in the atlas, without adding transparent surfaces.
    if(avenue||front||i===7){
      const y=sill+.18;
      const n=max(2,round(w/2.22));
      for(let j=0;j<n;j++){
        const t=.1+(w-.2)*j/n,u=.1+(w-.2)*(j+1)/n;
        s.cap(t+.12,u-.12,y-.207,.846,.385,uv('lamp'));
        s.surface(t,u,y-.19,y-.13,.883,uv('lamp'));
        s.extrusion(t-.063,t+.063,y-.206,y+.113,.28,.92,bronze,highlight,shadow);
        s.cap(t,u,y+.102,.35,.88,ink);
      }
      s.extrusion(.04,w-.04,y-.11,y+.12,.85,.91,bronze,aluminium,ink);
    }
  }
  const asset=await finish(await png());
  assert.ok(asset.tris<=12000 && asset.bytes<156*1024);
  return asset;
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const site=ibisSite();
  installRetail(site,{
    id,name:'이비스 앰배서더 서울 명동',h:fixed(site.high),r:54,near:570,pre:80,ev:350,
    emissiveNight:1.34,coll:[],
  },await makeIbis(site),null,'ibis Ambassador Seoul Myeongdong');
}
