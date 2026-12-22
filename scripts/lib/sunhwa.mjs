// Retain each survey corner and its address. Place the side columns
// and the canopy on the same sill as the lift trigger.
import assert from 'node:assert/strict';
import {officeKit} from './teheran-office.mjs';
import {shopfront} from './yeouido-facades.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {sunhwaGlass} from './sunhwa-glass.mjs';
import {offices} from './sunhwa-offices.mjs';
import {entranceFrame} from './sunhwa-fronts.mjs';
import {plantRoom} from './sunhwa-roofs.mjs';

const letters={
  통:'81 21 25 85/23 83/55 56/16 96/37 77 88 89 7a 3a 29 28 37',
  일:'22 42 53 54 45 25 14 13 22/81 85/26 86 88 28 2a 8a',
  로:'21 81 84 24 27 87/57 59/19 99',
  길:'11 51 55/81 85/26 86 88 28 2a 8a',
  퍼:'11 51/19 59/21 29/41 49/55 85/81 8a',
  시:'31 35 19/35 59/81 8a',
  픽:'11 51/15 55/21 25/41 45/81 86/27 87 8a',
  순:'51 52 24/52 84/15 95/55 58/28 2a 8a',
  화:'21 41/13 53/25 45 56 47 27 16 25/37 39/19 69/71 7a/75 95',
  오:'31 71 82 85 76 36 25 22 31/56 59/19 99',
  렌:'11 41 43 13 16 46/44 64/61 67/91 97/28 2a 8a',
  지:'11 51/31 35 19/35 59/81 8a',
  은:'31 71 82 83 74 34 23 22 31/16 96/28 2a 8a',
  행:'21 31/13 43/24 34 45 36 26 15 24/61 66/64 84/91 96/37 77 88 89 7a 3a 29 28 37',
};
const granite=0xc2bfba,slate=0x374452,silver=0xbec9ce;

function podium(k,coll){
  const {site,sides,strip,uv}=k;
  const {x,z,ry,ground,base,wing}=site,c=Math.cos(ry),s=Math.sin(ry);
  const at=(u,v)=>ground(x+c*u+s*v,z+c*v-s*u)-ground(x,z);
  const shop=shopfront(k,site,base);
  coll.push({...shop,lift:false});
  const tint=wing==='S'?0x906c5d:wing==='O'?granite:wing==='H'?0xd5d1bf:silver;
  const [u,v,dx,dz]=site.entry,len=Math.hypot(dx,dz);
  const local=(t,d=0)=>[u+(dx*t+dz*d)/len,v+(dz*t-dx*d)/len];
  for(const {length:l,surface,p,extrusion:rib} of sides(shop.pts)){
    if(l<.4)continue;
    rib(0,l,base-.75,base,-.11,.26,tint);
    surface(0,l,base-.57,base-.42,.272,slate);
    const n=Math.round(l/(wing==='A'?3.21:4));
    for(let j=0;j<n;j++){
      const t=l*(j+.5)/n;
      const [a,,b]=p(t,0);
      if(Math.hypot(u-a,v-b)<6)continue;
      const bottom=at(a,b)-.48;
      rib(t-.25,t+.25,bottom,base-.75,-.1,.33,tint);
      surface(t-.12,t+.12,bottom+.17,base-1,.343,slate);
      surface(t-.08,t+.08,bottom+3,bottom+3.4,.354,uv('light'));
    }
  }

  const [U,V]=local(0,1.81),y=at(U,V);
  const porch=[+(x+c*U+s*V).toFixed(2),+(z+c*V-s*U).toFixed(2),6.6];
  assert.ok(base-y>=6.25,site.id+' door headroom');
  const left=local(-5.8),right=local(5.8);
  for(const part of k.entry(left,right,y,base,site.sign))coll.push({...part,lift:0});
  const wall=strip(left,right);
  entranceFrame(k,wall,y,tint);
  return porch;
}

export async function sunhwa(site){
  const kit=officeKit({...site,letters,strokeRadius:.455},sunhwaGlass(site.wing));
  const coll=[],far=[],walls=[];
  const k={...kit,site,...roofTerraces(kit,coll,far,walls)};
  const porch=podium(k,coll);
  const rim=offices(k);
  plantRoom(k,rim);
  const highest=coll.filter(b=>b.h===site.h);
  assert.equal(highest.length,1);
  highest[0].lift=0;
  assert.equal(Math.max(...coll.map(t=>t.h)),site.h);
  assert.ok(coll.every(v=>v.lift!==undefined));
  return {asset:await kit.finish(),coll,far,walls,porch};
}
