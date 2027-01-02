// The visible small-parks grass/soil runs and plaza-sites granite tops.
// Use the original metre grid and colours, but follow both
// halves of every actual terrain triangle. No new road or collision plane.
import {quadFlip} from '../../../src/chunk-decode.js';
import {footprint} from './ped-surface.mjs';
import {siteStreams} from './site-geometry.mjs';
import {bankEdges,bankFaces,faceHeight} from './park-bank.mjs';

function clip(poly,a,b,c) {
  if(!poly.length) return poly;
  let p=poly.at(-1),d=p[0]*a+p[1]*b+c;
  const out=[];
  for(const q of poly) {
    const e=q[0]*a+q[1]*b+c;
    if(d>1e-7 && e< -1e-7 || d< -1e-7 && e>1e-7) {
      const r=d/(d-e);
      out.push([p[0]+(q[0]-p[0])*r,p[1]+(q[1]-p[1])*r]);
    }
    if(e>=-1e-7) out.push(q);
    p=q;d=e;
  }
  return out.length>=3?out:[];
}

function conform(ctx,p,add) {
  if(!ctx.surfaceAt) return add(p);
  const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);
  const x0=Math.min(...xs),z0=Math.min(...zs),x1=Math.max(...xs),z1=Math.max(...zs);
  const {cell}=ctx.surfaceAt(...p[0]);
  for(let u=Math.floor(x0/cell)*cell;u<x1;u+=cell) for(let v=Math.floor(z0/cell)*cell;v<z1;v+=cell) {
    let q=clip(clip(p,1,0,-u),-1,0,u+cell);
    q=clip(clip(q,0,1,-v),0,-1,v+cell);
    if(!q.length) continue;
    const grid=ctx.surfaceAt(u+cell/2,v+cell/2);
    const {x0:x,z0:z,n,heights:h,cover}=grid;
    const i=(v-z)/cell*n+(u-x)/cell;
    const flip=quadFlip(h,cover,i,n);
    if(Math.abs(h[i]+h[i+n+1]-h[i+1]-h[i+n])<.0001) add(q,grid);
    else {
      const b=flip?-1:1,c=flip?v-u:-u-v-cell;
      add(clip(q,1,b,c),grid);
      add(clip(q,-1,-b,-c),grid);
    }
  }
}

// flush:true adds 2 cm of overlap to each web box and measures its sloped
// length. Undo those two terms to recover the original integer cells. Join
// equal runs in neighbouring rows before cutting the DEM, never across a path.
function grassRuns(rows,canPaint,add) {
  const strips=new Map(),seen=new Set(),corners=new Map();
  function corner(x,z) {
    const k=x*1000000+z;
    if(!corners.has(k)) corners.set(k,canPaint(x,z));
    return corners.get(k);
  }
  for(const it of rows) {
    const half=(it.s[2]-.02)*Math.cos(it.p)*.5;
    const a=Math.round(it.x-half+1e-6),b=Math.round(it.x+half+1e-6),z=it.z;
    let start;
    for(let x=a;x<=b;x++) {
      const cell=x*1000000+z;
      if(x<b && !seen.has(cell) && canPaint(x+.5,z) && corner(x,z-.5) &&
          corner(x,z+.5) && corner(x+1,z-.5) && corner(x+1,z+.5)) {
        seen.add(cell);
        start??=x;
        continue;
      }
      if(start===undefined) continue;
      const key=it.patch.id+':'+start+','+x+','+it.col;
      const prev=strips.get(key);
      if(prev && prev.z1===z-.5) prev.z1++;
      else {
        const row={x0:start,x1:x,z0:z-.5,z1:z+.5,col:it.col,patch:it.patch};
        strips.set(key,row);
        add(row);
      }
      start=undefined;
    }
  }
  return seen;
}

// Keep the actual accepted cells. A 5 m disk sampled once per metre has
// visible stair steps. Store the vector to the original hub, including a
// skipped one (ground() tests pk.props, not the placed boxes). Interpolating
// a vector on a triangle recovers its exact radius everywhere on that face.
// Split only runs touching two disks. The bisector keeps both radii equal.
function lawn(tile,row,seen) {
  const {x0,x1,z0,z1,col,patch}=row;
  const rect=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  const hubs=patch.hubs.filter(([x,z])=>Math.max(0,x0-x,x-x1)**2+Math.max(0,z0-z,z-z1)**2<5.6**2);
  const soil=col[0]>col[1],grass=soil?patch.tints.get(Math.floor(z0/6))??patch.lawn:col;
  function emit(p,hub) {
    if(!p.length) return;
    // The full interior uses the original soil colour. On the transition
    // share the adjacent grass tint so the same seasonal multiplier reaches
    // both sides of the old metre-cell boundary.
    const dirt=soil && (!grass || !hub || p.every(([x,z])=>(x-hub[0])**2+(z-hub[1])**2<4.4**2));
    tile(p,dirt?col:grass,dirt?5:3,.04,{hub,seen});
  }
  if(hubs.length<2) return emit(rect,hubs[0]);
  for(const hub of hubs) {
    let p=rect;
    for(const other of hubs) if(other!==hub) {
      const a=hub[0]-other[0],b=hub[1]-other[1];
      p=clip(p,a,b,-.5*(a*(hub[0]+other[0])+b*(hub[1]+other[1])));
    }
    emit(p,hub);
  }
}

// Check the complete accepted mask, not the rectangle boundaries introduced
// by batching or DEM clipping. A fractional code only tags park surfaces.
function rim(seen,x,z) {
  const a=Math.floor(x+1e-7),b=Math.floor(x-1e-7);
  const u=Math.floor(z+1e-7)+.5,v=Math.floor(z-1e-7)+.5;
  return seen.has(a*1000000+u) && seen.has(a*1000000+v) &&
    seen.has(b*1000000+u) && seen.has(b*1000000+v)?0:1;
}

export function parkGround(ctx,grass,plates,canPaint,stats) {
  const rows=[];
  const seen=grassRuns(grass,canPaint,row=>rows.push(row));
  stats.cells=seen.size;
  if(ctx.parkRuns) {
    ctx.parkRuns.length=0;
    for(const {x0,z0,x1,z1,col} of rows) if(col[1]>col[0]) ctx.parkRuns.push({x0,z0,x1,z1});
  }
  return groundPaint(ctx,'park-ground',tile=>{
    for(const row of rows) lawn(tile,row,seen);
    for(const it of plates) {
      const rect=footprint(it);
      if(!canPaint(it.x,it.z,true) || rect.some(([x,z])=>!canPaint(x,z,true))) continue;
      const joint=it.s[1]===.01;
      if(joint) stats.joints++;
      else stats.plates++;
      tile(rect,it.col,1,joint?.05:.04);
    }
  },plates.length?(x,z,kind)=>kind!==1 || canPaint(x,z,true):undefined,bankEdges(ctx,rows,seen));
}

// Emit a convex footprint in the same east/south order as footprint(it).
// Lift is measured above the unmodified local DEM, in metres.
export function groundPaint(ctx,key,emit,allowFace,bank) {
  const faces=[];
  let vertices=0,triangles=0;
  function tile(rect,col,kind,lift,patch) {
    conform(ctx,rect,(p,grid)=>{
      if(p.length<3) return;
      faces.push({p,col,kind,lift,patch,grid});
      vertices+=p.length;
      triangles+=p.length-2;
    });
  }
  emit(tile);
  if(!vertices) return;
  if(bank) {vertices+=2*bank.points.length;triangles+=2*bank.links.length;}
  const part=siteStreams(vertices,triangles),ox=ctx.tx*1000,oz=ctx.tz*1000;
  let base=0,k=0;
  for(const {p,col,kind,lift,patch,grid} of faces) {
    const [[x0,z0],[x1,z1],[x2,z2]]=p;
    const h0=faceHeight(ctx,grid,x0,z0),a=faceHeight(ctx,grid,x1,z1)-h0,b=faceHeight(ctx,grid,x2,z2)-h0;
    const dx=x1-x0,dz=z1-z0,ex=x2-x0,ez=z2-z0;
    const y=dx*ez-dz*ex,nx=dz*b-a*ez,nz=a*ex-dx*b,m=Math.hypot(nx,y,nz);
    if(y<=1e-7) continue;
    for(let j=0;j<p.length;j++) {
      const [x,z]=p[j],i=base+j;
      part.pos.set([x-ox,faceHeight(ctx,grid,x,z)+lift,z-oz],3*i);
      part.norm.set([nx/m,y/m,nz/m],3*i);
      part.col.set(col,3*i);
      if(patch) {
        const {hub,seen}=patch;
        part.uv.set(hub?[x-hub[0],z-hub[1]]:[12,12],2*i);
        part.finish[2*i+1]=(1+rim(seen,x,z))/4096;
      } else part.uv.set([x-ox,z-oz],2*i);
      part.finish[2*i]=kind;
      if(j<2) continue;
      const {pos}=part,u=3*base,v=3*i,w=v-3;
      if((pos[w]-pos[u])*(pos[v+2]-pos[u+2])<=(pos[w+2]-pos[u+2])*(pos[v]-pos[u])) continue;
      // A long stripe can cross a narrow road or building between its
      // corner samples. Check the final triangle after float conversion.
      if(allowFace && !allowFace(ox+(pos[u]+pos[v]+pos[w])/3,
        oz+(pos[u+2]+pos[v+2]+pos[w+2])/3,kind)) continue;
      part.idx[k++]=base;part.idx[k++]=i;part.idx[k++]=i-1;
    }
    base+=p.length;
  }
  if(!k) return;
  if(bank) [base,k]=bankFaces(ctx,part,bank,base,k);
  if(k<part.idx.length) part.idx=part.idx.slice(0,k);
  if(base<vertices) for(const name of ['pos','norm','col','uv','finish'])
    part[name]=part[name].slice(0,base*(name==='uv'||name==='finish'?2:3));
  return {key,part};
}
