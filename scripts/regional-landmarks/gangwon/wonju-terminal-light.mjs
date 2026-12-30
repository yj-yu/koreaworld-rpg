// Original, linear-light daytime tints with sRGB procedural radiance at night.
// Four pixels of padding keep the office reflections out of the ticket doors.
import {PNG} from 'pngjs';
import {hexToLinear} from '../../lib/leveled-kit.mjs';

const paints = ['matte', 'bulb', 'letter', 'stripe', 'hall', 'door', 'shop', 'office',
  'occupied', 'parking', 'paving', 'welcome', 'platform', 'asphalt', 'tactile', 'soffit'];
const clamp = x => Math.max(0,Math.min(1,x));
const glow = t => Math.exp(-t*t);
const lattice = (t,n,w) => glow((t*n-Math.round(t*n))/w);

function swatch(name,u,h) {
  const silver=[255,255,255], dark=[0,0,0];
  if(name==='bulb') return [silver,[250,214,155]];
  if(name==='letter') return [silver,[232,239,246]];
  if(name==='stripe') return [silver,[111,135,149]];
  if(['door','hall','shop','office','occupied'].includes(name)){
    const office=name==='office'||name==='occupied', lit=name==='occupied', hall=name==='hall';
    // Thin transoms and the ceiling grid seen inside, behind a cool sky reflection.
    const side=Math.abs(u-.5), line=.51+.14*side;
    const horizon=glow((h-.47-.007*Math.sin(u*6))/.08);
    const floor=glow((h-.1)/.1);
    const lobby=glow((h-.52)/.28);
    const strip=glow((h-.78+.23*side)/.028)+.62*glow((h-.65+.12*side)/.019);
    const lights=strip*(.62+.38*Math.cos(19*u));
    const reflected=glow((h-.34+.08*Math.cos(3*u))/.16)*(.7+.3*Math.sin(u*17));
    const counter=h>.22-.11*side&&h<.33-.1*side;
    const frame=lattice(u,3,.036)*.23+glow((h-.35)/.016)*.2;
    const cover=1-frame-(counter ? .31:0);
    const sky=(office ? .22:.13)+.32*h+.1*horizon-.09*reflected+.07*floor;
    const tungsten=(office?(lit ? .26:.025):hall ? .12:.32)*lobby+.21*lights;
    const day=[154,206,238].map((v,i)=>cover*((sky+.035)*v+[203,153,63][i]*tungsten+[17,30,29][i]*line));
    const night=office?(lit?[126,107,76]:[24,39,56]):hall?[79,103,129]:
      name==='door'?[208,164,103]:[138,106,76];
    return [day,night.map((v,i)=>cover*(v*(.14+.65*lobby+.2*floor)+
      [98,89,68][i]*(office?(lit ? .32:.05):.78)*lights+[13,26,32][i]*horizon))];
  }
  if(name==='parking') return [silver,[10,14,20]];
  if(name==='tactile') return [silver.map(v=>v*(1-.18*lattice(h,6,.12))),[69,51,24]];
  if(name==='soffit') return [silver,[43,44,40]];
  const porch=name==='welcome', deck=name==='platform';
  if(porch||deck||name==='paving'||name==='asphalt'){
    const stone=name!=='asphalt', a=deck?h:u, b=deck?u:h;
    const pool=deck?lattice(b-.026,18,.31)*glow((a-.42)/.48):
      porch?lattice(b-.1,3,.5)*glow((a-.38)/.55):.18;
    const seam=stone?lattice(b,deck?12:8,.032)+lattice(a,4,.04):0;
    const albedo=.87-.16*seam+.1*pool;
    const night=(stone?[25,27,30]:[11,15,19]).map((v,i)=>(v+[62,45,22][i]*pool)*(1-.18*seam));
    return [silver.map(v=>v*albedo),night];
  }
  return [silver,dark];
}

export function finishPaint(doc, palette) {
  const root=doc.getRoot(), buffer=root.listBuffers()[0];
  const p=root.listMeshes()[0].listPrimitives()[0];
  const color=p.getAttribute('COLOR_0'), n=color.getCount(), coords=new Uint16Array(2*n);
  const images=[0,1].map(()=>new PNG({width:256,height:128}));
  for(let tile=0;tile<paints.length;tile++){
    const x0=tile%4*64, y0=Math.floor(tile/4)*32;
    for(let j=0;j<32;j++) for(let i=0;i<64;i++){
      const sample=swatch(paints[tile],clamp((i-4)/55),clamp(1-(j-4)/23));
      for(const [k,img] of images.entries()){
        const pixels=sample[k].map(q=>Math.round(255*clamp(q/255)));
        img.data.set([...pixels,255],4*(x0+i+(j+y0)*256));
      }
    }
  }
  const dst=color.getArray();
  for(let i=0;i<n;i++){
    const key=dst[3*i]*65536+dst[3*i+1]*256+dst[3*i+2];
    const [rgb,finish,u,h]=palette[key], tile=paints.indexOf(finish);
    if(tile<0)throw new Error('Unexpected material '+finish);
    dst.set(hexToLinear(rgb).map(x=>Math.round(255*x)),3*i);
    coords[2*i]=Math.round((tile%4*64+4.5+55*u)*65535/256);
    coords[2*i+1]=Math.round((Math.floor(tile/4)*32+27.5-23*h)*65535/128);
  }
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(buffer).setArray(coords).setType('VEC2').setNormalized(true));
  const [day,night]=images.map((img,i)=>doc.createTexture(['Seowon facade','Ticket windows'][i])
    .setImage(PNG.sync.write(img,{colorType:2})).setMimeType('image/png'));
  p.getMaterial().setBaseColorTexture(day).setEmissiveTexture(night).setEmissiveFactor([1,1,1]);
}
