// Fitted deck versus the underlying terrain at each confirmed transverse
// crossing. The resulting surface separation is a model diagnostic, not a
// measured headroom or a real-world vehicle limit.
import fs from 'node:fs';
import {regionalChunk} from './lib/paint-regions.mjs';
import {workerFor,ROAD_Y} from './lib/regional-worker.mjs';
import {readPacks} from './lib/regional-packs.mjs';
import {loadBridgeOutlines} from './lib/bridge-outlines.mjs';
import {deckCrossings} from './lib/clearance.mjs';
import {paintChunk} from '../public/traffic-ext/hd-roads.js';

const option=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
const file=option('bridges') || '.cache/seoul-gis-cache/N3A_A0070000.zip';
function survey() {
  const tiles=readPacks('public/korea',JSON.parse(fs.readFileSync('public/data/korea-atlas.json')).rTiles);
  const grid=loadBridgeOutlines(file),owner=new Map(),byTile=new Map();
  for(const [k,tile] of tiles)for(const r of tile.roads)if(r.fl&1)owner.set(r,k);
  for(const {r,s,x,z} of deckCrossings(tiles,grid)) {
    const k=owner.get(r);
    if(!byTile.has(k))byTile.set(k,[]);
    byTile.get(k).push({x,z,c:r.c,lower:s.c,w:r.w10,fl:r.fl});
  }
  return [...byTile].map(([k,a])=>[...k.split(',').map(Number),a]).sort((a,b)=>a[1]-b[1] || a[0]-b[0]);
}

const cases=survey(),stats={tiles:0,sites:0,unmatched:0,below4m:0,above15m:0};
const output=[];
for(const [tx,tz,checks] of cases) {
  const ch=await regionalChunk(tx,tz);
  if(!ch)throw Error('Missing road tile');
  const {run,groundAt}=await workerFor(ch),ways=run({paint:await paintChunk(ch)});
  for(const row of checks) {
    const {x,z,c,w,lower,fl}=row;
    let best=.16,y,part;
    for(const r of ways)if(r.bridge && r.c===c && Math.abs(r.w*10-w)<.1) {
      const p=r.pts;
      for(let j=1;j<p.length;j++) {
        const [a,b]=p[j-1],u=p[j][0]-a,v=p[j][1]-b;
        const t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)));
        const d=Math.hypot(x-a-t*u,z-b-t*v);
        if(!(d<best))continue;
        best=d;
        y=r.ys?r.ys[j-1]*(1-t)+r.ys[j]*t:groundAt(x,z)+ROAD_Y[c];
        part=[...p[0],...p.at(-1)];
      }
    }
    const gap=y-groundAt(x,z)-ROAD_Y[lower];
    if(!Number.isFinite(gap))stats.unmatched++;
    else if(gap<4)stats.below4m++;
    else if(gap>15)stats.above15m++;
    stats.sites++;
    output.push({tx,tz,x,z,c,w,fl,lower,gap,part});
  }
  stats.tiles++;
  if(stats.tiles%300===0)console.error(stats.tiles,stats.sites,stats.below4m);
  if(stats.tiles>=Number(option('limit')))break;
}
if(option('out'))fs.writeFileSync(option('out'),JSON.stringify(output));
console.log(JSON.stringify(stats));
if(!stats.sites)throw Error('No crossings');
