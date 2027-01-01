// Pukan-dong, Kaesong. The way numbers below start with 108009.
// Fit each cluster to its footprint, with a small setback from the
// mapped eaves. Wall positions, roof pitches and doorways are inferred.
const {sin,cos,PI}=Math;
const angle=-11.77,c=cos(angle*PI/180),s=sin(angle*PI/180);
const lots=new Map();
function add(id,X,Z,h,n,u,v,y,yaw,rooms){
  const x=-37608.54+c*u-s*v,z=-45333.26+s*u+c*v;
  lots.set(id,{id,X,Z,h,n,u,v,y,yaw,x,z,angle:angle+yaw,rooms});
}
// Rectangles run west to east in each house frame. An extra pair
// of bounds on a wing extends the roof into the adjoining main roof.
function hall(l,r,b,f,t=2.84,from,to){
  return {l,r,b,f,t,from,to};
}
function wing(l,r,b,f,t){
  return hall(l,r,b,f,t,b-1.31,f);
}
add(2652,-37615.801,-45347.398,5.5,20,.26,-7.88,44.9,4.8,[
  hall(-4.61,4.61,-6.67,-2.19,3.04),
  wing(-4.61,-2.03,-2.19,4.12,2.87),
  wing(2.03,4.61,-2.19,4.12,2.88),
  hall(-4.61,4.61,4.12,6.3,2.65)
]);
add(2660,-37628.398,-45338,4,10,-15.95,-6.08,45.12,4.5,[
  hall(-2.37,2.37,-2.25,2.25,2.71)
]);
add(2661,-37636.898,-45338,4,14,-22.88,-6,45.39,4.4,[
  hall(-3.99,3.99,-3.79,.34,2.96),wing(-3.99,-.36,.34,4,2.76)
]);
add(2663,-37645.301,-45332.398,4,12,-32.67,-2.68,45.58,9,[
  hall(-3.99,3.99,-3.23,.34,2.86),wing(-3.99,-.84,.34,3.27,2.69)
]);
add(2664,-37654.5,-45327.898,4,8,-41.7,-6.12,45.42,15,[
  hall(-3.35,3.35,-2.64,2.64)
]);
add(2401,-37621.102,-45324.5,4,8,-9.28,8.88,45.36,-8,[
  hall(-4.01,4.01,-3.09,3.09,3.13)
]);
add(2402,-37633.699,-45322.801,5.5,16,-20.28,8.52,45.53,-8.7,[
  hall(-5.55,5.55,-4.05,.14,2.95),wing(-5.55,-2.82,.14,3.96,2.81),
  wing(1.96,5.55,.14,4.64,2.78)
]);
add(2412,-37642.898,-45320.102,4,8,-34.15,8.92,45.75,-2,[
  hall(-1.77,1.77,-2.73,2.73,2.73,-2.73,2.73)
]);
add(2413,-37652.602,-45317.801,4,12,-42.52,9.71,45.84,-2.5,[
  hall(-3.31,3.31,-3.48,-.54,2.75),wing(-3.31,-.8,-.54,3.64,2.63)
]);
add(2383,-37606.5,-45331.398,4,12,6.38,4.48,44.94,-5,[
  hall(-3.82,3.82,-2.26,2.22,2.87)
]);
add(2381,-37595.301,-45327.102,5.5,12,16.26,10.93,44.71,11.5,[
  hall(-4.94,4.94,-6.66,-1.43,2.95),wing(2.37,4.94,-1.43,6.84,2.82)
]);
add(2380,-37581,-45332.301,5.5,12,31.98,9.6,44.27,14.5,[
  hall(-5.33,5.33,-6.66,-2.08,2.9),wing(2.14,5.33,-2.08,6.82,2.76)
]);
add(2459,-37576.301,-45343.602,5.5,12,41.87,-3.38,43.85,-.9,[
  hall(-7.89,7.89,.19,2.96,2.77),
  hall(2.32,7.89,-3.24,.19,2.95,-3.24,1.47)
]);
export const court=lots.get(2652);
export const street=[...lots.values()];

export function match({pts,k,hEst,h,flags}){
  if(!hEst||flags!==160||k!==2)return;
  return street.find(q=>q.h===h&&q.n===pts.length&&
    Math.abs(pts[0]-q.X)<.045&&Math.abs(pts[1]-q.Z)<.045);
}
