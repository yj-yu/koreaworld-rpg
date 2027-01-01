import { page } from './busan-paint.mjs';
const { random, pick, rect, path, gradient, tile, save } = page('bigmart');

const labels = ['#d3361f','#109145','#fdd968','#e9c6ab','#36618e','#ede3cd','#e1831e','#505928'];
// Perspective down the entrance aisle. Shelves recede towards a second
// cross-aisle, behind the real boxes and the movable fruit stand.
tile('mart-entry',0,0,640,480,(w,h)=>{
  rect(0,0,w,h,gradient('room',['#141110','#342920','#423830','#6b5d4f','#aaa18c']));
  for(let i=0;i<9;i++){
    const z=1/(1+i*.28);
    rect(320-210*z,218-205*z,420*z,6*z,'#fff4d2',.84);
    rect(320-165*z,218+247*z,330*z,2,'#392d2a',.42);
  }
  for(let y=144;y<294;y+=25) {
    for(let x=211;x<425;x+=10) rect(x,y+random()*4,9,21,pick(labels),.59);
    rect(212,y+24,204,2,'#f9ebd4',.48);
  }
  for(const side of [-1,1]) for(let i=45;i>=0;i--){
    const z=1/(1+i*.057), a=320+side*300*z, width=17*z;
    rect(a-width,218-184*z,width*2,410*z,'#241f1a');
    for(let j=0;j<6;j++){
      const base=218+(181-j*65)*z, height=(35+random()*23)*z;
      rect(a-width,base-height,width*2,height,pick(labels),.78);
      rect(a-width,base-height*.66,width*2,height*.28,'#fffbe8',.61);
      rect(a-width,base-height*.56,width*1.5,2*z,'#502218');
      rect(a-width,base-height,width*.34,height,'black',.31);
      rect(a-width,base,width*2,6*z,'#b39176');
    }
  }
  for(let i=0;i<240;i++)rect(124+random()*395,305+random()*176,random()*35,2,'#ece2ce',random()*.12);
});
tile('mart-fridge',640,0,384,480,(w,h)=>{
  rect(0,0,w,h,'#232927');
  for(let y=18;y<450;y+=73){
    for(let i=0;i<22;i++){
      const x=i*17+6, base=y+62, c=pick(labels);
      rect(x,base-39,15,39,c);
      rect(x+4,base-46,7,8,c);
      rect(x+3,base-49,9,6,'#e1dcc8');
      rect(x,base-27,15,13,'#f9f1e7',.8);
      rect(x+1,base-37,3,36,'#e2fffd',.4);
    }
    rect(0,y+62,w,5,'#bbb6a1');
    rect(0,y,w,4,'#f4ffff');
  }
  path('M12 0H155L16 480H0Z M296 0H343L217 480H137Z','#9fd3dd',.24);
  for(const x of [0,126,254,378]) rect(x,0,8,h,'#223332');
});
tile('mart-cases',0,480,624,480,(w,h)=>{
  rect(0,0,w,h,gradient('cases',['#100e0b','#221e19','#383532']));
  for(let y=12;y<h;y+=54) for(let x=0;x<w;x+=66){
    const a=x+random()*8;
    rect(a,y,60,50,pick(labels),.66);
    rect(a+2,y+6,56,11,'#fffae7',.47);
    rect(a+2,y+7,35,6,pick(labels));
    for(let j=0;j<6;j++)rect(a+3+j*9,y+20,6,23,pick(labels));
    rect(a,y,59,3,'#050507',.26);
    rect(a+27,y,6,50,'#dad2b6',.32);
  }
  rect(0,0,w,h,gradient('shade',['#000000','#23231a','#998e68']),.49);
});
for(let i=0;i<6;i++)tile('pack-'+i,624+i%3*132,480+Math.floor(i/3)*120,132,120,(w,h)=>{
  rect(0,0,w,h,labels[i]);
  rect(0,3,w,6,'#fffadd',.45);
  rect(0,16,w,26,'#fff9ed',.83);
  for(let j=0;j<8;j++)rect(8+j*14,20,10,16,pick(labels));
  for(let j=0;j<5;j++){
    const x=j*24+7;
    rect(x+4,51,11,9,'#fbe9d8');
    rect(x,60,18,46,'#fffaec',.92);
    rect(x,70,18,19,labels[(i+3)%8]);
    rect(x+3,75,11,5,'white');
  }
  rect(0,111,w,9,'#42271d',.7);
});
tile('mart-sack',624,720,396,112,(w,h)=>{
  rect(0,0,w,h,gradient('sack',['#756c5c','#e4dacc','#fffcf4','#d6d4cb','#928e83']));
  for(let i=0;i<70;i++)rect(random()*w,random()*h,random()*32,2,'#3b4938',.13);
  rect(27,52,339,5,'#478149');
  rect(96,27,203,33,'#668658',.61);
});
tile('mart-water',624,832,396,128,(w,h)=>{
  rect(0,0,w,h,'#3d5359');
  for(let x=0;x<w;x+=36){
    rect(x,22,34,105,gradient('bottle'+x,['#638e92','#b1cccd','#dcf7f4','#799fa5','#557f8a'],true));
    rect(x+8,4,17,19,'#89b6c7');
    rect(x,64,34,29,'#e2f3e7',.72);
    rect(x+4,73,24,8,'#35736f');
    for(let y=32;y<125;y+=12)rect(x+2,y,30,2,'#efffff',.36);
  }
});
await save();
