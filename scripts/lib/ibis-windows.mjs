// Hand drawn glazing and hotel lettering, baked offline. No photography or
// runtime text. The two halves use the same UV layout for daylight and dusk.
import sharp from 'sharp';
import { displayAtlas } from './myeong-retail.mjs';

const {sin,cos,abs,max,min,round,floor,exp}=Math;
const rgb=(...v)=>v.map(c=>max(0,min(255,round(c))));
const mix=(a,b,t)=>a.map((p,i)=>p+(b[i]-p)*t);
const bell=x=>exp(-x*x);

// The single sign is on the counter-angled south-west face, as seen from
// Namdaemun-ro. These are strokes for the existing words, not a font file.
async function lettering(){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1008" height="120" viewBox="0 0 252 30">' +
    '<g stroke="#fff" stroke-width="2.6" stroke-linejoin="round" fill="none">' +
      // ibis
      '<path d="M8 11V23 M13 6V22 Q22 25 22 16 Q22 9 13 13 M26 11V23 M37 12Q30 10 30 14Q30 16 34 17Q38 18 37 21Q36 24 29 22"/>' +
      '<circle cx="8" cy="7.5" r="1.65" stroke="none" fill="white"/><circle cx="26" cy="7.5" r="1.65" stroke="none" fill="white"/>' +
      // 앰배서더
      '<g stroke-width="2.1"><circle cx="46.6" cy="10.3" r="3.8"/>' +
      '<path d="M54 5V15.5 M54 10H58 M58 5V15.5 M46 17.7H58V23H46Z ' +
      'M63 6V21H70V6 M63 12.5H70 M74 5V23 M74 13H78 M78 5V23 ' +
      'M88 6Q88 17 81 21 M87 13L93 21 M92 12H97 M97 5V23 ' +
      'M112 7H103V20H112 M111 13H116 M116 5V23"/></g>' +
      // HOTEL
      '<path stroke-width="1.9" d="M123 10V23 M123 16H131 M131 10V23 M145 16.5C145 8 135 8 135 16.5S145 25 145 16.5 ' +
      'M147 10.8H157 M152 11V23 M168 10.8H160V22H168 M160 16H167 M172 10V22H180"/>' +
    '</g></svg>';
  const data=await sharp(Buffer.from(svg)).resize(252,30).ensureAlpha()
    .extractChannel('alpha').raw().toBuffer();
  const at=(x,y)=>x<0||x>251||y<0||y>29?0:data[y*252+x]/255;
  return (x,y)=>{
    const paint=at(x,y);
    const shade=at(x-1,y-1)*.56+at(x-2,y-2)*.25;
    let bloom=0;
    for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++)
      bloom+=at(x+i,y+j)*exp(-(i*i+j*j)*.145);
    return [paint,shade,bloom/20];
  };
}

export async function ibisWindows(){
  const {cell,uv,png}=displayAtlas(256,256);
  const glyph=await lettering();
  function metal(t,v,i){
    const joint=abs(t-round(t));
    const edge=joint<.044?-.41:joint<.111 ? .055 : 0;
    const amt=1+edge+.045*cos(1.28*floor(t))+.05*v-(v<.075?.13:0);
    const bounce=[0,5,-11,12][i];
    return [rgb(215*amt+bounce,177*amt+bounce,118*amt+bounce),
      rgb((70+bounce)*amt,(62+bounce)*amt,(57+1.4*bounce)*amt)];
  }
  cell('letters',0,0,256,34,(u,v,x,y)=>{
    const [day,night]=metal(u*25,v,0);
    const [paint,shade,halo]=glyph(x,y);
    const cream=x>=40&&x<120;
    const lamp=cream?[255,242,177]:[249,46,21];
    const face=cream?[251,240,206]:[228,49,45];
    return [rgb(...mix(day.map(v=>v*(1-shade)),face,paint)),
      rgb(...mix(night.map((v,i)=>v+lamp[i]*halo*.84),lamp,paint))];
  });
  for(let i=0;i<4;i++)cell('gold'+i,i*64,34,64,22,(u,v)=>metal(u*4,v,i));

  // One room spans three panes. The middle storeys use mostly drawn blue
  // curtains, a few open ones and warm reading lamps. The top restaurant
  // has a continuous luminous ceiling instead of a random field of lights.
  for(let i=0;i<12;i++)cell('room'+i,i%4*64,56+39*floor(i/4),64,39,(u,v,x,y)=>{
    const open=[.08,.43,.23,0,.98,.22,.05,.45,.69,.82,1,1][i];
    const curtain=abs(u-.47-.09*sin(4*i))>open/2;
    const seam=x%20===0 || y===0 || y===34;
    const fold=.68+.13*cos(u*53+i)+.17*cos(u*104+i)+.11*cos(u*28);
    const tint=curtain?fold:.35;
    const edge=(u+.026*cos(v*8)-.66);
    const skyline=i===4 ? .18+.56*(edge>0)+.38*bell(edge*18) :
      i===2 ? .05+.09*bell((v-.98+.21*u)*7) : .02;
    const ray=bell((u-.29+v*.04)*19);
    const k=(1.03-.24*v)*(.63+.125*cos(i*1.88)+tint*.39+skyline);
    const day=seam?[35,49,56]:rgb(75*k+30*skyline,111*k+11*skyline,130*k);
    if(seam)return [day,[9,14,21]];
    const reflected=(.51+.36*cos(i*4.5)+.85*tint)*(.74+.26*(1-v));
    let night=rgb(18+6*ray,27+27*reflected,40+46*reflected);
    if(i>=5){
      const hot=i===5||i===7||i===9||i===10;
      const lamp=i===6||i===8||i===11 ? 0 : bell((u-(i%2 ? .24 : .68))*8)*bell((v-.55)*7);
      const lampShade=lamp>.61 && v<.58;
      const ceiling=i>=8 && (abs(u-.48)<.038||abs(u-.13)<.03)&&abs(v-.19)<.035;
      const val=(curtain?fold*(i===5 ? .62 : .28):1)*(.74+.16*cos(v*2.9)+.07*cos(u*6.8));
      const lampRgb=hot?[255,182,99]:[178,216,239];
      const level=(i>=10 ? .96 : .7)*val+lamp*.34+(lampShade ? .30 : 0)+(ceiling ? .82 : 0);
      const shade=(v>.74&&abs(u-.65+.03*i)<.26) || (v<.09+.07*u);
      night=rgb(...night.map((value,j)=>value*.69+lampRgb[j]*level*(shade ? .45 : 1)));
    }
    return [day,night];
  });

  for(let i=0;i<4;i++)cell('shop'+i,i*64,173,64,46,(u,v,x,y)=>{
    const mullion=x%15===0 || y===10 || y===41;
    const drape=.88+.12*cos(u*74);
    const lamp=bell((v-.21)*14)*bell((u-.5)*3);
    const shadow=v<.23+.02*cos(u*5)||v>.82 || (u<.28 && v>.51);
    const a=[.61,.73,.93,.26][i]*(shadow ? .48 : .93);
    const glint=v<.4-.09*u ? .13 : 0;
    const d=88+55*drape+115*glint-44*shadow;
    if(mullion)return [[62,69,69],[18,22,26]];
    return [rgb(d*.75,d*.91,d),i===1?
      rgb(171*a+79*lamp,205*a+55*lamp,226*a+42*lamp):
      rgb(229*a*drape+52*lamp,167*a*drape+58*lamp,104*a*drape+60*lamp)];
  });
  // Middle lift bank: stone panels, a pair of louvred insets, and reflected
  // amber light from the arcade at its foot, not a projected advertisement.
  cell('wall',0,219,84,37,(u,v,x,y)=>{
    const vent=u>.19&&u<.81&&(y>=3&&y<7||y>=11&&y<15);
    const shade=vent?(x%5 ? .48 : .58):x%10===0||y%4===0 ? .91 : 1;
    const a=v**3*bell((u-.54)*2.45);
    return [rgb(183*shade,169*shade,153*shade),rgb((54+209*a)*shade,(39+92*a)*shade,(31+21*a)*shade)];
  });
  cell('bronze',84,219,88,37,(u,v,x,y)=>{
    const lm=y<6||y>28,shade=(x%7===0 ? .64 : 1)*(.9+.06*cos(u*28));
    return [rgb(168*shade,122*shade,90*shade),lm?[53,35,27]:rgb(75*shade,49*shade,35*shade)];
  });
  cell('lamp',172,219,84,37,(u,v)=>{
    const b=bell((v-.47)*3.6);
    return [[231,208,157],rgb(135+119*b,88+133*b,55+91*b)];
  });
  return {uv,png};
}
