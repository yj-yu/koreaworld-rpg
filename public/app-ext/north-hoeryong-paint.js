// Hoeryong. A single local sheet for the roof, walls, pavers and
// lettering. The arrow boards follow the street photograph.
import {windows} from './north-hoeryong-casements.js';
import {rosette,grove,river} from './north-hoeryong-ornament.js';
export const blank=[500,237,0,0],pavers=[4,4,96,144],grass=[107,116,92,32];
export const porcelain=[107,4,92,105],slate=[206,62,124,37];
export const lattice=[206,4,124,50],door=[206,106,124,42];
export const leaves=[337,4,91,143],guide=[436,4,72,87];
export const crossing=[437,99,48,48],shop=[4,156,133,37];
export const hills=[4,200,133,52],moon=[145,156,96,96];
export const menu=[249,156,76,96],pine=[332,156,86,96];
export const curtain=[425,156,59,94],tube=[494,167,9,9],warm=[494,192,9,9];

export function* paint(T){
  const sheet=document.createElement('canvas');
  sheet.width=512;sheet.height=320;
  const g=sheet.getContext('2d');
  let seed=7665;
  const dice=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function rect(color,x,y,w,h){
    g.fillStyle=color;g.fillRect(x,y,w,h);
  }
  function oval(color,x,y,r,t=r){
    g.beginPath();g.ellipse(x,y,r,t,0,0,Math.PI*2);g.fillStyle=color;g.fill();
  }
  function path(color,p){
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.fillStyle=color;g.fill();
  }
  function wash(x,y,w,h,...tones){
    const grad=g.createLinearGradient(x,y,x,y+h);
    tones.forEach((c,i)=>grad.addColorStop(i/(tones.length-1),c));
    rect(grad,x,y,w,h);
  }
  const tools={rect,oval,path,wash,dice};
  rect('#fff',0,0,512,320);
  // Sand in the joints, occasional replacement bricks and worn edges.
  rect('#c1b7ab',0,0,103,152);
  for(let j=0;j<36;j++){
    for(let i=0;i<16;i++){
      const x=4+6*i,y=4+4*j,n=239-dice()*26;
      rect('rgb('+n+','+(n+3)+','+(n+7)+')',x+.3,y+.2,5.62,3.42);
      rect('#ffffff68',x+.34,y+.14,5.37,.69);
      rect('#59444351',x+5.34,y+.29,.56,3.51);
      rect('#77756e41',x+dice()*5,y+dice()*3,.97,1);
    }
    if(j%10===0)yield;
  }
  rect('#c1bfb4',104,0,98,112);
  for(let i=0;i<10;i++)for(let j=0;j<16;j++){
    const x=107+9.2*i,y=4+6.56*j;
    rect(dice()<.19?'#ece9e6':'#fcf9f6',x+.3,y+.2,8.7,6.08);
  }
  rect('#969979',104,113,98,38);
  for(let i=0;i<311;i++){
    rect(i%2?'#ecebbb':'#37472b64',106+dice()*92,115+dice()*32,.73+dice()*2.4,1.83);
  }
  yield;
  rect('#234042',203,59,130,44);
  for(let i=0;i<20;i++){
    const x=206+6.2*i;
    wash(x+.35,61,5.2,39,'#477269','#94b2a3','#346661');
    rect('#c2d4c8',x+1,62,1.18,35.4);
    for(let y=63;y<=99;y+=8.6)rect('#173b3b7c',x+.35,y,5.36,.84);
    oval('#1c4045',x+3.1,97,2.76,1.84);
    oval('#c8d2bd',x+3.1,96.9,1.48,1.06);
  }
  yield;
  windows(tools);
  rosette(tools);
  river(tools);
  yield;
  g.beginPath();g.fillStyle='#fff';g.globalCompositeOperation='destination-out';
  g.fillRect(335,2,96,148);
  g.globalCompositeOperation='source-over';
  yield* grove(tools);
  g.textAlign='center';g.textBaseline='middle';
  function letters(line,size,x,y,step,color){
    g.font='900 '+size+'px "Noto Sans CJK KR", sans-serif';
    g.fillStyle=color;
    for(let j=0;j<line.length;j++)g.fillText(line[j],x+(j-(line.length-1)*.5)*step,y);
  }
  const blue='#17386b',cream='#fff6d8';
  rect(blue,433,1,78,93);
  for(const [i,line] of ['기초식품','백살구공장','고려약공장'].entries()){
    const y=4+i*29;
    rect(cream,435,y,74,27);
    rect(blue,437,y+1.7,73,23.7);
    letters(line,i?13:15,471.5,y+12.9,i?13.04:16,cream);
  }
  rect(blue,434,96,54,54);
  path(cream,[461,101,483,143,439,143]);
  for(let i=0;i<5;i++)rect('#272733',445+i*7,139,4,3);
  oval('#272733',463,116.6,2.45);
  path('#242634',[459,119,462,119,466,126,469,127,468,129,463,126,461,124,
    461,129,467,136,465,138,459,131,453,138,450,137,457,127,458,123,454,126,452,124]);
  yield;
  wash(1,153,139,43,'#642828','#963735','#742e26');
  for(const y of [157,190])rect('#ebc381',4,y,133,1.45);
  letters('국수집',28,71,173.6,38,'#fff2c0');
  rect('#63382d',246,153,82,102);
  rect('#ffeac2',251,158,72,92);
  letters('차림표',17,287,172,21,'#882d21');
  rect('#b56944',257,185,60,1.44);
  letters('랭면',19,287,199,31,'#202f42');
  letters('국수',19,287,229,31,'#202f42');
  wash(329,153,92,102,'#a46842','#efb587','#d28a59');
  for(let j=0;j<92;j++){
    const y=155+97*dice();
    oval(j%3?'#59241c36':'#fdf7bd52',331+dice()*89,y,4+dice()*14,.5+dice()*.65);
  }
  wash(422,153,65,102,'#394750','#657572','#34433c');
  for(let i=0;i<7;i++){
    const x=425+8.45*i;
    wash(x,156,7,96,'#d6d5ba','#a9bca9','#809b93');
    rect('#f0efdc',x+1,156,1,95);
  }
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function glow(T){
  const bytes=new Uint8Array(64*40*4);
  function patch(x,y,w,h,r,g,b){
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)
      bytes.set([r,g,b,255],4*(i+64*(39-j)));
  }
  patch(61,20,3,3,205,239,247);
  patch(61,23,3,3,254,191,117);
  patch(26,0,15,7,26,35,37);
  patch(26,13,15,6,37,41,31);
  patch(53,19,8,13,32,39,29);
  patch(0,33,15,5,7,7,4);
  patch(32,34,11,5,16,14,8);
  const t=new T.DataTexture(bytes,64,40);
  t.needsUpdate=true;
  return t;
}
