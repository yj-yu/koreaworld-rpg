// Haeju, w117164703. Street furniture and shop placement are estimates.
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {bands,roof} from './north-suyang-tile.js';
import {fronts} from './north-suyang-windows.js';
import {sign} from './north-suyang-bracket.js';
import {endwall} from './north-suyang-louvre.js';
import {poles} from './north-suyang-poles.js';
import {cycle} from './north-suyang-stepthrough.js';

const {hypot,atan2,abs,PI}=Math;
export default Object.assign(draw,homes);
function draw(...args){
  const [{pts:p,h,k,flags,hEst},,near,coll,base,top,ht]=args;
  if(k!==0||h!==10||!hEst||flags!==28||p.length!==8||
     hypot(p[0]+112192.5,p[1]+53055.898)>.019)return homes(...args);
  const f=2;
  const along=p[f+2]-p[f],side=p[f+3]-p[f+1],w=hypot(along,side);
  const c=along/w,s=side/w;
  const dx=(p[2]+p[4]-p[6]-p[0])*.5,dz=(p[3]+p[5]-p[7]-p[1])*.5;
  const d=c*dz-s*dx,skew=(dx*c+dz*s)/d;
  const x=(p[0]+p[2]+p[4]+p[6])/4,z=(p[1]+p[3]+p[5]+p[7])/4;
  const a=w*.5,b=d*.5;
  if(abs(w-42.474)>.035||abs(d-9.693)>.04||abs(c-.3013)>.003||s>0||abs(skew)>.019)return homes(...args);
  for(let i=0;i<4;i++){
    const j=(f+2*i)%8,u=i===1||i===2?a:-a,v=i<2?b:-b;
    if(hypot(p[j]-x-c*(u+skew*v)+s*v,p[j+1]-z-s*(u+skew*v)-c*v)>.069)return homes(...args);
  }
  // The short return is slightly out of square. Carry that horizontal
  // shear through the wall strips, normals, ground sampling and contacts.
  const offset=(X,Z)=>skew*((Z-z)*c-(X-x)*s);
  const fit=B=>B&&{
    p:B.p,q:B.q,t:B.t,
    v(X,Y,Z,nx,ny,nz,color,detail,u,v){
      const r=offset(X,Z),d=skew*(nx*c+nz*s);
      const i=nx+s*d,j=nz-c*d,n=hypot(i,ny,j);
      return B.v(X+c*r,Y,Z+s*r,i/n,ny/n,j/n,color,detail,u,v);
    },
  };
  args[1]=fit(args[1]);
  args[2]=fit(args[2]);
  const y=top-h,m=mason({x,z,y,angle:atan2(s,c)*180/PI},args);
  const ground=(u,v)=>ht(x+c*(u+skew*v)-s*v,z+s*(u+skew*v)+c*v)-y;
  bands(m,a,b,base-y,near);
  fronts(m,a,b,near);
  m.hit(0,0,w,d,h);
  if(!near){roof(m,a,b,false);return true;}
  const body=coll[coll.length-1];
  Object.assign(body,{pts:p,x0:p[0],x1:p[4],z0:p[7],z1:p[3]});
  const first=coll.length;
  for(const dir of [-1,1])for(let j=0;j<14;j+=5)
    m.hit((j-6.5)*3,dir*(b+.212),1.65,.412,4.453,3.997);
  roof(m,a,b,near);
  sign(m,a-.63,b);
  poles(m,b,ground);
  endwall(m,a,b,ground);
  // w104675779, raised pavement. At both tyre patches the street
  // sampler gives 0.239 m above the terrain within 2 mm.
  cycle(m,a-3.31,b+.58,(u,v)=>ground(u,v)+.239);
  for(let i=first;i<coll.length;i++){
    const part=coll[i],v=part.pts;
    for(let j=0;j<v.length;j+=2){
      const r=offset(v[j],v[j+1]);
      v[j]+=c*r;
      v[j+1]+=s*r;
    }
    const xs=[v[0],v[2],v[4],v[6]],zs=[v[1],v[3],v[5],v[7]];
    part.x0=Math.min(...xs);
    part.z0=Math.min(...zs);
    // Only elevated contacts carry a lower face. Adding one to a
    // full-height pole would make its bottom open to pedestrians.
    if(part.rt!=null){part.bx=part.x0;part.bz=part.z0;}
    part.x1=Math.max(...xs);
    part.z1=Math.max(...zs);
  }
  return true;
}
