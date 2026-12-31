import {reach} from './north-pedestrian.js';
import {valve,grip} from './north-unhung-pump.js';
import {sides} from './north-unhung-palette.js';

export const period=7.94;
const {min,max,sin,cos,PI}=Math;
function rise(t){
  const x=min(1,max(0,t));
  return x*x*(3-2*x);
}
export function water(T,j,ground){
  const limb=reach(T),{chest,head,wand}=j;
  const axis=new T.Vector3(0,0,1),dir=new T.Vector3();
  const start=new T.Vector3(),end=new T.Vector3(),tip=new T.Vector3();
  const at=(p,q,x,h,z)=>p.set(x,h,z).applyQuaternion(q.quaternion).add(q.position);
  const hose=[],drops=[];
  for(let i=0;i<8;i++)hose.push(j['hose'+i]);
  for(let i=0;i<12;i++)drops.push(j['drop'+i]);
  for(const d of sides){
    const foot=j['foot'+d];
    foot.position.set(.137*d,.11+.0011*d,.069*d);
    foot.rotation.set(-.0185,.115*d,0,'YXZ');
  }
  function tube(){
    at(start,chest,...valve);at(end,wand,0,.037,-.098);
    for(let i=0;i<hose.length;i++){
      const p=hose[i],t=(i+1)/hose.length;
      p.position.copy(start);
      const q=1-t;
      at(start,chest,...valve);
      start.lerp(end,t);
      start.x+=q*t*(.86-.127*t);
      start.y-=q*t*1.511;
      dir.subVectors(start,p.position);
      p.scale.z=dir.length();p.quaternion.setFromUnitVectors(axis,dir.normalize());
    }
  }
  function stream(t){
    at(tip,wand,0,-.156,.392);
    const speed=.313,g=9.81;
    const span=(Math.sqrt(speed*speed+2*g*(tip.y-ground))-speed)/g;
    for(let i=0;i<drops.length;i++){
      const dt=(t/span+i/12)%1*span,release=t-dt;
      const p=drops[i].position;
      if(release<1.6||release>=5.63){
        p.copy(tip);p.y+=.013;
        continue;
      }
      // Trace each droplet from the previous nozzle position. Its
      // height is constant during the sweep over the pot.
      const sweep=sin(release*4*PI/period-.471),theta=.012+.052*sweep;
      const forward=.392*cos(.128)-.156*sin(.128);
      p.set(.206+.044*sweep+forward*sin(theta)+.218*dt*cos(2.4*i),
        tip.y-dt*(speed+g*dt*.5),
        .431+forward*cos(theta)+dt*(.309+.242*sin(2.4*i)));
    }
  }
  return t=>{
    const phase=t*2*PI/period;
    const lower=rise((t-.6)/.982)-rise((t-5.853)/1.324);
    const sweep=sin(2*phase-.471),check=rise((t-4.55)/1.1)-rise((t-6.55)/.951);
    chest.position.set(.016+.015*sweep,.919-.047*lower,-.024-.029*lower);
    chest.rotation.set(.082+.343*lower,.133*check+.044*sweep,-.025*lower,'YXZ');
    at(head.position,chest,0,.576,.037);
    head.rotation.set(.338+.366*lower,.147*sweep-.137*check,.04*check,'YXZ');
    wand.position.set(.206+.044*sweep,1.158-.124*lower,.313+.118*lower);
    wand.rotation.set(.218*lower-.09,.012+.052*sweep,0,'YXZ');
    j.hand1.position.copy(wand.position);j.hand1.rotation.set(.194,-.086,0);
    const left=j['hand-1'];
    at(left.position,chest,...grip);left.rotation.set(-.166,.187,.071);
    for(const d of sides){
      const arm=j['arm'+d],hip=j['hip'+d];
      at(arm.position,chest,.19*d,.397,0);
      limb(arm,j['cuff'+d],j['hand'+d].position,.297,.259,d,-.187,-.591);
      at(hip.position,chest,.104*d,0,0);
      limb(hip,j['calf'+d],j['foot'+d].position,.439,.41,.137*d,0,1);
    }
    tube();stream(t);
  };
}
