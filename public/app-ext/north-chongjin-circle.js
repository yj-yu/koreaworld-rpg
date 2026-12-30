import {lawn} from './north-chongjin-beds.js';
import {soot,earth} from './north-chongjin-yard-paint.js';

// The mapped oval (OSM way 388728476) sits between two loops in
// the road mesh. Set the kerb back from the four rounded corners.
export const cx=-2.17,cz=52.86,rx=12.52,rz=13.11;
const n=64,tau=2*Math.PI,step=tau/n,den=Math.sin(step);
const radii=[0,.355,.693,.967,.982,1];
export function around(t,f){
  return [cx+rx*f*Math.cos(t),cz+rz*f*Math.sin(t)];
}
function vertices(f,land){
  const points=[];
  for(let i=0;i<n;i++){
    const [x,z]=around(i*step,f);
    points.push([x,land(x,z)+(f>=.982?.123:.096),z]);
  }
  return points;
}
function surface(rows){
  return (u,v)=>{
    const x=(u-cx)/rx,z=(v-cz)/rz;
    if(Math.abs(x)>1||Math.abs(z)>1)return;
    const phi=Math.atan2(z,x);
    const i=Math.floor((phi<0?phi+tau:phi)/step)%n,j=(i+1)%n;
    const t=(z*Math.cos(i*step)-x*Math.sin(i*step))/den;
    const r=t+(x*Math.sin(j*step)-z*Math.cos(j*step))/den;
    if(r>1)return;
    for(let q=1;q<rows.length;q++){
      const a=radii[q-1],b=radii[q];
      if(r>b)continue;
      // Split on the same radial diagonal as the two stone triangles.
      const l=(r-a)/(b-a),p=rows[q-1],k=rows[q];
      if(!a||t<=l*b)return p[i][1]*(1-l)+k[i][1]*(l-t/b)+k[j][1]*t/b;
      const w=(t-l*b)/a;
      return p[i][1]*(1-l-w)+p[j][1]*w+k[j][1]*l;
    }
  };
}
export function* garden(k,land,steps){
  const rows=[];
  k.place(0,0,0,0);
  for(const f of radii){
    rows.push(vertices(f,land));
    yield;
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    k.face(rows[0][i],rows[1][i],rows[1][j],null,0xf9f9f9,lawn);
    for(let q=2;q<rows.length;q++){
      const a=rows[q-1],b=rows[q];
      const col=q===5?0xd5cdbd:q===4?0xada794:q===3?0xebdbbd:0xf5f6f7;
      k.face(a[i],b[i],b[j],a[j],col,q===3?earth:q===2?lawn:soot);
    }
    const a=rows.at(-1)[i],b=rows.at(-1)[j];
    k.face([a[0],a[1]-.356,a[2]],[b[0],b[1]-.356,b[2]],b,a,
      i%4?0xc5beb1:0xe9e5d9,soot,.71);
    if(i%8===0)yield;
  }
  const read=surface(rows);
  steps.push(read);
  return read;
}
