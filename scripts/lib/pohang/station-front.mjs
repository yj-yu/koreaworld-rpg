// The existing station roof and enclosed bridge share a draw with the
// Blender forecourt. Paving, light and surface palettes are made here.
// No photographs, external fonts or downloaded textures are needed.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {PNG} from 'pngjs';
import {hexToLinear} from '../leveled-kit.mjs';
import {letters} from './common.mjs';
import {registerFiles} from '../../watermark-assets.mjs';
import {access,hall,id,registerStation} from './station-access.mjs';

const paint={
  // Face colour, light at night, roughness and metalness.
  chalk:[0xe8e5dc,[102,111,122],136,66],
  silver:[0xc8ccd0,[76,86,101],117,120],
  alloy:[0xd3d9e0,[86,102,122],123,113],
  steel:[0x9ba6ab,[59,70,84],93,126],
  under:[0x404e57,[57,64,68],121,48],
  reveal:[0x808791,[36,48,70],113,92],
  return:[0xa5a6a2,[73,81,95],134,94],
  mullion:[0x28363e,[26,33,42],111,96],
  cross:[0x627883,[45,57,70],88,66],
  trim:[0x4b616e,[44,58,74],106,62],
  ink:[0x253f55,[23,43,66],70,73],
  sky:[0x436478,[55,98,129],77,63],
  storm:[0x344e61,[50,81,106],74,67],
  cold:[0x486b7b,[65,102,128],75,69],
  steelblue:[0x385870,[61,87,121],80,75],
  door:[0x738990,[234,208,147],83,56],
  smoke:[0x416275,[89,123,148],88,72],
  stripe:[0x437fa5,[55,134,170],118,46],
  reflection:[0x8c9fa2,[103,132,153],73,60],
  lamp:[0xffedca,[255,231,177],138,18],
  warm:[0xe4d8b6,[255,211,148],110,31],
  jade:[0x99babe,[73,103,126],100,63],
  mint:[0xa8c3c4,[95,128,146],100,67],
  stone:[0xbeb7aa,[61,52,43],205,5],
  paver:[0xe5caa4,[61,53,44],207,4],
  sand:[0xf3e3c7,[86,76,65],192,6],
  amber:[0xd49234,[145,99,32],193,4],
  yellow:[0xe9b959,[182,133,55],193,4],
  joint:[0x817f7a,[45,39,28],176,6],
  window:[0x5f7a88,[178,163,130],76,33],
  name:[0xf2f1ea,[234,248,255],120,19],
  bay:[0x284454,[33,61,92],74,73],
  shade:[0x314959,[69,84,98],86,57],
  shutter:[0x506673,[143,137,107],86,57],
  deck:[0x48606f,[65,97,126],69,51],
};
const code=rgb=>rgb.map(x=>Math.round(x*255)).join();
const names=Object.keys(paint);
const tag=new Map(names.map(k=>[code(hexToLinear(paint[k][0])),k]));
const cap=x=>Math.max(0,Math.min(1,x));
const lobe=x=>Math.exp(-x*x);
const W=256,H=64;

function material(doc,F) {
  if(tag.size!==names.length||names.length>=64)throw Error('Pohang palette alias');
  const root=doc.getRoot(),[node]=root.listNodes();
  const [p]=node.getMesh().listPrimitives(),unit=node.getScale()[0];
  const paving=new PNG({width:512,height:128});
  paving.data.fill(255);
  const light=new PNG({width:W,height:H}),surface=new PNG({width:W,height:1});
  // The tan paving and pale cross-bands are visible in the forecourt
  // photograph. Make a staggered pattern, not a photographic texture.
  for(let y=0;y<128;y++)for(let x=128;x<320;x++){
    const row=Math.floor(y/2), brick=Math.floor((x+row%2)/2);
    const c=[251,236,245,228,250,255,241][(row*5+brick*3+row*brick)%7];
    const dark=(Math.floor(row/2)+Math.floor(brick/2))%2;
    paving.data.set([c-14*dark,c-23*dark,c-19*dark,255],4*(y*512+x));
  }
  for(let i=0;i<W;i++) {
    const key=i<64?names[i-1]:i<160?'paver':i<224?'sky':'door';
    const [,base,r,m]=paint[key]||[0,[0,0,0],181,12];
    surface.data.set([255,r,m,255],i*4);
    for(let j=0;j<H;j++) {
      const t=j/(H-1);
      let rgb=base;
      if(i>=64&&i<160) {
        // Bright reflections taper to the curb, leaving a darker path
        // between lit vestibules.
        const x=(i-64)/95*53,v=t*hall.path[2];
        const hallLight=hall.doors.reduce((g,c)=>g+lobe((x-c)*.29),0)*lobe((v-1.6)*.44);
        const walk=lobe((v-4.2)*.54)*(.5+.5*Math.cos((x-4.3)*.55)**2)+.6*lobe((x-14.4)*.25)*lobe((v-10.8)*.2);
        rgb=[28+129*hallLight+67*walk,34+103*hallLight+58*walk,44+61*hallLight+42*walk];
      } else if(i>=160&&i<224) {
        const u=(i-160)/63*53,h=t*23;
        const glow=(.35+.40*Math.cos(.52*u+.5)**2)*(.75+.26*Math.cos(h*.82)**2);
        const warm=lobe((h-3.2)*.35);
        rgb=[16+55*glow+84*warm,36+88*glow+50*warm,46+111*glow+18*warm];
      } else if(i>=224) {
        const gain=.46+.30*t+.23*Math.sin((i-224)*.24)**2+.14*lobe((t-.72)*6);
        rgb=[234*gain,210*gain,158*gain];
      }
      light.data.set([...rgb.map(x=>Math.round(255*cap(x/255))),255],4*(j*W+i));
    }
  }
  const P=p.getAttribute('POSITION'), rgb=p.getAttribute('COLOR_0');
  const tex=new Uint16Array(P.getCount()*2), [ox,,oz]=F.p(F.len,0);
  for(let i=0;i<P.getCount();i++) {
    const [a,y,b]=P.getElement(i,[]).map(v=>v*unit);
    const x=-(a-ox)*F.dx-(b-oz)*F.dz, z=(a-ox)*F.dz-(b-oz)*F.dx;
    const col=rgb.getElement(i,[]),key=tag.get(code(col));
    let u=names.indexOf(key)+1,t=.5,gain=1;
    if(key==='paver') {
      u=64+95*cap(x/53);t=cap(z/hall.path[2]);
    } else if(['sky','storm','cold','steelblue'].includes(key)) {
      u=160+63*cap(x/53);t=cap((y-hall.floor)/23);
      gain=.60+.73*t;
    } else if(key==='door'){
      const center=hall.doors.reduce((a,b)=>Math.abs(a-x)<Math.abs(b-x)?a:b);
      u=224+31*cap(.5+(x-center)/3.2);t=cap((y-hall.floor)/3.1);gain=.62+.60*t;
    }
    if(gain!==1)rgb.setElement(i,col.map(c=>cap(c*gain)));
    tex[2*i]=Math.round(65535*(u+.5)/W);
    tex[2*i+1]=Math.round(65535*(.5+t*(H-1))/H);
  }
  const uv=doc.createAccessor().setType('VEC2').setNormalized(true).setArray(tex).setBuffer(root.listBuffers()[0]);
  p.setAttribute('TEXCOORD_0',uv);
  const add=(label,png)=>doc.createTexture(label).setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(png)));
  const mat=p.getMaterial().setExtras({receiveShadow:true}).setMetallicFactor(1).setRoughnessFactor(1)
    .setBaseColorTexture(add('Pohang forecourt pavers',paving))
    .setMetallicRoughnessTexture(add('Pohang steel, glass and stone',surface))
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(add('Pohang vestibules and reflected light',light));
  for(const t of [mat.getBaseColorTextureInfo(),mat.getEmissiveTextureInfo(),mat.getMetallicRoughnessTextureInfo()])
    t.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}

export function forecourt(L,inner,F,roof) {
  const tmp=mkdtempSync(join(tmpdir(),'pohang-'));
  const at=(x,h,v)=>F.p(F.len-x,hall.floor+h,v);
  try {
    const src=join(tmp,'profile.json'),out=join(tmp,'front.json');
    const colours=Object.fromEntries(names.map(k=>[k,paint[k][0]]));
    writeFileSync(src,JSON.stringify({...hall,length:F.len,north:roof(at(0,0,0))-hall.floor,
      south:roof(at(F.len,0,0))-hall.floor,colours}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',join(import.meta.dirname,'../../blender/pohang_station.py'),'--',src,out],{stdio:['ignore','inherit','inherit']});
    for(const [near,colour,a,c,e] of JSON.parse(readFileSync(out,'utf8')))
      if(!(near?L.d:L.b).pushTri(0,at(...a),at(...c),at(...e),colour))throw Error('Invalid station panel');
  } finally {
    rmSync(tmp,{recursive:true,force:true});
  }
  // Keep the original name, now on the curved blue bay above the shelter.
  const title={pushQuad(k,a,b,c,d,hex) {
    L.b.pushQuad(k,...[a,b,c,d].map(p=>at(...p)),hex);
  }};
  letters(title,'포항역',hall.doors[0],12.93,2.31,3.08,paint.name[0],0,{gap:1.14,w:.13});
  L.everyDevice=true;
  L.finish=doc=>material(doc,F);
  L.register=report=>{
    if(report.drawCalls!==1||report.full>11230||report.bytes>675268)
      throw Error('Pohang Station budget '+JSON.stringify(report));
    registerStation(access(inner,F));
    registerFiles(['public/models/heroes/'+id+'.glb']);
  };
}
