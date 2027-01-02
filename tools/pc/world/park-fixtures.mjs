// Original OSM park boundaries (ODbL). All planting, fittings, colours,
// monument and display ship are procedural estimates from the game. No new
// site, real-world survey claim, collision, light actor or gameplay object.
import {BoxGeometry} from 'three';
import {circleIndex} from '../../../src/props/sidewalk-props-placement.js';
import {hash,isBldg,pip,run} from '../../../src/street-props.js';
import {make as smallParks} from '../../../public/props/small-parks.js';
import {parkOwners as BY,parkHubs} from './park-clearings.mjs';
import {make as plazas,C0,PSTEP,GLOW} from '../../../public/props/plaza-sites.js';
import {manifest} from './terrain.mjs';
import {sitePlacement,siteRoads,siteStreams,solidSite} from './site-geometry.mjs';
import {SITES} from '../../../public/exhibits/places.js';
import {turtleShip,edge} from '../../../public/exhibits/ships/turtle.js';
import {frameOf,gangway,buildRamp} from '../../../public/exhibits/frame.js';
import {sculpt} from '../../../public/nature/kit.js';
import {parkGround} from './park-paving.mjs';
import {parkCraft,trim} from './park-craft.mjs';
import {clearance} from './park-clearance.mjs';
import {footprint} from './ped-surface.mjs';
import {parkSeat} from './park-seats.mjs';
import {turfSide,turfStep} from './turf.mjs';

const deps={hash,isBldg,pip,run},unit=new BoxGeometry();
const sites=plazas(deps).sitesOf(manifest.origin);
const active=new Map();
function register(x,z) {
  const key=x+','+z;
  if(manifest.chunks[key]) return;
  const tile=Math.floor(x/2)+','+Math.floor(z/2);
  if(!active.has(tile)) active.set(tile,new Map());
  const cells=active.get(tile);
  if(!cells.has(key)) cells.set(key,{x,z,squares:[]});
  return cells.get(key);
}
for(const key of BY.keys()) register(...key.split(',').map(Number));
for(const site of sites) {
  const [x,z,X,Z]=site.box;
  for(let i=Math.floor(x/C0);i<=Math.floor(X/C0);i++)
    for(let j=Math.floor(z/C0);j<=Math.floor(Z/C0);j++) register(i,j)?.squares.push(site);
}

export function hasParkSites(tx,tz) {
  return Number.isSafeInteger(tx) && Number.isSafeInteger(tz) && active.has(tx+','+tz);
}

// Only the PC grass instances and four-metre clump mask. Do not touch
// authored trees, walkable ground, collider or the live meadow protocol.
export function clearParkGrass(tx,tz,cover,turf,fixtures=[]) {
  const hubs=parkHubs(tx,tz)??[];
  if(!hubs.length && !fixtures.length) return;
  const areas=hubs.concat(fixtures),index=circleIndex(areas);
  const ox=tx*1000,oz=tz*1000;
  let n=0;
  for(const row of cover) {
    const [a,b]=row.location;
    const r=row.asset==='nature/hill-grass'?Math.max(row.scale[0],row.scale[1]):
      row.asset==='nature/lawn'?.4:0;
    if(!r || !index.hits(ox+b*.01,oz-a*.01,r)) cover[n++]=row;
  }
  cover.length=n;
  if(!turf) return;
  for(const {x,z,r} of areas) {
    const a=x-ox,b=z-oz,d=r+turfStep/2;
    const first=u=>Math.max(0,Math.floor((u-d)/turfStep)),last=u=>Math.min(turfSide-1,Math.floor((u+d)/turfStep));
    for(let i=first(a);i<=last(a);i++) for(let j=first(b);j<=last(b);j++)
      if(((i+.5)*turfStep-a)**2+((j+.5)*turfStep-b)**2<d*d) turf[j*turfSide+i]=0;
  }
}
// Same 3x3 vicinity of a 500 m chunk as the source street generator.
// Ground polygons stay with the park centre when they cross a tile.
function vicinity(x,z,visit) {
  for(let j=z-1;j<=z+1;j++) for(let i=x-1;i<=x+1;i++) visit(i,j,i+','+j);
}
export function parkNeighbours(tx,tz) {
  const need=new Set();
  for(const {x,z} of active.get(tx+','+tz)?.values()??[]) vicinity(x,z,(i,j,key)=>{
    if(Math.floor(i/2)!==tx || Math.floor(j/2)!==tz) need.add(key);
  });
  return need;
}

// The source emits a flat list of unit boxes. Keep each item together,
// including the bench legs, the four exercise stations and the lamp head.
function group(it) {
  if(it.tree) return ['tree',1];
  const [w,h,d]=it.s;
  if(w===4.2 && d===4.2) return ['pavilion',13];
  if(w===7 && d===4.5) return ['gym',16];
  if(w===1.6 && h===.06) return ['bench',4];
  if(w===.14 && h===4.2) return ['lamp',3];
  if(w===8 && h===.5) return ['plinth',11];
  if(w===1.8 && h===.06) return ['bench',3];
  if(w===.14 && h===5.6) return ['lamp',2];
  throw Error('Unrecognised park fixture '+it.s);
}
function finish(type,it,j) {
  if(it.lh || it.t===1) return [0,it.lh?8:GLOW];
  if(type==='pavilion') return trim(6,j===0?3:j<5?4:5);
  if(type==='gym' && !j) return trim(5,1);
  if(type==='bench') return [!j || it.s[1]===.4?6:it.t===0?1:0,0];
  if(type==='plinth' && j<4) return [1,0];
  return [0,0];
}

// The current game moved the Yeosu replica from an estimated mooring
// to a full-size land exhibit. Use the actual site frame and generator.
// Only the plaza's owner publishes it. No second hull or interaction.
function plazaShip(params,coverAt,ox,oz) {
  const {origin:o}=manifest,{tx,tz,H}=params;
  const site=SITES.yeosu,e=site.show.find(item=>item.kind==='turtle');
  if (!e || e.on!=='ground' || !params.sites.some(p=>p.name===site.ko)) return;
  const x=(site.lon-o.lon)*o.kx,z=(o.lat-site.lat)*o.kz;
  if (Math.floor((x+e.at[0])/C0)!==tx || Math.floor((z+e.at[1])/C0)!==tz) return;
  const f=frameOf(e,x,z,H),shape=sculpt();
  const ramp=e.gate && gangway(e,f,edge(e),H,(a,b)=>coverAt(a,b)===3);
  shape.at(f.x,f.y,f.z,f.yaw);
  run(turtleShip(shape,{...e,gates:e.gate?[[e.gate.z,e.gate.side]]:[]}));
  if (ramp) {
    shape.at(ramp.x,ramp.y,ramp.z,ramp.yaw);
    buildRamp(shape,ramp,[.55,.58,.60],[.5,.4,.3],site.works);
  }
  const {p,v,c,n}=shape.done(ox,oz);
  const part=siteStreams(n,n/3);
  part.pos.set(p);
  for (let i=0;i<n;i++) {
    part.idx[i]=i;
    for (let j=0;j<3;j++) {
      part.norm[i*3+j]=v[i*4+j]/127;
      part.col[i*3+j]=c[i*4+j]/255;
    }
  }
  return {key:'park-exhibit',part};
}

function displayShip(square,params,coverAt) {
  // plaza-sites' original shipSteps asks for water as 8. In the current
  // chunk palette 8 is sand and 3 is water. Translate for this estimate
  // only. Never move the surveyed ring, pedestal or any gameplay marker.
  const ship=square.shipSteps({...params,cover:(x,z)=>coverAt(x,z)===3?8:0});
  if(!ship.length || params.sites.some(g=>pip(ship[0].x,ship[0].z,g.P))) return [];
  const level=params.H(ship[0].x,ship[0].z);
  for(const {x,z,s,yaw} of ship) {
    const u=Math.sin(yaw),v=Math.cos(yaw);
    const m=Math.ceil(s[0]),n=Math.ceil(s[2]);
    for(let i=0;i<=m;i++) for(let j=0;j<=n;j++) {
      const a=s[0]*(i/m-.5),b=s[2]*(j/n-.5);
      const px=x+v*a+u*b,pz=z-u*a+v*b;
      if(coverAt(px,pz)!==3 || Math.abs(params.H(px,pz)-level)>.25) return [];
    }
  }
  return ship;
}

// Plaza benches and poles start at the height of the central stone.
// Embed just their supporting faces into the lowest corner, so sloping
// ground cannot leave daylight underneath. Seats and lamp heads stay put.
function support(type,items,H) {
  if(type==='ship' || type==='tree') return items;
  return items.map((it,i)=>{
    if(type==='bench'?i<items.length-2:i!==0) return it;
    const [w,h,d]=it.s;
    const low=Math.min(H(it.x,it.z),...footprint(it).map(([x,z])=>H(x,z)));
    const extend=it.y-h/2-low+.01;
    return extend>0?{...it,y:it.y-extend/2,s:[w,h+extend,d]}:it;
  });
}

// Ask for terrain at crossings before running the expensive building
// and metre-cell checks. A missing DEM restarts only this cheap step.
function prepare(cells,surfaceAt) {
  if(!surfaceAt) return;
  for(const {x,z,squares} of cells.values()) {
    for(const {ring} of BY.get(x+','+z)??[]) for(let i=0;i<ring.length;i+=2) {
      const a=ring[i],b=ring[i+1];
      surfaceAt(a-2,b-2);
      surfaceAt(a+2,b+2);
    }
    for(const {box:[a,b,c,d]} of squares) {
      surfaceAt(a-2,b-2);
      surfaceAt(c+2,d+2);
    }
  }
}

export function parkSites(ctx) {
  const {tx,tz,coll,roadsByChunk,coverAt,heightAt:H,parkTrees,parkSeats}=ctx;
  if(parkTrees && parkTrees===ctx.trees) throw Error('Separate park output from the original tree list');
  if(parkSeats && parkSeats===ctx.street) throw Error('Separate park output from the original furniture');
  if(!hasParkSites(tx,tz)) {
    if(parkTrees) parkTrees.length=0;
    if(parkSeats) parkSeats.length=0;
    if(ctx.parkClear) ctx.parkClear.length=0;
    return [];
  }
  const cells=active.get(tx+','+tz);
  prepare(cells,ctx.surfaceAt);
  const park=smallParks(deps),square=plazas(deps),{accept,canPaint}=clearance(ctx);
  const grass=[],plates=[],boxes=[],craft=[],trees=[],seats=[],groups=[],out=[],ox=tx*1000,oz=tz*1000;
  const stats={parks:0,pavilion:0,gym:0,bench:0,lamp:0,tree:0,plinth:0,ship:0,
    skipped:0,plates:0,joints:0,cells:0,seatModels:0};
  const clear=[];
  function emit(type,source,model) {
    stats[type]++;
    const items=model?source:support(type,source,H);
    if(ctx.parkClear && (type==='lamp' || type==='bench' || type==='plinth')) {
      const {x,z,s,yaw}=items[0];
      // Keep both ends of a backed seat clear without erasing a 2 m
      // diameter disk. The base of the monument uses its full footprint.
      const n=type==='lamp'?0:type==='bench'?1:3,m=type==='plinth'?n:0;
      const dx=s[0]/(2*n+1),dz=(type==='bench'?.66:s[2])/(2*m+1);
      const c=Math.cos(yaw),u=Math.sin(yaw);
      for(let i=-n;i<=n;i++) for(let j=-m;j<=m;j++) {
        clear.push({x:x+dx*i*c+dz*j*u,z:z-dx*i*u+dz*j*c,r:.5*Math.hypot(dx,dz)+.08});
      }
    }
    if(ctx.inspect) groups.push({type,items,source,model});
    if(model) {
      stats.seatModels++;
      seats.push(model);
      return;
    }
    if(type==='tree') {
      const {x,y,z,tree:[pine,h,angle]}=items[0];
      trees.push({asset:pine?'models/tree-pine':'models/tree-zelkova',
        location:[(oz-z)*100,(x-ox)*100,y*100],scale:[h,h,h],yaw:-angle*180/Math.PI});
      return;
    }
    if(type==='ship' || type==='pavilion') craft.push({type,items});
    if(type==='ship') return;
    items.forEach((it,j)=>{
      if(type==='pavilion' && j>=9) return;
      // small-parks composes pitch about local X, then roll about Z.
      // solidSite uses -pt for local X. Do not roll the exercise board.
      const {p,...item}=it;
      boxes.push({...item,pt:-p||0,style:finish(type,it,j)});
    });
  }
  function collect(rows,rd,patch) {
    for(let i=0;i<rows.length;) {
      const it=rows[i];
      if(it.g) {
        if(it.col[1]>it.col[0]) {
          patch.lawn??=it.col;
          patch.tints.set(Math.floor(it.z/6),it.col);
        }
        grass.push({...it,patch});
        i++;continue;
      }
      if(it.t===0 && (it.s[1]===.01 || it.s[0]===PSTEP && it.s[2]===PSTEP)) {
        plates.push(it);i++;continue;
      }
      const [type,count]=group(it),items=rows.slice(i,i+count);
      if(items.length!==count) throw Error('Incomplete park fixture');
      let model=type==='bench' && parkSeats && parkSeat(ctx,it,count===4);
      if(model) {
        // Respect the GLB's rearward slant. If it does not fit, retain
        // the slimmer source kit whenever all its pieces still fit.
        const height=(count===4?.875:.463)*model.scale[2];
        const bounds={...it,y:model.location[2]*.01+height/2,
          s:[it.s[0],height,count===4?.65:.45]};
        if(!accept(type,[bounds],rd)) model=undefined;
      }
      if(model || accept(type,items,rd)) emit(type,items,model);
      else stats.skipped++;
      i+=count;
    }
  }
  for(const {x,z,squares} of cells.values()) {
    const local=[];
    if(roadsByChunk) vicinity(x,z,(_i,_j,k)=>local.push(...(roadsByChunk.get(k)??[])));
    const rd=siteRoads(roadsByChunk?local:ctx.roads??[]);
    const params={tx:x,tz:z,H,bAt:sitePlacement(x,z,coll),rd};
    const owner=x+','+z;
    for(const pk of BY.get(owner)??[]) {
      // Keep the original order and RNG inputs, but retain the source park
      // of every grass run. Neighbouring parks must not borrow each other's
      // exercise areas, even when their OSM boundaries meet.
      const hubs=pk.props.filter(p=>p[0]<=1).map(p=>p.slice(1,3));
      const rows=park.place({...params,BY:new Map([[owner,[pk]]]),smooth:true,lamps:true,flush:true});
      collect(rows,rd,{id:stats.parks,hubs,tints:new Map()});
      stats.parks+=park.placeSteps.last.parks;
    }
    if(squares.length) {
      params.sites=squares;
      collect(square.placeSteps({...params,cover:coverAt}),rd);
      if (square.shipSteps) {
        const ship=displayShip(square,params,coverAt);
        if(ship.length) emit('ship',ship);
      } else {
        const exhibit=plazaShip(params,coverAt,ox,oz);
        if (exhibit) {out.push(exhibit); stats.ship++;}
      }
    }
  }
  const floor=parkGround(ctx,grass,plates,canPaint,stats);
  if(floor) out.push(floor);
  if(boxes.length) out.push(solidSite('park-fittings',boxes,unit,ox,oz,(_,it)=>it.style));
  const detail=parkCraft(ctx,craft);
  if(detail) out.push(detail);
  // sampleSites may unwind on any missing adjacent DEM. Publish only
  // complete attempts and replace the previous attempt on a retry.
  ctx.inspect?.({stats,groups,trees,seats});
  if(parkTrees) parkTrees.splice(0,parkTrees.length,...trees);
  if(parkSeats) parkSeats.splice(0,parkSeats.length,...seats);
  if(ctx.parkClear) ctx.parkClear.splice(0,ctx.parkClear.length,...clear);
  return out;
}
