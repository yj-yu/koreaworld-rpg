// The cart follows two straight stretches and a turn in each headland.
// Travel and bearing keep counting through the start of a new lap.
const {PI,cos,sin,floor,hypot,min,max}=Math;
export const radius=10.713,near=.527,centre=near-radius;
export const north=-9.27,south=22.449;
const run=south-north,turn=PI*radius;
export const lap=2*(run+turn);
export function locate(path,dist){
  let n=floor(dist/lap),d=dist-n*lap;
  const a=n*2*PI-PI*.5;
  let x=near,z=south,t=0;
  if(d<=run)z-=d;
  else if(d<=run+turn){
    t=(d-run)/radius;
    x=centre+radius*cos(t);z=north-radius*sin(t);
  }else if(d<=2*run+turn){
    t=PI;x=centre-radius;z=north+(d-run-turn);
  }else{
    t=PI+(d-2*run-turn)/radius;
    x=centre+radius*cos(t);z=south-radius*sin(t);
  }
  path.x=x;path.z=z;path.angle=t+a;
  path.c=sin(t);path.s=-cos(t);
  return path;
}

export function distance(x,z){
  return hypot(x-centre,max(0,north-z,z-south))-radius;
}

// Ramp over the existing kerb at each field entrance. On the
// road itself the worker supplies a ten centimetre crown.
function ease(p){
  const t=min(1,max(0,p));
  return t*t*(3-2*t);
}
export function level(x){
  const bank=.248*ease((x+8.535)/3.607);
  return .046+bank-.194*ease((x+3.146)/1.975);
}
export function onTrack(x,z){
  return x< -1.171&&(x<centre||z<=north||z>=south)&&Math.abs(distance(x,z))<=2.462;
}
