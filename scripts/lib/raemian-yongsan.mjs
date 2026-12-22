// Three arms on each of two neighbouring parcels. The crowns and shafts
// turn with the long axis between the two original map pins.
import assert from 'node:assert/strict';
import {officeKit} from './teheran-office.mjs';
import {shopfront} from './yeouido-facades.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {yongsanGlass} from './raemian-yongsan-glass.mjs';
import {platform} from './raemian-yongsan-arcade.mjs';
import {link} from './raemian-yongsan-bridge.mjs';
import {shaft} from './raemian-yongsan-shaft.mjs';

const f=v=>+v.toFixed(3);

function doors(k,lower){
  const {site,coll}=k;
  const shop=shopfront(k,site,lower);
  const sides=k.sides(shop.pts);
  function entrance([face,s],label,lift){
    const wall=sides[face],a=s-5.73,b=s+5.73;
    assert.ok(a>.35&&b<wall.length-.35);
    const xy=(at,t)=>{
      const [x,,z]=wall.p(at,0,t);
      return [x,z];
    };
    const [x,z]=xy(s,1.87),base=f(k.grade(x,z));
    const bounds=k.entry(xy(a,.094),xy(b,.094),base,lower,label);
    for(const part of bounds)coll.push({...part,lift});
    for(const u of [a,b]){
      wall.extrusion(u-.27,u+.27,base-.36,lower,.052,.52,0x919c9d);
      wall.surface(u-.08,u+.08,base+.44,base+4.25,.55,k.uv('liner'));
    }
    return [...k.world(x,z).map(f),6.4];
  }
  entrance(site.hall,'20',1);
  const porch=entrance(site.porchWall,site.wing,0);
  // Give the two door leaves priority at the shared lintel height.
  // The wall behind them cannot summon a different lift.
  coll.push({...shop,lift:false});
  return porch;
}

export async function raemian(site){
  const kit=officeKit(site,yongsanGlass(site.wing==='A'?1:21));
  const {x,z,ry,ground}=site,c=Math.cos(ry),s=Math.sin(ry);
  const world=(a,b)=>[x+c*a+s*b,z+c*b-s*a];
  const grade=(a,b)=>ground(...world(a,b))-ground(x,z);
  const coll=[],far=[],walls=[];
  const k={...kit,...roofTerraces(kit,coll,far,walls),site,world,grade,coll,far,walls};
  // One 11.59 m deep commercial deck spans two different DEM samples.
  const lower=f(site.base-11.59);
  const porch=doors(k,lower);
  platform(k,lower);
  const landing=shaft(k);
  const hall=link(k);
  return {asset:await kit.finish(),coll,far,walls,porch,landings:[landing,hall]};
}
