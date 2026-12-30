// Small procedural bake for both doors, the folded wings and the solar court.
// Colours are read from the public photographs by eye. No images are inputs.
// The game fades only the emissive map with the time of day.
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
    case 0: // Plain painted walls, older glazed apertures and solar rows.
      if (x<.33) return [white,black,174,4];
      if (x<.67) return [white,black,56,60];
      return [white,[113,124,151],78,26];
    case 1: { // One stone course with a narrow, much lighter band.
      const i=floor(x*4), j=floor(y*3);
      const vein=.124*sin(13.13*i+1.67*j)+.042*sin(x*96+y*37)+.029*sin(x*31-y*51);
      const stripe=y<.158;
      const joint=line(x,4)<.035 || line(y,3)<.027;
      const k=1+vein-(joint ? .255:0)+.032*y;
      return [strength(stripe?[172,181,184]:[83,96,112],k),
        strength(stripe?[48,55,66]:[24,31,44],k),stripe?135:165,12];
    }
    case 2: { // Long entry reflection interrupted by an inner transom.
      const horizon=y<.31+.044*sin(19*x)+.06*sin(42*x);
      const desk=y<.29 && x>.2 && x<.6;
      const post=y<.73 && (abs(x-.68)<.019 || abs(x-.215)<.014);
      const gleam=pool((x-.23+y*.24)*8,0)+pool((x-.88+y*.14)*8,0);
      const frame=y>.746&&y<.78 || post || desk;
      const reflection=.56*pool(13*(x-.2+.29*y),.86*y)+.67*pool(14*(x-.79+.4*y),y-.1);
      const farther=.5+.5*sin(x*22+.8*y);
      const k=(frame ? .63:1)*(.82+.24*y+.32*gleam+.22*reflection-.17*horizon-.22*y**6);
      const strip=max(pool((y-.87)*26,0),pool((x-.84)*19,(y-.49)*6));
      const spill=.78*pool((x-.53)*2.21,(y-.48)*1.32)+.35*strip+.19;
      return [strength([104,153,176],k),
        strength([235,182,117],spill*(frame ? .34:horizon ? .65:1)*(1-.24*reflection-.095*farther)),53,45];
    }
    case 3: return [strength([48,59,66],wash),[15,19,24],130,49];
    case 4: { // Satin posts and reflective narrow lock returns
      const k=.74+.17*y+.17*x+.26*pool(10*(x-.31),0)-.18*pool(12*(x-.71),0);
      return [strength([192,202,202],k),strength([105,99,92],k),91,72];
    }
    case 5: { // Folded orange reveal. Grazing light lifts the leading edge.
      const panel=(line(x,5)<.019 || line(y,9)<.041) ? .872 : 1;
      const k=(.91+.11*y-.18*x+.13*sin(5*x+y*1.1))*panel;
      const graze=.37+.5*pool(3*(x-.13),3.3*y)+.24*pool(6*(x-.73),3*y)
        +.18*pool(6*(x-.9),2.7*(y-.76));
      return [strength([237,111,41],k),strength([248,132,39],graze*panel),166,12];
    }
    case 6: { // A recessed warm light, reflected from the surrounding dark ribs.
      const shine=pool((x-.5)*2.91,(y-.5)*3.27),t=(line(x,7)<.071 ? .7:1);
      return [strength([118,115,109],(.79+.24*shine)*t),
        strength([229,177,116],(.13+.48*shine)*t),144,24];
    }
    case 7: return [[246,221,151],[255,212,131],88,12];
    case 8:
    case 14: {
      const n=slot===8 ? 7 : 3;
      const seam=line(x,n)<.036 || line(y,3)<.023;
      const k=.92+.064*sin(floor(n*x)*1.26+floor(3*y)*4.6)-(seam ? .21:0);
      const spill=slot===14 ? .29+.48*pool(2.52*(x-.5),2.1*y):.31;
      return [strength([185,184,178],k),strength([169,142,111],spill*k),205,6];
    }
    case 9: { // Shallow basins, without an animated or transparent material.
      const shimmer=.05*sin(51*x+3*sin(31*y))+.06*sin(57*y+4*Math.cos(19*x));
      const k=shimmer+.87-.24*(line(y,2)<.021);
      const rim=pool((x-.1)*12,(y-.5)*4);
      return [strength([59,89,100],k),strength([150,140,117],.17+.49*rim),44,61];
    }
    case 10: { // Round photovoltaic leaves with a thin illuminated perimeter.
      const r=Math.hypot(x-.5,y-.5);
      const grid=line(x,7)<.035 || line(y,6)<.026;
      const k=.88+.25*y+.11*sin(3*floor(x*7)+1.8*floor(y*6));
      const rim=r>.447;
      return [rim?[194,190,169]:grid?[106,131,165]:strength([38,63,105],k),
        rim?[225,171,101]:strength([21,27,40],k),rim?121:42,rim?82:40];
    }
    case 11: {
      const k=.78+.23*y+.061*sin(7*x-y)+.046*sin(30*y+18*x);
      return [strength([84,120,59],k),strength([28,36,19],k),226,1];
    }
    case 12: {
      const k=.93+.09*sin(x*14+y*24)+.05*sin(29*x+90*y);
      return [strength([144,100,67],k),strength([55,38,25],k),188,2];
    }
    case 13: { // High glass with a shaded horizontal band.
      const sky=pool((x-y*.58-.17)*3,0),shade=y>.65&&y<.79;
      const k=.85+.27*sky+.17*y-.32*shade;
      const warm=.47+.32*pool(3*(x-.52),1.55*(y-.37))-.32*shade;
      return [strength([74,118,143],k),strength([229,169,95],warm),51,35];
    }
    case 15: return [strength([166,168,163],wash),strength([66,61,56],wash),189,4];
  }
}

function atlas(doc) {
  const names = ['Banded stone, tile and glass','Warm canopy and solar rim','Surface finish'];
  const maps = names.map(() => new PNG({width:256,height:256}));
  for (let j=0;j<256;j++) for (let i=0;i<256;i++) {
    const [base,glow,rough,metal] = swatch(4*(j>>6)+(i>>6),((i%64)-2)/59,1-((j%64)-2)/59);
    for (const [m,rgb] of [base,glow,[255,rough,metal]].entries())
      maps[m].data.set([...rgb.map(x=>min(255,max(x,0))),255],4*(j*256+i));
  }
  return maps.map((m,i)=>doc.createTexture(names[i])
    .setImage(PNG.sync.write(m)).setMimeType('image/png'));
}

// Carry exact UV bytes through the builder's colour-aware weld. Reserve
// red 248..255 for the new Blender loops. Tag ordinary colours by bucket,
// so a dark window and a panel can share RGB without sharing emission.
export function aquariumFinish({b,d}) {
  const saved=[],index=new Map();
  for(const builder of [b,d])for(const [slot,group] of builder.buckets.entries()){
    const {color}=group;
    for(let i=0;i<color.length;i+=3){
      if(round(color[i]*255)>=248)continue;
      const rgb=color.slice(i,i+3).map(v=>round(v*255));
      const key=slot*16777216+rgb[0]*65536+rgb[1]*256+rgb[2];
      if(!index.has(key))index.set(key,saved.push([slot,...rgb])-1);
      const n=index.get(key);
      if(n>=65536)throw Error('Aquarium palette overflow');
      color[i]=0;color[i+1]=(n>>8)/255;color[i+2]=(n&255)/255;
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
        const [slot,r,g,b] = saved[colors[i+1]*256+colors[i+2]];
        colors.set([r,g,b],i);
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
