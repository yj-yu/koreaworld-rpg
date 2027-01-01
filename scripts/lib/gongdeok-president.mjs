// The shop and lift use the original ground polygon. The eight-floor
// podium, cross-shaped tower and round crown use a common local grid.
import assert from 'node:assert/strict';
import {officeKit} from './teheran-office.mjs';
import {shopfront} from './yeouido-facades.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {presidentGlass} from './gongdeok-glass.mjs';
import {hotel} from './gongdeok-hotel.mjs';
import {wings} from './gongdeok-wings.mjs';
import {crown} from './gongdeok-crown.mjs';

const f=v=>+v.toFixed(3);

function lobby(k,top){
  const {site,coll}=k;
  const shop=shopfront(k,site,top);
  const wall=k.sides(shop.pts)[site.door];
  const xy=(u,d)=>{
    const [x,,z]=wall.p(u,0,d);
    return [x,z];
  };
  const half=wall.length/2;
  assert.ok(half>6.8&&half<7.6);
  const [x,z]=xy(half,1.87);
  // The search pin stands out in the court. Read the paving at the
  // outside of the frame so the door sill meets the walking surface.
  const a=half-5.64,b=half+5.64,low=f(k.grade(...xy(half,.48)));
  const doors=k.entry(xy(a,.095),xy(b,.095),f(k.grade(x,z)),top,site.sign,low);
  coll.push(...doors,{...shop,lift:false});
  for(const s of [a,b]){
    wall.extrusion(s-.26,s+.26,low-.34,top,.049,.61,0x715437,0xb99a62);
    wall.surface(s-.075,s+.075,low+.48,low+3.76,.625,k.uv('liner'));
  }
  return [...k.world(x,z).map(f),6.5];
}

export async function president(site){
  const kit=officeKit({...site,joinLetters:true},presidentGlass(site.unit));
  const {x,z,ry,ground,origin,dem,axis}=site;
  const c=Math.cos(ry),s=Math.sin(ry);
  const world=(u,v)=>[x+c*u+s*v,z+c*v-s*u];
  const grade=(u,v)=>ground(...world(u,v))-dem;
  const plan=(u,v)=>[f(u-origin[0]),f(v-origin[1])];
  const coll=[],far=[],walls=[];
  const k={...kit,...roofTerraces(kit,coll,far,walls),site,coll,far,walls,world,grade,plan};
  const low=f(21.1-dem);
  const porch=lobby(k,low);
  hotel(k,low);
  const [X,Z]=plan(...axis);
  wings(k,X,Z);
  const landing=crown(k,X,Z);
  return {asset:await kit.finish(),coll,far,walls,porch,landing};
}
