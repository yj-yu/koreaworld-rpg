// Swatches shared by the original ribbon roofs and the Blender frontage.
// Albedo and emissive RGB are sRGB. The roughness and metal channels are linear.
// The last four cells form a single detail on the flush fountain (no water FX).
import { PNG } from 'pngjs';

const { abs, exp, atan2, hypot, PI, max, min, round, floor } = Math;
const scale = (rgb,k) => rgb.map(c=>round(c*k));
const white = [255,255,255], black = [0,0,0];
const joint = (x,n) => abs(n*x-round(n*x));
const pool = (x,y) => exp(-x*x-y*y);

function swatch(slot,x,y) {
  const shade = .74+.18*x+.12*y;
  switch (slot) {
    case 0: // Existing roof, metal, windows and the strip lamps
      if (x<.25) return [white,black,144,18];
      if (x<.50) return [white,black,54,107];
      if (x<.75) {
        if (y>.80) return [[63,55,48],[176,116,88],77,54];
        if (y>.60) return [[60,66,75],[96,144,156],74,63];
        if (y<.20) return [[44,54,59],[12,12,12],96,24];
        return [white,[89,118,120],69,53];
      }
      if (y<.25) return [[143,69,96],[18,7,8],220,0];
      if (y<.5) return [[72,118,56],[10,19,8],213,0];
      if (y<.75) return [[208,196,164],[143,122,85],149,16];
      return [[240,235,209],[230,221,199],108,31];
    case 1: { // Doors. Glimpses of the inner frame and reflected light
      const c = x-.19*y;
      const outside = .25*pool((c-.52)*7,(y-.5)*3)+.35*pool((c-.17)*18,2*y);
      const ceiling = .28*pool((x-.55)*3,27*(y-.74-.17*abs(x-.5)));
      const shadow = .29*pool((x-.81)*18,y-.54)+.13*pool(x-.20,(y-.34)*21);
      const inside = .34*pool(2*(x-.53),3*(y-.59))+.18*pool(3*x,2*(y-.32));
      return [scale([96,154,158],.58+.4*y+outside+ceiling-shadow),
        scale([199,185,152],.2+.39*y+inside+.5*ceiling-.4*shadow),62,58];
    }
    case 2: { // Teal insulating glass and the setback horizontal rails
      const frame = joint(y,3)<.036 || joint(x,2)<.032;
      const grad = .56+.36*y+.36*pool((x-.41*y-.15)*3,y-.59);
      const glow = .16+.30*y+.24*pool((x-.54)*1.18,(y-.65)*1.68)+.145*pool(x,14*(joint(y,3)-.28));
      return [frame ? [42,63,69] : scale([71,138,150],grad),
        frame ? [8,16,17] : scale([147,181,185],glow),55,82];
    }
    case 3: { // Long illuminated band behind narrow aluminium fins
      const fin = joint(x,6)<.075;
      const veil = .67+.3*y+.25*pool(3*(x-.65),5*(y-.36));
      const lamp = .68+.25*y+.29*pool(2*(x-.6),7*(y-.79));
      return [fin ? [109,128,133] : scale([60,133,140],veil),
        fin ? [35,51,58] : scale([174,204,202],lamp),58,78];
    }
    case 4: { // The cladding is brightest just above the window band
      const edge = joint(y,7)<.042 || joint(x,2)<.032;
      const wash = .32+.67*pool((x-.48)*1.18,y*1.68)+.12*(1-y);
      return [scale([208,209,202],edge ? .73 : shade),
        scale([143,132,113],wash*(edge ? .7 : 1)),138,43];
    }
    case 5: { // Recessed strips in the soffit
      const strip = abs(y-.71)<.022 && x>.21 && x<.79;
      const halo = .21+.72*pool(2.4*(x-.5),4.5*(y-.71));
      return [scale([163,171,169],joint(x,7)<.055 ? .69 : shade),
        strip ? [236,223,184] : scale([170,151,119],halo),159,41];
    }
    case 6: return [scale([139,133,123],shade),[35,29,22],202,6];
    case 7: { // Satin metal picks up short, sharp highlights
      const rim = .63+.42*pool((x-.36)*4,y-.67);
      return [scale([207,212,213],rim),scale([77,78,76],rim*.82),83,118];
    }
    case 8: { // Bands in the plaza align with the passage under the wing
      const joints = joint(x,4)<.05 || joint(y,4)<.05;
      const light = .18+.16*pool((x-.55)*2,(y-.06)*2.1);
      return [scale([183,172,157],joints ? .71 : .93+.034*((floor(4*x)+floor(4*y))%3)),
        scale([136,118,92],light*(joints ? .69 : 1)),218,7];
    }
    case 9: {
      const edge = y<.10, groove = (y>.19&&y<.28) || joint(x,5)<.028;
      const glaze = .36+.41*pool((x-.5)*2,y*2.7);
      return [scale(edge ? [207,202,184] : [130,119,109],groove ? .49 : .92),
        scale([151,132,101],edge ? .87 : glaze*(groove ? .46 : 1)),202,8];
    }
    case 10: {
      const r = hypot(x-.5,y-.5)*2, turn = atan2(y-.5,x-.5)/(2*PI);
      const ring = r<.83 && joint(r+.011,5)<.063;
      const dot = r<.75 && joint(r+.11,5)<.083 && joint(turn,12+8*floor(r*5))<.155;
      const c = ring || dot ? [64,67,67] : abs(r-.92)<.021 ? [94,170,181] : [179,176,165];
      return [c,scale(c,.26),205,12];
    }
    case 12: { // Pool of light on the paving, fading out from each door
      const edge = y<.27, jointed = joint(x,4)<.025 || joint(y,4)<.025;
      const halo = .18+.83*pool(2.24*(x-.51),2.49*y)+.18*pool(16*(joint(x,3)-.5),6*y);
      return [scale(edge ? [105,100,93] : [184,177,164],jointed ? .73 : .93),
        scale([202,168,121],halo*(jointed ? .77 : 1)),205,9];
    }
    case 13: return [[117,122,128],[75,61,42],194,15];
  }
}

function atlas(doc) {
  const names = ['Square and windows','Evening lighting','Surface finishes'];
  const maps = names.map(()=>new PNG({width:256,height:256}));
  const clamp = x => min(1,max(0,x));
  for (let j=0;j<256;j++) for (let i=0;i<256;i++) {
    const tile = i>=128 && j>=128 ? 128 : 64;
    const u = a=>clamp(((a%tile)-2)/(tile-5));
    const [base,glow,rough,metal] = swatch(tile===128 ? 10 : 4*(j>>6)+(i>>6),u(i),1-u(j));
    for (const [m,rgb] of [base,glow,[255,rough,metal]].entries())
      maps[m].data.set([...rgb.map(c=>min(255,max(0,c))),255],4*(j*256+i));
  }
  return maps.map((m,i)=>doc.createTexture(names[i]).setImage(PNG.sync.write(m)).setMimeType('image/png'));
}

const colorId = (rgb,i) => rgb[i]*65536 + rgb[i+1]*256 + rgb[i+2];

// The levelled exporter welds all attributes, including colours, before the
// finish hook. Carry each loop UV and shade through that weld in eight unused
// red values. Restore plain vertex colours and a normal UV attribute here.
export function gwangjuMaterial({b,d}) {
  const hall = new Map();
  for (const builder of [b,d]) for (const [slot,bucket] of builder.buckets.entries()) {
    const rgb = bucket.color.map(v=>round(v*255));
    for (let i=0;i<rgb.length;i+=3) {
      const key = colorId(rgb,i);
      if (rgb[i]>=248 || hall.has(key) && slot!==hall.get(key)) throw Error('Gwangju surface colour collision');
      hall.set(key,slot);
    }
  }

  return doc => {
    const [p] = doc.getRoot().listMeshes()[0].listPrimitives();
    const colors = p.getAttribute('COLOR_0').getArray(), uv = new Uint8Array(colors.length/3*2);
    for (let i=0,j=0;i<colors.length;i+=3,j+=2) {
      if (colors[i]>=248) {
        uv[j]=colors[i+1]; uv[j+1]=colors[i+2];
        colors.fill(255-26*(255-colors[i]),i,i+3);
      } else {
        const slot = hall.get(colorId(colors,i));
        if (slot==null) throw Error('Unknown Gwangju shell colour');
        uv[j]=slot*16+8; uv[j+1]=32;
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
