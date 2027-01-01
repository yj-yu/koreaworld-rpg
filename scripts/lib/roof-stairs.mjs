// The first tread descends from the lift. The last ends one rise
// above the main roof. Keep each rise below 16.5 cm, including
// the two ends, with pairs of treads sharing a coping stone.
export function roofStairs(k,[x,z],[dx,dz],roof,h,passage){
  const half=1.22,run=.375;
  const count=2*Math.ceil(((h-roof)/.165-1)/2);
  const y=i=>h-(i+1)*(h-roof)/(count+1);
  const p=(s,t)=>[x+dx*s-dz*t,z+dz*s+dx*t];
  const rect=(l,r,a,b)=>k.rect(l,r,a,b).map(([s,t])=>p(s,t));
  // A long flight can bridge an existing service path. Align both
  // jambs with a pair of treads so the guards share the opening.
  const low=i=>passage && i>=passage.from && i<passage.to?soffit:roof;
  const soffit=roof+(passage?.clearance??0);
  if(passage){
    const {from,to,clearance}=passage;
    if(!Number.isFinite(clearance)||!Number.isInteger(from/2)||!Number.isInteger(to/2)||from<=0||to<=from||to>=count||
       clearance<2.3||soffit>y(to-1)-.22)throw Error('Check stair opening clearance');
    const width=half+.28,a=from*run,b=to*run;
    k.face(rect(a,b,-width,width).map(([u,v])=>[u,soffit,v]),0xb1b2ab);
    for(const [s,d] of [[a,1],[b,-1]]){
      const wall=k.strip(p(s,-d*width),p(s,d*width));
      wall.surface(0,width*2,roof,soffit,0,0x49565e);
    }
  }
  const riser=k.strip(p(0,-half),p(0,half));
  for(let i=0;i<count;i++){
    const a=i*run,b=(i+1)*run,t=y(i);
    const plan=rect(a,b,-half,half);
    // The long landing edge and the shorter tread edge are rounded
    // independently in world-space Float32. Tuck 1 cm of the first
    // collider under the landing so a foot on the seam has support.
    // Keep both visible surfaces and the other risers at full pitch.
    k.volume(i===0?rect(-.01,b,-half,half):plan,low(i),t);
    k.roof(plan,t,0xaeb5b5);
    riser.surface(0,2*half,y(i+1),t,b,0x637886);
    k.roof(rect(b-.06,b-.01,-half,half),t+.012,0xe6ddbf);
  }
  // Cap the two walls just below the arrival deck. They may never
  // become a second lift stop or form a barrier at the top.
  const span=run*count;
  for(const side of [-1,1]){
    const A=side>0?half:-half-.28,B=A+.28;
    const top=i=>Math.min(h-.034,y(i)+1);
    const left=k.strip(p(0,A),p(span,A));
    const right=k.strip(p(span,B),p(0,B));
    const end=k.strip(p(0,A),p(0,B));
    for(let i=0;i<count;i+=2){
      const a=i*run,b=(i+2)*run,t=top(i);
      const plan=rect(a,b,A,B);
      k.volume(plan,low(i),t);
      k.roof(plan,t,0xacc1cb);
      left.surface(a,b,low(i),t,0,0x637886);
      right.surface(span-b,span-a,low(i),t,0,0x637886);
      const next=i+2===count?roof:top(i+2);
      if(t>next)end.surface(0,B-A,next,t,b,0x535756);
      if(i%4===2){
        const w=side>0?left:right;
        const l=side>0?a:span-b;
        w.surface(l+.12,l+.62,t-.26,t-.19,.013,k.uv('light'));
      }
    }
  }
}
