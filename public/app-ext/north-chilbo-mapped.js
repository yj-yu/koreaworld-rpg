// Seven outlines are already in the two coastal tiles. Match each
// by its first corner and source tags before adding its roof.
// Positions here are relative to the meeting hall, heights are ASL.
export const buildings=[
  [241635,-384641.406,28,10,1.36,.161,14.19,10.714,7.8],
  [241701.594,-384740.688,84,5,100.08,21.737,2.665,5.613,5.29],
  [241671,-384737.5,84,5.5,86.35,-6.89,2.638,4.411,7.56],
  [241687.906,-384717.188,156,5,72.81,20.387,3.106,8.552,5.25],
  [241596.906,-384533.594,84,4,-130.151,-2.321,2.49,5.91,9.86],
  [241567.594,-384516.813,84,5,-156.11,-25.012,2.312,4.71,13.16],
  [241569.094,-384489.813,84,5,-181.456,-13.857,2.704,4.881,11.36]
];
export function match({hEst,h,pts,flags,k}){
  if(!hEst||pts.length!==8)return -1;
  return buildings.findIndex(([x,z,f,t],i)=>k===(i?2:0)&&h===t&&flags===f&&
    Math.abs(pts[0]-x)<.035&&Math.abs(pts[1]-z)<.035);
}
