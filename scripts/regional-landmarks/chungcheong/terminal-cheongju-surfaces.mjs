// Original lighting study, no photographs or external textures. Seven
// degrees of ambient occlusion on the folds, warm lobby and cool coach hall
// in one 256px atlas. No transparent panes or additional scene lights.
import { PNG } from 'pngjs';

const {abs,cos,exp,floor,min,max,round,sin} = Math;
const white = [255,255,255];
const scale = (rgb,k) => rgb.map(c=>round(c*k));
const joint = (x,n) => abs(n*x-round(n*x));
const halo = (x,y) => exp(-x*x-y*y);

function swatch(tile,x,y) {
  switch (tile) {
    case 0: return [white,[4,6,10],154,21]; // inherited apartment block
    case 1: { // Two reflected door jambs behind the polished glass
      const c=x+.19*y;
      const jamb=.27*halo((c-.24)*26,y-.5)+.31*halo((c-.86)*32,y-.44);
      const ceiling=.47*halo((x-.54)*3,(y-.76+.13*x)*28);
      const shoulder=.32*halo((x-.33*y)*5,(y-.48)*1.72);
      const glow=.23+.50*halo((x-.48)*1.95,(y-.59)*1.93);
      const decal=abs(y-.45)<.018;
      return [scale([136,175,189],.71+.23*y+shoulder+ceiling-jamb+(decal ? .3 : 0)),
        scale([191+9*x,172+8*y,126+39*y],glow+.72*ceiling-.78*jamb),56,74];
    }
    case 2: { // Afternoon sky broken by darker reflected rooftops
      const skyline=.37+.037*sin(x*19)-.025*cos(x*31)+.019*floor(1.3*cos(x*42));
      const edge=halo(x-.5,(y-skyline)*13);
      const glint=.22*halo(6*(x-.17-.32*y),y-.72);
      const k=.65+.58*y-.21*edge+glint+(y>skyline ? .07:-.04);
      const beam=.32*halo(x*2-1,(y-.68)*18);
      return [scale([82,121,149],k),scale([92,129,145],.21+.21*y+beam+glint),76,82];
    }
    case 3: {
      const sash=joint(x,4)<.063||joint(y,2)<.044;
      const edge=halo(x*1.5-.75,18*(y-.77));
      const shade=.68+.44*y+.26*halo(8*(x-.32+.18*y),y-.43);
      return [sash?[161,164,161]:scale([77,99,121],shade),
        sash?[19,22,31]:scale([94,119,125],.28+.18*y+.48*edge),83,75];
    }
    case 4: {
      const seam=joint(x,6)<.041||joint(y,8)<.04;
      const k=seam ? .949 : .982+.015*sin(floor(6*x)*1.2+floor(8*y)*7);
      return [scale([205,188,158],k),scale([43,37,29],.38+.45*y*y),165,16];
    }
    case 5: { // Recessed downlights in a near-black slatted soffit
      const a=joint(x+.25,2), b=joint(y+.25,2);
      const fall=halo(3.7*a,4*b);
      const slat=joint(x,12)<.13;
      const lamp=(a*a+b*b)<.0029;
      return [lamp?[248,242,222]:scale([102,104,107],(slat ? .68 : .9)+.39*fall),
        lamp?[255,239,195]:scale([172,145,112],(.19+.59*fall)*(slat ? .65 : 1)),127,26];
    }
    case 6: {
      const k=joint(y,5)<.038 || abs(x-.12)<.011 ? .76 : .98;
      const glow=.24+.41*y*y+.18*halo(x-.45,8*y);
      return [scale([218,204,184],k),scale([147,124,99],glow*k),153,23];
    }
    case 7: {
      const sheen=.59+.61*halo((x-.42)*4,y-.47);
      return [scale([206,211,214],sheen),scale([95,106,112],sheen),61,143];
    }
    case 8: {
      // The outer door reflects the canopy. A row of paler, distant
      // posts and the light along the inner ceiling read through the sides.
      const header=.717-.093*x;
      const frame=abs(x+.18*y-.43)<.035 || abs(x-.88)<.034;
      const pane=halo(3.3*x-1.7,2.3*y-1.44);
      const line=halo(1.5*x-.48,31*(y-header));
      const desk=abs(y-.276)<.063 && x>.07 && x<.73;
      const k=.67+.33*y+.29*line+(frame ? .20 : 0);
      return [scale([105,137,151],desk ? .59 : k),
        scale([159,165,146],desk ? .17 : .23+(frame ? .13 : .33)*pane+.41*line),60,71];
    }
    case 9: {
      const seam=joint(x,5)<.048||joint(y,6)<.049;
      const grain=.956+.036*sin(5*floor(x*5)+11*floor(y*6));
      const glow=.15+.46*halo(2.3*(x-.48),2.4*(y-.43));
      return [scale([190,182,164],seam ? .78:grain),
        scale([170,143,100],glow*(seam ? .72 : 1)),179,15];
    }
    case 10: {
      const ridge=joint(x,4)<.101;
      return [scale([238,179,76],ridge ? .81 : 1),scale([167,117,50],ridge ? .42 : .59),164,7];
    }
    case 11: return [[48,50,58],[11,15,21],122,41];
    case 12: {
      const slats=joint(y,13)<.14||joint(x,4)<.066;
      return [slats?[139,132,120]:[80,76,71],slats?[21,20,17]:[11,12,14],122,62];
    }
    case 13: return [[221,223,220],scale([102,100,93],.48+.31*y),147,48];
    case 14: return [[155,154,151],[18,18,20],183,18];
    case 15: {
      const k=.16+.33*y+.17*halo(2.3*x-1,3*y-1.6);
      return [white,scale([122+27*x,133,138-18*x],k+.11*halo(2*x-1,15*(y-.79))),64,68];
    }
  }
}

function finishes(doc) {
  const labels = ['Glazing and masonry','Shelter lighting','Cheongju surfaces'];
  const maps = labels.map(()=>new PNG({width:256,height:256}));
  const f=x=>min(1,max(0,(x%64-2)/59));
  for (let j=0;j<256;j++) for (let i=0;i<256;i++) {
    const [color,glow,rough,metal]=swatch(4*(j>>6)+(i>>6),f(i),1-f(j));
    const offset=4*(j*256+i);
    for (const [m,rgb] of [color,glow,[255,rough,metal]].entries())
      maps[m].data.set([...rgb.map(k=>min(255,max(0,k))),255],offset);
  }
  return maps.map((m,i)=>doc.createTexture(labels[i]).setImage(PNG.sync.write(m)).setMimeType('image/png'));
}

// The existing exporter welds colour attributes. Reserve eight unused red
// values for the Blender corner tint and carry the two UV bytes alongside.
// Restore RGB and a regular UV accessor before export, with no run-time work.
export function terminalFinish({b,d}) {
  // Some blue panes in the inherited wings are identical by day but only
  // one of them lights up. Preserve the tower glow bucket through weld.
  const lit=[], byColor=new Map();
  for (const builder of [b,d]) for (const [slot,bucket] of builder.buckets.entries()) {
    const rgb=bucket.color;
    for (let i=0;i<rgb.length;i+=3) {
      if (round(rgb[i]*255)>=248) throw Error('Cheongju shell colour conflict');
      if (slot!==2) continue;
      const color=rgb.slice(i,i+3).map(c=>round(c*255));
      const key=color.join(',');
      if (!byColor.has(key)) {
        byColor.set(key,lit.length);
        lit.push(color);
      }
      const k=byColor.get(key);
      if (k>=65536) throw Error('Too many lit colours');
      rgb[i]=248/255;
      rgb[i+1]=(k>>8)/255;
      rgb[i+2]=(k&255)/255;
    }
  }
  return doc => {
    const [p]=doc.getRoot().listMeshes()[0].listPrimitives();
    const pos=p.getAttribute('POSITION').getArray(), step=doc.getRoot().listNodes()[0].getScale()[1];
    const rgb=p.getAttribute('COLOR_0').getArray(), uv=new Uint8Array(rgb.length/3*2);
    for (let i=0,j=0;i<rgb.length;i+=3,j+=2) {
      if (rgb[i]>248) {
        uv[j]=rgb[i+1]; uv[j+1]=rgb[i+2];
        rgb.fill(255-(255-rgb[i])*23,i,i+3);
      } else {
        uv[j]=8; uv[j+1]=32;
        if (rgb[i]===248) {
          const color=lit[rgb[i+1]*256+rgb[i+2]];
          rgb.set(color,i);
          // A different tint and ceiling strip for each inherited lit bay.
          const h=pos[i+1]*step;
          uv[j]=194+color[1]%60;
          uv[j+1]=194+round(29+28*cos(h*1.18));
        }
      }
    }
    p.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(p.getAttribute('POSITION').getBuffer())
      .setType('VEC2').setArray(uv).setNormalized(true));
    const [color,glow,orm]=finishes(doc);
    const material=p.getMaterial().setBaseColorTexture(color).setEmissiveTexture(glow).setEmissiveFactor([1,1,1])
      .setMetallicFactor(1).setRoughnessFactor(1).setMetallicRoughnessTexture(orm).setExtras({receiveShadow:true});
    for (const info of [material.getBaseColorTextureInfo(),material.getEmissiveTextureInfo(),material.getMetallicRoughnessTextureInfo()])
      info.setWrapS(33071).setWrapT(33071).setMinFilter(9729).setMagFilter(9729);
  };
}
