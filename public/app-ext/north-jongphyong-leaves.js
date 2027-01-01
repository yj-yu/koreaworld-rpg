const {sin,cos,round,abs,min,max,floor}=Math;
export const bark=[203,4,72,119],limbs=[[283,4,68,51],[358,4,68,51]],grass=[434,4,72,51];

// Whitewash catches on the ribs of a trunk. Leave the deeper splits
// dark and let the top edge smear down between the brush strokes.
function trunk(u,v,g){
  const a=18*u+.437*sin(17*v+14*u)+.246*cos(26*v-21*u);
  const split=abs(a-round(a)),n=floor(a+.5);
  const mass=sin(17.64*n+v*3.4)+.321*sin(n*29+v*14);
  const shade=g+9*mass+11*sin(a*8.9)+14*sin(1.2*a+4*v);
  const e=v-.713+.015*mass+.011*sin(u*158)-.037*split;
  const furrow=split<.097&&mass>-.443;
  if(e>0&&!(furrow&&mass>.686&&e<.178)){
    const b=shade+(furrow?-46:0)-(e>.23?54:0);
    return [213+b,211+b,198+b];
  }
  const b=shade+(furrow?-23:0);
  return [94+b,85+b,76+b];
}

function twig(x,y,g,j){
  const u=2*x-1,z=1-y;
  let vein=false;
  for(let s=-2;s<=2;s++){
    const a=s*.343+.081*sin(s*2+j);
    const h=.849-s*s*.089;
    const dx=u-z*a*(1.18+.414*z);
    if(abs(dx)<.018&&z<=h)vein=true;
    for(let t=0;t<5;t++){
      const v=.124+t*.224*h;
      if(abs(z-v)>.195)continue;
      const d=(t%2?1:-1)*(.068+.027*cos(4*j+t*9+s));
      const l=(z-v)/.145;
      const b=(dx-d*(1+l))/.101;
      if(l*l+b*b<1-.044*sin(57*l)){
        const n=g+116+30*z+29*sin(3.142*s+22*t+2*j)+.286*g;
        return [n*.744,n,n*.486];
      }
    }
  }
  if(vein)return [87+g,72+g,43+g];
}

function blade(x,y,g){
  for(let i=0;i<19;i++){
    const dx=sin(i*22.671),h=.568+.357*sin(i*72.074);
    const z=1-y;
    if(z>h)continue;
    const u=.483+.186*dx+.278*dx*z*z+.155*z*cos(13*i);
    if(abs(x-u)<.005+.019*(1-z/h)){
      const v=94+74*z+23*sin(15*i)+g;
      return [v*.871,v,v*.437];
    }
  }
}
export function* leaves(paint){
  yield* paint(bark,trunk);
  for(const [j,part]of limbs.entries())yield* paint(part,(...p)=>twig(...p,j));
  yield* paint(grass,blade);
}
