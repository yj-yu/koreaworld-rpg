// Offline pedestrian paths. Reuse regional junctions but permit walking
// both ways. Discard expressways and bridges before constructing the graph.
import { cellOf } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { regionalWays } from '../../public/traffic-ext/regional.js';
import { buildRoadGraph } from '../../src/traffic/road-graph.js';

// A missing bridge tag must not allow an apparent road through open water.
export function dryRoad(edge, ground = groundAt) {
  const p = edge.pts;
  for (let i=2; i<p.length; i+=2) {
    const x = p[i-2], z = p[i-1], dx = p[i]-x, dz = p[i+1]-z;
    const n = Math.max(1, Math.ceil(Math.hypot(dx,dz) / 10));
    for (let j=0; j<n; j++) {
      const t = (j+.5)/n;
      if (ground(x + dx*t, z + dz*t).every(c => c === 13 || c === 255)) return false;
    }
  }
  return true;
}

export function walkingRoads({nodes,edges}, dry = dryRoad) {
  const exits = nodes.map(() => []), links = [];
  for (const e of edges) {
    if (e.dead || e.c < 2 || e.c > 4 || e.bridge || e.tun || e.ys || !dry(e)) continue;
    exits[e.u].push([e.v,e.L]);
    exits[e.v].push([e.u,e.L]);
    const p = e.pts;
    for (let i=2; i<p.length; i+=2) {
      const x = p[i-2], z = p[i-1], dx = p[i]-x, dz = p[i+1]-z;
      if (dx || dz) links.push({ e, x, z, dx, dz, offset:e.cumLen[i/2-1], length:Math.hypot(dx,dz) });
    }
  }
  function closest(p, max) {
    let best;
    for (const { e,x,z,dx,dz,length,offset } of links) {
      if (Math.abs(p.x-x) > length + max || Math.abs(p.z-z) > length + max) continue;
      const t = Math.max(0,Math.min(1,((p.x-x) * dx + (p.z-z) * dz) / (length * length)));
      const gap = Math.hypot(p.x-x-dx*t, p.z-z-dz*t);
      if (gap > max || best && gap >= best.gap) continue;
      best = { link:e, gap, at:Math.min(e.L,offset + t * length) };
    }
    return best;
  }

  // A gate may be the centre of a solid monument. Finish on its roadside,
  // comfortably inside the game's 40-metre arrival radius.
  return function walkTo(gate) {
    const end = closest(gate,20);
    if (!end) return;
    const {u:a,v:b,L:length} = end.link;
    const cost = new Map([[a,end.at],[b,length-end.at]]);
    const queue = [a,b];
    for (let i=0; i<queue.length; i++) {
      const here = queue[i], start = cost.get(here);
      for (const [next,len] of exits[here]) {
        const d = start + len;
        if (d > 3000 || d >= (cost.get(next) ?? Infinity)) continue;
        cost.set(next,d);
        queue.push(next);
      }
    }
    return from => {
      const p = closest(from,15);
      if (!p) return Infinity;
      const { u:a,v:b,L:length } = p.link;
      return p.gap + Math.min(
        (cost.get(a) ?? Infinity) + p.at,
        (cost.get(b) ?? Infinity) + length - p.at,
        p.link === end.link ? Math.abs(p.at-end.at) : Infinity);
    };
  };
}

export function marketRoads(x,z) {
  const ways = [];
  for (let i = Math.floor((x-2100)/500); i <= Math.floor((x+2100)/500); i++) {
    for (let j = Math.floor((z-2100)/500); j <= Math.floor((z+2100)/500); j++) {
      for (const [half,p,c,bridge] of cellOf(i,j).r) {
        if (bridge || c < 2 || c > 4) continue;
        const pts = [];
        for (let k=0; k<p.length; k+=2) pts.push([p[k],p[k+1]]);
        ways.push({ pts,c,w:half*2 });
      }
    }
  }
  const [roads,ow] = regionalWays(ways);
  return walkingRoads(buildRoadGraph(roads,null,null,ow,undefined,{ arms:1 }));
}
