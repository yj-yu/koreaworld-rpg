import { aside, give } from './aside.js';

// Linear RGB for paved road, walkway and dedicated cycle route.
const paving=[null,[.155,.16,.165],[.355,.327,.283],[.32,.117,.085]];
// Optional 50 m patches replace the matching 25 coarse quads.
// true keeps the survey addressable by row. 'packed' retains the base
// grid and drops unused fine points. Uploads can omit unused base points too.
export function refineMeter(base, fine, ox=base.tx*1000, oz=base.tz*1000, size=100, compact=false, upload=false) {
  if (!fine?.size) return base;
  const idx=new Uint32Array(base.idx.length + fine.size*14850);
  const cells=compact ? new Uint8Array(25*25) : null;
  const coarse=base.pos.length/3, patches=[];
  const used=compact && (upload || compact==='packed') ? new Uint16Array(2601) : null;
  // Keep one bit per sample until we know the exact lengths of the
  // position, colour and normal arrays. Reuse the local offsets on each patch.
  const marks=used && new Uint8Array(fine.size*326);
  let n=0, count=coarse;
  for(let j=0;j<size;j++) for(let i=0;i<size;i++){
    const h=fine.get(Math.floor((ox+i*10)/50)*2048+Math.floor((oz+j*10)/50));
    if(!h){
      const q=(j*size+i)*6;
      for(let k=q;k<q+6;k++) idx[n++]=base.idx[k];
      continue;
    }
    if(i%5 || j%5) continue;
    const first=n, start=count, off=patches.length*326;
    patches.push({h,i,j,off});
    if (compact) n=patchIndices(idx,n,start,h,cells);
    else for (let z=0;z<50;z++) for (let a=start+z*51,end=a+50;a<end;a++) {
      idx[n++]=a;idx[n++]=a+51;idx[n++]=a+1;idx[n++]=a+1;idx[n++]=a+51;idx[n++]=a+52;
    }
    if (!used) { count+=2601; continue; }
    for (let k=first;k<n;k++) {
      const t=idx[k]-start;
      marks[off+(t>>3)]|=1<<(t&7);
    }
    for (let t=0;t<2601;t++) if (marks[off+(t>>3)] & (1<<(t&7))) used[t]=count++-start;
    for (let k=first;k<n;k++) idx[k]=start+used[idx[k]-start];
  }
  if (patches.length!==fine.size || (!compact && n!==idx.length) || n>idx.length) throw Error("Misaligned terrain patch");
  let to;
  if (compact && upload) {
    // Only coarse references need a global map. Moving their end shifts
    // the whole fine span by one constant, regardless of its vertex count.
    to=new Uint32Array(coarse);
    for (let k=0;k<n;k++) if (idx[k]<coarse) to[idx[k]]=1;
    let kept=0;
    for (let v=0;v<coarse;v++) if (to[v]) to[v]=++kept;
    const skip=coarse-kept;
    count-=skip;
    for (let k=0;k<n;k++) idx[k]=idx[k]<coarse ? to[idx[k]]-1 : idx[k]-skip;
  }
  const length=count*3, pos=new Float32Array(length), norm=new Float32Array(length), col=new Float32Array(length);
  let p=0;
  if (!to) {
    pos.set(base.pos); col.set(base.col);
    if(base.norm) norm.set(base.norm);
    p=base.pos.length;
  } else for(let v=0;v<coarse;v++) if (to[v]) {
    for (let k=v*3;k<v*3+3;k++,p++) {
      pos[p]=base.pos[k]; col[p]=base.col[k]; if (base.norm) norm[p]=base.norm[k];
    }
  }
  const row=(size+1)*3,C=base.col;
  for(const {h,i,j,off} of patches) {
    const x0=ox+i*10,z0=oz+j*10;
    for(let z=0;z<=50;z++){
      const v=Math.min(4,Math.floor(z/10)),rz=z/10-v,line=(j+v)*row+i*3;
      for(let x=0;x<=50;x++){
        const t=z*51+x;
        if (marks && !(marks[off+(t>>3)] & (1<<(t&7)))) continue;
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
  }
  if(p!==length) throw Error("Misaligned terrain vertices");
  if(base.bs) base.bs[3]+=15;
  // The upload queue recycles whole buffers only. Shrink our owned allocation
  // instead of leaving a full-resolution copy behind on every tile in flight.
  return {...base,pos,norm,col,idx:trim(idx,n)};
}

function trim(a,n) {
  if (n === a.length) return a;
  return a.buffer.transfer ? new Uint32Array(a.buffer.transfer(n*a.BYTES_PER_ELEMENT)) : a.slice(0,n);
}

// Only one survey at a time in the shared helper. A flight can leave a tile
// behind while the previous one is being built. Check its ticket before
// copying the survey, and leave room for navigation and other local work.
let busy;
export async function drawMeter(base, fine, ox, oz, size, compact, current) {
  while (busy) await busy;
  if (current && !current()) return null;
  const {lake,...source} = base;
  let finish;
  busy = new Promise(done=>{ finish=done; });
  try {
    const mesh = await aside(import.meta.url,'prepareMeter',[source,fine,ox,oz,size,compact]);
    if ('lake' in base) mesh.lake=lake;
    return mesh;
  } catch {
    // A helper running across a deployment may not have the new module.
    // No input was transferred. Keep the survey rather than leaving a hole.
    return refineMeter(base,fine,ox,oz,size,compact);
  } finally {
    busy=null;
    finish();
  }
}

export async function prepareMeter(base, fine, ox, oz, size, compact) {
  if (typeof document !== 'undefined') return refineMeter(base,fine,ox,oz,size,compact);
  const {runs,packNormals} = await import('./tile-ready.js');
  const mesh = refineMeter(base,fine,ox,oz,size,compact,true);
  [mesh.idx,mesh.cut] = runs(mesh.pos,mesh.idx,true,false).next().value;
  mesh.packed = packNormals(mesh.norm,false).next().value;
  return give(mesh,[mesh.pos,mesh.col,mesh.norm,mesh.idx,mesh.cut,mesh.packed].map(a=>a.buffer));
}

// Low mobile detail only. Keep the metre samples, normals and collision surface.
// A 2 m square has two planar faces. Check all five omitted samples against
// those planes in centimetres, including the shared diagonal. Never blur paint.
function smooth(h, i) {
  if (h.length > 2601) {
    const code = (h[2601 + (i >> 3)] >> ((i & 7) * 2)) & 3;
    for (let z = i; z <= i + 102; z += 51) for (let t = z; t <= z + 2; t++)
      if (((h[2601 + (t >> 3)] >> ((t & 7) * 2)) & 3) !== code) return false;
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

function patchIndices(idx, n, start, h, cells) {
  for (let z = 0; z < 25; z++) for (let x = 0; x < 25; x++)
    cells[z*25 + x] = smooth(h, z*102 + x*2);
  function tri(a,b,c) { idx[n++] = a; idx[n++] = b; idx[n++] = c; }
  // Split the two outside legs wherever the adjacent square still draws
  // metre edges. Patch boundaries always retain all 51 original vertices.
  function half(a, b, c, splitB, splitC) {
    const m = (a+b)/2, q = (a+c)/2;
    if (splitB) tri(m,b,c);
    if (splitC) tri(q,splitB ? m : b,c);
    tri(a,splitB ? m : b,splitC ? q : c);
  }
  for (let z = 0; z < 25; z++) for (let x = 0; x < 25; x++) {
    const k = z*25 + x, a = start + z*102 + x*2;
    if (!cells[k]) {
      for (let i = a; i <= a+51; i += 51) {
        tri(i,i+51,i+1); tri(i+1,i+51,i+52);
        tri(i+1,i+52,i+2); tri(i+2,i+52,i+53);
      }
    } else {
      half(a,a+102,a+2, x === 0 || !cells[k-1], z === 0 || !cells[k-25]);
      half(a+104,a+2,a+102, x === 24 || !cells[k+1], z === 24 || !cells[k+25]);
    }
  }
  return n;
}
