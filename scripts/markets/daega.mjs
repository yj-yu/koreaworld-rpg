import { page } from './busan-paint.mjs';
const { random, pick, rect, path, gradient, tile, save } = page('daega');

// Brush silhouettes on the painted sign. Leave the bottom strip to the
// game's letter boards, including its blue and red menu captions.
tile('daega-board',0,0,1024,260,(w,h)=>{
  rect(0,0,w,h,gradient('ivory',['#b29773','#ebd5a1','#efdaaa','#e4c994','#d1bc91']));
  for (let i=0;i<110;i++) rect(random()*w,0,1,random()*h,'#624c2d',.055);
  const black='#191922', red='#a71821';
  path('M45 68 Q57 61 92 65 L153 60 Q175 68 152 78 L100 86 L99 153 Q126 151 161 133 L161 40 Q125 23 169 23 Q198 22 196 40 L194 104 L219 103 L219 32 Q189 16 214 15 Q260 11 260 33 L258 211 Q251 259 227 231 Q218 215 219 190 L219 123 L196 126 L195 209 Q185 235 171 216 Q161 205 161 163 Q92 200 69 174 Q61 166 61 84 Z',black);
  path('M293 71 Q285 54 313 61 Q365 57 407 49 Q435 55 429 77 Q416 157 290 208 Q272 207 291 192 Q368 135 380 78 L321 91 Q311 92 293 71 M440 28 Q422 17 451 15 Q501 15 494 38 L492 106 L531 104 Q555 118 529 126 L492 127 L491 208 Q482 270 458 228 Q451 209 452 180 L453 42 Z',black);
  path('M561 56 Q569 41 601 50 L686 44 Q706 49 699 72 L718 70 L718 33 Q690 21 709 15 Q758 9 759 32 L758 158 Q749 188 725 165 L719 131 L696 133 Q689 157 667 145 L614 147 Q579 170 574 138 L575 73 Z M613 69 L613 124 L658 121 L659 66 Z M699 89 L698 112 L719 111 L719 89 Z M615 164 Q650 151 665 171 L665 209 L767 207 Q790 218 769 231 L658 234 Q627 234 627 206 L628 178 Z',red);
  path('M884 15 C955 0 992 87 920 113 L919 131 L1006 124 Q1033 138 1002 148 L825 158 Q779 159 784 137 L876 133 L876 115 C795 94 823 24 884 15 M885 36 C849 48 872 105 899 95 C932 82 918 32 885 36 M817 177 L960 167 Q980 174 972 194 L966 235 Q946 259 931 231 L931 193 L838 201 Q813 194 817 177',red);
});
tile('daega-glass',0,260,1024,420,(w,h)=>{
  rect(0,0,w,h,gradient('glass',['#292728','#504f43','#beb695','#776e5a','#454540','#797369']));
  for (const x of [44,318,686,830]) rect(x,24,142,6,'#fffee6');
  for(let x=5;x<w;x+=23){
    const y=209+random()*42;
    rect(x,y,19,290-y,pick(['#503e31','#735538','#403c29','#b97f45','#756842']));
    rect(x,y,18,3,'#ede5b5',.6);
  }
  rect(294,122,130,78,'#d8c897');
  for (const x of [530,622]) {
    rect(x,98,87,108,'#f3e6c4',.88);
    for(let y=114;y<193;y+=8) rect(x+8,y,random()*35+28,2,'#5b4334',.67);
  }
  // Reflected sky, opposing roofline and silhouettes of trees.
  path('M0 44L250 0H320L40 410H0Z M440 0H572L400 345H380Z M725 0H998V119L852 220Z','#d3e3ec',.15);
  for(let i=0;i<570;i++){
    const x=random()*360, y=random()*(160-x*.3);
    rect(x,y,6+random()*22,random()*14,pick(['#e6f1ff','#445656','#223333','#f6ecda']),random()*.45);
  }
  rect(0,291,w,9,'#312e26');
  for(let x=0;x<w;x+=17) rect(x,308,12,71,'#a5b3ac',.16);
});
tile('daega-tile',0,680,512,280,(w,h)=>{
  rect(0,0,w,h,'#c9a89b');
  for(let y=0;y<h;y+=20) for(let x=0;x<w;x+=23){
    rect(x,y,22,19,pick(['#965e55','#aa7169','#975e57','#8f5c57','#ae7668']));
    rect(x,y,22,1,'#eed7be',.37);
    rect(x+21,y,1,18,'#503b35',.5);
  }
});
tile('daega-window',512,680,512,280,(w,h)=>{
  rect(0,0,w,h,gradient('blind',['#242325','#666767','#4e5050','#34393b']));
  for(let y=16;y<h;y+=21) rect(0,y,w,4,'#c2bdb0',.21);
  path('M22 268L130 9H488L471 140L372 107L234 242Z','#adbfcb',.32);
  for(let i=0;i<350;i++)rect(380+random()*134,random()*h,random()*28,random()*19,'#e4eff3',random()*.31);
});
await save();
