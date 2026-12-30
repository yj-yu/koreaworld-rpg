// Bake the amber north eave, curved curtain wall, door recesses and
// canopy spill in EXCO coordinates. The game still uses one material.
import {PNG} from 'pngjs';
import {hexToLinear} from '../leveled-kit.mjs';
import {localPoint,gates} from './exco-site.mjs';

// Base colour, emission RGB, roughness, metallic.
export const paint={
  white:[0xe8e9e5,[43,48,59],145,29],
  frame:[0x7a8b92,[49,59,72],99,89],
  concrete:[0xafaaa2,[27,28,30],215,12],
  seal:[0x24363d,[16,20,22],146,42],
  rail:[0xd1d4d3,[79,85,87],82,99],
  dark:[0x25424f,[13,26,33],65,74],
  stone:[0xc2bcb5,[30,31,33],194,18],
  lattice:[0xefede8,[98,100,109],112,78],
  lobby:[0x3e6b72,[0,0,0],72,68],
  return:[0x41616a,[69,89,94],79,62],
  glass:[0x426972,[64,92,108],57,74],
  aqua:[0x3f7880,[63,94,111],66,72],
  ice:[0x89a7b2,[147,181,195],65,63],
  gold:[0xe4d69e,[254,204,64],103,55],
  bronze:[0xa99b85,[146,104,49],126,58],
  lamp:[0xfff3d9,[255,241,194],92,45],
  glassRoof:[0x738996,[80,104,112],96,53],
  soffit:[0xa5a7a2,[90,89,77],140,44],
  paver:[0x9c9995,[32,31,30],220,14],
  stripe:[0x505963,[13,16,19],204,18],
  line:[0xd9d8d1,[48,49,51],192,14],
  north:[0x44696a,[75,108,104],64,68],
  north2:[0x527a78,[78,105,112],65,64],
  lit:[0x6f8a80,[179,193,156],62,52],
  curtain:[0x7f8885,[154,166,156],77,51],
  side:[0x7c8582,[105,120,111],64,61],
  sideBlue:[0x3f5d70,[36,54,68],66,73],
  sidePale:[0x5a7b8c,[49,66,82],65,69],
  edge:[0xc8c2b0,[206,177,130],118,61],
};
const clamp=x=>Math.min(1,Math.max(0,x)),glow=x=>Math.exp(-x*x),W=128,H=128;
function atlas(names){
  const metal=new PNG({width:W,height:1}), light=new PNG({width:W,height:H});
  for(let x=0;x<W;x++){
    const name=x<32?names[x-1]:x<64?'lobby':'concrete';
    const [,rgb,r,m]=paint[name]||[0,[21,23,25],163,24];
    metal.data.set([255,r,m,255],4*x);
    for(let y=0;y<H;y++){
      const h=y/(H-1);
      let col=rgb;
      if(x>=64){
        // The two wings use separate regions so the road is never lit.
        const west=x<110, u=west?-104+(x-64)*50/45:86+(x-110)*12/17;
        const v=west?-72+148*h:-101+188*h;
        const f=gates.reduce((a,t)=>a+.68*glow((t.u-u-1)/3.6)*glow((t.v-v)/5.6),0);
        const under=west?glow((u+68)/8)*glow((v-35)/37):glow((u-92)/6);
        col=[22+98*f+16*under,24+88*f+20*under,29+77*f+23*under];
      }else if(x>=32){
        const u=(x-32)/31, mid=glow((u-.5)/.38);
        const ceiling=glow((h-.81)/.029)+.5*glow((h-.62)/.016);
        const shine=glow((u+h*.38-.33)/.071)+glow((u+h*.38-.91)/.08);
        col=[105+143*mid,155+62*mid,181-10*mid].map((c,i)=>
          Math.min(255,c*(.32+.54*h+.23*ceiling)+[9,21,34][i]*shine));
      }else if(['north','north2','lit','glass','aqua','ice','curtain','lattice'].includes(name))
        col=rgb.map(c=>c*(.34+.79*h));
      light.data.set([...col.map(Math.round),255],(x+y*W)*4);
    }
  }
  return [metal,light];
}

export function finish(doc){
  const root=doc.getRoot(), [node]=root.listNodes(), [p]=node.getMesh().listPrimitives();
  const pos=p.getAttribute('POSITION'),color=p.getAttribute('COLOR_0'),step=node.getScale()[0];
  const key=c=>c.map(x=>Math.round(x*255)).join();
  const names=Object.keys(paint),labels=new Map(names.map(n=>[key(hexToLinear(paint[n][0])),n]));
  if(labels.size!==names.length||names.length>=32)throw Error('EXCO material overlap');
  const [metal,light]=atlas(names),uv=new Uint16Array(pos.getCount()*2);
  for(let j=0;j<pos.getCount();j++){
    const [x,y,z]=pos.getElement(j,[]).map(t=>t*step),[u,v]=localPoint(x,z);
    const rgb=color.getElement(j,[]),name=labels.get(key(rgb));
    let a=names.indexOf(name)+1,h=.5;
    if(name==='lobby'){
      const g=gates.find(t=>Math.abs(u-t.u)<.4&&Math.abs(v-t.v)<t.width/2+.2);
      if(!g)throw Error('EXCO lobby outside its bay');
      a=32+31*clamp(.5+(v-g.v)/g.width);
      h=clamp((y-g.y)/4);
      color.setElement(j,rgb.map(c=>c*(.67+.84*h)));
    }else if(name==='concrete'){
      a=u<0?64+45*clamp((u+104)/50):110+17*clamp((u-86)/12);
      h=u<0?(v+72)/148:(v+101)/188;
    }else if(name==='north'||name==='north2'||name==='lit'){
      h=.48+.4*glow((y-11)/6)+.12*Math.cos(v*.61+y*.35);
      color.setElement(j,rgb.map(c=>c*(.64+.68*clamp(y/32))));
    }else if(['glass','aqua','ice','lattice','curtain'].includes(name)){
      h=.64+.26*Math.cos(u*.65+v*.22+y*.43);
      color.setElement(j,rgb.map(c=>clamp(c*(.72+.49*clamp(y/16)))));
    }
    uv[j*2]=Math.round(65535*(a+.5)/W);
    uv[j*2+1]=Math.round(65535*(.5+clamp(h)*(H-1))/H);
  }
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setNormalized(true).setArray(uv).setBuffer(root.listBuffers()[0]));
  const texture=(name,png)=>doc.createTexture(name).setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(png)));
  const mat=p.getMaterial().setExtras({receiveShadow:true}).setMetallicFactor(1).setRoughnessFactor(1)
    .setMetallicRoughnessTexture(texture('EXCO glass and paving',metal))
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(texture('EXCO evening',light));
  for(const info of [mat.getMetallicRoughnessTextureInfo(),mat.getEmissiveTextureInfo()])
    info.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}
