// Original illustrations based on the arrangement in Commons Bangudae3.jpg.
// Relative locations and numbers of animals are illustrative, not a tracing.
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { weld } from '@gltf-transform/functions';
import { addQuad, mulberry32 } from './heritage-park-kit.mjs';
import { stoneWash } from './stone-wash.mjs';
import { finishStone } from './stone-grain.mjs';

async function engravings() {
  const rand = mulberry32(285);
  const shapes = [];
  function mark(x,y,r,k,path,solid=false) {
    shapes.push(`<path transform="translate(${x} ${y}) rotate(${r}) scale(${k})"
      fill="${solid?'white':'none'}" stroke="white" stroke-linejoin="round" stroke-width="1.65" d="${path}"/>`);
  }
  const whale='M-16 -30 Q-15 -44 0 -45 Q16 -44 16 -29 L15 -9 L24 5 L14 1 Q12 19 3 33 L18 42 Q5 42 0 38 Q-8 43 -17 42 L-3 33 Q-12 17 -13 1 L-23 7 L-15 -10 Z';
  for(const [i,[x,y,r,k]] of [
    [106,113,8,.76],[161,86,-13,1.04],[216,111,11,1.4],[284,93,-20,.86],
    [142,195,14,.93],[204,228,-18,.8],[255,190,14,1.05],[313,217,24,1.21],
    [376,118,-17,.58],[389,210,5,.88],[104,294,-8,1.13],[168,292,22,.66],
    [255,310,9,.96],[356,290,-5,.83],[491,242,-14,.95],[531,195,10,.67]
  ].entries()) {
    mark(x,y,r,k,whale,i%3!==0);
    if(i%3===0)mark(x,y,r,k,'M0 -35 V30 M-11 -12 L0 -5 L11 -12 M-10 -3 L0 4 L10 -3 M-8 6 L0 13 L8 6');
  }
  const stag='M-26 -6 Q-7 -10 9 -5 L20 -23 L34 -22 L29 -18 L24 -18 L17 5 Q1 13 -21 6 Z M-22 4 L-26 22 M-16 4 L-11 23 M8 5 L7 22 M14 4 L19 21 M-26 -6 L-30 -13 M23 -21 L14 -34 L14 -42 M17 -30 L7 -33 M22 -21 L29 -37 L27 -42 M27 -32 L37 -37';
  const boar='M-25 4 Q-25 -15 -6 -14 L12 -9 L26 0 L32 0 L30 6 L15 7 L14 20 L10 19 L8 8 L-13 8 L-19 20 L-23 19 Z M-24 -6 L-33 -10 M10 -9 L7 -16 L15 -9';
  for(let i=0;i<28;i++){
    const x=525+(i%7)*63+rand()*45,y=58+Math.floor(i/7)*77+rand()*58+17*Math.sin(i*2.5);
    const k=.56+rand()*.57;
    mark(x,y,rand()*46-22,k,rand()>.35?stag:boar,i%4!==0);
  }
  for(const [x,y,r] of [[65,235,79],[311,165,-23],[444,353,10],[686,369,-8]]){
    mark(x,y,r,1,'M-51 -12 Q-31 11 51 -10 L36 7 Q-4 16 -39 6 Z',true);
    for(let i=-34;i<=34;i+=8){
      const a=r*Math.PI/180;
      mark(x+i*Math.cos(a),y+i*Math.sin(a),r,1,'M0 0 V-19 M-3 -18 L3 -18 M-4 -12 L5 -9 L9 18');
    }
  }
  mark(328,154,0,1,'M0 0 L-69 23 L-58 15 M-69 23 L-55 24');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512" viewBox="0 0 1024 420" preserveAspectRatio="none">'+shapes.join('')+'</svg>';
  const cut=await sharp(Buffer.from(svg)).ensureAlpha().extractChannel(3).blur(.45).raw().toBuffer();
  const pixels=Buffer.alloc(1024*512*3);
  const field=Float32Array.from({length:65536},()=>rand()-.5);
  function noise(x,y){
    const u=Math.floor(x),v=Math.floor(y),a=x-u,d=y-v;
    const n=(i,j)=>field[(i&255)+((j&255)<<8)];
    return (1-d)*((1-a)*n(u,v)+a*n(u+1,v))+d*((1-a)*n(u,v+1)+a*n(u+1,v+1));
  }
  for(let y=0;y<512;y++)for(let x=0;x<1024;x++){
    const i=x+y*1024;
    const v=y+x*.09+13*noise(x/63,y/23);
    const vein=noise(x/72,v/4)+noise(x/71,v/36);
    const crack=Math.min(...[287,429,655,824].map((u,j)=>Math.abs(x-u-(j*.09-.05)*y-18*noise(y/64,j)-5*noise(y/9,j))));
    const erosion=noise(x/150,v/103);
    const shade=155+39*erosion+33*vein+32*(rand()-.5)+24*noise(x/4,v/4)
      -cut[i]/255*(69+27*noise(x/7,y/7))+(cut[i-1025]||0)*.063
      -(crack<2?59:crack<5?-21:0)-41*(y/512)**6;
    [shade+8,shade-3,shade-17+erosion*26].forEach((c,k)=>pixels[3*i+k]=Math.max(0,Math.min(255,c)));
  }
  return sharp(pixels,{raw:{width:1024,height:512,channels:3}}).jpeg({quality:92}).toBuffer();
}

export function riverCliff(b) {
  const uv=[];
  const {sin,cos}=Math;
  // Local -Z faces the viewing deck. Fractures extend through the rock outline.
  function rock(i,j){
    const u=i/64,v=j/26;
    const x=5-10*u+.17*sin(6*v+u)*Math.abs(2*u-1)**8;
    const y=1.77+4*v+(.058*sin(i*.54)+.14*cos(i*.15)+.033*sin(i*2.34))*(v**6+(1-v)**6);
    const recess=.47*Math.exp(-((i-24)**2/32+j*j/24));
    return [x,y,4.26+.048*sin(i*.66+j*.21)+.026*cos(j*2+i*.41)+recess+.16*Math.abs(2*u-1)**6];
  }
  for(let i=0;i<64;i++){
    for(let j=0;j<26;j++){
      const points=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];
      addQuad(b,...points.map(p=>rock(...p)),0xffffff,1);
      for(const [x,y] of points)uv.push(x/64,1-y/26);
    }
    const top=k=>[5-10*k/64,6.15+.31*sin(k*.14),7.5];
    const low=k=>[5-10*k/64,.65,4.09];
    addQuad(b,rock(i,26),rock(i+1,26),top(i+1),top(i),0x77675b);
    addQuad(b,low(i),low(i+1),rock(i+1,0),rock(i,0),0x675545);
    if(i===0||i===63){
      const k=i===0?0:64;
      addQuad(b,rock(k,0),rock(k,26),top(k),[top(k)[0],.65,7.5],0x66564e);
    }
  }
  // Connected beds fold back toward the river at either end of the panel.
  const layers=[0x6d615b,0x786b62,0x817368,0x716560,0x76695e];
  function bed(i,j){
    const x=(i-24)*.75;
    const wing=Math.max(0,Math.min(1,(Math.abs(x)-4.9)*1.25));
    const y=j*.65-.54*(1-j/13)+.18*sin(i*.7+j*.63)+.07*cos(3*i)+.32*sin(i*.36)
      -Math.max(0,Math.abs(x)-11)*.42;
    const z=5.57-wing*.82+.35*sin(i*.58)+.16*cos(j*2.5)+.22*sin(i*3-j)
      +Math.max(0,j-7)*.37;
    return [x,y,z];
  }
  function ridge(i){
    return [(i-24)*.75,8.48+.34*sin(i*.42)-Math.max(0,Math.abs(i-24)-12)*.27,12+.43*cos(i)];
  }
  for(let i=0;i<48;i++){
    const edge=k=>[ridge(k)[0],-.15,15.52];
    for(let j=0;j<13;j++){
      const a=bed(i,j),d=bed(i+1,j),e=bed(i+1,j+1),f=bed(i,j+1);
      if(Math.max(a[1],d[1],e[1],f[1])>0){
        addQuad(b,d,a,f,e,layers[(5+j+Math.floor(i/7+sin(i*.32+j*.81)*1.65))%5]);
      }
    }
    addQuad(b,bed(i+1,13),bed(i,13),ridge(i),ridge(i+1),0x615d48);
    addQuad(b,ridge(i+1),ridge(i),edge(i),edge(i+1),0x504c3c);
    if(i===0||i===47){
      const k=i===0?0:48;
      for(let j=0;j<13;j++)b.pushTri(0,bed(k,j),bed(k,j+1),edge(k),layers[j%5]);
      b.pushTri(0,bed(k,13),ridge(k),edge(k),0x645951);
    }
  }
  return uv;
}

export async function shadeCliff(path,uv) {
  const io=new NodeIO(),doc=await io.read(path);
  stoneWash(doc,10,25,[.22,.158,.096]);
  finishStone(doc);
  const [body,face,lights]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
  const tex=doc.createTexture('Bangudae whales and land animals').setImage(await engravings()).setMimeType('image/jpeg');
  face.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setBuffer(doc.getRoot().listBuffers()[0]).setArray(new Float32Array(uv)));
  face.getMaterial().setName('Bangudae shale').setMetallicFactor(.015).setRoughnessFactor(.91)
    .setBaseColorTexture(tex).setEmissiveTexture(tex).setEmissiveFactor([.205,.162,.11]).setExtras({receiveShadow:true});
  lights.getMaterial().setEmissiveFactor([.43,.27,.13]);
  for(const p of [body,face,lights]){
    const c=p.getAttribute('COLOR_0');
    c.setArray(Uint8Array.from(c.getArray(),v=>Math.round(255*v))).setNormalized(true);
  }
  await doc.transform(weld());
  await io.write(path,doc);
}
