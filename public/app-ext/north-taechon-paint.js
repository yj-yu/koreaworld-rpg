import {foliage} from './north-kowon-leaves.js';

// The rail pickets, district shops and crossing plates share a sheet.
// Lettering on the red boards is an interpretation at this scale.
export const cloth=[[6,94,44,30],[56,94,44,30]];
export const spray=[340,4,78,26],strip=[448,14,0,0];
export const rail=[5,4,138,24],pedestrian=[155,4,46,46],globe=[483,18,0,0];
export const board=[[213,4,54,115],[275,4,54,115]];
export const sign=Array.from({length:8},(_,i)=>[339+i%2*85,37+Math.floor(i/2)*23,79,19]);
export const flag=[5,34,98,53],petal=[116,67,70,55];

function patterns(p){
  // One spray per four pleats. Vary the leaf direction so that
  // neighbouring panels make a continuous flowering stem.
  for(const [i,[x,y,w,h]] of cloth.entries()){
    p.fillStyle=i?'#cba6d4':'#842923';p.fillRect(x-2,y-2,w+4,h+4);
    for(let j=0;j<3;j++){
      const a=x+[12,31,23][j],b=y+[16,11,23][j],size=[8,6,4][j];
      for(let q of [0,1]){
        const r=.6*q+j-.42;
        p.beginPath();p.moveTo(a,b);
        p.lineTo(a-7*Math.cos(r)-3*Math.sin(r),b-7*Math.sin(r)+3*Math.cos(r));
        p.lineTo(a-12*Math.cos(r),b-12*Math.sin(r));
        p.lineTo(a-7*Math.cos(r)+2*Math.sin(r),b-7*Math.sin(r)-2*Math.cos(r));
        p.fillStyle=q?(i?'#856f94':'#7b9066'):(i?'#584365':'#475b42');
        p.fill();
      }
      for(let n=0;n<5;n++){
        const t=n*1.25664+j-.5;
        p.beginPath();p.arc(a+size*.618*Math.cos(t),b+size*.618*Math.sin(t),size*.426,0,6.284);
        p.fillStyle=i?(n%2?'#862d8d':'#8d3b9d'):(n%2?'#f4da8c':'#ecd498');
        p.fill();
      }
      p.beginPath();p.arc(a,b,size*.352,0,6.284);
      p.fillStyle=i?'#ece0ed':'#c25f42';p.fill();
    }
  }
}

export function* paint(T){
  const c=document.createElement('canvas');c.width=512;c.height=128;
  const p=c.getContext('2d');
  function rect(x,y,w,h,t){p.fillStyle=t;p.fillRect(x,y,w,h);}
  const white='#fffbe8',red='#b92222',jade='#166466',blue='#255383';
  rect(0,0,512,128,'white');
  p.clearRect(0,0,148,31);
  for(let x=6;x<143;x+=8)rect(x,5,1.97,22,'#cadfcb');
  for(const y of [7,24])rect(4,y,140,2,'#e7eee2');
  rect(154,3,48,48,blue);
  p.beginPath();p.moveTo(178,6);p.lineTo(199,48);p.lineTo(157,48);
  p.fillStyle=white;p.fill();
  p.strokeStyle='#1b2732';p.lineWidth=2.5;p.lineJoin='round';
  p.beginPath();p.moveTo(171,41);p.lineTo(177,33);p.lineTo(183,41);
  p.moveTo(177,33);p.lineTo(179,25);p.moveTo(172,33);p.lineTo(179,25);p.lineTo(183,31);
  p.stroke();
  p.fillStyle='#1b2732';p.beginPath();p.arc(180,21,2.75,0,Math.PI*2);p.fill();
  for(let i=0;i<5;i++)rect(165+i*5.3,43,3.8,2.5,'#1b2732');
  p.textAlign='center';p.textBaseline='middle';
  function word(name,x,y,w,h,ink){
    p.fillStyle=ink;p.font='900 '+h+'px sans-serif';
    p.fillText(name,x,y,w);
  }
  for(const [i,[x,y,w,h]]of board.entries()){
    rect(x-2,y-2,w+4,h+4,red);
    rect(x+1,y+1,w-2,h-2,'#ffcc77');rect(x+2,y+2,w-4,h-4,red);
    const lines=i?['거리를','아름답게']:['자력','갱생'];
    for(let j=0;j<2;j++){
      const t=lines[j],step=Math.min(28,100/t.length);
      for(let a=0;a<t.length;a++)word(t[a],x+38-22*j,y+h*.51+step*(a-(t.length-1)/2),20,22,white);
    }
  }
  yield;
  const text=['식료품','일용잡화','리 발 관','피복상점','학용품','도서판매','자전거수리','남 새'];
  for(const [i,[x,y,w,h]]of sign.entries()){
    const color=[blue,jade,'#964636','#1c7273'][i%4];
    rect(x-1,y-1,w+2,h+2,color);
    rect(x+1,y+1,w-2,h-2,'#fff5d1');rect(x+2,y+2,w-4,h-4,color);
    word(text[i],x+w/2,y+h*.54,w-8,14,white);
  }
  rect(3,32,102,57,'#d51a18');rect(4,33,6,55,'#f2d897');
  for(let x=11;x<105;x+=2)rect(x,33,2,55,'rgba(92,15,7,'+(.107+.063*Math.sin(x*.26))+')');
  patterns(p);
  // Five-petal clusters with small golden stamens and open edges.
  p.clearRect(109,61,85,66);
  for(let i=0;i<42;i++){
    const a=i*2.39996,r=Math.sqrt(i/42);
    const x=151+29*r*Math.cos(a),y=94+22*r*Math.sin(a);
    for(let j=0;j<=5;j++){
      const t=j*1.256+i,f=j===5?0:2.834;
      p.beginPath();p.arc(x+f*Math.cos(t),y+f*Math.sin(t),f||1.35,0,Math.PI*2);
      p.fillStyle=f?['#ed65ac','#fe99c1','#c73481','#ffcee5'][i%4]:'#ffe99a';
      p.fill();
    }
  }
  // Reuse the park sprays on a half-height strip over the shop signs.
  p.save();
  p.translate(-90,-35.5);
  p.scale(1,.5);
  let index=37;
  yield* foliage(p,()=>((index=Math.imul(index,48271)>>>0)/4294967296));
  p.restore();
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// The shop boards and opal globes use three brightness levels after dark.
export function glow(material){
  const power={value:0};
  material.customProgramCacheKey=()=>'taechon-glass';
  material.onBeforeCompile=s=>{
    s.uniforms.kpTownLight=power;
    s.fragmentShader='uniform float kpTownLight;\n'+s.fragmentShader.replace(
      '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec2 at=vec2(vMapUv.x,1.-vMapUv.y)*vec2(512.,128.);
      float strength=abs(at.x-483.)<1.&&at.y<31.?1.26:
        abs(at.x-448.)<1.&&at.y<31.?.64:
        at.x>336.&&at.y>34.?.38:0.;
      totalEmissiveRadiance+=diffuseColor.rgb*strength*kpTownLight;`);
  };
  return h=>power.value=h>=18||h<6?1:0;
}
