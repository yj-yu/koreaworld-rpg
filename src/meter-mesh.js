// Linear RGB for paved road, walkway and dedicated cycle route.
const paving=[null,[.155,.16,.165],[.355,.327,.283],[.32,.117,.085]];
// Uploads recycle whole buffers. Release the unused tail, including on
// browsers without ArrayBuffer.transfer.
function trim(a, n) {
  if (a.length === n) return a;
  return a.buffer.transfer ? new a.constructor(a.buffer.transfer(n*a.BYTES_PER_ELEMENT)) : a.slice(0,n);
}
// Optional 50 m patches replace the matching 25 coarse quads.
// true keeps all samples addressable by row. 'packed' is for rendering only.
export function refineMeter(base, fine, ox=base.tx*1000, oz=base.tz*1000, size=100, compact=false) {
  if (!fine?.size) return base;
  const length = base.pos.length + fine.size*2601*3;
  const pos=new Float32Array(length), norm=new Float32Array(length), col=new Float32Array(length);
  const idx=new Uint32Array(base.idx.length + fine.size*14850);
  pos.set(base.pos); col.set(base.col);
  if(base.norm) norm.set(base.norm);
  let n=0,p=base.pos.length,patches=0;
  const row=(size+1)*3, C=base.col;
  const cells = compact ? new Uint8Array(25 * 25) : null;
  const used = compact === 'packed' ? new Uint16Array(2601) : null;
  for(let j=0;j<size;j++) for(let i=0;i<size;i++){
    const h=fine.get(Math.floor((ox+i*10)/50)*2048+Math.floor((oz+j*10)/50));
    if(!h){
      const q=(j*size+i)*6;
      for(let k=q;k<q+6;k++) idx[n++]=base.idx[k];
      continue;
    }
    if(i%5 || j%5) continue;
    patches++;
    const first=n, start=p/3;
    if (compact) n = patchIndices(idx, n, start, h, cells);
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
    if (used) for (let k=first;k<n;k++) idx[k]=start+used[idx[k]-start];
  }
  if (patches!==fine.size || n>idx.length || p>length ||
      (!compact && n!==idx.length) || (!used && p!==length)) throw Error("Misaligned terrain patch");
  if(base.bs) base.bs[3]+=15;
  return {...base,pos:trim(pos,p),norm:trim(norm,p),col:trim(col,p),idx:trim(idx,n)};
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
