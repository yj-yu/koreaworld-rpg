// Ipal-ri. OpenStreetMap ways 812680663 through 812680676.
// Preserve the two rows and the slope between them. The farm gateway,
// the mix of homes and sheds and the roof details are interpretations.
const c=Math.cos(Math.PI/36),s=-Math.sin(Math.PI/36);
const row=[];
function plot(id,X,Z,h,flags,u,v,y){
  const x=61510+c*u-s*v,z=-328150+s*u+c*v;
  row.push({id,X,Z,h,flags,u,v,y,x,z,angle:-5,
    shed:id===667||id===672,side:id%3===2?1:-1});
}
plot(663,61432.301,-328163.813,4.5,156,-68.44,-15.98,1294.8);
plot(664,61412.102,-328139.594,7.5,80,-90.72,6.32,1291.67);
plot(665,61434.398,-328141.688,7,152,-68.33,6.22,1291.75);
plot(666,61459.102,-328144.594,6,156,-43.42,5.49,1291.95);
plot(667,61481.301,-328145.906,6.5,140,-21.19,6.13,1291.84);
plot(668,61457.199,-328165.906,5.5,140,-43.45,-15.89,1295.06);
plot(669,61479.602,-328167.688,4.5,80,-20.98,-15.73,1295.13);
plot(670,61508.602,-328170.813,5,156,8.16,-16.37,1294.89);
plot(671,61531.199,-328173.5,4,156,30.88,-17.08,1294.74);
plot(672,61511,-328149.188,6.5,152,8.63,5.43,1291.79);
plot(673,61533.199,-328151.594,7,152,30.93,4.97,1291.69);
plot(674,61555.801,-328153.813,6,152,53.72,4.75,1291.39);
plot(675,61553,-328178,7,152,53.01,-19.61,1294.66);
plot(676,61576.5,-328181.406,7.5,120,76.74,-20.94,1293.68);

export const plots=row;
export function match({pts,k,hEst,h,flags}){
  if(!hEst||k!==2||pts.length!==8)return;
  return plots.find(t=>t.h===h&&t.flags===flags&&
    Math.abs(pts[0]-t.X)<.045&&Math.abs(pts[1]-t.Z)<.045);
}
