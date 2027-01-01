// Two tagged three-storey homes west of Nampho. Keep their tagged
// height, the worker's terrain datum and the original ground polygons.
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {ranges} from './north-nampho-sashes.js';
import {roof} from './north-nampho-flues.js';
import {ends,ledges} from './north-nampho-returns.js';

const {atan2,hypot,abs,PI}=Math;
export default Object.assign(draw,homes);
function draw(...args){
  const [{pts:p,h,k,hEst,flags},,near,coll,base,top,ht]=args;
  if(p.length!==8||h!==9||k!==1||hEst)return homes(...args);
  const old=flags===28&&hypot(p[0]+146056.203,p[1]+128467.898)<.018;
  if(!old&&!(flags===20&&hypot(p[0]+145918.703,p[1]+128001.898)<.018))return homes(...args);
  // At the northern house the short side comes first.
  const f=old?0:2;
  const along=p[f+2]-p[f],side=p[f+3]-p[f+1],w=hypot(along,side);
  const c=along/w,s=side/w;
  const dx=p[f+2]-p[f+4],dz=p[f+3]-p[f+5];
  const d=c*dz-s*dx,skew=(dx*c+dz*s)/d;
  const x=(p[0]+p[2]+p[4]+p[6])/4,z=(p[1]+p[3]+p[5]+p[7])/4;
  const a=w*.5,b=d*.5;
  if(abs(w-(old?28.887:41.425))>.12||abs(d-(old?11.503:17.707))>.12||
     abs(s-(old?.45:-.425))>.009||c<0||abs(skew)>.021)return homes(...args);
  for(let i=0;i<4;i++){
    const j=(f+2*i)%8,u=i===1||i===2?a:-a,v=i<2?b:-b;
    if(hypot(p[j]-x-c*(u+skew*v)+s*v,p[j+1]-z-s*(u+skew*v)-c*v)>.039)return homes(...args);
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
  const pad=(u,v)=>ht(x+c*(u+skew*v)-s*v,z+s*(u+skew*v)+c*v)-y;
  const rise=old?1.028:0,eave=h-rise;
  const color=old?0xe6e6dc:0xd1d5d4;
  m.block(0,base-y,0,w,y+.612-base,d,old?0xada89b:0x939490);
  const belt=old?5.248:eave;
  m.block(0,.612,0,w,belt-.612,d,color);
  if(old){
    m.block(0,belt,0,w,eave-belt,d,0xb9cddd);
    m.block(0,belt-.127,0,w+.093,.129,d+.093,0xd8dcda);
  }
  ranges(m,a,b,old,pad,near);
  ends(m,a,b,old,pad,near);
  m.hit(0,0,w,d,h);
  if(near){
    const body=coll[coll.length-1];
    Object.assign(body,{pts:p,x0:p[0],x1:p[4],z0:Math.min(p[3],p[5],p[7]),z1:Math.max(p[1],p[3],p[5])});
    if(old){
      const inset=3.16,r=a-inset;
      body.ridge=[x-r*c,z-r*s,x+r*c,z+r*s,rise,b,inset];
    }
  }
  const first=coll?.length;
  if(near)ledges(m,a,b,old,pad);
  roof(m,a,b,eave,h,old,near);
  if(near)for(let i=first;i<coll.length;i++){
    const part=coll[i],v=part.pts;
    for(let j=0;j<v.length;j+=2){
      const r=offset(v[j],v[j+1]);
      v[j]+=c*r;
      v[j+1]+=s*r;
    }
    const xs=[v[0],v[2],v[4],v[6]],zs=[v[1],v[3],v[5],v[7]];
    part.x0=part.bx=Math.min(...xs);
    part.z0=part.bz=Math.min(...zs);
    part.x1=Math.max(...xs);
    part.z1=Math.max(...zs);
  }
  return true;
}
