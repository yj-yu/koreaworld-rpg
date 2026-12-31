import {glass,night} from './north-kowon-paint.js';

const grey=0xd0d0ca,lead=0x929491;
// Three broad panes flank the stairs on one side and two on the
// other. Clip the grille uprights and rails against the splayed jambs.
export function octagon(k,x,y,w,h,lit){
  const b=w*.5,a=h*.5,chamfer=.441,z=.154;
  const shape=[[-b+chamfer,-a],[b-chamfer,-a],[b,-a+chamfer],
    [b,a-chamfer],[b-chamfer,a],[-b+chamfer,a],[-b,a-chamfer],[-b,-a+chamfer]];
  const point=(i,e,r=1)=>[x+shape[i%8][0]*r,y+shape[i%8][1]*r,e];
  for(let j=0;j<8;j++){
    k.face(point(j,.079),point(j+1,.079),point(j+1,z),point(j,z),0x7d8880);
    k.face(point(j,z,1.081),point(j+1,z,1.081),point(j+1,z),point(j,z),0xdad6c6);
    k.face(point(j,z,1.081),point(j,.041,1.081),point(j+1,.041,1.081),point(j+1,z,1.081),lead);
    k.face(point(j,.078),point(j+1,.078),[x,y,.078],null,lit?0x979479:0x38413e);
  }
  k.front(x,y,.087,w-chamfer*2,h-.042,lit?0xb7b59d:0xb3bcb7,lit?night:glass);
  for(const d of [-1,1]){
    k.front(x+d*(b-chamfer*.5),y,.087,chamfer*.993,h-chamfer*2,0xb1bcb8,lit?night:glass);
  }
  for(const j of [-1,0,1]){
    const v=.664*j;
    const span=b-Math.max(0,Math.abs(v)-a+chamfer);
    k.box(x,y+v,z-.009,2*span,.043,.076,grey);
  }
  for(let j=-3;j<=3;j++){
    const u=j*b*.289;
    const span=a-Math.max(0,Math.abs(u)-b+chamfer);
    k.box(x+u,y,z-.013,j%2?.041:.029,span*2,.039,j%2?grey:lead);
  }
}
