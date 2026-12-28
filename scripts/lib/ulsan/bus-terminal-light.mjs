// One painted mesh, two 256 x 128 procedural maps and a one-line metal map.
// The glazing and light pools are original approximations. The game turns
// off the night channel during the day with the existing landmark clock.
import {PNG} from 'pngjs';
import {hexToLinear} from '../leveled-kit.mjs';

// Base tint, night sRGB, roughness, metal.
export const paint={
  rose:    [0xa76362,[60,32,31],143,18],
  red:     [0x8b504f,[53,28,27],140,16],
  deep:    [0x744442,[40,22,21],144,13],
  blush:   [0xae7170,[70,39,35],145,19],
  seam:    [0x6e504c,[35,21,22],151,13],
  cream:   [0xd9c7b1,[96,71,54],153,18],
  shadow:  [0x52484a,[18,20,25],180,13],
  edge:    [0x9a9993,[56,54,51],174,8],
  paving:  [0xafada5,[43,43,44],190,5],
  porch:   [0xb5afa4,[46,44,42],189,6],
  platform:[0xb3b6b5,[46,49,51],190,6],
  dark:    [0x243137,[10,16,24],92,53],
  black:   [0x313d46,[17,23,26],101,62],
  rim:     [0x8c9ca3,[42,53,64],88,80],
  steel:   [0x53636f,[33,43,55],85,78],
  chrome:  [0xced6d7,[84,92,98],76,80],
  silver:  [0xe3e6e4,[106,110,117],82,72],
  ivory:   [0xe5e2d9,[85,86,91],130,34],
  white:   [0xd8dadb,[57,61,71],133,32],
  roof:    [0x767b7d,[15,18,24],208,7],
  gutter:  [0x484e54,[18,21,26],143,48],
  beam:    [0x76838a,[46,53,59],91,82],
  letters: [0x2e5982,[66,139,203],98,55],
  line:    [0xaec1c6,[138,181,199],106,57],
  strip:   [0xfff3d9,[255,216,151],102,50],
  cool:    [0xe9f4fa,[224,245,255],103,42],
  light:   [0xf2efdf,[225,195,147],83,60],
  blind:   [0x435761,[43,62,74],87,60],
  lobby:   [0x8ea5a4,[102,123,132],54,49],
  shop:    [0x809b9f,[91,103,114],62,55],
  shutter: [0x969797,[51,55,62],110,57],
  glass:   [0x566f79,[68,96,114],61,58],
  green:   [0x376969,[73,136,139],123,40],
  blue:    [0x435f82,[76,128,174],126,33],
  tip:     [0xf1c573,[125,89,38],158,16],
  yellow:  [0xdbc16e,[102,83,36],165,14],
  rib:     [0xba984c,[80,53,24],158,20],
  plank:   [0xa27a5b,[60,42,26],145,15],
  seat:    [0x8e6850,[51,32,23],142,18],
};
const W=256,H=128,clamp=n=>Math.min(1,Math.max(0,n)),glow=x=>Math.exp(-x*x);
const px=(img,x,y,rgb)=>img.data.set([...rgb.map(v=>Math.round(Math.max(0,Math.min(v,255)))),255],(y*W+x)*4);
function atlas(names){
  const base=new PNG({width:W,height:H}),light=new PNG({width:W,height:H}),metal=new PNG({width:W,height:1});
  for(let x=0;x<W;x++){
    const kind=x<48?names[x-1]:x<120?'lobby':x<174?'shop':x<222?'porch':'platform';
    const [,rgb,r,m]=paint[kind]||[0,[5,6,8],170,3];
    px(metal,x,0,[255,r,m]);
    for(let y=0;y<H;y++){
      const h=y/(H-1);
      let day=[255,255,255],night=rgb;
      if(x>=174){
        const deck=x>=222;
        const u=deck?(x-222)-52:(x-174)-22;
        const v=deck?h*30-13:h*7+13;
        const centre=deck?glow((u+36)/17):glow(u/5.7);
        const row=deck?glow((v+6.8)/4.3):glow((v-14.4)/2.75);
        const spot=deck?Math.sin((u+50.28)*Math.PI/3.92)**2:Math.cos(.88*u)**2;
        const spill=centre*row*(.73+.27*spot);
        const shade=deck?.81+.19*clamp((v+12)/10):.66+.34*clamp((v-13)/4);
        const cut=!deck&&Math.abs((v*2)%1-.5)<.031;
        day=[249,252,255].map(n=>n*shade*(cut?.88:1));
        night=deck?[24+62*spill,27+75*spill,33+86*spill]:[22+118*spill,24+88*spill,27+54*spill];
      }else if(x>=48){
        const hall=x<120,u=hall?(x-48)/71:(x-120)/53;
        const shine=glow((u+h*.44-.38)/.047)+glow((u+h*.36-.99)/.069);
        const fixtures=glow((h-.81)/.019)+.6*glow((h-.68)/.014);
        const room=glow((u-.49)/.38);
        const table=glow((h-.28)/.086)*(.55+.45*Math.cos(24*u));
        // A view into the hall, interrupted by the reflected transom
        // and the street opposite. Counter and ceiling lines diminish
        // towards the centre of each bank of panes.
        const ray=Math.abs(u-.49),rail=glow((h-.43+.076*ray)/.013);
        const counter=(h<.31-.119*ray&&h>.19-.114*ray)?1:0;
        const screen=h>.64-.16*ray&&h<.69-.15*ray&&u>.23&&u<.67;
        const near=glow((h-.69-.23*ray)/.04),cloud=glow((h-.55-.04*Math.cos(u*23))/.036);
        const sky=.55+.35*h+.22*shine+.28*fixtures-.1*table-.09*counter+.19*rail;
        day=[214,235,249].map((n,i)=>n*sky+[61,36,4][i]*room+[94,59,24][i]*near
          +[24,36,47][i]*cloud-(screen?[32,15,8][i]:0));
        night=(hall?[139+103*room,155+44*room,169-31*room]:[98,127,147]).map((n,i)=>
          n*(.33+.53*h+.47*fixtures-.16*table+.23*near+.2*rail-.08*counter)+[15,27,38][i]*shine+(screen?[56,64,54][i]:0));
      }else if(['rose','red','deep','blush','cream'].includes(kind)){
        const wash=glow((h-.55)/.33);
        night=rgb.map((v,i)=>v*(.48+[1.1,.97,.91][i]*wash));
      }else if(['glass','blind'].includes(kind))night=rgb.map(v=>v*(.21+.73*h));
      px(base,x,y,day);px(light,x,y,night);
    }
  }
  return {base,light,metal};
}

export function finishTerminal(doc,angle){
  const root=doc.getRoot(),[node]=root.listNodes(),[p]=node.getMesh().listPrimitives();
  const pos=p.getAttribute('POSITION'),col=p.getAttribute('COLOR_0'),step=node.getScale()[0];
  const names=Object.keys(paint),key=c=>c.map(v=>Math.round(v*255)).join();
  const labels=new Map(names.map(n=>[key(hexToLinear(paint[n][0])),n]));
  if(labels.size!==names.length||names.length>=48)throw Error('Terminal paint overlap');
  const {base,light,metal}=atlas(names),uv=new Uint16Array(pos.getCount()*2);
  const c=Math.cos(angle),s=Math.sin(angle);
  for(let j=0;j<pos.getCount();j++){
    const [x,y,z]=pos.getElement(j,[]).map(v=>v*step);
    const u=c*x-s*z,v=s*x+c*z,rgb=col.getElement(j,[]),name=labels.get(key(rgb));
    if(!name)throw Error('Unknown terminal paint '+key(rgb));
    let a=names.indexOf(name)+1,h=y/7.5;
    if(name==='lobby'){
      a=48+71*clamp(.5+u/8.9);h=(y-.49)/3.19;
    }else if(name==='shop'){
      a=120+53*clamp((u<0?u+20.5:u-4.45)/16.05);h=(y-.49)/3.19;
    }else if(name==='porch'){
      a=174+47*clamp((u+22)/47);h=(v-13)/7;
    }else if(name==='platform'){
      a=222+33*clamp((u+52)/33);h=(v+13)/30;
    }else if(['glass','blind'].includes(name)){
      h=clamp(y/4.2);
      col.setElement(j,rgb.map(a=>clamp(a*(.44+.72*h))));
    }
    uv[j*2]=Math.round(65535*(a+.5)/W);
    uv[j*2+1]=Math.round(65535*(.5+clamp(h)*(H-1))/H);
  }
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setNormalized(true).setArray(uv).setBuffer(root.listBuffers()[0]));
  const texture=(name,png)=>doc.createTexture(name).setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(png)));
  const mat=p.getMaterial().setExtras({receiveShadow:true}).setMetallicFactor(1).setRoughnessFactor(1)
    .setMetallicRoughnessTexture(texture('Granite, steel and glass',metal))
    .setBaseColorTexture(texture('Day reflections',base))
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(texture('Ulsan forecourt and bays',light));
  for(const info of [mat.getMetallicRoughnessTextureInfo(),mat.getEmissiveTextureInfo(),mat.getBaseColorTextureInfo()])
    info.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}
