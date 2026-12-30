// First corner, tags and height identify each mapped apartment.
// Coordinates of the shops are local to the road. Upper storeys
// and the commercial uses of the ground floors are estimates.
export const row=[
  [23570.6,-207940.406,12,8,0,-65.012,-22.745,37.14,10.11,4,11],
  [23613.699,-207945.703,12,5.5,0,-21.886,-22.79,36.48,10.04,4,11],
  [23656.5,-207951,12,8.5,2,11.268,-22.844,16.55,9.981,4,5],
  [23679.301,-207953.703,28,5,0,73.292,-22.942,94.639,9.79,3,29]
];
export const floor=3.583,pitch=2.817;
export function lot(i){
  const [,,,,,x,z,w,d,n,bays]=row[i],y=i===3?.57:.072;
  return {x,z,w,d,y,n,bays,front:z+d*.5,roof:floor+n*pitch,span:w/bays};
}
export function match({flags,k,hEst,h,pts}){
  if(!hEst||pts.length!==8)return -1;
  return row.findIndex(([x,z,f,t,q])=>k===q&&flags===f&&h===t&&
    Math.abs(pts[0]-x)<.035&&Math.abs(pts[1]-z)<.035);
}
