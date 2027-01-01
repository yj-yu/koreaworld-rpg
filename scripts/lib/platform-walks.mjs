// Seoul keeps one point per single or split crossing. Include a halo so
// a neighbouring tile's crossing can protect a side street or platform.
const {abs,hypot,floor,round}=Math;
export function registeredWalks(registry) {
  const cells=new Map();
  for(const [x,z,kind] of registry) {
    for(let tx=floor((x-84)/500);tx<=floor((x+84)/500);tx++)
      for(let tz=floor((z-84)/500);tz<=floor((z+84)/500);tz++) {
        const key=tx+','+tz;
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push([x,z,kind]);
      }
  }
  return cells;
}
// Associate an A4 platform end only when split crossings reach it from
// both sides, each with two independent B3 bands at the registered point.
export async function platformWalks(registry,lookup) {
  const out={};
  for(const [key,city] of registeredWalks(registry)) {
    if(city.filter(([,,kind])=>/^이단/.test(kind)).length<2)continue;
    const [tx,tz]=key.split(',').map(Number);
    const hd=await lookup({tx,tz});
    for(const {profile:p} of hd?.survey?.platforms||[])for(const end of [0,p.length-1]) {
      const [x,z]=p[end];
      if(floor(x/500)!==tx || floor(z/500)!==tz)continue;
      const [X,Z]=p[p.length-1-end],l=hypot(X-x,Z-z),u=(X-x)/l,v=(Z-z)/l;
      if(!(l>=10))continue;
      const near=[],pairs=[];
      for(const row of city) {
        const [a,b,kind]=row,t=(a-x)*u+(b-z)*v,s=(b-z)*u-(a-x)*v;
        if(t< -38 || t>73 || abs(s)>31)continue;
        near.push(row);
        if(!/^이단/.test(kind) || t<0 || t>14 || abs(s)>17)continue;
        const bands=hd.crossings.filter(([q,r,U,V])=>hypot(a-q,b-r)<=5 && abs(U*u+V*v)>.95);
        if(bands.length!==2)continue;
        const [[q,r,U,V,w,h],[Q,R,A,B,W,H]]=bands;
        const gap=abs((Q-q)*U+(R-r)*V);
        if(abs(A*U+B*V)<.985 || abs(gap-h-H)>1.3 || abs((Q-q)*V-(R-r)*U)>1.7 ||
            abs(w-W)>1.55 || abs(t-((q+Q-2*x)*u+(r+R-2*z)*v)*.5)>2.7)continue;
        pairs.push({row,t,s,points:[q,r,Q,R]});
      }
      const left=pairs.filter(b=>b.s<0).sort((a,b)=>b.s-a.s)[0];
      const right=pairs.filter(b=>b.s>0).sort((a,b)=>a.s-b.s)[0];
      if(!left || !right || abs(left.t-right.t)>3.5 || right.s-left.s<7)continue;
      const id=round(x)+','+round(z);
      const keep=near.filter(r=>r!==left.row && r!==right.row).flatMap(([x,z])=>[round(x),round(z)]);
      // Another signed crossing may belong to the nearby side street.
      // Retain its position even when it is absent from the B3 pack.
      out[id]=[...left.points,...right.points,...keep];
    }
  }
  return out;
}

// Keep a short side-street crossing out of the adjacent through lanes.
// Test its outside corners and centre against the pavement on both
// carriageways. Unmarked service roads also pass beneath the sidewalk.
export function accessClearance(ch,x,z,service=false) {
  const distance=(a,b,x,z,X,Z)=>{
    const p=X-x,q=Z-z,l=p*p+q*q,t=l?Math.min(1,Math.max(0,((a-x)*p+(b-z)*q)/l)):0;
    return hypot(a-x-t*p,b-z-t*q);
  };
  const nearby=[];
  for(const {pts:p,c,flags:f,w:width} of ch.roads) {
    if(c>3 || !c || width<7 || f&1)continue;
    for(let i=0;i<p.length-2;i+=2) {
      const a=p.slice(i,i+4);
      if(distance(x,z,...a)<width/2+14)nearby.push([...a,width/2+(service?3.2:.3)]);
    }
  }
  return (x,z,u,v,w,h)=>[-h,0,h].every(d=>[-w,0,w].every(s=>nearby.every(([a,b,A,B,q])=>
    distance(x+u*d+s*v,z+v*d-s*u,a,b,A,B)>q)));
}
export function accessOffset(ch,x,z,u,v,w,h,service) {
  const clear=accessClearance(ch,x,z,service);
  for(let i=0;i<=50;i++)for(const t of [i*.1,-i*.1])
    if(clear(x+u*t,z+v*t,u,v,w,h))return t;
}
