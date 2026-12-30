// A single atlas for the earlier shell and the Blender concourse. No photos,
// signage graphics or external textures. Materials are estimates in sRGB.
import { terminalFinish } from '../honam-terminal.mjs';
import { GLASS, GLOW } from './kit.mjs';

const {abs,exp,min,round,sin} = Math;
const tint = (c,f) => c.map(v => round(v*f));
const spot = (x,y) => exp(-x*x-y*y);
const repeat = (x,n) => abs(x*n-round(x*n));

function swatch(k,x,y) {
  const grain = sin(x*141+y*587+sin(738*y-176*x)*4);
  const shade = 1-.18*exp((y-1)*6)-.072*exp(-20*x);
  const pool = spot((x-.5)*3,(y-.68)*2.4);
  const seam = (u,v) => min(repeat(x,u),repeat(y,v)) < .052;
  switch (k) {
    case 0: // Reserve the first texel block for vertex colours from the old shell.
      if (x<.25) return [[255,255,255],[10,13,16],177,8];
      if (x<.50) return [tint([129,51,42],shade+.018*grain),[34,16,13],136,28];
      if (x<.75) return [tint([224,175,57],.95+.04*grain),[83,59,21],178,9];
      return [tint([114,144,150],shade),[39,56,64],96,44];
    case 1: { // Warm ivory painted cement, darker where the eaves shelter it.
      const weather=shade-.022*abs(sin(38*x)+sin(63*x))+.019*grain;
      return [tint([228,222,201],weather),tint([64,59,49],.48+.5*pool),208,4];
    }
    case 2: { // Five separate lamp cones across the navy sign.
      const beam=spot(repeat(x,5)*2.4,(1-y)*1.65);
      return [tint([34,48,76],.84+.23*beam),tint([57,69,97],.4+.93*beam),155,23];
    }
    case 3:
    case 11: { // Blue sky reflected above the strip lights in a warm waiting room.
      const on = k===11, lintel=y>.745&&y<.775&&x>.13&&x<.80;
      const sky=.50+.47*y+.15*sin(x*5+y*.48)+.071*sin(x*8+y*2);
      const gain=(x<.024||x>.976||y<.028||y>.975 ? .4 : 1)*(y<.18 ? .69 : 1)*shade;
      const glow=on&&lintel?[183,178,145]:on?[178,154,104]:[58,77,95];
      return [tint(on?[150,178,171]:[95,127,143],(sky+.077*pool)*gain),
        tint(glow,(on&&lintel?1:.33+.60*pool)*gain),65,61];
    }
    case 4: { // Anodised door stile, with a soft reflected edge.
      const blur=.92+.128*sin(9*x+4*y)+.065*sin(y*22);
      return [tint([189,195,193],blur),tint([110,115,115],blur*.69),66,165];
    }
    case 5: { // Warm diffuse ceiling light between the actual suspended fixtures.
      const beam=spot(repeat(x,2)*3.1,(y-.5)*2.8);
      const f=(seam(6,5)?.84:1)*(.89+.11*beam+.01*grain);
      return [tint([224,221,204],f),tint([191,172,132],f*(.39+.49*beam)),189,3];
    }
    case 6: {
      const f=(seam(6,6) ? .79 : .95)+.036*grain;
      const b=spot((x-.52)*2,(y-.56)*2.4);
      return [tint([194,188,170],f),tint([115,104,79],f*(.51+.46*b)),145,12];
    }
    case 7: {
      const b=spot((x-.45)*2.5,y*1.75), f=(seam(8,6)?.79:.94)+.04*grain;
      return [tint([162,154,137],f),tint([97,92,76],f*(.54+.35*b)),191,9];
    }
    case 8: return [[50,62,68],[17,24,25],148,63];
    case 9: {
      const f=(repeat(y,7)<.065?.72:.92)+.048*grain+.023*sin(87*x+y*84);
      return [tint([134,92,64],f),tint([74,49,31],f),156,15];
    }
    case 10: { // Ribbed sheet metal on the platform shelter.
      const f=repeat(x,10)<.16?.79:.97;
      return [tint([170,182,181],f),tint([63,76,84],f*(.49+.5*pool)),161,60];
    }
    case 12: return [[251,240,212],[248,221,166],119,11];
    case 13: {
      const r=Math.hypot((x-.4)*1.46,y-.5);
      const f=r>.418?1:r>.384||r<.09?.49:repeat(y,14)<.165?.61:.28;
      return [tint([207,209,199],f),tint([51,55,49],f),120,57];
    }
    case 14: {
      const f=shade+.017*grain-.071*repeat(y,6);
      return [tint([150,146,134],f),tint([56,54,47],f),198,11];
    }
    case 15: {
      // At the edge, a square of raised dots takes over from the ribs.
      const dot=spot(repeat(x,6)*3.8,repeat(y,12)*3.8);
      const f=(y<.48 ? .84+.24*dot : repeat(x,4)<.088 ? .71 : .97)+.03*grain;
      return [tint([206,164,64],f),tint([97,72,37],f),212,1];
    }
  }
}

export function seobuFinish(L) {
  const apply=terminalFinish(L,'Seobu',swatch);
  // All old windows are edge.quad (foot, head, head, foot). Feed their
  // corners through the same UV encoding as the Blender surfaces.
  for (const builder of [L.b,L.d]) for (const k of [GLASS,GLOW]) {
    const {color}=builder.buckets[k];
    if (color.length%12) throw Error('Seobu window must have four corners');
    for (let i=0;i<color.length;i+=12) {
      const lamp=k===GLOW&&color[i+1]>.73;
      const tile=k===GLASS ? 3 : lamp ? 12 : 11;
      for (let j=0;j<4;j++) {
        color[i+3*j]=(lamp?255:(k===GLASS?250:252)+i/12%(k===GLASS?6:4))/255;
        color[i+3*j+1]=(64*(tile%4)+(j<2?2:61))/255;
        color[i+3*j+2]=(64*(tile>>2)+(j===0||j===3?61:2))/255;
      }
    }
  }
  return apply;
}
