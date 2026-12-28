// Procedural materials for BEXCO. The Blender front and the existing halls share
// one material, one draw and the existing time-of-day control. Each slot has a
// two-pixel border. No photograph, lettering or external texture is included.
import { PNG } from 'pngjs';

const { abs, exp, max, min, round, floor } = Math;
const strength = (rgb, k) => rgb.map(x => round(x*k));
const black = [0,0,0], white = [255,255,255];
const line = (u,n) => abs(u*n - round(u*n));
const pool = (x,y) => exp(-x*x-y*y);

function swatch(slot,u,v) {
  const x = min(1,max(0,u)), y = min(1,max(0,v));
  const h = floor(y*4), jamb = line(x,3)<.045, edge = line(y,4)<.042;
  const wash = .8 + .15*x + .15*y;
  // Albedo and light in sRGB. Roughness and metalness in linear space.
  switch (slot) {
    case 0: // Existing panels, glazing and loading dock lamps, sampled at three points
      if (x<.33) return [white,black,140,26];
      return x<.67 ? [white,black,44,100] : [white,[235,196,142],80,13];
    case 1: { // Door leaves. The mullions, safety strips and pulls are real geometry.
      const veil = .61+.39*y+.34*pool(8*(x-.33*y-.25),1-y);
      const ceiling = max(0,1-abs(y-.77-.14*abs(x-.55))*36)*(.54+line(x,2));
      const interior = .3*pool((x-.54)*2,(y-.61)*7)+.18*pool((x-.72)*4,(y-.32)*4);
      const reflected = .22*pool((x-.64)*15,(y-.27)*4)+.16*pool((x-.22)*19,(y-.46)*2);
      const light = .18+.52*y+.39*pool((x-.7)*3,(y-.63)*3)+.21*pool((x-.22)*6,(y-.51)*3);
      const glint = .29*pool(3*(line(x,2)-.5),40*(y-.81));
      return [strength([117,161,166],veil+interior+.38*ceiling-reflected),
        strength([178,194,177],light+glint+.23*ceiling),52,83];
    }
    case 3: { // Skylights, catching more sky towards the ridge
      const frame = jamb || line(y,8)<.055;
      const light = .15 + pool((x-.42)*1.8,(y-.74)*7)*.54;
      return [frame ? [117,141,145] : strength([124,178,179],.69+.36*y+.11*x),
        frame ? black : strength([74,124,127],light),55,86];
    }
    case 4: { // North and south curtain walls
      const stud = line(x,4)<.055 || line(y,6)<.056;
      const light = .23+pool(2.5*(x-.62),5*(y-.71))+.39*pool(2*x,5*(y-.25));
      return [stud ? [64,83,91] : strength([74,151,151],.63+.42*y+.15*x),
        stud ? black : strength([65,108,98],light),50,74];
    }
    case 2:
    case 5: { // Recessed lit bands, dark mullions in front of the light
      const frame = jamb || edge;
      const light = .39+.38*y+.52*pool(5*(x-.55),8*(y-.81))-.13*(h===0);
      return [frame ? [56,76,89] : strength([38,79,105],wash+.04*(h%2)),
        frame ? [6,12,18] : strength(slot===2 ? [116,143,153] : [182,193,166],light),60,78];
    }
    case 6: return [strength([32,55,76],wash),[4,8,14],68,90];
    case 7: return [strength([215,217,212],line(x,2)<.015 || line(y,2)<.03 ? .73 : wash),[9,12,15],139,48];
    case 8: return [strength([182,171,153],jamb || edge ? .78 : wash),[15,13,10],222,4];
    case 9: { // Further back on the ground floor
      const frame = line(x,4)<.044 || edge;
      const light = .22+.48*pool((x-.44)*2,(y-.55)*4)+.38*pool((x-.9)*7,(y-.69)*18);
      return [frame ? [69,89,92] : strength([71,118,129],wash),
        frame ? black : strength([158,156,133],light),72,57];
    }
    case 10: return [strength([198,201,201],wash),[28,31,32],80,109];
    case 11: {
      const light = .15+.74*pool((line(x,2)-.5)*5.8,(y-.86)*6);
      return [strength([158,169,168],line(y,6)<.034 ? .72 : wash),strength([158,156,146],light),168,31];
    }
    case 12: return [[255,250,231],[255,246,211],70,25];
    case 13: { // Joints run through each half bay. Grazing light under the truss.
      const dark = abs(y-.14)<.019 || abs(y-.86)<.019;
      const stone = line(x,5)<.038 || line(y,9)<.056 ? .89 : 1;
      const light = .11+.54*pool((x-.5)*2.1,(y-.76)*3.3)+.4*pool((x-.46)*2,y*5.2);
      return [strength(dark ? [98,108,115] : [196,189,176],stone*(.71+.29*y)),
        strength([137,130,112],light*stone*(dark ? .55 : 1)),222,3];
    }
    case 14: {
      const light = .23+.58*pool((x-.25)*1.45,(y-.79)*2.7);
      return [strength([213,212,202],wash),strength([142,139,128],light),164,17];
    }
    case 15: {
      const stud = line(x,8)<.071 || line(y,8)<.076;
      const shade = .61+.45*y+.075*floor(4*x);
      return [stud ? [43,63,90] : strength([44,87,137],shade),
        stud ? black : strength([20,39,68],shade),58,79];
    }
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
export function bexcoMaterial({b,d}) {
  const hall = new Map();
  for (const builder of [b,d]) for (const [slot,bucket] of builder.buckets.entries()) {
    const rgb = bucket.color.map(v=>round(v*255));
    for (let i=0;i<rgb.length;i+=3) {
      const key = colorId(rgb,i);
      if (rgb[i]>=248 || hall.has(key) && slot!==hall.get(key)) throw Error('BEXCO surface colour collision');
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
        if (slot==null) throw Error('Unknown BEXCO shell colour');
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
