// Limbs of the flown suit. The mesh is baked in the rest pose below, so the
// engine only turns each limb round its joint by what differs from it.
export const limbs=['la','ra','ll','rl'];
// x swings forward and back, z spreads (rad), as in the suit's own groups.
export const rest=Object.freeze({la:[.25,-.18],ra:[.25,.18],ll:[.05,0],rl:[.15,0]});

// Three's XYZ order without a turn round the limb: q = qx * qz
const bend=([x,z])=>{
  const a=Math.cos(x/2),b=Math.sin(x/2),c=Math.cos(z/2),d=Math.sin(z/2);
  return [b*c,-b*d,a*d,a*c];
};
export function limbTurn(name,now) {
  const [x,y,z,w]=bend(now),[a,b,c,d]=bend(rest[name]).map((v,i)=>i<3?-v:v);
  return [w*a+x*d+y*c-z*b, w*b-x*c+y*d+z*a, w*c+x*b-y*a+z*d, w*d-x*a-y*b-z*c];
}
// East, up, south to Unreal's north, east, up. The hand changes with the axes.
export const unrealTurn=([x,y,z,w])=>[z,-x,-y,w];
