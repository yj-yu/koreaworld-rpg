// Suncheon: the car-park entrance, pale green cement, broad glass bays,
// walnut fascia, glazed boarding roofs and brick pavers share one draw.
import { terminalFinish } from './honam-terminal.mjs';

const {abs,exp,min,round,sin}=Math;
const scale=(rgb,a)=>rgb.map(v=>round(v*a));
const joint=(x,n)=>abs(x*n-round(x*n));
const spot=(x,y)=>exp(-x*x-y*y);
const dull=[12,15,19];

function swatch(tile,x,y) {
  const grain=sin(x*314+y*744+sin(y*437+x*511)*5);
  const shade=1-.17*exp((y-1)*7)-.073*exp(-22*x);
  const gloss=sin((x+y*.22)*5);
  switch(tile) {
    case 0: {
      if(x<.25) return [[255,255,255],[14,17,21],136,17];
      if(x<.62) return [scale([194,153,91],shade+.024*grain),scale([53,38,26],shade),187,5];
      if(x<.78) return [scale([141,135,128],.94+.035*grain),[23,21,18],219,7];
      if(y>.30&&y<.69) {
        const k=.83+.18*y+.09*sin(x*37)+.04*grain;
        return [scale([148,48,35],k),scale([79,37,24],k),112,26];
      }
      return y>.5?[[145,142,138],[155,137,106],91,113]:[[72,68,64],[13,16,20],88,127];
    }
    case 1: // Concrete reveals and the cap at the eaves
      return [scale([231,227,210],shade+.019*grain),scale([48,47,43],shade),203,0];
    case 2: {
      const wash=spot((x-.49)*1.9,(y-.86)*1.7);
      const weather=1-.055*(1-y)*abs(sin(35*x)+sin(53*x));
      return [scale([192,205,165],shade*weather+.018*grain),scale([40,50,37],.57+.65*wash),222,0];
    }
    case 3: // Dark windows and part-open reflections of the platform
    case 11: {
      const lit=tile===11;
      const strip=y>.735&&y<.755&&x>.14&&x<.82;
      const stripe=y>.47&&y<.507;
      const sky=.57+.39*y+.13*gloss+.095*sin(x*10-y*2.1);
      const light=spot((x-.53)*2.2,(y-.72)*2.5);
      const frame=x<.024||x>.976||y<.034||y>.976;
      const k=(frame? .33:1)*(y<.2? .74:1)*(x>.29&&x<.325? .51:1);
      const day=scale(lit?[155,183,178]:[88,111,119],(sky+.12*light)*k);
      const lamp=lit&&strip?[174,179,162]:scale(lit?[171,151,115]:[59,79,97],(.36+.55*light)*k);
      return [stripe&&lit?[158,181,173]:day,lamp,59,51];
    }
    case 4: { // White-painted sliding window frames, with a dark sill
      const frame=joint(x,4)<.048||y<.057||y>.942||abs(y-.61)<.034;
      const gain=frame? .84:.55+.33*y+.12*gloss-(x<.22? .15:0);
      return [scale(frame?[227,224,209]:[104,120,126],gain),
        scale(frame?[41,44,45]:[58,76,83],gain),frame?142:65,49];
    }
    case 5: { // The blue-green diffusion of the light curved sheets
      const k=.91+.09*gloss-(joint(y,4)<.028? .24:0);
      return [scale([115,191,178],k+.025*grain),scale([72,121,114],(.26+.48*y)*k),93,47];
    }
    case 6: {
      const k=.73+.23*sin(y*7)+.12*gloss;
      return [scale([220,224,219],k),scale([105,109,114],k*.79),61,148];
    }
    case 7: {
      const k=y<.078?1.25:y<.24&&joint(y,13)<.21? .64:.84+.11*x+.032*grain;
      return [scale([181,173,156],k),scale([104,91,70],k*(.5+.45*spot((x-.52)*2,0))),182,8];
    }
    case 8: return [[49,61,68],dull,117,48];
    case 9: {
      const k=1+.048*grain+.06*sin(x*22+y*231)-(joint(y,6)<.06? .21:0);
      return [scale([94,67,53],k),scale([50,38,29],k),159,4];
    }
    case 10: {
      const lamp=spot(joint(x,2)*4.8,joint(y,4)*4.1);
      return [scale([223,222,206],.86+.1*lamp-(min(joint(x,8),joint(y,13))<.058? .084:0)),
        scale([218,197,158],.31+.56*lamp),130,18];
    }
    case 12: return [[255,246,222],[252,228,169],85,8];
    case 13: {
      const r=Math.hypot((x-.38)*1.33,y-.5);
      const k=r>.42?1:r>.37||r<.084? .53:(joint(y,13)<.16? .64:.29);
      return [scale([208,211,207],k),dull,135,36];
    }
    case 14: {
      const k=(min(joint(x,10),joint(y,6))<.067? .75:1)+.044*grain;
      const light=.65*spot((x-.37)*2.18,(y-.4)*2.8)+.34*spot((x-.7)*2.,(y-.8)*2.1);
      return [scale([163,119,94],k),scale([114,88,66],k*(.46+.61*light)),191,7];
    }
    case 15: {
      const spotlights=spot(joint(x,2)*4.9,joint(y,4)*4.3);
      const k=(min(joint(x,9),joint(y,16))<.045? .79:.96)+.039*grain+.04*spotlights;
      return [scale([197,190,166],k),scale([117,109,86],k*(.48+.41*spotlights)),122,20];
    }
  }
}

export const suncheonFinish=model=>terminalFinish(model,'Suncheon',swatch);
