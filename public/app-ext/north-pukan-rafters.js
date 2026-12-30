// Curve the foot of each roof upwards at the four corners. Keep this
// cross section for the ridge, tiles and rafter ends seen on approach.
const {min,abs}=Math;
export const charcoal=0x373a3d;
export function frame({l,r,b,f,t,from,to}){
  const across=from!=null;
  const u=(r+l)/2,v=across?(from+to)/2:(b+f)/2;
  const a=(across?to-from:r-l)*.5+.409,d=(across?r-l:f-b)*.5+.548;
  const hip=min(a*.57,d*.62),rise=.438+d*.365;
  const point=across?(x,h,z)=>[u-z,h,v+x]:(x,h,z)=>[u+x,h,v+z];
  // Two slopes, meeting midway down the hip. The crown stops short
  // of the ends and lifts slightly above the last row of ridge tiles.
  function course(i,j,row,dy=0){
    const k=abs(i),m=abs(j);
    if(row===2)return point((a-hip)*i,t+rise+.065*k+dy,0);
    const toe=row?0:.166*k*m;
    const lift=(row?.117:.158)*k**3+.06*k*m;
    return point((a-(row?hip*.287:0)+toe)*i,
      t+(row?rise*.339:.058)+lift+dy,(d*(row?.516:1)+toe)*j);
  }
  return {u,v,a,d,hip,t,rise,across,point,course};
}
