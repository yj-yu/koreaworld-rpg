import {top,place,focus,seat} from './north-jangja-dining.js';
import {deck} from './north-jangja-berth.js';
import {tumbler} from './north-jangja-china.js';
import {reach} from './north-pedestrian.js';

const {sin,cos,PI,max}=Math;
const base=deck+.009;
export const serving=place-1.082;
export function* seats(k,add){
  add('china');
  tumbler(k,0,-.052,0);
  yield;
}

export function player(T,j,q,i){
  const left=i===1,s=left?-1:1;
  q.position.set(focus+s*seat,base,place);
  q.rotation.y=-s*PI*.5;
  const solve=reach(T),{chest,head}=j;
  const high=top-base;
  const mouth=new T.Vector3(),rim=new T.Vector3();
  return t=>{
    const wave=sin(t*1.87+2*i);
    const lift=left?0:max(0,sin(.69*t-.9))**2;
    const look=left?.305*sin(t*1.129)-.147:.266-.264*lift;
    chest.position.set(0,.544,.016+.019*wave);
    chest.rotation.set(.061+.074*lift,look*.468,.031*wave,'YXZ');
    head.position.set(0,.571,.053).applyQuaternion(chest.quaternion).add(chest.position);
    head.rotation.set(.148+.061*wave-.174*lift,look+.194*cos(.813*t),.054*wave,'YXZ');
    for(const d of [-1,1]){
      const arm=j['arm'+d],sleeve=j['sleeve'+d],hand=j['hand'+d];
      arm.position.set(.187*d,.403,.026).applyQuaternion(chest.quaternion).add(chest.position);
      const gesture=left&&d>0?max(0,sin(t*1.357+.77))**2:0;
      const sip=!left&&d<0?lift:0;
      hand.position.set(.267*d,high+.098+.218*gesture,.438+.031*gesture);
      if(!left&&d<0){
        const cup=j.china;
        cup.rotation.x=-.538*sip;
        rim.set(0,.061,-.05).applyQuaternion(cup.quaternion);
        mouth.set(0,-.061,.121).applyQuaternion(head.quaternion).add(head.position);
        cup.position.copy(hand.position);
        cup.position.y=high+.052;
        cup.position.x+=.056;
        cup.position.lerp(mouth.sub(rim),sip);
        hand.position.copy(cup.position);
        hand.position.x-=.056;
        hand.position.y+=.046*(1-sip);
      }
      hand.rotation.set(-.242*sip,.113*wave,-.192*d);
      solve(arm,sleeve,hand.position,.303,.273,1.16*d,-.192-.545*(gesture*gesture+sip*sip),-1.083);
    }
  };
}
