// The mapped outline has a projecting west entrance and a short
// northern wing. Only replace this estimated 10 m block. Window
// and roof styles are inferred from other buildings by the museum.
export const hall={x:-35807,z:-47099.1,angle:15.0846,y:53.08};
export function mapped({pts,h,hEst,k,flags}){
  return hEst&&k===0&&h===10&&flags===56&&pts.length===20&&
    Math.abs(pts[0]+35819.2)<.036&&Math.abs(pts[1]+47102.3)<.036;
}
export const main={x:-6.288,z:-12.438,w:6.288,d:12.49,h:3.41,rise:2.98};
export const wing={x:-3.317,z:-28.394,w:3.317,d:3.502,h:3.109,rise:1.652};
export const door={x:-13.493,z:-11.854,w:.943,d:3.942,h:3.176,rise:1.106};
export const roofs=[main,wing,door];

export const sides=[-1,1];
export function* bays(part){
  if(!part){for(const q of roofs)yield* bays(q);return;}
  if(part===door){
    for(let j=0;j<3;j++)yield [-14.479,.182,-14.205+2.338*j,1.927,2.626,0,1];
    return;
  }
  if(part===wing){
    for(let j=0;j<3;j++){
      for(const d of sides)yield [-3.317+d*3.357,1.026,-30.536+2.23*j,1.252,1.554,0,-d];
    }
    for(const u of [-5.073,-1.667])yield [u,1.132,-31.938,1.752,1.411,-1,0];
    return;
  }
  for(const d of sides){
    for(let i=-2;i<=(d<0?-1:2);i++)yield [-6.281+i*2.327,1.042,-12.436+d*12.526,1.48,1.65,d,0];
  }
  for(let j=0;j<9;j++){
    const z=-23.169+2.649*j;
    yield [.038,1.022,z,1.48,1.653,0,-1];
    if(j<3||j>6)yield [-12.612,.738,z,1.746,2.116,0,1];
  }
}
