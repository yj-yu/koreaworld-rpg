import {reach} from './north-pedestrian.js';

const {sin,cos,min,max}=Math;
const sides=[-1,1];
export const stations=[[-4.852,-4.841],[-3.219,-7.891],[-6.364,-7.173]];
export const cycle=5.351;
const packets=19,omega=2*Math.PI/cycle;

function smooth(t){
  const a=max(0,min(1,t));
  return a*a*(3-2*a);
}

export function grains(k,add){
  for(let i=0;i<packets;i++){
    add('rice'+i);
    for(let j=0;j<5;j++){
      const a=i*4.019+j*1.323,x=.028*sin(a),z=.024*cos(a),y=.011*sin(j*5.619);
      const l=[x-.006,y,z],r=[x+.006,y,z],u=[x,y+.023,z];
      const b=[x,y-.016,z+.008];
      k.face(l,r,u,null,0xffd470);
      k.face(r,b,u,null,0xffe29a);
      k.face(u,b,l,null,0xe0ae53);
    }
  }
}

const height=t=>.844+.426*(smooth((t-.469)/1.227)-smooth((t-3.496)/1.336));
const centre=t=>.038+.072*sin(t*omega);
const depth=t=>.638-.241*(height(t)-.841);
function sample(j,t){
  const open=smooth((t-1.841)*3.26)-smooth((t-3.178)*3.37);
  const x=centre(t),y=height(t),z=depth(t);
  for(const d of sides){
    const hand=j['hand'+d];
    hand.position.set(x+d*(.052+.042*open),y,z);
    hand.rotation.set(-.233+.214*open,-d*.157,d*(.397+.256*open));
  }
  for(let i=0;i<packets;i++){
    const g=j['rice'+i],start=2.016+.058*i,dt=t-start;
    const t0=min(t,start),a=i*2.421,h=height(t0);
    const v=dt>0?-dt*(4.905*dt+.086):0;
    const top=h+.049+v-.082*(1-smooth((t-.365)*5.484));
    if(top<.756||t>3.467)g.position.set(0,.733,.598);
    else{
      const dx=(.018+.169*max(dt,0))*sin(a);
      const dz=(.014+.141*max(dt,0))*cos(a);
      g.position.set(centre(t0)+dx,top,depth(t0)+.039+dz);
      g.rotation.set(max(0,dt)*4.89,i+max(0,dt)*6.62,a);
    }
  }
}

export function motion(T,j,parent,i,read){
  const [x,z]=stations[i],h=read(x,z),solve=reach(T);
  parent.position.set(x,h,z);
  const {body,head}=j;
  for(const d of sides){
    const foot=j['foot'+d];
    if(i===2)foot.position.set(.211*d,1.583-d*.009,-.008);
    else foot.position.set(.148*d,.107,.046*d);
    j['foot'+d].rotation.y=.113*d;
  }
  const at=(p,u,y,v)=>p.set(u,y,v).applyQuaternion(body.quaternion).add(body.position);
  return time=>{
    const t=time%cycle;
    if(!i){
      const lift=height(t)-.844;
      body.position.set(.044*sin(t*omega),.791+lift*.224,.008+lift*.099);
      body.rotation.set(.617-lift*.872,.139*sin(omega*t),-.029*cos(omega*t),'YXZ');
      head.rotation.set(.541-lift*.29,.22*sin(omega*t),.038);
      sample(j,t);
    }else if(i===2){
      perched(j,time);
    }else{
      const q=.11*sin(time*1.321);
      body.position.set(q*.66,.861-.016*cos(2.642*time),.031);
      body.rotation.set(.447+.039*sin(time*1.621),.419*q,-q*.375,'YXZ');
      head.rotation.set(.29+.16*cos(time*1.683),q*1.52,-q*.212);
      for(const d of sides){
        const hand=j['hand'+d],u=sin(time*3.37+d*1.1);
        hand.position.set(q*.681+.152*d,1.559+.007*d+.028*u,.549+.051*cos(time*3.37+d));
        hand.rotation.set(.16-.18*u,-d*.113,d*.07);
      }
    }
    at(head.position,0,.541,.017);
    for(const d of sides){
      const arm=j['arm'+d],leg=j['hip'+d];
      at(arm.position,.187*d,.409,.012);
      solve(arm,j['fore'+d],j['hand'+d].position,.292,.283,d*.668,-1,-.272);
      at(leg.position,.102*d,0,0);
      solve(leg,j['calf'+d],j['foot'+d].position,.416,.401,i===2?d*1.371:d*.316,i===2?.544:0,1);
    }
  };
}


// Brace both hands on the front row and shift weight between knees.
function perched(j,time){
  const q=sin(time*1.133);
  j.body.position.set(.047*q,1.805+.009*q,-.024);
  j.body.rotation.set(.999+.014*cos(2.266*time),-.067*q,.016*q,'YXZ');
  j.head.rotation.set(.415+.112*cos(1.675*time),.37*sin(.862*time)+.17,-.027*q);
  for(const d of sides){
    const hand=j['hand'+d];
    hand.position.set(.268*d,1.524,.527-.033*d);
    hand.rotation.set(.113,-d*.11,.043*d);
  }
}
