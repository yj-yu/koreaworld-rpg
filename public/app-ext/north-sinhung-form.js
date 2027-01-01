// Local axes at Sinhung, Hamhung. All three cuts of the mapped
// building belong to tile 96,-521. The scale above ground and detail
// of the return wings are estimates. See NORTH_PHOTOS.md#sinhung.
export const site={x:48390.09,z:-260492.23,y:17.38,lat:39.91433443,angle:-29.59};
export const left=-30.02,pitch=40.53/9;
export const bay=i=>left+pitch*i;
export const front=x=>47.62+(x-left)*.00296;
export const ridge=[
  // Centre, half span, run, height under the tiles, rise and rotation.
  [-9.76,37.38,21.81,12.32,11.34,5.66,0],
  [-9.76,27.76,25.32,8.18,10.67,5.16,0],
  [-43.42,27.17,13.28,9.67,8.9,4.21,1],
  [24.41,23.19,18.77,10.28,8.94,4.59,1],
  [-7.61,-32.22,36.51,10.08,8.99,3.56,0],
  [-23.9,-1.98,23.52,7.53,8.87,2.85,1],
  [16.62,-16.33,10.13,7.19,8.88,2.86,1],
  [21.92,-1.26,11.83,10.4,8.86,3.37,0],
  [-1.99,-.34,20.26,9.15,9.24,3.72,0]
];

// The upper gable projects past the hip. The hip turns upward over
// the last two rafters at the corners of each eave.
export function slope([u,v,w,r,h,rise,turn],end,side){
  const at=(x,y,z)=>{
    x*=end;z*=side;
    return turn?[u-z,y,v+x]:[u+x,y,v+z];
  };
  const lift=t=>.88*t**6;
  const y=(a,t)=>h+rise*(.53*a+.47*a*a)+lift(t);
  const point=(t,a)=>at(t*(w-5.54*Math.min(a,.36)+1.43*Math.max(0,a-.36)),y(a,t),r*(1-a));
  const apex=point(1,1);
  return {at,point,apex,y};
}
