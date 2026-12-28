// Procedural, 64 px per swatch. The original wings and the Blender frontage
// share one material in both ranges. Warm spill on the landing is in the map,
// so the scene needs no extra light sources or transparent meshes.
import { PNG } from 'pngjs';

const {abs,cos,exp,floor,min,max,round,sin} = Math;
const white = [255,255,255];
const scale = (rgb,k) => rgb.map(c=>round(c*k));
const joint = (x,n) => abs(n*x-round(n*x));
const halo = (x,y) => exp(-x*x-y*y);

function swatch(tile,x,y) {
  switch (tile) {
    case 0: // Retain the original wing colours, separate the lit windows.
      return [white,[16,19,23],151,27];
    case 1: { // Glass doors, with a second frame and the reflected canopy
      const c=x+.15*y;
      const bar=.27*halo((c-.24)*25,y-.5)+.31*halo((c-.82)*26,y-.44);
      const ceiling=.23*halo((x-.54)*3,(y-.69+.13*x)*29);
      const shoulder=.32*halo((x-.33*y)*5,(y-.48)*1.72);
      const glow=.18+.54*halo((x-.48)*1.95,(y-.59)*1.93);
      return [scale([137,182,187],.79+.23*y+shoulder+ceiling-bar),
        scale([188,169,132],glow+ceiling-.61*bar),51,73];
    }
    case 2: { // Reflected horizon on the curved panes
      const crest=.366+.039*sin(x*19)-.025*cos(x*31);
      const horizon=halo(x-.5,(y-crest)*16);
      const glint=.21*halo(6*(x-.17-.32*y),y-.72);
      const air=.67+.52*y-.21*horizon+glint;
      const beam=.19*halo(x*2-1,(y-.72)*15);
      return [scale([77,118,147],air),scale([115,143,152],.20+.24*y+beam+glint),88,73];
    }
    case 3: { // Navy ribbon windows with graduated reflections
      const sash=joint(x,4)<.063 || joint(y,3)<.044;
      const brushed=.21*halo(10*(x-.42+.20*y),1.6*(y-.41));
      const edge=halo(x*1.5-.75,18*(y-.77));
      const shadow=.71+.37*y+brushed-.095*edge;
      return [sash?[108,126,136]:scale([48,76,108],shadow),
        sash?[20,23,28]:scale([62,83,97],.33+.17*y+.49*edge),72,80];
    }
    case 4: {
      const k=.81+.22*y;
      return [scale([212,215,211],k),scale([96,89,75],1-.52*y),130,42];
    }
    case 5: { // Recessed fixture and soft return against the eave
      const slit=abs(x-.5)<.136&&abs(y-.62)<.027;
      const k=joint(x,4)<.044 ? .74:.96;
      const lamp=.19+.58*halo(3.6*(x-.5),4.9*(y-.62));
      return [scale([192,189,177],k),slit?[250,239,200]:scale([182,157,121],lamp*k),149,18];
    }
    case 6: {
      const jointLine=joint(y,6)<.052 || joint(x,3)<.039;
      const shade=jointLine ? .71:.97;
      const glow=.28+.54*y*y+.16*halo(x-.45,8*y);
      return [scale([209,207,196],shade),scale([128,118,102],glow*shade),130,32];
    }
    case 7: {
      const reflection=.54+.56*halo((x-.39)*5,y-.51);
      return [scale([210,211,203],reflection),scale([109,117,111],reflection),70,134];
    }
    case 8:
    case 9: {
      const seam=joint(x,6)<.055||joint(y,10)<.076;
      const band=abs(y-.81)<.075;
      const variation=.93+.045*sin(5*floor(x*6)+11*floor(y*10));
      const glow=.15+(tile===9 ? .62 : .16)*halo(2.31*(x-.49),2.2*y);
      return [scale(band?[139,139,133]:[169,165,153],seam ? .74 : variation),
        scale([193,155,107],glow*(seam ? .65:1)),192,13];
    }
    case 10: {
      const ridge=joint(x,22)<.092 || y<.053;
      return [scale([182,179,164],ridge ? .75:.96),scale([147,131,111],.27+.19*y),171,28];
    }
    case 11: return [[45,58,61],[12,16,17],133,46];
    case 12: {
      const grill=joint(y,7)<.083||joint(x,9)<.178;
      return [grill?[173,181,180]:[39,60,78],grill?[51,51,45]:[29,39,43],132,81];
    }
    case 13: return [[194,204,204],[48,59,64],116,82];
    case 14: return [[121,132,131],[38,36,33],179,24];
    case 15: {
      const ledge=.11*halo(2*x-1,15*(y-.79));
      const falloff=.18+.35*y+.17*halo(2.3*x-1,3*y-1.6);
      return [white,scale([105+33*x,138,146-26*x],falloff+ledge),64,68];
    }
  }
}

function finishes(doc) {
  const labels = ['Glazing and masonry','Shelter lighting','Jeonbuk surfaces'];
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

// The existing exporter welds colour attributes. Reserve seven unused red
// values for the Blender corner tint and carry the two UV bytes alongside.
// Restore RGB and a regular UV accessor before export, with no run-time work.
export function jeonbukFinish({b,d}) {
  // Some blue panes in the inherited wings are identical by day but only
  // one of them lights up. Preserve the original glow bucket through weld.
  const lit=[], byColor=new Map();
  for (const builder of [b,d]) for (const [slot,bucket] of builder.buckets.entries()) {
    const rgb=bucket.color;
    for (let i=0;i<rgb.length;i+=3) {
      if (round(rgb[i]*255)>=248) throw Error('Jeonbuk shell colour conflict');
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
