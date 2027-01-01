// w509398913, facing the service road on the south of the market.
// The eaves and colours follow the street photographs. The floor
// level and partitions behind the entrance are estimates.
export const hall={x:294418.046875,z:-519825.859375,y:21.38,angle:23.232242};
export const door=-5.07;
export const pillars=[-12,-4,4,12];
export const beams=[-6,-13,-20];
export const wing=55.89;
export function matches({pts,k,hEst,h,flags}){
  if(k!==0||!hEst||flags!==20||h!==6||pts.length!==8)return false;
  const outline=[294366.6875,-519847.90625,294469.40625,-519803.8125,
    294495.40625,-519858.40625,294393.6875,-519902.90625];
  return outline.every((n,i)=>Math.abs(n-pts[i])<.013);
}
export const stairs=[[-55.85,-28.6,13],[-28.6,-12,11],[-12,12,10],[12,29,8],[29,43,5],[43,55.85,3]];
export const landing=2.383,foot=6.699;
