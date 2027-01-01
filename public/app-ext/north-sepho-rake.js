// The working edge follows the pasture, the return stroke is above it.
// Model the tines level in a separate part from the inclined handle.
import {rod} from './north-moorings.js';
import {reach} from './north-pedestrian.js';

const {sin,cos,sqrt,atan2,PI}=Math;
const bark=0xa4724b,ash=0xe1c08a,iron=0x59534b;
export const position=[-7.742,29.332,-.31,1,'rake'];

export function rake(k,part){
  // Three small bands of cut grass bend in succession as the
  // teeth pass across them, then lift again on the return stroke.
  for(let i=0;i<3;i++){
    part('swath'+i);
    for(let d=0;d<71;d++){
      const z=.312*sin(d*12.047+i),w=.013+.005*cos(d);
      const h=.061+.052*(sin(5*d+i)+1),v=.083*cos(3*d+i);
      k.face([0,-.006,z-w],[0,-.006,z+w],
        [v,h,z+.072*sin(d)],null,[0xc0ab59,0xa49945,0x888c37,0x98a839][d%4]);
    }
  }
  part('shaft');
  rod(k,[0,0,0],[0,1.722,0],.017,ash);
  for(const y of [.023,1.648])k.box(0,y,0,.048,.109,.048,bark);
  part('comb');
  k.box(0,0,0,.072,.068,.715,bark);
  for(let i=-5;i<=5;i++)k.box(0,-.087,.065*i,.023,.138,.019,iron);
}

export function raking(T,j,parent,ground){
  const [u,v,yaw]=position,c=cos(yaw),s=sin(yaw),y=ground(u,v);
  parent.position.set(u,y,v);parent.rotation.y=-yaw;
  const height=(x,z)=>ground(u+x*c-z*s,v+x*s+z*c)-y;
  const reachTo=reach(T),up=new T.Vector3(0,1,0),dir=new T.Vector3();
  const {hair,coat,shaft,comb}=j;
  const limbs=[-1,1].map(d=>{
    const x=.119*d,z=.161*d,boot=j['boot'+d];
    boot.position.set(x,height(x,z)+.094,z);
    boot.rotation.z=atan2(height(x+.152,z)-height(x-.067,z),.219);
    return {d,boot,leg:j['leg'+d],cuff:j['cuff'+d],
      arm:j['arm'+d],sleeve:j['sleeve'+d],grip:j['grip'+d]};
  });
  return t=>{
    const angle=2*PI*t/3.927,r=.5+.5*cos(angle),lift=.135*Math.max(-sin(angle),0)**2;
    const x=.84+.625*r,z=.45+.11*r;
    const dx=-.41-.235*r,dz=-.462;
    dir.set(dx,sqrt(1-dx*dx-dz*dz),dz);
    for(let i=0;i<3;i++){
      const p=j['swath'+i],a=.912+.198*i;
      const k=Math.min(1,Math.max(0,(a-x+.096)*5.5));
      const bend=k*Math.max(0,1-lift*9);
      p.position.set(a,height(a,.517),.517);
      p.rotation.z=.188+1.106*bend;
    }
    comb.position.set(x,height(x,z)+.157+lift,z);
    comb.rotation.x=atan2(height(x,-.33+z)-height(x,.33+z),.66);
    shaft.position.copy(comb.position);
    shaft.quaternion.setFromUnitVectors(up,dir);
    coat.position.set(-.059+.086*r,.797-.026*r,.008);
    const lean=.183+.334*r;
    coat.rotation.z=-lean;
    const attach=(o,x,h,z)=>o.position.set(x,h,z).applyQuaternion(coat.quaternion).add(coat.position);
    attach(hair,.037,.579,0);
    hair.rotation.set(.037*cos(t*2),-.26+.1*sin(angle),-.412-.17*r);
    for(const {d,boot,leg,cuff,arm,sleeve,grip}of limbs){
      leg.position.copy(coat.position);leg.position.z+=.092*d;
      reachTo(leg,cuff,boot.position,.386,.369,1,0,.139*d);
      attach(arm,.032,.443,.174*d);
      grip.position.copy(shaft.position).addScaledVector(dir,d<0?1.484:1.166);
      grip.quaternion.copy(shaft.quaternion);
      reachTo(arm,sleeve,grip.position,.297,.28,-.4,-1,.44*d);
    }
  };
}
