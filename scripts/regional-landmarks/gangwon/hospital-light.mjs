// Static 128 x 64 night and 128 x 1 material strips. Project the canopy
// spill and the lobby glazing in object space before export.
import {PNG} from 'pngjs';
import {hexToLinear} from '../../lib/leveled-kit.mjs';
import {level} from './hospital-site.mjs';

// Base colour, emissive RGB, roughness, metallic.
export const paint={
  stone:[0xe3e2dc,[42,45,51],185,19],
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
  ocean:[0x365961,[29,49,59],74,68],
  jade:[0x438383,[32,61,70],67,71],
  glass:[0x305159,[32,54,64],69,68],
  lit:[0x6c9289,[150,140,108],65,62],
  lower:[0x36555a,[37,50,56],68,71],
  blind:[0x849994,[108,119,108],112,40],
  bulb:[0xfff4d4,[255,235,177],104,33],
  cove:[0xf4dcb2,[232,198,126],115,29],
  paint:[0xe2ddc9,[41,39,38],146,30],
  red:[0xa43641,[152,49,57],216,15],
  yellow:[0xe6ac47,[91,74,49],199,18],
  granite:[0xaeaca4,[32,30,26],165,29],
  matt:[0x4b4a47,[45,41,37],214,16],
  panel:[0xcacbcb,[91,85,74],110,64],
  roof:[0x889ca6,[31,34,35],161,36],
  concrete:[0x8c8987,[28,28,29],218,12],
  lobby:[0x2e5c63,[0,0,0],63,75],
  panelGlass:[0x497377,[0,0,0],62,75],
  letter:[0x2d5f7f,[63,112,152],109,50],
};
const clamp=t=>Math.max(0,Math.min(1,t)), glow=t=>Math.exp(-(t*t));
const width=128,height=64;
function bake(names){
  const light=new PNG({width,height}),material=new PNG({width,height:1});
  for(let x=0;x<width;x++){
    const n=x<40?names[x-1]:x<88?'concrete':'lobby';
    const [,rgb,rough,metal]=paint[n]||[0,[22,25,30],182,22];
    material.data.set([255,rough,metal,255],4*x);
    for(let y=0;y<height;y++){
      const v=y/(height-1);
      let colour=rgb;
      if(x>=40&&x<88){
        const X=-68+(x-40)*51/47, Z=7+v*82;
        const entrance=glow((X+30)/5.8)*glow((Z-11.8)/3.5);
        const walk=glow((X+22.8)/3.3)*glow((Z-47.8)/17);
        const pools=walk*(.24+.13*Math.cos(Z*.76)**2);
        const light=.68*entrance+pools+.43*walk*glow((Z-48)/3.6);
        colour=[22+116*light,23+102*light,26+77*light];
      }else if(x>=88){
        const u=(x-88)/39;
        const f=(.47+.34*v+.17*glow((v-.67)/.105))*(.95+.05*Math.cos(8*Math.PI*u));
        const warm=clamp(1.77-2.87*Math.abs(u-.5)),cool=1-warm;
        // A cool oblique reflection and two soft light bars behind the
        // transom distinguish the door leaves from an opaque glowing panel.
        const sky=glow((u+.43*v-.55)/.079)+glow((u+.43*v-1.04)/.12);
        const cove=warm*(glow((v-.72)/.022)+.62*glow((v-.91)/.023));
        const depth=1-.23*glow((v-.24)/.12)-.1*glow((u-.5)/.061);
        colour=[232*warm+44*cool,199*warm+113*cool,153*warm+136*cool].map(
          (c,i)=>Math.min(255,f*depth*c+[6,18,29][i]*sky+[63,48,36][i]*cove));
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
  if(names.length>=40||labels.size!==names.length)throw Error('hospital material overlap');
  const [metal,light]=bake(names), uv=new Uint16Array(P.getCount()*2);
  for(let j=0;j<P.getCount();j++){
    const [x,y,z]=P.getElement(j,[]).map(a=>a*step);
    const colour=C.getElement(j,[]), n=labels.get(code(colour));
    let u=names.indexOf(n)+1,v=.5;
    if(n==='concrete'){
      u=40+47*clamp((x+68)/51);
      v=(z-7)/82;
    }else if(n==='lobby'||n==='panelGlass'){
      u=88+39*clamp(.5+(z>24?z-48:x+30)/10);
      v=clamp((y-level)/3.86);
      C.setElement(j,colour.map(c=>clamp(c*(.67+.93*v))));
    }else if(n==='panel')v=(y-3.93)/.87;
    else if(n==='ceiling')v=.9;
    else if(['jade','lit','ocean','glass','lower'].includes(n)){
      const f=(y-level)/23.86;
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
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(texture('Hospital forecourt',light));
  for(const info of [mat.getMetallicRoughnessTextureInfo(),mat.getEmissiveTextureInfo()])
    info.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}
