import {reach} from './north-pedestrian.js';
const {PI,cos,sin}=Math;
export const upper=.317,lower=.281;

// Both pairs of hands work from targets on the fork and hub. Convert
// each target to the mechanic's own frame before solving the elbows.
export function adjust(T,joints,body,i){
  const get=id=>joints[i+id];
  const limb=reach(T);
  const yaw=i?PI-.16:.136;
  const c=cos(yaw),s=sin(yaw),x=i?-.764:-.723,z=i?.709:-.689;
  body.position.set(x,0,z);body.rotation.y=yaw;
  const hip=.302,coat=get('shirt'),head=get('head');
  const wrench=joints.key;
  return t=>{
    const phase=t*2.143;
    const angle=-.552+.638*sin(phase);
    const tuck=i?.637+.13*sin(phase*.447):.646+.086*sin(phase-.782);
    const h=cos(tuck),d=sin(tuck);
    coat.position.set(0,hip,0);
    coat.rotation.x=tuck;
    head.position.set(0,hip+.581*h,.581*d+.017);
    head.rotation.set(tuck+.189+.031*sin(phase),.07*cos(.58*phase),.04*sin(phase));
    if(!i){
      wrench.position.set(-.602,.293,-.115);
      wrench.rotation.z=angle;
    }
    for(const side of [-1,1]){
      const arm=get('arm'+side),elbow=get('wrist'+side),hand=get('hand'+side);
      arm.position.set(.194*side,hip+.354*h,.354*d);
      const hold=(a,b,e)=>{
        hand.position.set((a-x)*c-(e-z)*s,b,(a-x)*s+(e-z)*c);
      };
      if(!i&&side===-1){
        hold(-.602-.139*cos(angle),.293-.139*sin(angle),-.147);
        hand.rotation.set(.312,.031,angle);
      }else{
        if(i&&side===1)hold(-.645,.304+.008*sin(phase*.4),.136);
        else hold(-.537,.514+.039*sin(phase*.52+i),i?.114:-.118);
        hand.rotation.set(.503,.089*side,.213*side);
      }
      limb(arm,elbow,hand.position,upper,lower,side*.91,-.234,-.458);
    }
  };
}
