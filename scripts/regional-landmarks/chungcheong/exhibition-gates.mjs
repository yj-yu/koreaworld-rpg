// DCC II. Metres east, south from the existing mapped centre. The Korea
// Tourism Organization's outdoor tour (3243, 3245, 3246 and 3244) identifies
// three visitor approaches and a separate parking entrance. Dimensions here
// are fitted to the outline and the two grades, not measured on the site.
export const id = 'daejeon-convention-center-2';
export const hall = [[-64.9,-66.2],[30.5,-66.1],[30.9,-49.92],[43.5,-49.92],[42.6,6.9],[47.4,56],[-65.2,56]];
export const lobby = [[-65.2,56],[47.4,56],[49.2,76.5],[-67.1,76]];
export const anchor = [45,32,0];

const gate = (name, start, end, distance, detail) => {
  const dx = end[0]-start[0], dz = end[1]-start[1], len = Math.hypot(dx,dz);
  const tx = dx/len, tz = dz/len;
  return {name, x:start[0]+tx*distance, z:start[1]+tz*distance, tx,tz,...detail};
};
// In each frame u is right when facing the glass, v is out into the square.
export const front = (g,u,v) => [g.x+g.tx*u-g.tz*v,g.z+g.tz*u+g.tx*v];
export const local = (g,x,z) => [(x-g.x)*g.tx+(z-g.z)*g.tz,(z-g.z)*g.tx-(x-g.x)*g.tz];
export const doors = [
  gate('A',hall[5],hall[4],38.74,{
    leaves:9, pitch:2.24, posts:[-10.08,-3.36,3.36,10.08], beam:[-11.5,11.5,5.06,5.48],
    h:.62, flat:2.44, run:9.61, grade:.1015, width:10.18, wing:7.35,
  }),
  gate('B',lobby[3],lobby[2],102.1,{
    leaves:4, pitch:2.45, posts:[7.24], beam:[-16.8,8.05,4.42,5.02],
    h:.205, flat:1.16, run:25.14, grade:.0955, width:5.36, wing:16.6,
  }),
  gate('C',hall[3],hall[2],6.4,{
    leaves:2, pitch:2.41, posts:[], beam:[-6.36,6.22,3.83,6.24],
    h:1.46, flat:1.21, run:17.74, grade:.1025, width:6.65, wing:13.5,
  }),
];
export const [A,B,C] = doors;
export const centres = g => Array.from({length:g.leaves},(_,k)=>g.pitch*(k-(g.leaves-1)/2));
export const postDepth = g => g.beam[2]-.79;
export const gradeAt = (g,u,v) =>
  g.h-g.grade*Math.max(0,v-g.flat)-g.grade*(g.run-g.flat)*Math.max(0,Math.abs(u)-g.width)/g.wing;

const round = v => +v.toFixed(5);
// Collision boxes need millimetres, slope coefficients need more precision.
// Keep the walls inline with their floors under the 1500 byte packer limit.
const mm = v => +v.toFixed(3);
const plan = (g,uv) => uv.map(p=>front(g,...p).map(round));
const box = (g,u0,u1,v0,v1) =>
  [[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(uv=>front(g,...uv).map(mm));
// The same vertices drive the GLB and the game. Fan-shaped returns taper
// into both terrain layers before reaching the road. On C's west side the
// wall of the service wing continues all the way to the north corner.
export function paving(g) {
  const out = [], {width:w,flat:f,run:r,grade:k,wing:s} = g;
  function polygon(uv,du,dv){
    const pts = plan(g,uv), [u,v] = uv[0];
    const slope = [gradeAt(g,u,v),du*g.tz+dv*g.tx,-pts[0][1],du*g.tx-dv*g.tz,-pts[0][0]].map(round);
    out.push({pts,slope});
  }
  polygon([[-w,0],[w,0],[w,f],[-w,f]],0,0);
  polygon([[-w,f],[w,f],[w,r],[-w,r]],0,-k);
  for (const side of [-1,1]) {
    if (side===1 && g===C) continue;
    const edge=w*side, toe=(w+s)*side, du=-side*k*(r-f)/s;
    polygon([[edge,0],[toe,0],[toe,f],[edge,f]],du,0);
    polygon([[edge,f],[toe,f],[edge,r]],du,-k);
  }
  return out;
}
export function siteMeta() {
  const coll = [{pts:hall,h:22},{pts:lobby,h:18.6}], plat = [];
  for(const g of doors) {
    const [u0,u1,depth,low]=g.beam;
    const w=g.pitch*g.leaves/2, post=postDepth(g);
    // The vestibule projects beyond the curtain wall. Its own header and
    // the higher canopy must both constrain steep camera orbits.
    // The walking camera stops 40 cm behind a 35 cm body. Add room
    // for the lens at contact with the door hardware and round posts.
    coll.push({pts:box(g,-w-.10,w+.10,-.04,.53),h:mm(g.h+3.22)},
      {pts:box(g,-w-.28,w+.28,.03,1.19),low:mm(g.h+2.98),h:mm(g.h+3.23)},
      {pts:box(g,u0,u1,-.1,depth),low:mm(low-(g===A ? .20 : .03)),h:mm(low+.46)});
    for (const u of g.posts) coll.push({pts:box(g,u-.25,u+.25,post-.25,post+.25),h:low});
    plat.push(...paving(g));
  }
  return {
    id,r:111,far:false,near:1200,pre:300,ev:600,approxFacade:true,approxDims:true,
    emissiveNight:1.2,glb:'models/heroes/'+id+'.glb',ry:0,coll,yOff:0,
    groundOffset:anchor,walkSlope:true,plat,viewColl:coll.map((_,i)=>i),
  };
}
