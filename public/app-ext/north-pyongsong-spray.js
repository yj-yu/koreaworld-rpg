const {min,max,sqrt,abs,sin,cos,round}=Math;
export const cluster=n=>[4+n*84,195,75,43];

// Build a stippled edge from overlapping sprays. Keep a light
// margin under the transparent pixels for minified textures.
function canopy(i){
  return (u,v,t)=>{
    const x=2*u-1,y=1-2*v;
    const cell=41*round(13*x)+71*round(9*y)+139*i;
    const grain=sin(43*round(34*x)-109*round(19*y)+i);
    const lobes=sin(cell)*.138+cos(25*x+9*y)*.066;
    const taper=x*(1.21+.17*y)+.166*sin(y*6+i);
    const d=sqrt(y*y+taper*taper);
    const twigs=sin((v-x*x)*36+i*3+.11*sin(cell));
    const mask=.799-d+lobes+grain*.156+twigs*.14+t*.027;
    const lit=207+sin(cell)*17+grain*19+t*4.5+twigs*17+y*14;
    const alpha=min(1,max(0,min(mask,.965-abs(y),.966-abs(x))*11));
    return [lit,lit,lit,255*alpha];
  };
}
export function* sprays(paint){
  for(let i=0;i<6;i++)yield* paint(cluster(i),canopy(i));
}
