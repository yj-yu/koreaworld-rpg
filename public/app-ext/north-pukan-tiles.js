import {pan,end,petal} from './north-pukan-paint.js';
import {frame} from './north-pukan-rafters.js';

const {hypot,round,max,cos,sin,PI}=Math;
const ash=0x817f78,clay=0x464747,cream=0xfff8df;
const shift=([x,y,z],h)=>[x,y+h,z];
function mix(a,b,f){
  return a.map((v,i)=>v+f*(b[i]-v));
}
function rolls(k,p,q,r,s,tint,front){
  const w=hypot(q[0]-p[0],q[2]-p[2]),n=max(1,round(w/1.92));
  const x=(p[2]-q[2])/w,z=(q[0]-p[0])/w;
  const sheet=(a,b,t,h)=>shift(mix(a,b,t),h);
  const tip=(t,h,d)=>{
    const a=sheet(p,q,t,h);
    return [a[0]+x*d,a[1],a[2]+z*d];
  };
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n;
    k.face(sheet(p,q,a,.026),sheet(p,q,b,.026),sheet(s,r,b,.028),sheet(s,r,a,.028),tint,pan);
    if(front==null)continue;
    k.face(tip(a,-.129,.012),tip(b,-.129,.012),tip(b,.051,.014),tip(a,.051,.014),ash);
    k.face(tip(a,-.163,.005),tip(b,-.163,.005),tip(b,-.035,-.58),tip(a,-.035,-.58),cream,end);
  }
  if(!front)return;
  for(let i=0;i<8*n;i++){
    const a=(i+.23)/(8*n),b=a+.163/w;
    k.face(tip(a,-.081,.039),tip(b,-.081,.039),tip(b,.081,.039),tip(a,.081,.039),cream,petal);
  }
}
function ridge(k,p,q,w){
  const x=q[0]-p[0],z=q[2]-p[2],r=w/hypot(x,z);
  function ring([a,h,b],i){
    const angle=i*PI/3;
    return [a+r*z*cos(angle),h+w*sin(angle),b-r*x*cos(angle)];
  }
  for(let i=0;i<3;i++){
    k.face(ring(p,i),ring(q,i),ring(q,i+1),ring(p,i+1),i===1?0x7e7d74:clay);
  }
}
export function tiles(k,room,id,show){
  const {course}=frame(room),tint=[0xd4bdab,0xc2bbb2,0xa6abb3][id%3];
  const runs=[-1,-.57,.57,1];
  for(const j of [-1,1]){
    for(let i=0;i<3;i++){
      const l=runs[i]*j,r=runs[i+1]*j;
      rolls(k,course(l,j,0),course(r,j,0),course(r,j,1),course(l,j,1),tint,show);
      rolls(k,course(l,j,1),course(r,j,1),course(r,j,2),course(l,j,2),tint);
    }
    for(let i=0;i<2;i++){
      const a=(1-i)*j,b=-i*j;
      const p=course(j,a,0),q=course(j,b,0),s=course(j,a,1),r=course(j,b,1);
      rolls(k,p,q,r,s,tint,show);
      k.face(shift(s,.028),shift(r,.028),course(j,0,2,.032),null,tint,pan);
    }
    for(const m of [-1,1]){
      const p=course(j,m,0,.045),q=course(j,m,1,.049),r=course(j,0,2,.058);
      ridge(k,p,q,.099);ridge(k,q,r,.099);
    }
  }
}
