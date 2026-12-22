// Columns in a 32 by 25 office texture. Each pane has the same
// mullions on both sides of the atlas. Room lights follow suites.
const {floor,round,min,max,exp}=Math;
const shade=(color,t)=>color.map(v=>min(255,max(0,round(t*v))));
const dark=[3,5,6],night=[8,12,21];
const mix=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
const tones={
  A:[[23,53,68],[162,195,212],[167,180,187]],
  P:[[28,48,66],[112,144,174],[112,135,142]],
  S:[[22,33,47],[98,116,129],[139,125,117]],
  O:[[22,55,69],[104,157,160],[189,187,181]],
  F:[[25,38,60],[123,147,173],[154,166,183]],
  H:[[24,33,55],[85,104,150],[204,209,209]],
};

export function sunhwaGlass(wing){
  const [deep,sky,sill]=tones[wing];
  const seed=wing.charCodeAt(0)*53;
  const n=(x,y)=>{
    let a=Math.imul(x+seed,0x9e3779b1)^Math.imul(y+1,0x85ebca6b);
    a=Math.imul(a^(a>>>13),0xc2b2ae35);
    return ((a^(a>>>15))>>>0)/4294967296;
  };
  return cell=>cell('office',0,0,388,404,(u,v,i,j)=>{
    const x=i%12,y=j%16,bay=floor(i/12),row=floor(j/16);
    const room=n(floor(bay/4),row),blind=n(bay,row+481);
    const top=wing==='S'?4:wing==='A'?1:2;
    const bottom=wing==='S'?12:wing==='A'?14:13;
    if(!x||y<top||y>bottom){
      const light=y===top-1||x===0;
      const tone=light?1:y===bottom+1?.32:wing==='S'?.92:.63;
      return [shade(sill,tone*(.94+.07*room)),dark];
    }
    const column=floor(u*13),other=.4+.36*n(column,81);
    const reflection=v>other?.18+.04*(j%8<5):0;
    const glint=exp(-((u-.39)**2)/.012)+.39*exp(-((u-.499)**2)/.0007);
    const far=wing==='A'?.66:.5;
    let day=mix(deep,sky,max(.05,far+.13*glint+.32*(.56-v)+.09*blind-reflection));
    let lit=room>.62&&blind>.12?shade(blind>.58?[245,207,149]:[189,218,245],.75+.23*blind):night;
    if(y===top+2&&x<10&&x>2)lit=shade(lit,1.38);
    if(y<top+floor((bottom-top)*blind**3)){
      day=mix(day,sill,.23);
      lit=shade(lit,.33);
    }
    if(y===top||x===11)lit=shade(lit,.33);
    return [shade(day,x===11?.8:1),lit];
  });
}
