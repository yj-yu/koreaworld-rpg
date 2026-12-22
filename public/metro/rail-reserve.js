import { metroSpace } from './metro-clearance.js';

// Only index tracks whose world scenery is being streamed. No scanning
// the national network at boot or testing every tree against a whole run.
export function railReserve(surfaceAt) {
  const metro=metroSpace();
  const cells=new Map(),indexed=new Set();
  const cell=v=>Math.floor(v/64);
  function add(track,key) {
    if(!track || indexed.has(key)) return false;
    indexed.add(key);
    let a;
    for(const p of track.points) {
      const b={x:(p.x+p.farX)/2,z:(p.z+p.farZ)/2,y:p.y,open:p.kind};
      if(a && (a.open || b.open)) {
        const dx=b.x-a.x,dz=b.z-a.z;
        const segment={x:a.x,z:a.z,y:a.y,dx,dz,dy:b.y-a.y,len:dx*dx+dz*dz||1};
        // Include the two tracks, deck edges, and wind-blown crowns.
        for(let i=cell(Math.min(a.x,b.x)-24);i<=cell(Math.max(a.x,b.x)+24);i++)
          for(let j=cell(Math.min(a.z,b.z)-24);j<=cell(Math.max(a.z,b.z)+24);j++) {
            const k=i*65536+j;
            if(!cells.has(k)) cells.set(k,[]);
            cells.get(k).push(segment);
          }
      }
      a=b;
    }
    return true;
  }
  function addMetro(track,key) {
    if(indexed.has(key))return false;
    const spans=[];
    for(let i=1;i<track.points.length;i++) {
      const a=track.points[i-1],b=track.points[i];
      if(a.kind!==2 && b.kind!==2)continue;
      for(const [x,z] of [['x','z'],['farX','farZ']])
        spans.push([a[x],a[z],a.y-3.1,b[x],b[z],b.y-3.1,3.2]);
    }
    if(!spans.length)return false;
    indexed.add(key);
    metro.replace(key,spans);
    return true;
  }
  function blocked(x,z,y,height=11,radius=1) {
    const list=cells.get(cell(x)*65536+cell(z));
    if(!list) return false;
    for(const s of list) {
      const u=x-s.x,v=z-s.z,t=Math.max(0,Math.min(1,(u*s.dx+v*s.dz)/s.len));
      if((u-t*s.dx)**2+(v-t*s.dz)**2 >= (5.4+radius)**2) continue;
      const level=s.y+t*s.dy;
      if(y+height<level-3.1) continue;
      // A detailed tile can lift both trees and roadside furniture
      // above the coarse survey. Match the exterior render in that case.
      if(y<=level+4.8 || (surfaceAt && y<=surfaceAt(x,z)+6.92)) return true;
    }
    return false;
  }
  function tree(x,z,y,h) { return metro.hits(x,z,y,h+2,h*.48) || blocked(x,z,y,h+2,h*.48); }
  // The same positions feed trunks, foliage, shadow and collision. Never
  // move the source matrices in place: another pool can share the buffer.
  function trim(a) {
    let copy,offset=0;
    for(let i=0;i<a.length;i+=16) {
      if(tree(a[i+12],a[i+14],a[i+13],a[i+5])) {
        copy??=a.slice();
        continue;
      }
      if(copy) copy.set(a.subarray(i,i+16),offset);
      offset+=16;
    }
    return copy?copy.subarray(0,offset):a;
  }
  function refresh(pools) {
    for(const pool of pools.values()) for(const h of pool.hs) {
      const a=trim(h.a);
      if(a===h.a) continue;
      h.a=a;
      h.cells=null;
      pool.d=1;
    }
  }
  return {metro,addMetro,add,blocked,tree,trim,refresh,get version(){return indexed.size;}};
}
