// Reuse the game's estimated ironwork positions and its measured road
// geometry. Render a separate opaque surface, never a collider or a
// second road. The original speed hump rows are an exclusion only.
import { coverSpots,KIND,onHump } from '../../../public/props-ext/road-covers.js';
import { humpSpots,underMain } from '../../../public/props-ext/speed-humps.js';
import { estimateStays,mappedHumps,openTile,tileOf } from '../../../public/props-ext/road-furniture-core.js';
import { createRoadQueries } from '../../../src/streamer.js';
import { inZone } from '../../../public/props-ext/school-zone.js';
import { regionalZones,zonesNear } from '../../../public/lib/school-zones.js';
import { existsSync,readFileSync } from './build-inputs.mjs';
import { siteFinish } from './site-surfaces.mjs';
import { roadInsets } from './road-insets.mjs';

const source=name=>new URL('../../../public/data/'+name,import.meta.url);
let zones;
function schoolZones() {
  if(zones) return zones;
  // Follow watchZones when a regional table is unavailable. The
  // unzoned street rule still applies. Track missing files in the recipe.
  const seoul=source('school-zones.json'),outside=source('school-zones-korea.bin');
  const local=existsSync(seoul)?JSON.parse(readFileSync(seoul)):[];
  if(!existsSync(outside)) return zones=local;
  const data=readFileSync(outside);
  return zones=regionalZones(local,data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
}
const seed=way=>Math.round(way.pts[0][0]*4)*7919+Math.round(way.pts[0][1]*4);
const inside=(x,z,cx,cz)=>Math.floor(x/500)===cx && Math.floor(z/500)===cz;
// Every kilometre owner lies within one aligned furniture tile. The same
// original road query assigns an OSM hump to a street within that tile.
function mappedRoads(tx,tz,roadsByChunk) {
  const id=tileOf(tx*1000,tz*1000),index=source('road-furniture/index.json');
  const file=source('road-furniture/'+id+'.bin');
  if(!existsSync(index) || !JSON.parse(readFileSync(index)).tiles.includes(id) || !existsSync(file)) return;
  const tile=openTile(id,readFileSync(file));
  const query=createRoadQueries(new Map([...roadsByChunk].map(([key,rs])=>[key,{lod:'near',rs}])));
  return (x,z)=>{
    const rows=[];
    tile.collect('hump',x,z,x+500,z+500,rows);
    return rows.length?mappedHumps(rows,[...query.roadWaysAround(x+250,z+250,260)]):[];
  };
}

function asphalt(coll,x,z) {
  const y=coll.roadAt(x,z);
  return y>-1e8 && coll.kindAt(x,z)===1 && coll.sidewalkAt(x,z,2)<=-1e8 ? y : NaN;
}

// Same contact checks as speed-humps.chunkHumps. A hump's position is
// estimated by the shared selector only when this entire road is clear.
function humps(cx,cz,ways,coll,korea,mappedAt) {
  if(korea?.north?.owns(cx,cz)) return [];
  // Preserve the source distinction between school grounds and separately
  // marked approaches. Only the grounds generate estimated humps.
  const out=[],near=zonesNear(schoolZones(),cx*500+250,cz*500+250,650,true);
  const zoneAt=(x,z)=>near.some(q=>Math.abs(q[0]-x)<400 && Math.abs(q[1]-z)<400 && inZone(q,x,z));
  const mapped=mappedAt?.(cx*500,cz*500)??[],spots=mapped.map(m=>[m.way,m.x,m.z,m.ux,m.uz]);
  for(const way of ways) {
    if(!way.pts?.length) continue;
    for(const [x,z,u,v] of humpSpots(way,zoneAt,seed(way))) {
      if(!inside(x,z,cx,cz) || underMain(ways,x,z)) continue;
      if(!mapped.length || estimateStays(mapped,way,x,z,zoneAt(x,z))) spots.push([way,x,z,u,v]);
    }
  }
  for(const [way,x,z,u,v] of spots) {
    const w=way.w||4,d=w*.5-.3;
    const y=(s,t)=>asphalt(coll,x-v*t+u*s,z+u*t+v*s);
    const h=[y(0,0),y(0,d),y(0,-d),y(1.8,0),y(-1.8,0),y(1.8,d),y(-1.8,-d)];
    if(Math.max(...h)-Math.min(...h)<=.45) out.push([x,h[0]+.015,z,Math.atan2(u,v),w]);
  }
  return out;
}

// The source aligns each inlet with the drawn kerb at two points, 2.4 m
// apart. An OSM axis may not be parallel to its widened carriageway.
function gutter(coll,x,z,yaw) {
  const u=Math.cos(yaw),v=-Math.sin(yaw);
  function edge(s) {
    const a=x+u*s,b=z+v*s;
    for(let d=0;d<=1.6;d+=.05) for(const sign of [1,-1]) {
      const px=a-v*d*sign,pz=b+u*d*sign;
      if(coll.kindAt(px,pz)!==1) return [px,pz,sign];
    }
  }
  const a=edge(-1.2),b=a && edge(1.2);
  if(!b || a[2]!==b[2]) return;
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  if(length<1.8 || length>3) return;
  return [(a[0]+b[0])*.5+v*a[2]*.26,(a[1]+b[1])*.5-u*a[2]*.26,Math.atan2(-dz/length,dx/length)];
}

export function coverRows({tx,tz,coll,roadsByChunk,korea}) {
  const out=[],mappedAt=roadsByChunk.size?mappedRoads(tx,tz,roadsByChunk):null;
  for(let cx=tx*2;cx<tx*2+2;cx++) for(let cz=tz*2;cz<tz*2+2;cz++) {
    const ways=roadsByChunk.get(cx+','+cz);
    if(!ways?.length) continue;
    const bumps=humps(cx,cz,ways,coll,korea,mappedAt);
    for(const way of ways) {
      if(!way.pts?.length) continue;
      for(let [x,z,yaw,kind] of coverSpots(way,seed(way))) {
        if(!inside(x,z,cx,cz)) continue;
        if(kind===1) {
          const edge=gutter(coll,x,z,yaw);
          if(!edge) continue;
          [x,z,yaw]=edge;
        }
        if(onHump(bumps,x,z)) continue;
        const [length,width]=KIND[kind],c=Math.cos(yaw),s=Math.sin(yaw);
        const u=length*.5+.25,v=width*.5+(kind===1 ? .02 : .25);
        const probe=(a,b)=>asphalt(coll,x+a*c+b*s,z-a*s+b*c);
        const y=probe(0,0);
        if(!Number.isFinite(y)) continue;
        const h=[y,probe(u,v),probe(u,-v),probe(-u,v),probe(-u,-v)];
        if(Math.max(...h)-Math.min(...h)<=.08)
          out.push({x,y,z,c,s,length,width,kind});
      }
    }
  }
  return out;
}

export function roadCovers(ctx,stats) {
  const rows=coverRows(ctx);
  if(stats) stats.selected=rows.length;
  if(!rows.length) return [];
  const part=roadInsets(ctx,rows,stats);
  return part ? [{key:'road-covers',part:siteFinish(part,ctx.utc)}] : [];
}
