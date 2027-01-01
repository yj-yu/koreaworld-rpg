import {sides} from './north-chongjin-yard-paint.js';
import {offset} from './north-chongjin-rims.js';

const {atan2,sin,cos,PI}=Math;
function contact(k,w,h){
  const p=(i,f)=>[cos(i*PI/6)*w*f,0,sin(i*PI/6)*h*f];
  for(let i=0;i<12;i++){
    const a=p(i,.41),b=p(i+1,.41);
    k.face(a,b,p(i+1,1),p(i,1),0xb5b1a8,null,.357);
    k.face(a,[0,0,0],b,null,0x706a62);
  }
}
export function pads(k,add){
  for(const d of sides){
    add('tread'+d);contact(k,.189,.124);
    add('sole'+d);contact(k,.093,.187);
  }
}
function place(j,ground,x,z,angle){
  const r=sin(angle),c=cos(angle);
  const sample=(a,b)=>ground(x+a*c+b*r,z-a*r+b*c);
  const east=atan2(sample(.096,0)-sample(-.096,0),.192);
  const north=atan2(sample(0,.106)-sample(0,-.106),.212);
  j.position.set(x,ground(x,z)+.011,z);
  j.rotation.set(-north,angle,east,'YXZ');
}
export function shade(j,ground,x,z,t){
  const r=sin(t),c=cos(t);
  for(const d of sides){
    place(j['tread'+d],ground,x-d*r*offset,z+d*c*offset,-t);
    const foot=j['foot'+d].position,patch=j['sole'+d];
    place(patch,ground,foot.x+c*.065,foot.z+r*.065,PI*.5-t);
    const f=Math.max(.13,Math.min(1,1-6.18*(foot.y-patch.position.y-.086)));
    patch.scale.set(f,1,f);
  }
}
