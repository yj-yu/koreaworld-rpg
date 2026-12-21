// Original drawings. The five tall planes share one reflected city. In
// the night pass the reflection gives way to lit rails and upper galleries.
export function paintHeritage(g,cell,lamps){
  if(!cell||cell>15)return false;
  let seed=4258+cell;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function shade(x,y,w,h,...colors){
    const brush=g.createLinearGradient(x,y,x,y+h);
    colors.forEach((c,i)=>brush.addColorStop(i/(colors.length-1),c));
    rect(x,y,w,h,brush);
  }
  function pen(x,y,u,v,w,c){
    g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  function word(s,x,y,w,h,ink){
    g.font='900 '+h+'px sans-serif';g.fillStyle=ink;
    g.textBaseline='middle';g.textAlign='center';g.fillText(s,x,y,w);
  }
  rect(0,0,256,256,'#000');
  if(cell===1||cell===2){
    if(lamps){
      shade(0,0,256,256,'#213f61','#a7b4bb','#647580','#494955');
      for(let j=0;j<5;j++){
        const y=j*51;
        rect(0,y+17,256,24,'#142738');
        rect(0,y+8,256,3,'#f2e7c5');
        for(let i=0;i<14;i++){
          const x=i*19;
          rect(x,y+24,15,17,rand()>.27?'#d7d9b8':'#4d6879');
          rect(x+1,y+28,12,3,'#ffedcb');
        }
        rect(0,y+39,256,4,'#465470');
        rect(0,y+34,256,2,'#ffe69d');
        rect(0,y+48,256,2,'#bce2ff');
      }
    }else{
      shade(0,0,256,256,'#7099b3','#a3c5d8','#c6dfe7','#7094ac');
      if(cell===1){
        // Keep the reflected strip continuous at both edges of each bay.
        shade(0,121,256,135,'#46647d','#182c42','#223245');
        for(let i=0;i<12;i++){
          const y=125+i*9.7;
          rect(0,y,256,1.2,'#7f93a5');
          for(let k=0;k<9;k++){
            const x=28*k;
            rect(x+4,y+2,17,5,rand()>.166?'#273950':'#65707f');
            rect(x+11,y+2,1,5,'#607288');
          }
        }
      }
      pen(-52,0,93,256,41,'#bdd9ea33');
      pen(79,0,219,256,11,'#f7ffff25');
    }
    const ink=lamps?'#1b293f':'#5a778d';
    for(let i=0;i<=8;i++)rect(32*i-.31,0,.66,256,ink);
    for(let i=0;i<=18;i++)rect(0,i*256/18-.26,256,.51,ink);
    for(const x of [6,238]){
      rect(x,0,9,256,lamps?'#98bcdf':'#638597');
      if(lamps)rect(x+3,0,2.5,256,'#f7fcff');
    }
  }else if(cell===3||cell===5){
    if(lamps)return true;
    rect(0,0,256,256,cell===5?'#e9e5dc':'#fcfcfb');
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=32*i,y=32*j;
      rect(x,y,32,32,'rgba(124,118,101,'+(.12*rand())+')');
      rect(x,y,32,1.36,'#aaaeb0');
      rect(x,y,1.18,32,'#adb2b1');
      rect(x+2,y+2,30,1.09,'#ffffff');
    }
    if(cell===5)for(let i=0;i<500;i++)rect(255*rand(),255*rand(),2,2,'#92856d55');
  }else if(cell===4||cell===13){
    const palette=['#d34224','#eaaf3d','#78a34b','#95bfd0','#f2eda9','#ec8265','#f1d28a'];
    shade(0,0,256,256,lamps?'#a78457':'#faf4e7',lamps?'#73553a':'#513f34');
    for(let i=0;i<4;i++){
      const y=12+i*59;
      rect(0,y-4,256,7,lamps?'#ffe6b9':'#fff9f0');
      for(let k=0;k<16;k++){
        const x=k*16+1,h=22+rand()*12;
        const c=lamps?'#c3a575':palette[Math.floor(rand()*7)];
        if(cell===4){
          rect(x,y+43-h,12,h,c);rect(x+3,y+37-h,6,7,c);
          rect(x+2,y+35-h,8,4,lamps?'#b48862':'#ece7c7');
          rect(x+1,y+49-h,10,8,lamps?'#d5b274':'#ffeede');
          rect(x+2,y+59-h,8,2,'#3f4633');
        }else{
          rect(x,y+13,14,30,c);rect(x+4,y+17,6,18,'#faf0c9');
          rect(x+1,y+35,12,3,'#9d5536');
        }
      }
      rect(0,y+43,256,6,lamps?'#9d7653':'#e6c6a0');
      rect(0,y+49,256,4,'#413435');
      for(let k=0;k<7;k++)rect(k*38+4,y+44,19,6,lamps?'#cf9a48':'#ffefc9');
    }
    if(!lamps){pen(-50,0,132,256,45,'#fffbe328');pen(66,0,248,256,8,'#ffffff45');}
  }else if(cell===6){
    if(!lamps){
      rect(0,0,256,256,'#f5f3ee');
      for(let i=0;i<9;i++)rect(32*i,0,1.15,256,'#c5c3bd');
      for(let i=0;i<4;i++)rect(0,i*64,256,1.16,'#bec0bc');
    }
    const c=lamps?'#fff5f2':'#ae331d';
    for(let j=0;j<5;j++){
      const x=33+j*47.5;
      word('대성백화점'[j],x+1,76,42,87,lamps?'#f68951':'#873a2e');
      word('대성백화점'[j],x,71,42,87,c);
    }
    word('DAESONG',128,152,115,41,c);
    word('DEPARTMENT STORE',128,201,212,41,c);
  }else if(cell===7){
    rect(0,0,256,256,lamps?'#fff4da':'#fffdf4');
  }else if(cell===8){
    shade(0,0,256,256,lamps?'#795636':'#50708d',lamps?'#4a3721':'#192e43');
    for(let j=0;j<8;j++){
      const x=j*32;
      if(lamps&&rand()>.36)shade(x+4,12,24,195,'#edcf94','#93623b');
      if(!lamps)pen(x,0,x+38,256,11,'#bac9d336');
      rect(x,0,4,256,lamps?'#231715':'#9faeb7');
    }
    for(const y of [5,57,245])rect(0,y,256,7,lamps?'#271d14':'#94a1ae');
  }else if(cell===9){
    rect(0,0,256,256,lamps?'#311416':'#a02f39');
    for(const y of [23,209])rect(0,y,256,6,lamps?'#6d4c32':'#e9c886');
    word('대성백화점',128,127,236,132,lamps?'#e7c796':'#fffaf0');
  }else if(cell===10||cell===11){
    rect(0,0,256,256,lamps?'#07131a':'#18374a');
    const c=lamps?'#eed492':'#fff4cd';
    if(cell===10){
      for(const [x,k] of [[6,-1],[76,0]]){
        rect(x,36,35,182,'#fffbf1');
        const ink='#1e3d50';
        if(k){
          pen(x+8,125,x+30,125,9,ink);
          for(const d of [-1,1])pen(x+8,125,x+16,125+d*49,6,ink);
        }else{
          pen(x+17,68,x+17,180,8,ink);
          for(const d of [-1,1])pen(x+17,68,x+17+11*d,113,6,ink);
        }
      }
      word('1F',57,126,23,93,c);word('2F',131,127,25,94,c);
      word('전기제품',197,76,94,68,c);
      word('의류',179,171,54,66,c);
    }else{
      word('의류',128,124,149,119,c);
    }
  }else if(cell===12){
    shade(0,0,256,256,lamps?'#2b576e':'#473b7f','#cb615d','#f6bb72','#507799','#345e8b');
    for(let i=0;i<55;i++){
      const w=Math.sqrt(55*55-(i-27)**2*3);
      rect(166-w,53+i*1.31,2*w,2,'#ffe688');
    }
    for(let i=0;i<256;i++){
      const h=138+10*Math.cos(i*.071)-18*Math.sin(i*.032);
      rect(i,h,1.1,175-h,'#414975');
      rect(i,158+5*Math.cos(i*.16)+11*Math.cos(i*.031),1.1,22,'#293651');
    }
    for(let i=0;i<78;i++)rect(154+rand()*43-23,184+rand()*71,rand()*29,2,'#fbc380');
  }else if(cell===14){
    rect(0,0,256,256,lamps?'#5e2713':'#d06432');
    rect(0,43,221,161,lamps?'#785538':'#faf6ec');
    rect(141,63,51,89,'#af442c');
    rect(105,139,87,34,'#a03a2b');
    word('2F',164,28,63,21,'#fff5d2');
    word('1F',36,67,46,19,lamps?'#e5bc6e':'#382e29');
    for(let i=0;i<4;i++){
      rect(11,90+i*16,6,6,'#633927');
      rect(24,90+i*16,51+6*i,3.9,'#746c60');
    }
    for(let i=0;i<3;i++)rect(116,154-16*i,17,12,'#604339');
    word('대성백화점',129,228,165,17,'#ffecc8');
  }else{
    if(lamps)return true;
    for(let j=0;j<32;j++)shade(0,8*j,256,8,'#9eabb1','#798187','#565e68');
  }
  return true;
}
