// Share the threshold and riser count between the house worker and
// the walking surface. Measure relative to each house's front wall.
const {min,max,round,abs,cos,sin,hypot,PI}=Math;
export const depth=.268;
export const doors=[
  {span:12.5,run:7.4,x:1.523,door:1.117,offset:.53},
  {span:17.5,run:4.3,x:7.482,door:1.138,offset:.466},
  {span:18.8,run:4.3,x:8.528,door:1.035,offset:.403}
];
export function threshold(type,read){
  const {run,offset}=doors[type];
  return read(0,run+.35)+offset;
}
export function stair(type,d,read,top=threshold(type,read)){
  const {run,x,door}=doors[type],u=x*d;
  const count=min(5,max(1,round((top-read(u,run+.681))/.167)));
  const rise=max(.07,top-read(u,run+count*depth))/count;
  return {u,run,count,rise,top,half:door*.5+.106};
}

export function fitted(p,type){
  if(p?.length!==8)return;
  // Only our rectangular outlines, with the front edge first. A mapped
  // replacement or another house in the same cell keeps its usual shape.
  const dx=p[2]-p[0],dz=p[3]-p[1],width=hypot(dx,dz);
  const half=width/2,{run,span}=doors[type];
  if(dx<=0||dz>=0||abs(width-span)>.154)return;
  // SKRB is quantised a second time at 0.1 m on the way into the
  // worker. Snap the facing back to one of the four fitted alignments.
  const yaw=Math.atan2(dz,dx)*180/PI;
  const axis=yaw< -54?-70:yaw< -41.5?-42:yaw< -40?-41:-39;
  if(abs(axis-yaw)>.71)return;
  const c=cos(axis*PI/180),s=sin(axis*PI/180);
  const x=(p[0]+p[2]+p[4]+p[6])/4,z=(p[1]+p[3]+p[5]+p[7])/4;
  if(x< -30219||x> -29847||z< -26692||z> -26490)return;
  for(let i=0;i<8;i+=2){
    const u=p[i]-x,v=p[i+1]-z;
    if(abs(c*u+s*v-(i===2||i===4?half:-half))>.151 ||
       abs(c*v-s*u-(i<4?run:-run))>.151)return;
  }
  return {x,z,c,s,half,run};
}
