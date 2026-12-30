// The original Gangwon plans use metres in the rotated building frame.
// Collision boxes take that rotation but platform slopes use world axes.
export const id='hospital-kangwon-univ', angle=-.6035, top=39.7;
export const level=.16, posts=[32,41,55,62];
export const turnPoint=(u,v)=>[u*Math.cos(angle)+v*Math.sin(angle),v*Math.cos(angle)-u*Math.sin(angle)];
export const planPoint=(x,z)=>[x*Math.cos(angle)-z*Math.sin(angle),z*Math.cos(angle)+x*Math.sin(angle)];
export const garden=[-43.6,-36.5,22.8,29.3];
export const gates=[
  {name:'본관',x:-30,z:10.55,dx:0,dz:1},
  {name:'응급의료센터',x:-21.61,z:48,dx:-1,dz:0},
];

// Two adjoining descents. Their shared diagonal is where the south fall
// of the north wing intersects the west fall of the covered walk.
// The free edges disappear into both the DEM and the coarser fallback.
export function paving(){
  const west=-72, k=-60.5, a=-35.5, b=-24, east=-17.2, start=8.1, turn=18, end=51;
  const p=.08, tail=.18, q=.19, r=.205, t=.21, panels=[];
  const drop=x=>p*Math.max(0,a-x)+(tail-p)*Math.max(0,k-x);
  const joint=x=>turn+((b-x)*r-drop(x))/q;
  const panel=(pts,gx,gz,x0,z0,y0=level)=>{
    const face=pts.map(([x,z])=>[x,z,y0+(x-x0)*gx+(z-z0)*gz]);
    const [dx,dz]=turnPoint(gx,gz),[u,v]=turnPoint(x0,z0);
    const short=n=>+n.toFixed(7);
    const world=pts.map(p=>turnPoint(...p).map(short));
    panels.push({face,walk:{pts:world,slope:[y0,dz,-v,dx,-u].map(short)}});
  };
  // Retain the collinear vertices on both sides of each junction. After rotation
  // and rounding an unsplit edge can miss an exact step on the shared seam.
  panel([[a,start],[a,turn],[b,turn],[east,turn],[east,start]],0,0,0,0);
  // The last 25 m beside the wing rise 8%. The outside return tapers
  // down into the steeper bank on the parking side of the path.
  const crop=x=>start-13.1*(x-west)/(a-west);
  for(const [x,X,g] of [[west,k,tail],[k,a,p]]){
    const y=level-drop(X);
    panel([[x,start],[x,turn],[X,turn],[X,start]],g,0,X,turn,y);
    const cut=[[x,start],[X,start],[X,crop(X)]];
    if(x!==west)cut.push([x,crop(x)]);
    panel(cut,g,.23,X,start,y);
    panel([[x,turn],[x,joint(x)],[X,joint(X)],[X,turn]],g,-q,X,turn,y);
  }
  panel([[a,turn],[a,joint(a)],[b,turn]],0,-q,a,turn);
  panel([[b,turn],[b,end],[east,end],[east,turn]],0,0,0,0);
  panel([[west,joint(west)],[west,end],[b,end],[b,turn],[a,joint(a)],[k,joint(k)]],r,0,b,end);
  panel([[west,end],[b,89],[b,end]],r,-t,b,end);
  panel([[b,end],[b,89],[east,89],[east,end]],0,-t,b,end);
  return panels;
}

export function hospitalMeta(){
  const {x}=gates[1], {z}=gates[0];
  const coll=[
    {pts:[[52.4,95],[98,94.6],[98,79.6],[103.8,79.6],[103.8,60.6],[86.6,60.6],[86.6,10.6],[52.4,10.6]],h:8.4},
    [-42.68,20.4,-17.9,8.73,24.28],[20.4,34.3,-5.4,9.7,19.7],
    [-18.36,1.3,8.4,75.1,20.8],[18.2,46.6,13.8,81,35.1],
    {pts:[[-11.2,155.2],[9,154.4],[9,142.8],[15.8,142.6],[15.8,134.6],[27,134],[26,94.2],[-13,95.8]],h:12.2},
    {pts:[[1.3,40],[18.6,40],[18.6,46],[1.3,46]],h:12,low:3.7},
    [-35.2,-24.8,8.41,z,4.06],[-35.9,-24.1,8.3,12.98,4.83,angle,3.81],
    [x,-18,43,53,4.07],[-24.39,-17.8,28,65,4.83,angle,3.81],
    ...posts.map(z=>[-23.78,-22.93,z-.43,z+.43,4.1]),
    [...garden,1.8],
  ];
  return {id,r:158,far:false,near:1800,pre:300,ev:600,approxFacade:true,approxDims:true,
    emissiveNight:1.1,glb:'models/heroes/'+id+'.glb',ry:angle,coll,viewColl:coll.map((_,i)=>i),
    walkSlope:true,plat:paving().map(p=>p.walk)};
}

// Yard cells can be car stalls or trees. Keep the front walk and the
// ambulance apron open without erasing the rest of the visitor lot.
export function approaches({lat,lon},origin){
  return [[-72,30,10],[-53,19,14],[-48,43,14],[-83,33,6],[-67,11,7]].map(([u,v,r])=>{
    const [x,z]=turnPoint(u,v);
    return [+(lat-z/origin.kz).toFixed(7),+(lon+x/origin.kx).toFixed(7),r,'강원대학교병원 보행로 '+v];
  });
}
