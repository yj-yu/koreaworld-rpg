// Original procedural material sheet. Daylight and emitted light share a
// texture, with independent coordinates. No photographs or ads are sampled.
import { displayAtlas } from './myeong-retail.mjs';

const { abs, exp, floor, max, min, round, sin, cos, hypot } = Math;
const frac = x => x-floor(x);
const seam = x => abs(frac(x+.5)-.5);
const bell = x => exp(-x*x);
const rgb = (...a) => a.map(x => min(255,max(0,round(x))));
const tone = (k,r,g,b) => rgb(k*r,k*g,k*b);
const choice = n => frac(sin(n*73.93+2.76)*4765.86);

export function avenuelPalette(){
  const {cell,uv,png} = displayAtlas(512,512);

  // Ivory panels. Very quiet mineral movement, rebated joints and pools
  // above the shop fronts. The unlit sides never get a full wash.
  for(const [label,left] of [['stone',0],['podium',128]])cell(label,left,0,128,160,(u,v)=>{
    const x=u*5,y=v*6, a=floor(x), b=floor(y);
    const n=choice(a+b*12), joint=min(seam(x),seam(y));
    const phase=6*u+3*v+sin(v*13+u*33)*.13+n;
    const vein=bell(seam(phase)*22)*3.6 + sin(43*u-55*v)*1.6;
    const k=(n-.5)*10-1.5*vein-27*bell(joint*45)+4*bell((joint-.047)*35)-18*bell(v*23);
    const wash=bell(seam(2*u)*4.3)*bell((v-1)*3);
    const night=left ? tone(.86+k*.006+.55*wash,51,40,29) : tone(.43+k*.005,30,30,29);
    return [rgb(218+k,211+k,200+k),night];
  });

  // 24 different office interiors. Ceiling strips, curtains, desks,
  // blinds and the amber band across one floor in the south elevation.
  for(let i=0;i<24;i++){
    const col=i%6,row=floor(i/6),lit=i>11,warm=i>=17;
    cell('room'+i,256+col*42,row*40,42,40,(u,v)=>{
      const wall=abs(u-.5), shade=1-.44*bell((v-.04)*12)-.18*bell((wall-.46)*18);
      const drape=i%4===0 && (u<.23 || u>.74);
      const blind=drape || v<(.1+(i%5)*.053);
      const slat=blind ? 12*cos((drape?u:v)*81) : 0;
      const desk=v>.76 && (u<.45+.14*sin(i) || u>.72);
      const tube=bell((v-.24)*23)*bell((u-.5)*3.5);
      const tower=v>.51+.1*cos(i) && u<.45;
      const t=shade*(1+(i%3)*.1)+(tower?-.12:.08)-(desk ? .3:0);
      const s=slat+(blind?15:0)+sin(v*10+i)*4;
      const day=rgb(52*t+s,71*t+s,81*t+s+6);
      const bright=(t*.89+.48*tube+(blind ? .115:0)+slat*.004)*(1-.08*(i%4));
      return [day, !lit?tone((i%5)*.055*t,85,105,122):
        warm?tone(bright,219,163,91):tone(bright,154,177,170)];
    });
  }

  function curtain(mullions,floors,tint,sign){
    return (u,v)=>{
      const x=u*mullions,y=v*floors,s=floor(x),t=floor(y);
      const q=frac(y), r=frac(x), n=choice((s>>1)*11+t*17+sign);
      const wall=seam(x)<.048||seam(y)<.046,slab=q>.81,blind=q<.28 && n>.5;
      const horizon=.42+.12*sin(u*7)+.15*choice(floor(u*11)+t*.13);
      const tower=v>horizon || u<.14 && v>.18;
      const frame=1-.47*bell(q*10)-.22*bell((1-r)*9);
      const sky=frame*((tower ? .72:1.08)+.07*sin((u+.002*cos(s))*24-v*8)+.1*n);
      const k=(wall ? .53:slab ? .62:1)*sky;
      const f=(blind?15:0)+.2*bell((q-.21)*25)*97;
      const day=rgb((46+tint)*k+f,(71+tint)*k+f,(83+tint*.86)*k+f);
      const lamp=bell((q-.24)*22)*bell((r-.5)*2.9);
      const lit=n>.69 && !slab, warm=n>.85;
      const a=(wall ? .09:lit ? .64:.055)*frame*(.83+(blind ? .14:0)+.68*lamp);
      const dark=warm?tone(a,235,163,77):tone(a,149,178,175);
      return [day,dark];
    };
  }
  cell('court',0,160,192,176,curtain(12,9,9,2));
  cell('fin',192,160,128,176,curtain(6,9,-6,11));

  // The glazed drum above the porte-cochère, recalling the repeated
  // hanging panes in the street photographs, with soft blue edge light.
  cell('lobby',320,160,192,176,(u,v)=>{
    const x=u*12,r=frac(x),s=floor(x);
    const line=seam(x)<.05||seam(v*2)<.014;
    const refl=15*cos(u*29+v*3)+43*bell((u-.62+v*.06)*11)-14*choice(s);
    const k=(line ? .54:1)*(1-.4*bell(v*9));
    const glow=bell((v-.89)*5.1)*(1-.55*bell(seam(u*4)*4.3));
    const lamp=bell((r-.51)*3.2)*bell((v-.37)*26);
    return [rgb(k*(113+refl),k*(149+refl),k*(155+refl)),
      rgb(k*(19+76*glow+80*lamp),k*(30+102*glow+65*lamp),k*(46+155*glow+28*lamp))];
  });

  // Replace temporary campaign artwork with an original fold of silk.
  // Only the proportions and bronze / ivory palette are taken from the site.
  cell('silk',0,336,136,176,(u,v)=>{
    const a=u-.52+.3*sin(v*3.6-.42),b=v-.51;
    const flow=8*a+3*v+1.1*sin(6*v+a*2)+.69*sin(1.4*a-v*4);
    const crease=35*cos(3*flow)+19*cos(5*flow+v);
    const hi=bell((a+.1+.13*cos(b*11))*6);
    const shade=.98-.35*bell(hypot(u-.76,v-.1)*2.9);
    const color=[159+crease+68*hi,107+crease+87*hi,61+.72*crease+105*hi];
    return [tone(shade,...color),tone(.46+.21*hi,...color)];
  });

  // Perforated lower screens. The openings and underlight are baked,
  // rather than hundreds of tiny decals or a grid of world lights.
  cell('lattice',136,336,128,116,(u,v)=>{
    const x=u*13,y=v*11;
    const q=min(hypot(seam(x),seam(y)),hypot(seam(x+.5),seam(y+.5)));
    const window=q<.18,top=bell(v*9),bottom=bell((1-v)*5);
    const halo=.44+.54*bottom+.22*top+.06*sin(7*u);
    const d=window ? .36:.95-.17*top-.13*bottom;
    return [tone(d,206,197,178),tone(halo*(window ? .38:1),255,196,115)];
  });
  cell('aqua',264,336,128,116,(u,v)=>{
    const k=(.77+.19*cos(u*10+.2*v)+.26*(1-v))*(seam(v*4)<.023 ? .41:1);
    return [tone(k,124,158,157),tone(k,26,42,46)];
  });
  // Clerestory under the blue glass. Warm display spill below darker
  // metal slats and the reflected line of a neighbouring storefront.
  cell('gallery',392,336,120,63,(u,v)=>{
    const x=6*u,i=floor(x),r=frac(x);
    const metal=seam(x)<.037 || abs(v-.76)<.022;
    const s=choice(i*13+8);
    const soffit=1-.6*bell(v*5)-.26*bell((v-.7)*6);
    const reflected=bell((r-.18)*7)*.31+.12*cos(13*u+3*v);
    const level=metal ? .24:soffit*(1+reflected+.24*s);
    const lamp=bell((r-.51)*3.8)*bell((v-.32)*18);
    const warm=v>.75 ? .91:.32;
    const light=level*(warm+lamp*1.52+.28*bell((r-.54)*6)*v);
    return [tone(level,71,86,89),tone(light,170,133,93)];
  });
  cell('ceiling',392,399,120,53,(u,v)=>{
    const p=hypot(2*seam(u*3+.5),2*seam(v*2+.5)), f=p<.14;
    const k=1-.12*bell(seam(u*3)*28)-.19*bell(seam(v*2)*28);
    return [tone((f?1.41:k),152,149,139),tone(f?1.5:k*(.23+.54*bell(p*1.82)),233,181,121)];
  });
  cell('louvre',136,452,128,60,(u,v)=>{
    const d=(.56+.26*cos(2*Math.PI*12*v))*(seam(u*5)<.05 ? .5:1);
    return [tone(d,139,147,147),tone(d,9,14,18)];
  });
  cell('floor',264,452,128,60,curtain(8,1,34,7));
  cell('milk',392,452,40,60,()=>[[226,235,239],[204,222,255]]);
  cell('red',432,452,40,60,()=>[[154,66,61],[255,67,51]]);
  cell('glow',472,452,40,60,()=>[[250,210,155],[255,202,126]]);
  return {uv,png};
}
