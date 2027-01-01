import {openings} from './north-raksan-lines.js';
import {boards} from './north-raksan-print.js';

const enamel=[0x29545b,0x416667,0x59483b,0x395361,0x467384,0x712e28];
const brick=0x894337,white=0xe6e2d8;

export function* gates(k,floor,block){
  for(const [i,[x,z,a,b,kind]]of openings.entries()){
    const m=(x+a)/2,n=(z+b)/2,r=Math.atan2(b-z,a-x),c=Math.cos(r),s=Math.sin(r);
    const w=Math.hypot(a-x,b-z)*.5,deg=r*180/Math.PI,tint=enamel[i];
    const high=Math.max(floor(x,z),floor(a,b));
    for(const dir of [-1,1]){
      const d=dir*w,u=m+c*d,v=n+s*d,y=floor(u,v),h=high-y+(kind===0?2.38:1.937);
      k.place(u,y,v,deg);
      k.box(0,h*.5-.065,0,.241,h+.156,.241,kind?0xd1ccbd:white,null,.644);
      k.box(0,.194,0,.297,.616,.294,brick);
      k.box(0,h,0,.311,.116,.309,tint);
      block(u,y-.09,v,.282,.292,h+.22,deg);
      // One leaf folded back on its hinge. The opening stays free.
      const [e,g]=[u-dir*c*.141+s*.574,v-dir*s*.141-c*.574];
      const yaw=deg-dir*6;
      k.place(e,y,g,yaw);
      k.box(0,.848,0,.087,1.532,1.127,tint,boards,.739);
      for(const lift of [.198,1.083,1.568])k.box(0,lift,0,.143,.077,1.134,tint);
      for(const j of [-1,1])k.box(0,.864,j*.522,.126,1.583,.067,0x54473b);
      k.box(dir*.057,.839,-.421,.062,.193,.056,0xb2a075);
      block(e,y,g,.138,1.139,1.685,yaw);
    }
    if(!kind){
      k.place(m,high+2.401,n,deg);
      k.box(0,0,0,2*w+.56,.163,.429,0x57473b);
      const l=w+.431;
      for(const d of [-1,1]){
        const X=l*d,v=.52*d;
        k.face([-X,0,v],[X,0,v],[X,.292,0],[-X,.292,0],
          0x716e64,[6,4,136,14]);
        k.box(X,.106,0,.088,.165,1.063,white);
        k.box(0,-.037,v,2*l+.082,.113,.096,tint);
      }
      k.box(0,.296,0,2*l+.042,.092,.13,white);
    }
    yield;
  }
  k.place(0,0,0,0);
}
