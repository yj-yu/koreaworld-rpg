// Draw the veins in the same sheet as the window frames. The two
// cutouts share a pale base but curl differently in the field.
export const leaf=[327,85,43,73],heart=[377,85,46,73],rose=[430,85,75,75];
const {abs,sin,cos,max,min,pow,atan2,round,hypot}=Math;

function blade(u,v,g,curled){
  const a=u-.5+.032*cos(8*v),x=abs(a);
  const s=1-v;
  const lobe=curled?pow(1-(s-.58)**2*2.112,.59):pow(1-(s-.643)**2*1.921,.695);
  const w=(.156+.314*lobe)*(.928+.059*sin(51*v+a*5)+.026*sin(139*v));
  const t=x/w;
  if(t>1||s>.984-x*x*.51-.043*abs(sin(22*u+g*.046)))return;
  const side=(v+x*(.64+.29*s))*9.5;
  const vein=abs(side-round(side))<.061+.032*cos(x*17);
  const stem=x<.012+.145*v*v;
  const edge=t>.851?18:0;
  const k=g*.892+edge-16*t+17*v+9*sin(a*32+s*8)+(vein?28:0);
  if(stem)return [212+k,226+k,174+k];
  if(curled)return [165+k+26*v,189+k,78+k+58*v];
  return [66+k+29*v,115+k,48+k+15*v];
}

export function* greens(paint){
  yield* paint(leaf,(u,v,g)=>blade(u,v,g,false));
  yield* paint(heart,(u,v,g)=>blade(u,v,g,true));
  yield* paint(rose,(u,v,g)=>{
    const x=u-.5,y=v-.5,r=hypot(x,y),a=atan2(y,x);
    const inner=r<.187,s=inner?4*a+1.371:5*a+2*r;
    const b=.819+.164*sin(s*2)+.039*cos(38*a);
    if(r>b*.48)return;
    const white=Math.abs(cos(s-.81))<.089+.08*(.39-r);
    const k=(white?34:0)+g+26*sin(9*a-45*r)+12*cos(a*13)+37*b-84*r;
    if(inner)return [154+k,184+k,101+k];
    return [61+k,112+k,40+k];
  });
}
