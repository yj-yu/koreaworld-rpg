// Local +x follows the upper belt towards the lorry. Fit the whole
// assembly to the tilted digger frame, including its gravitational down.
const {PI,sin,cos}=Math;
export const length=5.232,drum=.118,speed=1.37;
export const cleats=38,pitch=(2*length+2*PI*drum)/cleats;
const X=.94,Y=1.535,C=cos(.461),S=sin(.461);
export const foot=(x,y,z)=>[C*(X-x)+S*(y-Y),S*(x-X)+C*(y-Y),-z];
export const mount=point=>(s,v,w)=>point(X-C*s+S*v,Y+S*s+C*v,-w);

// The plates turn around the same two rollers on their way back.
export function belt(p,d){
  if(d<length){p.position.set(d,0,0);p.rotation.z=0;return;}
  d-=length;
  const half=PI*drum;
  if(d>=half&&d<half+length){
    p.position.set(length+half-d,-2*drum,0);p.rotation.z=-PI;return;
  }
  const first=d<half,t=first?d/drum:PI+(d-half-length)/drum;
  p.position.set((first?length:0)+drum*sin(t),drum*(cos(t)-1),0);
  p.rotation.z=-t;
}

// Triangles of the uneven load, not a horizontal plane through the bed.
function height(a,b,c,x,z){
  const dx=x-a[0],dz=z-a[2],u=b[0]-a[0],v=b[2]-a[2],p=c[0]-a[0],q=c[2]-a[2];
  const k=u*q-v*p,i=(dx*q-dz*p)/k,j=(u*dz-v*dx)/k;
  if(i>=-1e-7&&j>=-1e-7&&i+j<=1.0000001)return a[1]+i*(b[1]-a[1])+j*(c[1]-a[1]);
}
export function heapAt(load,x,z){
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const a=load[i][j],b=load[i][j+1],c=load[i+1][j+1],d=load[i+1][j];
    const y=height(a,b,c,x,z)??height(c,d,a,x,z);
    if(y!==undefined)return y;
  }
}

// Find both contacts once on approach. Flight stays vertical in field
// space even when one of the machines is lower than the other.
export function flight(m,load,lane,r){
  const h=m(0,0,0)[1],gx=m(1,0,0)[1]-h,gy=m(0,1,0)[1]-h,gz=m(0,0,1)[1]-h;
  const y=.816*r;
  function drop(a,b,c,vx,vy){
    const at=(t,sink=0,out)=>{
      const d=vy*t-4.905*t*t-sink;
      const x=a+vx*t+gx*d,y=b+gy*d,z=c+gz*d;
      return out?out.set(x,y,z):[x,y,z];
    };
    let low=0,high=1.4;
    for(let n=0;n<20;n++){
      const t=(low+high)*.5,[x,u,z]=m(...at(t));
      const hit=heapAt(load,x,z);
      if(hit===undefined)throw Error('Taehongdan load missed');
      if(u>hit+y)low=t;else high=t;
    }
    return {at,t:high,contact:at(high)};
  }
  const a=drop(length,y,lane,speed,0);
  const rebound=.162*(9.81*a.t-gx*speed),b=drop(...a.contact,speed*.29,rebound);
  return {a,b};
}
