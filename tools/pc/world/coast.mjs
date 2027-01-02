// Regional water is part of the game's existing ground mesh. Reuse the
// terrain halo, measured land cover and the open sea bit, without adding
// a water plane across a harbour, a hill or a lake with its own geometry.
import { inflateRawSync } from 'node:zlib';
import { LC, LN, N, M, CELL, readLand, seaMap, seaTone, shoreline } from '../../../public/nature/sea.js';
import { existsSync, readFileSync, observe } from './build-inputs.mjs';

const cells=LC/LN;

// Render the same near sea field the game computes around the camera.
// Retain only the patch represented by this tile (or the inspection ring).
// The source KWR, shoreline, river geometry and altitude stay untouched.
export function oceanPatch(tx,tz,ring,grids,land,origin) {
  const cx=tx*1000+500,cz=tz*1000+500;
  function cover(x,z) {
    const g=grids.get(Math.floor(x/1000)+','+Math.floor(z/1000));
    if (!g) return -1;
    const i=Math.round((x-g.x0)/g.cell),j=Math.round((z-g.z0)/g.cell);
    return (i>=0 && j>=0 && i<g.n && j<g.n) ? g.cover[i+j*g.n] : -1;
  }
  const writer=seaMap(cx,cz,cover,land);
  let it;
  do { it=writer.next(); } while (!it.done);
  if (!it.value) return;
  const {data,box,wide}=it.value;
  const {bed,wave,milk,deep,fade}=seaTone(origin.lat-cz/origin.kz,origin.lon+cx/origin.kx);
  const side=(ring?3000:1000)/CELL+1,start=(side-1)/2;
  if (CELL!==10 || side>N) throw Error('Unexpected source sea resolution');
  const pixels=Buffer.alloc(4*side*side);
  const far=(x,z)=>data[4*(N*(N+z)+x)]*10;
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
    const x=cx+(i-start)*CELL,z=cz+(j-start)*CELL;
    const q=4*((x-box[0])*box[2]+N*(z-box[1])*box[2]),p=4*(i+side*j);
    // Preserve the half-metre coast map. In the last 43.5 m of its
    // range, blend the wide map and quantise logarithmically offshore.
    const d=data[q]*.5-24;
    if (d<=60) pixels[p]=data[q];
    else {
      const a=(x-wide[0])*wide[2],b=(z-wide[1])*wide[2],u=Math.floor(a),v=Math.floor(b);
      if (u<0 || v<0 || u+1>=M || v+1>=M) throw Error('Sea sample outside wide map');
      const lo=far(u,v)*(u+1-a)+far(u+1,v)*(a-u);
      const hi=far(u,v+1)*(u+1-a)+far(u+1,v+1)*(a-u);
      const s=Math.min(1,(d-60)/40);
      const depth=d+Math.max(0,lo*(v+1-b)+hi*(b-v)-d)*s*s*(3-2*s);
      pixels[p]=Math.min(255,168+Math.round(16*Math.log2(1+(depth-60)/60)));
    }
    pixels[p+1]=data[q+1]; // surge, including sheltered inlets
    pixels[p+2]=data[q+2]; // share of sand on the adjacent coast
    pixels[p+3]=data[q+3]; // source sea bit, kept separate from inland water
  }
  return {side,deep,fade,bed:[bed,wave,milk],pixels:pixels.toString('base64')};
}
export function coastReader(atlas,macroCover) {
  const listed=new Set(),cache=new Map();
  for (let i=0;i<atlas.lcTiles?.length;i+=2)
    listed.add(atlas.lcTiles[i]+'_'+atlas.lcTiles[i+1]);
  let last,field;
  return (x,z)=>{
    const gx=Math.floor(x/LC),gz=Math.floor(z/LC),key=gx*4096+gz;
    if (last!==key) {
      last=key;
      const stem=gx+'_'+gz;
      field=null;
      if (listed.has(stem)) {
        const file=new URL('../../../public/korea/lc_'+stem+'.bin',import.meta.url);
        observe(file);
        if (!cache.has(key)) {
          if (cache.size>=12) cache.delete(cache.keys().next().value);
          const raw=existsSync(file)?inflateRawSync(readFileSync(file),{maxOutputLength:8+LN*LN*2}):null;
          cache.set(key,raw && raw.length>=8+LN*LN ? readLand(raw) : null);
        }
        field=cache.get(key);
      }
    }
    if (!field) return macroCover?.(x,z)===3 ? 1 : -1;
    return field[Math.floor((z-gz*LC)/cells)*LN+Math.floor((x-gx*LC)/cells)];
  };
}

// The game's 40 m mask can miss the edge of a wharf. Do not propagate
// the sea classification into explicit inland water.
function openSea(land,x,z) {
  const kind=land(x,z);
  return kind===1 || (kind<0 && (land(x-50,z)===1 || land(x+50,z)===1 ||
    land(x,z-50)===1 || land(x,z+50)===1));
}

// Keep the game's signed distance in cells. The two-cell halo bounds
// what independently generated tiles with the same cover can agree on.
export function coastField({cover,cell,n,halo,heights}) {
  if (!cover?.includes(3) || !(cell>0 && halo>=1 && n>2*halo)) return;
  const wet=Uint8Array.from(cover,c=>c===3?1:0);
  const steps=shoreline(wet,n);
  let step;
  do { step=steps.next(); } while (!step.done);
  return {dist:step.value.dist,heights,cell,n,halo};
}

// UV1.x is signed metres to the drawn shore. UV1.y is estimated sea
// turbidity (1 + milk), with zero reserved for fresh water and dry land.
function sample(out,k,tile,field,i,j,land,origin) {
  const {dist,heights,cell,n,halo}=field;
  const q=(j+halo)*n+i+halo,limit=halo-.5;
  const d=Math.max(-limit,Math.min(limit,dist[q]));
  out[2*k]=d*cell;
  const x=tile.pos[3*k],z=tile.pos[3*k+2];
  // On the rim both consumers read the same raw height, even if their
  // independently fitted terrain meshes differ at a harbour or sea wall.
  const y=heights && (!i || !j) ? heights[q] : tile.pos[3*k+1];
  out[2*k+1]=d>=-1 && y<=4 && openSea(land,x,z)
    ? 1+seaTone(origin.lat-z/origin.kz,origin.lon+x/origin.kx).milk : 0;
}

export function coastChannels(tile,grid,land,origin) {
  const field=grid?.cover ? coastField(grid) : grid;
  if (!field) return;
  const side=field.n-2*field.halo;
  if (side*side*3!==tile.pos.length) return;
  const out=new Float32Array(side*side*2);
  for (let j=0,k=0;j<side;j++) for (let i=0;i<side;i++,k++)
    sample(out,k,tile,field,i,j,land,origin);
  return out;
}

export async function sharedCoast(tile,field,land,origin,neighbour) {
  const out=coastChannels(tile,field,land,origin);
  if (!out) return;
  const {n,halo,cell}=field,side=n-2*halo;
  // Regional grading and vector masks can disagree even inside the
  // shared halo. Use the same owner as floor(world / tile size). The
  // last corner belongs to the diagonal, independent of arrival order.
  // Read raw sources only, never call mesh() recursively. Skip edges
  // where neither drawn water nor the 40 m sea bit reaches the rim.
  async function rim(dx,dz) {
    const last=side-1,count=dx && dz ? 1 : last;
    const start=(dz*side+dx)*last,stride=dx?side:1;
    let a=0;
    for (;a<count;a++) {
      const k=start+a*stride;
      if (out[2*k]>(.5-halo)*cell ||
          openSea(land,tile.pos[3*k],tile.pos[3*k+2])) break;
    }
    if (a===count) return;
    const owner=await neighbour(dx,dz);
    // An entirely dry owner omits UV1. Preserve the negative distance
    // on this side so interpolation cannot turn a dry edge into surf.
    if (owner===null) {
      for (let t=0;t<count;t++) {
        const k=start+t*stride;
        out[2*k]=(.5-halo)*cell;
        out[2*k+1]=0;
      }
      return;
    }
    if (!owner || owner.n!==n || owner.halo!==halo || owner.cell!==cell) return;
    for (let t=0;t<count;t++)
      sample(out,start+t*stride,tile,owner,dx?0:t,dz?0:t,land,origin);
  }
  await Promise.all([rim(1,0),rim(0,1),rim(1,1)]);
  return out;
}
