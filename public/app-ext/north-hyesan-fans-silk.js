// A silk streamer hangs from the other hand. Bends share a row
// of vertices, including the pale edge near the free end.
const {sin,cos,exp,ceil,max}=Math;
export const knots=10;
export const gap=.102;
export function silk(k,add){
  for(let j=0;j<knots;j++)add('bow'+j);
  function p(i,j){
    const w=j===0?.012:j===1?.047:.112;
    return [i*.5*w,j,(1-Math.abs(i))*.012+(i%2?.012:0)];
  }
  for(let j=1;j<knots;j++)for(let i=-2;i<2;i++){
    k.face(p(i,j),p(i+1,j),p(i+1,j-1),p(i,j-1),j===9?0xf5aac3:
      i%2?0xf593bc:0xffb1cc,null,.915);
  }
}

export function flutter(T,q){
  const joints=Array.from({length:knots},(_,j)=>q['bow'+j]);
  const p=joints.map(()=>new T.Vector3());
  const old=p.map(v=>v.clone()),a=new T.Vector3(),b=a.clone(),step=a.clone();
  let last=-Infinity,interval=.01;
  function link(dt,t){
    const air=dt/interval*exp(-dt*3.87);interval=dt;
    p[0].add(step);
    for(let i=1;i<knots;i++){
      a.subVectors(p[i],old[i]).multiplyScalar(air);
      old[i].copy(p[i]);
      p[i].add(a);
      p[i].x+=dt*dt*(.267*sin(4*t+.831*i)+.361);
      p[i].y-=dt*dt*9.81;
      p[i].z+=dt*dt*(1.339*cos(3.68*t-i*.367)+.74);
      p[i].x=max(.391,p[i].x);
      p[i].y=max(.054,p[i].y);
    }
    for(let r=0;r<5;r++)for(let i=1;i<knots;i++){
      b.subVectors(p[i],p[i-1]);
      const n=max(.00001,b.length());
      b.multiplyScalar((1-gap/n)*(i===1?1:.5));
      p[i].sub(b);if(i>1)p[i-1].add(b);
    }
    for(let i=1;i<knots;i++){
      b.subVectors(p[i],p[i-1]).setLength(gap);
      p[i].copy(p[i-1]).add(b);
    }
  }
  return (time,hand,still)=>{
    const d=time-last;last=time;
    if(d<0||d>.29||still){
      for(let j=0;j<knots;j++){
        p[j].copy(hand);p[j].y-=j*gap;
        old[j].copy(p[j]);
      }
    }else if(d>0){
      const n=ceil(100*d);
      step.subVectors(hand,p[0]).multiplyScalar(1/n);
      for(let i=0;i<n;i++)link(d/n,time-d+(i+1)*d/n);
    }
    for(let i=0;i<knots;i++){
      joints[i].position.copy(p[i]);joints[i].position.y+=gap*i;
      joints[i].rotation.y=.21+.57*sin(3.1*time-i*.56);
    }
  };
}
