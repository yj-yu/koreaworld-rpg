// One material, one draw. A procedural night atlas and the metal/roughness
// strip share coordinates. All projection happens here, never at runtime.
import { PNG } from 'pngjs';
import { hexToLinear } from '../leveled-kit.mjs';
import { planPoint, entrances } from './ceco-site.mjs';

// Albedo, emissive RGB, roughness and metalness. Colours identify the
// projected fields after the GLB writer has welded and quantised vertices.
export const palette={
  stone:[0xdeddd6,[37,40,45],168,22],
  plinth:[0x747f87,[20,24,28],161,27],
  silver:[0xd5dce0,[57,64,70],100,80],
  zinc:[0xa7b0b2,[14,16,19],159,62],
  joint:[0x626e75,[22,24,29],140,45],
  frame:[0x445358,[26,30,36],102,54],
  shadow:[0x25363d,[13,15,19],181,32],
  rib:[0x183744,[12,25,35],98,74],
  lattice:[0xe7e6df,[162,182,196],84,99],
  screen:[0x386f98,[64,90,121],64,82],
  mirror:[0x5085a2,[69,88,93],68,85],
  teal:[0x226a79,[17,57,65],65,72],
  office:[0x4c7383,[61,84,95],66,82],
  curve:[0x288bb8,[0,0,0],66,85],
  curve2:[0x2e81ae,[0,0,0],68,85],
  lobby:[0x315866,[99,90,71],70,74],
  lobby2:[0x3e6c7c,[81,87,83],68,74],
  ceiling:[0x757f88,[65,56,49],150,40],
  granite:[0x908986,[77,73,67],175,18],
  post:[0xc1c8c8,[92,89,77],90,96],
  header:[0xa7b5bd,[122,118,108],95,72],
  linear:[0xf9ead4,[246,201,127],81,29],
  lamp:[0xfff4d8,[255,234,177],94,31],
  cove:[0xf1e4c6,[226,187,119],128,46],
  brass:[0xd4bc7c,[170,132,62],92,97],
  leaf:[0x274d59,[195,155,89],66,65],
  leaf2:[0x6a8993,[198,154,94],64,58],
  leaf3:[0x486b7b,[193,149,91],63,59],
  reflection:[0xa7b9b7,[118,124,119],63,75],
  horizon:[0x7a959b,[88,92,86],69,88],
  interior:[0xd2b885,[182,157,107],79,52],
  guide:[0xd7a14d,[65,54,40],190,15],
  main:[0xaca498,[0,0,0],178,18],
  west:[0xb0b6bc,[0,0,0],185,16],
  east:[0xb99e90,[0,0,0],196,15],
  rose:[0xaa9181,[42,36,33],181,14],
  paver:[0x858989,[28,26,23],191,19],
  mat:[0x4c5459,[47,43,37],212,16],
  blue:[0x427b95,[58,93,119],49,75],
  azure:[0x4189a3,[77,107,124],54,71],
  tint:[0x263941,[47,56,64],73,42],
  clerestory:[0x97a29f,[163,151,112],123,38],
};
const clamp=x=>Math.max(0,Math.min(1,x));
const falloff=(u,scale=1)=>Math.exp(-((u/scale)**2));
const width=256, height=128;
function atlas(names){
  const night=new PNG({width,height}), metal=new PNG({width,height:1});
  for(let i=0;i<width;i++){
    const name=i<48?names[i-1]:i<112?'main':i<208?'curve':i<240?'leaf':'screen';
    const [,rgb,rough,metallic]=palette[name]||[0,[0,0,0],188,18];
    metal.data.set([255,rough,metallic,255],4*i);
    for(let j=0;j<height;j++){
      const f=j/(height-1);
      let glow=rgb;
      if(i>=48&&i<112){
        const u=(i-48)/63*2-1, d=f*38;
        // Fading pools along the three vestibules and their approach.
        const lit=falloff(d-1.65,2.95)*(.63+.37*Math.cos(3*Math.PI*u)**2)*clamp(2.9-3*Math.abs(u));
        glow=[27+105*lit,26+79*lit,24+48*lit];
      } else if(i>=112&&i<208){
        const t=(i-112)/95*17;
        const band=.62+.38*Math.sin(1.52*t+.5)**2;
        const hall=(.76+.24*Math.cos(t*Math.PI)**2)*falloff(f-.072,.13);
        const blue=band*(.65*falloff(f-.27,.32)+.33*falloff(f-.82,.14));
        const line=band*falloff(f-.36,.023);
        glow=[10+125*hall+51*line,30+86*hall+55*blue+32*line,46+20*hall+93*blue+28*line];
      } else if(i>=208&&i<240){
        const t=(i-208)/31;
        const lit=.43+.21*f+.21*Math.sin(t*6*Math.PI+.06)**2+.17*falloff(f-.82,.17);
        glow=[201*lit,164*lit,107*lit];
      } else if(i>=240){
        const u=(i-240)/15;
        const light=.29+.65*falloff(f-.36-.12*u,.42)+.3*falloff(f-.86,.05);
        glow=[88*light,111*light,139*light];
      } else if(['post','granite','lattice','lobby','lobby2','office'].includes(name)){
        const k=name.startsWith('lobby') ? .47+.26*f+.26*falloff(f-.62,.15):.35+.65*f;
        glow=rgb.map(x=>x*k);
      }
      night.data.set([...glow.map(v=>Math.min(255,Math.round(v))),255],4*(j*width+i));
    }
  }
  return {night,metal};
}

export function finish(doc) {
  const root=doc.getRoot(), [node]=root.listNodes(), [p]=node.getMesh().listPrimitives();
  const P=p.getAttribute('POSITION'), C=p.getAttribute('COLOR_0'), step=node.getScale()[0];
  const key=rgb=>rgb.map(n=>Math.round(n*255)).join();
  const names=Object.keys(palette), tags=new Map(names.map(n=>[key(hexToLinear(palette[n][0])),n]));
  if(tags.size!==names.length||names.length>=48)throw Error('Overlapping CECO palette');
  const {night,metal}=atlas(names);
  const uv=new Uint16Array(P.getCount()*2);
  for(let j=0;j<P.getCount();j++){
    const [i,y,k]=P.getElement(j,[]).map(v=>v*step);
    const [x,z]=planPoint(i,k), rgb=C.getElement(j,[]), name=tags.get(key(rgb));
    let u=names.indexOf(name)+1, v=.5;
    const gate=entrances.find(g=>g.name===name);
    if(gate){
      u=48+63*clamp(.5+(x-gate.x)/2/(gate.width+gate.wing));
      v=(gate.z-z)/38;
    } else if(name==='curve'||name==='curve2'){
      u=112+95*clamp((x+96)/166);
      v=Math.atan2((y-6.48)/16.12,(-25.5-z)/14.5)*2/Math.PI;
      const highlight=falloff(v-.61,.16), horizon=falloff(v-.27,.12);
      C.setElement(j,rgb.map((n,c)=>clamp(n*(.63+.22*v-.29*horizon)+[.28,.26,.2][c]*highlight)));
    } else if(name?.startsWith('leaf')){
      const g=x<-90?entrances[0]:x<22?entrances[1]:entrances[2];
      const dx=g.doors.map(t=>x-t).sort((a,b)=>Math.abs(a)-Math.abs(b))[0];
      u=208+31*clamp(.5+dx/(3*g.pitch));
      v=(y-g.h)/2.49;
      C.setElement(j,rgb.map(n=>clamp(n*(.5+.87*v))));
    } else if(name==='screen'){
      u=240+15*clamp((x+130)/34);
      v=(y-8.6)/32.9;
      C.setElement(j,rgb.map((n,c)=>clamp(n*(1.24-.78*v)+[.18,.14,.12][c]*(1-v))));
    } else if(name==='blue'||name==='azure'){
      C.setElement(j,rgb.map(n=>clamp(n*(.38+1.3*(y-9.72)/9.03))));
    } else if(name==='lattice')v=(y-8.6)/32.9;
    else if(name==='post'||name==='granite'||name?.startsWith('lobby'))v=y/7.8;
    else if(name==='office')v=.3+.67*Math.sin(x*.31+z*.19+y*.4)**2;
    uv[2*j]=Math.round(65535*(u+.5)/width);
    uv[2*j+1]=Math.round(65535*(.5+clamp(v)*(height-1))/height);
  }
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setNormalized(true).setArray(uv).setBuffer(root.listBuffers()[0]));
  const texture=(key,png)=>doc.createTexture(key).setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(png)));
  const mat=p.getMaterial().setExtras({receiveShadow:true}).setMetallicFactor(1).setRoughnessFactor(1)
    .setMetallicRoughnessTexture(texture('CECO stone and glass',metal))
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(texture('CECO forecourt and foyer',night));
  for(const info of [mat.getEmissiveTextureInfo(),mat.getMetallicRoughnessTextureInfo()])
    info.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}
