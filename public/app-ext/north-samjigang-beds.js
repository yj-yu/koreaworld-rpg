// West approach to Samjigang-ri, near way 1443356203. The precise
// flooded plots and work area are estimates. See NORTH_PHOTOS.md.
import { green, ripe, cut, leaves, rut, earth, stalk, water, series } from './north-samjigang-paint.js';

const {abs,max,ceil}=Math;
const strips=[[-51,-30],[-29.32,-12],[-11.35,-3.171],[2.586,11.8],
  [12.53,24.71],[25.43,42.91],[43.58,57.32]];
const rows=[[-92.06,-72.1],[-71.43,-49.41],[-48.75,-32.31],[-31.53,-17.16]];
function* plots(){
  for(const [l,r]of strips)for(const [a,b]of rows){
    // Leave room for the seine and the stock tank beside the track.
    if(l>0&&r<12&&b>-32)continue;
    yield [l,r,a,b];
  }
}

function panel({face},a,b,c,d,col,art){
  face(a,b,c,null,col,art);
  const [x,y,w,h]=art;
  face(c,d,a,null,col,[x+w,y+h,-w,-h]);
}

// The rendered terrain has its own triangles. Use short patches under
// the water and join them to the furthest corner of each planted row.
function patch(kit,ground,l,r,a,b,t,art,tint,n=4.65){
  const cols=ceil((r-l)/n),rows=ceil((b-a)/n);
  const p=(i,j)=>{
    const x=l+(r-l)*i/cols,z=a+(b-a)*j/rows;
    return [x,ground(x,z)+t,z];
  };
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)
    panel(kit,p(i,j+1),p(i+1,j+1),p(i+1,j),p(i,j),tint,art);
}

function edge(kit,ground,x,z,u,v){
  const along=abs(x-u)>abs(z-v);
  const count=ceil((abs(u-x)+abs(v-z))/4.16);
  const p=(i,f)=>{
    const l=x+(u-x)*i/count+(along?0:f);
    const r=z+(v-z)*i/count+(along?f:0);
    return [l,ground(l,r)+.167-.305*abs(f),r];
  };
  for(let j=0;j<count;j++)for(const k of [-1,1]){
    const a=p(j,0),b=p(j+1,0),c=p(j+1,k*.41),d=p(j,k*.41);
    panel(kit,a,b,c,d,k<0?0xb8bb89:0xd1cfa2,earth);
  }
}

function* banks(kit,ground){
  for(const u of [-51.37,-29.66,-11.67,-2.846,2.266,12.157,25.07,43.244,57.65]){
    edge(kit,ground,u,-92.4,u,u===2.266?-32.044:-16.812);
    yield;
  }
  for(const z of [-92.39,-71.77,-49.076,-31.931,-16.836]){
    edge(kit,ground,-51.36,z,-2.847,z);
    edge(kit,ground,z===-16.836?12.16:2.261,z,57.65,z);
    yield;
  }
  // Flattened shoulder for the tubs. Keep the tyre prints continuous
  // from the road past the working area and up to the farthest bank.
  patch(kit,ground,1.986,12.13,-31.917,-16.8,.062,earth,0xe7e3c3,2.71);
  for(let i=0;i<22;i++){
    const z=-92.58+i*3.727;
    const p=(x,z)=>[x,ground(x,z)+.073,z];
    panel(kit,p(1.986,z+3.727),p(1.986,z),p(-2.47,z),p(-2.47,z+3.727),
      0xece8db,rut);
  }
  yield;
}

function* beans(kit,ground){
  const rnd=series(193586);
  for(let j=0;j<96;j++){
    const x=j%2?12.15+rnd()*.18:-2.826-rnd()*.192;
    const z=-17.37-rnd()*45.68;
    const h=.29+.35*rnd();
    kit.place(x,ground(x,z)+.143,z,Math.floor(139*rnd()));
    for(let k=0;k<2;k++){
      kit.front(0,h*.45,0,h*1.75,h,0xf9f6db,leaves);
      kit.place(x,ground(x,z)+.143,z,83+j*79);
    }
  }
  kit.place(0,0,0,0);
}

// Alternating clumps overlap at their tips. Use shorter runs by the
// path so there is parallax between the seed heads at eye level.
function* stems(kit,ground){
  const ripeRows=[],rnd=series(711113);
  for(const [l,r,a,b]of plots()){
    const near=max(abs(l),abs(r))<26&&a>-60;
    const dense=near&&b>-33;
    const nx=ceil((r-l)/(dense?1.666:near?2.196:3.717));
    const nz=ceil((b-a)/(dense ? .691 : near ? .958 : 1.583));
    const w=(r-l)/nx,d=(b-a)/nz;
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const x=l+w*(i+.5+.09*(rnd()-.5)),z=a+d*(j+.5+.127*(rnd()-.5));
      const h=.799+rnd()*.309;
      const width=w*(.545+.031*rnd());
      const slant=(j%2?1:-1)*(.208+d*rnd()*.211);
      const angle=slant*(i%2?1:-1);
      const tint=[0xf5ffd3,0xf0efa2,0xffffd5,0xe4f3b9,0xe3f9dc][(j*7+i*3)%5];
      function stand(dx,dz,crown){
        const x0=x-dx,x1=x+dx,z0=z-dz,z1=z+dz;
        const y0=ground(x0,z0)+.042,y1=ground(x1,z1)+.042;
        const a=[x0,y0,z0],b=[x1,y1,z1],c=[x1-.024,y1+h,z1+.029],d=[x0-.024,y0+h,z0+.029];
        kit.face(a,b,c,d,tint,green,.67);
        if(crown){
          const top=(p,t)=>[p[0]+.055*slant,p[1]+t*h,p[2]-.047];
          ripeRows.push([top(c,-.349),top(d,-.349),top(d,.139),top(c,.139)]);
        }
      }
      stand(width,angle,true);
      if(near||(i+j)%2===0)stand(-angle*.71,d*.668,near&&(i+j)%3===1);
    }
    yield;
  }
  return ripeRows;
}

export function* rice(kit,ground,outlet){
  for(const [l,r,a,b]of plots()){
    patch(kit,ground,l,r,a,b,.058,stalk,0xe8dfcc);
    yield;
  }
  // Short tufts remain in the harvested beds closest to the path.
  const rnd=series(38173);
  for(const [l,r,a,b]of plots()){
    if(l>24||r<-21||b<-50)continue;
    const n=ceil((r-l)/3.24);
    for(let v=a+.49;v<b;v+=1.1){
      for(let j=0;j<n;j++){
        const x=l+(r-l)*(j+.5)/n,z=v+rnd()*.11;
        kit.place(x,ground(x,z)+.103,z,rnd()*8-4);
        kit.front(0,0,0,(r-l)/n,.142,0xf5e0ba,cut);
      }
    }
    yield;
  }
  kit.place(0,0,0,0);
  const bank=kit.count;
  yield* banks(kit,ground);
  yield* outlet(false);
  const flood=kit.count;
  for(const [l,r,a,b]of plots()){
    patch(kit,ground,l,r,a,b,.058,water,0xd9e2c2);
    yield;
  }
  const leaf=kit.count;
  yield* beans(kit,ground);
  yield* outlet(true);
  const blades=kit.count;
  const heads=yield* stems(kit,ground);
  const grain=kit.count;
  for(const [i,q]of heads.entries()){
    kit.face(...q,0xffedcc,ripe);
    if((i&511)===0)yield;
  }
  return [bank,flood,leaf,blades,grain];
}
