// Original, static December artwork for the wraparound façade. Coordinates
// are metres in the unrolled 77 m x 21 m field, measured from the upper left.
// Nothing in this module runs in the client.
import { displayAtlas } from './myeong-retail.mjs';

const {abs,max,min,cos,sin,hypot,sqrt,exp,atan2,round,floor,PI}=Math;
const sat=a=>min(1,max(0,a));
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*sat(k));
const tint=(a,b)=>a.map(v=>v*b);
const rgb=c=>c.map(v=>min(255,max(0,round(v))));
const bell=t=>exp(-t*t);
const fract=t=>t-floor(t);
const noise=t=>fract(sin(t*47.69+5.73)*26781.326);
const pearl=[255,246,208],gold=[252,171,78],ink=[37,24,52];

// A full moon and a succession of receding ridges, reflected in the river.
function water(x,y){
  const r=hypot(x-18.35,y-8.1);
  let c=mix([34,28,72],[219,75,92],(y+1.3*cos(x*.18))/11.1);
  c=mix(c,[255,164,95],(y-7)/8);
  c=mix(c,[255,184,121],.62*bell(r/11));
  if(r<5.26)c=mix(pearl,[255,178,97],.11+.85*(y-4.5)/9);
  else c=mix(c,pearl,.75*bell((r-5.4)/.085)+.31*bell((r-5.26)/1.3));
  if(y<8)return c;
  for(let k=0;k<4;k++){
    const t=x+k*13;
    const h=11.5+k*1.6-1.55*sin(t*.34)-.82*sin(.86*t)-.32*cos(2.1*t);
    if(y<h)continue;
    const a=mix([248,151,124],[61,34,69],k/3);
    c=y-h<.09?mix(a,gold,.65):mix(a,[255,176,115],.54*sat((y-h)/4.5));
  }
  if(y<17.5)return c;
  const wave=sin(29*y+.68*x)+.65*cos(18*y-.33*x);
  return mix(mix([184,79,94],ink,(y-17.5)/3.6),pearl,
    (.75+.23*wave)*bell((x-18.3-1.24*wave)/2.1)+.19*max(0,wave));
}

// Tapered branches with a warm pinstripe on the upturned side.
const twigs=[
  [[80,20,1.42],[68,14.3,.85],[58,13.4,.69],[49,10.7,.45],[36,11.6,.32],[31,8,.14],[26,7,.02]],
  [[67,14,.62],[60,8,.34],[56.1,5.6,.2],[53,1.7,.02]],
  [[59,13.5,.48],[53,16.9,.25],[46,16,.03]],
  [[60,8,.24],[68,6,.14],[74,1.5,.02]],
  [[-1,10,.54],[4,7,.38],[7,3.9,.18],[12,2.2,.02]],
  [[4,7,.25],[7.5,8.7,.14],[11.5,8.2,.025]],
].flatMap(row=>row.slice(1).map(([x,y,w],i)=>{
  const [u,v,r]=row[i],dx=x-u,dy=y-v;
  return {u,v,r,w,dx,dy,len:dx*dx+dy*dy,lo:min(u,x)-2,hi:max(u,x)+2};
}));
const blooms=[
  // Centre X/Y, petal radius, rotation, blush, tilt.
  [6.9,4.3,2.73,.2,.7,.75],[9.95,8.5,1.63,1.1,.18,1],
  [30.3,8.1,2.51,.94,.47,.82],[35,11.6,3.8,.5,.86,.94],
  [52.95,16.6,2.78,.27,.40,.73],[57.4,6.3,4.76,1.65,.78,.88],
  [43.75,10.32,8.63,.13,.27,1],[66.6,6.1,1.65,.55,.09,.88],
  [68.1,14.88,4.23,.64,.42,.92],[75,18.3,2.34,.7,.84,.9],
].map(([x,y,r,a,b,k])=>({x,y,r,a,b,k}));

function flower(back,x,y,{r,a,b,k}){
  const u=x/r,v=y/(r*k),rho=hypot(u,v),phi=atan2(v,u);
  if(rho>1.13)return back;
  let c=mix(back,ink,.55*bell(rho/.83));
  // Two whorls. The rounded, cupped petals have gold leaf edges, fine veins,
  // bright pearl folds and a deeper cinnabar tint towards the calyx.
  for(let i=0;i<2;i++){
    const angle=phi+a+i*.61;
    const d=angle-round(angle*5/(2*PI))*(2*PI/5);
    const f=rho*(i?1.72:1),w=.585+.033*cos(3*phi+1.4);
    const s=(f*cos(d)-.46)/w,t=f*sin(d)/(.394+.06*b);
    const q=s*s+t*t+.125*bell(8*t)*max(0,s);
    if(q>=1)continue;
    const light=sat(.47-.52*t*sin(phi-.88)+.41*s*cos(phi+.42));
    const trace=.05*sin(27*d+1.4*sin(6*f))+.06*cos(63*d+f*4);
    const rim=mix([255,202,143],pearl,.7*light);
    const base=mix([228,89,80],[140,25,61],b);
    const blush=mix(base,[255,147,114],light+.25*trace);
    c=mix(blush,rim,.04+.66*light+.49*q+.19*i+trace);
    c=mix(c,pearl,.49*bell((q-.74+.09*t)/.09)+.81*bell((q-.955)/.055));
    if(q>.965 || abs(d)>.607)c=mix([166,57,30],gold,light);
    if(i===1)c=mix(c,[148,38,46],.85*bell(f/.46));
  }
  if(rho<.29){
    const rays=15;
    const j=round(phi*rays/(2*PI));
    const h=.19+.041*sin(j*2.9),t=abs(phi-j*2*PI/rays)*rho;
    if(t<.009 && rho<h)c=gold;
    if(hypot(t,h-rho)<.024)c=pearl;
    if(rho<.071)c=mix(gold,pearl,.9*bell(rho/.037));
  }
  return c;
}

function picture(x,y){
  let c=water(x,y);
  for(const {lo,hi,u,v,dx,dy,r,w,len} of twigs){
    if(x<lo || x>hi)continue;
    const t=sat(((x-u)*dx+(y-v)*dy)/len);
    const a=x-u-t*dx,b=y-v-t*dy;
    const d=hypot(a,b)/(r+(w-r)*t);
    if(d<=1)c=b<0 && d>.66?mix(gold,pearl,(d-.7)*2):mix(ink,[102,40,40],.7*d);
  }
  // Hairline curves of gold lacquer, running under the petals.
  for(const h of [2.2+.96*cos(.17*x+.1),17.1+1.7*sin(.21*x+4.8)]){
    const d=abs(h-y);
    if(d<.07 || abs(d-.19)<.027)c=mix(c,pearl,.73);
  }
  for(const f of blooms)if(abs(x-f.x)<1.15*f.r)c=flower(c,x-f.x,y-f.y,f);
  const j=floor(x/2.2)+53*floor(y/2.2);
  const s=hypot(fract(x/2.2)-noise(j),fract(y/2.2)-noise(j+1.32));
  if(s<.08)c=mix(c,pearl,(1-s/.08)*noise(j-5.5)*1.8);
  const rim=min(x,77-x,y,21-y);
  if(rim<.58)c=mix([82,28,39],[196,86,57],rim/.58);
  if(rim<.16 || abs(rim-.535)<.059)c=mix(gold,pearl,.66);
  return c;
}

function projection(u,v){
  const x=u*77,y=v*21;
  const c=mix(picture(x-.022,y-.022),picture(x+.022,y+.022),.5);
  return [rgb(c),rgb(c)];
}

export function youngLight(){
  const atlas=displayAtlas(256,1024);
  const {cell}=atlas;
  // Rotate the 792 by 216 field into a portrait cell to avoid a second map.
  cell('light',0,0,220,796,(u,v)=>projection(v,u));
  // Burnished brown crown. Each folded lip on the mesh projects through a
  // set of narrower blades. Raise the reflected light around the bend.
  cell('crown',0,796,220,124,(u,v,i,j)=>{
    const s=j%5,mask=[1.12,1.37,.89,.54,.39][s];
    const t=(1-u)*87.6;
    const wrap=bell((t-41)/10),avenue=bell((t-76)/9);
    const line=i%7===0?.86:1;
    const glint=wrap*(.6+.26*sin(i*.92)+.16*cos(i*.7));
    const bright=1+.31*glint+.08*cos(i*.36);
    const day=rgb(tint([84,65,56],mask*line*bright));
    const night=rgb(tint([114,86,65],mask*line*(.15+.56*glint+.19*avenue)));
    return [day,night];
  });
  cell('stone',0,920,144,104,(u,v,i,j)=>{
    const a=i%10,b=j%10;
    const seam=a===0 || b===0?.86:a===1||b===1?1.04:1;
    const light=1+.034*cos(floor(i/10)*7+floor(j/10)*3)+.018*sin(i+3*j);
    return [rgb(tint([187,179,167],light*seam)),rgb(tint([31,26,24],seam))];
  });
  cell('slots',144,920,76,104,(u,v,i,j)=>{
    const k=(i%24===0?.57:1)*(j%5===0?1.5:j%5===1?1.27:j%5===4?.47:.76);
    return [rgb(tint([64,58,60],k)),rgb(tint([18,19,22],k))];
  });
  // Tall cells are transposed on the façades. Each recessed light has a
  // narrow reflector, an illuminated lens and a wide, warm pool on the stone.
  cell('stoneBand',220,0,36,372,(u,v,i,j)=>{
    const x=fract(23*v),seam=j%16===0?.77:j%16===1?1.035:1;
    const diffuse=1+.026*sin(7*floor(23*v))+.012*cos(3*i+j);
    const pool=bell((x-.5)/.27)*bell((u-.25)/.55);
    const day=tint([195,184,169],(.84+.22*u+.09*pool)*seam*diffuse);
    const night=tint([125,82,61],(.36+pool*.37+.18*cos(4*v))*seam);
    return [rgb(day),rgb(night)];
  });
  cell('soffit',220,372,36,244,(u,v,i,j)=>{
    const x=fract(v*8);
    const d=hypot((x-.5)*1.6,u-.5);
    const pool=bell(d*4.22);
    if(d<.058)return [[236,219,188],[255,215,164]];
    const line=j%15===0 || d<.119?.54:i<2 || i>29?.76:1;
    return [rgb(tint([97,86,82],line*(1+.39*pool))),
      rgb(tint([195,126,83],line*(.29+.63*pool)))];
  });
  cell('paving',220,616,36,92,(u,v,i,j)=>{
    const x=floor(j/8),y=floor(i/8);
    const g=i%8===0 || j%8===0?.8:.9+.18*noise(x+y*6);
    const p=x%3===y?[159,129,109]:[179,161,137];
    return [rgb(tint(p,g)),rgb(tint([24,21,20],g))];
  });
  cell('planter',220,708,36,88,(u,v,i,j)=>{
    const d=hypot((u-.6)*1.17,(v-.5)*5.06);
    const n=noise(i+j*37),edge=i<2 || i>29;
    if(d<.128)return [[234,225,194],[246,224,143]];
    if(d<.208)return [[87,74,64],[110,96,63]];
    const light=(.59+.46*n)*(.88+.18*cos(u*7+v*19));
    const warm=(.18+.83*bell(d/.69))*light;
    return [rgb(tint(edge?[146,133,109]:[94,108,63],light)),
      rgb(tint(edge?[125,96,68]:[153,166,57],warm))];
  });
  cell('timber',220,796,36,100,(u,v,i,j)=>{
    const k=j%4===0?.59:1+.065*cos(j*4+i*.6)+.1*cos(floor(j/4));
    return [rgb(tint([149,100,68],k)),rgb(tint([23,17,16],k))];
  });
  cell('rise',220,896,36,64,(u,v,i,j)=>{
    const h=bell((u-.27)*4.2)+.3*bell((u-.9)*5.4);
    const seam=j%15===0?.74:1;
    return [rgb(tint([181,172,164],seam*(1-.14*h))),rgb(tint([150,96,72],seam*(.21+.49*h)))];
  });
  cell('letter',220,960,36,16,()=>[[239,238,222],[236,242,232]]);
  cell('amber',220,976,36,16,()=>[[229,155,102],[230,153,110]]);
  cell('rib',220,992,36,16,(u,v)=>[rgb(tint([114,92,78],.77+.31*u)),[35,26,25]]);
  cell('lens',220,1008,36,16,()=>[[235,217,184],[255,217,161]]);
  return atlas;
}
