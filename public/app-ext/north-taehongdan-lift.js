// Hydraulic stays, cross pins and the folded support under the elevator.
// The dimensions are estimates from the Taehongdan harvest photograph.
import { foot, length, drum } from './north-taehongdan-belt.js';

export const red=0xc73b20,rust=0x852919,coral=0xee5d28;
export const iron=0x525352,shade=0x34322d,alloy=0xb8b5a1;
const {sin,cos,PI,hypot}=Math;

export function pin(kit,a,b,r,col,n=6){
  const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z,d=hypot(dx,dy),l=hypot(d,dz);
  const u=d?-dy/d:1,v=d?dx/d:0;
  const ring=(p,k)=>{
    const t=k*2*PI/n,h=r*cos(t),w=r*sin(t);
    return [p[0]+u*h-v*dz/l*w,p[1]+v*h+u*dz/l*w,p[2]+d/l*w];
  };
  for(let i=0;i<n;i++){
    const p=ring(a,i),q=ring(a,i+1),g=ring(b,i),h=ring(b,i+1);
    kit.face(p,q,h,g,col);
    kit.face(a,q,p,null,col);kit.face(b,g,h,null,col);
  }
}

function ram(kit,a,b,r){
  const p=t=>a.map((x,i)=>x+(b[i]-x)*t);
  pin(kit,a,p(.58),r,red,10);
  for(const t of [.048,.53])pin(kit,p(t),p(t+.058),r*1.14,rust,10);
  pin(kit,p(.575),b,r*.613,alloy,10);
  pin(kit,p(.932),b,r*.99,iron,8);
  for(const [x,y,z]of [a,b]){
    pin(kit,[x,y,z-.134],[x,y,z+.134],r*1.13,iron,10);
    pin(kit,[x,y,z-.15],[x,y,z+.15],r*.63,alloy,6);
  }
}

export function* lift(kit){
  const {box}=kit;
  for(const s of [-1,1]){
    const z=.688*s;
    // Both lower mounts land on the digger's existing red box section.
    const ahead=foot(.735,.592,-z),heel=foot(-.724,.592,-z);
    pin(kit,heel,[1.11,-.397,z],.083,rust);
    pin(kit,ahead,[.11,-.18,z],.078,red);
    pin(kit,ahead,[1.14,-.389,z],.052,rust);
    ram(kit,heel,[2.105,-.36,z],.082);
    // Hoses pass behind the polished rod and hang clear of the tyre.
    let last=ahead;
    for(let j=1;j<=14;j++){
      const t=j/14;
      const next=foot(.735-1.46*t,.587-.158*sin(t*PI)+.13*t,-z*.79);
      pin(kit,last,next,.021,shade,5);last=next;
    }
    const rail=.69*s;
    box(length*.5,-.286,rail,length,.136,.091,rust);
    box(length*.5,-.352,rail,length,.03,.128,red);
    for(const x of [.084,1.135,2.11,3.21,4.23,5.165]){
      box(x,-.135,rail,.112,.247,.104,red);
      pin(kit,[x,-.284,s*.715],[x,-.284,s*.774],.038,alloy);
    }
    yield;
  }
  for(const x of [.145,1.681,3.251,4.861])box(x,-.364,0,.115,.097,1.469,iron);
  for(const x of [0,length]){
    pin(kit,[x,-drum,-.855],[x,-drum,.855],.047,alloy,10);
    for(const s of [-1,1]){
      pin(kit,[x,-drum,s*.658],[x,-drum,s*.772],.114,rust,12);
      pin(kit,[x,-drum,s*.77],[x,-drum,s*.809],.079,red,10);
    }
  }
  box(length/2,-.016,0,length,.032,1.248,shade);
  box(length/2,-2*drum+.014,0,length,.028,1.246,shade);
  yield;
}
