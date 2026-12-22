// The plaza is almost five metres below the centre of Gateway Tower.
// Keep the entrance, canopy and mullion footings on the street grade.
import assert from 'node:assert/strict';
import { officeKit } from './teheran-office.mjs';
import { shopfront } from './yeouido-facades.mjs';
import { roofTerraces } from './roof-terraces.mjs';
import { sowolGlass } from './sowol-glass.mjs';
import { gateway,station,apartments,centre } from './sowol-towers.mjs';

const letters={
  게:'11 41 49/45 65/61 6a/91 9a',
  이:'22 42 53 58 49 29 18 13 22/81 8a',
  트:'81 21 27 87/24 84/1a 9a',
  웨:'21 41 52 53 44 24 13 12 21/16 56/36 39/58 78/71 7a/91 9a',
  서:'31 35 19/35 59/55 85/81 8a',
  울:'31 71 82 73 33 22 31/15 95/55 57/27 87 88 28 2a 8a',
  역:'21 41 52 54 45 25 14 12 21/81 86/62 82/64 84/27 87 8a',
  남:'11 15 55/71 76/74 94/27 87 8a 2a 27',
  산:'31 33 15/33 55/71 77/74 94/28 2a 8a',
  관:'11 51 55/36 33/16 66/71 77/74 94/28 2a 8a',
  동:'81 21 24 84/54 56/16 96/37 77 88 89 7a 3a 29 28 37',
  더:'51 11 19 59/81 8a/55 85',
  센:'31 33 16/33 56/44 64/61 67/91 98/28 2a 8a',
};
const chalk=0xd3d2ca,steel=0x647687,rust=0xb97e63,slate=0x3d4753;
const {cos,sin,hypot,round,max}=Math;

// Columns run along the east plaza. They flank both sides of the
// central canopy, leaving the lift approach clear on the slope.
function portico(k,at){
  const {base}=k.site;
  const y=base-.73;
  for(const sign of [-1,1]){
    for(let i=0;i<4;i++){
      const z=.21+sign*(6.91+2.61*i);
      const x=14.57;
      const ground=at(x,z)-.61;
      k.box([x-.41,x+.81,z-.48,z+.48],ground,y,chalk);
      for(const [lo,hi] of [[ground,ground+1.36],[y-.55,y]]){
        k.box([x-.49,x+.92,z-.57,z+.57],lo,hi,0xb7b8ad,chalk);
      }
    }
  }
  k.box([13.95,15.94,-15.13,15.55],y,base,0x928e85,chalk);
  const face=k.strip([15.94,-15.13],[15.94,15.55]);
  for(let i=0;i<46;i++){
    const t=(i+.5)*face.length/46;
    face.extrusion(t-.123,t+.123,y-.18,y+.46,-.72,.35,chalk);
  }
  const front=k.strip([14.68,-4.48],[14.68,4.9]);
  for(let i=0;i<=18;i++){
    const t=i*front.length/18;
    front.extrusion(t-.054,t+.054,y-1.25,y-.67,-.06,1.24,steel);
  }
}

function arcade(k,coll){
  const {site,entry,sides}=k;
  const {x,z,ry,base,ground,wing,sign}=site,c=cos(ry),s=sin(ry);
  const shop=shopfront(k,site,base);
  coll.push({...shop,lift:false});
  const homes=wing==='W'||wing==='E';
  const stone=homes?rust:wing==='L'?steel:chalk;
  const at=(u,v)=>ground(x+c*u+s*v,z+c*v-s*u)-ground(x,z);
  for(const {length:l,p,extrusion:rib,surface} of sides(shop.pts)){
    if(l<.23)continue;
    rib(0,l,base-.74,base,-.035,.32,stone,chalk);
    surface(.014,l-.014,base-.51,base-.35,.332,slate);
    if(l<2.9||wing==='J'&&p(l/2,0)[0]>14)continue;
    const count=max(1,round(l/(homes?5.87:4.6)));
    for(let i=0;i<count;i++){
      const t=l*(i+.5)/count;
      const [a,,b]=p(t,0),y=at(a,b)-.39;
      rib(t-.25,t+.25,y,base-.74,-.074,.238,stone);
      surface(t-.09,t+.09,y+.62,base-1.24,.251,slate);
      surface(t-.07,t+.07,y+2.43,y+2.86,.268,k.uv('light'));
    }
    if(wing==='G'||wing==='L'){
      // The downhill side exposes a second row of shop windows.
      rib(0,l,base-4.91,base-4.42,-.07,.256,stone);
      surface(0,l,base-4.64,base-4.51,.267,slate);
    }
  }
  const [u,v,dx,dz]=site.entry,len=hypot(dx,dz);
  const point=(t,d=0)=>[u+(dx*t+dz*d)/len,v+(dz*t-dx*d)/len];
  const [U,V]=point(0,1.78),y=at(U,V);
  const porch=[+(x+c*U+s*V).toFixed(2),+(z+c*V-s*U).toFixed(2),6.6];
  assert.ok(base-y>6.22);
  const left=point(-5.8),right=point(5.8);
  const {surface,extrusion:rib}=k.strip(left,right);
  for(const part of entry(left,right,y,base,sign))coll.push({...part,lift:0});
  for(const t of [.62,10.98]){
    rib(t-.59,t+.59,y-.89,base-.11,-2.14,.43,stone,chalk);
    surface(t-.43,t+.43,y+.24,y+3.15,.451,slate);
    surface(t-.32,t+.32,y+2.28,y+2.41,.466,k.uv('light'));
    for(let j=y+.8;j<base-.23;j+=.79)surface(t-.57,t+.57,j,j+.037,.446,steel);
  }
  rib(-.044,11.644,y+4.67,y+5.21,-.17,.74,stone,chalk);
  surface(.07,11.53,y+4.72,y+4.79,.762,k.uv('light'));
  if(base-y>8){
    const n=round((base-y-5.21)/1.38);
    for(let i=1;i<n;i++){
      const Y=y+5.21+(base-y-5.21)*i/n;
      rib(1.2,10.4,Y-.074,Y+.057,-.08,.37,steel,chalk);
    }
  }
  if(wing==='J')portico(k,at);
  return porch;
}

export async function sowol(site){
  const kit=officeKit({...site,letters,strokeRadius:.435},sowolGlass(site.wing));
  const coll=[],far=[],walls=[];
  const k={...kit,site,...roofTerraces(kit,coll,far,walls)};
  const porch=arcade(k,coll);
  if(site.wing==='G')gateway(k,coll[0].pts);
  else if(site.wing==='L')station(k,coll[0].pts);
  else if(site.wing==='J')centre(k);
  else apartments(k,coll[0].pts);
  const highest=coll.filter(v=>v.h===site.h);
  assert.equal(highest.length,1);
  highest[0].lift=0;
  assert.equal(Math.max(...coll.map(v=>v.h)),site.h);
  assert.ok(coll.every(v=>v.lift!==undefined));
  return {asset:await kit.finish(),coll,far,walls,porch};
}
