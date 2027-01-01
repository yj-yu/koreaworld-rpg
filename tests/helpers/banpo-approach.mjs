// Cross the southern Banpo stack on actual worker meshes. Elevations and
// lane probes are simulation estimates. HD links provide plan positions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeTerrainOverview, decodeTerrainTile, encodeTerrainOverview, ROOF_PALETTE } from '../../src/chunk-format.js';
import { bridgeSurfaceAt, getWorkerBridges, setHanBridgePacked } from '../../src/han-geo.js';
import { ChunkCollider, heightAt, initTerrainOverview, pickY } from '../../src/streamer.js';
import { WORKER_TABLES } from '../../src/worker-tables.js';
import { createTunnels } from '../../public/structs/tunnels.js';
import { hdChunk, hdNear } from '../../public/traffic-ext/hd-roads.js';

const asset = f => new URL('../../public/' + f, import.meta.url);
const read = f => new Uint8Array(readFileSync(asset(f))).buffer;
const json = f => JSON.parse(readFileSync(asset(f)));
const map = json('chunks/manifest.json'), river = json('data/han-river.json');
setHanBridgePacked(river.packed, river.rail);
const hanBridges = getWorkerBridges();
const {x1, z1, ux, uz} = hanBridges[13];
assert.equal(river.bridges[13][0], '반포대교');
const point = (s,u) => [x1 + ux*s + uz*u, z1 + uz*s - ux*u];
const along = (x,z) => (x-x1)*ux + (z-z1)*uz;
const side = (x,z) => (x-x1)*uz - (z-z1)*ux;
let msg;
globalThis.self = { postMessage: m => { msg = m; } };
globalThis.fetch = async url => {
  const u = new URL(url);
  assert.equal(u.protocol, 'file:');
  return new Response(readFileSync(u));
};
await import('../../src/chunk-worker.js');
await self.onmessage({ data: {
  type:'init', grid:map.grid, tables:WORKER_TABLES, roofPalette:ROOF_PALETTE, hanBridges,
  overview:decodeTerrainOverview(read(map.terrain.overview)), structs:read('data/road-structures.bin'),
  sm:asset('structs/road-structs.js').href
}});
assert.equal(msg.type, 'ready', msg.message);
const demBuf = read('chunks/height_1_6.bin'), tile = decodeTerrainTile(demBuf);
initTerrainOverview(map.grid, encodeTerrainOverview({...tile, nx:tile.n, nz:tile.n}));
const nbBufs = [];
for (let i=2; i<=4; i++) for (let j=11; j<=13; j++) {
  const cell = map.chunks[i+','+j];
  if (cell && (i!==3 || j!==12)) nbBufs.push(read('chunks/'+cell.file));
}
const hd = await hdChunk({tx:3,tz:12});
await self.onmessage({ data:{ type:'build', lod:'near', buffer:read('chunks/c_3_12.bin'), demBuf, nbBufs, hd } });
assert.equal(msg.type, 'built', msg.message);
const collider = new ChunkCollider();
collider.setChunk('3,12', msg.coll);
collider.setRoad('3,12', msg.road);
const pos = {x:0, y:0, z:0}, st = {mode:'drive', car:{pos, speed:12}};
let hook;
const tunnels = createTunnels({assetUrl:f=>asset(f).href, st,
  streamer:{collider, terrainHeightAt:heightAt, setHeightHook:f=>{ hook=f; }}});
await new Promise(resolve=>setImmediate(resolve));
assert.equal(typeof hook, 'function');
function step(x,z,y) {
  Object.assign(pos,{x,z,y:y+.09});
  tunnels.update(1/30,pos);
  const ground = hook(x,z,heightAt(x,z)), road = collider.roadAt(x,z,y+2.8,y);
  const surface = pickY(ground,road,y);
  assert.ok(!collider.push({x,z},1.7,surface+.6),'Vehicle obstructed at '+[x,z,surface]);
  return surface;
}

let upper = 0, middle = 0, lower = 0, hdChecks = 0;
let overhead = Infinity, under = Infinity, peak = 0;
for (const [x0,z0,dir] of [[1830.2,6254.7,1],[1816.8,6264.9,-1],[1836,6216.8,0]]) {
  const r = msg.roadSegs.find(w => {
    const [x,z] = dir<0 ? w.pts.at(-1) : w.pts[0];
    return w.ys && w.c===Math.abs(dir) && Math.hypot(x-x0,z-z0)<.15;
  });
  assert.ok(r,'Missing elevated approach '+dir);
  const P = r.pts, Y = r.ys;
  for (const offset of dir ? [-3.5,0,3.5] : [-4,0,4]) {
    let last = Y[0], overlap = 0;
    for (let i=1; i<P.length; i++) {
      const [a,b]=P[i-1], dx=P[i][0]-a, dz=P[i][1]-b, len=Math.hypot(dx,dz);
      const count=Math.ceil(len*2);
      assert.ok(Math.abs(Y[i]-Y[i-1]) <= len*(dir ? .06 : .085),'Steep approach '+[a,b]);
      for (let k=0;k<count+(i===P.length-1 ? 1 : 0);k++) {
        const f=k/count,x=a+dx*f+offset*dz/len,z=b+dz*f-offset*dx/len;
        const y=Y[i-1]+(Y[i]-Y[i-1])*f, surface=step(x,z,last);
        assert.ok(!tunnels.inside && Math.abs(surface-y)<.04 && Math.abs(surface-last)<.06,
          'Lost elevated carriageway '+[x,z,last,y,surface]);
        if (dir) {
          upper++;
          if (along(x,z)>129) {
            const bridge = bridgeSurfaceAt(x,z,0);
            assert.ok(bridge!==null && Math.abs(y-bridge)<.03 && -dir*side(x,z)>3,
              'Detached or crossed bridge lane '+[x,z,y,bridge]);
            overlap++;
          }
        } else if (Math.abs(side(x,z))<17) {
          const h=collider.roadCeilAt(x,z,y,y+14)-y;
          if (Number.isFinite(h)) { middle++; overlap++; overhead=Math.min(overhead,h); }
        }
        last=surface;
      }
    }
    assert.ok(overlap >= (dir ? 6 : 25), 'Missing bridge joint or upper road '+[dir,offset]);
  }
}
assert.ok(overhead>=4.5 && overhead<6, 'Upper clearance '+overhead);

// Follow both possible paths through the two-way tube to the roundabout.
// Use the last surface, without resetting Y to the desired floor at portals.
for (const dir of [-1,1]) for (const offset of [-1.5,1.5]) {
  let last, inside=0, crossings=0;
  for (let i=0;i<=514;i++) {
    const s=dir>0 ? -171+i*.5 : 86-i*.5;
    const u=s< -88 ? -1.15 : s<12 ? -.95+(s+88)*.0075 : -.2*(78-s)/66;
    const [x,z]=point(s,offset+u);
    last ??= heightAt(x,z);
    const y=step(x,z,last);
    if (tunnels.inside) inside++;
    peak=Math.max(peak,Math.abs(y-last));
    if (s>40 && s<80) {
      const h=collider.roadCeilAt(x,z,y,y+20)-y;
      if (Number.isFinite(h)) { crossings++; under=Math.min(under,h); }
    }
    if (s> -84 && s<37) assert.ok(tunnels.inside && heightAt(x,z)>y+4.5,'Lost tunnel '+[s,y]);
    last=y;
    lower++;
  }
  assert.ok(inside>=250 && !tunnels.inside && crossings>15, 'Tunnel or overpass missed');
}
assert.ok(peak<.2 && under>=4.5 && under<6, 'Underpass step and clearance '+[peak,under]);

// A car can follow the centre of the cut even when a strip of the
// southbound carriageway floats over its shoulder. Sweep both sides to
// 5 cm from the retaining walls, using the actual highest road triangle.
const south=tunnels.ramps.find(r=>Math.hypot(r.P[0][0]-1864.8,r.P[0][1]-6372.3)<.1);
assert.ok(south,'Missing southern Jamsu ramp');
let sweep=0, adjacent=0;
for (let i=1;i<south.P.length;i++) {
  const [a,b]=south.P[i-1], dx=south.P[i][0]-a, dz=south.P[i][1]-b, len=Math.hypot(dx,dz);
  const edge=south.w/2+.2;
  for (let m=.125;m<len;m+=.25) for (const u of [-edge,-2.75,0,2.75,edge]) {
    const x=a+(dx*m-dz*u)/len, z=b+(dz*m+dx*u)/len;
    const y=south.Y[i-1]+(south.Y[i]-south.Y[i-1])*m/len;
    const roof=collider.roadAt(x,z,heightAt(x,z)+1);
    assert.ok(Math.abs(roof-y)<.03,'Missing or covered ramp '+[x,z,y,roof]);
    sweep++;
  }
}
assert.ok(sweep>1200);

// Validate adjacent through lanes against their actual processed HD link
// centrelines. The source polygons overlap the cut at both portal mouths.
const {links} = await hdNear(1812,6238,350);
for (const [a,b,c,d] of links) {
  const len=Math.hypot(c-a,d-b), ds=along(c,d)-along(a,b);
  if (!len || Math.abs(ds)<.8*len) continue;
  for (let i=0; i<len; i+=.5) {
    const x=a+(c-a)*i/len, z=b+(d-b)*i/len, s=along(x,z), u=side(x,z);
    if (s< -166 || s>25 || Math.abs(u)>22 || s>15 && Math.abs(u)<4) continue;
    const y=heightAt(x,z);
    assert.equal(hook(x,z,y),y,'Surface lane pulled into a portal '+[x,z]);
    assert.ok(!collider.push({x,z},1.7,y+.6),'Surface lane blocked '+[x,z]);
    if (s< -91 && s> -151 && u>3 && u<14) {
      for (const o of [-1.5,0,1.5]) {
        const X=x+(d-b)*o/len, Z=z-(c-a)*o/len, g=heightAt(X,Z);
        assert.ok(collider.inTrafficLane(X,Z,g),'Clipped adjacent lane '+[X,Z]);
        adjacent++;
      }
    }
    hdChecks++;
  }
}
assert.ok(hdChecks>1300 && adjacent>1050);
console.log('PASS Banpo south', {upper,middle,lower,sweep,adjacent,hdChecks,overhead,under,peak});

// Check the driving graph independently from the worker ribbons above.
// The former straight chords let outside lanes run through the parapet.
// An oversized pair across the tunnel put the inside lane on its wall.
const {buildRoadGraph}=await import('../../src/traffic/index.js');
const {edges}=buildRoadGraph(map.mapRoads,[],[],map.mapOW,map.mapW);
let trafficChecks=0;
for (const id of [11794,11795,11802,11803,11809,11845,11846]) {
  const route=edges.filter(e=>e.ri===id);
  assert.equal(route.length,1,'Unexpected at-grade split '+id);
  const [edge]=route, p=edge.pts;
  assert.ok((edge.ow || edge.sep) && p[0]===map.mapRoads[id][2] && p[1]===map.mapRoads[id][3]);
  if (id===11802) {
    assert.ok(edge.ow && edge.w<=11.5 && edge.w>=10.5);
    continue;
  }
  if (id>11802) {
    assert.ok(edge.ow && !edge.sep && edge.w===10.5,'Paired across Jamsu '+id);
    if (id!==11846 && id!==11803) continue;
  }
  assert.equal(edge.bridge,id<11802);
  for (let j=2;j<p.length;j+=2) {
    const a=p[j-2], b=p[j-1], dx=p[j]-a, dz=p[j+1]-b, len=Math.hypot(dx,dz);
    for (let t=0;t<len;t+=.5) for (const off of [-edge.w/3,edge.w/3]) {
      const x=a+(dx*t-dz*off)/len, z=b+(dz*t+dx*off)/len, s=along(x,z);
      if (edge.bridge ? s<34 || s>134 : s< -158 || s> -82) continue;
      const y=edge.bridge ? collider.roadAt(x,z) : heightAt(x,z);
      assert.ok(edge.bridge ? y>21 && y<26 : hook(x,z,y)===y,'Missing lane '+[id,x,z,y]);
      assert.ok(!collider.push({x,z},1.65,y+.6),'Barrier on traffic lane '+[id,x,z,y]);
      trafficChecks++;
    }
  }
}
assert.ok(trafficChecks>1050);
console.log('PASS Banpo lane envelope',trafficChecks);

// Last 36 m of Olympic-daero before the viaduct. Check the same
// directional deck sampler used by traffic, including its endpoint pad.
const {createDeckSampler}=await import('../../src/streamer.js');
const deck=createDeckSampler(new Map([['3,12',{tx:3,tz:12,lod:'near',rs:msg.roadSegs}]]),()=>1);
const feed=edges.filter(e=>e.ri===11815);
assert.equal(feed.length,1);
assert.ok(feed[0].ow && feed[0].w===12.1);
const path=feed[0].pts;
let tiePeak=0,ties=0;
for (const lane of [-.375,-.125,.125,.375]) {
  let last=Infinity;
  const off=lane*feed[0].w;
  for (let j=2;j<path.length;j+=2) {
    const a=path[j-2],b=path[j-1],dx=path[j]-a,dz=path[j+1]-b,len=Math.hypot(dx,dz);
    for (let t=0;t<len;t+=.25) {
      const x=a+(dx*t-dz*off)/len,z=b+(dz*t+dx*off)/len;
      if (Math.hypot(x-1836,z-6217)>36) continue;
      const g=heightAt(x,z),r=collider.roadAt(x,z,g+1,g);
      const d=deck(x,z,last,2.8,dx/len,dz/len,1.5);
      const y=Number.isFinite(d) ? d : Math.max(g,r);
      assert.ok(!collider.push({x,z},1.65,y+.6),'Guardrail on Olympic-daero '+[x,z]);
      if (Number.isFinite(last)) tiePeak=Math.max(tiePeak,Math.abs(y-last));
      last=y;
      ties++;
    }
  }
}
assert.ok(ties>520 && tiePeak<.2,'Olympic-daero deck step '+[ties,tiePeak]);
console.log('PASS Olympic-daero westbound', {ties,tiePeak});

// Short ramps by the south junction. Keeping the inherited motorway
// widths would create spurious outer lanes, including a pair across the
// eastern median. Probe both the center and the one-way curb allowance.
// Use the local HD lane offsets for the 25 m northbound feeder.
let ramps=0;
for (const id of [11801,11807,11808,11806]) {
  const route=edges.filter(e=>e.ri===id);
  assert.equal(route.length,1,'Unexpected ramp split '+id);
  const [edge]=route,p=edge.pts;
  const through=id===11806;
  assert.ok(through ? edge.w===10.5 : edge.ow && !edge.sep && edge.w===4,'Oversized ramp '+id);
  const offsets=through ? [-4.5,-1.5,2] : [0,.5];
  for (let j=2;j<p.length;j+=2) {
    const a=p[j-2],b=p[j-1],dx=p[j]-a,dz=p[j+1]-b,len=Math.hypot(dx,dz);
    for (let t=0;t<len;t+=.5) for (const off of offsets) {
      const x=a+(dx*t-dz*off)/len,z=b+(dz*t+dx*off)/len;
      const y=heightAt(x,z);
      assert.equal(hook(x,z,y),y,'Lost ramp '+[id,x,z]);
      assert.ok(!collider.push({x,z},1.65,y+.6),'Barrier on ramp '+[id,x,z]);
      ramps++;
    }
  }
}
assert.ok(ramps>635);
console.log('PASS Banpo slip roads',ramps);
