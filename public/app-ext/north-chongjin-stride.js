import {circuit,lap} from './north-chongjin-circuit.js';

const {floor,sin,cos,atan2,PI}=Math;
const period=lap/109,stance=.59;
export const lead=1.788;
export function gait(s){return 2*PI*s/period;}
function planted(s,d){
  const [x,z,t]=circuit(s),side=d*.111;
  return [x+lead*cos(t)+side*sin(t),z+lead*sin(t)-side*cos(t),t];
}
// Stance is a fixed point on the pavement. Only the airborne foot
// advances to its next mark, easing off the toe and onto the heel.
export function step(bone,ground,s,d,still){
  const q=s/period+(d>0?.5:0),t=q-floor(q);
  const start=still?s+d*.069:s+(stance*.5-t)*period;
  let [x,z,a]=planted(start,d),rise=0,pitch=0;
  if(!still&&t>stance){
    const v=(t-stance)/(1-stance),f=v*v*(3-2*v);
    const [u,w,b]=planted(start+period,d);
    x+=(u-x)*f;z+=(w-z)*f;a+=(b-a)*f;
    rise=.089*sin(PI*v);
    pitch=.263*sin(2*PI*v)*sin(PI*v);
  }
  const c=cos(a),r=sin(a);
  const grade=(u,v)=>ground(x+c*u+r*v,z+r*u-c*v);
  const gradeX=atan2(grade(.149,0)-grade(-.063,0),.212);
  const gradeZ=atan2(grade(0,.054)-grade(0,-.054),.108);
  const h=Math.max(grade(0,0),grade(-.063,0)+.063*gradeX,
    grade(.16,0)-.16*gradeX);
  bone.position.set(x,h+.096+rise,z);
  bone.rotation.set(pitch-gradeX,PI/2-a+d*.056,gradeZ,'YXZ');
}
