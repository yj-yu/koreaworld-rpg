import {reach} from './north-pedestrian.js';
const {sin,cos,PI}=Math;
export const hip=.243,upper=.303,lower=.271;

// Reach across the rim without moving the seat. Hold one end of
// a leaf and fold the other over it, then press with both hands.
export function kneading(T,bones,body,index){
  const get=part=>bones[index+part],limb=reach(T);
  const coat=get('upper'),head=get('head');
  const sign=index?1:-1;
  body.position.set(.801*sign,0,-.224);
  body.rotation.y=-sign*(PI*.5-.257);
  const axis=new T.Vector3(1,0,0),dir=new T.Vector3(),middle=new T.Vector3();
  const left=get('leaf-1'),right=get('leaf1');
  function turn(part){
    dir.subVectors(middle,part.position);
    part.scale.x=dir.length();
    part.quaternion.setFromUnitVectors(axis,dir.normalize());
  }
  return t=>{
    const a=t*(index?2.897:2.581)+index*.95;
    const press=(1+sin(a))*.5,fold=(1+sin(.493*a+1.312))*.5;
    const angle=.411+.137*press;
    const h=cos(angle),d=sin(angle);
    coat.position.set(0,hip,0);
    coat.rotation.x=angle;
    head.position.set(0,hip+.579*h,.579*d+.011);
    head.rotation.set(.612+.065*press,.097*cos(.5*a),.041*sin(.94*a));
    for(const s of [-1,1]){
      const arm=get('arm'+s),elbow=get('wrist'+s),hand=get('hand'+s);
      const scoop=s===sign,raise=scoop?fold:.184*(1-press);
      arm.position.set(s*.187,hip+.354*h,.354*d);
      hand.position.set(s*(.085+.046*raise)-.02*cos(a*.61),
        .244+.041*(1-press)+.049*raise,.547+.086*press-.043*raise);
      hand.rotation.set(-.224+.117*raise,.128*s,.138*s);
      get('leaf'+s).position.set(-s*.016,-.063,.041)
        .applyQuaternion(hand.quaternion).add(hand.position);
      limb(arm,elbow,hand.position,upper,lower,s*.87,-.486,-.456);
    }
    middle.lerpVectors(left.position,right.position,.5);
    middle.y+=.009+.027*fold;
    turn(left);turn(right);
  };
}
