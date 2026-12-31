// Give each section of a sleeve the same seam irrespective of the
// rider's lateral lean. A seam flip would pinch the elbow at mid turn.
const {cos,sin,PI,hypot}=Math;
export const shell=0xff00ff,patch=0x00ffff;
const lime=patch,ink=0x243446,bib=0x3d4750,navy=0x173b5e,ice=0xe2e3d9;

function mix(a,b,f){return a.map((x,i)=>x*(1-f)+b[i]*f);}
function axis([a,b,c],[x,y,z]){return [b*z-c*y,c*x-a*z,a*y-b*x];}
function unit(a){
  const n=hypot(...a);
  return a.map(t=>t/n);
}
function band(a,b,p,r,n=6){
  const d=unit(b.map((x,i)=>x-a[i]));
  const f=unit(axis(d,[1,0,0])),u=axis(f,d);
  return Array.from({length:n},(_,i)=>{
    const j=(i+.5)*2*PI/n;
    return p.map((x,h)=>x+r*(u[h]*cos(j)+f[h]*sin(j)));
  });
}
export function strip(k,a,b,palette,cut=false){
  for(let j=0;j<a.length;j++){
    const l=(j+1)%a.length;
    const color=palette[j%palette.length];
    if(cut&&j%2){
      k.face(a[j],a[l],b[j],null,color);
      k.face(b[j],a[l],b[l],null,palette[(j+1)%palette.length]);
    }else k.face(a[j],a[l],b[l],b[j],color);
  }
}

function seam(k,a,b,c,sections){
  const at=t=>t<1?mix(a,b,t):mix(b,c,t-1);
  let prev;
  for(const [t,r,col,cut]of sections){
    const ring=band(at(t-.18),at(t+.18),at(t),r);
    if(prev)strip(k,prev,ring,col,cut);
    else for(let i=0;i<6;i++)k.face(at(t),ring[(i+1)%6],ring[i],null,ink);
    prev=ring;
  }
  const end=at(sections[sections.length-1][0]);
  for(let i=0;i<6;i++)k.face(end,prev[i],prev[(i+1)%6],null,ink);
}
export function clothes(k,{hip,knee,ankle,shoulder,elbow,grip}){
  seam(k,hip,knee,ankle,[
    [-.17,.087],[.17,.121,[bib]],[.76,.107,[bib,ink,bib]],
    [1,.101,[ink,bib,ink,ink,bib,ink]],[1.21,.104,[ink,lime,lime],true],
    [1.83,.109,[lime,lime,lime,bib,ink,lime]],
    [1.96,.098,[ink]]
  ]);
  seam(k,shoulder,elbow,grip,[
    [-.144,.084],[.19,.099,[shell,shell,navy,navy,shell,shell]],
    [.61,.091,[ice,shell,navy,ice,shell,navy],true],
    [.83,.079,[shell,0xe24e24,shell,navy],true],[1,.081,[navy]],
    [1.33,.081,[navy,shell,ice,shell,shell],true],[1.74,.077,[shell]],
    [1.91,.064,[ink]]
  ]);
}
