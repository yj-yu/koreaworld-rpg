import {circuit} from './north-pyongsong-lane.js';

const {PI,sin,cos,floor,min}=Math;
const stride=.949;
const offset=[1.531,-1.391];
const height=[.908,.919];
export function step(i,ground){
  const pivot=offset[i];
  function spot(t,x){
    const [u,v,a]=circuit(t),c=cos(a),s=sin(a);
    const X=u+pivot*c+x*s,Z=v+pivot*s-x*c;
    return [X,ground(X,Z)+.077,Z,a];
  }
  return (body,j,d,p,still)=>{
    const {x,z,c,s,a}=p;
    const u=x+c*pivot,v=z+s*pivot,b=ground(u,v);
    body.position.set(u,b,v);body.rotation.y=PI/2-a;
    let hip=height[i]-.018+(still?0:.018*sin(d/stride*2*PI)**2);
    for(const side of [-1,1]){
      const q=j['shoe'+side],start=d/stride+(side<0?.5:0)+.311*i;
      const phase=start-floor(start);
      const at=d+(.283-phase)*stride;
      const f=still?0:Math.max(0,(phase-.566)/.434);
      const h=f*f*(3-2*f),lift=.116*sin(f*PI)**2;
      const [x0,y0,z0,t0]=spot(still?d:at,side*.117);
      const [x1,y1,z1,t1]=spot(still?d:at+stride,side*.117);
      const dx=x0+(x1-x0)*h-u,dz=z0+(z1-z0)*h-v;
      const toe=dx*c+dz*s;
      const across=dx*s-dz*c;
      const high=y0+(y1-y0)*h-b+lift;
      q.position.set(across,high,toe);
      q.rotation.set(.163*sin(f*PI*2),a-t0-(t1-t0)*h-.061*side,0,'YXZ');
      // Keep a slight bend even on the outside of each turn.
      hip=min(hip,high+Math.sqrt(Math.max(0,.843**2-toe**2-(across-side*.098)**2)));
    }
    return hip;
  };
}
