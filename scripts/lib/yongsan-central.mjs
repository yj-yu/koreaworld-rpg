// The local street mesh preserves the original footprint. Ground
// glazing, portals and elevators follow its independent survey edges.
import assert from 'node:assert/strict';
import {officeKit} from './teheran-office.mjs';
import {shopfront} from './yeouido-facades.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {homeGlass} from './yongsan-central-glass.mjs';
import {apartments} from './yongsan-central-walls.mjs';
import {terrace} from './yongsan-central-garden.mjs';
import {crown} from './yongsan-central-roofs.mjs';

const masonry=0xc5b9a8,brass=0xae8d67,cap=0xe6dbca,grey=0x534e49;
function gallery(k,coll){
  const {site,sides,strip,uv}=k;
  const {x,z,ry,entry:[u,v,dx,dz],ground,base}=site;
  const c=Math.cos(ry),s=Math.sin(ry);
  const global=(a,b)=>[x+c*a+s*b,z+c*b-s*a];
  const at=(a,b)=>ground(...global(a,b))-ground(x,z);
  const len=Math.hypot(dx,dz);
  const local=(t,d=0)=>[u+(dx*t+dz*d)/len,v+(dz*t-dx*d)/len];
  const shop=shopfront(k,site,base);
  coll.push({...shop,lift:false});
  const sidesHere=sides(shop.pts);
  for(const {length:l,extrusion:rib,surface,p} of sidesHere){
    if(l<.34)continue;
    rib(-.03,l+.03,base-1.22,base,-.086,.39,masonry,cap,grey);
    surface(.012,l-.012,base-.36,base-.27,.407,brass);
    rib(-.03,l+.03,base-.15,base+.021,-.096,.64,brass,cap);
    const n=Math.ceil(l/4.58);
    for(let i=0;i<n;i++){
      const t=l*(i+.5)/n;
      const [a,,b]=p(t,0);
      if(Math.hypot(a-u,b-v)<6.17)continue;
      const y=at(a,b);
      rib(t-.24,t+.24,y-.41,base-1.22,-.13,.36,masonry,cap);
      surface(t-.135,t+.135,y+.25,base-1.43,.374,grey);
      surface(t-.093,t+.093,y+3.14,y+3.76,.387,uv('light'));
    }
  }
  const [a,b]=local(0,1.81),y=at(a,b);
  const [X,Z]=global(a,b);
  const left=local(-5.8),right=local(5.8);
  for(const part of k.entry(left,right,y,base,site.sign))coll.push({...part,lift:0});
  const w=strip(left,right);
  for(const i of [.55,11.05]){
    w.extrusion(i-.41,i+.41,y-.43,base-1.23,-.38,1.13,masonry,cap,grey);
    w.surface(i-.19,i+.19,y+.3,base-1.53,1.158,brass);
    for(let j=0;j<4;j++){
      const t=y+.48+.38*j;
      w.surface(i-.162,i+.162,t,t+.07,1.172,uv('light'));
    }
    const edge=(t,d)=>local(t-5.8,d);
    k.volume([edge(i-.41,-.38),edge(i+.41,-.38),edge(i+.41,1.13),edge(i-.41,1.13)],y-.43,base-1.23);
  }
  w.extrusion(-.08,11.68,base-1.79,base-.68,-.18,1.4,brass,cap,grey);
  w.surface(.28,11.32,base-1.61,base-1.52,1.431,uv('light'));
  return [+X.toFixed(2),+Z.toFixed(2),6.6];
}

export async function centralPark(site){
  const letters={
    정:'11 51/31 33 15/33 55/71 76/74 54/37 77 88 89 7a 3a 29 28 37',
    원:'22 42 53 44 24 13 22/16 66/36 38/81 88/87 67/29 2a 8a',
  };
  const kit=officeKit({...site,letters},homeGlass(site.wing));
  const coll=[],far=[],walls=[];
  const k={...kit,site,coll,far,walls,...roofTerraces(kit,coll,far,walls)};
  const porch=gallery(k,coll);
  crown(k,apartments(k));
  const landings=terrace(k);
  const highest=coll.filter(b=>b.h===site.h);
  assert.equal(highest.length,1);
  highest[0].lift=0;
  assert.equal(Math.max(...coll.map(v=>v.h)),site.h);
  assert.ok(coll.every(v=>v.lift!==undefined));
  return {asset:await kit.finish(),coll,far,walls,porch,landings};
}
