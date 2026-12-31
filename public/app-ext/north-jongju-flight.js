// Solve once per rally. Units are metres and seconds. Drag acts
// against the full velocity, including the climb and steep descent.
const {hypot,expm1,floor,min}=Math;
const drag=.176,g=9.81,N=96;
function land(u,v,t,path){
  let x=0,y=0;
  const dt=t/N;
  for(let i=1;i<=N;i++){
    const k=hypot(u,v)*drag*dt*.5;
    const a=u*(1-k),b=v*(1-k)-g*dt*.5;
    const d=hypot(a,b)*drag*dt;
    x+=a*dt;y+=b*dt;
    u-=d*a;v-=d*b+g*dt;
    if(path){path[i*2]=x;path[i*2+1]=y;}
  }
  return [x,y];
}
function arc(at,to,t){
  const d=hypot(to.x-at.x,to.z-at.z),h=to.y-at.y;
  let u=expm1(drag*d)/(drag*t),v=g*t*.5+h/t;
  const path=new Float64Array(N*2+2);
  for(let i=0;i<6;i++){
    const [x,y]=land(u,v,t);
    if(hypot(d-x,h-y)<1e-6)break;
    const k=.0001,[a,b]=land(u+k,v,t),[c,e]=land(u,v+k,t);
    const q=k/((a-x)*(e-y)-(b-y)*(c-x));
    u+=q*((d-x)*(e-y)-(h-y)*(c-x));
    v+=q*((h-y)*(a-x)-(d-x)*(b-y));
  }
  land(u,v,t,path);
  return {at,path,c:(to.x-at.x)/d,s:(to.z-at.z)/d,t};
}

export function* flights(T,beats,bird){
  const sequence=[];
  for(let i=0;i<beats.length;i++){
    const {at,span}=beats[i];
    sequence.push(arc(at,beats[(i+1)%beats.length].at,span));
    yield;
  }
  const up=new T.Vector3(0,1,0),axis=up.clone(),spin=new T.Quaternion();
  const aim=new T.Quaternion();
  function point(q,{c,s,path},j){
    const u=path[j+2]-path[j],v=path[j+3]-path[j+1];
    q.setFromUnitVectors(up,axis.set(c*u,v,s*u).normalize());
  }
  return (i,elapsed,time)=>{
    const flight=sequence[i],{at,path,c,s,t}=flight;
    const f=elapsed*N/t,j=min(floor(f),N-1),r=f-j,k=j*2;
    const d=path[k]*(1-r)+path[k+2]*r;
    bird.position.set(at.x+c*d,at.y+path[k+1]*(1-r)+path[k+3]*r,at.z+s*d);
    const q=bird.quaternion;
    point(q,flight,k);
    if(elapsed<.041){
      point(aim,sequence[i?i-1:beats.length-1],2*N-2);
      q.slerp(aim,1-elapsed/.041);
    }
    q.multiply(spin.setFromAxisAngle(up,time*29));
  };
}
