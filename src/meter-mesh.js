// Linear RGB for paved road, walkway and dedicated cycle route.
const paving=[null,[.155,.16,.165],[.355,.327,.283],[.32,.117,.085]];
// Optional 50 m patches replace the matching 25 coarse quads.
export function refineMeter(base, fine, ox=base.tx*1000, oz=base.tz*1000, size=100, compact=false) {
  if (!fine?.size) return base;
  const length = base.pos.length + fine.size*2601*3;
  const pos=new Float32Array(length), norm=new Float32Array(length), col=new Float32Array(length);
  const idx=new Uint32Array(base.idx.length + fine.size*14850);
  pos.set(base.pos); col.set(base.col);
  if(base.norm) norm.set(base.norm);
  let n=0,p=base.pos.length;
  const cells = compact ? new Uint8Array(25 * 25) : null;
  for(let j=0;j<size;j++) for(let i=0;i<size;i++){
    const h=fine.get(Math.floor((ox+i*10)/50)*2048+Math.floor((oz+j*10)/50));
    if(!h){
      const q=(j*size+i)*6;
      for(let k=q;k<q+6;k++) idx[n++]=base.idx[k];
      continue;
    }
    if(i%5 || j%5) continue;
    if (compact) n = patchIndices(idx, n, p / 3, h, cells);
    for(let z=0;z<=50;z++) for(let x=0;x<=50;x++){
      const a=p/3,b=a+1,c=a+51,d=c+1,t=z*51+x;
      if(!compact && x<50 && z<50){
        idx[n++]=a;idx[n++]=c;idx[n++]=b;idx[n++]=b;idx[n++]=c;idx[n++]=d;
      }
      pos[p]=ox+i*10+x;pos[p+1]=h[t]/100;pos[p+2]=oz+j*10+z;
      const nx=(h[t-(x>0?1:0)]-h[t+(x<50?1:0)])/(x&&x<50?200:100);
      const nz=(h[t-(z>0?51:0)]-h[t+(z<50?51:0)])/(z&&z<50?200:100);
      const scale=1/Math.sqrt(1+nx*nx+nz*nz);
      norm[p]=nx*scale;norm[p+1]=scale;norm[p+2]=nz*scale;
      const u=Math.min(4,Math.floor(x/10)),v=Math.min(4,Math.floor(z/10)),rx=x/10-u,rz=z/10-v;
      const row=(size+1)*3,q=(j+v)*row+(i+u)*3,C=base.col;
      const tint=h.length>2601 && paving[(h[2601+(t>>3)]>>((t&7)*2))&3];
      for(let k=q;k<q+3;k++){
        const baseColor=(1-rz)*((1-rx)*C[k]+rx*C[k+3])+rz*((1-rx)*C[k+row]+rx*C[k+row+3]);
        col[p++]=tint?baseColor*.14+tint[k-q]*.86:baseColor;
      }
    }
  }
  if((!compact && n!==idx.length) || n>idx.length || p!==length) throw Error("Misaligned terrain patch");
  if(base.bs) base.bs[3]+=15;
  // The upload queue recycles whole buffers only. Shrink our owned allocation
  // instead of leaving a full-resolution copy behind on every tile in flight.
  const indices = n === idx.length ? idx : idx.buffer.transfer
    ? new Uint32Array(idx.buffer.transfer(n * idx.BYTES_PER_ELEMENT))
    : idx.slice(0,n);
  return {...base,pos,norm,col,idx:indices};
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
  return Math.abs(a + b - 2*h[i + 51]) <= 4 && Math.abs(a + c - 2*h[i + 1]) <= 4 &&
    Math.abs(b + c - 2*h[i + 52]) <= 4 && Math.abs(b + d - 2*h[i + 103]) <= 4 &&
    Math.abs(c + d - 2*h[i + 53]) <= 4;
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
