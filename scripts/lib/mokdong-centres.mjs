// Streamed storefronts retain their shops, doors and road access.
import assert from 'node:assert/strict';
import { officeKit } from './teheran-office.mjs';
import { shopfront,soffit } from './yeouido-facades.mjs';
import { mokdongWindows } from './mokdong-glass.mjs';
import { broadcastingCentre } from './sbs-centre.mjs';
import { hyundai41 } from './hyundai-41.mjs';

const fix=v=>+v.toFixed(3);
function lobby(kit,site,coll,top){
  const {ground,ry,x,z}=site;
  const c=Math.cos(ry),s=Math.sin(ry);
  const dem=ground(x,z);
  const world=([a,,b])=>[x+c*a+s*b,z+c*b-s*a];
  const shop=shopfront(kit,site,top);
  coll.push({...shop,lift:false});
  const sides=kit.sides(shop.pts),front=sides[site.door];
  const middle=front.length/2,half=6.64;
  assert.ok(middle>half+.4);
  const porch=[...world(front.p(middle,0,1.82)).map(fix),7.1];
  const sill=fix(ground(...porch)-dem);
  assert.ok(sill+5.28<top);
  const end=t=>{
    const [a,,b]=front.p(middle+t,0,.094);
    return [a,b];
  };
  coll.push(...kit.entry(end(-half),end(half),sill,top));
  for(const side of sides){
    const {length:l,extrusion:rib,surface,p}=side;
    if(l<3.4)continue;
    const n=Math.max(1,Math.round(l/4.6));
    for(let i=0;i<=n;i++){
      const t=i*l/n;
      if(side===front && Math.abs(t-middle)<half+.28)continue;
      const low=ground(...world(p(t,0)))-dem;
      const a=Math.max(0,t-.19),b=Math.min(t+.19,l);
      rib(a,b,low-.43,top,-.03,.23,0xaab6b6,0xc6caca);
      rib(a-.025,b+.025,low-.43,low+.48,-.04,.29,0x5f7079);
    }
    rib(-.04,l+.04,top-.41,top,-.08,.39,0xa6b3b3,0xc8cdcc,0x526775);
    surface(.13,l-.13,top-.58,top-.46,.095,kit.uv('liner'));
  }
  return porch;
}

export async function mokdongCentre(site){
  const broadcast=site.id==='mokdong-broadcast-center';
  const kit=officeKit(site,mokdongWindows(broadcast));
  const coll=[],far=[],walls=[],base=broadcast?8.56:8.92;
  const porch=lobby(kit,site,coll,base);
  const proxy=(shape,wall)=>{far.push(shape);walls.push(wall);};
  const volume=(pts,low,h,lift=false)=>coll.push({pts:pts.map(p=>p.map(fix)),low:fix(low),h:fix(h),lift});
  function solid(pts,low,h,tint,finish,lift=false){
    for(const w of kit.sides(pts))w.surface(0,w.length,low,h,0,tint);
    kit.roof(pts,h,finish);
    soffit(kit,pts,low,tint);
    volume(pts,low,h,lift);
  }
  const draw=broadcast?broadcastingCentre:hyundai41;
  draw({...kit,site,base,volume,proxy,solid});
  assert.equal(Math.max(...coll.map(t=>t.h)),site.tip??site.h);
  return {asset:await kit.finish(),coll,far,walls,porch};
}
