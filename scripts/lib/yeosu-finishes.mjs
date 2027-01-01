// 64 px tile swatches, all generated locally. The light on the treads,
// stainless rail and door recesses is part of the shared night texture.
import { terminalFinish } from './honam-terminal.mjs';

const {abs,exp,min,round,sin}=Math;
const scale=(rgb,a)=>rgb.map(v=>round(v*a));
const joint=(x,n)=>abs(x*n-round(x*n));
const spot=(x,y)=>exp(-x*x-y*y);
const dull=[10,14,18];

function swatch(tile,x,y) {
  const dust=sin(x*314+y*744+sin(y*437+x*511)*5);
  const shadow=1-.16*exp((y-1)*7)-.06*exp(-22*x);
  const gloss=sin((x+y*.22)*5);
  switch(tile) {
    case 0:
      if(x<.22) return [[255,255,255],[13,17,20],136,17];
      if(x<.695) {
        const grain=.81+.12*dust+.12*sin(x*13+y*21)+.07*sin(y*29-x*17);
        return [scale([90,126,56],grain),scale([21,30,18],grain),230,0];
      }
      return [scale([102,81,55],.8+.12*dust),[19,16,12],188,1];
    case 1: // Board joints and the shadow of the eaves
      return [scale([236,231,208],shadow+.013*dust-(joint(y,4)<.021? .035:0)),scale([41,39,35],shadow),205,0];
    case 2:
      return [scale([123,198,226],.93+.07*y+.02*dust-(joint(x,4)<.042? .095:0)),
        scale([31,56,73],.64+.36*y),104,51];
    case 3: // Shop fronts with a dark lower band and broken reflections
    case 11: {
      const lobby=tile===11;
      const strip=y>.775 && y<.823 && x>.14 && x<.84;
      const sky=.64+.3*y+.11*gloss+.09*sin(x*11-y*1.2);
      const light=spot((x-.58)*2.1,(y-.72)*2.5);
      const frame=x<.052 || x>.948 || y<.063 || y>.968;
      const shade=(frame? .3:1)*(y<.25? .61:1)*(x>.2&&x<.27? .58:1);
      const day=scale(lobby?[142,177,173]:[79,114,131],(sky+.12*light)*shade);
      const lamp=strip?(lobby?[182,152,106]:[89,108,119]):scale(lobby?[166,137,95]:[68,94,107],(.28+.66*light)*shade);
      return [day,lamp,58,49];
    }
    case 4:
      return [scale([81,114,121],shadow*(.68+.32*y+.12*gloss)),
        scale([123,123,104],y>.77? .28: .28+.31*y),74,39];
    case 5:
      return [scale([56,139,119],.92+.06*gloss-(joint(x,5)<.05? .16:0)),
        scale([43,86,79],.5+.4*y),103,38];
    case 6: {
      const k=.7+.22*sin(y*7)+.13*gloss;
      return [scale([219,223,220],k),scale([98,104,109],k),65,147];
    }
    case 7: { // The open edge of each tread gets a narrow contrasting strip
      const edge=x>.87, groove=x>.70&&x<.88&&joint(x,16)<.19;
      const k=edge?1.26:groove? .72: .89+.13*x+.038*dust;
      return [scale([151,151,142],k),scale([85,76,65],k*(.59+.41*spot((y-.48)*2,0))),184,8];
    }
    case 8: return [[49,63,69],dull,108,64];
    case 9: return [scale([38,85,77],shadow),[16,30,29],115,59];
    case 10: {
      const k=spot(joint(x,3)*4.4,(y-.62)*2.4);
      return [scale([201,210,210],.8+.12*k-(joint(x,6)<.075? .09:0)),
        scale([212,185,139],.28+.56*k),133,31];
    }
    case 12: return [[255,248,217],[254,240,180],85,8];
    case 13: { // Air handling unit, painted casing and louvred grille
      const r=Math.hypot((x-.39)*1.33,y-.5);
      const k=r>.41?1:r>.36||r<.088? .54:(joint(y,13)<.17? .64: .27);
      return [scale([201,204,199],k),dull,135,36];
    }
    case 14: {
      const k=(min(joint(x,8),joint(y,4))<.042? .78:1)+.05*dust;
      const light=spot((x-.52)*2.1,(y-.8)*1.45);
      return [scale([173,166,148],k),scale([120,99,71],k*(.38+.61*light)),183,11];
    }
    case 15:
      return [scale([158,147,125],shadow+.045*dust),scale([53,45,40],.73+.22*y),197,14];
  }
}

export const yeosuFinish=model=>terminalFinish(model,'Yeosu',swatch);
