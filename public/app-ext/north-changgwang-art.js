// All swatches, including the glazed tesserae and the metal flower
// frieze, are painted in memory. No photograph is shipped.
import {source} from './north-kimchaek-kit.js';

export const blank=[509,109,0,0],tiles=[3,3,72,72],granite=[81,3,68,37];
export const walk=[81,46,68,64],stone=[3,81,72,42],glint=[155,3,47,75];
export const paper=[155,84,47,39],flowers=[208,3,126,20],fan=[208,29,45,45];
export const twig=[259,29,75,82],slats=[208,80,45,28];
export const menu=[340,3,111,24],blade=[457,3,17,96],notice=[340,33,63,48];
export const snack=[340,87,102,24],rail=[409,33,42,48],fade=[480,3,26,89];

function mosaic(g,r){
  g.fillStyle='#39574d';g.fillRect(1,1,76,76);
  for(let i=2;i<=75;i+=3)for(let j=2;j<=75;j+=3){
    g.fillStyle=['#507967','#678d75','#759981','#7da98a','#4a705b',
      '#3a6c5a','#719375','#507560','#417464'][Math.floor(9*r())];
    g.fillRect(i,j,2.78,2.78);
    if(r()<.44){
      g.fillStyle=r()<.8?'#ebfff849':'#edfeefa1';
      g.fillRect(i+.34,j+.14,1.93,.64);
    }
  }
}
function grille(g){
  g.fillStyle='#cccabe';g.fillRect(206,27,49,49);
  for(let i=20;i>0;i-=3){
    g.fillStyle=i%2?'#676a68':'#535658';
    g.beginPath();g.arc(230,51,i,0,6.284);g.fill();
  }
  g.strokeStyle='#92948f';g.lineWidth=1.2;
  for(let i=3;i<22;i+=3){
    g.beginPath();g.arc(230,51,i,0,6.284);g.stroke();
  }
  g.fillStyle='#aeafa9';
  for(let i=0;i<4;i++){
    g.save();g.translate(230,51);g.rotate(.7854*i);
    g.fillRect(-.51,-20,1,40);g.restore();
  }
  for(let j=79;j<111;j+=3){
    g.fillStyle='#655f58';g.fillRect(206,j,49,1.4);
  }
  g.fillStyle='#736962';g.fillRect(407,31,46,52);
  g.fillStyle='#e7dfd6';
  for(let i=409;i<454;i+=6)g.fillRect(i,32,1,50);
  g.fillRect(408,54,45,2);
}

function carving(g){
  g.fillStyle='#a59887';g.fillRect(206,1,130,24);
  for(let i=0;i<6;i++){
    const x=218.5+i*21;
    for(let t=0;t<8;t++){
      g.save();g.translate(x,13);g.rotate(t*.785398);
      g.fillStyle=t<4?'#ece5d8':'#d9cdbb';g.beginPath();
      g.ellipse(5.5,0,4.4,1.94,0,0,6.29);g.fill();g.restore();
    }
    g.fillStyle='#f5e6c8';g.beginPath();g.arc(x,13,2.5,0,6.29);g.fill();
  }
}

function* shade(g,r){
  g.clearRect(257,27,79,86);
  for(let j=0;j<38;j++){
    const u=264+r()*66,v=34+r()*72;
    g.fillStyle=['#f7ffe9','#e8f2ec','#eae7d7','#c1bc97','#f2e3c1'][j%5];
    for(let i=0;i<16;i++){
      const t=r()*6.284,x=u+Math.cos(t)*(1+i*.28),y=v+Math.sin(t)*(1+i*.32);
      g.beginPath();g.ellipse(x,y,1+r()*1.67,1.789+r()*4.015,t,0,6.284);g.fill();
    }
    if(j%8===1)yield;
  }
  g.clearRect(478,1,30,93);
  for(let j=1;j<93;j++){
    const y=(j-47)/45;
    for(let i=479;i<508;i++){
      const x=(i-493)/14;
      g.fillStyle='rgba(255,255,255,'+Math.max(0,.349*(1-x*x-y*y))**1.13+')';
      g.fillRect(i,j,1,1);
    }
    if(j%18===0)yield;
  }
}

export function* paint(T){
  const a=document.createElement('canvas');a.width=512;a.height=128;
  const g=a.getContext('2d'),r=source(117803);
  g.fillStyle='#fff';g.fillRect(0,0,512,128);
  mosaic(g,r);yield;
  for(const [x,y,w,h] of [granite,walk,stone,paper]){
    g.fillStyle='#efede8';g.fillRect(x-2,y-2,w+4,h+4);
    for(let i=0;i<717;i++){
      g.fillStyle=i%2?'#ffffffc4':'#77746a42';
      g.fillRect(x+w*r(),y+h*r(),r()*1.6,.52+r()*.48);
    }
    yield;
  }
  g.fillStyle='#95938f';
  for(let j=46;j<=110;j+=16){
    g.fillRect(80,j,70,.76);
    for(let i=81+(j%32===14?0:17);i<=149;i+=34)g.fillRect(i,j,.715,16);
  }
  g.fillStyle='#fff';g.fillRect(153,1,51,79);
  const grad=g.createLinearGradient(155,3,170,78);
  grad.addColorStop(0,'#b2cbda');grad.addColorStop(.49,'#cbd4d7');
  grad.addColorStop(.51,'#676c68');grad.addColorStop(1,'#928a80');
  g.fillStyle=grad;g.fillRect(153,1,51,79);
  for(let j=23;j<72;j+=14){
    g.fillStyle='#e9e8de38';g.fillRect(154,j,50,3);
    for(let i=155;i<202;i+=14)g.fillRect(i,j-6,3,6);
  }
  grille(g);carving(g);yield;
  yield* shade(g,r);
  const text=(s,x,y,h,c,w)=>{
    g.fillStyle=c;g.font='bold '+h+'px sans-serif';g.textAlign='center';g.fillText(s,x,y,w);
  };
  g.fillStyle='#f3eada';g.fillRect(338,1,115,28);
  text('전골',363,22,19,'#37689a',41);text('불고기',417,22,19,'#bd4239',59);
  for(const [i,q]of [...'타조료리'].entries())text(q,465,22+i*23,17,'#b71921',16);
  g.fillStyle='#4b7867';
  for(const x of [341,402])g.fillRect(x,34,1,46);
  for(const y of [34,80])g.fillRect(341,y,62,1);
  text('차림표',371,47,11,'#852e28',59);
  for(let i=51;i<=75;i+=5){
    g.fillStyle=i%2?'#545346':'#954036';
    g.fillRect(346,i,18+r()*16,2);g.fillRect(389,i,8,2);
  }
  text('청량음료',391,107,20,'#24725c',98);
  const tex=new T.CanvasTexture(a);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
