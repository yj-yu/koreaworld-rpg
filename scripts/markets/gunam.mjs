import { page } from './busan-paint.mjs';
const { tile, rect, path, gradient, random, pick, save } = page('gunam');

// The two store windows have very different sight lines. At the tea house
// the street is reflected across both floors. At the fish cake shop the
// counters and lights behind the glass are visible from the plaza.
tile('tea-glass',0,0,496,606,(w,h)=>{
  rect(0,0,w,h,gradient('tea',['#171923','#383c41','#16171a','#101012']));
  for(let i=0;i<15;i++) rect(0,18+i*36,w,9,'black',.24);
  for(let i=0;i<10;i++) rect(i*46,0,5,h,'#929698',.13);
  for(let i=0;i<90;i++) rect(15+random()*445,478+random()*64,12,23,pick(['#415047','#21291c','#5a584e']),.51);
  path('M299 0H496V332L403 384L371 381L296 418Z',gradient('sky',['#4873a8','#b8cee2','#eef3f5']),.86);
  for(let i=0;i<220;i++)rect(309+random()*185,220+random()*70,random()*45,random()*13,'#fff',random()*.24);
  path('M0 0H294V360L0 293Z','#53657b',.14);
  path('M0 603L156 557H370L496 585V606Z','#b8ac97',.7);
  for(const level of [0,336]){
    for(let i=0;i<6;i++) for(const a of [-1,0,1]){
      const x=246+a*(148-i*14),y=level+54+i*33;
      path('M'+x+' '+y+'h3l'+(-a*7)+' 22h-3Z','#ffedce');
    }
  }
});
tile('fish-glass',496,0,528,606,(w,h)=>{
  rect(0,0,w,h,gradient('blue',['#0076a3','#06405d','#102330','#096a7d','#655541','#151f25']));
  for(let i=0;i<17;i++)rect(31*i,0,7,h,'#020811',.21);
  for(const y of [102,339,398]) {
    rect(0,y,w,9,'#0b1923');
    for(let i=0;i<13;i++){
      rect(12+i*40,y+12,17,8,'#ffc662',.48);
      rect(15+i*40,y+14,11,4,'#fff1b4');
    }
  }
  for(let j=0;j<4;j++){
    rect(0,456+j*32,w,5,'#d6c6ac');
    for(let i=0;i<45;i++)rect(i*12,461+j*32+random()*6,10,18,pick(['#ceb570','#986235','#572519','#e5d9bf','#423b32']));
  }
  for(let i=0;i<5;i++)path('M'+i*123+' 0h71l-103 600h-36Z','#bdeaff',.12);
});
tile('sea-band',0,606,1024,151,(w,h)=>{
  rect(0,0,w,h,'#a4edfa');
  for(const [y,c] of [[32,'#fff'],[39,'#47c5e6'],[83,'#069cce'],[114,'#0977ab']])
    path('M0 '+y+'q64 -36 128 0'+ 't128 0'.repeat(7)+'v160H0Z',c);
});
tile('fish-board',0,757,1024,203,(w,h)=>{
  rect(0,0,w,h,gradient('dark',['#371f1b','#171016']));
  for(let i=0;i<4;i++){
    const x=i*256;
    rect(x+14,19,103,165,'#a57a43');
    rect(x+18,23,95,157,'#412725');
    for(let j=0;j<4;j++)rect(x+23+j*21,37,16,127,pick(['#b96f31','#f6c16c','#aa4e29']));
    path('M'+(x+133)+' 108h112q-5 63-56 63t-56 -63','#ebe8d9');
    for(let j=0;j<35;j++)rect(x+143+random()*82,68+random()*37,15,12,pick(['#d39d56','#f1c27a','#6d923b','#986f34']));
  }
});
await save();
