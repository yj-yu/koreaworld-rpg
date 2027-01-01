import { apron, wheel, scuffs } from './north-grain-dirt.js';
// A 512 by 512 sheet shared by mats, implements and stacked sacks.
// Draw the grain at its real scale. Individual cobs and the edge of
// each spread are still modelled, including the gaps between husks.
export const grain=[5,6,246,122],mat=[262,6,244,122];
export const straw=[5,140,246,112],bag=[262,140,121,112],tarp=[395,140,110,112];
export const oak=[5,265,122,110],cob=[139,265,102,110],reed=[252,265,116,110];
export const string=[381,266,48,49],enamel=[438,266,45,49],bed=[381,325,102,50];
export const blank=[501,358,0,0];

export function yardPaint(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=512;
  const c=canvas.getContext('2d');
  let s=613;
  const rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)>>>8)/16777216;
  function tile([x,y,w,h],color,painter){
    c.save();c.translate(x,y);
    c.beginPath();c.rect(-3,-3,w+6,h+6);c.clip();
    fill(color,-3,-3,w+6,h+6);
    painter(w,h);
    c.restore();
  }
  function fill(color,x,y,w,h){
    c.fillStyle=color;c.fillRect(x,y,w,h);
  }
  function line(color,width,x,y,u,v){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  fill('#fff',0,0,512,512);
  tile(grain,'#ae5d1d',(w,h)=>{
    for(let y=-5;y<h+4;y+=1.4)for(let x=-5;x<w+4;x+=1.62){
      const u=x+rand()*1.7,v=y+rand()*1.6;
      const tone=rand();
      fill(tone<.2?'#ed9228':tone<.49?'#f5ae31':tone<.78?'#ffd459':'#ffeb98',u,v,1.8+rand(),1.1+rand());
    }
    for(let j=0;j<10;j++){
      const x=w*rand(),y=h*rand();
      for(let k=0;k<5;k++)line('#86512747',.89,x+k*4,y,x+37+k*4,y+14);
    }
  });
  tile(mat,'#d9b578',(w,h)=>{
    for(let x=-3;x<w+3;x++)line(rand()<.5?'#9b6a384b':'#fff1ac96',1,x,0,x+.8,h);
    for(let y=-2;y<h+3;y+=6){
      line('#724c2daa',1,0,y,w,y);
      for(let x=0;x<w;x+=5)fill('#fbde87a6',x,y,2,1.8);
    }
    for(const x of [3,6,w*.48,w*.495,w-6,w-3])line('#804326',1,x,0,x,h);
  });
  tile(straw,'#a46a2d',(w,h)=>{
    for(let i=0;i<830;i++){
      const x=rand()*w,y=rand()*h;
      const tint=rand(),col=tint<.2?'#693f1a':tint<.48?'#c68a42':tint<.8?'#e3b462':'#f7df9a';
      line(col,.35+rand()*1.36,x,y-52,x+rand()*15-7,y+25);
    }
    for(let i=0;i<98;i++){
      const x=rand()*w,y=rand()*h;
      line('#ffe798',1.35,x,y,x+1,y+6);fill('#633d15',x,y,1.8,1);
    }
  });
  tile(bag,'#d7c49f',(w,h)=>{
    for(let i=0;i<130;i+=2){
      line('#fff6d25c',.85,i,0,i,h);line('#94673442',.95,0,i,w,i);
    }
    for(const x of [15,22,96,103])fill('#3a7378ad',x,0,x===22||x===96?2:5,h);
    for(const y of [5,h-6]){
      line('#835c3a',1,0,y,w,y+1);
      for(let x=1;x<w;x+=5)line('#fff4d4',1.4,x,y-2,x+3,y+2);
    }
  });
  tile(tarp,'#5f8d96',(w,h)=>{
    for(let x=-4;x<w+5;x+=3)line(rand()<.3?'#46636e91':'#87adb6b3',1.2,x+13,0,x,h);
    for(let i=0;i<32;i++){
      const x=rand()*w,y=rand()*h;
      line('#46657291',1.2,x,y,x+23,y+11);line('#abcacb',1,x,y-1,x+23,y+10);
    }
    for(const x of [4,w-5]){
      line('#264450',2,x,0,x,h);
      for(let y=4;y<h;y+=26){fill('#b8b0a2',x-2,y-2,5,5);fill('#273944',x-1,y-1,3,3);}
    }
  });
  tile(oak,'#9f7449',(w,h)=>{
    for(let i=0;i<260;i++){
      const x=rand()*w,y=rand()*h;
      line(rand()>.5?'#6d401761':'#e7b78084',.3+rand(),x-44,y,x+29,y+rand()*6);
    }
    for(const x of [4,w-6])for(const y of [7,h-9])fill('#604531',x,y,2,3);
  });
  tile(cob,'#9e5612',(w,h)=>{
    for(let y=-6;y<h+4;y+=5)for(let x=-5;x<w+7;x+=11){
      const a=x+rand()*2,b=y+rand();
      fill(rand()<.41?'#f99514':'#ffbd26',a,b,10,4.8);fill('#ffe285',a+1,b,7,1.8);
    }
  });
  tile(reed,'#7b4824',(w,h)=>{
    for(let i=-1;i<22;i++)for(let j=-1;j<24;j++){
      const x=6*i,y=j*5;
      if((i+j)&1)fill('#d89d58',x,y-2,5,9);
      else fill('#e9c47a',x-2,y,9,4);
    }
  });
  tile(string,'#674222',(w,h)=>{
    for(let x=-27;x<w+5;x+=6)line('#d7b375',3,x,0,x+28,h);
  });
  tile(bed,'#4d3926',(w,h)=>{
    for(let y=0;y<h;y+=6)for(let x=0;x<w;x+=6){
      fill('#22190e',x,y,5,4);
      line(rand()<.56?'#c1d96e':'#7aa743',1.7,x+2,y+2,x+rand()*6,y+rand()*4);
    }
  });
  tile(enamel,'#90bcc5',(w,h)=>{
    for(let x=-3;x<w+3;x++){
      const v=.08+.18*(1+Math.cos((x+2)*.17));
      fill('rgba(250,252,236,'+v+')',x,0,1,h);
    }
    for(let i=0;i<32;i++){
      const x=rand()*w,y=i<19?h-3*rand():rand()*h;
      fill('#506664',x,y,1+rand(),1.1);
      fill('#d2ded0',x-.7,y+.75,1.5,.69);
    }
    line('#406e77',1.3,0,h-2,w,h-2);
  });
  scuffs(c,apron,rand,false);
  scuffs(c,wheel,rand,true);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
