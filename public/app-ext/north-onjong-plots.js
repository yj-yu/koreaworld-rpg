// Two entrances per long block, stepped with the hillside. Match
// only these eight estimated roofs in the home worker. The centres
// and axes below come from the tile polygons. Heights are estimates.
export const plots=[
  [-13916.3,-181696,-13893.525,-181712.348,-51.653,26.393,7.572,324.38,323.61,0],
  [-13846.6,-181784.09,-13827.6,-181794.25,-49.123,19.177,7.597,320.79,320.86,1],
  [-13910,-181766.09,-13891.025,-181776.25,-49.067,19.193,7.578,324.1,322.96,2],
  [-13933.7,-181776.59,-13914.3,-181786.348,-48.358,19.941,7.742,326.31,324.25,3],
  [-13957.5,-181785.91,-13938.175,-181795.625,-48.361,19.904,7.742,328.69,326.62,4],
  [-13982.6,-181796.41,-13963.225,-181806.125,-48.361,19.904,7.779,329.49,327.53,5],
  [-14009.1,-181806.41,-13989.7,-181816.125,-48.307,19.92,7.76,329.56,328.34,6],
  [-13880.8,-181743.2,-13861.4,-181752.902,-48.254,19.9,7.741,321.5,320.73,7]
].map(([u,v,x,z,angle,w,d,left,right,index])=>({
  u,v,x,z,angle,w,d,left,right,index
}));
export const sides=[-1,1];
export const step=2.838,eaves=3*step+.057;

export function house({pts,h,hEst,flags,k}){
  if(!hEst||h!==10||k!==0||flags!==24||pts.length!==8)return;
  return plots.find(({u,v})=>Math.abs(pts[0]-u)<.044&&Math.abs(pts[1]-v)<.044);
}

export function wing(p,s){
  const w=p.w*.5;
  return {x:w*s,z:p.d-.912,w,y:s<0?p.left:p.right};
}
