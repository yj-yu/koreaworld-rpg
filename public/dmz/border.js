// Anonymous game scenery on both approaches. No northern map dependencies.
// The confirmation boundary is owned solely by region-travel and crossing.js.
import { nearby, offset } from './traces.js';
import { paint, random, warning, boundary, mesh, loops } from './paint.js';
import { meadow, meadows, vegetation } from './meadow.js';
import { fieldWind } from './wind.js';
import { batch } from './batch.js';

const { abs, min, max, hypot, floor, sin, cos, PI }=Math;
const rise=([x,y,z],h)=>[x,y+h,z];
const aged=[0x84704d,0x735638,0x705943,0x76634e,0x65523c];
function roadDistance(x,z,a,b) {
  const u=b[0]-a[0],v=b[1]-a[1],d=u*u+v*v;
  const f=d ? max(0,min(1,((x-a[0])*u+(z-a[1])*v)/d)) : 0;
  return hypot(x-a[0]-u*f,z-a[1]-v*f);
}

// Work from the same live chunks used for traffic. A gap always covers the
// lane, shoulder and footway, including where a road ends on a chunk seam.
function clearance(env,north,x,z,pad) {
  const {collider,loaded,coverAt,terrain}=env;
  if (!terrain(x,z) || coverAt(x,z)===3 || north?.blocked?.(x,z,pad+2)) return false;
  // Leave the conference grounds and nearby graded plazas to their model.
  if (hypot(x+26508,z+43220)<190) return false;
  for (let i=floor((x-38)/500);i<=floor((x+38)/500);i++) {
    for (let j=floor((z-38)/500);j<=floor((z+38)/500);j++) {
      const k=i+','+j;
      for (const b of collider.byChunk?.get(k) || []) {
        if (x>=b.x0-pad && x<=b.x1+pad && z>=b.z0-pad && z<=b.z1+pad) return false;
      }
      for (const road of loaded.get(k)?.rs || []) {
        for(let a=1;a<road.pts.length;a++) {
          if (roadDistance(x,z,road.pts[a-1],road.pts[a])<(road.w||3)*.5+pad+3) return false;
        }
      }
    }
  }
  return true;
}

function marker(g,x,y,z,u,v,color) {
  g.post(x,y-.31,z,u,v,.138,.139,2.22,color,0xac9166);
  g.post(x,y+1.16,z,u,v,1.04,.084,.456,0x6f5834);
  for(const s of [-1,1]) {
    g.quad(x-s*.052*v,y+1.166,z+s*.052*u,s*u,s*v,1.02,.443,0xffffff,boundary);
    for (const h of [1.21,1.555]) g.post(x-s*.063*v,y+h,z+s*.063*u,u,v,.024,.018,.024,0x65523c);
  }
}

function post(g,p,u,v,color,near) {
  const [x,y,z]=p;
  g.post(x,y-.13,z,u,v,.103,.117,2.62,color,0xa69b77);
  if (!near) return;
  g.post(x,y-.14,z,u,v,.285,.312,.29,0x9c9484);
  for(const sign of [-1,1]) {
    const a=rise(p,2.34),b=[x-sign*v*.33,y+2.86,z+sign*u*.33];
    g.strip(a,b,.061,color,[u,0,v]);
    g.strip(a,b,.04,color,[-v,0,u]);
  }
  for(const h of [.14,2.21]) g.post(x,y+h,z,u,v,.133,.157,.055,0x564638);
}

function panel(g,left,right,u,v,phase,near,detail) {
  const point=(t,h,r=0)=>[
    left[0]+(right[0]-left[0])*t-r*v,
    left[1]+(right[1]-left[1])*t+h,
    left[2]+(right[2]-left[2])*t+r*u
  ];
  const col=aged[phase%aged.length];
  g.face(rise(left,-.081),rise(right,-.081),rise(right,2.41),rise(left,2.41),0xf3ecdd,mesh);
  g.strip(rise(left,2.24),rise(right,2.24),.073,col);
  if (!near) return;
  g.solid(left,right,.145,max(left[1],right[1])+2.46);
  if(phase%8===2) g.strip(rise(left,.09),rise(right,2.22),.056,col);
  for (const s of [-1,1]) {
    g.strip(point(0,2.86,s*.33),point(1,2.86,s*.33),.018,0x6a5a4c);
    if(phase%5===1) {
      const [x,y,z]=point(.5,1.17,s*.028);
      g.quad(x,y,z,s*u,s*v,.46,.286,0xffffff,warning);
    }
  }
  if (!detail) {
    g.face(rise(left,2.31),rise(right,2.31),rise(right,2.96),rise(left,2.96),0xffffff,loops);
    return;
  }
  // Close to the player, a real coil replaces the distant cutout so the
  // loops have depth along the rail, including on steep ground.
  let last=point(0,2.61,.325);
  for(let j=1;j<=60;j++) {
    const t=j/60,a=t*10*PI;
    const p=point(t,2.61+sin(a)*.325,cos(a)*.325);
    g.strip(last,p,.017,0x807669,[u,0,v]);
    if (j%3===1) g.strip(point(t-.016,2.55+sin(a)*.31,cos(a)*.3),
      point(t+.016,2.67+sin(a)*.34,cos(a)*.35),.014,0x65594c,[-v,0,u]);
    last=p;
  }
}

function trace(env,north,season,run,level,g) {
  const {q,start,end}=run,{u,v,ds}=q;
  // The northern fence belongs to the optional world. Approaching from
  // the south can reveal the neutral marks, never its far-side structures.
  if (q.kind===2 && !north) return;
  const center=q.kind===0, near=level>0;
  let joined=false;
  for(let i=start;i<end;i++) {
    const s=ds*i, station=q.station+s;
    const phase=floor(station/3.25);
    const rng=random(Math.imul(q.id,987371)+Math.imul(i,42381));
    const [x,z]=offset(q,s+ds*.5);
    const soil=env.coverAt(x,z);
    const open=clearance(env,north,x,z,2.2);
    const base=(s,r=0)=>{
      const [x,z]=offset(q,s,r);
      return [x,env.heightAt(x,z),z];
    };
    if (open && near) {
      const side=(rng()<.5?-1:1)*(1.4+rng()*3.7);
      const [a,h,b]=base(s+rng()*ds,side);
      if(soil!==0 && clearance(env,north,a,b,.7))vegetation(g,a,h,b,rng,season,soil===10);
    }
    if (center) {
      if (open && floor(station/76)!==floor((station+ds)/76))
        marker(g,x,env.heightAt(x,z),z,u,v,aged[phase%aged.length]);
      continue;
    }
    const a=base(s),b=base(s+ds);
    // Regular game passages as well as the openings at roads and water.
    // A fence never acts as an invisible travel restriction.
    if(!open || station%145<6.6 || abs(a[1]-b[1])>ds*.85 ||
       env.coverAt(a[0],a[2])===3 || env.coverAt(b[0],b[2])===3) {
      joined=false;
      continue;
    }
    if(!joined) post(g,a,u,v,aged[phase%aged.length],near);
    post(g,b,u,v,aged[(phase+1)%aged.length],near);
    panel(g,a,b,u,v,phase,near,level===2);
    joined=true;
  }
}

// Track the hosts, including cells touched by a short run at a corner.
// Road and terrain data arrive independently and may change on a crossing.
function sources(env,run) {
  const {cx,cz}=run, a=env.terrain(cx,cz);
  if (!a) return;
  const refs=[a];
  for (let x=floor((cx-77)/500);x<=floor((cx+77)/500);x++)
    for (let z=floor((cz-77)/500);z<=floor((cz+77)/500);z++) {
      const k=x+','+z;
      refs.push(env.terrain(x*500+250,z*500+250),env.loaded.get(k)?.rs,env.collider.byChunk?.get(k));
    }
  return refs;
}

export function createBorder(env) {
  const {THREE:T,scene,collider}=env;
  const active=new Map();
  let mat, lastOwner, lastSeason, detail, visitors, makeVisitors, checking=false;
  let goat,makeGoat,trail,retry=0;
  let reeds,grass;
  // The western pool and central verge are seasonal. Only the current
  // owner can create a visitor, even after an import completes late.
  function localVisitor(load) {
    let make,actor,retryAt=0;
    return function visit(pos,site) {
      if(!site || (pos.x-site.x)**2+(pos.z-site.z)**2>104*104){
        if(actor){actor.dispose();actor=null;}
        return;
      }
      if(!make){
        if(Date.now()>retryAt){
          retryAt=Date.now()+60000;
          load().then(factory=>{make=factory;}).catch(()=>{});
        }
        return;
      }
      actor??=make(env,site);
      actor.update(pos);
    };
  }
  const shallows=localVisitor(()=>import('./heron.js').then(m=>m.reedVisitor));
  const verge=localVisitor(()=>import('./water-deer.js').then(m=>m.meadowVisitor));
  function forest(pos) {
    if(!trail || (pos.x-trail.x)**2+(pos.z-trail.z)**2>105*105) {
      if(goat){goat.dispose();goat=null;}
      return;
    }
    if(!makeGoat) {
      if(Date.now()>retry) {
        retry=Date.now()+60000;
        import('./goral.js').then(m=>{makeGoat=m.forestVisitor;}).catch(()=>{});
      }
      return;
    }
    goat??=makeGoat(env);
    goat.update(pos,trail);
  }
  function winter(pos,owner,season,visible) {
    if(season!=='bare' || pos.x>62000 || abs(visible.distance)>2150) {
      if(visitors) {visitors.dispose();visitors=null;}
      return;
    }
    if(!makeVisitors) {
      if(!checking) {
        checking=true;
        import('./cranes.js').then(m=>{makeVisitors=m.winterVisitors;}).catch(()=>{});
      }
      return;
    }
    visitors??=makeVisitors(env,clearance);
    visitors.update(pos,owner,visible.runs);
  }
  function release(token,stale) {
    const row=active.get(token);
    if (row.obj) {
      scene.remove(row.obj);
      row.obj.geometry.dispose();
      for(const b of row.boxes) stale.push(b);
    }
    active.delete(token);
  }
  function dispose() {
    const stale=[];
    for (const id of active.keys()) release(id,stale);
    if (stale.length) collider.removeExtra(stale);
    if (mat) { mat.map.dispose();mat.dispose();mat=null; }
    if(visitors) {visitors.dispose();visitors=null;}
    if(goat){goat.dispose();goat=null;}
    shallows();
    verge();
    lastOwner=trail=reeds=grass=null;
  }
  function update(pos,north,season,low) {
    if (lastOwner!==north || lastSeason!==season || detail!==low) {
      dispose();
      lastOwner=north;lastSeason=season;detail=low;
      trail=north?.sites?.find(p=>p.key==='pineGP');
      if(season==='summer')reeds=north?.sites?.find(p=>p.key==='reedGP');
      if(season && season!=='bare')grass=north?.sites?.find(p=>p.key==='hillGP');
    }
    const {x,z}=pos;
    const visible=nearby(x,z,low ? 183 : 342);
    meadows(visible,x,z,low);
    winter(pos,north,season,visible);
    forest(pos);
    shallows(pos,reeds);
    verge(pos,grass);
    const stale=[],pending=[],keep=new Set();
    for (const run of visible.runs) {
      if (run.q?.kind===2 && !north) continue;
      const refs=sources(env,run);
      if (!refs) continue;
      const token=run.key, old=active.get(token);
      const near=run.dist<(low?57:112)+(old?.level?12:0);
      const level=!run.q || !near?0:!low && run.dist<(old?.level===2?32:22)?2:1;
      keep.add(token);
      if(old && level===old.level && refs.every((ref,i)=>ref===old.refs[i])) continue;
      pending.push({run,refs,level});
    }
    for (const token of active.keys()) if (!keep.has(token)) release(token,stale);
    pending.sort((a,b)=>a.run.dist-b.run.dist);
    // Limit construction work after arrival and when a new terrain tile
    // replaces the overview. Always do the nearest panels first.
    const inserted=[];
    for(const {run,refs,level} of pending.slice(0,low?2:4)) {
      const token=run.key;
      if (active.has(token)) release(token,stale);
      const g=batch(T,run.cx,run.cz);
      if (run.q) trace(env,north,season,run,level,g);
      else meadow(env,north,season,run,low,g,clearance);
      let obj;
      if (!run.q || g.boxes.length || run.q.kind===0 || level===0) {
        if (!mat) {
          mat=new T.MeshLambertMaterial({
            vertexColors:true, side:T.DoubleSide, alphaTest:.21,
            map:env.texture?.() || paint(T)
          });
          if (!low) fieldWind(mat);
        }
        obj=g.finish(mat,run.q ? ['DMZ boundary markers','DMZ south fence','DMZ north fence'][run.q.kind] : 'DMZ meadow');
      }
      if (obj) {
        scene.add(obj);
        for (const b of g.boxes) inserted.push(b);
      }
      active.set(token,{refs,level,obj,boxes:g.boxes});
    }
    if (stale.length) collider.removeExtra(stale);
    if (inserted.length) collider.addExtra(inserted);
    if (!active.size && mat) dispose();
  }
  return {update,dispose};
}
