// A through axle, iron tyres and loose boards pinned to the four
// stanchions. Draw bars pivot independently between bed and yoke.
import {rod} from './north-moorings.js';
import {line,sweep} from './north-oxen.js';
const {PI,sin,cos,atan2}=Math;
const tau=PI*2,sides=[-1,1];
const pine=0xb09a7e,oak=0x84705e,edge=0xc2ae90,wood=0x99806a;
const iron=0x514b48,rust=0x715446,cord=0xb18b55;
const radius=.538,track=.793,axle=2.352;

function wheel(k,s){
  const p=(i,r,d)=>[r*cos(i*tau/32),r*sin(i*tau/32),d];
  for(let i=0;i<32;i++){
    k.face(p(i,radius,-.039),p(i+1,radius,-.039),p(i+1,radius,.039),p(i,radius,.039),i%4?iron:rust);
    const r=radius-.027;
    k.face(p(i,r,-.039),p(i+1,r,-.039),p(i+1,r,.039),p(i,r,.039),rust);
    for(const z of [-.039,.039])k.face(p(i,r,z),p(i+1,r,z),
      p(i+1,radius,z),p(i,radius,z),i%7?0x68615a:0x928575);
  }
  sweep(k,[
    [0,0,-.123,.047,.047,iron],[0,0,-.091,.088,.088,oak],
    [0,0,0,.128,.128,wood],[0,0,.091,.088,.088,pine],
    [0,0,.123,.045,.045,iron]
  ],12,2);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    rod(k,[.099*cos(a),.099*sin(a),0],[.524*cos(a),.524*sin(a),0],
      .018,i%2?pine:oak);
  }
  k.box(0,0,s*.124,.055,.063,.03,iron);
  k.box(.027,0,s*.148,.012,.087,.013,rust);
}

function bed(k){
  k.box(0,0,0,.137,.108,1.713,oak);
  for(const s of sides){
    const z=.554*s;
    k.box(.067,.092,z,1.968,.136,.152,oak);
    for(let i=0;i<3;i++){
      const a=.249+i*.127;
      k.box(.049,a,z,1.986,.122,.06,[pine,wood,0xb6a285][i]);
      for(let j=0;j<4;j++){
        const x=.337*cos(5.11*j+i)-.444+.233*j;
        rod(k,[x,a+.032*sin(j),z+.0306*s],[x+.293,a+.023*sin(j),z+.031*s],.003,j%2?oak:edge);
      }
    }
    k.box(-.069,.593,.557*s,1.834,.058,.093,edge);
    for(const x of [-.878,.956]){
      k.box(x,.367,.618*s,.085,.511,.081,pine);
      for(const h of [.213,.534])k.box(x,h,.663*s,.034,.034,.019,iron);
    }
    if(s>0)for(const x of [-.836,.843])k.box(x,.113,0,.096,.072,1.339,oak);
  }
  for(let i=0;i<7;i++)k.box(.065,.178,(i-3)*.149,2.024,.057,.146,i%3?pine:wood);
  k.box(1.025,.283,0,.066,.162,1.13,wood);
  k.box(-.904,.347,0,.064,.304,1.12,oak);
  k.box(-.904,.517,0,.067,.037,1.12,edge);
}

function shaft(k,s){
  const rail=[[0,0,0],[.058,-.008,0],[.316,-.069,.036*s],
    [.619,-.087,.02*s],[.962,-.012,0],[1,0,0]];
  for(let i=1;i<rail.length;i++){
    const [x,y,z]=rail[i-1],[a,b,c]=rail[i];
    for(const side of sides){
      const d=.037*side;
      k.face([x,y-.052,z+d],[a,b-.052,c+d],[a,b+.052,c+d],
        [x,y+.052,z+d],pine,null,.75);
      const h=.052*side;
      k.face([x,y+h,z-.037],[a,b+h,c-.037],[a,b+h,c+.037],[x,y+h,z+.037],side>0?edge:oak);
    }
  }
  for(const x of [.025,.039,.952,.964]){
    const [,v,w]=x<.5?rail[0]:rail[5];
    k.box(x,v-.005,w,.007,.118,.084,x<.5?cord:iron);
  }
}
function yoke(k){
  for(const s of sides){
    line(k,[[0,0,0],[0,-.023,s*.201],[0,-.112,s*.326],[0,-.138,s*.653]],.058,wood);
    k.box(0,-.136,.677*s,.147,.151,.065,oak);
    for(const v of [.436,.46,.484,.508])k.box(0,-.13,v*s,.142,.139,.021,cord);
    line(k,[[0,0,.19*s],[0,-.145,.252*s],[0,-.327,.227*s],
      [.083,-.562,.18*s],[.117,-.631,0]],.012,cord);
  }
}

export function* wagon(k,part){
  part('yoke');
  yoke(k);
  for(const s of sides){
    part('shaft'+s);
    shaft(k,s);
    part('wheel'+s);
    wheel(k,s);
    yield;
  }
  part('bed');bed(k);
}

export function drive(T,j){
  const a=new T.Vector3(),b=new T.Vector3(),forward=new T.Vector3(1,0,0);
  const {bed,yoke,back}=j;
  const ends=sides.map(s=>({s,rail:j['shaft'+s],tire:j['wheel'+s]}));
  return (road,d,beam)=>{
    yoke.position.copy(beam);
    yoke.quaternion.copy(back.quaternion);
    const lo=road(axle,-track),hi=road(axle,track);
    const h=(lo+hi)*.5+radius;
    const lean=atan2(lo-hi,track*2);
    bed.position.set(axle,h,0);
    bed.rotation.set(lean,0,atan2(road(axle+.831,0)-road(axle-.831,0),1.662));
    for(const {s,rail,tire} of ends){
      tire.position.set(axle,(s<0?lo:hi)+radius,s*track);
      tire.rotation.set(lean,0,d/radius);
      a.set(0,-.132,.589*s).applyQuaternion(yoke.quaternion).add(beam);
      b.set(-.824,.105,.584*s).applyQuaternion(bed.quaternion).add(bed.position);
      rail.position.copy(a);
      b.sub(a);
      rail.scale.x=b.length();
      rail.quaternion.setFromUnitVectors(forward,b.normalize());
    }
  };
}
