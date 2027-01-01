// Metres in the existing exhibition plan. x increases towards the east
// entrance and negative z points out into the plaza. The rendered mesh
// already includes turn(L, 25.8). Keep ry zero in the catalogue.
export const id = 'changwon-ceco';
export const degrees = 25.8, top = 41.5;
export const angle = degrees*Math.PI/180;
const c = Math.cos(angle), s = Math.sin(angle);
const round = x => +x.toFixed(6);
export const turnPoint = (x,z) => [round(x*c-z*s),round(x*s+z*c)];
export const planPoint = (x,z) => [x*c+z*s,-x*s+z*c];
export const groundOffset = [-2.885444,-20.14315,0]; // grid point 148140, 258280

// K-MICE 3003, 3004 and 3005 show separate 1F approaches. Door and
// post spacing and the transitions to the two game grades are estimates.
export const entrances = [
  {name:'west', x:-112,z:-58, h:2.53, flat:7.5, depth:37.4, grade:.136, width:11.95, wing:24.6,
    doors:[-117.5,-106.5], pitch:2.35, posts:[-123,-112,-101], column:-62, radius:.55, soffit:8.6},
  {name:'main', x:-40,z:-40, h:.62, flat:11.6, depth:26.4, grade:.129, width:22, wing:13.4,
    doors:[-50,-40,-30], pitch:2.4, posts:[-85,-75,-65,-55,-45,-35,-25,-15,-5,5], column:-50, radius:.25, soffit:6.6},
  {name:'east', x:56,z:-58, h:1.4, flat:6.8, depth:23.4, grade:.119, width:7.6, wing:13.4,
    doors:[56], pitch:2.32, posts:[46,64,77], column:-60, radius:.38, soffit:7.6},
];
// Yard placement caps the two original 87 m circles at 60 m. Protect
// the three approaches and the short crosswalk between main and east.
// The clearances are estimates for walking routes in the game.
export function forecourtClear({lat,lon},origin){
  const rows=[[-114,-72,30,'서문 광장'],[-42,-70,31,'정문 광장'],
    [54,-72,26,'동문 광장'],[7,-65,14,'동문 연결 보행로']];
  return rows.map(([u,v,r,name])=>{
    const [x,z]=turnPoint(u,v);
    return [+(lat-z/origin.kz).toFixed(7),+(lon+x/origin.kx).toFixed(7),r,'창원컨벤션센터 '+name];
  });
}

export const corner = [[70,-42],[84,-43],[90.7,-41.7],[97,-39],[102,-36.5],[106,-33],[108.5,-29.4],[110,-25],[111.4,40.2],[96,40.2],[96,-10],[70,-10]];
export const gateHalf = gate => 1.5*gate.pitch;
export const heightOn = ({width,wing,grade,flat,h,depth},u,v) =>
  h-grade*(Math.max(0,v-flat)+Math.max(0,Math.abs(u)-width)*(depth-flat)/wing);

// Plaza, flat door landing and two tapered returns. The same triangles
// are drawn by Blender and walked on by players, bikes and citizens.
export function approaches(g){
  const {x,z,width:w,flat:f,depth:d,grade:k,wing:t}=g;
  const out=[];
  function piece(points,du,dv){
    const [u,v]=points[0],at=points.map(([i,j])=>[x+i,z-j]);
    const pts=at.map(p=>turnPoint(...p));
    const slope=[heightOn(g,u,v),du*s-dv*c,-pts[0][1],du*c+dv*s,-pts[0][0]].map(round);
    const face=at.map(([i,j])=>[i,j,heightOn(g,i-x,z-j)]);
    out.push({face,walk:{pts,slope}});
  }
  piece([[-w,0],[w,0],[w,f],[-w,f]],0,0);
  piece([[-w,f],[w,f],[w,d],[-w,d]],0,-k);
  for(const side of [-1,1]){
    const a=w*side,b=(w+t)*side,ux=-side*k*(d-f)/t;
    piece([[a,0],[b,0],[b,f],[a,f]],ux,0);
    piece([[a,f],[b,f],[a,d]],ux,-k);
  }
  return out;
}

export function siteMeta() {
  const a = +(-angle).toFixed(4); // under a millimetre across the site
  const coll = [
    [-95,45,-25.5,48.5,22,a],[-96,70,-40,-25.5,22.6,a],
    [-130,-96,-58,45,34,a],[-130.08,-95.92,-63.18,-10,top,a,8.54],
    [45,96,-9.5,46,20.5,a],{pts:corner,h:19.5,ry:a},
    [45,70,-25.5,-9.5,11,a],[24,43,-53,-39,18,a],
    [43,80,-58,-42,22,a],[42.91,80.09,-61.12,-42,24.5,a,7.54],
    [-91.06,12.06,-51.6,-40,7.24,a,6.54],
  ];
  const box=(l,r,z,Z,h,low)=>{
    const p=[l,r,z,Z,h,a].map(round);
    if(low!=null)p.push(round(low));
    coll.push(p);
  };
  for(const g of entrances){
    const w=gateHalf(g);
    for(const x of g.doors){
      box(x-w-.22,x+w+.22,g.z-1.10,g.z+.04,g.h+3.78);
    }
    box(g.doors[0]-w-.51,g.doors.at(-1)+w+.51,g.z-1.99,g.z,g.h+3.78,g.h+3.16);
    // Leave space for the 40 cm minimum camera arm even when the
    // 35 cm player cylinder rests on the outside of a post.
    const r=Math.ceil((g.radius+.1)*10)/10;
    for(const x of g.posts)box(x-r,x+r,g.column-r,g.column+r,g.soffit);
  }
  return {id,r:179,far:false,near:2000,pre:300,ev:600,approxFacade:true,approxDims:true,
    emissiveNight:1.05,glb:'models/heroes/'+id+'.glb',ry:0,coll,yOff:0,groundOffset,
    walkSlope:true,plat:entrances.flatMap(g=>approaches(g).map(p=>p.walk)),viewColl:coll.map((_,i)=>i)};
}
