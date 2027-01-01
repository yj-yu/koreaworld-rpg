// Static 128 x 64 night and 128 x 1 material strips. Project the canopy
// spill and the lobby glazing in object space before export.
import {PNG} from 'pngjs';
import {hexToLinear} from '../../lib/leveled-kit.mjs';
import {landing,door} from './district-court-site.mjs';

// Base colour, emissive RGB, roughness, metallic.
export const paint={
  stone:[0xddd9cf,[35,37,40],185,19],
  seam:[0x8d8881,[11,12,15],187,18],
  plinth:[0x968e86,[20,22,23],185,19],
  shade:[0x756e6a,[23,22,21],196,23],
  wall:[0xf0eee6,[56,54,50],176,25],
  flute:[0xc7c6c1,[39,39,43],177,25],
  sill:[0xc9cac7,[37,37,38],132,57],
  steel:[0xb5bdc1,[68,70,72],99,80],
  frame:[0x494e50,[28,28,30],114,73],
  edge:[0x323940,[18,20,21],156,41],
  ceiling:[0x555d60,[86,72,50],124,52],
  rib:[0x596268,[32,31,28],128,42],
  ocean:[0x427478,[26,46,59],74,68],
  jade:[0x5d8f8c,[31,52,65],67,71],
  glass:[0x386166,[35,47,59],69,68],
  lit:[0x6c9289,[142,122,86],65,62],
  lower:[0x36555a,[37,50,56],68,71],
  blind:[0x849994,[113,99,80],112,40],
  bulb:[0xfff4d4,[255,235,177],104,33],
  cove:[0xf4dcb2,[232,198,126],115,29],
  paint:[0xe2ddc9,[41,39,38],146,30],
  red:[0x9d4645,[43,29,30],216,15],
  yellow:[0xe6ac47,[91,74,49],199,18],
  granite:[0xaeaca4,[32,30,26],165,29],
  matt:[0x4b4a47,[45,41,37],214,16],
  panel:[0xcacbcb,[91,85,74],110,64],
  well:[0x254347,[28,45,53],68,52],
  brass:[0xceb787,[167,136,92],77,88],
  concrete:[0x8c8987,[28,28,29],218,12],
  lobby:[0x2e5c63,[0,0,0],63,75],
  panelGlass:[0x497377,[0,0,0],62,75],
  crown:[0xe2dfd9,[57,57,55],178,18],
  letter:[0x202933,[18,21,25],109,50],
};
const clamp=t=>Math.max(0,Math.min(1,t)), glow=t=>Math.exp(-(t*t));
const width=128,height=64;
function bake(names){
  const light=new PNG({width,height}),material=new PNG({width,height:1});
  for(let x=0;x<width;x++){
    const n=x<40?names[x-1]:x<88?'concrete':x<112?'lobby':'stone';
    const [,rgb,rough,metal]=paint[n]||[0,[7,8,9],190,16];
    material.data.set([255,rough,metal,255],4*x);
    for(let y=0;y<height;y++){
      const v=y/(height-1);
      let colour=rgb;
      if(x>=40&&x<88){
        const u=(x-40)/47*2-1,d=v*20;
        const f=glow((d-1.1)/3)*glow(u*2.3)*.61+
          .42*glow((d-4.6)/2.7)*glow(1.5*u)*(.53+.47*Math.cos(u*2.7*Math.PI)**2);
        colour=[25+123*f,25+100*f,28+64*f];
      }else if(x>=88&&x<112){
        const u=(x-88)/23;
        const f=(.41+.32*v+.26*glow((v-.67)/.11))*(.9+.1*Math.cos(8*Math.PI*u));
        const warm=clamp(1.69-2.88*Math.abs(u-.5)),cool=1-warm;
        colour=[232*warm+40*cool,185*warm+90*cool,109*warm+109*cool].map(c=>f*c);
      }else if(x>=112){
        const u=(x-112)/15;
        const f=glow(1.65*(1-v))*(.21+.77*glow(13*(u-.035))+.77*glow(13*(u-.257)));
        colour=[36+112*f,39+93*f,44+64*f];
      }else if(n==='panel'||n==='granite'||n==='lit'||n==='ceiling'){
        colour=rgb.map(b=>b*(.36+.68*v));
      }
      light.data.set([...colour.map(v=>Math.round(v)),255],(x+y*width)*4);
    }
  }
  return [material,light];
}

export function finish(doc){
  const root=doc.getRoot(),[node]=root.listNodes(),[p]=node.getMesh().listPrimitives();
  const P=p.getAttribute('POSITION'),C=p.getAttribute('COLOR_0'),step=node.getScale()[0];
  const code=v=>v.map(t=>Math.round(t*255)).join();
  const names=Object.keys(paint), labels=new Map(names.map(n=>[code(hexToLinear(paint[n][0])),n]));
  if(names.length>=40||labels.size!==names.length)throw Error('court material overlap');
  const [metal,light]=bake(names), uv=new Uint16Array(P.getCount()*2);
  for(let j=0;j<P.getCount();j++){
    const [x,y,z]=P.getElement(j,[]).map(a=>a*step);
    const colour=C.getElement(j,[]), n=labels.get(code(colour));
    let u=names.indexOf(n)+1,v=.5;
    if(n==='concrete'){
      u=40+47*clamp(.5+(x-door)/32);
      v=(z-7)/20;
    }else if(n==='lobby'||n==='panelGlass'){
      u=88+23*clamp(.5+(x-door)/12);
      v=clamp((y-landing)/3.94);
      C.setElement(j,colour.map(c=>clamp(c*(.52+v))));
    }else if(n==='crown'){
      u=112+15*clamp((x+31)/62);
      v=(y-10)/3.25;
    }else if(n==='panel'||n==='granite')v=(y-landing)/4;
    else if(n==='ceiling')v=1-Math.abs(z-10.5)/6;
    else if(['jade','lit','ocean','glass','lower'].includes(n)){
      const f=(y-landing)/13;
      v=.6+.38*Math.cos(x*.68+y*.28+z*.37);
      C.setElement(j,colour.map((c,i)=>clamp(c*(.6+.57*f)+[.03,.044,.048][i]*glow((f-.5)/.22))));
    }
    uv[j*2]=Math.round(65535*(u+.5)/width);
    uv[j*2+1]=Math.round(65535*(.5+clamp(v)*(height-1))/height);
  }
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setNormalized(true).setArray(uv).setBuffer(root.listBuffers()[0]));
  const texture=(name,png)=>doc.createTexture(name).setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(png)));
  const mat=p.getMaterial().setExtras({receiveShadow:true}).setMetallicFactor(1).setRoughnessFactor(1)
    .setMetallicRoughnessTexture(texture('Stone, paving and glazing',metal))
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(texture('Court porch',light));
  for(const info of [mat.getMetallicRoughnessTextureInfo(),mat.getEmissiveTextureInfo()])
    info.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}
