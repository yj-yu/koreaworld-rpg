export const curtain=[4,305,166,84],mirror=[178,305,151,84],tiles=[337,305,157,84];
const {sin,cos,min,abs}=Math;
export function wall(u,v,g){
  const a=u*11%1,b=v*6%1,e=min(a,b,1-a,1-b);
  const l=184+(e<.041?-40:e<.092?16:0)+8*cos(u+v*3.2)+g*.389;
  return [l+11,l+22,l-4];
}
// Reflected hills, a second dark line of trees and folded drapes.
function glass(u,v,g,flag){
  const a=(1-v)*28+48+9*cos(u*5+v)+g*.262;
  const hill=v>.399+.082*sin(u*7.51)-.04*cos(9*v+3*u);
  const trees=v>.541+.066*cos(18*u)+.021*sin(173*u);
  const shade=flag&&abs(u-.49)>.33-.226*v+.022*sin(v*6);
  if(shade){
    const d=a*.411+23*sin(44*u+4*v)+7*sin(133*u)+g;
    return [127+d,135+d,108+d];
  }
  if(trees)return [a-31,a-4,a-17];
  if(hill)return [a-8,a+15,a+7];
  return [a+16,a+43,a+52];
}
export function* windows(paint){
  yield* paint(tiles,wall);
  yield* paint(curtain,(u,v,g)=>glass(u,v,g,true));
  yield* paint(mirror,glass);
}
