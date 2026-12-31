import { aside, give } from './aside.js';
import { rimLines, surveyEdges } from './meter-seams.js';
import { patchHalf, meterView, colorsToBytes } from './meter-view.js';

// Linear RGB for paved road, walkway and dedicated cycle route.
const paving=[null,[.155,.16,.165],[.355,.327,.283],[.32,.117,.085]];
// Optional 50 m patches replace the matching 25 coarse quads.
// true keeps the survey addressable by row. 'packed' retains the base
// grid and drops unused fine points. Uploads can omit unused base points too.
export function refineMeter(base, fine, ox=base.tx*1000, oz=base.tz*1000, size=100, compact=false, rims, render=false, upload=false) {
  if (!fine?.size && !rims) return base;
  const seams = surveyEdges(base, fine, ox, oz, size, rims);
  if (!fine?.size) {
    if (!seams.vertices) return base;
    // A regular tile can finish after an adjoining bank or lake.
    // Its 101 x 101 grid and the four rims still fit in 16 bits.
    const total = base.pos.length + seams.vertices*3;
    const pos = new Float32Array(total), norm = new Float32Array(total), col = new Float32Array(total);
    const idx = new Uint16Array(base.idx.length + seams.indices);
    pos.set(base.pos); norm.set(base.norm); col.set(base.col); idx.set(base.idx);
    seams.write(pos, norm, col, idx, base.pos.length, base.idx.length);
    if (base.bs) base.bs[3] += 15;
    return {...base,pos,norm,col,idx};
  }
  // Decide which samples survive before allocating the buffers. A patch
  // is a triangulated disk with 200 perimeter edges. Euler gives 2V-202
  // triangles. It replaces 50 coarse triangles, so add 6*(V-126) indices.
  let vertices=0;
  const layouts=compact ? new Map() : null;
  if (compact) {
    const table=new Uint8Array(fine.size*625);
    let offset=0;
    for (const h of fine.values()) {
      const cells=table.subarray(offset,offset+625);
      offset+=625;
      vertices+=layout(h,cells);
      layouts.set(h,cells);
    }
  } else vertices=fine.size*2601;
  // The transfer path can also skip base samples that no triangle
  // uses. Give coarse corners their final offsets before emitting fine
  // patches, avoiding a second pass over a full tile of fine indices.
  let coarse=base.pos.length/3;
  const to=compact && upload ? new Uint32Array(coarse) : null;
  if (to) {
    for (let j=0;j<size;j++) for (let i=0;i<size;i++) {
      if (fine.has(Math.floor((ox+i*10)/50)*2048+Math.floor((oz+j*10)/50))) continue;
      const q=(j*size+i)*6;
      for (let k=q;k<q+6;k++) to[base.idx[k]]=1;
    }
    coarse=0;
    for (let v=0;v<to.length;v++) if (to[v]) to[v]=++coarse;
  }
  const packed=compact && (upload || compact==='packed');
  const length = (coarse + (packed ? vertices : fine.size*2601))*3;
  const total = length + seams.vertices*3;
  const pos=new Float32Array(total), norm=new Float32Array(total), col=new Float32Array(total);
  const idx=new Uint32Array(base.idx.length + 6*(vertices-fine.size*126) + seams.indices);
  let p=0;
  if (!to) {
    pos.set(base.pos); col.set(base.col);
    if(base.norm) norm.set(base.norm);
    p=base.pos.length;
  } else for(let v=0;v<to.length;v++) if (to[v]) {
    for (let k=v*3;k<v*3+3;k++,p++) {
      pos[p]=base.pos[k]; col[p]=base.col[k]; if (base.norm) norm[p]=base.norm[k];
    }
  }
  let n=0,patches=0;
  const row=(size+1)*3, C=base.col;
  const used = packed ? new Uint16Array(2601) : null;
  // Draw both ranges from the same vertices. For a full survey this
  // is only worthwhile in a rendering batch with at least 120k faces.
  // Standalone meshes, game queries and PC exports keep the source layout.
  const fullMeter = !compact && render && fine.size >= 24;
  const meter = (used || fullMeter) && size === 100 ? [] : null;
  for(let j=0;j<size;j++) for(let i=0;i<size;i++){
    const h=fine.get(Math.floor((ox+i*10)/50)*2048+Math.floor((oz+j*10)/50));
    if(!h){
      const q=(j*size+i)*6;
      for(let k=q;k<q+6;k++) idx[n++]=to ? to[base.idx[k]]-1 : base.idx[k];
      continue;
    }
    if(i%5 || j%5) continue;
    patches++;
    const first=n, start=p/3;
    if (compact) n = patchIndices(idx, n, start, layouts.get(h));
    // Mark the actual corners, including seams, paint and split edges.
    // Reuse this map for each patch. Only local offsets fit in 16 bits.
    if (used) {
      used.fill(0);
      for (let k=first;k<n;k++) used[idx[k]-start]=1;
    }
    const x0=ox+i*10,z0=oz+j*10;
    for(let z=0;z<=50;z++){
      const v=Math.min(4,Math.floor(z/10)),rz=z/10-v,line=(j+v)*row+i*3;
      for(let x=0;x<=50;x++){
        const t=z*51+x;
        if (used) {
          if (!used[t]) continue;
          used[t]=p/3-start;
        }
        if(!compact && x<50 && z<50){
          const a=p/3,b=a+1,c=a+51,d=c+1;
          idx[n++]=a;idx[n++]=c;idx[n++]=b;idx[n++]=b;idx[n++]=c;idx[n++]=d;
        }
        pos[p]=x0+x;pos[p+1]=h[t]/100;pos[p+2]=z0+z;
        const nx=(h[t-(x>0?1:0)]-h[t+(x<50?1:0)])/(x&&x<50?200:100);
        const nz=(h[t-(z>0?51:0)]-h[t+(z<50?51:0)])/(z&&z<50?200:100);
        const scale=1/Math.sqrt(1+nx*nx+nz*nz);
        norm[p]=nx*scale;norm[p+1]=scale;norm[p+2]=nz*scale;
        const u=Math.min(4,Math.floor(x/10)),rx=x/10-u,q=line+u*3;
        const tint=h.length>2601 && paving[(h[2601+(t>>3)]>>((t&7)*2))&3];
        for(let k=q;k<q+3;k++){
          const baseColor=(1-rz)*((1-rx)*C[k]+rx*C[k+3])+rz*((1-rx)*C[k+row]+rx*C[k+row+3]);
          col[p++]=tint?baseColor*.14+tint[k-q]*.86:baseColor;
        }
      }
    }
    seams.lineUp(pos, h, start, used);
    if (used) for (let k=first;k<n;k++) idx[k]=start+used[idx[k]-start];
    meter?.push({ first, end:n, base:start, count:p/3-start, h });
  }
  if (patches!==fine.size || n+seams.indices!==idx.length || p!==length) throw Error("Misaligned terrain patch");
  seams.write(pos, norm, col, idx, p, n);
  if(base.bs) base.bs[3]+=15;
  const mesh = {...base,pos,norm,col,idx};
  if (meter) {
    mesh.meter = meter;
    mesh.fullMeter = fullMeter;
  }
  return mesh;
}

// Only one survey at a time in the shared helper. A flight can leave a tile
// behind while the previous one is being built. Check its ticket before
// copying the survey, and leave room for navigation and other local work.
let busy;
export async function drawMeter(base, fine, ox, oz, size, compact, current, rims, render=false) {
  while (busy) await busy;
  if (current && !current()) return null;
  const {lake,...source} = base;
  let finish;
  busy = new Promise(done=>{ finish=done; });
  try {
    const mesh = await aside(import.meta.url,'prepareMeter',[source,fine,ox,oz,size,compact,rimLines(rims),render]);
    if ('lake' in base) mesh.lake=lake;
    return mesh;
  } catch {
    // A helper running across a deployment may not have the new module.
    // No input was transferred. Keep the survey rather than leaving a hole.
    return refineMeter(base,fine,ox,oz,size,compact,rims,render);
  } finally {
    busy=null;
    finish();
  }
}

export async function prepareMeter(base, fine, ox, oz, size, compact, rims, render=false) {
  if (typeof document !== 'undefined') return refineMeter(base,fine,ox,oz,size,compact,rims,render);
  const {runs,packNormals} = await import('./tile-ready.js');
  const mesh = refineMeter(base,fine,ox,oz,size,compact,rims,render,true);
  const extra = [];
  if (mesh.meter?.length) {
    // Do this before the transfer so no height samples travel back to the page.
    // The short idx view is safe to use if the shared page cannot admit this tile.
    const rgb = new Uint8Array(mesh.col.length);
    if (colorsToBytes(rgb,mesh.col,0,rgb.length)) {
      mesh.surveyRGB = rgb;
      extra.push(rgb);
    }
    if (mesh.surveyRGB || !mesh.fullMeter) {
      const { cut, bands } = meterView(mesh,false,!!mesh.surveyRGB).next().value;
      mesh.cut = cut;
      mesh.bands = bands;
      extra.push(bands.far,bands.away);
    } else mesh.meter = null;
  }
  if (!mesh.cut) {
    [mesh.idx,mesh.cut] = runs(mesh.pos,mesh.idx,true,false).next().value;
  }
  mesh.packed = packNormals(mesh.norm,false).next().value;
  return give(mesh,[mesh.pos,mesh.col,mesh.norm,mesh.idx,mesh.cut,mesh.packed,...extra].map(a=>a.buffer));
}

// Low mobile detail only. Distances on this grid are metres, heights
// centimetres. Collision and the normals of all surviving samples still
// come from the full survey. Edges are shared, even across patch seams.
const WEST=1, NORTH=2, SOUTH=4, EAST=8, CENTRE=16, ALL=31, LARGE=32, SKIP=64;
const paint=(h,i)=>h.length>2601 ? (h[2601+(i>>3)]>>((i&7)*2))&3 : 0;

// The heights on a line may agree but a bank just beyond it can change
// the light abruptly. Check the change in slope across the three samples
// on this edge (d across, s along). 8 cm/m is a visual estimate.
function sharp(h,i,d,s) {
  return Math.abs(h[i-d]+h[i+d]-2*h[i])>8 ||
    Math.abs(h[i+s-d]+h[i+s+d]-2*h[i+s])>8 ||
    Math.abs(h[i+2*s-d]+h[i+2*s+d]-2*h[i+2*s])>8;
}

// A 2 m square has two planar faces. Check all five omitted samples against
// those planes in centimetres, including the shared diagonal. Never blur paint.
function smooth(h, i) {
  if (h.length > 2601) {
    const code = paint(h,i);
    for (let z = i; z <= i + 102; z += 51) for (let t = z; t <= z + 2; t++)
      if (paint(h,t) !== code) return false;
  }
  const a = h[i], b = h[i + 102], c = h[i + 2], d = h[i + 104];
  const left = h[i + 51], top = h[i + 1], mid = h[i + 52], right = h[i + 53], bottom = h[i + 103];
  return Math.abs(a + b - 2*left) <= 4 && Math.abs(a + c - 2*top) <= 4 &&
    Math.abs(b + c - 2*mid) <= 4 && Math.abs(b + d - 2*bottom) <= 4 &&
    Math.abs(c + d - 2*right) <= 4 &&
    // At a split edge, a midpoint joins the opposite corner. Check
    // where that segment crosses the original metre grid as well.
    Math.abs(left + c - top - mid) <= 4 && Math.abs(top + b - left - mid) <= 4 &&
    Math.abs(right + b - bottom - mid) <= 4 && Math.abs(bottom + c - right - mid) <= 4;
}

// A detailed cell keeps its centre. On either half we can still omit
// the midpoint of a straight leg. Check the same height limit (2 cm)
// and both components of the normal's slope (2 cm/m). A slope uses
// two samples and the interpolation averages two slopes, hence 8.
function straight(h,a,b,m) {
  const u=m-a, v=Math.abs(u)===1 ? 51 : 1;
  return Math.abs(h[a]+h[b]-2*h[m])<=4 &&
    Math.abs(h[a-u]-h[b+u]-2*(h[a]-h[b]))<=8 &&
    Math.abs(h[a-v]-h[a+v]+h[b-v]-h[b+v]-2*(h[m-v]-h[m+v]))<=8;
}
function bend(h,a,l,t,m,u) {
  return Math.abs(h[a-u]-h[a+u]+h[m-u]-h[m+u]-h[l-u]+h[l+u]-h[t-u]+h[t+u])>8;
}
// The new line from corner a to centre m crosses the old diagonal
// between the two leg midpoints l and t. Preserve paint on both.
function legs(h,a,b,c,m,l,t) {
  const q=paint(h,a);
  if (q!==paint(h,m) || q!==paint(h,l) || q!==paint(h,t) ||
      Math.abs(h[a]+h[m]-h[l]-h[t])>4 || bend(h,a,l,t,m,1) || bend(h,a,l,t,m,51)) return 3;
  return (q!==paint(h,b) || !straight(h,a,b,l) ? 1 : 0) |
         (q!==paint(h,c) || !straight(h,a,c,t) ? 2 : 0);
}
function detail(h,i) {
  // The perimeter normals have only a one-sided difference.
  if (i<2*51 || i>=48*51 || i%51===0 || i%51===48) return ALL;
  return CENTRE | legs(h,i,i+102,i+2,i+52,i+51,i+1) |
    (legs(h,i+104,i+102,i+2,i+52,i+103,i+53)<<2);
}

// Four smooth cells share one surface code. Compare every metre sample
// with the two 4 m planes. The original diagonal follows the same grid.
// A neighbour may keep an edge midpoint. Reserve its largest possible
// deviation too, so both errors together fit in 2 cm (8 quarter cm).
function level(h,i) {
  const a=h[i], b=h[i+204], c=h[i+4], d=h[i+208];
  const split=Math.max(Math.abs(a+b-2*h[i+102]),Math.abs(a+c-2*h[i+2]),
                       Math.abs(d+b-2*h[i+206]),Math.abs(d+c-2*h[i+106]));
  if (split>2) return false;
  const limit=8-2*split;
  for (let z=0;z<=4;z++) for (let x=0;x<=4;x++) {
    const p=x+z<=4 ? a*(4-x-z)+b*z+c*x : d*(x+z-4)+b*(4-x)+c*(4-z);
    if (Math.abs(p-4*h[i+z*51+x])>limit) return false;
  }
  return true;
}

function layout(h,cells) {
  // Check each interior edge once for the two cells it joins.
  for (let z=0,k=0;z<25;z++) for (let x=0;x<25;x++,k++) {
    const i=z*102+x*2;
    if (x && sharp(h,i,1,51)) cells[k]=cells[k-1]=ALL;
    if (z && sharp(h,i,51,1)) cells[k]=cells[k-25]=ALL;
  }
  // Start with all 2 m corners and the 100 extra perimeter samples.
  // Count a shared midpoint just once, in the cell to its east or south.
  let vertices=26*26+100;
  for (let z=0,k=0;z<25;z++) for (let x=0;x<25;x++,k++) {
    const i=z*102+x*2;
    const t=cells[k] || !smooth(h,i) ? detail(h,i) : 0;
    cells[k]=t;
    if (t&CENTRE) vertices++;
    if (x && (t&WEST || cells[k-1]&EAST)) vertices++;
    if (z && (t&NORTH || cells[k-25]&SOUTH)) vertices++;
  }
  // Never span a requested metre midpoint or the outermost cells.
  for (let z=1;z<23;z+=2) for (let x=1;x<23;x+=2) {
    const k=25*z+x;
    if (cells[k] || cells[k+1] || cells[k+25] || cells[k+26] ||
        (cells[k-25]|cells[k-24])&SOUTH || (cells[k+50]|cells[k+51])&NORTH ||
        (cells[k-1]|cells[k+24])&EAST || (cells[k+2]|cells[k+27])&WEST ||
        !level(h,z*102+x*2)) continue;
    vertices--; // old centre and any 2 m midpoints shared with other large cells
    if (x>1 && cells[k-2]===LARGE) vertices--;
    if (z>1 && cells[k-50]===LARGE) vertices--;
    cells[k]=LARGE;
    cells[k+1]=cells[k+25]=cells[k+26]=SKIP;
  }
  return vertices;
}

function patchIndices(idx,n,start,cells) {
  function tri(a,b,c) { idx[n++] = a; idx[n++] = b; idx[n++] = c; }
  const half=patchHalf(tri);
  for (let z=0;z<25;z++) for (let x=0;x<25;x++) {
    const k=z*25+x, a=start+z*102+x*2, t=cells[k];
    if (t===SKIP) continue;
    if (t===LARGE) {
      half(a,a+204,a+4,x===1 || cells[k-2]!==LARGE,z===1 || cells[k-50]!==LARGE);
      half(a+208,a+4,a+204,x===21 || cells[k+2]!==LARGE,z===21 || cells[k+50]!==LARGE);
      continue;
    }
    half(a,a+102,a+2,x===0 || t&WEST || cells[k-1]&EAST,z===0 || t&NORTH || cells[k-25]&SOUTH,t&CENTRE);
    half(a+104,a+2,a+102,x===24 || t&EAST || cells[k+1]&WEST,z===24 || t&SOUTH || cells[k+25]&NORTH,t&CENTRE);
  }
  return n;
}
