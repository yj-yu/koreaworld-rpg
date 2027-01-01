// Keep the sand underfoot on the six existing Jangdok triangles.
// The pier deck and its higher walkways are still resolved first.
export function shoal(x,z){
  const rim=[[-90,-9],[-69,2.4],[-27,7.7],[-20,-26],[-33,-16],[-37,-12]];
  const fan=rim.map(([u,v],i)=>{
    const [a,b]=rim[(i+1)%rim.length];
    const ax=a-u,az=b-v,bx=-32-u,bz=-8-v;
    return {u,v,ax,az,bx,bz,inv:1/(ax*bz-az*bx)};
  });
  return {x0:x-90,x1:x-20,z0:z-26,z1:z+7.7,floor(wx,wz){
    let h;
    for(const {u,v,ax,az,bx,bz,inv} of fan){
      const a=wx-x-u,b=wz-z-v;
      const i=(a*bz-b*bx)*inv,j=(ax*b-az*a)*inv;
      if(i>=-1e-7 && j>=-1e-7 && i+j<=1.0000001){
        const y=.18+2.12*j;
        if(h==null||y>h)h=y;
      }
    }
    return h;
  }};
}
