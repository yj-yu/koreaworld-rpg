// One UV set for the granite, glass, stainless steel, reflectors and paving.
// The colour and light maps are generated here and contain no photograph.
import { PNG } from 'pngjs';
import { hexToLinear } from '../leveled-kit.mjs';
import { entrance } from './ulsan-threshold.mjs';

// Colour, night light, roughness and metallic. The first row of the
// companion texture holds the same material slots as the two atlases.
const swatches={
  rock:    [0xc9c2b7,[67,58,47],197,7],
  pave:    [0xcac6bd,[68,62,56],168,10],
  grout:   [0x817c77,[36,33,36],190,9],
  edge:    [0xbdb8ad,[71,63,58],163,22],
  accent:  [0x9c9488,[68,57,47],175,15],
  coping:  [0xaaa79f,[65,64,63],164,13],
  stone:   [0xc3c0b6,[56,55,54],194,8],
  face:    [0xa49d94,[38,39,44],186,8],
  seam:    [0x616367,[34,36,42],131,89],
  frame:   [0x363d43,[29,36,48],130,101],
  ink:     [0x233238,[17,23,32],155,85],
  dark:    [0x323539,[22,24,31],133,43],
  steel:   [0x9da4a5,[70,72,79],103,124],
  bright:  [0xd1d2c9,[112,106,95],83,145],
  band:    [0x817973,[62,57,56],182,10],
  reveal:  [0xa29892,[128,109,98],189,9],
  soffit:  [0x8c8881,[99,87,82],171,33],
  door:    [0x78919b,[219,203,163],63,76],
  side:    [0x4c6471,[165,162,143],72,84],
  upper:   [0x718791,[194,188,164],66,74],
  panel:   [0x4a5c66,[144,146,134],73,92],
  box:     [0xc4c9ca,[102,111,119],92,128],
  metal:   [0xb4babc,[73,79,85],105,132],
  court:   [0x4f6269,[95,105,118],84,81],
  strip:   [0x50626b,[96,108,125],83,91],
  warm:    [0x566870,[165,147,118],96,83],
  lamp:    [0xf9e7b7,[255,233,177],94,16],
  pool:    [0x647884,[57,77,87],44,99],
  mirror:  [0xcdc59e,[195,152,89],84,19],
  ripple:  [0x3d4c53,[26,38,50],78,61],
  grass:   [0x98935f,[31,37,28],217,5],
  bowl:    [0xb9a98b,[87,70,51],163,10],
  shade:   [0x726752,[45,41,38],163,12],
  leaf:    [0x849556,[35,46,30],190,4],
  green:   [0x516836,[24,36,25],208,5],
  pine:    [0x36492f,[26,31,24],225,4],
  wood:    [0x645544,[43,38,33],197,5],
  red:     [0xbf3f4d,[88,43,46],180,6],
  coral:   [0xe15f63,[99,52,48],184,4],
  ivory:   [0xe5d6ab,[106,98,85],187,9],
};
const names=Object.keys(swatches);
const code=rgb=>rgb.map(q=>Math.round(q*255)).join();
const tags=new Map(names.map(k=>[code(hexToLinear(swatches[k][0])),k]));
export const paint=Object.fromEntries(names.map(k=>[k,swatches[k][0]]));
const W=512,H=128;
const clamp=x=>Math.max(0,Math.min(1,x));
const grey=t=>[t,t,t];
const bytes=rgb=>rgb.map(x=>Math.round(255*clamp(x/255)));
const spot=t=>Math.exp(-t*t);

// Narrow uplights on the stone, reflected in the three basins. In
// daylight the light and dark courses are slightly staggered.
function surface(i,h) {
  if (i<224) {
    const u=(i-64)*60/159, y=h*13;
    const stripe=Math.floor(y/.68);
    const cut=(11*stripe+7*Math.floor((u+(stripe%3)*.77)/2.28))%9;
    const grain=Math.floor(y*29+u*7)%4;
    const line=211+1.8*cut+(y%.68 < .21?28:0)+grain;
    const left=.82+.18*Math.cos(u*2.276);
    const bay=spot((u-34.5)/7)*spot((y-5)/2.2);
    const stain=22+112*spot(y/6.85)*left;
    const glow=u<27.2?stain:23+38*bay;
    return [grey(line),[26+glow,32+.78*glow,43+.43*glow]];
  }
  if(i<320) {
    const x=26.8+(i-224)/95*16,y=h*12-5;
    const line=235+(i*11+Math.round(h*167)*13)%21;
    const glow=spot((x-34.5)/7)*spot((y+3)/6);
    return [grey(line),[48+122*glow,51+93*glow,62+52*glow]];
  }
  if(i<384) {
    const u=(i-320)/63*12, y=h*5;
    const rib=Math.cos(Math.PI*u)**12;
    const tint=197+32*Math.cos(.85*u)+25*Math.sin(y*2.46);
    const light=88+82*spot((y-3.8)/1.4)+43*Math.sin(u*.78)**2-52*rib;
    return [grey(tint),[light+21,light+16,light*.86+17]];
  }
  if(i<448) {
    const u=(i-384)/63;
    const frame=spot((u-.5)/.47);
    const shine=71+frame*100*spot((h-1)/.42)+22*Math.cos(u*17);
    const line=176+55*h-27*Math.cos(17*u);
    return [grey(line),[shine+18,shine,shine*.64+24]];
  }
  const u=(i-448)/63;
  const distortion=Math.sin(h*131+u*10)*.08;
  const pulse=Math.cos(Math.PI*(u*9+distortion))**12;
  const line=131+78*h+33*pulse+12*Math.cos(h*43+u*5);
  const light=23+(99*pulse+36)*spot(h*1.96);
  return [grey(line),[light+12,light*.88+16,48+light*.48]];
}

export function finishMuseum(doc) {
  if(tags.size!==names.length || tags.size>=64)throw Error('Check Ulsan palette');
  const root=doc.getRoot(),node=root.listNodes()[0], prim=node.getMesh().listPrimitives()[0];
  const positions=prim.getAttribute('POSITION'),colour=prim.getAttribute('COLOR_0');
  const uv=new Uint16Array(positions.getCount()*2),scale=node.getScale()[0];
  const {c,s}=entrance;
  for(let i=0;i<positions.getCount();i++) {
    const [x,y,z]=positions.getElement(i,[]).map(t=>t*scale);
    const a=(x+25)*c+(z+40)*s, t=(x+25)*s-(z+40)*c;
    const key=tags.get(code(colour.getElement(i,[])));
    let u=names.indexOf(key)+1,v=.5;
    if(key==='rock') {
      u=64+159*clamp(a/60);v=clamp(y/13);
    } else if(key==='pave') {
      u=224+95*clamp((a-26.8)/16);v=clamp((t+5)/12);
    } else if(key==='door' || key==='side' || key==='upper') {
      u=320+63*clamp((a-27.69)/13.62);v=clamp(y/5);
    } else if(key==='panel') {
      u=384+63*clamp((x-13.6)/14.1);v=clamp((y-7.8)/7.6);
    } else if(key==='pool') {
      u=448+63*clamp((a-1.9)/25.16);v=clamp(t/8.12);
    }
    uv[2*i]=Math.round((u+.5)*65535/W);
    uv[2*i+1]=Math.round((v*(H-1)+.5)*65535/H);
  }
  prim.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(root.listBuffers()[0])
    .setType('VEC2').setNormalized(true).setArray(uv));
  const day=new PNG({width:W,height:H}),night=new PNG({width:W,height:H}),pbr=new PNG({width:W,height:1});
  for(let i=0;i<W;i++) {
    const name=i<64?names[i-1]:i<224?'rock':i<320?'pave':i<384?'door':i<448?'panel':'pool';
    const [,base,rough,metal]=swatches[name]||[0,[41,42,47],188,14];
    pbr.data.set([255,rough,metal,255],i*4);
    for(let j=0;j<H;j++) {
      const k=4*(i+j*W);
      const [albedo,glow]=i<64?[grey(255),base]:surface(i,j/(H-1));
      day.data.set([...bytes(albedo),255],k);
      night.data.set([...bytes(glow),255],k);
    }
  }
  const map=(name,png)=>doc.createTexture(name).setMimeType('image/png').setImage(PNG.sync.write(png));
  const mat=prim.getMaterial().setExtras({receiveShadow:true})
    .setBaseColorTexture(map('Granite, water and glazing',day))
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(map('Ulsan Museum wall washers',night))
    .setRoughnessFactor(1).setMetallicFactor(1).setMetallicRoughnessTexture(map('Stone and steel',pbr));
  for(const t of [mat.getBaseColorTextureInfo(),mat.getEmissiveTextureInfo(),mat.getMetallicRoughnessTextureInfo()])
    t.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}
