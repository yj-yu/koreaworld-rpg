const {atan2,PI}=Math;
export function harvest(p){
  if(p.i===1)return;
  const u=p.i===2?34:-11.25,v=p.i===2?-6.699:-22.437;
  const point=(x,y,z)=>p.to(u+x,y,v+z);
  const [x,,z]=point(0,0,0),[dx,,dz]=point(1,0,0);
  const angle=atan2(dz-z,dx-x);
  return {u,v,x,z,point,angle,turn:angle*180/PI};
}
