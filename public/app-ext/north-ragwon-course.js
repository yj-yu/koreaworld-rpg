// A small index of walking surfaces. Interpolate the same two
// triangles as the paving so feet follow the curved edge at each end.
const {floor,min,max}=Math;
const key=(i,j)=>i*128+j;

export function course(){
  const tiles=new Map();
  function lift(x,y,z,dx,dz,h,ex,ez,k){
    const d=dx*ez-ex*dz;
    if(Math.abs(d)<1e-7)return;
    const tri={x,y,z,r:ez/d,s:-ex/d,t:-dz/d,u:dx/d,h,k};
    const i0=floor(min(x,x+dx,x+ex)/4),i1=floor(max(x,x+dx,x+ex)/4);
    const j0=floor(min(z,z+dz,z+ez)/4),j1=floor(max(z,z+dz,z+ez)/4);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      const q=key(i,j);
      let row=tiles.get(q);
      if(!row)tiles.set(q,row=[]);
      row.push(tri);
    }
  }
  function join(a,b,c){
    lift(a[0],a[1],a[2],b[0]-a[0],b[2]-a[2],b[1]-a[1],c[0]-a[0],c[2]-a[2],c[1]-a[1]);
  }
  function top(a,b,c,d){
    join(a,b,c);if(d)join(a,c,d);
  }
  function slab(x,z,w,d,y){
    const a=x-w/2,b=x+w/2,p=z-d/2,q=z+d/2;
    top([a,y,p],[a,y,q],[b,y,q],[b,y,p]);
  }
  function walk(x,z){
    const row=tiles.get(key(floor(x/4),floor(z/4)));
    if(!row)return;
    let y;
    for(let i=0;i<row.length;i++){
      const a=row[i],p=x-a.x,q=z-a.z,v=p*a.r+q*a.s,w=p*a.t+q*a.u;
      if(v<-.00001||w<-.00001||v+w>1.00001)continue;
      const h=a.y+v*a.h+w*a.k;
      if(!(y>=h))y=h;
    }
    return y;
  }
  return {top,slab,walk};
}
