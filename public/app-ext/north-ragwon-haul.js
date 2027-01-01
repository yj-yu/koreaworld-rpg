import {bend,quayY} from './north-ragwon-quay.js';
import {reach} from './north-pedestrian.js';
const {sin,cos,min,max,PI}=Math;
const smooth=t=>{const f=min(1,max(0,t));return f*f*(3-2*f);};
const signs=[-1,1];

// Both wrists follow grips on the same head ring. The shoulders
// travel with the life jacket, the soles stay planted on the planks.
export function haul(T,j,other){
  const solve=reach(T),wrist=new T.Vector3();
  const {jacket,cap,cage}=j;
  function pin(bone,x,y,z){
    bone.position.set(x,y,z).applyQuaternion(jacket.quaternion).add(jacket.position);
  }
  return seconds=>{
    const t=((seconds+(other?2.541:0))%(other?7.39:6.61))/(other?7.39:6.61);
    const up=smooth((t-.046)/.362)-smooth((t-.631)/.326);
    const check=sin(t*2*PI),drift=.02*check;
    cage.position.set(drift,.688+.568*up,.993-.041*up);
    cage.rotation.set(.038*sin(4*PI*t),0,.036*check);
    jacket.position.set(.012*check,.807+.048*up,.112-.031*up);
    jacket.rotation.set(.889-.383*up,.038*sin(2*PI*t),-.017*check);
    pin(cap,0,.619,.031);
    cap.rotation.set(.917-.436*up,.143*cos(2*PI*t),-.047*check);
    for(const s of signs){
      const arm=j['upper'+s],sleeve=j['lower'+s],glove=j['glove'+s];
      pin(arm,s*.199,.421,.029);
      wrist.set(s*.182,.029,0).applyQuaternion(cage.quaternion).add(cage.position);
      glove.position.copy(wrist);
      glove.rotation.set(.116,-s*.173,0);
      solve(arm,sleeve,wrist,.35,.34,.833*s,-.81,-.37);
    }
  };
}

// The quay ends are fixed. Recalculate the two vectors from those
// bollards to the moving bitts instead of translating the entire line.
export function ride(T,hull,stern,bow,floats,offset,land){
  const aft=bend(-11)+29.32-offset,fore=bend(11)+29.32-offset;
  const up=new T.Vector3(0,1,0),delta=new T.Vector3();
  const low=quayY(land,-11)+.335,high=quayY(land,11)+.335;
  function rope(j,x,ax,ay,az){
    j.position.set(ax,ay,az);
    delta.set(x,1.717,.228).applyQuaternion(hull.quaternion)
      .add(hull.position).sub(j.position);
    j.scale.y=delta.length();
    j.quaternion.setFromUnitVectors(up,delta.normalize());
  }
  return (t,calm)=>{
    const a=calm?0:1;
    const h=sin(1.36*t)*.041+sin(2.13*t)*.013;
    hull.position.set(.019*a*cos(t),h*a,.041*a*sin(.72*t));
    hull.rotation.set(.013*a*cos(1.6*t),.005*a*cos(.76*t),.008*a*sin(t));
    rope(stern,-4.915,-11,low,aft);
    rope(bow,4.975,11,high,fore);
    for(let i=0;i<floats.length;i++){
      const f=floats[i],q=t*1.74-.571*i;
      f.position.y=.039*a*sin(q);
      f.rotation.x=.127*a*cos(q);
    }
  };
}
