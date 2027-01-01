// All colour, reflections and display art here are procedural. No photographs,
// advertisements, logos or shader patches are part of the distributed asset.
import { displayAtlas } from './myeong-retail.mjs';

const {abs,cos,exp,floor,max,min,round,sin}=Math;
const rgb=(...p)=>p.map(c=>max(0,min(round(c),255)));
const glint=x=>exp(-x*x);
const fract=x=>x-floor(x);
const seam=x=>min(fract(x),1-fract(x));

export function noonWindows(){
  const {cell,uv,png}=displayAtlas(256,512);
  function bay(row,col,key,fn){ cell(key,col*64,row*64,64,64,fn); }
  for(let i=0;i<4;i++){
    // Brushed and perforated metallic ribs, with an irregular row of pendants
    // behind the translucent stone. The actual mullions have separate depth.
    bay(0,i,'reed'+i,(u,v,x,y)=>{
      const s=u*4,a=floor(s),q=fract(s);
      const cut=(.18+fract((a+i*4)*.371)*.83);
      const glow=(.12+1.7*exp(-v*5)+glint((q-.47)*3)*(v<cut?.95:.14));
      const d=sin(2.5*x)*7+(q<.1?-60:0)+(q>.92?20:0)+cos(y*1.2)*5-20*v;
      const lit=glow*(.97+.05*cos(x*2.9))+(q<.1?-.29:0);
      return [rgb(207+d,207+d,200+d),rgb(126+133*lit,98+111*lit,70+84*lit)];
    });

    // Amber display, a scalloped red installation behind the corner glass,
    // lounge reflections and the blue sky caught by the outermost skin.
    for(let j=0;j<3;j++)bay(1+j,i,['gallery','salon','sky'][j]+i,(u,v,x,y)=>{
      const t=u+i,s=fract(t*1.7);
      const roll=.45+sin((v*2.1+u+i*.6)*1.8)*.2;
      const drape=.7+.22*cos(s*5)+.04*sin(x*.9);
      const transom=(y===5||y===50||x===1||x===58);
      const back=(s<.086||seam(u+v*.21)<.024||transom);
      const reflected=glint((v-u*.17-.46-.14*sin(i))*6.1);
      const roof=glint((v+.025)*4);
      const sky=(1-v)*.42+reflected*.36+roll*.28+(fract(4*u+1.5*v)<.15?.07:0);
      const edge=(back?-27:0)+(v>.91?-26:0);
      const d=edge+sky*84+6*sin(t*1.3);
      const day=j===0?rgb(90+d,98+d,97+d):rgb(72+d,110+d,132+d);
      if(back)return [day,rgb(12+reflected*26,15+reflected*32,22+reflected*54)];
      const down=(v<.22&&abs(2*u-round(2*u))<.074&&abs(v-.16)<.022);
      const light=(.55+.45*sin(2.1*t+.7))*(v<.78?.9:.48);
      if(j===0){
        if(i<2){
          const curve=.44-.14*cos(t*5.2)+.05*sin(t*11);
          const q=glint((v-curve)*4.4),band=abs(v-curve)<.053;
          return [day,rgb(104+147*q+20*drape,36+12*q+band*56,27+15*roll+band*22)];
        }
        const a=down?233:62+174*light*drape;
        return [day,rgb(a,a*.79+15,a*.52+30)];
      }
      if(j===1){
        const fill=i===1?160:i===2?48:17;
        const a=fill*(.73+.27*light)*(v<.77?1:.48);
        const arc=glint((v-.52+.11*t)*9);
        if(i===0 && v<.88 && v>.58 && abs(u-.4)<.42)return [day,rgb(25,39,54)];
        if(down && i!==3)return [day,[246,216,174]];
        return [day,rgb(17+a+reflected*9,24+.84*a+27*reflected,38+.66*a+55*arc)];
      }
      const cove=exp(-v*3.3)*(.75+.22*cos(t*2.4));
      return [day,rgb(7+19*roof+19*reflected,21+89*cove+49*reflected,51+274*cove+74*reflected)];
    });
    if(i<2)bay(4,2+i,'a'+i,(u,v)=>{
      const d=(1-v)*38+(u<.07?-26:0);
      const e=glint((u-.5)*3)*(i===1?124:33)+44*(1-v);
      return [rgb(d+141,d+167,d+182),rgb(e*.74+15,e*.88+24,e+42)];
    });
  }
  // A single continuous bright panel wrapping the corner. Fan of folded paper.
  cell('fan',0,256,128,64,(u,v)=>{
    const du=(u-.53)*2,dv=v-.97,theta=Math.atan2(du,-dv);
    const r=Math.hypot(du,dv),arc=.77+.04*cos(theta*20);
    if(r<arc && abs(theta)<1.34){
      const paper=fract(theta*3.18);
      const k=(paper-.48)*53+(r<.18?-24:0);
      if(theta<-.16)return [rgb(62+k,91+k,146+k),rgb(46+k,69+k,151+k)];
      if(theta<.20)return [[215,197,168],[231,206,154]];
      return [rgb(192+k,105+k,64+k),rgb(234+k,129+k,68+k)];
    }
    return [[215,222,235],rgb(220+9*v,225+11*v,242+8*v)];
  });
  for(let i=0;i<4;i++)bay(5,i,'tile'+i,(u,v,x,y)=>{
    const gloss=glint((.61-v+u*.23)*4)*26+6*sin(9*i)+5*floor(v*3);
    const k=gloss+((x===0||y===0||y===29)?-37:0)+((x===1||y===1||y===30)?15:0);
    return [rgb(139+k,148+k,154+k),rgb(16+k*.17,19+k*.2,25+k*.24)];
  });
  for(let i=0;i<4;i++)bay(6,i,'blue'+i,(u,v,x,y)=>{
    const k=glint((u-.4)*1.6)*(1-v)*128+48*(1-v);
    const s=(x===0||y===59||y===28?-.25:0)+.7+.13*sin(i*6.4+u*2);
    const d=(1-v)*24+s*56;
    return [rgb(39+d,57+d,75+d),rgb(9+14*s,20+s*k*.46,29+1.36*s*k)];
  });
  const accents=[
    ['ice',[170,197,226],[98,172,255]],['white',[222,221,213],[255,233,210]],
    ['blue',[90,132,189],[38,87,252]],['gold',[181,167,146],[230,170,97]],
    ['opal',[172,180,185],[95,126,160]],['steel',[124,146,162],[53,67,81]],
    ['cool',[161,188,202],[162,216,255]],
  ];
  for(const [i,[name,d,n]] of accents.entries())
    cell(name,(i%4)*64,448+32*floor(i/4),64,32,()=>[d,n]);
  // The remaining slot covers 10 x 5 m. Mix warm and cool masonry
  // without introducing a texture request, light source or new material.
  cell('court',192,480,64,32,(u,v,x,y)=>{
    // Periodic field, including guard pixels. Stone tones match the
    // adjacent game ribbon in morning shade and after the shops light up.
    const i=x%12,j=y%6;
    const d=5*sin(i*19.31+j*6.88)+4*cos(j*13.45-i*29.78)+((i+j)%2?6:-6);
    return [rgb(166+d,155+d,143+d),rgb(44+d*.58,43+d*.55,50+d*.62)];
  });
  return {uv,png};
}
