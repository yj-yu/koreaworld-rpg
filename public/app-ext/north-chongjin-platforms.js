import {drainage} from './north-chongjin-drains.js';
import {edge,from,to} from './north-chongjin-edges.js';
import {paving,soot} from './north-chongjin-yard-paint.js';

const slab=0xb7b4a9,coping=0xe4dfc7,paint=0xe3c46a;
function span(k,p,q,i,island){
  const band=(u,z,a,b,col,uv)=>{
    k.face([p[0],p[3],z],[q[0],q[3],b],[q[0],q[3],a],[p[0],p[3],u],col,uv);
  };
  const side=(j,s)=>{
    const u=p[j],v=q[j],x=p[0],y=p[3],a=q[0],b=q[3];
    const line=(m,n,c)=>band(u+s*m,u+s*n,v+s*m,v+s*n,c);
    line(0,.287,i%3?coping:0xd9d4c6);
    line(.287,.561,0x97938b);
    line(.561,.652,paint);
    k.face([x,y-.114,u],[a,b-.114,v],[a,b,v],[x,y,u],0xbebdb0,null,.664);
    k.face([x,y-1.06,u],[a,b-1.06,v],[a,b-.114,v],[x,y-.114,u],
      i%5?0x736963:0x837873,soot,.47);
  };
  side(1,1);
  if(island)side(2,-1);
  else{
    const [x,,v,y]=p,[a,,w,b]=q;
    k.face([x,y-.85,v],[a,b-.85,w],[a,b,w],[x,y,v],0x938e83,null,.568);
  }
  const m=island?.652:0;
  band(p[1]+.652,p[2]-m,q[1]+.652,q[2]-m,
    i%4?slab:0xb4b0a6,paving);
}
function runout(k,p,d,land){
  // Short sloping ends land on the old ballast height.
  const [x,a,b,h]=p,u=x+d*2.826;
  const g=land(u,a)+.033,f=land(u,b)+.033;
  k.face([x,h,a],[x,h,b],[u,f,b],[u,g,a],0xc4bdae,paving);
  for(const [z,y]of [[a,g],[b,f]]){
    k.face([x,h-1.01,z],[u,y-.542,z],[u,y,z],[x,h,z],0x898477);
  }
  k.face([u,f-.421,b],[u,g-.421,a],[u,g,a],[u,f,b],0x817e74);
  return (t,v)=>{
    if(v<a||v>b)return;
    const r=(v-a)/(b-a);
    return h+t*(g-h)+Math.min(r,t)*(f-g);
  };
}
export function* platforms(k,land,steps){
  k.place(0,0,0,0);
  const rows=[];
  for(const island of [false,true]){
    const {points,profile}=edge(island,land);
    rows.push(profile);
    for(let i=1;i<points.length;i++){
      span(k,points[i-1],points[i],i,island);
      drainage(k,points[i-1],points[i],i,island,land);
      if(i%4===0)yield;
    }
    const low=runout(k,points[0],-1,land),high=runout(k,points.at(-1),1,land);
    steps.push((x,z)=>{
      if(x<from-2.826||x>to+2.826)return;
      if(x<from)return low((from-x)/2.826,z);
      if(x>to)return high((x-to)/2.826,z);
      const [a,b,h]=profile(x);
      if(a<=z&&z<=b)return h;
    });
  }
  return rows;
}
