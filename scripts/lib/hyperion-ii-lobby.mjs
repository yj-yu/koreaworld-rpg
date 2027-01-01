import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ShapeUtils,Vector2} from 'three';
import {decodeChunk} from '../../src/chunk-format.js';
import {white,stone,trim,alloy,steel,granite,bronze,slate,black,coal} from './hyperion-ii-glass.mjs';
import {paving} from './hyperion-ii-finishes.mjs';

// The row shares a pivot, but the door and paving use the height at each
// jamb. The last few centimetres across the sill slope with the approach.
const {cos,sin,round,max}=Math;
const fix=n=>+n.toFixed(3);
function outline(site){
  const {tile,index,x,z,ry}=site;
  const {pts}=decodeChunk(readFileSync('public/chunks/c_'+tile+'.bin')).buildings[index];
  const c=cos(ry),s=sin(ry);
  const ring=Array.from({length:pts.length/2},(_,i)=>{
    const a=pts[2*i]-x,b=pts[2*i+1]-z;
    return [a*c-b*s,a*s+b*c];
  });
  if(ShapeUtils.area(ring.map(p=>new Vector2(...p)))<0)ring.reverse();
  return ring;
}

function doors(k,w,site,top,ground){
  const {p,length,rib,post,surface,cap}=w,m=length/2,half=3.84;
  assert.ok(m>half+.46);
  const [u,,v]=p(m,0,2.49);
  site.porch=[...site.world(u,v).map(fix),5.3];
  const g=ground(p(m,0,2.49)),y=g+3.95;
  const at=(s,d)=>{const [a,,b]=p(s,0,d);return [a,b];};
  const shape=(r,d,D)=>[at(m-r,d),at(m+r,d),at(m+r,D),at(m-r,D)];
  k.volume(shape(half,-.35,.39),g-.65,top,true);
  k.volume(shape(half+.24,.18,3.68),y-.11,y+.32,true);
  const shop=site.number>=205,entry=shop?'street':'entry';
  const header=g+2.53,ceiling=y-.11,paneBottom=g-.4;
  paving(k,w,site,ground);
  const joint=shop?black:bronze;
  const transom=(ceiling-header)/(ceiling-paneBottom);
  const glass=(a,b)=>k.uv(entry,1-(a-m+2.16)/4.32,1-(b-m+2.16)/4.32,1,transom);
  // Two moving leaves and two fixed sidelights share the same transom.
  surface(m-2.16,m+2.16,header,ceiling,.33,k.uv(entry,1,0,transom,0));
  post(m-2.18,m+2.18,header-.11,header+.11,.22,.475,shop?steel:k.uv('aluminium'),bronze);
  cap(m-2.18,m+2.18,header-.11,.475,.22,black);
  for(let j=-2;j<=2;j++){
    const a=m+j*1.08,halfWidth=j===0?.021:.039;
    post(a-halfWidth,a+halfWidth,g-.51,header,.22,.435,alloy,steel);
    if(j===0&&!shop)continue;
    post(a-.026,a+.026,header+.1,ceiling,.24,.363,alloy,steel);
  }
  for(const sign of [-1,1]){
    const a=m+sign*2.16,b=m+sign*half,l=Math.min(a,b),r=max(a,b);
    if(shop){
      // Glazed shopfront between the door jamb and a deep charcoal pier.
      surface(l,r,g-.55,ceiling,.21,k.uv('retail',.26,.49,1,.51));
      const c=m+sign*(half-.49);
      post(c-.49,c+.49,g-.6,top,-.05,.59,black,coal);
      for(const h of [g+1.31,header,ceiling+.44,ceiling+1.68])
        surface(c-.49,c+.49,h,h+.038,.61,slate);
      post(a-.057,a+.057,g-.5,ceiling,.12,.48,stone,bronze);
      surface(l,r,header-.037,header+.043,.37,alloy);
    }else{
      // The apartment columns have two dark stone joints, continuing
      // around the return to the narrower silver-framed entrance.
      post(l,r,g-.66,ceiling,-.03,.71,k.uv('stonework'),slate);
      for(const h of [g+.86,g+2.33]){
        surface(l,r,h,h+.093,.728,coal);
        k.fine(()=>{
          w.end(l-.014,h,h+.093,.1,.71,coal);
          w.end(r+.014,h,h+.093,.71,.1,coal);
        });
      }
    }
  }
  const low=s=>ground(p(s,0,.42));
  const sill=(s,h,d)=>p(s,low(s)+h,d);
  function threshold(a,b){
    // At 203 one leaf crosses a change of grade inside the span.
    const mid=(a+b)/2;
    if(b-a>.075&&Math.abs(low(mid)-(low(a)+low(b))/2)>.0025){
      threshold(a,mid);
      threshold(mid,b);
      return;
    }
    k.face([sill(a,-.18,.44),sill(a,.057,.44),sill(b,.057,.44),sill(b,-.18,.44)],steel);
    k.face([sill(a,.057,.36),sill(b,.057,.36),sill(b,.057,.44),sill(a,.057,.44)],alloy);
  }
  for(const j of [-2,-1,0,1]){
    const a=m+1.08*j,b=a+1.08;
    surface(a,b,paneBottom,header,.39,glass(a,b));
    threshold(a,b);
    if(j===-1||j===0){
      const c=m+(j===-1?-.046:.046);
      post(c-.024,c+.024,g-.4,header-.05,.39,.444,stone,bronze);
      k.fine(()=>surface(c-.012,c+.01,g-.38,header-.11,.457,white));
    }
    k.fine(()=>{
      surface(a+.052,a+.074,g-.36,header-.11,.42,steel);
      surface(b-.054,b-.041,g-.36,header-.11,.424,white);
      if(shop)surface(a+.04,b-.04,g+1.08,g+1.103,.415,trim);
    });
  }

  // Keep the original canopy span, but separate the light modular eave
  // from the street-side slatted parapet and continuous stone fascia.
  const l=m-half-.24,r=m+half+.24;
  surface(l,r,ceiling,y+.32,3.68,shop?granite:stone);
  cap(l,r,y+.32,.18,3.68,trim);
  const [a,b,c0,d]=k.uv('ceiling');
  cap(l,r,ceiling,3.68,.18,[a,d,c0,b]);
  surface(l,r,y+.247,y+.321,3.7,joint);
  surface(l,r,ceiling,ceiling+.044,3.706,joint);
  // A narrow shadow groove returns along both cheeks of the fascia.
  for(const [low,high,tint] of [[ceiling,ceiling+.044,joint],[ceiling+.044,y+.247,slate],[y+.247,y+.32,joint]]){
    w.end(l,low,high,.18,3.68,tint);
    w.end(r,low,high,3.68,.18,tint);
  }
  k.fine(()=>{
    const n=shop?5:7;
    for(let i=1;i<n;i++){
      const s=l+i*(r-l)/n;
      surface(s-.01,s+.01,ceiling+.044,y+.247,3.7,slate);
    }
  });
  const bottom=shop?y+.32:top-2.18,h=shop?top-2.04:top-.36;
  const c=shop?2.87:half;
  post(m-c,m+c,bottom,h,.13,.41,shop?granite:k.uv('lobby',0,1,.3,0),bronze);
  if(shop){
    surface(m-c,m+c,h,top-.32,.265,k.uv('retail',0,1,.285,0));
    k.fine(()=>{
      for(let i=1;i<7;i++){
        const level=h+i*(top-.32-h)/7;
        surface(m-c,m+c,level-.042,level+.019,.356,slate);
        cap(m-c,m+c,level+.019,.21,.356,bronze);
      }
    });
    for(const level of [bottom+.089,bottom+.65,h-.208])
      surface(m-c,m+c,level,level+.082,.444,bronze);
    k.fine(()=>{
      for(let i=-2;i<=2;i++){
        const u=m+i*1.125;
        post(u-.04,u+.04,h,top-.32,.18,.389,slate,black);
      }
    });
  }else{
    surface(m-c,m+c,y+.32,bottom,.148,slate);
    for(const i of [-1,1])post(m+i*1.86-.39,m+i*1.86+.39,y+.32,bottom,.09,.43,granite,slate);
    rib(m-c,m+c,bottom-.32,bottom,.12,.74,stone,granite,slate);
    for(const i of [-1,1]){
      const a=m+i*2.12;
      surface(a-.019,a+.019,bottom,h,.439,steel);
    }
    surface(m-c,m+c,h-.097,h,.462,bronze);
    surface(m-c,m+c,bottom+.017,bottom+.087,.459,bronze);
  }
  const mid=shop?y+.086:(bottom+h)/2,width=shop?.766:1.75;
  surface(m-width,m+width,mid-width*.25,mid+width*.25,shop?3.728:.456,k.uv(String(site.number),1,0));
}

export function lobby(k,site,top){
  const plan=outline(site),sides=k.sides(plan),shop=site.number>=205;
  const base=site.ground(site.x,site.z);
  const ground=([x,,z])=>site.ground(...site.world(x,z))-base;
  const rim=plan.map(([x,z],i)=>{
    const prev=sides[(i+sides.length-1)%sides.length],next=sides[i];
    const unit=w=>{
      const a=w.p(0,0,1),b=w.p(0,0);
      return [a[0]-b[0],a[2]-b[2]];
    };
    const [u,v]=unit(prev),[a,b]=unit(next);
    // The podium of 204 shares this corner with the low building to
    // its southeast (-19_9 #344). Keep the cladding on our own side.
    const depth=site.number===204&&i===15?-.045:.068;
    const t=depth/max(.67,1+a*u+b*v);
    return [x+(u+a)*t,z+(v+b)*t];
  });
  for(const [i,w] of k.sides(rim).entries()){
    const {length:l,p,surface,rib}=w;
    const left=site.number===204&&i===15?5:0;
    const right=site.number===204&&i===14?l-2.22:l;
    const n=max(1,round(l/3.38));
    for(let j=0;j<n;j++){
      const a=j*l/n,b=(j+1)*l/n;
      const foot=s=>p(s,ground(p(s,0))-.51);
      const x=(i+2*j)%4;
      k.face([foot(a),p(a,top),p(b,top),foot(b)],l>1.8?
        k.uv(shop?'retail':'lobby',x/4,(x+1)/4):granite);
      if(l<2.2||a<left||a+.51>right||(site.door===i&&Math.abs(a-l/2)<4))continue;
      const low=ground(p(a,0));
      if(j%3===0){
        const r=a+(shop?.48:.51);
        w.post(a,r,low-.53,top-.28,-.03,.188,shop?black:k.uv('stonework'),bronze);
        if(!shop)for(const h of [low+.86,low+2.33])surface(a,r,h,h+.073,.204,coal);
      }
      else surface(a,a+.089,low-.5,top,.024,steel);
    }
    if(l>2.15)rib(left,right,top-.34,top,-.12,.24,shop?granite:stone,white,bronze);
  }
  k.cover(rim,top,trim);
  k.volume(plan,3.4,top);
  doors(k,sides[site.door],site,top,ground);
  return plan;
}
