// Concrete pavers between the islands, tire arcs and joint sealant.
const {cos,sin,floor,min,abs,hypot}=Math;
export const mix=[5,184,334,112],grate=[347,184,152,43],porcelain=[347,235,152,61];
export function forecourt(u,v,g){
  const x=u*5,y=v*2,i=floor(x),j=floor(y);
  const a=x-i,b=y-j,seed=67*i+37*j;
  const space=min(a,b,1-a,1-b);
  const chip=space<.011+g*.0007;
  const wave=9*sin(seed)+g*1.15+2*sin(196*u+cos(5*v)*13);
  const stain=hypot((a-.47-.21*cos(seed))*1.45,b-.53-.24*sin(seed))<
    .071+.079*sin(4*seed)+.0027*g+.021*cos(a*46);
  const arc=abs(hypot(2.26*u+.2,1.92-v)-1.89);
  const mark=abs(arc-.127)<.046;
  const q=(chip?103:space<.025?194:stain?134:mark?164:184)+wave;
  return [q+4,q+1,q-9];
}
export function grid(u,v,g){
  const a=(u*31)%1;
  const lip=v<.111||v>.889||a<.347;
  const b=lip?82+g+(a<.102?28:0):30+g;
  return [b+7,b,b-6];
}
export function glazed(u,v,g){
  const a=(u*8)%1,b=(v*3)%1;
  const line=min(a,b,1-a,1-b);
  const q=(line<.044?137:line<.089?251:221)+g*.64+sin(u*12-v*5)*9;
  return [q-6,q,q-11];
}
