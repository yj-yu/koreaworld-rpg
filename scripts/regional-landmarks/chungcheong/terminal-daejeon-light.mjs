// One material, including shop and lobby light. Separate strips in the
// atlas keep the hot ticket hall, skybridge and pavement off the road.
import {PNG} from 'pngjs';
import {hexToLinear} from '../../lib/leveled-kit.mjs';

// Base colour, night colour (sRGB), roughness and metallic.
export const paint={
  pearl:[0xe6e6e1,[38,39,46],153,31],
  tile:[0xced3d4,[29,34,42],135,46],
  seam:[0xa2abb1,[18,22,28],150,29],
  black:[0x1d3039,[10,16,24],107,48],
  steel:[0x5b6874,[47,50,58],90,89],
  cap:[0xb9c7ce,[62,74,79],76,49],
  silver:[0xe3e8eb,[110,126,138],80,94],
  blue:[0x245168,[33,74,90],45,64],
  azure:[0x417893,[43,93,135],58,61],
  pool:[0x176084,[55,110,147],47,59],
  tint:[0x3f6878,[67,98,129],57,64],
  glass:[0x476671,[48,76,93],66,71],
  glass2:[0x588393,[78,127,143],58,76],
  mist:[0x7fa0a9,[130,164,174],64,70],
  fog:[0x80919b,[104,134,154],69,61],
  atrium:[0x356471,[107,170,193],63,60],
  link:[0x507f8d,[94,151,171],62,59],
  brass:[0xc9b392,[188,151,96],101,65],
  strip:[0xf3e4c6,[254,207,123],118,39],
  lit:[0xfff8e8,[255,246,214],123,25],
  wallwash:[0xeae8df,[164,153,131],141,24],
  lobby:[0x457784,[0,0,0],73,72],
  shop:[0x637a79,[118,139,129],79,57],
  floor:[0xb3afa5,[33,33,36],216,6],
  edge:[0x858581,[25,27,28],205,16],
  blind:[0x365160,[19,32,40],86,58],
  under:[0xababa4,[100,98,93],142,36],
  coach:[0x477fa1,[69,139,176],106,63],
  local:[0x3c8b82,[48,135,127],106,63],
  tactile:[0xdbc582,[105,85,45],185,12],
  rim:[0xecebe0,[96,104,111],118,91],
  // Preserve the existing lettering and the north windows from the JS shell.
  upper:[0x805549,[235,179,107],142,32],
  letters:[0x54636a,[169,114,70],142,32],
  legacy:[0x436776,[53,83,100],77,66],
};
const clamp=x=>Math.min(1,Math.max(0,x)),glow=x=>Math.exp(-x*x),W=256,H=128;
const fade=['blue','azure','pool','tint','glass','glass2','mist','fog','atrium','link','upper','legacy','shop'];
// Independent paving strips prevent interpolating the spill of two
// neighbouring doors into a false continuous band between them.
const runs={west:[96,170,-85,-25],east:[171,218,20,60],depart:[219,236,-24,3],arrive:[237,255,-5,25]};
function atlas(names,gates){
  const metal=new PNG({width:W,height:1}), light=new PNG({width:W,height:H});
  for(let x=0;x<W;x++){
    const name=x<48?names[x-1]:x<96?'lobby':'floor';
    const [,rgb,r,m]=paint[name]||[0,[12,14,19],172,22];
    metal.data.set([255,r,m,255],4*x);
    for(let y=0;y<H;y++){
      const h=y/(H-1);
      let col=rgb;
      if(x>=96){
        // UVs on the pavement are measured from the nearest bank of doors.
        const wall=Object.keys(runs).find(k=>x<=runs[k][1]);
        const [i,j,a,b]=runs[wall],t=a+(x-i)*(b-a)/(j-i);
        const u=Math.min(...gates.filter(g=>g.wall===wall).map(g=>Math.abs(g.t-t)));
        const beam=glow(u/3.2)*glow(h/.34),line=glow(u/1.2)*glow(h/.65);
        const shade=glow(h/.18);
        col=[21+108*beam+13*line+18*shade,22+93*beam+9*line+20*shade,24+58*beam+20*shade];
      }else if(x>=48){
        const u=(x-48)/47, mid=glow((u-.5)/.39);
        const ceiling=glow((h-.83)/.023)+.47*glow((h-.62)/.014);
        const shine=glow((u+h*.3-.27)/.057)+glow((u+h*.3-.89)/.074);
        col=[110+139*mid,159+59*mid,188-28*mid].map((v,i)=>
          Math.min(255,v*(.28+.63*h+.35*ceiling)+[9,21,33][i]*shine));
      }else if(fade.includes(name))col=rgb.map(v=>v*(.26+.8*h));
      light.data.set([...col.map(Math.round),255],(x+y*W)*4);
    }
  }
  return [metal,light];
}

export function finish(doc,gates){
  const root=doc.getRoot(),[node]=root.listNodes(),[p]=node.getMesh().listPrimitives();
  const pos=p.getAttribute('POSITION'),color=p.getAttribute('COLOR_0'),step=node.getScale()[0];
  const key=c=>c.map(x=>Math.round(x*255)).join();
  const names=Object.keys(paint),labels=new Map(names.map(n=>[key(hexToLinear(paint[n][0])),n]));
  if(labels.size!==names.length||names.length>=48)throw Error('Terminal paint overlap');
  const [metal,light]=atlas(names,gates),uv=new Uint16Array(pos.getCount()*2);
  for(let j=0;j<pos.getCount();j++){
    const [x,y,z]=pos.getElement(j,[]).map(v=>v*step);
    const rgb=color.getElement(j,[]),name=labels.get(key(rgb));
    let a=names.indexOf(name)+1,h=.5;
    if(name==='lobby'||name==='floor'){
      // The central western approach is shared by three doors. Its
      // vertices fall on separate threshold and reveal lines per bay.
      const dist=g=>(x-g.x)**2+(z-g.z)**2;
      const g=gates.reduce((p,q)=>dist(p)<dist(q)?p:q);
      const along=(x-g.x)*g.m-(z-g.z)*g.n;
      if(name==='lobby'){
        if(Math.abs(along)>g.width/2+.1)throw Error('Terminal door outside portal');
        a=48+47*clamp(.5+along/g.width);
        h=clamp((y-g.h)/3.52);
        color.setElement(j,rgb.map(v=>v*(.62+.87*h)));
      }else{
        const [i,j,left,right]=runs[g.wall];
        a=i+(j-i)*clamp((g.t+along-left)/(right-left));
        h=((x-g.x)*g.n+(z-g.z)*g.m)/8;
      }
    }else if(fade.includes(name)){
      h=.61+.27*Math.cos(x*.53+z*.27+y*.48);
      if(name==='link')h=.58+.36*clamp((y-7)/3);
      if(name==='shop')h=.64+.3*Math.cos(x*.64+z*.46);
      color.setElement(j,rgb.map(v=>clamp(v*(.65+.6*clamp(y/19)))));
    }
    uv[j*2]=Math.round(65535*(a+.5)/W);
    uv[j*2+1]=Math.round(65535*(.5+clamp(h)*(H-1))/H);
  }
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setNormalized(true).setArray(uv).setBuffer(root.listBuffers()[0]));
  const texture=(name,png)=>doc.createTexture(name).setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(png)));
  const mat=p.getMaterial().setExtras({receiveShadow:true}).setMetallicFactor(1).setRoughnessFactor(1)
    .setMetallicRoughnessTexture(texture('Terminal panels and glass',metal))
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(texture('Terminal concourses',light));
  for(const info of [mat.getMetallicRoughnessTextureInfo(),mat.getEmissiveTextureInfo()])
    info.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}
