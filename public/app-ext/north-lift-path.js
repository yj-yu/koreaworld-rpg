// Shared by the chair lifts at Pegaebong and Masik Pass.
// Only the cable path and the speed profile belong here.
const {PI,sin,cos,atan2,ceil,max,min,hypot,sqrt}=Math;
const facing=(a,b)=>atan2(b[0]-a[0],b[1]-a[1]);

// The same path drives the line mesh and the grips of the cabins.
// Keep the two tracks separate round each sheave, then slow the gondolas
// down under the station roof. A chair stays attached to its moving line.
export function traceCable({stops,radius,gondola,speed}){
  const last=stops.length-1,curve=[];
  const headings=stops.map((_,i)=>facing(stops[max(0,i-1)],stops[min(last,i+1)]));
  let length=0,period=0;
  function append(x,y,z,yaw,v){
    const prev=curve.at(-1);
    if(prev){
      const span=hypot(prev.x-x,prev.y-y,prev.z-z);
      length+=span;
      period+=2*span/(prev.v+v);
    }
    curve.push({x,y,z,yaw,v,time:period});
  }
  const slow=gondola ? .79 : speed;
  for(const side of [1,-1]){
    const w=side*radius;
    for(let j=0;j<last;j++){
      const p=side>0?j:last-j,q=p+side;
      const a=stops[p],b=stops[q];
      const x=a[0]+w*cos(headings[p]),z=a[1]-w*sin(headings[p]);
      const dx=b[0]+w*cos(headings[q])-x,dz=b[1]-w*sin(headings[q])-z;
      const d=hypot(dx,dz),n=max(4,ceil(d/11));
      const inner=gondola&&(j===0||j===last-1);
      const sag=inner?0:min(8,.000114*d*d);
      for(let k=0;k<n;k++){
        const t=k/n,angle=headings[p]+t*(headings[q]-headings[p]);
        const travel=j===1?t*d:j===last-2?(1-t)*d:Infinity;
        const v=!gondola?speed:inner?slow:min(speed,sqrt(slow*slow+.91*travel));
        append(x+t*dx,a[3]+(b[3]-a[3])*t-4*sag*t*(1-t),z+t*dz,angle+(side<0?PI:0),v);
      }
    }
    const i=side>0?last:0,[x,z,,h]=stops[i],angle=headings[i]+(side<0?PI:0);
    for(let k=0;k<20;k++){
      const yaw=angle-PI*k/20;
      append(x+radius*cos(yaw),h,z-radius*sin(yaw),yaw,slow);
    }
  }
  const start=curve[0];
  append(start.x,start.y,start.z,start.yaw,start.v);
  return {curve,headings,period,length};
}

export function cablePosition(path,seconds,result={}){
  const {curve,period}=path;
  const time=seconds%period;
  let i=0,j=curve.length-1;
  while(j-i>1){
    const k=(i+j)>>1;
    if(time>=curve[k].time)i=k;
    else j=k;
  }
  const a=curve[i],b=curve[j],t=(time-a.time)/(b.time-a.time);
  // Each straight portion has constant acceleration between its end speeds.
  const s=t*(2*a.v+t*(b.v-a.v))/(a.v+b.v);
  result.x=a.x+s*(b.x-a.x);result.y=a.y+s*(b.y-a.y);result.z=a.z+s*(b.z-a.z);
  let dy=b.yaw-a.yaw;
  if(dy>PI)dy-=2*PI;
  if(dy<-PI)dy+=2*PI;
  result.yaw=a.yaw+s*dy;
  return result;
}
