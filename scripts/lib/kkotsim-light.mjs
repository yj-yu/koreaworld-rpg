// A single atlas for the original façades and Blender reading hall.
// Each quadrant has two texels of margin, including its emission map.
import { terminalFinish } from './honam-terminal.mjs';

const {abs,cos,exp,floor,max,min,round,sin}=Math;
const dot=(x,y)=>exp(-x*x-y*y);
const line=(x,n)=>abs(x*n-round(x*n));
const scale=(rgb,a)=>rgb.map(v=>round(v*a));
const ambient=[26,31,39];

function swatch(tile,x,y) {
  const grain=sin(272*x+433*y+sin(421*x+611*y)*4);
  const shade=1-.28*exp((y-1)*9)-.08*exp(-22*x);
  const sky=.84+.19*y+.075*sin(4*x+2*y)-.07*exp(6*(cos(x*11+y*2)-1));
  const glow=dot((x-.5)*2.6,(y-.95)*3.3);
  switch(tile) {
    case 0:
      if(x<.068) {
        const cloth=.91+.04*cos(y*112)+.039*grain-.19*exp(-12*(1-y));
        return [scale([208,215,216],cloth),scale([85,99,112],.55*cloth),229,4];
      }
      if(x<.22) return [[255,255,255],ambient,171,12];
      if(x<.47) return [scale([159,152,143],shade+.035*grain),[28,27,26],213,4];
      if(x<.66) return [scale([219,213,199],.89+.1*cos(x*77)),[63,56,45],74,143];
      if(x<.765) return [scale([233,192,87],.89+.05*grain),[96,66,30],142,36];
      if(x>.91) return [scale([87,131,54],shade+.14*grain),[22,37,14],170,4];
      return [scale([164,69,53],shade+.06*grain),[43,28,22],205,6];
    case 1: // Blue window, tinted glass frit and sky band.
    case 2: {
      const lit=tile===2;
      const edge=line(x,1)<.026 || line(y,1)<.032;
      const v=edge ? .41 : 1;
      const frit=y>.885 || y<.083;
      const base=frit ? [51,125,175] : [49,118,171];
      const glass=.976+.018*cos(x*3.8+3*y)+.008*grain;
      const reflection=max(.04,.52+.29*y+.23*cos(6.7*x-1.3*y));
      // The sill, bookcase behind the middle panes and warm lintel are
      // continuous across the public reading rooms, even at night.
      const litEdge=1-.29*exp(-15*x)-.31*exp(-15*(1-x));
      const shelf=y<.34 && y>.14 ? (line(x,6)<.092||line(y,12)<.088 ? .39 : .71) : 1;
      const shade=y<.09 || y>.932 ? .41 : 1;
      const wash=lit?(.36+.19*reflection+.21*y+.3*glow)*litEdge*shelf*shade:.18+.079*y;
      return [scale(base,glass*v),scale(lit?[175,149,116]:[83,131,175],wash*v),63,76];
    }
    case 3: {
      // Vent blocks, with a recessed dark core and a sunlit lower return.
      const a=(x*6)%1,b=(y*5)%1;
      const j=min(a,1-a,b,1-b);
      const tone=j<.035 ? .69 : j>.24 ? .28 :j>.165?(b<.23?1.23:b>.75 ? .52 : .76):.96;
      return [scale([169,150,138],tone+.052*grain),scale([40,33,30],tone),224,7];
    }
    case 4:
      return [scale([72,79,85],.85+.12*cos(5.3*x)+.04*y),scale([94,78,56],.22+.56*glow),113,67];
    case 5: {
      const seam=line(x,5)<.035||line(y,5)<.035;
      const tone=(seam ? .73 : .96)+.046*grain-.025*cos(floor(x*5)*61+floor(y*5)*3);
      return [scale([161,163,162],tone),scale([129,105,71],.18+.39*dot((x-.5)*2.1,(y-.28)*2.82)),198,4];
    }
    case 6: {
      const strip=floor(10*y), end=line(x+.037*strip,2);
      const tone=.91+.075*cos(11*floor(x*2)+strip*17)+.033*grain+.03*sin(y*213+x*7);
      const q=line(y,10)<.047 || end<.021 ? .69 : tone;
      return [scale([165,147,125],q),scale([122,96,65],q*(.42+.28*glow)),157,12];
    }
    case 7:
      return [scale([233,230,221],shade+.01*grain),scale([151,143,123],.4+.39*glow),207,5];
    case 8: {
      // Hand-painted book spines with staggered tops and pale call slips.
      const j=floor(x*18), n=.5+.5*cos(j*407), d=x*18-j, h=.69+.255*n;
      if(y>h || d<.109 || j===13) return [scale([103,66,38],shade),[41,27,15],203,0];
      const colors=[[187,206,211],[206,169,91],[172,93,72],[227,221,204],
        [178,184,150],[235,227,212],[58,84,111],[128,78,51]];
      const color=abs(y-.18)<.067 || abs(y-h+.097)<.025 ? [240,225,199] : colors[(j*5)%8];
      const gain=shade*(.82+.15*y+.05*n+.035*grain);
      return [scale(color,gain),scale(color,.47*gain+.084*glow),198,3];
    }
    case 9:
      return [scale([50,55,60],.9+.12*cos(9*x)),[23,25,28],91,91];
    case 10: {
      const timber=.95+.035*cos(y*148+4*x)+.033*grain;
      return [scale([189,128,72],timber*shade),scale([148,102,53],.45+.25*glow),152,11];
    }
    case 11: {
      const glow=.92+.06*sin(Math.PI*x)-.08*y+.016*grain;
      return [scale([255,238,199],glow),scale([255,228,177],glow),170,6];
    }
    case 12: {
      const edge=y<.06;
      return [scale([138,141,144],edge?1.26:shade+.042*grain),edge?[94,87,76]:[55,55,53],205,7];
    }
    case 13: {
      const g=.93+.027*grain+.025*cos(y*119+x*3);
      return [scale([118,65,43],g*shade),scale([82,46,26],g),144,8];
    }
    case 14: {
      const safety=abs(y-.4)<.033;
      return [safety?[165,171,171]:scale([61,93,110],sky*shade),
        safety?[86,75,59]:scale([167,138,102],.28+.45*glow),51,77];
    }
    case 15: {
      const soffit=y<.5;
      const d=(x-.5)**2+(2*y-(soffit ? .46 : 1.545))**2;
      const halo=exp(-5*d);
      if(d<.0044) return [[245,235,216],[255,237,203],94,31];
      if(soffit) return [scale([224,227,221],.86+.14*halo),scale([124,112,90],.31+.55*halo),186,5];
      return [scale([68,75,80],.73+.34*halo),scale([111,95,75],.19+.57*halo),137,30];
    }
  }
}

export function kkotsimFinish(L) {
  return terminalFinish(L,'Kkotsim',swatch);
}

// Project a broad patch of sky across neighbouring panes. A slight change
// in tilt at the frame offsets the reflected light, not the window shape.
// Use the existing vertex tint so no image, attribute or draw is added.
function skyLight([x,y,z],tilt) {
  const slide=x-.51*y-.38*z+.23*(tilt-6);
  const cloud=dot((slide-1.4)*.52,(y-18)*.12);
  const horizon=dot((slide-21)*.28,(y-12.7)*.38);
  const terrain=.72*sin(.49*slide-2.95)+.41*sin(.77*x-.5*z);
  const a=2.95+.093*(y-9)+1.37*terrain+4.7*cloud+3.62*horizon;
  return min(7,max(1,round(a)));
}

// Keep the vent blocks unchanged. The grid, frit and night lighting use
// the same local UV while the reflected sky crosses their boundaries.
export function glazing(b,f,a,c,lo,hi,d,tile,tint=7) {
  const vertices=[f(a,lo,d),f(c,lo,d),f(c,hi,d),f(a,hi,d)];
  const n=f(0,0,1).map((v,i)=>v-f(0,0,0)[i]);
  const uv=[[2,61],[61,61],[61,2],[2,2]];
  const colors=uv.map(([u,v],j)=>{
    const value=tile===3 ? tint : skyLight(vertices[j],tint);
    return [(248+value)/255,(u+64*(tile%4))/255,(v+64*(tile>>2))/255];
  });
  b.pushIndexedMesh(0,vertices,[n,n,n,n],colors,[0,1,2,0,2,3]);
}
