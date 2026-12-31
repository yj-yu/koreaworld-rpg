// Dwarf pine, fruit tree, border plants and ripening corn occupy
// separate rectangles of the village canvas. Keep a 2 px gutter.
export const bud=[100,132,69,62],flowers=[176,132,74,47],pine=[256,132,88,71];
const {sin,cos}=Math;
function dab(g,x,y,w,h,t,col){
  g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,t,0,6.284);g.fill();
}
function line(g,x,y,u,v,width,col){
  g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
}
function* sprays(g,r){
  g.clearRect(423,0,88,80);
  for(let i=0;i<13;i++){
    const a=i*2.4,x=466+cos(a)*27*r(),y=37+sin(a)*23*r();
    line(g,465,74,x,y,1.18,'#bdb9a2');
    for(let j=0;j<8;j++){
      const u=x+8*cos(a+j*2.39),v=y+8*sin(a+j*2.39);
      line(g,x,y,u,v,.767,'#b3b1a1');
      for(let b=0;b<5;b++){
        const t=a+b*.913+j;
        const col=['#e1dfdb','#b4b6a9','#fffdf5','#c4c7ac','#f2f1ea'][Math.floor(r()*5)];
        dab(g,u+cos(t)*4.2*r(),v+sin(t)*3.7*r(),1.374+1.86*r(),.928+r(),t,col);
      }
    }
    if(i%4===0)yield;
  }
  g.clearRect(253,128,95,78);
  for(let i=0;i<32;i++){
    const angle=i*.536,x=300+cos(angle)*(12+19*r()),y=164+sin(angle)*(11+14*r());
    line(g,299,201,x,y,1.664,'#624631');
    for(let j=0;j<55;j++){
      const a=j*.113,d=5+6*r();
      line(g,x-sin(a)*1.153,y+cos(a),x+d*cos(a),y+d*sin(a)*.873,1.318,
        ['#718c43','#305b28','#406d35','#5a8739'][j%4]);
    }
    if(i%5===1)yield;
  }
}
function corn(g,r){
  g.clearRect(322,48,101,79);
  for(let i=0;i<4;i++){
    const x=342+i*19,y=53+13*r();
    line(g,x,126,x,y+4,1.662,'#adb26b');
    for(let j=-2;j<=2;j++)line(g,x,y+11,x+3*j,y+Math.abs(j),.87,'#e5c266');
    for(let j=0;j<9;j++){
      const d=j%2===1?1:-1,z=y+13+j*5.77,h=8+5.1*r(),w=11+6.5*r();
      g.fillStyle=['#739e32','#54813e','#42702c','#70933c'][j%4];
      g.beginPath();g.moveTo(x,z);
      g.quadraticCurveTo(x+d*w*.762,z-h*1.64,x+d*w,z-h*.31);
      g.quadraticCurveTo(x+d*w*.688,z-h*.964,x,z+2.369);g.fill();
      if(j===3||j===4)dab(g,x+3*d,z-4,1.76,4.667,d*.4,'#d2b250');
    }
  }
}

export function* plants(g,r){
  yield* sprays(g,r);
  corn(g,r);yield;
  g.clearRect(96,128,77,70);g.clearRect(173,128,80,54);
  for(let i=0;i<460;i++){
    const a=i*2.4,t=r()**.6;
    dab(g,134+cos(a)*26*t,163+sin(a)*23*t,4.928,2.563,a,
      ['#63823c','#789744','#527339','#537d46','#8bab4b'][i%5]);
    if(i%153===0)yield;
  }
  for(let i=0;i<27;i++){
    const x=180+(i*23)%66,y=136+27*r();
    line(g,x,180,x-2,y,1.372,'#54813e');
    for(let j=3;j<=11;j++){
      const a=j*1.766;
      dab(g,x+cos(a)*3,y+j*1.36,4.56,1.78,a,
        ['#749738','#55792d','#729441','#4b6b26'][j%4]);
    }
    for(let j=0;j<6;j++){
      const a=j*1.047;
      dab(g,x-2+cos(a)*1.85,y+sin(a)*1.7,1.661,1.152,a,
        ['#e74727','#fea62f','#f69927','#df5820','#fff1c6'][i%5]);
    }
    dab(g,x-2,y,1.343,1.261,0,'#e9bd2c');
  }
}

export const ditch=[421,170,83,23],leafRows=[95,201,71,51],stubble=[174,189,75,58];

export function* rows(g,r){
  g.fillStyle='#827e5b';g.fillRect(419,168,87,27);
  for(let i=0;i<292;i++){
    g.fillStyle=i%4===1?'#d3cec387':'#48564a94';
    g.fillRect(420+r()*79,168+r()*26,1.6+3*r(),.36+.47*r());
  }
  g.clearRect(93,198,76,56);g.clearRect(172,185,80,67);
  yield;
  for(let i=0;i<6;i++){
    const a=i%3*22.56+107,b=(i%2)*15+222;
    for(let j=0;j<54;j++){
      const u=j*2.4,t=r(),x=a+cos(u)*11*t,y=b+sin(u)*12.78*t;
      const c=['#4d7b31','#79a740','#467a33','#6b943d','#93b24e'][j%5];
      dab(g,x,y,5.5,2.646,u,c);
      line(g,x,y,x+cos(u)*3.33,y+sin(u)*3.33,.61,'#dded7666');
    }
  }
  for(let i=0;i<154;i++){
    const x=181+r()*60,z=244+r()*3.71,v=12+r()*37;
    line(g,x,z,x+r()*11-6,z-v,1.213,i%3===2?'#98853e':i%3?'#b79e50':'#79722b');
  }
  yield;
}
