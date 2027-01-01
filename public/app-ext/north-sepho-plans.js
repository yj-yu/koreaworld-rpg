// OpenStreetMap w956266578 to w956266583. Three C-shaped barns,
// each with a smaller house on the open side. The recorded corners
// identify the buildings. Eaves, pen divisions and heights are estimates.
const {sin,cos,PI}=Math;
const x=33360.812174,z=-112738.657551,angle=53.9547941;
const c=cos(angle*PI/180),s=sin(angle*PI/180);
function lot(u,y,v,width,depth,yaw,i,house=false){
  return {x:x+c*u-s*v,y,z:z+s*u+c*v,angle:angle+yaw,
    u,v,width,depth,yaw,i,house};
}
export const barns=[
  lot(-61.6,644.12,.1,42.66,18.38,0,0),
  lot(0,645.31,0,42.75,18.36,0,1),
  lot(62.4,646.31,.7,42.82,18.16,.3,2)
];
export const homes=[
  lot(-62,644.12,-20.2,16.24,8.77,0,0,true),
  lot(-1,645.31,-20.5,16.72,9.21,3.6,1,true),
  lot(60.9,646.31,-20.4,17.32,8.62,-1.2,2,true)
];
export const aisle=4.99,eaves=3.37,peak=5.36,span=11.927;
const outlines=[
  [33304.301,-112800.297,21.5,1,barns[0]],
  [33332.199,-112804.703,6,2,homes[0]],
  [33340.5,-112750.602,14.5,0,barns[1]],
  [33368.301,-112756.203,9.5,2,homes[1]],
  [33376.801,-112700.102,16.5,1,barns[2]],
  [33404.301,-112705.898,9,2,homes[2]]
];

// Fall back to ordinary buildings if these estimates get surveyed.
export function match({pts,k,hEst,h,flags}){
  if(!hEst)return;
  for(const [a,b,top,type,q]of outlines){
    if(k!==type||h!==top||flags!==(q.house?140:12)||pts.length!==(q.house?8:16))continue;
    if(Math.abs(pts[0]-a)<.045&&Math.abs(pts[1]-b)<.045)return q;
  }
}
