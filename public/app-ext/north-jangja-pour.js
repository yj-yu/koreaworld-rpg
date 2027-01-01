import {reach} from './north-pedestrian.js';
import {focus,place,top} from './north-jangja-dining.js';
import {serving} from './north-jangja-place.js';
import {spout,grips} from './north-jangja-pot.js';
import {cup} from './north-jangja-china.js';
import {deck} from './north-jangja-berth.js';

const {sin,cos,PI,max,sqrt}=Math;
const smooth=v=>v<=0?0:v>=1?1:v*v*(3-2*v);

export function pour(T,j,q){
  const soil=deck+.009;
  q.position.set(focus,soil,serving);
  const level=top-soil+.097;
  const solve=reach(T),tip=new T.Vector3();
  const {chest,head,urn,flow}=j;
  return t=>{
    const p=t%8.8,carry=smooth((p-.5)/1.38)*smooth((6.96-p)/1.479);
    const tilt=smooth((p-1.882)/1.17)*smooth((5.448-p)/1.258);
    const drip=smooth((tilt-.74)/.212);
    const turn=.103*carry+.743*tilt;
    const sway=.056*sin(t*1.15),lean=.057+.107*carry+.023*tilt;
    chest.position.set(.008*sway,.873+.006*cos(t*2),.026*carry);
    chest.rotation.set(lean,-.105*carry+.036*sway,.013*sin(2*t),'YXZ');
    head.position.set(0,.597,.071).applyQuaternion(chest.quaternion).add(chest.position);
    head.rotation.set(.157+.214*carry,-.217*carry+.205*(1-carry)*sin(t),.02*sin(t));
    urn.rotation.x=turn;
    tip.fromArray(spout).applyQuaternion(urn.quaternion);
    const y=1.072+.086*carry-.031*tilt+.008*sin(t*2.42);
    const drop=max(.01,y+tip.y-level),drift=.129*sqrt(2*drop/9.81);
    // Track the lip of the kettle through its rotation. Only start
    // the stream once it is over the cup.
    const target=place-serving+cup[1]-drift-tip.z;
    urn.position.set(sway*(1-carry)+cup[0]*carry,y,.327*(1-carry)+carry*target);
    if(drip>.001){
      flow.position.copy(urn.position).add(tip);
      flow.scale.set(drip,drop/.18,drift/.023);
    }else{
      flow.position.copy(urn.position);
      flow.scale.setScalar(.001);
    }
    for(const d of [-1,1]){
      const arm=j['arm'+d],sleeve=j['sleeve'+d],hand=j['hand'+d];
      arm.position.set(.181*d,.409,.018).applyQuaternion(chest.quaternion).add(chest.position);
      hand.position.fromArray(grips[d<0?0:1]).applyQuaternion(urn.quaternion).add(urn.position);
      hand.rotation.set(turn,0,d*PI*.283);
      solve(arm,sleeve,hand.position,.303,.273,.851*d,-1,-.37);
    }
  };
}
