// White stone shelves and dark glazed jars sheltered by the eaves.
import {rows} from './north-raksan-rows.js';

const faces=[0x542d20,0x412d29,0x724135,0x573626];
const rock=0xa99c87;
function jar(k,x,y,z,j){
  const color=faces[j%4],h=.617-j%3*.088,r=.233-j%3*.024;
  k.barrel(x,z,[
    [y,r*.732,color],[y+h*.345,r,color],[y+h*.728,r*.911,color],
    [y+h*.863,r*.69,color],[y+h*.916,r*.676,0x291c18],
    [y+h*.927,r*.791,color],[y+h,r*.721,color]],8);
  if(j%2===1)k.barrel(x,z,[[y+h,r*.142,color],[y+h+.046,r*.18,color]],6);
}

export function* crocks(k,floor,block){
  for(const [i,side]of [[0,1],[2,-1],[3,-1],[4,1],[5,1],[14,-1],[15,1],[16,-1]]){
    const [x,,z,angle,w,d]=rows[i],a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const u=side*(w*.5-1.54),v=d*.5+.84;
    const p=x+c*u-s*v,q=z+c*v+s*u;
    const h=Math.max(floor(p-c,q-s),floor(p+c,q+s))+.162;
    k.place(p,h,q,angle);
    k.box(0,-.26,0,2.174,.497,.716,0x928677);
    k.box(0,.019,0,2.211,.069,.785,rock);
    for(let j=0;j<4;j++)jar(k,(j-1.5)*.493,.052,j%2?.022:-.032,i+j);
    block(p,h-.648,q,2.187,.743,1.139,angle);
    yield;
  }
  k.place(0,0,0,0);
}
