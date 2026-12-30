// Footpaths on the Han River banks.
//
// Roads are laid on the stored terrain. The page then lowers the banks to a smooth waterline (dryHanBank in src/streamer.js), so
// paths beside the river were left up to several metres in the air. Expressways have to keep the stored height, they run on the
// levee. Paths follow the ground that is drawn. `low` holds the drawn heights and ground classes of the lowered tiles.
//
// A path that ends on something that keeps its height, a footbridge or a road on the levee, still has to reach it. Its rows climb
// there from the drawn ground at the slope GRADE, carried on across joints between paths. The climb is an estimate, not a survey.
const {min,max,abs,floor,sqrt}=Math;
const DROP=.3, GRADE=.2, SHORE=3.9; // the water stands at 3.55 m, a path crossing a soaked corner stays just above it
const CELL=6, cellAt=(x,z)=>floor(x/CELL)*65536+floor(z/CELL);

function surface(low,flip,ground,gap,detailed) {
  const by=new Map(low.map(t=>[t.tx*65536+t.tz,t]));
  return (x,z)=>{
    const t=by.get(floor(x/1000)*65536+floor(z/1000)), old=ground(x,z);
    if(!t || detailed?.(x,z) || gap?.(x,z)>0)return old; // lakes and streams already raised the ground here
    const X=(x-t.x0)/t.cell,Z=(z-t.z0)/t.cell,i=floor(X),j=floor(Z),n=t.n,q=j*n+i,u=X-i,v=Z-j,H=t.heights;
    const a=H[q],e=H[q+1],c=H[q+n],d=H[q+n+1];
    const y=flip(H,t.cover,q,n)
      ? (u>v?a+(e-a)*u+(d-e)*v:a+(d-c)*u+(c-a)*v)
      : (u+v<=1?a+(e-a)*u+(c-a)*v:d+(c-d)*(1-u)+(e-d)*(1-v));
    return max(y,min(old,SHORE));
  };
}

// Moves the path strips (ranges whose offset is `dy`) of `road` and returns what the pavement fit needs to know about them.
export function lowerPaths(road,ranges,dy,low,flip,ground,gap,detailed) {
  if(!low?.length)return;
  const {pos:p,uv,detail,bs}=road,sample=surface(low,flip,ground,gap,detailed),starts=new Set(),rows=[];
  for(let r=0;r<ranges.length;r+=3) {
    const a=ranges[r],b=ranges[r+1];
    // Paving beside a street (detail 1) belongs to that street.
    if(ranges[r+2]!==dy || detail[a]===1)continue;
    let hangs=false;
    for(let k=a;k<b && !hangs;k++)hangs=p[3*k+1]-dy-sample(p[3*k],p[3*k+2])>DROP;
    if(!hangs)continue;
    starts.add(a);
    let wide=1;
    while(a+wide<b && uv[2*(a+wide)+1]===uv[2*a+1])wide++;
    for(let k=a;k<b;k+=wide) {
      const l=3*k,m=3*(min(k+wide,b)-1),x=(p[l]+p[m])/2,z=(p[l+2]+p[m+2])/2;
      const base=sample(x,z)+dy;
      rows.push({a:k,b:min(k+wide,b),x,z,old:(p[l+1]+p[m+1])/2,base,y:base,half:sqrt((p[l]-p[m])**2+(p[l+2]-p[m+2])**2)/2,near:[]});
      if(k>a) {
        const i=rows.length-1,s=rows[i-1],d=sqrt((s.x-x)**2+(s.z-z)**2);
        s.near.push(i,d);rows[i].near.push(i-1,d);
      }
    }
  }
  if(!rows.length)return;
  const grid=new Map(),mine=new Uint8Array(detail.length),ends=[];
  rows.forEach((r,i)=>{
    mine.fill(1,r.a,r.b);
    const key=cellAt(r.x,r.z);
    if(grid.has(key))grid.get(key).push(i);else grid.set(key,[i]);
    if(starts.has(r.a) || r.near.length===2)ends.push(i);
  });
  const around=(x,z,fn)=>{
    for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const i of grid.get(cellAt(x+u*CELL,z+v*CELL))||[])fn(rows[i],i);
  };
  // Joints between paths
  for(const i of ends) {
    const e=rows[i];
    around(e.x,e.z,(r,j)=>{
      const d=sqrt((r.x-e.x)**2+(r.z-e.z)**2);
      if(j!==i && abs(r.old-e.old)<1 && d<r.half+e.half+1) {r.near.push(i,d);e.near.push(j,d);}
    });
  }
  // Meeting a bridge deck or a road that stays where it is
  const queue=[];
  for(let k=0;k<detail.length;k++) {
    if(mine[k] || detail[k]<0)continue;
    const x=p[3*k],y=p[3*k+1],z=p[3*k+2];
    around(x,z,(r,i)=>{
      if(abs(y-r.old)<.8 && r.old>r.y+.02 && (r.x-x)**2+(r.z-z)**2<(r.half+1.5)**2) {r.y=r.old;queue.push(i);}
    });
  }
  for(let q=0;q<queue.length && q<1e5;q++) {
    const r=rows[queue[q]];
    for(let k=0;k<r.near.length;k+=2) {
      const s=rows[r.near[k]],y=min(s.old,r.y-GRADE*r.near[k+1]);
      if(y>s.y+.02) {s.y=y;queue.push(r.near[k]);}
    }
  }
  const held=new Uint8Array(detail.length);
  let radius=bs[3]**2;
  for(const r of rows)for(let k=r.a;k<r.b;k++) {
    const l=3*k,y=sample(p[l],p[l+2])+dy,up=r.y>r.base+.05;
    if(up)held[k]=1;
    p[l+1]=up?max(y,r.y):y;
    radius=max(radius,(p[l]-bs[0])**2+(p[l+1]-bs[1])**2+(p[l+2]-bs[2])**2);
  }
  bs[3]=sqrt(radius);
  return {starts,held,sample,tiles:low};
}

// A footpath frays into grass and soil: the shader wears away its edge where the width it is given (detail = width / 50) runs out.
// Where the ground class beside it is paving (0) nothing grows in, so the strip gets EDGE more and ends in a clean line. A row half on
// paving and half on grass eases from one to the other.
const EDGE=.06, PATH=.5; // 1.5 m past the drawn edge, beyond the reach of the wear; the shader reads up to PATH as a path
export function trimPaths({pos:p,detail},cover) {
  for(let k=0;k<detail.length;k++)if(detail[k]>.005 && detail[k]<PATH && cover(p[3*k],p[3*k+2])===0)detail[k]=min(PATH-.001,detail[k]+EDGE);
}
