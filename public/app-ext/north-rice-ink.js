// Paint one sheet for the whole season. The grain heads are on
// their own strip so the same leaves can ripen without another map.
export const size=216,blank=[474,155,0,0];
export const leaf=[4,4,177,110],ear=[190,4,150,110];
export const plug=[350,4,157,38],stem=[350,50,157,24],hay=[350,82,157,32];
export const water=[4,123,177,87],clay=[191,123,103,87],clod=[304,123,137,87];

export function series(seed){
  let x=seed;
  return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)>>>8)/16777216;
}

const {max,min,floor,ceil}=Math;
export function plate(bytes,art){
  const [x,y,w,h]=art;
  function put(i,j,r,g,b,a=255){
    const n=((size-y-j-1)*512+x+i)*4;
    bytes[n]=r;bytes[n+1]=g;bytes[n+2]=b;bytes[n+3]=a;
  }
  function stroke(x,z,u,v,r,c){
    const a=u-x,b=v-z,d=a*a+b*b||1;
    for(let j=max(0,floor(min(z,v)-r));j<=min(h-1,ceil(max(z,v)+r));j++){
      for(let i=max(0,floor(min(x,u)-r));i<=min(w-1,ceil(max(x,u)+r));i++){
        const t=max(0,min(1,((i-x)*a+(j-z)*b)/d));
        const s=(i-x-t*a)**2+(j-z-t*b)**2;
        if(s<=r*r)put(i,j,...c);
      }
    }
  }
  return {put,stroke};
}
