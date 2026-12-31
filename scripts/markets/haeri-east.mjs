import { page } from './busan-paint.mjs';

// Original paint for the street across from Deep Flow. The display shelves
// and reflected sky are illustrative. No external pixels are packed.
const {tile,rect,path,gradient,pick,random,save}=page('haeri-east');
tile('sand-brick',0,0,512,320,()=>{
  rect(0,0,512,320,'#623f37');
  for(let r=0;r<25;r++) for(let i=-1;i<16;i++){
    const x=i*32+r%2*16,y=r*13;
    rect(x,y,30.7,11.6,pick(['#bc684b','#bb6344','#ba603f','#c57157','#a95238']));
    rect(x,y,30,1,'#faa376',.55);
    for(let j=0;j<9;j++)rect(x+random()*26,y+random()*10,3,1,'#824431',.3);
  }
});
tile('taiga-stone',512,0,512,320,()=>{
  rect(0,0,512,320,'#dedbd9');
  for(let i=0;i<18000;i++)rect(random()*512,random()*320,1.7,2,pick(['#838893','#fafafa','#7c6a5f']),.43);
  for(let x=0;x<512;x+=103)rect(x,0,1,320,'#b3b0af');
  for(let y=0;y<320;y+=80)rect(0,y,512,1,'#a8a4a0');
});
function opening(name,x,y,w,h,draw) {
  tile(name,x,y,w,h,()=>{
    rect(0,0,w,h,gradient(name,['#221916','#814422','#281f1d','#a37e5a']));
    for(let i=0;i<8;i++){
      rect(i*w/8,0,3,h,'#131117',.32);
      rect(13+i*w/8,16,9,3,'#fff1c1');
    }
    draw(w,h);
    rect(0,0,w,h,gradient(name+'reflection',['#63719a','#e2ebfa','#8e7b71']),.16);
    for(let i=0;i<7;i++) {
      rect(i*w/7,h*.28,w/7-3,h*.3,'#aa714a',.22);
      rect(i*w/7+7,h*.32,w/7-16,h*.18,'#20242f',.36);
    }
    path('M0 0H90L24 '+h+'H0Z','#f0f7ff',.12);
    rect(0,h-15,w,14,'#dad2ba',.36);
  });
}
opening('tempura',0,320,600,320,()=>{
  for(let i=0;i<52;i++)rect(247+i*7,0,2,89,'#2d170c',.7);
  rect(36,182,364,11,'#ffc863');
  rect(36,193,364,41,'#7f341d');
  for(let i=0;i<7;i++){
    const x=62+44*i;
    rect(x,217,27,33,'#442c20');
    rect(x+2,219,23,22,'#a34c27');
    rect(x+3,176,21,6,'#fff6e3');
    rect(x+5,154,9,21,'#dfcd94');
  }
  rect(401,134,185,73,'#f3dbb2');
  for(let i=0;i<12;i++)rect(405+i*15,141,8,14,'#33201c');
  for(let i=0;i<18;i++)rect(376+i*12,88-i*2,14,2,'#231e22');
});
opening('sand-window',600,320,424,320,()=>{
  rect(34,27,267,8,'#ffd579');
  for(let i=0;i<3;i++){
    rect(118,95+i*38,230,6,'#4f2511');
    for(let j=0;j<9;j++)rect(120+j*25,75+i*38,20,18,pick(['#fffbe7','#ce6a18','#6c3018']));
  }
  rect(112,181,255,75,'#9b5a36');
  for(let j=0;j<21;j++)rect(116+j*12,182,3,74,'#602916');
});
opening('deep-display',0,640,512,320,()=>{
  for(let j=0;j<3;j++){
    rect(13,88+j*52,472,6,'#bc8952');
    for(let i=0;i<21;i++){
      const a=18+i*22,b=68+j*52;
      rect(a,b,16,20,pick(['#502518','#d19c62','#e7dbc7']));
      rect(a+2,b+4,12,7,'#f5eee4');
    }
  }
  for(let i=0;i<6;i++){
    rect(12+i*83,151,71,83,pick(['#bf4733','#f1cc98','#95745a']));
    rect(17+i*83,159,54,7,'#fff9ec');
    rect(22+i*83,178,47,33,'#573123');
  }
  rect(0,236,512,19,'#6c391a');
});
opening('pony-window',512,640,512,320,()=>{
  for(let i=0;i<2;i++){
    rect(12+i*253,14,234,290,'#54341a');
    rect(26+i*253,29,204,256,'#21251f');
  }
  for(let i=0;i<90;i++)rect(310+random()*110,24+random()*140,14,8,pick(['#375638','#4e7531','#d1d590']));
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
    const x=59+j*36,y=158+i*42;
    rect(x,y,32,39,'#f3e6d4');
    rect(x+3,y+3,26,27,pick(['#645253','#414b69','#828d60']));
  }
});
await save();
