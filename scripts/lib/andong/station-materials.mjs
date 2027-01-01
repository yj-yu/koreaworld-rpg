// Daylight, self illumination, roughness and metallic fraction in the
// station palette. Maps share one UV set. The game controls night strength.
import {PNG} from 'pngjs';
import {hexToLinear} from '../leveled-kit.mjs';
import {SPEC,hall} from './station-site.mjs';

const swatch={
  limestone:[0xd1c5b4,0x393231,201,4],
  granite:[0x928b85,0x252225,212,13],
  clay:[0xb9816b,0x4c2d27,200,6],
  bronze:[0x6b4335,0x2a1b19,126,91],
  copper:[0x925b46,0x3a2720,121,97],
  brass:[0xd7ab69,0xb7834a,112,142],
  screen:[0x343e47,0x131820,143,90],
  sash:[0x424449,0x242228,116,96],
  reveal:[0x475e66,0x684c33,85,77],
  foyer:[0x799399,0xe5c290,78,52],
  amber:[0xd5ae7e,0xffbc65,103,34],
  door:[0x85a19e,0xffe7c9,71,51],
  frost:[0xe2e9e9,0x9c9f93,109,22],
  strip:[0xfff0cf,0xffe6bb,139,16],
  side:[0x4c616a,0x897765,89,59],
  celadon:[0x557785,0x545351,75,65],
  zinc:[0x778088,0x252e3c,100,85],
  capping:[0xb8c1c8,0x41434a,117,102],
  soffit:[0x958b82,0x514235,169,48],
  alloy:[0x9ba9b0,0x424754,117,103],
  concrete:[0xb6b3ad,0x3b3a39,213,4],
  joint:[0x6e6963,0x1a1b20,220,8],
  silver:[0xcdd5d6,0x555566,115,111],
  bluegrey:[0x5a656f,0x24272b,122,91],
  glass:[0x5b7a8c,0x37516a,67,81],
  pearl:[0xd4d9d4,0x353947,148,53],
  seam:[0x99a4a7,0x323644,153,81],
  maroon:[0x714046,0x291b24,146,83],
  square:[0xd1c8b9,0x302b25,197,7],
  tactile:[0xdfa345,0x77542f,177,15],
  honey:[0xe9b34e,0x8c6230,191,8],
  upper:[0x768c99,0x354054,72,80],
  jade:[0x497361,0x162b24,205,2],
  tar:[0x757777,0x141723,231,2],
  edge:[0xc8c4b3,0x505150,200,4],
  title:[0xefe6d2,0xebf1ff,149,17],
};
export const colours=Object.fromEntries(Object.entries(swatch).map(([k,v])=>[k,v[0]]));
const names=Object.keys(colours);
const code=rgb=>rgb.map(v=>Math.round(v*255)).join();
const material=new Map(names.map(k=>[code(hexToLinear(colours[k])),k]));
const channels=v=>[v>>16,v>>8&255,v&255];
const clamp=x=>Math.min(1,Math.max(0,x));
const byte=x=>Math.round(255*clamp(x/255));
const W=256,H=64;
const soft=r=>Math.exp(-r*r);

export function finish(doc){
  const root=doc.getRoot(),[node]=root.listNodes(),[p]=node.getMesh().listPrimitives();
  const paint=new PNG({width:W,height:H}),light=new PNG({width:W,height:H});
  const rough=new PNG({width:W,height:1});
  const {floor,doors,north,south}=hall;
  // Narrow bands carry uniform finishes. The other three regions cover
  // the stone forecourt, the hall windows and the exposed glass windscreen.
  for(let u=0;u<W;u++){
    const k=u>=192?'glass':u>=128?'foyer':u>=64?'square':names[u]||'granite';
    const [,lamp,r,m]=swatch[k];
    rough.data.set([255,r,m,255],4*u);
    for(let j=0;j<H;j++){
      const i=4*(j*W+u),s=(u%64)/63,t=j/(H-1);
      let rgb=channels(lamp),day=255;
      if(k==='square'&&u>=64){
        const z=-25+42.4*s,v=t*4.8;
        // Staggered paving, bands by the door and reflected canopy light.
        const course=Math.floor(v/.8),block=Math.floor((z+course*.96)/1.92);
        const grain=Math.sin(7.43*block+3.731*course);
        const joint=j%10===0||((u+course*2)%4===0&&j%2===0);
        const pool=doors.reduce((b,a)=>b+soft((z-a)/4.4),0);
        day=(joint?185:232)+grain*7-21*(1-t);
        const glow=.78+1.9*pool*soft(v/5.2)+.39*soft((v-4)/.8);
        rgb=rgb.map(x=>x*glow);
      }else if(k==='foyer'&&u>=128){
        const z=north+s*(south-north);
        const beam=.7+.24*cos2(z*.83)+.08*cos2(z*3);
        const warmth=soft((t-.52)*2.84);
        day=164+78*t+11*Math.cos(z*1.8);
        rgb=[124+118*warmth,113+92*warmth,117+33*warmth].map(c=>c*beam);
      }else if(k==='glass'&&u>=192){
        const a=.36+.31*t+.26*cos2(s*33);
        const lit=soft((s-.31)*7)+.67*soft((s-.64)*12);
        day=156+85*t+10*Math.cos(s*21);
        rgb=[48+86*lit,68+66*lit,98+38*lit].map(c=>c*a);
      }
      paint.data.set([byte(day),byte(day),byte(day),255],i);
      light.data.set([...rgb.map(byte),255],i);
    }
  }
  function cos2(a){return Math.cos(a)**2;}
  const P=p.getAttribute('POSITION'),colour=p.getAttribute('COLOR_0');
  const uv=new Uint16Array(P.getCount()*2),unit=node.getScale()[0];
  const c=Math.cos(SPEC.ry),s=Math.sin(SPEC.ry);
  for(let i=0;i<P.getCount();i++){
    const [a,y,b]=P.getElement(i,[]).map(v=>v*unit);
    const x=c*(a-SPEC.x)-s*b,z=s*(a-SPEC.x)+c*b;
    const k=material.get(code(colour.getElement(i,[])));
    if(!k)throw Error('Missing finish for '+colour.getElement(i,[]));
    let u=names.indexOf(k),v=.5;
    if(k==='square'){
      u=64+63*clamp((z+25)/42.4);v=clamp((x-hall.front)/4.8);
    }else if(k==='foyer'){
      u=128+63*clamp((z-north)/(south-north));v=clamp((y-floor)/4.11);
    }else if(k==='glass'){
      u=192+63*clamp((z+34.28)/79.76);v=clamp((y-5.76)/2.55);
    }
    uv[i*2]=Math.round(65535*(u+.5)/W);
    uv[i*2+1]=Math.round(65535*(.5+v*(H-1))/H);
  }
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(root.listBuffers()[0])
    .setType('VEC2').setArray(uv).setNormalized(true));
  const map=(name,png)=>doc.createTexture(name).setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(png)));
  const mat=p.getMaterial().setName('Andong concourse glow').setExtras({receiveShadow:true})
    .setBaseColorTexture(map('Andong forecourt and glass',paint))
    .setRoughnessFactor(1).setMetallicFactor(1).setMetallicRoughnessTexture(map('Steel, glass and stone',rough))
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(map('Andong evening',light));
  for(const t of [mat.getBaseColorTextureInfo(),mat.getEmissiveTextureInfo(),mat.getMetallicRoughnessTextureInfo()])
    t.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}
