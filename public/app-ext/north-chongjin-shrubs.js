import {source} from './north-kimchaek-kit.js';
import {around} from './north-chongjin-circle.js';
import {leaf,tips} from './north-chongjin-beds.js';

const {cos,sin,PI,abs}=Math;
function clipped(k,x,y,z,w,h,r,art){
  const at=(i,d,f)=>{
    const a=i*PI/4+.41,wave=1+.046*sin(3*a);
    return [x+cos(a)*d*w*wave,y+f*h,z+sin(a)*d*w*wave];
  };
  for(let i=0;i<8;i++){
    k.face(at(i,.47,-.117),at(i+1,.47,-.117),at(i+1,.91,.273),at(i,.91,.273),
      0xbdb48e,art,.42);
    k.face(at(i,.91,.273),at(i+1,.91,.273),at(i+1,1,.568),at(i,1,.568),
      0xe4e2bb,art,.56);
    k.face(at(i,1,.568),at(i+1,1,.568),at(i+1,.641,.921),at(i,.641,.921),
      0xf5f5f4,art,.79);
    k.face(at(i,.641,.921),at(i+1,.641,.921),[x,y+h,z],null,0xf7fafc,art);
    for(let j=0;j<3;j++){
      const p=i+r(),a=.431+.442*r(),d=1-(a-.49)**2*2;
      k.face(at(p-.221,d*.913,a),at(p+.221,d*.913,a),at(p,d+.093,a+.098),
        null,0xe7f8c0,art,.67);
    }
  }
}
export function* shrubs(k,read,block){
  k.place(0,0,0,0);
  const random=source(13817);
  for(let j=0;j<4;j++){
    for(let a=0;a<11;a++){
      const t=j*PI/2+.278+a*.1015;
      if(abs(t-.684)<.091||abs(PI-.684-t)<.091)continue;
      const [x,z]=around(t,.822);
      const w=.45+random()*.077,h=.62+random()*.182;
      const y=read(x,z);
      clipped(k,x,y,z,w,h,random,a%4?leaf:tips);
      block(x,y,z,w*1.521,w*1.522,h,t*180/PI);
      if(a%2===0)yield;
    }
  }
}
