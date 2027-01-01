// Two sides on either side of the lane's net. Local +z is forward.
// The initial stance and the planted position are separate so the
// back row has to move to receive the ball.
const rad=Math.PI/180;
export const formation=[
  [-6.27,-2.246,69],[-2.95,-.62,54],[-2.274,2.687,111],[-6.817,1.742,102],
  [6.187,2.143,-108],[3.107,.693,-128],[2.248,-2.431,-69],[6.856,-1.768,-79]
];
export const gravity=9.81,radius=.105;
export const lift=.408;
export const scale=[.981,1.009,1.044,.953,.978,.966,1.033,1.013];
// Contact centres relative to the ankles for a pass, set or tip.
// The lead hand reaches to the right of the hitter's shoulder.
export const touch=[[0,1.05,.671],[0,1.907,.269],[.189,1.911,.329]];
const moves=[
  [0,-5.74,-2.583,63,1.339],
  [1,-2.56,-.348,29,1.348],
  [2,-1.475,2.556,86,.914],
  [4,5.743,2.036,-119,1.408],
  [5,2.721,.517,-153,1.312],
  [6,1.548,-2.225,-47,.938],
  [3,-6.19,1.923,68,1.493],
  [1,-3.142,-.144,32,1.257],
  [2,-1.296,2.693,53,.917],
  [7,6.179,-2.173,-68,1.379],
  [5,2.497,.641,-141,1.426],
  [6,1.359,-2.378,-89,.892]
];
export const beats=[],byPlayer=formation.map(()=>[]);
let start=0;
for(const [j,[who,x,z,turn,span]]of moves.entries()){
  const kind=j%3,a=turn*rad,c=Math.cos(a),s=Math.sin(a),f=scale[who];
  const [u,h,v]=touch[kind];
  const e={who,x,z,a,kind,span,start,bx:x+(u*c+v*s)*f,bz:z+(v*c-u*s)*f,
    by:h*f+(kind===2?lift:0)};
  beats.push(e);byPlayer[who].push(e);start+=span;
}
export const period=start;

export function pulse(x,lo,hi){
  const u=Math.min(1,Math.max(0,(x-lo)/(hi-lo)));
  return u*u*(3-2*u);
}
export function since(now,e){
  const t=now-e.start;
  return t>period*.5?t-period:t<-period*.5?t+period:t;
}
// Parametric projectile through the two hand contacts. This has a
// continuous position even across the last strike back to player 0.
export function flight(t,ball){
  let j=beats.length-1;
  while(j>0&&beats[j].start>t)j--;
  const a=beats[j],b=beats[(j+1)%beats.length];
  const dt=t-a.start,k=dt/a.span;
  ball.set(a.bx+(b.bx-a.bx)*k,a.by+(b.by-a.by)*k+gravity*.5*dt*(a.span-dt),
    a.bz+(b.bz-a.bz)*k);
  return j;
}
