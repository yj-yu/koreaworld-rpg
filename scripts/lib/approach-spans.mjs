// Estimate continuous grades only where a transverse crossing is backed
// by a mapped bridge footprint. This is separate from dash continuity:
// changing lane count, turning or forking does not put a deck on the ground.
import {deckCrossings,splitApproach} from './clearance.mjs';
import {nodeKey,pathLength} from './road-reference.mjs';
import {REGIONAL_ROUTED,REGIONAL_UNDERPASS,REGIONAL_MEDIAN,REGIONAL_VIADUCT,
  RFLAG_BRIDGE,RFLAG_ONEWAY,RFLAG_EXPLICIT} from '../../src/chunk-decode.js';

const {floor,hypot,min,max,abs}=Math;
const routed=r=>(r.fl&REGIONAL_ROUTED)===REGIONAL_ROUTED;
const tip=(p,e)=>e?p.length-2:0;
const endpoint=(p,e)=>nodeKey(p[tip(p,e)],p[tip(p,e)+1]);

// Include short continuations along a tunnel portal only up to the first
// road over the tunnel. The covered body and its layer remain unchanged.
function openLength(tiles,r,e,need) {
  const p=r.pts,step=e?-2:2;
  let d=0;
  for(let i=tip(p,e);i+step>=0 && i+step<p.length && d<need+20;i+=step) {
    const x=p[i],z=p[i+1],X=p[i+step],Z=p[i+step+1],u=X-x,v=Z-z,L=hypot(u,v);
    for(let a=floor((min(x,X)-255)/500);a<=floor((max(x,X)+255)/500);a++)
      for(let b=floor((min(z,Z)-255)/500);b<=floor((max(z,Z)+255)/500);b++)
        for(const s of tiles.get(a+','+b)?.roads||[]) {
          if(s===r || s.c>4 || s.fl&REGIONAL_UNDERPASS)continue;
          const q=s.pts;
          for(let j=2;j<q.length;j+=2) {
            const A=q[j-2]-x,B=q[j-1]-z,U=q[j]-q[j-2],V=q[j+1]-q[j-1];
            const det=u*V-v*U,sin=abs(det)/(L*hypot(U,V));
            if(!(sin>.25))continue;
            const t=(A*V-B*U)/det,f=(A*v-B*u)/det;
            if(t>=0 && t<=1 && f>=0 && f<=1)need=min(need,d+t*L-12-(s.w10/20+1)/sin);
          }
        }
    d+=L;
  }
  return max(0,need);
}

// Only traverse unambiguous turns, tapers or shallow branches. An
// ordinary crossroads stays at grade with all four streets connected.
function forward(tiles,r,e) {
  if(routed(r))return;
  const p=r.pts,i=tip(p,e),j=e?i-2:2,x=p[i],z=p[i+1],u=x-p[j],v=z-p[j+1],L=hypot(u,v);
  const out=[];
  for(let a=floor((x-300)/500);a<=floor((x+300)/500);a++)
    for(let b=floor((z-300)/500);b<=floor((z+300)/500);b++)
      for(const s of tiles.get(a+','+b)?.roads||[]) {
        if(s===r || s.fl&(REGIONAL_UNDERPASS|RFLAG_EXPLICIT) || s.c>4)continue;
        const q=s.pts;
        const f=q[0]===x && q[1]===z?0:q.at(-2)===x && q.at(-1)===z?1:-1;
        if(f<0) {
          if(!(s.fl&RFLAG_BRIDGE))for(let k=2;k<q.length-2;k+=2)
            if(q[k]===x && q[k+1]===z)return;
          continue;
        }
        if(s.fl&REGIONAL_MEDIAN || s.w10<50 || abs(s.c-r.c)>1 || (s.fl^r.fl)&RFLAG_ONEWAY ||
           s.fl&RFLAG_ONEWAY && f===e || s.w10>2*r.w10 || r.w10>2*s.w10)return;
        const k=f?q.length-4:2,dx=q[k]-x,dz=q[k+1]-z;
        const dot=(u*dx+v*dz)/(L*hypot(dx,dz));
        if(!(dot>.46))return;
        out.push({s,f,dot});
      }
  if(out.length===1 || out.length===2 && out.every(a=>a.dot>.74))return out;
}

export function extendSpans(tiles,grid) {
  const moves=new Map(),ports=new Map(),claims=new Map(),queue=[];
  const stats={local:0,portals:0,raised:0};
  function claim(r,e,d) {
    if(!(d>1))return;
    if(!claims.has(r))claims.set(r,[0,0]);
    const a=claims.get(r);
    if(a[e]>=d)return;
    a[e]=d;
    queue.push([r,e]);
  }
  for(const {r,d,margin} of deckCrossings(tiles,grid)) {
    const full=pathLength(r.pts),goal=122+min(40,margin);
    if(routed(r)) {
      for(const e of [0,1]) {
        const k=endpoint(r.pts,e),left=goal-(e?full-d:d);
        if(left>0)ports.set(k,max(ports.get(k)||0,left));
      }
    } else if(!(r.fl&REGIONAL_MEDIAN)) {
      // Tag both pieces at the joint. Paint records store their shared
      // distance to a surface contact independently of the road width.
      for(const e of [0,1])claim(r,e,goal-(e?full-d:d));
    }
  }
  for(let i=0;i<queue.length;i++) {
    const [r,e]=queue[i],D=claims.get(r)[e];
    const arms=forward(tiles,r,e);
    if(!arms?.length)continue;
    if(r.fl&RFLAG_BRIDGE)r.fl|=REGIONAL_VIADUCT;
    for(const {s,f} of arms) {
      if(s.fl&RFLAG_BRIDGE)s.fl|=REGIONAL_VIADUCT;
      else {
        if(!moves.has(s))moves.set(s,[0,0]);
        const q=moves.get(s);
        q[f]=max(q[f],D);
      }
      claim(s,1-f,D-pathLength(s.pts));
    }
  }
  stats.local=moves.size;
  const incident=new Map(),keys=[...ports.keys()];
  for(const tile of tiles.values())for(const r of tile.roads)if(routed(r) && r.fl&RFLAG_BRIDGE) {
    const L=pathLength(r.pts);
    if(L>=162)continue;
    for(const e of [0,1]) {
      const k=endpoint(r.pts,e);
      if(!incident.has(k))incident.set(k,[]);
      incident.get(k).push([endpoint(r.pts,1-e),L]);
    }
  }
  for(let i=0;i<keys.length;i++)for(const [v,L] of incident.get(keys[i])||[]) {
    const left=ports.get(keys[i])-L;
    if(left<=(ports.get(v)||0))continue;
    ports.set(v,left);
    keys.push(v);
  }
  for(const tile of tiles.values())for(const r of tile.roads)if(routed(r) && r.fl&REGIONAL_UNDERPASS) {
    const q=[0,1].map(e=>ports.get(endpoint(r.pts,e))||0);
    if(!q[0] && !q[1])continue;
    const L=pathLength(r.pts);
    for(const e of [0,1])if(q[e])q[e]=openLength(tiles,r,e,q[e]);
    const factor=min(1,(L-20)/(q[0]+q[1]||1));
    for(const e of [0,1])q[e]=q[e]*factor>=10?q[e]*factor:0;
    if(q[0] || q[1]) {
      moves.set(r,q);
      stats.portals++;
    }
  }
  for(const tile of tiles.values())if(tile.roads.some(r=>moves.has(r))) {
    tile.roads=tile.roads.flatMap(r=>{
      if(!moves.has(r))return r;
      const parts=splitApproach(r,moves.get(r));
      for(const piece of parts)if(piece.fl&RFLAG_BRIDGE) {
        piece.fl&=~REGIONAL_UNDERPASS;
        stats.raised++;
      }
      return parts;
    });
  }
  return stats;
}
