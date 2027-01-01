// Both apartments share a street footprint and a map pin. Above the
// podium retain the two separate towers and the gap under the sky gym.
import assert from 'node:assert/strict';
import { officeKit } from './teheran-office.mjs';
import { shopfront,soffit } from './yeouido-facades.mjs';
import { dcubeGlass } from './dcube-glass.mjs';
import { skyGym } from './dcube-skygym.mjs';

const {cos,sin,min,max,round,PI}=Math;
const trim=0xe3ddcd,tile=0xcdbea1,bronze=0xa5967a;
const glass=0x294760,steel=0x5d707d,shadow=0x253743;
const base=7.62,top=176.85;
const tidy=n=>+n.toFixed(3);

function street(kit,site,coll){
  const {x,z,ry,ground}=site,c=cos(ry),s=sin(ry),dem=ground(x,z);
  const plinth=shopfront(kit,site,base);
  coll.push({...plinth,lift:false});
  const walls=kit.sides(plinth.pts);
  for(const w of walls)if(w.length>.5){
    w.surface(0,w.length,base-.73,base-.25,.21,bronze);
    w.cap(0,w.length,base-.25,.03,.21,trim);
    w.cap(0,w.length,base-.73,.21,.03,bronze);
    w.surface(0,w.length,base-.68,base-.59,.235,shadow);
  }
  // Two residential lobbies and a shared entrance in the recessed
  // diagonal between them. Fit the sill to the local slope in each case.
  const door=(i,t,lift,label)=>{
    const {length:l,p}=walls[i],half=5.48;
    assert.ok(t>half&&t+half<l);
    const edge=d=>{
      const [u,,v]=p(t+d,0,.09);
      return [u,v];
    };
    const [u,,v]=p(t,0,1.86);
    const porch=[tidy(x+u*c+v*s),tidy(z+v*c-u*s),6.4];
    const sill=tidy(ground(...porch)-dem);
    assert.ok(sill+4.8<base);
    for(const q of kit.entry(edge(-half),edge(half),sill,base,label))coll.push({...q,lift});
    return porch;
  };
  door(50,6,0,'A');
  door(37,14,1,'B');
  return door(40,7.14,2,'30');
}

// The projecting bays turn through 45 degrees toward the road.
// The smaller railway-side tower has only the east projection.
function outline(x,z,west){
  const wing=[[7,-15],[15.45,-24.48],[23.44,-16.06],[17.9,-10.51]];
  const left=west?wing.map(([u,v])=>[-u,v]).reverse():[[-17.9,-15]];
  return [...left,...wing,[17.9,15],[-17.9,15]].map(([u,v])=>[tidy(u+x),tidy(v+z)]);
}

function facade(kit,side,deck,index){
  const {length:l,surface,extrusion:rib}=side;
  const n=max(1,round(l/8.25)),step=l/n;
  const skin=(a,b,lo,hi,rows,k)=>{
    for(let row=0;row<rows;row+=16){
      const r=min(16,rows-row),pitch=(hi-lo)/rows;
      const start=(k+row/4)%5*3;
      surface(a,b,hi-pitch*(row+r),hi-pitch*row,0,
        kit.uv('flats',start/20,(start+5)/20,r/16,0));
    }
  };
  for(let j=0;j<n;j++){
    const a=j*step,b=a+step;
    skin(a,b,base,deck,27,index+j);
    skin(a,b,deck+6.8,top,20,index+j+3);
    if(j){
      const w=n===4&&j===2?.68:.26;
      for(const [low,high] of [[base,deck],[deck+6.8,top]]) {
        rib(a-w,a+w,low,high,-.06,.13,tile,trim);
        surface(a-w+.052,a-w+.14,low,high,.156,trim);
      }
    }
  }
  for(const u of [0,l]){
    rib(u-.29,u+.29,base,top,-.22,.28,tile,trim);
    surface(u-.24,u+.24,base,top,.3,trim);
  }
  // Continuous dark louvres pick out the two storeys of the bridge.
  surface(0,l,deck,deck+6.8,0,kit.uv('lobby'));
  for(let j=0;j<9;j++){
    const y=deck+6.8*j/8;
    if(!j||j===8)rib(-.13,l+.13,y-.165,y+.165,-.02,.45,shadow,steel);
    else surface(.26,l-.26,y-.159,y+.159,.177,shadow);
  }
  rib(-.16,l+.16,base,base+.37,-.1,.32,trim);
  rib(-.31,l+.31,top-.32,top+.48,-.29,.52,trim);
  surface(l,0,top,top+.48,-.29,steel);
}

function crown(kit,site,coll,far,walls,x,z,plan,lift){
  const {h}=site,{rect,block,uv,sides}=kit;
  // Rectangular colliders default to the first lift. Explicitly bind
  // each pad to its own door and keep the plant and frame out of the
  // eight lift probes cast from street level.
  const fit=(a,b,c,d,low,high,stop=false)=>coll.push({
    pts:rect(tidy(a),tidy(b),tidy(c),tidy(d)),low:tidy(low),h:tidy(high),lift:stop,
  });
  kit.roof(plan,top,0x84877e);
  for(const side of sides(plan)){
    const {length:l,p}=side;
    const pts=[[0,-.29],[l,-.29],[l,.52],[0,.52]].map(([a,b])=>{
      const [u,,v]=p(a,0,b);
      return [tidy(u),tidy(v)];
    });
    coll.push({pts,low:top,h:top+.48,lift:false});
  }
  // Open service wells around the central helipad. Only the edge
  // beams and columns interrupt the view between the wells.
  for(const dir of [-1,1]){
    const u=x+dir*12.37;
    for(const v of [z-6.6,z+6.6]){
      kit.plant(u,v,5.03,6.5,top,1.88);
      fit(u-2.515,u+2.515,v-3.25,v+3.25,top,top+1.944);
    }
  }
  for(const side of sides(rect(x-16.96,x+16.96,z-14.14,z+14.14))){
    const {length:l,p,extrusion:rib,surface}=side;
    const y=h-.39;
    for(let j=0;j<4;j++){
      const a=l*j/4;
      const [u,,v]=p(a,0);
      block(u-.33,u+.33,v-.33,v+.33,top,y,tile,trim);
      fit(u-.33,u+.33,v-.33,v+.33,top,y);
    }
    // The railway photographs show deep end panels and a shaded
    // reveal directly below the lighter top rail.
    rib(0,l,y-.96,y,-.37,.39,trim);
    surface(l,0,y-.96,y,-.37,bronze);
    surface(0,l,y-.76,y-.55,.41,steel);
    for(const [a,b] of [[.31,1.58],[l-1.58,l-.31]]){
      surface(a,b,top,y-.89,.255,tile);
      surface(b,a,top,y-.89,.209,bronze);
      surface(a,b,y-1.97,y-1.18,.292,glass);
      const [x0,,z0]=p(a,0,.209),[x1,,z1]=p(b,0,.255);
      fit(min(x0,x1),max(x0,x1),min(z0,z1),max(z0,z1),top,y-.89);
    }
    const [a,,b]=p(0,0,-.37),[c,,d]=p(l,0,.39);
    fit(min(a,c),max(a,c),min(b,d),max(b,d),y-.96,y);
    const [u,,v]=p(0,0);
    block(u-.19,u+.19,v-.19,v+.19,y,h-.08,steel);
    for(const wall of sides(rect(u-.2,u+.2,v-.2,v+.2)))wall.surface(0,.4,h-.31,h-.036,.02,uv('marker'));
  }
  const pad=kit.helipad(x,z,16.72,16.72,top,h,0xabb2a5);
  fit(...pad.slice(0,4),top,h,lift);
  far.push([...pad.slice(0,4),top,h,trim]);
  walls.push(0);
}

export async function residences(site){
  const kit=officeKit(site,dcubeGlass);
  const coll=[],far=[],walls=[],porch=street(kit,site,coll);
  const deck=site.landings[2][3];
  for(const [i,[x,z]] of site.landings.slice(0,2).entries()){
    const plan=outline(x,z,!i);
    soffit(kit,plan,base,steel);
    coll.push({pts:plan,low:base,h:top,lift:false});
    for(const [j,side] of kit.sides(plan).entries())facade(kit,side,deck,i*2+j);
    far.push([x-17.9,x+17.9,z-15,z+15,base,top,0xa89e8b]);
    walls.push(-14);
    for(const dir of i?[1]:[-1,1]){
      const u=x+dir*14.98;
      far.push([u-5.6,u+5.6,z-24.1,z-10.4,base,top,0xa89e8b,-dir*PI/4]);
      walls.push(-14);
    }
    crown(kit,site,coll,far,walls,x,z,plan,i);
  }
  skyGym(kit,site,coll,far,walls);
  return {asset:await kit.finish(),coll,far,walls,porch};
}
