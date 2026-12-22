// Both towers face Seosomun Park. Give every bank of windows a
// recess behind continuous structural piers and the slab edges.
import assert from 'node:assert/strict';
import {officeKit} from './teheran-office.mjs';
import {shopfront,soffit} from './yeouido-facades.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {brownstoneGlass} from './brownstone-glass.mjs';
import {crown} from './brownstone-roofs.mjs';

const limestone=0xc7c1b4,sill=0xe0dace,edge=0x877e70;
const bronze=0x644b42,steel=0x525e63,maroon=0x7c443b;
const {sin,cos,PI}=Math;

function tower(k,t,lift){
  const {site,uv,rect,tier,proxy}=k;
  const {cz:z,roof,floors}=t;
  const rows=floors-7,n=rows/2;
  const split=site.base+(roof-site.base)/2;
  // Both setbacks step back on all four sides at the mechanical belt.
  for(let zone=0;zone<2;zone++){
    const x=zone?10.32:10.96,d=zone?11.62:12.32;
    const a=zone?split:site.base,b=zone?roof:split;
    const bounds=[-.66-x,-.66+x,z-d,z+d];
    const plan=rect(...bounds);
    proxy(bounds,a,b,0x859497,-14);
    const faces=tier(plan,a,b,limestone);
    for(let i=0;i<4;i++){
      const {length:l,extrusion:rib,surface,cap}=faces[i];
      const width=l/3,off=(i+lift)%2*12;
      const low=zone?a+.24:a,high=zone?b:b-1.23;
      const pitch=(high-low)/n;
      for(let j=0;j<3;j++){
        const u=(off+j*4)/24;
        const row=zone?0:n;
        surface(j*width,(j+1)*width,low,high,0,uv('office',u,u+4/24,(row+n)/32,row/32));
      }
      // The texture already contains sash divisions. Only project their
      // metal edges and the two returns of each sill at close range.
      k.detail(()=>{
        for(let j=1;j<12;j++){
          if(j%4===0)continue;
          const p=j*width/4;
          surface(p-.046,p+.046,low,high,.077,steel);
        }
      });
      for(let j=0;j<=3;j++){
        const a=j*width;
        const radius=j%3?.43:.63;
        rib(Math.max(-.24,a-radius),Math.min(l+.24,a+radius),low,high,-.09,.34,limestone,sill,edge);
      }
      for(let j=0;j<=n;j++){
        const y=low+j*pitch;
        // Each end is inside a pier. Only the face and two returns
        // are exposed along the floor band.
        const bottom=y-(j?.34:0),top=y+(j<n?.31:0);
        surface(0,l,bottom,top,.235,limestone);
        k.detail(()=>{
          cap(0,l,top,0,.235,sill);
          cap(0,l,bottom,.235,0,edge);
        });
      }
      if(!zone){
        rib(-.42,l+.42,high,b,-.84,.44,steel,sill,edge);
        surface(.08,l-.08,high+.14,b-.17,.456,uv('vent'));
        rib(-.44,l+.44,b-.16,b+.04,-.89,.46,sill);
      }else rib(-.2,l+.2,a,low,-.09,.25,steel);
    }
  }
  return crown(k,t,lift);
}

// Glazed barrel vaults have end caps, ribs and stepped collision tops.
function skylight(k,x,a,b,y){
  const {face,rect,volume,uv}=k;
  const arc=Array.from({length:9},(_,i)=>{
    const t=(i-4)*PI/10;
    return [x+3.31*sin(t),y+.41+1.79*cos(t)];
  });
  const [l,r]=[arc[0][0],arc.at(-1)[0]];
  const foot=y+.41;
  k.box([l-.19,r+.19,a,b],y,arc[0][1],steel,sill);
  for(let j=0;j<8;j++){
    const [[u,h],[v,H]]=[arc[j],arc[j+1]];
    face([[u,h,a],[u,h,b],[v,H,b],[v,H,a]],uv('skylight',j/8,(j+1)/8));
    for(const z of [a,b]){
      const end=[[x,foot,z],[u,h,z],[v,H,z]];
      face(z===a?end:end.reverse(),0x84adb1);
    }
    for(let i=0;i<=10;i++){
      const z=a+(b-a)*i/10;
      const rib=()=>face([[u,h+.06,z-.072],[u,h+.06,z+.072],[v,H+.06,z+.072],[v,H+.06,z-.072]],sill);
      if(i%2)k.detail(rib);
      else rib();
    }
    volume(rect(u,v,a,b),foot,Math.max(h,H)+.06);
  }
}

function podium(k,coll){
  const {site,uv}=k;
  const {x,z,ground,base,ry,deck}=site;
  const front=shopfront(k,site,deck);
  coll.push({...front,lift:false});
  const skin=k.tier(front.pts,deck,base,0x797d71);
  const a=Math.min(...front.pts.map(q=>q[1])),b=Math.max(...front.pts.map(q=>q[1]));
  // Keep the arcade to ground level even with the street tile unloaded.
  k.proxy([-13.38,12.1,a,b],-3,base,0x967f72,-11);
  for(const w of skin){
    const {length:l,extrusion:rib,surface}=w;
    if(l<2){
      surface(0,l,deck,base,.006,limestone);
      continue;
    }
    const count=Math.max(1,Math.round(l/8.33));
    for(let j=0;j<count;j++){
      const u=j*l/count,v=(j+1)*l/count;
      const col=(j%6)/6;
      surface(u,v,deck,base,0,uv('office',col,col+1/6,.625,.5));
      rib(u-.16,u+.17,deck,base,-.04,.25,limestone,sill);
      rib(u-.11,u+.12,1.14,deck,.015,.245,bronze);
    }
    for(let i=0;i<=4;i++){
      const y=deck+(base-deck)*i/4;
      rib(0,l,y-(i?.44:0),y+(i<4?.33:0),-.053,.18,limestone,sill,edge);
    }
    for(const y of [4.87,8.26,11.58]){
      rib(0,l,y-.33,y+.19,-.08,.18,maroon,bronze);
      surface(.02,l-.02,y-.17,y-.09,.205,uv('light'));
    }
  }
  skylight(k,.42,-31.38,13.65,base);
  for(const dir of [-1,1]){
    const u=dir*8.2;
    k.box([u-1.92,u+1.92,-30,11],base,base+.51,edge,0x727958);
    for(let j=0;j<4;j++){
      const v=j*10-23;
      k.plant(u,v,2.81,2.21,base+.51,1.22);
      k.volume(k.rect(u-1.405,u+1.405,v-1.105,v+1.105),base+.51,base+1.8);
    }
  }
  const c=cos(ry),s=sin(ry);
  return site.towers.map(({entry:v,number},lift)=>{
    const u=12.59;
    const porch=[+(x+(u+1.85)*c+v*s).toFixed(2),+(z+v*c-(u+1.85)*s).toFixed(2),6.33];
    const y=ground(...porch)-ground(x,z);
    const A=[u,v-5.7],B=[u,v+5.7],w=k.strip(A,B);
    for(const part of k.entry(A,B,y,deck,String(number)))coll.push({...part,lift});
    for(const a of [0,10.48]){
      w.extrusion(a,a+.92,y-.37,deck,-1.56,.43,bronze,limestone);
      w.surface(a+.17,a+.75,y+.33,y+3.89,.445,steel);
    }
    w.extrusion(-.12,11.52,y+4.6,y+5.08,-.37,.64,bronze,sill);
    return porch;
  });
}

export async function brownstone(site){
  const kit=officeKit(site,brownstoneGlass);
  const coll=[],far=[],walls=[];
  const k={...kit,site,...roofTerraces(kit,coll,far,walls),soffit:(...a)=>soffit(kit,...a)};
  const doors=podium(k,coll);
  const landings=site.towers.map((t,i)=>tower(k,t,i));
  assert.equal(Math.max(...coll.map(v=>v.h)),site.h);
  assert.ok(coll.every(v=>v.lift!==undefined));
  return {asset:await kit.finish(),coll,far,walls,doors,landings};
}
