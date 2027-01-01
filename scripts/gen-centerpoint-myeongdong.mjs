// 84 Namdaemun-ro. A single existing commercial parcel, not a second tower.
// https://www.hotelscombined.com/Hotel/Stanford_Hotel_Myeongdong.htm (building view)
// https://stanford-hotel.com/myeongdong/kr/html/15 (hotel from floor 9)
// https://www.apple.com/kr/retail/myeongdong/ (completed ground floor)
// https://www.apple.com/newsroom/2022/04/apple-myeongdong-opens-saturday-april-9-in-south-korea/
//
// The published hotel description and floor diagram differ at the top.
// Follow the photograph's ten window bands above the tall lobby, including
// the dark upper band. No inference about occupancy of a specific floor.
// Bay spacing, colours, side walls, screen depths and lighting are estimates.
// Street doors, shop signs, the playable flat roof and collision remain the
// chunk worker's. No photographs, exterior ad campaigns or external fonts.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { heightAt } from './bake-props.mjs';
import { retailMesh } from './lib/myeong-retail.mjs';
import { fixed, installRetail } from './lib/retail-install.mjs';
import { centerpointSite } from './lib/centerpoint-site.mjs';
import { centerpointWindows } from './lib/centerpoint-windows.mjs';

const id='centerpoint-myeongdong';
const ink=0x293139,rail=0x435160,satin=0x938e84,shadow=0x766757;
const pale=0xdfd9c9,edge=0xc3bdb4,bronze=0x8f6942;

// Each street face is split by the map into two unequal segments. Clip
// continuous glazing, floor lines and architraves at that bend and miter the
// returns. The outer normals and the underlying shops retain their headings.
function facade(walls,i,face,uv){
  const pair=walls.slice(i,i+2),n=walls.length;
  const w=pair[0].length+pair[1].length;
  const corners=pair.map((s,k)=>{
    const m=b=>(s.dx*b.dz-s.dz*b.dx)/(1+s.dx*b.dx+s.dz*b.dz);
    const a=m(walls[(i+k+n-1)%n]),b=m(walls[(i+k+1)%n]);
    const start=k?pair[0].length:0;
    const point=(t,y,d)=>s.p(a*d+(t-start)*(1+(b-a)*d/s.length),y,d);
    return {point,start,end:start+s.length};
  });
  function parts(l,r,fn){
    assert.ok(l>=-.001 && r<=w+.001 && l<r);
    for(const {start,end,point} of corners){
      const a=Math.max(l,start),b=Math.min(r,end);
      if(b-a>.002)fn(a,b,point);
    }
  }
  const material=(c,u,v)=>typeof c==='string'?uv(c,u,v):c;
  function panel(l,r,y,Y,d,c,U=1,V=0){
    const u=t=>U+(V-U)*(t-l)/(r-l);
    parts(l,r,(a,b,p)=>face([p(a,y,d),p(a,Y,d),p(b,Y,d),p(b,y,d)],material(c,u(a),u(b))));
  }
  function cap(l,r,y,d,D,c){
    parts(l,r,(a,b,p)=>face([p(a,y,d),p(b,y,d),p(b,y,D),p(a,y,D)],material(c,0,1)));
  }
  function fin(l,r,y,Y,d,D,c,side=shadow){
    panel(l,r,y,Y,D,c);
    cap(l,r,Y,d,D,pale);
    cap(l,r,y,D,d,shadow);
    for(const [t,e,f] of [[l,d,D],[r,D,d]]){
      const p=corners[+(t>corners[0].end)].point;
      face([p(t,y,e),p(t,Y,e),p(t,Y,f),p(t,y,f)],side);
    }
  }
  return {w,panel,cap,fin};
}

export async function makeCenterpoint({x,z,p,high,dem}){
  const {uv,png}=await centerpointWindows();
  const {face,strip,finish}=retailMesh(id,x,z,{unitsPerMetre:350,roughness:.35,metallic:.11});
  const walls=p.map((a,i)=>strip(a,p[(i+1)%p.length]));
  const crest=high-4.21,hotel=50.12,lobby=44.8,office=39.7,sill=12.24;
  for(const i of [0,2,4,6]){
    const {w,panel,cap,fin}=facade(walls,i,face,uv);
    const west=i===2,south=i===0,east=i===6;
    const bayCount=west?5:4,B=w/bayCount;
    const bays=fn=>{for(let j=0;j<bayCount;j++)fn(j*B,(j+1)*B,j);};
    // A close neighbour to the east. Keep the narrowest reveal on this face.
    const glass=east?.044:.084,frame=east?.106:.22,outer=east?.18:.37;
    const base=west?3.04:5.12;

    // Shadowed rooftop screen. Plain lettering sits only in the northern
    // two bays toward Namdaemun-ro, as on the hotel photograph.
    bays((a,b,j)=>panel(a,b,crest,high,frame,'vent'));
    if(west)panel(B*3+.26,w-.28,crest+.33,high-.2,outer+.026,'hotel');
    cap(0,w,high,0,frame,edge);
    cap(0,w,crest,frame,glass,ink);
    panel(0,w,high-.15,high,outer,rail);
    cap(0,w,high,frame,outer,pale);

    for(let f=0;f<10;f++){
      const y=hotel+(crest-hotel)*f/10,Y=hotel+(crest-hotel)*(f+1)/10;
      bays((l,r,j)=>{
        // A group of rooms behind one continuous hotel bay. Mix closed
        // curtains, pendants and warm reading lights without lit checkerboards.
        for(let h=0;h<2;h++){
          const seed=(Math.imul(1+i*701+f*31+j*7+h,0x43d1e137)>>>8);
          const key=(Math.imul(seed^seed>>>10,0x45d9f3b)>>>7);
          const on=key%10<(west?4:3) && f!==9;
          const room=on?7+key%9:(key>>5)%7;
          const a=l+B*h/2;
          panel(a,a+B/2,y+.53,Y,glass,'room'+room);
        }
        panel(l,r,y,y+.53,frame,'stone');
      });
      cap(0,w,y,frame,glass,ink);
      cap(0,w,y+.53,glass,frame,edge);
      panel(0,w,y+.45,y+.53,frame+.012,satin);
    }
    // Slim intermediate mullions behind the projecting structural piers.
    bays((l,r,j)=>{
      const c=(l+r)/2;
      fin(c-.066,c+.066,office,crest,glass,frame+.022,rail,ink);
      panel(l,r,lobby,hotel,glass,'salon'+((i+j)%3));
      panel(l,r,office,lobby,glass,'salon'+((j+3)%4));
    });

    // Opal light wall set in a transparent outer frame. The flanking
    // bays and the narrow side elevations still show their floor plates.
    bays((l,r,j)=>{
      if(west && j>=1 && j<=3)panel(l,r,sill,office,glass,'veil'+(3-j));
      else if(south && j===1)panel(l,r,sill,office,glass,'veil1');
      else for(let level=0;level<5;level++){
        const y=sill+level*(office-sill)/5,Y=sill+(level+1)*(office-sill)/5;
        const lit=(j*7+level*3+i)%5<2;
        panel(l,r,y,Y,glass,lit?'office1':'office0');
        if(level)fin(l,r,y-.074,y+.074,glass,frame,rail,ink);
      }
    });
    for(const y of [office,lobby]){
      panel(0,w,y-.18,y+.18,frame,'stone');
      cap(0,w,y-.18,frame,glass,shadow);
      cap(0,w,y+.18,glass,frame,edge);
    }

    // Leave the actual ground-floor shop and entrance geometry in place.
    // The west mezzanine spans the three middle bays, with the two planted
    // side courts giving the double-height street entrance a shaded return.
    const lintel=sill-.87;
    bays((l,r,j)=>{
      if(west && j>0 && j<4)
        panel(l,r,base,lintel,glass,'gallery',(4-j)/3,(3-j)/3);
      else if(west || south && j===3)panel(l,r,base,lintel,glass,'court'+(j===0?1:0));
      else panel(l,r,base,lintel,glass,'office'+(j%2));
      for(let q=1;q<3;q++){
        if(west&&(j===0||j===4))continue;
        const t=l+B*q/3;
        fin(t-.072,t+.072,base,lintel,glass,glass+.049,rail,ink);
      }
      const D=west?.89:south?.58:outer;
      for(let k=0;k<3;k++)cap(l+B*k/3,l+B*(k+1)/3,lintel,D,glass,'soffit');
      panel(l,r,lintel,sill,D,'stone');
      cap(l,r,sill,glass,D,pale);
    });
    cap(0,w,base,glass,0,ink);
    if(west){
      cap(0,w,base,.28,glass,bronze);
      panel(0,w,base,base+.108,.28,bronze);
      cap(0,w,base+.108,glass,.28,pale);
      fin(B,4*B,base+1.87,base+2.01,.087,.108,rail,ink);
      // Side jambs only. None of the structural piers passes through the
      // automatic sales-floor windows, hotel entrance or vertical blade.
      for(const [t,k] of [[0,2],[w,4]]){
        const y=heightAt(...p[k])-dem-.057;
        fin(Math.max(0,t-.39),Math.min(w,t+.39),y,base+.03,0,.115,'stone',satin);
      }
    }

    // Heavy white stone piers are recessed into dark window jambs. The
    // upper screen caps at the original chunk collision height.
    for(let j=0;j<=bayCount;j++){
      const l=Math.max(0,j*B-.41),r=Math.min(w,j*B+.41);
      if(west){
        // Blade lettering starts 17 cm out. Recess the lower shafts behind
        // that plane so the projecting shop sign can be read in both directions.
        fin(l,r,base,6.62,glass,.145,'stone',shadow);
        fin(l,r,6.62,sill,glass,.773,'stone',shadow);
      }else fin(l,r,base,sill,glass,south?.52:outer,'stone',shadow);
      fin(l,r,sill,high,glass,outer,'stone',satin);
      panel(l+.05,l+.15,sill,high,outer+.01,pale);
    }
  }
  const model=await finish(await png());
  assert.ok(model.tris<12000 && model.bytes<156*1024);
  return model;
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const site=centerpointSite();
  installRetail(site,{
    id,name:'센터포인트 명동',h:fixed(site.high),r:30,near:570,pre:80,ev:350,
    emissiveNight:1.28,coll:[],
  },await makeCenterpoint(site),null,'Centerpoint Myeongdong');
}
