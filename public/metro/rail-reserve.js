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
    let copy,from=0,offset=0;
    for(let i=0;i<a.length;i+=16) {
      if(!tree(a[i+12],a[i+14],a[i+13],a[i+5])) continue;
      // The private copy already holds the first run. Close gaps in
      // whole runs without allocating a subarray for every survivor.
      if(!copy) copy=a.slice();
      else copy.copyWithin(offset,from,i);
      offset+=i-from;
      from=i+16;
    }
    if(!copy) return a;
    copy.copyWithin(offset,from);
    return copy.subarray(0,offset+a.length-from);
  }
  // Street placement stores stems before the species marker shifts x.
  // Test the same float coordinates as the live instance matrices.
  function trimStreet(list, xOf) {
    let copy;
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      if (tree(Math.fround(xOf(t)), Math.fround(t.z), Math.fround(t.y), Math.fround(t.h))) {
        copy ??= list.slice(0, i);
      } else if (copy) copy.push(t);
    }
    return copy || list;
  }
  function refresh(pools, tiles, streets, xOf, jobs) {
    // Crowns, trunks and distant stands can share one array. Compact it
    // once and retire the indices stored on their shared level of detail.
    const checked = new Map();
    function update(h, pool) {
      let a = checked.get(h.a);
      if (!a) { a = trim(h.a); checked.set(h.a, a); }
      if (a === h.a) return;
      h.a = a;
      (h.lod || h).cells = null;
      pool.d = 1;
    }
    for (const pool of pools.values()) for (const h of pool.hs) update(h, pool);
    // Trees can wait for a commit as well as for their final upload.
    // Neither kind belongs to a draw pool when a new track arrives.
    function waiting(group) {
      for (const h of group.userData.shell || []) if (h.p) update(h, h.p);
    }
    if (tiles) for (const tile of tiles.values()) if (tile.waiting) waiting(tile.group);
    if (jobs) for (const job of jobs) if (!job.t && job.ready) waiting(job.ready.value);
    // A signal update or crossing the near ring rebuilds these from the
    // original list. Remove the same stems there when the railway changes.
    if (streets) for (const v of streets.values()) v.list = trimStreet(v.list, xOf);
  }
  return {metro,addMetro,add,blocked,tree,trim,trimStreet,refresh,get version(){return indexed.size;}};
}
