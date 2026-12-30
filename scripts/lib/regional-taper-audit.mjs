import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { readPacks } from './regional-packs.mjs';
import { regionalWays } from '../../public/traffic-ext/regional.js';
import { buildRoadGraph } from '../../src/traffic/index.js';
import { RFLAG_BRIDGE, RFLAG_ONEWAY } from '../../src/chunk-base.js';

function graph(roads) {
  const ways = roads.map(({ c, fl, w10, pts }) => {
    const vertices = [];
    for (let i=0; i<pts.length; i+=2) vertices.push(pts.slice(i,i+2));
    return { c, w:w10/10, f:fl, o:!!(fl&RFLAG_ONEWAY), bridge:!!(fl&RFLAG_BRIDGE), pts:vertices };
  });
  const [lines, directions] = regionalWays(ways);
  const { nodes, edges } = buildRoadGraph(lines,null,null,directions,null,{arms:1});
  return { nodes, edges };
}

// Node and edge IDs can change with input size. Preserve the multiplicity,
// direction, shape, road class, width and one-way state of every old edge.
function compare(before,after,added,key) {
  const fail = () => { throw Error('Unexpected traffic graph change around ' + key); };
  const signature = (e,nodes) => [nodes[e.u][0],nodes[e.u][1],nodes[e.v][0],nodes[e.v][1],
    e.c,e.w,e.ow,e.L,...e.pts].join();
  const old = new Map();
  for (const e of before.edges) {
    const id = signature(e,before.nodes);
    old.set(id,(old.get(id) || 0)+1);
  }
  const extra = [];
  for (const e of after.edges) {
    const id = signature(e,after.nodes);
    if (old.get(id)) old.set(id,old.get(id)-1);
    else extra.push(e);
  }
  if (extra.length !== added*2 || after.edges.length-before.edges.length !== extra.length) fail();
  for (const e of extra) {
    if (e.dead || e.ow || e.u === e.v || !extra.some(r => r.u === e.v && r.v === e.u)) fail();
  }
  return extra.length;
}

// Replay all simultaneous edits. Load one small neighbourhood at a time
// and keep only a few adjacent 16 km packs for the next crossing.
export function auditTapers(folder,groups,centres=groups.keys()) {
  const cache = new Map();
  function streets(x,z) {
    const index = [x>>5,z>>5], id = index.join('_');
    if (!cache.has(id)) {
      if (cache.size >= 12) cache.delete(cache.keys().next().value);
      const path = join(folder,'r_'+id+'.bin');
      cache.set(id,existsSync(path) ? readPacks(folder,index) : new Map());
    }
    return cache.get(id).get(x+','+z)?.roads ?? [];
  }
  let windows = 0, maxExtra = 0;
  for (const key of centres) {
    const [x,z] = key.split(',').map(Number);
    for (const radius of [1,3]) {
      const before = [], after = [];
      let added = 0;
      for (let i=x-radius; i<=x+radius; i++) for (let j=z-radius; j<=z+radius; j++) {
        const row = groups.get(i+','+j);
        if (row) {
          before.push(...row.before);
          after.push(...row.after);
          added += row.count;
        } else {
          const roads = streets(i,j);
          before.push(...roads);
          after.push(...roads);
        }
      }
      maxExtra = Math.max(maxExtra,compare(graph(before),graph(after),added,key));
      windows++;
    }
  }
  return { windows, maxExtra };
}
