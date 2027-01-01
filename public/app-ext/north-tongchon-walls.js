// Clockwise from the long wing to the short one. The chord of the
// door bay is twice as wide as either of its neighbours. The wing
// faces are tangent at the two ends of the quarter circle.
export const doors=7;
const r=8.72,points=[[-r,-25.16]];
for(let i=1;i<5;i++)points.push([-r,-25.16+5.032*i]);
for(const a of [0,15,30,60,75,90]){
  const t=a*Math.PI/180;
  points.push([-r*Math.cos(t),r*Math.sin(t)]);
}
points.push([6.82,r],[13.64,r],[13.64,-2.63],[7,-2.63],[2.25,-7.06],
  [2.25,-15.62],[4.68,-15.62],[4.68,-25.16]);
export const outline=points;
export const bays=points.map(([x,z],i)=>{
  const [u,v]=points[(i+1)%points.length],w=Math.hypot(u-x,v-z);
  const c=(u-x)/w,s=(v-z)/w,a=Math.atan2(s,c)*180/Math.PI;
  return {i,x:(x+u)*.5,z:(z+v)*.5,c,s,a,w,round:i>=5&&i<10,
    end:i===0||i===11};
});
export const floors=[1.39,4.91,8.129];
export const curb=11.45;
export function span({round,w,end,i}){
  return round?w-(i===doors?.43:.376):w-(end?1.71:1.171);
}
