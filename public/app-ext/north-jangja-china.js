import {rod} from './north-moorings.js';

export const cup=[-.141,-.402];
const white=0xe8e9dd,tea=0x9c5a32,blue=0x496b87,silver=0xb4b5b2;
const {sin,cos}=Math;
export function tumbler(k,x,y,z,tone=tea){
  k.barrel(x,z,[[y,.038,white],[y+.021,.039,blue],[y+.033,.041,white],
    [y+.106,.055,blue],[y+.113,.056,white],[y+.113,.048,tone],
    [y+.099,.046,tone]],10);
}
function bowl(k,x,y,z,size,fill){
  const r=size;
  k.barrel(x,z,[[y,r*.49,silver],[y+.025,r*.48,blue],[y+.049,r*.662,white],
    [y+.091,r*.932,white],[y+.116,r,blue],[y+.116,r-.01,white],
    [y+.097,r*.89,fill]],12);
}
export function* crockery(k,x,y,z){
  tumbler(k,x+cup[0],y,z+cup[1]);
  for(const s of [-1,1]){
    const c=x+.421*s;
    bowl(k,c,y,z+.029,.136,0xe7e1c8);
    for(let i=0;i<9;i++){
      const a=i*2.392,d=.088*Math.sqrt(i/9);
      k.box(c+d*sin(a),y+.118-.0027*i,z+.029+d*cos(a),.063,.037,.057,0xf3ecdc);
    }
    for(const t of [-1,1])rod(k,[c-.139*s,y+.018,z-.208+t*.019],
      [c+.168*s,y+.018,z-.208+t*.016],.0076,silver);
    yield;
  }
  for(const [a,b,c,d] of [[-.135,.128,0xc04626,0xffb547],[.143,.119,0x557344,0x96a652],
    [.145,-.164,0x8c4636,0xd8b456]]){
    bowl(k,x+a,y,z+b,.123,c);
    for(let i=0;i<8;i++){
      const r=(i+1)*.009,t=i*2.295;
      k.box(x+a+r*cos(t),y+.127-.0024*i,z+b+r*sin(t),.062,.043,.052,i%2?c:d);
    }
  }
}
