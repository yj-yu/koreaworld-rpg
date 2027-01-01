// The longer wall at both tills faces the pumps. The two retail
// floors at w722969670 are tagged. At Wonsan the low shop replaces
// an estimated residential height on a forecourt, not a level tag.
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {counter} from './north-fuel-window.js';

export default Object.assign(office,homes);
function office(...args){
  const {pts:p,k,h,flags,hEst}=args[0];
  if(!hEst||p.length!==8)return homes(...args);
  const near=(x,z)=>Math.abs(p[0]-x)<.03&&Math.abs(p[1]-z)<.03;
  const two=k===3&&flags===28&&h===6&&near(-109358.297,-107030.602);
  if(!two&&!(k===1&&flags===24&&h===19&&near(35931.2,-174788.703)))return homes(...args);
  const u=p[0]-p[2],v=p[1]-p[3],w=Math.hypot(u,v),d=Math.hypot(p[4]-p[2],p[5]-p[3]);
  const x=(p[0]+p[4])/2,z=(p[1]+p[5])/2,angle=Math.atan2(v,u)*180/Math.PI;
  const y=args[6](x-v*d/(2*w),z+u*d/(2*w));
  const m=mason({x,y,z,angle},args),e=two?6.064:3.544;
  const trim=two?0x367991:0x437e60,grout=0xeff0df;
  m.block(0,-1.65,0,w,2.035,d,0x888780);
  m.block(0,.371,0,w,e-.371,d,two?0xe2dfcc:0xf2efde);
  m.block(0,e-.303,0,w+.374,.413,d+.374,trim);
  m.block(0,e+.057,0,w+.463,.127,d+.463,grout);
  for(const sign of [-1,1]){
    counter(m,w,d,sign,trim,two);
    if(two){
      m.block(0,3.054,sign*(d/2+.111),w+.335,.192,.295,grout);
      m.block(0,3.266,sign*(d/2+.066),w+.166,.204,.166,trim);
    }
  }
  const top=e+(two?.184:1.272);
  if(!two){
    for(const s of [-1,1]){
      const p=(i,j)=>[s*i*(w+.756)/2,top-1.219*j,s*j*(d+.764)/2];
      m.face([p(-1,1),p(1,1),p(1,0),p(-1,0)],0x469372);
      const a=w*.5*s;
      m.face([[a,e,d*s*.5],[a,e,-d*s*.5],[a,top,0]],grout);
    }
    m.block(0,top-.051,0,w+.827,.127,.252,trim);
  }
  m.hit(0,0,w,d,top);
  return true;
}
