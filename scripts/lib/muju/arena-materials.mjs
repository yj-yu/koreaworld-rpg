// Muju T1. Daylight, glazing and indirect light use one procedural atlas.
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
    case 0: // Original pinwheel roof and parking terrace.
      if (x<.33) return [white,black,174,4];
      if (x<.67) return [white,black,56,60];
      return [white,[82,83,80],78,26];
    case 1: { // Satin sheets on the arena shell.
      const seam=line(x,3)<.023 || line(y,10)<.054;
      const k=seam?.83:.88+.088*y+.022*sin(x*5+y*1.6)+.014*sin(floor(x*3)*13+floor(y*10));
      return [strength([197,201,208],k),strength([36,40,51],.34+.44*y),151,84];
    }
    case 2:
    case 3:
    case 4: { // Glass looking across the pond, including the interior drum.
      const grid=line(x,3)<.046 || line(y,11)<.074;
      const transom=line(y,11)<.134;
      const bay=floor(x*3),pane=floor(y*11);
      const streak=.044*sin(x*6-y*11)+.038*sin(x*3+y*19);
      const silk=pool(0,(y-.66)*3.7);
      const sky=.68+.29*y+.14*silk+streak+.051*sin(7*pane+bay);
      const light=slot===3?[255,206,131]:slot===4?[217,207,167]:[127,183,188];
      const core=slot===3?1:slot===4?.69:.43;
      const sun=slot===3?.14*pool(x*.7,(y-.09)*7.1):0;
      const curtain=core*(.18+.72*pool((x-.46)*.82,(y-.46)*2.8)+.06*sin(x*4.2+y*4)+sun);
      const reflection=slot===3?[137,167,170]:slot===4?[110,157,166]:[104,152,167];
      if (grid)return [[51,71,80],[14,20,25],116,81];
      return [strength(reflection,sky*(transom?.74:1)),
        strength(light,curtain*(transom?.41:1)),64,84];
    }
    case 5: { // A recessed double door, brushed kick rail and inner lights.
      const rim=x<.056||x>.944||y<.06||y>.964;
      const edge=pool((x-.23)*17,(y-.825)*36)+pool((x-.75)*17,(y-.825)*36);
      const reflection=pool((x+y*.41-.52)*5,0)+pool((x-y*.38-.54)*13,0)*.29;
      const floor=.25*max(0,1-abs(y-.11-.077*x)*6);
      const room=.29+.38*y+.14*reflection+.25*edge-floor;
      if (rim)return [[56,70,74],[23,21,18],93,102];
      return [strength([111,153,156],.52+.24*y+.22*reflection+.41*edge-.4*floor),
        strength([231,177,115],room),56,52];
    }
    case 6: return [strength([48,61,68],.82+.16*y),[12,15,21],100,118];
    case 7: return [strength([192,196,196],.82+.14*y+.058*sin(x*8)),[41,43,44],105,133];
    case 8: { // Concrete base, including a subdued lower reveal.
      const seam=line(x,3)<.02||line(y,2)<.02;
      const v=seam?.62:.78+.14*y+.031*sin(x*110+sin(y*48));
      return [strength([151,151,147],v),strength([66,56,51],.13+.87*y*y),196,4];
    }
    case 9: { // Stair noses and stone on the underside of the canopy.
      const k=line(x,4)<.026?.77:.95+.035*sin(18*x);
      const spill=.27+.42*pool((x-.52)*1.75,(y-.5)*1.6);
      return [strength([190,184,172],k),strength([144,118,88],spill),166,13];
    }
    case 10:
    case 11: { // Light and brick-coloured bands on the public square.
      const joint=line(x,7)<.035||line(y,5)<.035;
      const paved=slot===10?[191,187,178]:[171,127,107];
      return [strength(paved,joint?.72:.90+.043*sin(floor(x*7)+floor(y*5)*4)),
        strength([43,40,39],wash),181,7];
    }
    case 12: {
      const spot=pool((x-.5)*3.7,(y-.55)*1.72);
      return [strength([214,212,203],.88+.11*spot),
        strength([250,212,159],.28+.72*spot),129,5];
    }
    case 13: {
      const tone=[[217,177,61],[50,117,157],[188,61,61],[55,58,65]][min(3,floor(4*y))];
      return [tone,strength(tone,.28),133,47];
    }
    case 14: return [strength([225,187,79],line(y,4)<.07?.66:.99),[49,43,29],173,7];
    default: {
      const framed=line(y,11)<.11||x<.07||x>.93;
      return [framed?[55,64,69]:strength([87,117,128],.82+.17*y),
        framed?[9,13,14]:strength([99,137,143],.36+.26*sin(3*y)),63,67];
    }
  }
}

function atlas(doc) {
  const names = ['T1 arena, glass and plaza','Deck and entrance lights','Surface finish'];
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
export function arenaFinish({b,d}) {
  const saved=[],index=new Map();
  for(const builder of [b,d])for(const [slot,group] of builder.buckets.entries()){
    const {color}=group;
    for(let i=0;i<color.length;i+=3){
      if(round(color[i]*255)>=248)continue;
      const rgb=color.slice(i,i+3).map(v=>round(v*255));
      const key=slot*16777216+rgb[0]*65536+rgb[1]*256+rgb[2];
      if(!index.has(key))index.set(key,saved.push([slot,...rgb])-1);
      const n=index.get(key);
      if(n>=65536)throw Error('T1 palette overflow');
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
