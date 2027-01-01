import {seed} from './north-insam-paint.js';
import {leaf} from './north-insam-shoot.js';

const {cos,sin,PI}=Math;
function fan(k,x,y,z,h,r){
  const b=PI*2*r();
  for(let j=0;j<5;j++){
    const a=b+1.257*j,dx=cos(a),dz=sin(a);
    const w=h*(.234+.356*r()),t=h*(.507+.655*r());
    const p=(i,d)=>[
      x+i*w*dx+dz*t*d*.221,y+i*t,z+i*w*dz-dx*t*d*.221
    ];
    k.face(p(0,-1),p(1,-1),p(1,1),p(0,1),j%2?0x869437:0x658434,leaf,.54);
  }
}
export function* tufts(k,read){
  const r=seed(31415);
  for(let i=0;i<162;i++){
    const d=i%2?-1:1;
    const v=4.034+d*(3.163+Math.pow(r(),1.711)*23);
    let u=-22.744+(i%3?-.369-r()*1.186:.45+r()*.893);
    if(i%5===4)u=-17.451-r()*.66;
    if(v>7.6&&v<9.65&&u< -23.18){u=-23.081;}
    const h=read(u,v)-.029;
    fan(k,u,h,v,.137+.285*r(),r);
    if(i%23===0)yield;
  }
  for(let i=0;i<61;i++){
    const u=-17.361+r()*15.285,d=i%2?1:-1;
    if(Math.abs(u+4.473)<1.812)continue;
    const v=d<0?-1.86-.18*r():6.991+r()*.568;
    fan(k,u,read(u,v)-.037,v,.131+.149*r(),r);
  }
}
