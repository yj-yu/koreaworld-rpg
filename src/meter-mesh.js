// Linear RGB for paved road, walkway and dedicated cycle route.
const paving=[null,[.155,.16,.165],[.355,.327,.283],[.32,.117,.085]];
// Optional 50 m patches replace the matching 25 coarse quads.
export function refineMeter(base, fine, ox=base.tx*1000, oz=base.tz*1000, size=100) {
  if (!fine?.size) return base;
  const length = base.pos.length + fine.size*2601*3;
  const pos=new Float32Array(length), norm=new Float32Array(length), col=new Float32Array(length);
  const idx=new Uint32Array(base.idx.length + fine.size*14850);
  pos.set(base.pos); col.set(base.col);
  if(base.norm) norm.set(base.norm);
  let n=0,p=base.pos.length;
  for(let j=0;j<size;j++) for(let i=0;i<size;i++){
    const h=fine.get(Math.floor((ox+i*10)/50)*2048+Math.floor((oz+j*10)/50));
    if(!h){
      const q=(j*size+i)*6;
      for(let k=q;k<q+6;k++) idx[n++]=base.idx[k];
      continue;
    }
    if(i%5 || j%5) continue;
    for(let z=0;z<=50;z++) for(let x=0;x<=50;x++){
      const a=p/3,b=a+1,c=a+51,d=c+1,t=z*51+x;
      if(x<50 && z<50){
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
  if(n!==idx.length || p!==length) throw Error("Misaligned terrain patch");
  if(base.bs) base.bs[3]+=15;
  return {...base,pos,norm,col,idx};
}
