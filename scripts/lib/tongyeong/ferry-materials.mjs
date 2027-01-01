// Small procedural bake for the terminal’s folded bays, quay and waiting room.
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
    case 0: // Legacy end blocks, glazing and luminous trim.
      if (x<.33) return [white,black,174,4];
      if (x<.67) return [white,black,56,60];
      return [white,[113,124,151],78,26];
    case 1: { // Cream fibre panels, lightly recessed joints.
      const joint=line(x,2)<.016 || line(y,5)<.040;
      const value=joint?.70:.963+.016*y+.012*sin(floor(5*y)+floor(2*x)*7);
      return [strength([226,215,196],value),strength([25,19,14],y),192,2];
    }
    case 2: { // Folded bronze-grey office glazing with reflections of the sky.
      const sunset=.33+.13*sin(x*7)-.04*sin(x*19);
      const horizon=.021*floor(2.6*sin(floor(x*17)*4.9))+.041*sin(floor(x*7)*8);
      const value=y-.075*x, sky=value>sunset+horizon;
      const light=sky ? .87+.23*y : (.89+.11*sin(floor(x*26)*3.4));
      const edge=min(x,1-x,y,1-y);
      const glow=pool((x-.48)*1.7,(y-.59)*1.82);
      return [strength(sky?[143,162,166]:[80,104,106],light*wash),
        strength([69,77,84],glow*(edge<.035?.32:.85)),56,91];
    }
    case 3: { // Steel seats and graphite cladding.
      const s=line(x,4)<.04 || line(y,3)<.02;
      return [strength([62,70,83],s?.76:.93+.09*y),black,105,32];
    }
    case 4: { // Bright edge and satin groove, including tubular rail highlights.
      const hi=.45+.42*pool((x-.38)*4,0)+.38*pool((x-.91)*10,0);
      return [strength([211,219,221],hi),strength([34,31,27],hi),70,149];
    }
    case 5: {
      const seam=line(x,2)<.012 || line(y,5)<.03;
      return [strength([174,128,99],seam?.75:wash),strength([17,13,9],y),173,5];
    }
    case 6: { // Dropped ceiling grid and a single lit fitting in each module.
      const a=abs(x-.5),b=abs(y-.5),lamp=max(a,b)<.073;
      const grid=line(x,7)<.049 || line(y,7)<.049;
      const spill=pool(a*3.35,b*3.35);
      return [lamp?white:strength([220,219,209],grid?.81:.93),
        lamp?[255,244,208]:strength([120,105,82],.16+.84*spill),180,3];
    }
    case 7: return [white,[255,231,183],113,1];
    case 8: { // Tiled hall. Keep subtle falloff on the unshadowed floor.
      const c=line(x,6)<.038 || line(y,6)<.038;
      const k=.92+.024*sin(29*floor(x*6)+floor(y*6))+.04*y;
      return [strength([196,188,177],c?.77:k),
        strength([66,57,47],.5+.5*pool((x-.5)*2,(y-.5)*2)),135,5];
    }
    case 9: { // Grey façades with narrow reveals and a cool base.
      const k=(line(y,6)<.03 || line(x,4)<.03) ? .74 : .87+.11*y;
      return [strength([175,181,183],k),black,176,9];
    }
    case 10: { // Pale standing seam roof. The diamond rolls are actual geometry.
      const k=line(x,14),bright=k<.07?.77:.98-.045*sin(x*88);
      return [strength([218,221,223],bright),black,120,41];
    }
    case 11: return [strength([77,111,48],.83+.31*y+.13*sin(79*x+sin(43*y)*4)),black,218,1];
    case 12: { // Floor guides of raised yellow bands.
      const k=line(x,4)<.17;
      return [strength([221,170,58],k?.78:1),strength([70,50,14],k?.8:1),165,0];
    }
    case 13: { // Terminal window lights, etched strip and frame.
      const border=min(x,1-x,y,1-y)<.032 || abs(y-.79)<.02;
      const strip=abs(y-.39)<.027;
      const k=.78+.12*x+.1*y;
      const spill=pool((x-.59)*2.34,(y-.66)*2.05);
      const lamp=pool((x-.36)*11,(y-.696)*15)+pool((x-.69)*9,(y-.696)*15);
      const profile=.496+.077*x+.016*sin(x*6);
      const sky=min(1,max(0,3.6*(y-profile)+.36));
      const tint=[67+39*sky,95+41*sky,105+38*sky];
      return [border?[155,160,151]:strip?[136,156,150]:strength(tint,k),
        border?[33,31,28]:strength([163,144,106],.205+.55*spill+.47*lamp),76,35];
    }
    case 14: { // Recessed run above the open doors, warm grazing light.
      const hot=pool((x-.5)*2.8,(y-.6)*2.32);
      const k=.87+.09*y+.035*sin(x*90);
      return [strength([193,188,178],k),strength([163,134,86],.14+.86*hot),130,21];
    }
    default: return [strength([227,225,213],.95+.05*y),strength([53,46,36],wash),145,4];
  }
}

function atlas(doc) {
  const names = ['Terminal cladding, seats and glazing','Lobby, quay and portico lights','Surface finish'];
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
export function terminalFinish({b,d}) {
  const saved=[],index=new Map();
  for(const builder of [b,d])for(const [slot,group] of builder.buckets.entries()){
    const {color}=group;
    for(let i=0;i<color.length;i+=3){
      if(round(color[i]*255)>=248)continue;
      const rgb=color.slice(i,i+3).map(v=>round(v*255));
      const key=slot*16777216+rgb[0]*65536+rgb[1]*256+rgb[2];
      if(!index.has(key))index.set(key,saved.push([slot,...rgb])-1);
      const n=index.get(key);
      if(n>=65536)throw Error('Tongyeong palette overflow');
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
