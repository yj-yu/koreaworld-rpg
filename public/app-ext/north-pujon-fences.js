import {rod} from './north-moorings.js';
import {line,side} from './north-pujon-track.js';
import {plank} from './north-pujon-paint.js';

const {sin,cos,hypot,atan2,PI,ceil}=Math;
const bark=0x59432e,sap=0x9d7e56;
function panel(k,block,g,a,b,h,t=1){
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
  const u=b[0]-a[0],v=b[1]-a[1],n=ceil(hypot(u,v)/3);
  const y=g(x,z),p=(r,w)=>[a[0]+u*r,g(a[0]+u*r,a[1]+v*r)+w,a[1]+v*r];
  block(x,y-.198,z,hypot(u,v),.16,h+.282,atan2(v,u)*180/PI);
  for(let i=0;i<n;i++){
    const l=i/n,r=(i+1)/n;
    k.face(p(l,-.104),p(r,-.104),p(r,h),p(l,h),t?0xfffef3:0xe5dbbf,plank,.81);
    rod(k,p(l,h),p(r,h),.048,0x7c674d);
  }
  for(const j of [0,1])rod(k,p(j,-.246),p(j,h+.091),.079,0x9d9479);
}
export function* yards(k,block,g,plots){
  for(const {shed,u,v,side:s,id}of plots){
    if(shed)continue;
    const z=v+7.29;
    for(const b of side){
      const l=u+5.28*s+1.181*b,r=u+9.098*b;
      panel(k,block,g,[l,z],[r,z],1.232,id%3);
      if(b===1||id===664||id===663||id===670||id===673)
        panel(k,block,g,[r,z],[r,v-4.99],1.104,id%3);
    }
    yield;
  }
}

export function* fieldFence(k,block,g){
  for(const s of side){
    const x=v=>line(v)+s*(3.603+.009*(v-11))+.06*sin(v);
    const p=v=>[x(v),g(x(v),v),v];
    function post(a,i){
      const [u,h,v]=a,y=.8+.107*cos(3.43*i);
      const b=[u+.111*sin(i),h+y,v+.071*cos(i)];
      rod(k,[u,h-.134,v],b,.066,bark);
      k.box(...b,.138,.038,.149,sap);
      return b;
    }
    for(const [l,r,n]of [[11.859,21.924,4],[23.739,38.736,6]]){
      let a=p(l),b=post(a,0);
      for(let i=1;i<=n;i++){
        const e=p(l+i*(r-l)/n),f=post(e,i+s*3.3);
        const add=(p,h)=>[p[0]+.063*s,p[1]-h,p[2]];
        for(const h of s===1?[.149,.467]:[.136]){
          rod(k,add(b,h),add(f,h+.044),.041,i%2?0xa07a51:0x866544);
          k.box(b[0],b[1]-h,b[2],.178,.043,.165,0xb9a67c);
        }
        const dx=e[0]-a[0],dz=e[2]-a[2];
        block((a[0]+e[0])*.5,(a[1]+e[1])*.5-.257,(a[2]+e[2])*.5,
          hypot(dx,dz)+.104,.238,1.191,atan2(dz,dx)*180/PI);
        a=e;b=f;
      }
      yield;
    }
  }
}
