import { distance, nearby, local, point } from './layout.js';
import { hubPlan } from './hubs.js';

export function airTree(x,z) {
  const a = nearby(x,z,18);
  return a && distance(a.area,x,z)<18;
}

// Keep the source slot for building-era and architecture instance tables.
// Only replace footprints that overlap pavement or a replacement concourse.
export function clearBuildings(buildings,veto) {
  for(let i=0;i<buildings.length;i++) {
    const b=buildings[i], p=b.pts;
    if(p.length<6) continue;
    const a=nearby(p[0],p[1],400);
    if(!a) continue;
    for(const s of a.area) {
      let lo=Infinity,hi=-Infinity,left=Infinity,right=-Infinity;
      for(let j=0;j<p.length;j+=2) {
        const x=p[j]-s.x,z=p[j+1]-s.z,u=x*s.u+z*s.v,v=z*s.u-x*s.v;
        lo=Math.min(lo,u); hi=Math.max(hi,u); left=Math.min(left,v); right=Math.max(right,v);
      }
      if(hi<0 || lo>s.length || left>s.width/2+3 || right< -s.width/2-3) continue;
      veto.push(i);
      buildings[i]={...b,pts:p.slice(0,2)};
      break;
    }
  }
}

// The mapped kerb road of a big terminal runs six metres in front of its doors, and its drawn width reaches into the
// arrivals hall. Move it, and the departures road above it, out to `plan.street` in front of the wall. The shift fades out
// past both ends of the hall and is a function of the place alone, so that neighbouring chunks still meet. Estimated.
const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u);};
export function clearDoors(pts) {
  const a=nearby(...pts[0],1000);
  if(!a) return pts;
  for(const t of a.terminals) {
    const p=t.big && hubPlan(a.code,t.label);
    if(!p?.street) continue;
    const at=(x,z)=>p.front.from(...local(t,x,z));
    const half=p.half+20,move=([x,z])=>{
      const [s,k]=at(x,z);
      if(k<=p.street || k>40 || Math.abs(s)>half+110) return [x,z];
      const f=(1-smooth((Math.abs(s)-half)/110))*(1-smooth((k-14)/26));
      return f>0 ? point(t,...p.front.to(s,k+(p.street-k)*f)) : [x,z];
    };
    if(!pts.some(q=>{const [s,k]=at(...q);return Math.abs(s)<half+400 && Math.abs(k)<400;})) continue;
    const out=[];
    for(let i=0;i<pts.length;i++) {
      const q=pts[i],b=pts[i+1];
      out.push(move(q));
      if(!b) break;
      const [s0,k0]=at(...q),[s1,k1]=at(...b),L=Math.hypot(b[0]-q[0],b[1]-q[1]);
      if(Math.min(Math.abs(s0),Math.abs(s1))>half+130 && s0*s1>0 || Math.min(k0,k1)>45 || Math.max(k0,k1)<p.street) continue;
      for(let j=1,n=Math.ceil(L/10);j<n;j++) out.push(move([q[0]+(b[0]-q[0])*j/n,q[1]+(b[1]-q[1])*j/n]));
    }
    pts=out;
  }
  return pts;
}

// Subtract only the parts of surface roads inside pavement. Clipping here
// also keeps the worker's segment index, lamps, curbs and boulevard trees
// from reusing an old service road down the centre of a runway.
export function outsidePavement(r,pts) {
  if(pts.length<2) return;
  const own=pts; pts=clearDoors(pts);
  const moved=pts===own ? undefined : [pts];
  if(r.flags>>6===1 || (r.flags&1)) return moved;
  const a=nearby(...pts[0],1000);
  if(!a) return moved;
  const parts=[];
  let line=[pts[0]],cut=false;
  function finish() {
    if(line.length>1) parts.push(line);
    line=[];
  }
  for(let i=1;i<pts.length;i++) {
    const p=pts[i-1],q=pts[i],dx=q[0]-p[0],dz=q[1]-p[1];
    const at=t=>[p[0]+dx*t,p[1]+dz*t],hits=[];
    for(const s of a.area) {
      const apron=a.aprons.includes(s) || a.floors.includes(s);
      const clearance=apron?0:r.w/2+6;
      const x=p[0]-s.x,z=p[1]-s.z;
      const d=x*s.u+z*s.v,k=z*s.u-x*s.v;
      let lo=0,hi=1;
      function clip(v,speed,start,end) {
        if(Math.abs(speed)<1e-9)return v>=start && v<=end;
        const t1=(start-v)/speed,t2=(end-v)/speed;
        lo=Math.max(lo,Math.min(t1,t2)); hi=Math.min(hi,Math.max(t1,t2));
        return lo<hi;
      }
      if(clip(d,dx*s.u+dz*s.v,-clearance,s.length+clearance) &&
        clip(k,dz*s.u-dx*s.v,-s.width/2-clearance,s.width/2+clearance))hits.push([lo,hi]);
    }
    let start=0;
    for(const [lo,hi] of hits.sort((u,v)=>u[0]-v[0])) {
      if(hi<=start) continue;
      cut=true;
      if(lo>start) {
        if(!line.length) line.push(at(start));
        line.push(at(lo));
      }
      finish();
      start=hi;
    }
    if(start<1) {
      if(!line.length) line.push(at(start));
      line.push(q);
    }
  }
  finish();
  return cut ? parts : moved;
}
