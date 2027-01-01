// Individual pairs of leaves set along three stems. Each sprig
// fits between the cabbage cutouts and the bottom of the sheet.
export const sprigs=[[328,166,46,21],[381,166,46,21],[435,166,46,21]];
const {cos,sin,abs}=Math;

function leaflet(x,y,a,w,l){
  const u=(x*cos(a)+y*sin(a))/l;
  const v=(x*sin(a)-y*cos(a))/w;
  return u*u+v*v<1;
}

function tips(u,v,g,seed){
  const z=1-v,x=u*2.19-.98;
  if(z<.078||z>.977)return;
  let wood=false;
  for(let i=-1;i<=1;i++){
    const c=.085+i*.593+.11*sin(seed+i);
    const X=x-(.031+z*.843)*c;
    const h=.877-i*i*.169+.057*sin(14*c+seed);
    if(abs(X)<.029&&z<h)wood=true;
    for(let j=0;j<4;j++){
      const s=.189+h*j*.194;
      for(const side of [-1,1]){
        const t=side*.678+.211+c*.271;
        if(leaflet(X-.134*side,z-s-.064,t,.081,.181)){
          const k=112+28*z+g*1.771+21*cos(17*s+side*4.271+seed);
          return [k*.817,k,k*.552];
        }
      }
    }
  }
  if(wood)return [101+g,86+g,62+g];
}

export function* twigs(paint){
  for(const [i,part] of sprigs.entries())yield* paint(part,(u,v,g)=>tips(u,v,g,i*2.48));
}
