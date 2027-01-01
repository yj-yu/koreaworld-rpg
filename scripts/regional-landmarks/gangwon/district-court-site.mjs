// Dimensions in metres, east and south, matching the original regional plan.
// Geometry, camera walls and walking triangles share the same approach.
export const id='civic-chuncheon-district-court';
export const top=18.55, door=4.5, landing=-1.26;
export const posts=[.35,8.65];
export const path={left:-3,right:11,front:7,turn:17,run:46,west:28,east:15,grade:.144};
export const wall=[-30.9,30.8,-9.4,7,13.1,-33.1];
export const beds=[[-13,-9.4,10,13.5,-2.06],[9.95,15.7,15.25,22.4,-.52],[9.3,15.7,22.4,24.7,-.95],[8.94,15.7,24.7,27.2,-1.39],[8.54,15.7,27.2,29.6,-1.77]];
// Keep the tactile walk clear past the existing 48 m site exclusion.
// Existing neighbours, parking along the flanks and Gongji-ro remain.
export function approachClear({lat,lon},origin){
  return [[55,10],[70,10],[80,6]].map(([z,r])=>[
    +(lat-z/origin.kz).toFixed(7),+(lon+door/origin.kx).toFixed(7),r,'춘천지방법원 보행로 '+z]);
}
export const offset=[.275949,9.9732,-2.7];
// The detailed terrain has a ridge centred under the entrance and its
// back wall. Tie just those five nodes to (66690, -33370). Leave the
// sampled anchor and the flatter offline surface unchanged.
export const grade=[66,-34,6896,[[-209,15],[-104,13],[-103,16],[1,11],[2,15]],1];

export function aprons(){
  const {left:a,right:b,front,turn:t,run:d,west,east,grade:k}=path;
  const pieces=[];
  function panel(pts,dx,dz){
    const h=(x,z)=>landing+dx*(x-(dx>0?a:b))+dz*(z-t);
    const slope=[landing,dz,-t,dx,dx>0?-a:-b];
    pieces.push({face:pts.map(([x,z])=>[x,z,h(x,z)]),walk:{pts,slope}});
  }
  panel([[a,front],[a,t],[b,t],[b,front]],0,0);
  panel([[a,t],[a,t+d],[b,t+d],[b,t]],0,-k);
  for(const [x,y,s] of [[a,a-west,.2],[b,b+east,-.18]]){
    const rect=[[x,front],[x,t],[y,t],[y,front]], tri=[[x,t],[x,t+d],[y,t]];
    panel(s>0?rect.reverse():rect,s,0);
    panel(s>0?tri.reverse():tri,s,-k);
  }
  return pieces;
}

export function courtMeta(){
  const [w,e,n,z,u,v]=wall;
  const coll=[
    [w,e,n,z+.32,13.25],[u,e,v,n,13.25],
    [-1.25,10.25,7,7.65,2.89],[1.61,7.39,7.46,8.06,1.92,0,1.51],[-4.14,13.14,6.9,14,4.2,0,2.8],
    ...posts.map(x=>[+(x-.68).toFixed(2),+(x+.68).toFixed(2),12,13.32,2.94]),
    [-5.4,-1.45,14.84,17.89,1.72],[-5.64,-1.22,14.55,18.22,1.72,0,1.13],
    ...beds.map(([a,b,c,d,h])=>[a,b,c,d,+(h+.51).toFixed(2)]),
    [11.25,12.25,18,19.1,6.3],[-11.75,-10.8,11,12,1.57],
  ];
  for(let i=0;i<8;i++){
    if(i===4)continue; // The middle pier starts above the portico.
    const x=w+.72+(e-w-1.44)*i/7, r=[0,3,7].includes(i)?.69:.5;
    coll.push([+(x-r).toFixed(2),+(x+r).toFixed(2),z,z+.75,11.62]);
  }
  return {id,r:66,far:false,near:1500,pre:300,ev:600,approxFacade:true,approxDims:true,
    emissiveNight:1.05,glb:'models/heroes/'+id+'.glb',ry:0,coll,groundOffset:offset,
    walkSlope:true,plat:aprons().map(p=>p.walk),viewColl:coll.map((_,i)=>i)};
}
