// Fold a paper bird over an imagined blue city. All shapes, gradients and
// skylines below are original. Neither the ads nor the shop names in the
// 2019 street photographs are reproduced. Both lighting states share a PNG.
import {displayAtlas} from './myeong-retail.mjs';

const {abs,cos,exp,floor,hypot,max,min,round,sin}=Math;
const rgb=(...v)=>v.map(c=>max(0,min(255,round(c))));
const fract=x=>x-floor(x);
function triangle(x,y,a,b,c){
  const edge=(p,q)=>(q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]);
  const l=edge(a,b),m=edge(b,c),r=edge(c,a);
  return min(l,m,r)>=0 || max(l,m,r)<=0;
}

export function cityScreen(){
  const {cell,uv,png}=displayAtlas(256,256);
  const folds=[
    // far wing, tail, base, long upturned wing, angled neck and beak
    [[108,77],[159,22],[132,82],[152,204,245]],
    [[119,66],[159,22],[129,74],[255,198,129]],
    [[126,67],[204,52],[143,85],[255,234,176]],
    [[132,77],[204,52],[140,87],[250,148,101]],
    [[86,64],[138,88],[104,78],[248,125,82]],
    [[117,67],[138,88],[83,4],[255,255,241]],
    [[109,74],[83,4],[97,62],[255,201,145]],
    [[109,74],[138,88],[97,62],[254,176,104]],
    [[78,40],[112,74],[87,65],[255,255,244]],
    [[78,40],[87,65],[76,52],[255,180,91]],
    [[78,40],[76,52],[54,55],[255,231,181]],
  ];
  cell('flight',0,0,256,144,(u,v,x,y)=>{
    const radius=hypot(x-126,y-65);
    const light=exp(-radius*radius/3650);
    let c=rgb(6+23*v+light*33,27+94*v+66*light,135+122*v+86*light);
    const arc=abs(hypot((x-127)*.52,(y-76)+.135*(x-122))-48);
    if(arc<1.18 && (y>74||x>159))c=rgb(129+v*110,227,255);
    if((x*7451+y*1573+x*y*29)%113<1 && y<97)c=[210,222,255];
    if(y>=84){
      const i=floor(x/8);
      const rise=91+floor(14*fract(i*1.3131));
      const antenna=abs(x-186);
      const skyline=y>rise || y>100+4*cos(x*.07) ||
        (antenna<1.1 && y>=71) || (antenna<4&&y>=81&&y<85);
      if(skyline){
        c=rgb(12,50+15*sin(i),106+17*sin(i));
        if(x%3===0 && y%4===0 && (x+7*y)%17<6)c=[254,218,126];
      }
      if(y>110){
        const a=abs(x-130+7*sin(y*3))*1.62;
        const w=exp(-a*a/2570)*(y%4===1?.96:.52);
        c=rgb(18+158*w,53+138*w,147+80*w);
        if(y===112)c=[112,204,248];
      }
    }
    for(const [a,b,d,col] of folds)if(triangle(x,y,a,b,d))c=col;
    return [rgb(...c.map(n=>n*.77+5)),c];
  });
  // Narrow posters below the steelwork are matching abstract paper studies.
  for(let i=0;i<2;i++)cell('study'+i,i*48,144,48,86,(u,v)=>{
    const line=abs(v+u*.42-.88);
    const back=i?[93,116,151]:[200,137,95];
    const c=line<.12?[237,214,178]:line<.16?[99,109,155]:back;
    const motif=triangle(u,v,[.08,.32],[.58,.47],[.86,.13])?[254,230,198]:c;
    const spot=exp(-((u-.49)**2+.6*v*v)*9);
    return [motif,rgb(...motif.map(k=>k*(.39+.46*spot)))];
  });
  // Layers of reflected sky, shaded aisles, and pools of interior light.
  for(let i=0;i<3;i++)cell('loft'+i,96+i*53,144,53,86,(u,v,x,y)=>{
    const pane=fract(u*2.5+i*.228), k=.67+.15*cos(i+u*1.5);
    const reflected=exp(-((v-.67+.19*u)**2)*29);
    const mullion=x===0 || x===48 || y===2 || y===64 || y===77;
    const day=42+55*(1-v)+49*reflected;
    const d=mullion?16:day;
    const shade=pane<.22 || v>.8 || (v>.32&&v<.37);
    const lit=(!shade && !mullion) ? (i===1?36:i===2?212:152)*k : 14;
    const warm=i===1?.78:1.16;
    let night=rgb(lit*warm,lit*.93+reflected*36,lit*.66+reflected*65+11);
    if((x%9<=1 && y===14) || y===60&&x>12&&x<36)night=[246,215,139];
    return [rgb(d,d+16,d+28),night];
  });
  const accents=[
    ['cool',[177,206,235],[163,196,240]],['gold',[222,209,188],[255,215,156]],
    ['spill',[90,108,131],[45,91,162]],['steel',[101,113,127],[22,30,51]],
  ];
  for(const [i,[key,d,n]] of accents.entries())cell(key,i*64,230,64,26,()=>[d,n]);
  return {uv,png};
}
