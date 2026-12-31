// A short landing, stone treads cut into the slope, and two low
// cheeks. Measure each doorway separately on the active terrain.
import {sides,step} from './north-onjong-plots.js';
import {stone} from './north-onjong-paint.js';

const width=1.454,tread=.334;
const plaster=0xf2e5d0,stonework=0xb2a390,cap=0xe2d8c6;
const toe=.064;

function rise(k,u,v,lo,hi,a,b){
  const col=0xb4a691;
  k.face([u-a,lo,v+b],[u+a,lo,v+b],[u+a,hi,v+b],[u-a,hi,v+b],col);
  k.face([u-a,hi,v+b],[u+a,hi,v+b],[u+a,hi,v],[u-a,hi,v],cap);
  for(const t of sides){
    const x=u+t*a;
    k.face([x,lo,v],[x,lo,v+b],[x,hi,v+b],[x,hi,v],col);
  }
}

export function stair(k,wing,level,solid){
  const {x,z}=wing;
  const a=z+.49,b=z+2.44;
  let count=3;
  const end=()=>b+count*tread;
  for(;count<18;count++){
    const low=Math.min(level(x,end()),level(x-width,end()),level(x+width,end()));
    if((-low-toe)/count<.167)break;
  }
  const bottom=end(),base=Math.min(...[-width,0,width].map(i=>level(x+i,bottom)));
  const drop=(-base-toe)/count;
  rise(k,x,a,-3.815,0,width,b-a);
  for(let i=0;i<count;i++)rise(k,x,b+i*tread,-3.815,-drop*(i+1),width,tread);
  for(const s of sides){
    const u=x+s*(width+.141);
    k.box(u,-1.52,(a+b)/2,.29,3.854,b-a,stonework,stone);
    k.box(u,.411,(a+b)/2,.349,.099,b-a+.058,plaster);
    const high=.4,low=.4-count*drop;
    for(const t of sides){
      const edge=u+t*.145;
      k.face([edge,-3.481,bottom],[edge,-3.481,b],[edge,high,b],[edge,low,bottom],stonework,stone);
    }
    k.face([u-.145,low,bottom],[u+.145,low,bottom],[u+.145,high,b],[u-.145,high,b],plaster);
    k.front(u,(low-3.481)/2,bottom,.29,low+3.481,stonework,stone);
    solid(u,(a+bottom)/2,.28,bottom-a,.414);
  }
  return (u,v)=>{
    if(v<a||v>bottom||Math.abs(u-x)>width)return;
    const stair=-drop*Math.min(count,Math.max(0,Math.floor((v-b)/tread)+1));
    return Math.max(stair,level(u,v));
  };
}

export function base(k,{x,w,z},s,solid){
  for(const i of [0,1,3])k.box(x,i*step-.063,0,w*2+.094,.171,z*2+.131,plaster);
  for(const t of sides){
    for(let i=0;i<8;i++)for(let j=0;j<3;j++){
      const u=x+w*((i+.5)*.25-1);
      k.front(u,-.802-1.451*j,t*(z+.093),t*w*.25,1.451,0x9e9084,stone);
    }
    solid(x+t*w*.716,z+.592,3.13,1.198,8.482);
  }
  const a=x+s*(w+.045);
  k.face([a,-4.321,z],[a,-4.321,-z],[a,-.095,-z],[a,-.095,z],0xa5998e,stone);
  solid(x,z+.267,5.18,.544,8.7);
}
