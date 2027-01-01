const {min,max,floor,abs,sin,cos,hypot}=Math;
export const cluster=[[236,75,66,89],[390,4,72,63]];

function tuft(i){
  return (u,v,grain)=>{
    const x=2*u-1,y=1-2*v;
    const p=sin(13*x-8*y)+cos(11*y+i*4);
    const leaf=sin(floor(x*22)*237+floor(y*14)*767+i*97);
    const veins=sin(68*x+54*y+2*leaf);
    const r=hypot(x+.093*sin(6*y+3*i),y);
    const edge=min(.964-abs(x),.967-abs(y));
    const blade=.72-r+.094*p+.174*leaf+.102*veins+grain*.02;
    const m=198+29*y+21*leaf+grain*3+17*veins;
    return [m,m,m+5,min(255,max(0,min(blade,edge)*2814))];
  };
}
export function* sprays(paint){
  for(let i=0;i<2;i++)yield* paint(cluster[i],tuft(i));
}
