// Sindaebang-dong. The three search pins and local axes stay fixed while
// the upper floors step away from the street-level parcel. Each tower has
// its own material, outer walls and a landing in the same coordinate frame.
import assert from 'node:assert/strict';
import { officeKit } from './teheran-office.mjs';
import { dogokPodium } from './dogok-tower.mjs';
import { roofTerraces } from './roof-terraces.mjs';
import { saemunanGlass,grid } from './saemunan-glass.mjs';
import { parkLetters } from './boramae-lobby.mjs';
import { academy,nasan,terrace } from './boramae-east-roofs.mjs';

const {round,max,min}=Math;
const letters={...parkLetters,
  아:'23 43 54 57 48 28 17 14 23/71 7a/75 95',
  카:'11 51 5a/15 55/71 7a/75 95',
  데:'41 11 19 49/61 69/46 66/91 9a',
  미:'12 52 59 19 12/81 8a',
  나:'11 18 58/71 7a/75 95',
  산:'31 33 15/33 55/71 77/74 94/28 2a 8a',
  위:'22 52 63 54 24 13 22/16 66/46 49/81 8a',
};
const styles={
  A:{build:academy,glass:'H',stone:0xd4d1cc,trim:0x657d88,lintel:0x878c8f},
  N:{build:nasan,glass:'C',stone:0xc8bdaf,trim:0x486572,lintel:0xb59e7f},
  E:{build:terrace,glass:'S',stone:0xddd3ba,trim:0x587873,lintel:0x9e8368},
};
const cap=0xe5e4d9,band=0x53636a;

function entrance(k,outline,porch){
  const {site:{x,z,ground,base,floors,entrance:[i,u],wing},style}=k;
  const wall=k.strip(outline[i],outline[(i+1)%outline.length]);
  const {extrusion:rib,surface,p}=wall;
  const y=ground(...porch)-ground(x,z),bottom=y+4.97,top=base-.68;
  assert.ok(top-bottom>1.29);
  for(const sign of [-1,1]){
    const s=u+sign*5.92;
    rib(s-.31,s+.31,min(y-.6,-.31),base-.03,-.03,.78,style.lintel,cap,band);
    k.volume([[s-.31,0],[s+.31,0],[s+.31,.78],[s-.31,.78]].map(([t,d])=>{
      const [x,,z]=p(t,0,d);return [x,z];
    }),min(y-.6,-.31),base);
    surface(s-.055,s+.055,y+.62,bottom-.13,.8,k.uv('light'));
    for(let j=1;j<=4;j++){
      const a=y+.88*j;
      surface(s-.3,s+.3,a,a+.04,.793,band);
    }
  }
  const span=wing==='A'?7:wing==='N'?11:5;
  for(let j=0;j<=span;j++){
    const s=u-5.62+j*11.24/span;
    const depth=.48+.29*Math.sin(Math.PI*j/span);
    rib(s-.089,s+.089,bottom,top,-.03,depth,style.trim,cap,band);
    surface(s-.044,s+.044,bottom+.18,top-.14,depth+.014,cap);
  }
  for(const a of [bottom,top-.26]){
    rib(u-6.24,u+6.24,a,a+.26,.26,.88,style.stone,cap,band);
    surface(u-5.64,u+5.64,a+.045,a+.09,.899,k.uv('light'));
  }
  k.nameplate(wall,u+4.33,y+1.68,.54,.47,floors+'F');
}

// A shop floor is wider and taller than a residential floor. Count the
// two storeys already provided by the street entrance and its clerestory.
function shopBlock(k,bounds,high,rows,columns,plan=k.rect(...bounds)){
  const {site:{base},style:{stone,trim}}=k;
  const step=(high-base)/rows;
  for(const [i,w] of k.tier(plan,base,high,0x88938a).entries()){
    const {length:l,extrusion:rib,surface}=w;
    grid(k,w,0,l,base,high,rows,max(1,round(l/2.53)),i*3,0);
    for(let j=1;j<=rows;j++){
      const h=base+j*step;
      rib(0,l,h-step*.25,h,-.02,.23,stone,cap,trim);
      surface(.01,l-.01,h-.17,h-.09,.25,band);
    }
    const count=min(columns[i%2],max(1,round(l/5)));
    for(let j=0;j<count;j++){
      const a=l*(j+.5)/count;
      rib(a-.36,a+.36,base,high,-.05,.36,stone,cap,trim);
    }
    k.edge(w,0,l,high);
  }
  k.proxy(bounds,base,high,stone);
}

export async function boramaeEast(site){
  const style=styles[site.wing];
  const kit=officeKit({...site,letters,strokeRadius:.43},saemunanGlass(style.glass));
  const coll=[],far=[],walls=[];
  const porch=dogokPodium(kit,site,site.base,coll);
  coll[0].lift=false;
  const k={...kit,...roofTerraces(kit,coll,far,walls),style,site};
  entrance(k,coll[0].pts,porch);
  style.build(k,shopBlock);
  assert.equal(Math.max(...coll.map(v=>v.h)),site.h);
  assert.equal(coll.filter(v=>v.lift===0).length,1);
  return {asset:await kit.finish(),coll,far,walls,porch};
}
