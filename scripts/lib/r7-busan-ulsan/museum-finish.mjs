// An original bake using the one-draw surface handoff from bexco-material.mjs.
// The reflected sky spans several curtain bays. Illumination is estimated, and
// the game fades just its emissive map as day breaks. No photo pixels or logos.
import { PNG } from 'pngjs';

const { abs, exp, max, min, round, floor, sin } = Math;
const strength = (rgb, k) => rgb.map(x => round(x*k));
const black = [0,0,0], white = [255,255,255];
const line = (u,n) => abs(u*n - round(u*n));
const pool = (x,y) => exp(-x*x-y*y);
function swatch(slot,u,v) {
  const x = min(1,max(0,u)), y = min(1,max(0,v));
  const wash = .78 + .16*x + .09*y;
  // Colour and emission use sRGB. Metalness and roughness are linear.
  switch (slot) {
    case 0: // Existing r7 materials
      if (x<.33) return [white,black,174,4];
      if (x<.67) return [white,black,56,60];
      return [white,[123,113,96],87,16];
    case 1: { // Tinted curtain glazing, reflected skyline and warm soffit
      const horizon = .24+.035*sin(x*9)+.086*sin(21*x)+.08*sin(x*4+1)-.11*(x>.6);
      const haze = pool((x-.25)*2.3,(y-.65+.35*x)*5);
      const band = .86 + .25*y + .21*haze - .23*(y<horizon) - .42*y**5 + .08*sin(x*13);
      const sky = [81+28*haze,143+18*haze,173+13*haze];
      const lit = .08+.48*pool(5*(x-.61),3*(y-.65))+.22*pool((x-.15)*9,5*(y-.58));
      const rail = y>.58 && abs(y-.76-.13*abs(x-.52))<.011;
      return [strength(sky,band),rail ? [181,169,151] :
        [round(42+154*lit),round(66+106*lit),round(83+54*lit)],45,38];
    }
    case 2: { // The three pairs of doors share one reflection.
      const frame = y < .73 ? max(pool(66*(x-.452),0),pool(68*(x-.82),0)) : 0;
      const slat = x < .23 && y < .71 ? pool(7*line(x,16),0) : 0;
      const lower = y < .18+.16*abs(x-.55);
      const desk = y > .24 && y < .44 && x > .58 && x < .91;
      const light = .23+.54*pool((x-.63)*3.6,(y-.71)*2.1)
        +.39*pool((x-.17)*6,4*(y-.57))+.12*pool((x-.72)*6,y*5);
      const shade = (1-.47*frame-.32*slat)*(lower ? .79 : desk ? .62 : 1)*(.89+.18*y+.08*sin(19*x));
      // Feather narrow lines in swatch space. Distant jambs and ceiling
      // strips would otherwise alias into steps on the small light map.
      const rear = x>.212 && x<.734 ? pool((y-.818)*52,0) : 0;
      const side = y<.807 ? 0 : max(pool((x-.222+.45*(y-.815))*43,0),pool((x-.727-.39*(y-.815))*43,0));
      const bar = max(rear,side);
      const tint = x < .26 ? [155,177,198] : [241,194,139];
      const glow = strength(tint,light*shade*(y>.73 ? .81 : 1)).map((v,i)=>
        round(v+([223,204,166][i]-v)*bar));
      return [strength([125,162,178],shade*(1.1+.33*bar)),glow,52,36];
    }
    case 3: return [strength([43,56,62],wash),[14,19,23],132,72];
    case 4: { // Polished edges
      const s = .68+.27*x+.13*y+.27*pool((x-.34)*11,0)-.18*pool((x-.73)*14,0);
      return [strength([184,194,195],s),strength([59,65,74],s),74,119];
    }
    case 5: { // Guard lights. Opaque tints separated by open space at the top.
      const s = .71+.18*y+.15*x+.16*pool(5*(x-y*.3-.2),0);
      return [strength([151,187,192],s),strength([39,64,75],s),63,45];
    }
    case 6: { // Recessed downlights on soffit panels
      const shine = pool((x-.5)*2.6,(y-.48)*3.1);
      return [strength([190,194,189],.81+.17*shine-.1*y),
        strength([200,169,134],.23+.5*shine),149,14];
    }
    case 7: return [[244,234,198],[255,238,191],99,5];
    case 8:
    case 14: { // Sawn paving with joints; warmer spill at the threshold
      const part = line(x,3)<.027 || line(y,4)<.032;
      const variation = .88+.048*sin(floor(x*3)*3.61+floor(y*4)*8.6);
      const k = part ? .76 : variation;
      const fall = slot===14 ? .32+.67*pool((x-.56)*2.1,(y-.2)*1.9) : .25;
      return [strength([192,190,181],k),strength([164,139,109],k*fall),205,2];
    }
    case 9: { // Step: cool riser recess, brighter front edge
      const k = .74+.26*y+.14*(y>.85)-.21*(y>.91)-.23*(line(x,3)<.032);
      return [strength([199,197,188],k),strength([159,153,140],k*(.44+.26*y)),211,3];
    }
    case 10: { // Warning studs
      const pin = Math.hypot(line(x,8),line(y,4))<.25;
      return [pin ? [224,175,75] : [183,135,51],pin ? [134,97,38] : [88,60,24],167,3];
    }
    case 11: return [strength([37,40,47],.75+.32*y),[17,20,24],94,32];
    case 12: return [strength([62,45,43],.76+.29*y+.04*sin(x*6)),[25,19,17],155,36];
    case 13: return [strength([239,239,230],wash),strength([163,163,152],wash),116,40];
    case 15: return [strength([209,210,204],wash),strength([77,77,75],wash),193,2];
  }
}

function atlas(doc) {
  const names = ['Stone and glass','Window lights','Surface finish'];
  const maps = names.map(() => new PNG({width:256,height:256}));
  for (let j=0;j<256;j++) for (let i=0;i<256;i++) {
    const [base,glow,rough,metal] = swatch(4*(j>>6)+(i>>6),((i%64)-2)/59,1-((j%64)-2)/59);
    for (const [m,rgb] of [base,glow,[255,rough,metal]].entries())
      maps[m].data.set([...rgb.map(x=>min(255,max(x,0))),255],4*(j*256+i));
  }
  return maps.map((m,i)=>doc.createTexture(names[i])
    .setImage(PNG.sync.write(m)).setMimeType('image/png'));
}

const colorId = (rgb,i) => rgb[i]*65536 + rgb[i+1]*256 + rgb[i+2];

// The levelled exporter welds all attributes, including colours, before the
// finish hook. Carry each loop UV and shade through that weld in eight unused
// red values. Restore plain vertex colours and a normal UV attribute here.
export function museumMaterial({b,d}) {
  const hall = new Map();
  for (const builder of [b,d]) for (const [slot,bucket] of builder.buckets.entries()) {
    const rgb = bucket.color.map(v=>round(v*255));
    for (let i=0;i<rgb.length;i+=3) {
      const key = colorId(rgb,i);
      if (rgb[i]>=248 || hall.has(key) && slot!==hall.get(key)) throw Error('Ulsan Art Museum surface colour collision');
      hall.set(key,slot);
    }
  }

  return doc => {
    const [p] = doc.getRoot().listMeshes()[0].listPrimitives();
    const colors = p.getAttribute('COLOR_0').getArray(), uv = new Uint8Array(colors.length/3*2);
    for (let i=0,j=0;i<colors.length;i+=3,j+=2) {
      if (colors[i]>=248) {
        uv[j]=colors[i+1]; uv[j+1]=colors[i+2];
        colors.fill(255-16*(255-colors[i]),i,i+3);
      } else {
        const slot = hall.get(colorId(colors,i));
        if (slot==null) throw Error('Unknown Ulsan Art Museum shell colour');
        uv[j]=slot*21+10; uv[j+1]=32;
      }
    }
    p.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(p.getAttribute('POSITION').getBuffer())
      .setType('VEC2').setArray(uv).setNormalized(true));
    const [base,emission,finish] = atlas(doc);
    const mat = p.getMaterial().setBaseColorTexture(base).setEmissiveTexture(emission).setEmissiveFactor([1,1,1])
      .setMetallicFactor(1).setRoughnessFactor(1).setMetallicRoughnessTexture(finish).setExtras({receiveShadow:true});
    for (const info of [mat.getBaseColorTextureInfo(),mat.getEmissiveTextureInfo(),mat.getMetallicRoughnessTextureInfo()])
      info.setWrapS(33071).setWrapT(33071).setMinFilter(9729).setMagFilter(9729);
  };
}
