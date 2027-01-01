// One colour, night and roughness atlas. The changing sky is sampled
// across the whole bay, including its mullions, not stamped on each pane.
import { terminalFinish } from './honam-terminal.mjs';

const { abs, exp, min, max, sin, round } = Math;
const sat = x=>max(0,min(1,x));
const spot = (x,y)=>exp(-x*x-y*y);
const gain = (c,k)=>c.map(t=>round(t*k));
const mix = (a,b,t)=>a.map((v,i)=>round(v+(b[i]-v)*sat(t)));
const joint = (x,n)=>abs(x*n-round(x*n));

function swatch(slot,x,y) {
  const n = sin(287*x+433*y+sin(780*x+63*y)*4);
  const a = .9+.09*y+.025*n, side = max(0,1-.09*exp(-x*8)-.14*exp((y-1)*12));
  const warm = [228,197,142], off = [10,13,16];
  switch(slot) {
    case 0:
      if (y<.125) return [[[85,120,58],[50,93,42],[200,64,99],[244,184,175]][min(3,Math.floor(4*x))],off,204,1];
      if (x<.25) return [[255,255,255],off,150,27];
      if (x<.5) return [[63,96,110],[74,75,61],81,82];
      if (x<.75) return [[47,115,152],[90,169,205],65,89];
      return [[237,233,213],[183,156,115],108,34];
    case 1: { // pale rainscreen
      const stone = joint(x,3)<.029 || joint(y,3)<.029 ? .77 : 1;
      return [gain([231,229,218],a*side*stone),gain([52,61,66],side*stone),171,16];
    }
    case 2: { // rise of the canopy and steel returns in one reflection
      const c = .38 + sin(x*6.9)*.041 + x*.18;
      const band = y>c && y<c+.04 ? .65 : 1;
      const sky = mix([24,57,70],[35,130,170],.18+y*.82+.11*sin(x*10-y*3));
      const sun = spot((x-y*.35-.13)*3.45,(y-.9)*3);
      const stroke = .18*exp(-85*abs(y-.385+.073*x));
      const lit = spot((x-.69)*2.5,(y-.59)*4.3);
      return [gain(mix(sky,[155,205,215],sun*.53+stroke),band*side),gain(mix([15,43,68],warm,lit*.79),band),65,65];
    }
    case 3: { // dark glass balustrades, steel behind the soft highlight
      const reflection = spot((x-y*.16-.5)*5,(y-.6)*1.25);
      return [gain([98,147,155],.71+.52*reflection),gain([62,97,109],.44+.47*reflection),51,111];
    }
    case 4: return [gain([84,95,99],.75+.32*y),[19,29,32],91,136];
    case 5: return [gain([43,50,56],.70+.23*y),[14,20,24],112,60];
    case 6: return [mix([112,122,128],[204,213,222],.46+.41*sin(8*x+1.4*y)),gain([98,109,119],.69+.26*y),88,176];
    case 7: return [gain([245,241,221],a),gain([249,227,190],.83+.17*y),138,2];
    case 8: { // pavers
      const q = joint(x,5)<.037||joint(y,5)<.037 ? .82 : .99+.03*n;
      const glow = spot((x-.5)*2.3,(y-.62)*1.65);
      return [gain([197,190,173],q*side),gain([91,82,62],q*(.31+.44*glow)),202,1];
    }
    case 9: { // sawcut tread, grooved edge and low reflected step light
      const q = (.80+.15*y+.035*n)*(y<.19 && sin(106*y)>.2 ? .58 : 1);
      const halo = .4+.58*exp(-7*x)+.42*exp((x-1)*7)+.19*(1-y);
      return [gain([174,172,164],q),gain([110,102,83],q*halo),179,6];
    }
    case 10: { // ribs or raised dots on the yellow guidance strip
      const rib = .88+.115*sin(26*x+.4*sin(50*y));
      return [gain([230,176,69],rib),gain([137,103,38],rib),176,4];
    }
    case 11: {
      const h = spot((x-.23-.27*y)*2,(y-.72)*2.6)+.24*spot((x-.72)*7,(y-.44)*3);
      return [mix([83,114,126],[172,199,209],h),mix([23,49,66],[122,138,140],h*.53),64,100];
    }
    case 12: { // indirect wash around the recessed fixtures
      const v = spot((x-.5)*3.6,(y-.38)*2.2);
      return [gain([208,203,188],a*(.91+.08*v)),mix([52,53,52],warm,v*.62),148,19];
    }
    case 13: {
      const v = .47+.45*spot((x-.5)*2.1,(y-.85)*2.1);
      return [gain([173,163,145],.67+.23*y+.06*n),gain([155,133,97],v),170,6];
    }
    case 14: return [gain([77,84,85],.8+.17*sin(x*120)),gain([80,92,101],.46+.2*y),125,78];
    case 15: {
      const l = spot((x-.5)*2,(y-.8)*3.6);
      return [mix([48,74,81],[148,175,173],l*.67+y*.14),mix([36,54,64],warm,l*.68),68,54];
    }
  }
}

export function jeongeupFinish(model) {
  const finish = terminalFinish(model,'Jeongeup',swatch);
  // Carry the old illuminated accents and the rooftop letters through
  // the same weld as the new fittings. The original glass is subdued.
  const glow=model.b.buckets[2];
  for (let i=0;i<glow.color.length;i+=3) {
    const y=glow.pos[i+1];
    const tag=y>=17.1 ? 40 : glow.color[i]>.75 ? 56 : 24;
    glow.color[i]=1;
    glow.color[i+1]=tag/255;
    glow.color[i+2]=32/255;
  }
  return finish;
}
