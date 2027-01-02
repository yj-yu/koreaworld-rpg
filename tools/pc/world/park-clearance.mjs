// Read-only clearance for the worker. Do not put park decorations in
// ChunkCollider: the source park has no collision or interaction of its own.
import {signMount} from '../../../src/signs.js';
import {treeClear} from './groundcover.mjs';

function box(x,z,w,d,lo,hi,yaw=0) {
  const u=Math.abs(Math.cos(yaw)),v=Math.abs(Math.sin(yaw)),a=u*w+v*d,b=u*d+v*w;
  return [x-a,z-b,x+a,z+b,lo,hi];
}
const key=(x,z)=>x*1000000+z;
const cell=x=>Math.floor(x/12);
const overlap=(a,b)=>a[0]<b[2] && a[2]>b[0] && a[1]<b[3] && a[3]>b[1] && a[4]<b[5] && a[5]>b[4];
function obstacles() {
  const grid=new Map();
  return {
    put(b) {
      for(let i=cell(b[0]);i<=cell(b[2]);i++) for(let j=cell(b[1]);j<=cell(b[3]);j++) {
        const k=key(i,j);
        if(!grid.has(k)) grid.set(k,[]);
        grid.get(k).push(b);
      }
    },
    hits(b) {
      for(let i=cell(b[0]);i<=cell(b[2]);i++) for(let j=cell(b[1]);j<=cell(b[3]);j++) {
        const list=grid.get(key(i,j));
        if(list) for(const a of list) if(overlap(a,b)) return true;
      }
      return false;
    }
  };
}

// The trunk occupies the floor. Keep the wider crown clear of roofs and
// lamps while leaving space for a low bench underneath the branches.
function tree(x,y,z,span,h,pine) {
  const r=span*(pine?.51:.56);
  return [box(x,z,.35,.35,y-.1,y+h),box(x,z,r,r,y+h*.35,y+h)];
}

// A group of neighbouring yard owners sees the same furnished tile.
// Keep only query methods, scoped to that one sampleSites invocation.
// A future tile, a fresh visit or a different set of earlier sites must
// build a new index, never reuse a process-global or per-coordinate cache.
export function fixedParkObstacles(ctx) {
  const {tx,tz}=ctx,ox=tx*1000,oz=tz*1000;
  const used=obstacles(),paint=obstacles();
  const near=treeClear.filter(([x,z,r])=>Math.abs(x-ox-500)<r+1000 && Math.abs(z-oz-500)<r+1000);
  for(const list of [ctx.trees,ctx.lamps,ctx.street,ctx.props,ctx.landmarks])
    for(const {asset,location:[n,e,h],scale=[1,1,1]} of list??[]) {
      const x=ox+e*.01,z=oz-n*.01,y=h*.01;
      if(x<ox-500 || x>ox+1500 || z<oz-500 || z>oz+1500) continue;
      if(asset.startsWith('models/tree-')) {
        for(const b of tree(x,y,z,Math.max(scale[0],scale[1]),scale[2],asset==='models/tree-pine')) used.put(b);
      } else {
        const r=list===ctx.landmarks?4:asset==='models/park-pavilion'?3.5:
          /bench|station|shelter|gate|rack/.test(asset)?2:.85;
        used.put(box(x,z,r,r,y-.25,y+6));
      }
    }
  for(const item of ctx.signs??[]) {
    const [f,t,w,,lo,hi,floor]=item,d=signMount(item)+(floor===5?.12+2*(f[22]||.37):.2);
    used.put(box(f[0]+f[8]*t+f[6]*d/2,f[1]+f[9]*t+f[7]*d/2,
      floor===5?.13:w+.02,d/2+.02,lo-.05,hi+.05,Math.atan2(f[6],f[7])));
  }
  // Preserve the actual prior site triangles, down to their local
  // height. A nearby shop awning does not reserve a whole city block.
  for(const {part:{pos,idx}} of ctx.existing??[]) for(let i=0;i<idx.length;i+=3) {
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    const q=[ox+Math.min(pos[a],pos[b],pos[c])-.03,oz+Math.min(pos[a+2],pos[b+2],pos[c+2])-.03,
      ox+Math.max(pos[a],pos[b],pos[c])+.03,oz+Math.max(pos[a+2],pos[b+2],pos[c+2])+.03,
      Math.min(pos[a+1],pos[b+1],pos[c+1])-.03,Math.max(pos[a+1],pos[b+1],pos[c+1])+.03];
    used.put(q);
    if(q[5]-q[4]<1) paint.put(q);
  }
  return {tx,tz,near,occupied:used.hits,painted:paint.hits};
}

export function clearance(ctx) {
  const {coll,centreCollider,coverAt,heightAt,fixedParkObstacles:fixed}=ctx;
  const {near,occupied,painted}=fixed && fixed.tx===ctx.tx && fixed.tz===ctx.tz?
    fixed:fixedParkObstacles(ctx);
  const placed=obstacles();
  const fields=centreCollider?[coll,centreCollider]:[coll];
  function canPaint(x,z,plaza=false) {
    if(coverAt(x,z)===3) return false;
    const h=heightAt(x,z);
    if(!Number.isFinite(h) || painted(box(x,z,.5,.5,h-.12,h+.12))) return false;
    if(plaza && coll.hits({x,z},.03)) return false;
    for(const c of fields) if(c.kindAt(x,z,false,h)) return false;
    return true;
  }
  function accept(type,items,rd) {
    const it=items[0],{x,y,z,yaw,s}=it;
    const plant=it.tree;
    const w=plant?.4:type==='bench'?Math.max(.88,s[0]/2):s[0]/2;
    const d=plant?.4:type==='bench'?Math.max(.32,s[2]/2):s[2]/2;
    const u=Math.cos(yaw),v=Math.sin(yaw);
    const nx=Math.max(2,Math.ceil(w*2)),nz=Math.max(2,Math.ceil(d*2));
    let lo=Infinity,hi=-Infinity;
    for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++) {
      const a=w*(2*i/nx-1),b=d*(2*j/nz-1);
      const px=x+a*u+b*v,pz=z+b*u-a*v,h=heightAt(px,pz);
      if(!Number.isFinite(h) || coverAt(px,pz)===3 || rd(px,pz,.15,9) ||
        coll.hits({x:px,z:pz},.04)) return false;
      for(const c of fields) if(c.kindAt(px,pz,false,h) || c.onTrack(px,pz,.18)) return false;
      lo=Math.min(lo,h);hi=Math.max(hi,h);
    }
    if(hi-lo>(type==='bench'?.14:type==='plinth'?.45:.61)) return false;
    if(plant && near.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)) return false;
    const boxes=plant?tree(x,y,z,plant[1],plant[1],plant[0]===1):
      items.map(t=>box(t.x,t.z,t.s[0]/2+.06,t.s[2]/2+.06,t.y-t.s[1]/2-.02,t.y+t.s[1]/2+.02,t.yaw));
    if(boxes.some(b=>occupied(b) || placed.hits(b))) return false;
    for(const b of boxes) placed.put(b);
    return true;
  }
  return {canPaint,accept};
}
