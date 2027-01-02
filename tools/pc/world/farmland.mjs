// Display the estimates from the mainland nature provider on near PC
// terrain. A land-cover pixel is not a surveyed field or a property line.
// No farm colliders, economic objects or save data are created here.
import {createRoadQueries,decodeSurfaceTile} from '../../../src/streamer.js';
import {TERRAIN_TILE_SIZE as size,CHUNK_SIZE as chunk,decodeChunk} from '../../../src/chunk-format.js';
import {isBored} from '../../../public/structs/korea-tunnels.js';
import {outsidePavement} from '../../../public/airports/clearance.js';
import {CELL,BALE,SHED,SPAN,TUNNELS,DIKE,FILM,SHADE,HEDGE,
  regionAt,farmOf,layBlock,probes,inMarsh,MARSH} from '../../../public/nature/farmland-plan.js';
import {today,cleared} from '../../../public/nature/farmland.js';
import {latitude} from '../../../public/countryside/field/calendar.js';
import {readFarmDistricts} from '../../../public/nature/farm-districts.js';
import {inflateSync} from 'node:zlib';
import {PAN,saltBlocks} from '../../../public/nature/salt-pans.js';
import {standing,placeYards,yardAt} from '../../../public/nature/drying-racks.js';
import {NET,ROOF,placeSheds} from '../../../public/nature/drying-sheds.js';
import {openFields} from '../../../public/nature/winter-birds-plan.js';
import {readFileSync,existsSync} from './build-inputs.mjs';
import {manifest,validTile,northernTile} from './terrain.mjs';
import {landmarks} from './landmarks.mjs';
import {farmGeometry} from './farmland-shapes.mjs';

const {lat,lon,kx,kz}=manifest.origin;
const project=(a,b)=>[(b-lon)*kx,(lat-a)*kz];
const wintering=openFields(project),sheds=placeSheds(project),yards=[...placeYards(project),...sheds];
const input=file=>new URL('../../../public/data/nature/'+file+'.json',import.meta.url);
let regions,salt,districtAt;
function data() {
  if(!regions) {
    if(!existsSync(input('farmland'))) return false;
    regions=JSON.parse(readFileSync(input('farmland')));
    salt=existsSync(input('salt-pans'))?saltBlocks(JSON.parse(readFileSync(input('salt-pans')))):new Set();
    const district=new URL('../../../public/data/nature/farm-districts.bin',import.meta.url);
    if(existsSync(district)) {
      try {
        const bytes=inflateSync(readFileSync(district));
        districtAt=readFarmDistricts(Uint8Array.from(bytes).buffer,regions,CELL);
      } catch {
        // The web selector also falls back to the base registry when its
        // optional boundary file is missing or names a different registry.
        districtAt=null;
      }
    }
  }
  return true;
}

// The original viewer gate becomes a block-centre gate for static scenes.
// Keep neighbouring terrain out of the northern and Jeju providers.
const mainland=(x,z)=>z<=430000 && Math.hypot(x,z)>=13000;
const owner=(x,z)=>validTile(x,z) && !northernTile(x,z);
function cells(tx,tz) {
  const out=[],ox=tx*size,oz=tz*size;
  for(let i=Math.ceil(ox/CELL-.5);(i+.5)*CELL<ox+size;i++)
    for(let j=Math.ceil(oz/CELL-.5);(j+.5)*CELL<oz+size;j++) {
      const x=(i+.5)*CELL,z=(j+.5)*CELL;
      if(mainland(x,z)) out.push({i,j,x,z});
    }
  return out;
}

export function farmBlocks({tx,tz,utc,coverAt,heightAt}) {
  const day=today(utc),blocks=[],owners=new Set();
  if(!owner(tx,tz)) return {blocks,owners,day};
  for(const cell of cells(tx,tz)) {
    const {x,z,i,j}=cell;
    let lo=Infinity,hi=-Infinity,n=0,safe=true;
    for(const a of [-120,120]) for(const b of [-120,120])
      if(!owner(Math.floor((x+a)/size),Math.floor((z+b)/size))) safe=false;
    if(!safe) continue;
    // public/nature/farmland.js slopeOf. The north and south edges of
    // this sample can belong to different DEM tiles.
    for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++) {
      const u=x+85*a,v=z+85*b;
      if(coverAt(u,v)===11) n++;
      const h=heightAt(u,v);
      lo=Math.min(lo,h); hi=Math.max(hi,h);
    }
    if(n<4 || !Number.isFinite(lo+hi) || !data()) continue;
    const region=regionAt(regions,x,z,districtAt);
    if(!region) continue;
    const slope=(hi-lo)/210,yard=yardAt(standing(day)?yards:sheds,i,j,x,z);
    if(yard) region.fish=yard.fish;
    const farm=yard && slope<.24?(yard.fish>1?'sheds':'racks'):salt.has(i+','+j) && slope<.05?'salt':
      wintering(x,z)?'rice':farmOf(i,j,region,slope);
    if(farm==='plain') continue;
    if(farm==='rice' && cleared(i,j,region.name,latitude(z),day)) region.straw=0;
    blocks.push({...cell,farm,region});
    const reach=CELL*.8;
    for(let a=Math.floor((x-reach)/chunk);a<=Math.floor((x+reach)/chunk);a++)
      for(let b=Math.floor((z-reach)/chunk);b<=Math.floor((z+reach)/chunk);b++)
        if(Math.floor(a/2)!==tx || Math.floor(b/2)!==tz) owners.add(a+','+b);
  }
  return {blocks,owners,day};
}

// Call the streamer's own ordered road query. A weakly curved road uses
// its chord, even when a shorter segment is closer to the sample point.
function direction({x,z,i,j},query) {
  let best=40,angle=(Math.floor(i/4)*73+Math.floor(j/4)*151)%180*Math.PI/180;
  for(const way of query(x,z,CELL*.8)) {
    const a=way.pts[0],b=way.pts.at(-1),dx=b[0]-a[0],dz=b[1]-a[1];
    const d=Math.hypot(dx,dz);
    if(d>best) { best=d; angle=Math.atan2(-dz,dx); }
  }
  return angle;
}

// Keep a narrow road, a building entrance or a tree between two of the
// original 12 m probes clear too. In local coordinates a segment intersects
// the rectangle iff their projections meet on its axes and the line normal.
function overlaps(p,c,s,items) {
  const l=p.l/2,w=p.w/2,ax=Math.abs(c)*l+Math.abs(s)*w,az=Math.abs(s)*l+Math.abs(c)*w;
  for(const b of items) {
    const x=b.x-p.x,z=b.z-p.z;
    if(Math.abs(x)>ax+b.w || Math.abs(z)>az+b.h) continue;
    const u=x*c-z*s,v=x*s+z*c;
    if(b.r===undefined) {
      if(Math.abs(u)<l+Math.abs(c)*b.w+Math.abs(s)*b.h &&
         Math.abs(v)<w+Math.abs(s)*b.w+Math.abs(c)*b.h) return true;
    } else {
      const a=b.dx*c-b.dz*s,d=b.dx*s+b.dz*c;
      const du=l+b.r,dv=w+b.r;
      if(Math.abs(u)<=du+Math.abs(a) && Math.abs(v)<=dv+Math.abs(d) &&
          Math.abs(a*v-d*u)<=du*Math.abs(d)+dv*Math.abs(a)) return true;
    }
  }
  return false;
}

function protectedAreas({tx,tz,coll,roads,trees,existing}) {
  const ox=tx*size,oz=tz*size,items=[];
  for(const [a,b,c,d] of MARSH)
    items.push({x:(a+c)/2,z:(b+d)/2,w:(c-a)/2,h:(d-b)/2});
  for(const way of roads) for(let i=1;i<way.pts.length;i++) {
    const [x,z]=way.pts[i-1],[u,v]=way.pts[i];
    const dx=(u-x)*.5,dz=(v-z)*.5,r=way.w*.5+1.6;
    items.push({x:x+dx,z:z+dz,dx,dz,r,w:Math.abs(dx)+r,h:Math.abs(dz)+r});
  }
  for(const list of coll.byChunk.values()) for(const b of list) {
    if(b.bx!==undefined || b.ledge) continue;
    items.push({x:(b.x0+b.x1)/2,z:(b.z0+b.z1)/2,w:(b.x1-b.x0)/2+2,h:(b.z1-b.z0)/2+2});
  }
  for(const {location:[n,e],scale} of trees??[]) {
    const r=Math.max(.9,Math.min(3,scale[0]));
    items.push({x:ox+e*.01,z:oz-n*.01,w:r,h:r});
  }
  for(const {x,z,radius} of landmarks) {
    const r=Math.max(5,radius||0)+3;
    if(Math.abs(x-ox-500)<625+r && Math.abs(z-oz-500)<625+r) items.push({x,z,w:r,h:r});
  }
  // Other site providers own their paths and platforms. Their existing
  // triangles take precedence over an inferred field boundary.
  for(const {part:{pos,idx}} of existing??[]) for(let i=0;i<idx.length;i+=3) {
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    const u=Math.min(pos[a],pos[b],pos[c]),v=Math.max(pos[a],pos[b],pos[c]);
    const m=Math.min(pos[a+2],pos[b+2],pos[c+2]),n=Math.max(pos[a+2],pos[b+2],pos[c+2]);
    items.push({x:ox+(u+v)/2,z:oz+(m+n)/2,w:(v-u)/2+.6,h:(n-m)/2+.6});
  }
  return items;
}

// A narrow corner of a 10 m cover pixel can fall between two probes.
// Intersect the complete rotated row with the nearest-sample footprints.
// A border sample may have a different value in the neighbour's halo.
// Split there, and merge consecutive forbidden pixels within one owner.
function excludeCover({x,z,farm},surfaceAt,items) {
  const half=CELL/2;
  for(let tx=Math.floor((x-half)/size);tx<=Math.floor((x+half)/size);tx++)
    for(let tz=Math.floor((z-half)/size);tz<=Math.floor((z+half)/size);tz++) {
      const bx=tx*size,bz=tz*size;
      const {cover,x0,z0,cell,n}=surfaceAt(bx,bz);
      const left=Math.max(bx,x-half),right=Math.min(bx+size,x+half);
      const top=Math.max(bz,z-half),bottom=Math.min(bz+size,z+half);
      const lo=Math.round((left-x0)/cell),hi=Math.round((right-x0)/cell);
      for(let j=Math.round((top-z0)/cell);j<=Math.round((bottom-z0)/cell);j++) {
        let start;
        for(let i=lo;i<=hi+1;i++) {
          const tag=cover[j*n+i];
          if(i<=hi && tag!==11 && !(farm==='salt' && tag===12)) {
            start??=i;
          } else if(start!==undefined) {
            const a=Math.max(x0+(start-.5)*cell,left),b=Math.min(x0+(i-.5)*cell,right);
            const c=Math.max(z0+(j-.5)*cell,top),d=Math.min(z0+(j+.5)*cell,bottom);
            if(a<b && c<d) items.push({x:(a+b)/2,z:(c+d)/2,w:(b-a)/2+.001,h:(d-c)/2+.001});
            start=undefined;
          }
        }
      }
    }
}

export function farmPieces(ctx,{blocks,day}) {
  if(!blocks.length) return [];
  const {coll,centreCollider,coverAt,heightAt,roadsByChunk}=ctx;
  const loaded=new Map();
  for(const [key,rs] of roadsByChunk) loaded.set(key,{lod:'near',rs});
  const {roadWaysAround}=createRoadQueries(loaded);
  const items=protectedAreas(ctx),pieces=[],at={x:0,z:0};
  let nearby;
  function settle(p) {
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    if(overlaps(p,c,s,nearby)) return false;
    const fits=(x,z)=>{
      const t=coverAt(x,z);
      return (t===11 || p.salt && t===12) && !inMarsh(x,z);
    };
    for(const [x,z] of probes(p)) {
      at.x=x; at.z=z;
      if(!fits(x,z) || coll.kindAt(x,z) || centreCollider?.kindAt(x,z) ||
          coll.hits(at,p.kind===BALE?.8:1.7)) return false;
    }
    const dx=p.l*.5*c,dz=p.l*.5*s;
    const a=heightAt(p.x-dx,p.z+dz),b=heightAt(p.x+dx,p.z-dz),m=heightAt(p.x,p.z);
    if(!Number.isFinite(a+b+m) || Math.abs(m-(a+b)/2)>(p.w>4?1.1:.6) ||
       Math.abs(b-a)>=p.l*.2) return false;
    const roof=p.kind===NET || p.kind===ROOF;
    if(roof) {
      const lx=s*p.w/2,lz=c*p.w/2;
      if(!(Math.abs(heightAt(p.x-lx,p.z-lz)-heightAt(p.x+lx,p.z+lz))<.9)) return false;
    }
    p.y=(a+b)/2+(p.kind===PAN?.38:p.w>4 && !roof?-.12:0);
    p.rise=b-a;
    // Actual outer edges and the centre line, including the source's
    // last unprobed centimetres. Thin flexible rows follow the local DEM.
    const n=Math.ceil(p.l/5),k=Math.max(2,Math.ceil(p.w/4));
    const flexible=[DIKE,FILM,SHADE,HEDGE].includes(p.kind);
    for(let i=0;i<=n;i++) for(let j=0;j<=k;j++) {
      const t=i/n-.5,u=p.l*t,v=p.w*(j/k-.5);
      const x=p.x+c*u+s*v,z=p.z-s*u+c*v;
      if(!fits(x,z) || coll.kindAt(x,z) || centreCollider?.kindAt(x,z)) return false;
      const h=heightAt(x,z);
      if(!Number.isFinite(h) || !flexible && Math.abs(h-p.y-p.rise*t)>(p.kind===BALE?.19:.56)) return false;
    }
    return true;
  }
  const covers=new Set();
  function fit(p,depth=0) {
    if(p.lead) {
      if(covers.has(p.lead)) pieces.push({...p,y:p.lead.y,rise:p.lead.rise/p.lead.l*p.l});
      return;
    }
    const roof=p.kind===NET || p.kind===ROOF;
    if(settle(p)) {pieces.push(p);if(roof) covers.add(p);return;}
    if(depth>=2 || p.l<=44 || p.kind===SHED || p.kind===SPAN || roof) return;
    for(const e of [-1,1]) fit({...p,l:p.l/2-2,
      x:p.x+e*p.l/4*Math.cos(p.yaw),z:p.z-e*p.l/4*Math.sin(p.yaw)},depth+1);
  }
  for(const block of blocks) {
    const {i,j,x,z,region,farm}=block;
    nearby=items.filter(b=>Math.abs(x-b.x)<120+b.w && Math.abs(z-b.z)<120+b.h);
    if(ctx.surfaceAt) excludeCover(block,ctx.surfaceAt,nearby);
    const angle=direction(block,roadWaysAround);
    for(const p of layBlock(i,j,farm,region,angle,day)) {
      // The five-tunnel far substitute stands for the same greenhouses.
      if(p.kind!==TUNNELS) {p.lit=region.lit;fit(p);}
    }
  }
  return pieces;
}

// A remote chord may win the direction test even though no surface reaches
// the block. Skip a full neighbourhood mesh only for those owners. Seoul
// and the Han ramps, overhanging roads and buildings keep the full worker.
function chords(x,z,raw,blocks) {
  if(manifest.chunks[x+','+z] || Math.hypot(x*chunk+250,z*chunk+250)<22000) return;
  const close=(x0,z0,x1,z1,pad)=>blocks.some(b=>b.x>=x0-pad && b.x<=x1+pad &&
    b.z>=z0-pad && b.z<=z1+pad);
  if(close(x*chunk,z*chunk,(x+1)*chunk,(z+1)*chunk,114)) return;
  const {buildings,roads}=decodeChunk(raw),roadSegs=[];
  for(const r of [...buildings,...roads]) {
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for(let i=0;i<r.pts.length;i+=2) {
      x0=Math.min(x0,r.pts[i]);x1=Math.max(x1,r.pts[i]);
      z0=Math.min(z0,r.pts[i+1]);z1=Math.max(z1,r.pts[i+1]);
    }
    if(close(x0,z0,x1,z1,r.w ? .5*r.w+126 : 114)) return;
  }
  for(const r of roads) {
    if(r.c>7 || isBored(r.flags) || r.pts.length<4) continue;
    const line=[];
    for(let i=0;i<r.pts.length;i+=2) line.push([r.pts[i],r.pts[i+1]]);
    for(const pts of outsidePavement(r,line)??[line]) roadSegs.push({pts,c:r.c,w:r.w});
  }
  return {roadSegs,coll:[]};
}

function possible(tx,tz,source) {
  const list=cells(tx,tz);
  if(!list.length) return false;
  const {x0,z0,cover,cell,n}=decodeSurfaceTile(source);
  for(const {x,z} of list) {
    let count=0;
    for(const a of [x-85,x,x+85]) for(const b of [z-85,z,z+85])
      if(Math.floor(a/size)!==tx || Math.floor(b/size)!==tz ||
         cover[Math.round((b-z0)/cell)*n+Math.round((a-x0)/cell)]===11) count++;
    if(count>=4) return true;
  }
  return false;
}
export function farmProvider(tx,tz,source,trees=[]) {
  let plan;
  return [
    ()=>possible(tx,tz,source),
    ctx=>farmGeometry(farmPieces({...ctx,trees},plan),ctx,plan.day),
    (x,z,ctx)=>(plan??=farmBlocks(ctx)).owners,
    (x,z,raw)=>chords(x,z,raw,plan.blocks),
  ];
}
