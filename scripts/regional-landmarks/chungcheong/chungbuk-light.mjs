// Original material studies. Incised ochre facing, dressed granite,
// dark sash windows and the warm reading room share a single draw.
import {PNG} from 'pngjs';
import {hexToLinear} from '../../lib/leveled-kit.mjs';

const paints = ['matte', 'bulb', 'letter', 'edge', 'closed', 'read', 'door', 'books',
  'paving', 'welcome', 'step', 'riser', 'soffit', 'arch', 'clerestory', 'soldier',
  'stone', 'plinth', 'lintel', 'leaves'];
const clamp = x => Math.max(0,Math.min(1,x));
const glow = t => Math.exp(-t*t);
const lattice = (t,n,w) => glow((t*n-Math.round(t*n))/w);
const silver=[255,255,255], dark=[0,0,0];

function glass(name,u,h) {
  const lit=name==='read', office=lit||name==='closed', door=name==='door';
  const side=Math.abs(u-.5);
  const skylight=glow((h-.7+.12*side)/.26);
  const sky=glow((h-.49+.05*Math.sin(5*u))/.16);
  const slip=glow((h-.38+.04*Math.cos(25*u))/.092);
  const bottom=glow((h-.02)/.073);
  const tungsten=glow((h-.59)/.42);
  const ceiling=glow((h-.83+.28*side)/.03)+.62*glow((h-.68+.2*side)/.02);
  const light=ceiling*(.65+.35*Math.cos(17*u));
  const sash=office?Math.max(lattice(u,2,.055),glow((h-.665)/.02),
    glow(h/.037),glow((1-h)/.037)):0;
  const trim=(1-.76*sash)*(1-.3*bottom);
  const tint=office?(lit ? .52 : .045):door ? .76 : name==='books' ? .49 : .29;
  const backdrop=office?[26,42,45]:[34,39,39];
  const skyline=.074*Math.sin(7*u+8*h)+.03*Math.sin(31*u);
  const softCloud=glow((h-.48+skyline)/.064);
  const reflected=.16+.39*skylight+.105*sky-.15*slip+.11*h+.078*softCloud;
  const shade=office ? .24*lattice(h+.023,14,.31)*glow((h-.79)/.135):0;
  const room=(light*(tint+.2)+tungsten*tint)*(1-shade);
  const day=[114,165,202].map((v,i)=>trim*(backdrop[i]+v*reflected+[134,88,28][i]*room));
  const night=office?(lit?[146,112,73]:[22,34,47]):door?[224,174,101]:
    name==='books'?[177,126,66]:[115,100,86];
  const radiance=night.map((v,i)=>trim*(v*(.13+.77*tungsten+.24*bottom-shade)+
    [100,89,65][i]*light*tint+[12,19,23][i]*sky));
  // A shelf and book spines, broken by the reflection of the lawn.
  if(name==='books' && h<.66 && h>.08 && u>.12 && u<.88){
    const shelf=Math.floor((h-.08)*9);
    const spine=Math.floor((u-.12)*19+shelf*.49);
    const streak=.38+.35*Math.abs(Math.cos(spine*7+shelf*2));
    const book=[[.51,.63,.69],[.65,.32,.24],[.63,.57,.43],[.87,.74,.48]][(spine+shelf)%4];
    const gap=.48*lattice(h-.08,9,.12)+.12*lattice(u,19,.23);
    for(let i=0;i<3;i++){
      day[i]=day[i]*(.58-gap)+book[i]*155*streak;
      radiance[i]=radiance[i]*(.53-gap)+book[i]*100*streak;
    }
  }
  return [day,radiance];
}

function swatch(name,u,h) {
  if(name==='bulb') return [silver,[255,229,182]];
  if(name==='letter') return [silver,[203,182,143]];
  if(name==='edge') return [silver,[98,74,43]];
  if(name==='riser') return [silver,[28,21,15]];
  if(['closed','read','door','books','clerestory'].includes(name))return glass(name,u,h);
  if(name==='leaves'){
    const shade=.82+.076*Math.sin(43*u+25*h)+.049*Math.cos(31*u-21*h);
    const noise=Math.sin(Math.floor(39*u)*13+Math.floor(43*h)*91);
    const mottling=shade+.109*noise+.077*Math.sin(99*u+61*h);
    return [silver.map(v=>v*mottling),[9,11,5]];
  }
  if(name==='tile'||name==='soldier'){
    // Thin horizontal courses, intermittent stretchers and vertical comb marks.
    const soldier=name==='soldier', n=soldier?1:40, m=soldier?28:15;
    const row=Math.floor(h*n), x=u+(row%2)/(m*2), col=Math.floor(x*m);
    const seed=.59*Math.sin(3*row+17*col)+.41*Math.sin(13*row-23*col);
    const groove=Math.floor(x*m*(soldier?2:9))%2;
    const base=1+.109*seed-.052*groove;
    const joint=Math.max(lattice(x,m,.05),lattice(h,n,.128));
    const mortar=.58*joint, border=.028*lattice(x,m,.12);
    return [[189,127,73].map((v,i)=>v*(base-border)*(1-mortar)+[218,191,145][i]*mortar),
      [13,8,4]];
  }
  if(name==='stone'||name==='plinth'||name==='lintel'){
    const rows=name==='stone'?7:name==='plinth'?3:4;
    const seam=.17*Math.max(lattice(u,name==='lintel'?9:3,.039),lattice(h,rows,.055));
    const bevel=.051*lattice(h+.05/rows,rows,.055);
    const low=glow((h-.22)/.45), high=glow((h-.85)/.51);
    const pool=name==='lintel'?(.63+.47*glow((u-.5)/.26)):.2+.5*high;
    return [silver.map(v=>v*(.987-.085*low-seam+bevel)),[76,56,38]
      .map(v=>v*(.16+pool)*(1-seam))];
  }
  if(name==='soffit'||name==='arch'){
    const lamp=lattice(u-.2,name==='arch'?3:2,.34)*lattice(h-.25,2,.36);
    return [silver.map(v=>v*(.82+.18*lamp)),[118,91,59].map(v=>v*(.38+lamp))];
  }
  if(name==='step'||name==='welcome'||name==='paving'){
    const hall=name==='welcome', step=name==='step';
    const beam=glow((h-.5)/.46)*(hall ? .77+.18*Math.cos(u*13):.62);
    const seam=.2*Math.max(lattice(h,6,.047),lattice(u,step?1:5,.043));
    const stone=silver.map(v=>v*(.86+.12*beam-seam));
    return [stone,[97,71,42].map(v=>v*(.31+(hall ? .83 : .4)*beam)*(1-seam))];
  }
  return [silver,dark];
}

export function finishPaint(doc, palette) {
  const root=doc.getRoot(), buffer=root.listBuffers()[0];
  const p=root.listMeshes()[0].listPrimitives()[0];
  const color=p.getAttribute('COLOR_0'), n=color.getCount(), coords=new Uint16Array(2*n);
  const images=[0,1].map(()=>new PNG({width:512,height:256}));
  const cells=new Map(paints.map((name,i)=>[name,[256+i%4*64,Math.floor(i/4)*51,64,51]]));
  cells.set('tile',[0,0,256,256]);
  for(const [name,[x0,y0,w,b]] of cells){
    for(let j=0;j<b;j++) for(let i=0;i<w;i++){
      const sample=swatch(name,clamp((i-4)/(w-9)),clamp(1-(j-4)/(b-9)));
      for(const [k,img] of images.entries()){
        const pixels=sample[k].map(q=>Math.round(255*clamp(q/255)));
        img.data.set([...pixels,255],4*(x0+i+(j+y0)*512));
      }
    }
  }
  const dst=color.getArray();
  for(let i=0;i<n;i++){
    const key=dst[3*i]*65536+dst[3*i+1]*256+dst[3*i+2];
    const [rgb,finish,u,h]=palette[key];
    const [x,y,w,b]=cells.get(finish);
    dst.set(hexToLinear(rgb).map(v=>Math.round(255*v)),3*i);
    coords[2*i]=Math.round((x+4.5+(w-9)*u)*65535/512);
    coords[2*i+1]=Math.round((y+4.5+(b-9)*(1-h))*65535/256);
  }
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(buffer).setArray(coords).setType('VEC2').setNormalized(true));
  const [day,night]=images.map((img,i)=>doc.createTexture(['Incised tile','Reading rooms'][i])
    .setImage(PNG.sync.write(img,{colorType:2})).setMimeType('image/png'));
  p.getMaterial().setBaseColorTexture(day).setEmissiveTexture(night).setEmissiveFactor([1,1,1]);
}
