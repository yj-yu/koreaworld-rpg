import {source} from './north-kimchaek-kit.js';

export const white=[492,119,0,0],stand=[4,3,84,90],spray=[4,97,84,28];
export const slats=[370,4,67,26],side=[370,36,99,26],bushel=[370,68,72,41];
export const bark=[446,4,58,26],edging=[370,115,106,9];
export const sides=[-1,1];
const {cos,sin,PI}=Math;
export const stride=91;
function disc(g,c,x,y,r){
  g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill();
}
function line(g,c,x,y,u,v,w){
  g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
}
function apple(g,x,y,r,i){
  disc(g,i%3?'#a13524':'#cf7624',x,y,r);
  disc(g,i%3?'#de4d33':'#e8a32c',x-r*.18,y-r*.23,r*.733);
  disc(g,i%3?'#f3b088':'#ffe380',x-r*.34,y-r*.41,r*.382);
}
const tones=[['#39542a','#577331','#769144','#90a846'],
  ['#698336','#82a945','#9cbc58','#aece69'],
  ['#455b21','#586d2a','#76893c','#9a9e39']];

function foliage(g,x,y,w,rnd,stage,fruits){
  const palette=tones[stage];
  for(let j=0;j<24;j++){
    const a=j*2.397,l=rnd()*.871,u=x+w*cos(a)*l,v=y+.81*w*sin(a)*l;
    disc(g,palette[(j+Math.floor(rnd()*4))%4],u,v,w*(.082+.152*rnd()));
    if(j%6===2){
      if(stage===2&&j===2&&y<92&&Math.round(x+y)%4!==0)fruits.push([u,v,w*.12+.25,j+Math.round(x)]);
      if(stage===1)disc(g,j%8===2?'#fcbab9':'#fff9de',u,v,w*.174+.615);
    }
  }
}

// Match all four seasons down to the bare branch tips. The last
// row is a smaller leafy spray for the modelled foreground spurs.
function* tree(g,stage){
  const a=stride*stage,b=46+a,rand=source(6192345),rnd=source(77354);
  const points=[],fruits=[];
  line(g,'#725337',b,92,b-1,61,3.6);
  line(g,'#eae1c6',b,92,b,77,3.3);
  for(let j=0;j<9;j++){
    const d=j%2?1:-1,k=1-j/11;
    const x=b+d*(8.33+rand()*8.1)*k,y=62-j*4.233;
    line(g,'#5c4833',b-1,67,x,y,2.322-j*.121);
    const end=x+d*(6.71+rand()*7.11)*k,t=y-12-rand()*5;
    line(g,'#584839',x,y,end,t,1.437);
    for(let m=0;m<4;m++){
      const u=end+(m%2?1:-1)*(3.12+rand()*4.98);
      const v=t+(m<2?-1:1)*rand()*8.342;
      line(g,'#4b3927',end,t,u,v,1);
      points.push([u,v,6.21+rand()*3.867]);
    }
    points.push([x,y-1.14,9.295]);
  }
  yield;
  if(stage===3)return;
  for(let j=0;j<points.length;j++){
    const [x,y,r]=points[j];
    foliage(g,Math.max(a+12,Math.min(a+78,x)),Math.max(14,y),r,rnd,stage,fruits);
    if(j%10===9)yield;
  }
  line(g,'#625334',b-31,113,b+32,111,1.22);
  for(let j=0;j<13;j++){
    foliage(g,b+(j-6)*5.223,111+3.114*sin(j*2.46),7.342,rnd,stage,fruits);
  }
  for(const p of fruits)apple(g,...p);
  yield;
}
function crate(g,x,y,w){
  g.fillStyle='#eaba32';g.fillRect(x,y,w,26);
  const n=Math.floor(w/8);
  for(let i=0;i<n;i++){
    const u=x+1+i*(w-1)/n;
    for(let j=0;j<3;j++){
      const v=y+4+j*6.7;
      g.fillStyle=j?'#916023':'#714922';g.fillRect(u,v,5.412,4.347);
      g.fillStyle='#ffdc54';g.fillRect(u+4.851,v,1,5);
      g.fillRect(u,v-1,5.844,1);
    }
  }
  g.fillStyle='#674427';g.fillRect(x+w*.362,y+3,w*.276,5.632);
  g.fillStyle='#fce074';g.fillRect(x,y,w,2.326);
}
export function* paint(T){
  const a=document.createElement('canvas'),rnd=source(75121);
  a.width=512;a.height=128;
  const g=a.getContext('2d');
  for(let j=0;j<4;j++)yield* tree(g,j);
  crate(g,370,4,67);crate(g,370,36,99);
  g.fillStyle='#fbfaec';g.fillRect(475,35,35,28);
  g.fillStyle='#685e50';g.fillRect(487,39,12,5);
  for(let j=0;j<2;j++){
    for(let i=0;i<6;i++)g.fillRect(478+i*5,46+j*7,3,5);
  }
  g.fillStyle='#edb92a';g.fillRect(369,67,74,43);
  g.fillStyle='#583923';g.fillRect(371,69,70,39);
  for(let i=0;i<8;i++){
    for(let j=0;j<4;j++)apple(g,376+i*8.916+rnd(),74+j*9.2+rnd(),5.2,i*2+j);
    yield;
  }
  g.fillStyle='#a99370';g.fillRect(444,2,63,30);
  for(let i=0;i<60;i++){
    const x=446+rnd()*57;
    line(g,i%2?'#b89e78':'#785b41',x,13+rnd()*15,x+rnd()*7-4,3+rnd()*13,.834);
  }
  g.fillStyle='#8da148';g.fillRect(370,122,106,2);
  for(let i=0;i<124;i++){
    const x=370+rnd()*106;
    line(g,i%2?'#a3a154':'#636d38',x,124,x+rnd()*5-2,115+rnd()*7,1.251);
  }
  g.fillStyle='#fffaec';g.fillRect(444,65,68,42);
  for(let j=0;j<4;j++){
    for(let i=0;i<368;i++){
      g.fillStyle=i%2?'#3d362a22':'#81654438';
      g.fillRect(447+60*rnd(),66+rnd()*40,.381+rnd()*.976,.671+rnd()*.843);
    }
    yield;
  }
  g.fillStyle='#fff';g.fillRect(482,110,30,18);
  const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;
  return map;
}
