// Hangang-daero at Seoul Station. Fit the shared ground floor to the
// surveyed lot, including the narrow link between the Twin City towers.
import assert from 'node:assert/strict';
import { officeKit } from './teheran-office.mjs';
import { shopfront } from './yeouido-facades.mjs';
import { roofTerraces } from './roof-terraces.mjs';
import { dongjaGlass } from './dongja-glass.mjs';
import { lifeTower,asterium,twinCity } from './dongja-towers.mjs';

const letters={
  생:'31 33 15/33 55/61 66/64 84/91 96/37 77 88 89 7a 3a 29 28 37',
  명:'11 51 55 15 11/81 86/53 83/55 85/37 77 88 89 7a 3a 29 28 37',
  스:'51 54 27/54 87/19 99',
  테:'41 11 19 49/15 45/45 65/61 6a/91 9a',
  리:'11 51 55 15 19 59/81 8a',
  움:'31 71 82 73 33 22 31/15 95/55 57/27 87 8a 2a 27',
  호:'41 61/23 83/35 75 86 77 37 26 35/57 59/19 99',
  텔:'41 11 16 46/13 43/43 63/61 66/81 86/27 87 88 28 2a 8a',
  북:'21 24 84 81/22 82/16 96/56 57/28 88 8a',
  관:'11 51 55/36 33/16 66/71 77/74 94/28 2a 8a',
};
const {cos,sin,hypot}=Math;
const steel=0x536677,ivory=0xc3c9c8,graphite=0x414951;

// In front of the hotel the glass turns through the stone portal.
// Keep the sill, curved casing and collision contour on the same curve.
function drum(k,local,y){
  const arc=Array.from({length:11},(_,i)=>{
    const t=1.16*(i-5)/5;
    return local(1.39*sin(t),.044+.728*cos(t));
  });
  const shell=[...arc,local(1.275,.135),local(-1.275,.135)];
  const lo=y-.36,top=y+2.93;
  k.volume(shell,lo,top,0);
  k.roof(shell,top,ivory);
  for(let i=0;i<arc.length-1;i++){
    const {length:l,surface,extrusion:rib}=k.strip(arc[i],arc[i+1]);
    surface(0,l,lo,top,0,k.uv('lobby',.33+i/30,.33+(i+1)/30,.944,.404));
    rib(-.008,l+.008,top-.26,top,-.08,.035,graphite,ivory);
    surface(0,l,top-.11,top-.07,.048,ivory);
    rib(-.007,l+.007,y-.13,y+.11,-.07,.023,steel);
    surface(0,l,y+1.21,y+1.28,.014,ivory);
    if(!(i%3))rib(-.034,.034,lo,top,-.036,.047,steel);
    if(i===4||i===5){
      const x=i===4?l-.109:.109;
      rib(x-.017,x+.017,y+.63,y+1.79,-.04,.07,0xcaba95);
    }
  }
}

function lobby(k,coll){
  const {site,entry}=k;
  const {x,z,ry,base,ground,wing}=site,c=cos(ry),s=sin(ry);
  const shop=shopfront(k,site,base);
  coll.push({...shop,lift:false});
  for(const {length:l,extrusion,surface} of k.sides(shop.pts)){
    if(l<.22)continue;
    extrusion(0,l,base-.54,base,-.05,.26,wing==='T'?graphite:steel,ivory);
    surface(.03,l-.03,base-.46,base-.38,.272,k.uv('light'));
  }
  // A tangent spans several short chords on the rounded storefronts.
  // Close the small recess behind it with returns at both jambs.
  function door([a,b,ux,uz],lift,label){
    const len=hypot(ux,uz),dx=ux/len,dz=uz/len;
    const local=(t,d=0)=>[a+dx*t+dz*d,b+dz*t-dx*d];
    const [u,v]=local(0,1.78);
    const porch=[+(x+u*c+v*s).toFixed(2),+(z+v*c-u*s).toFixed(2),6.73];
    const y=ground(...porch)-ground(x,z);
    assert.ok(y+4.6<base);
    const half=5.84;
    const left=local(-half),right=local(half),w=k.strip(left,right);
    for(const part of entry(left,right,y,base,label))coll.push({...part,lift});
    const stone=wing==='T'?graphite:wing==='K'?steel:ivory;
    for(const j of [-1,1]){
      const m=half+j*5.14;
      w.extrusion(m-.68,m+.68,y-.54,base-.13,-2.92,.36,stone,ivory);
      w.surface(m-.49,m+.49,y+.74,y+3.11,.382,wing==='T'?0x242e37:0x788b92);
      w.surface(m-.36,m+.36,y+2.32,y+2.43,.394,k.uv('light'));
      for(let row=1;row<7;row++){
        const h=y+(base-y)*row/7;
        w.surface(m-.675,m+.675,h,h+.031,.376,0x36414a);
      }
    }
    if(wing==='T'){
      if(lift===0)drum(k,local,y);
      // Recessed dark stone portal under a broad projecting lintel.
      w.extrusion(0,half*2,y+4.33,y+4.79,-.27,.84,graphite,ivory);
      w.surface(.08,half*2-.08,y+4.41,y+4.48,.862,k.uv('light'));
      w.extrusion(0,half*2,base-.51,base,-.43,.65,graphite,steel);
    }
    return porch;
  }
  if(wing==='T')door([-15.46,-25,0,-1],1,'북관');
  return door(site.entry,0,site.sign);
}

export async function dongja(site){
  const kit=officeKit({...site,letters,strokeRadius:.45},dongjaGlass(site.wing));
  const coll=[],far=[],walls=[];
  const k={...kit,site,...roofTerraces(kit,coll,far,walls)};
  const porch=lobby(k,coll);
  if(site.wing==='K')lifeTower(k);
  else if(site.wing==='T')twinCity(k,coll[0].pts);
  else asterium(k);
  // roofStop requires the destination slab and door to reference the
  // same lift. Leave the intermediate service and podium roofs unbound.
  for(const part of coll){
    if(part.h===site.h)part.lift=site.wing==='T'&&part.pts.every(([,v])=>v<-15)?1:0;
  }
  assert.equal(Math.max(...coll.map(v=>v.h)),site.h);
  assert.ok(coll.every(v=>v.lift!==undefined));
  return {asset:await kit.finish(),coll,far,walls,porch};
}
