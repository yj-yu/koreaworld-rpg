import {corners} from './north-chongjin-circuit.js';
import {soot,paving} from './north-chongjin-yard-paint.js';

const {cos,sin,hypot,atan2,floor,abs}=Math,n=14;
function curve(k,land,{cx,cz,r,from,angle}){
  const a=r-.891,b=r+.917,t=angle/n;
  const point=(d,i)=>{
    const theta=from+t*i,x=cx+sin(theta)*d,z=cz-cos(theta)*d;
    return [x,land(x,z)+.255,z];
  };
  const rows=[];
  function wall(u,v){
    k.face([u[0],u[1]-.349,u[2]],[v[0],v[1]-.349,v[2]],v,u,0xbab5a8,soot,.757);
  }
  for(let i=0;i<=n;i++){
    const l=point(a,i),p=point(b,i);
    rows.push([l[1],p[1]]);
    if(i===n)break;
    const u=point(a,i+1),v=point(b,i+1);
    k.face(l,p,v,u,i%3?0xccc7ba:0xbebfb2,paving);
    wall(l,u);wall(p,v);
  }
  for(const i of [0,n])wall(point(a,i),point(b,i));
  return (u,v)=>{
    const x=u-cx,z=v-cz;
    if(abs(x)>b||abs(z)>b)return;
    const arc=atan2(x,-z)-from;
    if(arc<0||arc>angle)return;
    const i=Math.min(n-1,floor(arc/t)),theta=arc-i*t;
    const d=hypot(x,z)/sin(t),f=d*sin(theta),radius=f+d*sin(t-theta);
    if(radius<a||radius>b)return;
    const l=(radius-a)/(b-a),[lo,hi]=rows[i],[left,right]=rows[i+1];
    // Match the rendered diagonal, including the incline on each side.
    if(f<=b*l)return lo+(hi-lo)*l+(right-hi)*f/b;
    return lo+(right-lo)*l+(left-lo)*(f-l*b)/a;
  };
}
// Two track-side corners of the station green have discontinuous
// pavements. The opposite two corners already have a rounded kerb.
export function* returns(k,land,steps){
  k.place(0,0,0,0);
  const l=curve(k,land,corners[0]);
  yield;
  const r=curve(k,land,corners[1]);
  const read=(u,v)=>v>41||v<32?undefined:l(u,v)??r(u,v);
  steps.push(read);
  return read;
}
