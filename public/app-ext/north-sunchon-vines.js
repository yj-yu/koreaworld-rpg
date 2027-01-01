import {source} from './north-kimchaek-kit.js';
import {canopy} from './north-sunchon-leaves.js';

const {sin,cos}=Math;
const vines=[
  [-11.181,-73.458,6.171],[-11.181,-54.88,8.62],[-11.181,-38.93,7.77],
  [-11.181,-25.47,8.998],[-26.754,-30.731,9.341],
  [9.413,-34.34,6.48],[9.413,-20.583,8.39],[9.127,-63.857,4.795],
  [35.964,-46.38,7.43],[35.964,-34.52,6.63],[34.581,-65.838,5.281]
];

export function* green(k,land,place){
  const r=source(99329);
  place(0,0,0,0);
  for(const [x,z,width]of vines){
    const n=Math.ceil(width/.237);
    const bend=x<0?1:-1;
    for(let j=0;j<n;j++){
      const t=j/n,v=z+width*t;
      const slope=land(x,v),pitch=1.254+.287*sin(9.681*t)+.116*sin(22*t+v);
      for(const side of [-1,1]){
        const h=slope+pitch+(side===bend?r()*.43:r()*.255);
        const a=.269+r()*.407,b=.274+r()*.258;
        const u=x+side*(.17+.362*r()),q=r()-.5;
        const c=[0x506528,0x577f34,0x7a912f,0x8e9f46,0x49672e][Math.floor(r()*5)];
        const art=canopy[j%2];
        const p=(i,l)=>[u+q*i*a+side*l*.081,h+b*l,v+i*a];
        k.face(p(-1,-1),p(1,-1),p(1,1),p(-1,1),c,art,.562);
        if(side===bend){
          k.face([u-.537,h,v-.391],[u+.536,h-.087,v-.314],
            [u+.454,h+.031,v+.331],[u-.352,h+.154,v+.414],c,art);
        }
      }
    }
    yield;
  }
}
