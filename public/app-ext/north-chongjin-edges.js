// Offsets in the station's reference frame, measured from the
// railway page. Positive x points towards the north end of the hall.
// The second and third tracks converge at the southern throat.
const near=[[-146,-25.92],[-73,-26.84],[-.83,-27.8],[66,-29.24],[132,-30.62],[156,-31.12]];
const second=[[-159,-32.72],[-139,-33.18],[-71,-33.81],[-2,-34.54],[65,-35.86],[156,-37.68]];
const third=[[-159,-43.06],[-109.25,-46.7],[-55.13,-47.64],[-.98,-48.67],[156,-50.37]];
export const from=-144,to=144,step=4;
export const start=-15.765,gate=.28;

function lerp(a,b,t){return a+(b-a)*t;}
function offset(p,x){
  for(let j=1;j<p.length;j++){
    const [a,h]=p[j-1],[b,k]=p[j];
    if(x<=b)return lerp(h,k,(x-a)/(b-a));
  }
  return p[p.length-1][1];
}
function section(x,island,land){
  const a=island?offset(third,x)+2.813:offset(near,x)+2.847;
  const b=island?offset(second,x)-2.814:start;
  const z=(a+b)*.5;
  const edge=land(x,z);
  const rise=Math.max(edge+.326,land(x,a)+.098,land(x,b)+.098);
  const h=island?rise:lerp(gate,rise,Math.max(0,Math.min(1,(Math.abs(x)-36)/12)));
  return [x,a,b,h];
}
export function edge(island,land){
  const points=[];
  for(let x=from;x<=to;x+=step)points.push(section(x,island,land));
  function profile(x){
    const i=Math.max(0,Math.min(points.length-2,Math.floor((x-from)/step)));
    const a=points[i],b=points[i+1],t=(x-a[0])/step;
    return [lerp(a[1],b[1],t),lerp(a[2],b[2],t),lerp(a[3],b[3],t)];
  }
  return {points,profile};
}
