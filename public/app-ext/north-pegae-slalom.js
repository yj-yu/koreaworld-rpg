// Parallel, disjoint lanes around OSM downhill way 202491785.
// Integrate work by gravity, running friction and quadratic drag along
// the sampled surface. Limit lateral acceleration and brake in advance
// of a tight turn rather than snapping to the corner's target speed.
const {sin,cos,PI,sqrt,min,max,hypot}=Math;
const gravity=9.81;
const count=880,start=-739.64,end=-31.332;
const pitch=(end-start)/count;
const ramp=t=>max(0,min(t,1));

export function* lane(ground,side){
  const x=i=>start+i*pitch;
  const v=new Float32Array(count+1),y=new Float32Array(count+1);
  const speed=new Float32Array(count+1),lean=new Float32Array(count+1);
  const time=new Float32Array(count+1),step=new Float32Array(count+1);
  const period=side===1?61.2:68.5;
  for(let i=0;i<=count;i++){
    const u=x(i),a=u-start;
    const f=ramp((u+406)/227);
    const sweep=4.719-1.92*f;
    const phase=a*PI*2/period+1.613*side;
    v[i]=-29.042-a*.07726+7.295*side+sin(phase)*sweep;
    y[i]=ground(u,v[i]);
    if(i)step[i]=hypot(pitch,v[i]-v[i-1],y[i]-y[i-1]);
    if(i%200===199)yield;
  }
  let energy=2.65**2;
  for(let i=0;i<=count;i++){
    const p=max(1,min(count-1,i));
    const slope=(v[p+1]-v[p-1])/(2*pitch);
    const bend=(2*v[p]-v[p-1]-v[p+1])/(pitch*pitch*(1+slope*slope)**1.5);
    const maxV2=min(13.18**2,5.28/max(.001,Math.abs(bend)));
    if(i)energy+=2*gravity*(y[i-1]-y[i]-.054*step[i])-.024*step[i]*energy;
    speed[i]=energy=max(2.8**2,min(energy,maxV2));
    lean[i]=bend;
  }
  // Here the speed array still holds the square of the speed.
  speed[count]=1.84**2;
  for(let i=count-1;i>=0;i--)speed[i]=min(speed[i],speed[i+1]+4.28*step[i+1]);
  for(let i=0;i<=count;i++){
    lean[i]=Math.atan(lean[i]*speed[i]/gravity);
    speed[i]=sqrt(speed[i]);
    if(i)time[i]=time[i-1]+2*step[i]/(speed[i-1]+speed[i]);
  }
  const duration=time[count];
  function sample(t,o){
    let a=0,b=count;
    while(b-a>1){
      const m=(a+b)>>1;
      if(time[m]<t)a=m;else b=m;
    }
    const f=ramp((t-time[a])/(time[b]-time[a]));
    const s=f*(2*speed[a]+f*(speed[b]-speed[a]))/(speed[a]+speed[b]);
    const l=max(a-2,0),r=min(b+2,count);
    const dv=((v[r-1]-v[l])*(1-s)+(v[r]-v[l+1])*s)/((r-l-1)*pitch);
    o.u=x(a)+s*pitch;o.v=v[a]+s*(v[b]-v[a]);
    o.speed=speed[a]+f*(speed[b]-speed[a]);
    o.lean=lean[a]+s*(lean[b]-lean[a]);
    o.du=1/sqrt(1+dv*dv);o.dv=dv*o.du;
    o.fade=ramp(min(o.u-start,end-o.u)/6.6);
    return o;
  }
  return {duration,sample};
}
