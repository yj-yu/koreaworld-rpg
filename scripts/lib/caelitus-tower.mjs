// The lower north wing and the taller river-facing wing have separate
// rooflines. The worker retains all three shop and entrance footprints.
import assert from 'node:assert/strict';
import { officeKit } from './teheran-office.mjs';
import { shopfront,soffit } from './yeouido-facades.mjs';
import { riverGlass } from './caelitus-glass.mjs';
import { bridges,club } from './caelitus-bridge.mjs';

const {cos,sin,min,max}=Math;
const white=0xdce7ea,silver=0xb8c8ce,steel=0x607b8f,slate=0x344c60;
const sea=0x315671,cyan=0x62879d;
const base=6.96;
const tidy=v=>+v.toFixed(3);

function entrances(kit,site,coll){
  const {x,z,ry,ground}=site;
  const shop=shopfront(kit,site,base),sides=kit.sides(shop.pts);
  const c=cos(ry),s=sin(ry),dem=ground(x,z);
  const world=([u,,v])=>[x+u*c+v*s,z+v*c-u*s];
  coll.push(shop);
  const door=([i,at],lift,label)=>{
    const side=sides[i],half=5.94;
    assert.ok(at>half&&at+half<side.length);
    const p=u=>{
      const [a,,b]=side.p(at+u,0,.09);
      return [a,b];
    };
    const porch=[...world(side.p(at,0,1.86)).map(tidy),6.4];
    const y=tidy(ground(...porch)-dem);
    assert.ok(y+4.8<base);
    for(const shape of kit.entry(p(-half),p(half),y,base,label))coll.push({...shape,lift});
    for(const a of [-half,half]){
      const u=at+a;
      side.extrusion(u-.31,u+.31,y-.44,base,.055,.54,steel,silver);
      side.surface(u-.085,u+.085,y+.31,y+4.09,.56,kit.uv('liner'));
    }
    return porch;
  };
  for(const w of sides)if(w.length>.6){
    w.extrusion(0,w.length,base-.62,base-.04,.04,.32,slate,silver);
    w.cap(0,w.length,base-.62,.27,.09,silver);
  }
  if(site.wing===103)door([1,8.42],1,'17');
  return door(site.entrance,0);
}

function elevation(kit,side,from,to,rows,seed){
  const {length:l,surface,extrusion:rib}=side;
  const n=l>24?4:2;
  const gap=1.34,span=(l-gap)/n,step=(to-from)/rows;
  // A narrow service strip separates the two banks of apartments.
  const left=(l-gap)/2;
  const sheet=(a,b,offset,width,d)=>{
    for(let t=0;t<rows;t+=20){
      const count=min(rows-t,20),hi=to-step*t;
      surface(a,b,hi-step*count,hi,d,kit.uv('river',offset/20,(offset+width)/20,count/20,0));
    }
  };
  sheet(left,left+gap,18,2,0);
  for(let j=0;j<n;j++){
    const a=j*span+(j>=n/2?gap:0);
    sheet(a,a+span,((seed+j)%4)*4,4,.046);
    const inner=a+span*.5;
    surface(inner-.049,inner+.049,from,to,.078,silver);
  }
  for(let j=0;j<=n;j++){
    const a=j*span+(j>n/2?gap:0);
    const w=j===0||j===n?.16:.113;
    rib(a-w,a+w,from,to,-.08,.205,white,silver);
  }
  rib(left+gap-.113,left+gap+.113,from,to,-.04,.205,white,silver);
  for(let j=1;j<rows;j++){
    const y=to-step*j;
    surface(.05,l-.05,y-.036,y+.036,.063,silver);
  }
  rib(0,l,to-.133,to,.02,.207,silver,white);
}

function crown(kit,site,coll,far,walls,w,d,y,shoulder){
  const {rect,block,uv,sides,plant}=kit;
  const {h}=site;
  // Open steel screens over the two plant wells. Keep the open gaps
  // free both in the silhouette and in the collision mesh.
  for(const dir of [-1,1]){
    const x=dir*10.37;
    for(const [z,Y] of [[-8.9,shoulder],[4.72,y],[11.41,y]]){
      const a=x-3.52,b=x+3.52,f=z-2.74,g=z+2.74;
      plant(x,z,5.54,3.78,Y,1.54);
      coll.push([x-2.77,x+2.77,z-1.89,z+1.89,Y+1.602,site.ry,Y]);
      const rim=Y===y?h-.43:Y+2.61;
      for(const wall of sides(rect(a,b,f,g))){
        const {length:l,extrusion:rib}=wall;
        for(let k=0;k<3;k++){
          const u=k*l/3;
          rib(u-.064,u+.064,Y,rim,.012,.14,silver,white);
        }
        rib(0,l,rim-.32,rim,-.21,.15,white);
        rib(0,l,Y+1.41,Y+1.54,-.04,.11,steel);
        wall.surface(.06,l-.06,rim-.25,rim-.14,.177,steel);
        const [x1,,z1]=wall.p(0,0,-.06),[x2,,z2]=wall.p(l,0,.16);
        coll.push([min(x1,x2),max(x1,x2),min(z1,z2),max(z1,z2),rim,site.ry,rim-.32]);
      }
    }
    block(x-.18,x+.18,d-.81,d-.43,h-.43,h-.06,steel);
    const lamp=sides(rect(x-.2,x+.2,d-.84,d-.4));
    for(const side of lamp)side.surface(0,side.length,h-.34,h-.037,.016,uv('red'));
  }
  for(const [Y,a,b] of [[shoulder,-d,-1.35],[y,-1.35,d]]){
    for(const wall of sides(rect(-w,w,a,b))){
      wall.extrusion(0,wall.length,Y-.14,Y+.59,-.19,.13,white);
      wall.surface(wall.length,0,Y,Y+.59,-.19,steel);
      const [x1,,z1]=wall.p(0,0,-.19),[x2,,z2]=wall.p(wall.length,0,.13);
      coll.push([min(x1,x2),max(x1,x2),min(z1,z2),max(z1,z2),Y+.59,site.ry,Y-.14]);
    }
  }
  block(-3.82,3.82,-13.72,-3.42,shoulder,shoulder+1.15,slate,silver);
  coll.push([-3.82,3.82,-13.72,-3.42,shoulder+1.15,site.ry,shoulder]);
  const pad=kit.helipad(0,7.14,13.82,13.88,y,h,0x929d9c);
  coll.push([...pad,site.ry,y]);
  far.push([...pad.slice(0,4),y,h,silver]);
  walls.push(0);
}

export async function caelitus(site){
  const kit=officeKit(site,riverGlass(site.wing));
  const {h,wing,floors,shoulder,deck}=site;
  const w=wing===101?14.87:14.52,d=wing===101?14.68:15.37;
  const coll=[],far=[],walls=[],porch=entrances(kit,site,coll);
  const top=tidy(h-4.76),floor=(top-deck)/(floors-16),cut=tidy(top-floor*(floors-shoulder));
  const plan=kit.rect(-w,w,-d,d),upper=kit.rect(-w,w,-1.35,d);
  soffit(kit,plan,base,steel);
  for(const [p,low,high,count,offset] of [[plan,base,deck,14,0],[plan,deck,cut,shoulder-16,1],[upper,cut,top,floors-shoulder,2]]){
    for(const [i,side] of kit.sides(p).entries())elevation(kit,side,low,high,count,i+offset+wing);
  }
  kit.roof(kit.rect(-w,w,-d,-1.35),cut,0x849698);
  kit.roof(upper,top,0x6b8082);
  coll.push({pts:plan,low:base,h:cut},{pts:upper,low:cut,h:top});
  far.push([-w,w,-d,d,base,cut,sea],[-w,w,-1.35,d,cut,top,cyan]);
  walls.push(-14,-14);
  crown(kit,site,coll,far,walls,w,d,top,cut);
  if(wing===103)bridges(kit,site,coll,far,walls);
  club(kit,site,coll,far,walls,w,d);
  return {asset:await kit.finish(),coll,far,walls,porch};
}
