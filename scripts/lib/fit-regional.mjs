import { deckSpans } from './bridge-outlines.mjs';
import { RFLAG_BRIDGE, RFLAG_EXPLICIT, REGIONAL_VIADUCT, REGIONAL_UNDERPASS } from '../../src/chunk-decode.js';

const {min,max,hypot,round,ceil,floor}=Math;
const dm=x=>round(x*10)/10;

// Cut only along the original line, at decimetre precision. Small breaks
// in a survey are joints, not separately modelled ramps down to ground.
// Short approach margins are estimates. No height is present in A007.
export function fitDeckRun(road,grid,stats) {
  const {pts:p,fl,w10}=road,prior=fl&RFLAG_BRIDGE;
  if(!grid || fl&(RFLAG_EXPLICIT|REGIONAL_VIADUCT|REGIONAL_UNDERPASS))return [road];
  let L=0;
  const spans=[],dist=[0];
  for(let i=2;i<p.length;i+=2) {
    const x=p[i-2],z=p[i-1],X=p[i],Z=p[i+1],d=hypot(X-x,Z-z);
    if(prior || d>=28)for(const [a,b] of deckSpans(grid,x,z,X,Z,w10/10,prior)) {
      const tail=spans.at(-1);
      if(tail && L+a-tail[1]<24)tail[1]=max(tail[1],L+b);
      else spans.push([L+a,L+b]);
    }
    dist.push(L+=d);
  }
  if(!(L>.1))return [road];
  // A corner graze on a long road cannot justify a new vertical profile.
  const ranges=spans.filter(([a,b])=>b-a>=min(.3*L,3));
  if(!ranges.length) {
    if(!prior)return [road];
    if(stats){ stats.removed++; stats.removedM+=L; }
    return [{...road,fl:fl&~RFLAG_BRIDGE}];
  }
  if(!prior && stats)stats.added++;
  const ends=[];
  for(const [a,b] of ranges) {
    // Allow the approach to rise before the deck. Keep enough room for
    // a ground link between two distinct crossings of the same river.
    const margin=min(36,max(6,.28*(b-a)));
    const start=a-margin<18?0:a-margin,end=b+margin>L-18?L:b+margin;
    if(ends.length && start-ends.at(-1)<22)ends[ends.length-1]=end;
    else ends.push(start,end);
  }
  const cuts=ends.filter(t=>t>0 && t<L);
  if(!cuts.length)return prior ? [road] : [{...road,fl:fl|RFLAG_BRIDGE}];
  if(stats)stats.cuts+=cuts.length;
  const pieces=[];
  let at=0,current=ends[0]===0?fl|RFLAG_BRIDGE:fl&~RFLAG_BRIDGE;
  let part=p.slice(0,2);
  function emit() {
    if(part.length>=4)pieces.push({...road,pts:part,fl:current});
    part=part.slice(-2);
    current^=RFLAG_BRIDGE;
  }
  for(let j=1;j<dist.length;j++) {
    const i=j*2,x=p[i-2],z=p[i-1],X=p[i],Z=p[i+1];
    while(at<cuts.length && cuts[at]<=dist[j]) {
      const t=cuts[at++],f=(t-dist[j-1])/(dist[j]-dist[j-1]);
      if(t-dist[j-1]>.5) {
        if(dist[j]-t<=.5)part.push(X,Z);
        else part.push(dm(x+(X-x)*f),dm(z+(Z-z)*f));
      }
      emit();
    }
    if(part.at(-2)!==X || part.at(-1)!==Z)part.push(X,Z);
  }
  emit();
  return pieces;
}

// The view, collision broad phase and neighbourhood queries cover adjacent
// 500 m slots. A single long address segment can be over 6 km. Bound its
// reach before quantisation, never clipping a road to the Int16 range.
export function partitionRoad(road,tx,tz,canUse,stats) {
  const {pts:p}=road;
  const x0=tx*500+250,z0=tz*500+250;
  let over=false;
  for(let i=0;i<p.length;i+=2)if(max(Math.abs(p[i]-x0),Math.abs(p[i+1]-z0))>450) {
    over=true;break;
  }
  if(!over)return [[tx,tz,road]];
  const out=[];
  let run,a,b;
  for(let i=2;i<p.length;i+=2) {
    const x=p[i-2],z=p[i-1],X=p[i],Z=p[i+1];
    const steps=ceil(hypot(X-x,Z-z)/380);
    let px=x,pz=z;
    for(let j=1;j<=steps;j++) {
      const qx=j===steps?X:dm(x+(X-x)*j/steps),qz=j===steps?Z:dm(z+(Z-z)*j/steps);
      const u=floor((px+qx)/1000),v=floor((pz+qz)/1000);
      // A Seoul override owns its whole slot. Do not overwrite or silently
      // drop any regional points where the boundary cuts the path.
      if(!canUse(u,v))return [[tx,tz,road]];
      if(a!==u || b!==v || run.length>=240) {
        run=[px,pz]; a=u;b=v;
        out.push([a,b,{...road,pts:run}]);
      }
      run.push(qx,qz);
      px=qx;pz=qz;
    }
  }
  if(stats && out.length>1)stats.longCuts+=out.length-1;
  return out.length ? out : [[tx,tz,road]];
}

// Re-evaluate an inserted endpoint on its own side of a tile boundary.
// One long road can cover two unrelated decks or leave the nearest deck
// in its first piece. The next run must give the same answer.
export function fitRegionalRoad(r,tx,tz,grid,usable,stats,emit) {
  function fit(a,i,j,depth) {
    if(depth>6)throw Error('Unstable bridge fit in '+i+','+j);
    const parts=fitDeckRun(a,grid,stats);
    for(const b of parts)for(const [x,z,c] of partitionRoad(b,i,j,usable,stats)) {
      if(c===a)emit(x,z,c);
      else fit(c,x,z,depth+1);
    }
  }
  fit(r,tx,tz,0);
}
