import {slab,stone} from './north-kowon-paint.js';

const main=[[-9.417,7.443],[3.15],[.06],[-37.31,-18.6,0,18.6,37.31]];
export const portals=i=>main[i];

export function landing(k,a,id,u,read,block){
  const {x,y,front}=a;
  const wide=id===1;
  const v=front+(wide?.789:.321),width=wide?4.218:3.103;
  const w=width*.5,ramp=wide?.716:.424,inner=w-ramp;
  const flat=wide?1.291:.816,tread=wide?.388:.352;
  const h=y+(wide?.719:id===3?.296:.368);
  let count=2,step;
  for(;count<11;count++){
    const z=v+flat+tread*count+.037;
    step=(h-Math.max(read(x+u-w,z),read(x+u+w,z),read(x+u,z))-.109)/count;
    if(step<.138)break;
  }
  k.place(x+u,h,v,0);
  const length=count*tread;
  // The two side strips follow the same rise as the concrete
  // stairs. Their bottom edges meet the pavement.
  const box=(z,d,b,j)=>{
    k.box(0,b-.652,z,width,1.22,d,0xa9a295,stone);
    k.box(0,b-.026,z,width+.025,.052,d+.025,0xbdbab1,slab);
    k.front(0,b-.027,z+d/2+.018,width,.057,j%2?0xd2cfc1:0xcac9bb);
  };
  box(flat*.5-.046,flat+.092,0,0);
  for(let j=0;j<count;j++)box(flat+(j+.5)*tread,tread,-step*(j+1),j+1);
  for(const s of [-1,1]){
    const point=(b,t,l=0)=>[s*b,.03-step*count*t+l,flat+t*length];
    const left=s<0?w:inner,right=s<0?inner:w;
    k.face(point(left,1),point(right,1),point(right,0),point(left,0),0xcac3b4,slab);
    k.face(point(w,1),point(w,0),point(w,0,-.198),point(w,1,-.198),0x8d8a80);
    k.face(point(inner,0),point(inner,1),point(inner,1,-.214),point(inner,0,-.214),0x999386);
    k.box(s*(inner+ramp*.5),-.026,flat*.5,ramp,.112,flat,0xc5bdb1,slab);
    if(wide){
      k.face(point(w-.039,1,.018),point(w-.039,0,.018),
        point(w-.146,0,.018),point(w-.146,1,.018),0x807e75);
    }
  }
  block(x+u,y-.273,v-(wide?.382:.141),3.03,wide?.795:.313,3.798);
  return function floor(p,q){
    const i=Math.abs(p-x-u),j=q-v-flat;
    if(i>w+.008||j< -flat-.175||j>length+.003)return;
    if(i>=inner)return h+.03-step*count*Math.max(0,j/length);
    return h-step*Math.max(0,Math.min(count,Math.ceil(j/tread)));
  };
}
