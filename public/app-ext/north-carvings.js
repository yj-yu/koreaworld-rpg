// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintKoryoStone:cell===8?paintKoryoEdge:cell===9?paintKoryoSite:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Original swatches for the Kaesong stonework. No photographs or rubbings.
function koryoBrush(g,seed){
  const roll=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function line(c,w,...p){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);
    for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);
    g.stroke();
  }
  function dot(x,y,r,c){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  }
  function clip(x,y,w,h,fn){
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);fn(w,h);g.restore();
  }
  function noise(w,h,n=820,dark='#35281e38',light='#ffffee64'){
    for(let k=0;k<n;k++){
      const x=roll()*w,y=roll()*h,t=.68+roll()**3*1.81;
      rect(x,y,t,t*(.4+.57*roll()),k%2?dark:light);
    }
  }
  function weather(w,h,n,moss){
    for(let k=0;k<n;k++){
      const u=roll()*w,v=roll()*h,r=3+roll()**2*(moss?11:17),mode=k%4;
      const col=moss?['#36352743','#ededd246','#ffffeb63','#48452a37']:
        ['#37251912','#91876921','#fffefb5c','#8179671b'];
      for(let j=0;j<8;j++){
        const x=u+r*(roll()-.5),y=v+r*(roll()-.5);
        dot(x,y,r*(.075+.32*roll()),col[mode]);
      }
    }
  }
  return {roll,rect,line,dot,clip,noise,weather};
}

function paintKoryoStone(g,lamps){
  if(lamps)return;
  const {roll,rect,line,dot,clip,noise,weather}=koryoBrush(g,83123);
  g.save();
  rect(0,0,256,256,'#ddd8cf');
  clip(1,1,125,93,(w,h)=>{
    rect(0,0,w,h,'#e3ded6');weather(w,h,80,false);noise(w,h,1398);
    for(let i=0;i<8;i++){
      const x=roll()*w,y=roll()*h;
      line('#66554a49',.6,x,y,x+2,y+3,x+4,y+11,x+2,y+14);
    }
  });
  clip(129,1,126,93,(w,h)=>{
    rect(0,0,w,h,'#aca99e');weather(w,h,97,true);noise(w,h,1560,'#35281e27','#ffffee4b');
    for(let i=0;i<14;i++){
      const x=roll()*w,y=roll()*h;
      line('#40352f57',.85,x,y,x-3,y+6,x,y+11,x-1,y+14);
      line('#fff9cc84',.58,x+1,y+1,x-2,y+6);
    }
  });
  clip(1,97,125,98,(w,h)=>{
    rect(0,0,w,h,'#dddde0');
    for(let k=0;k<48;k++){
      let x=roll()*w,y=roll()*h;
      for(let n=0;n<11;n++){
        const u=x+1+5*roll(),v=y+7*roll()-5;
        line(k%3?'#826e6e1b':'#fcfeffa3',.23+1.3*roll(),x,y,u,v);x=u;y=v;
      }
    }
    weather(w,h,34,false);noise(w,h,490);
  });
  clip(129,97,126,98,(w,h)=>{
    rect(0,0,w,h,'#dbd6cd');
    weather(w,h,53,false);
    // Worn bands around the stone shell. Break up the cells so the marks
    // fade towards the middle of the back, as in the early side views.
    for(let r=0;r<6;r++)for(let i=-1;i<9;i++){
      const u=i*17.143+3+(r%2?8.571:0),v=8+r*14.81;
      for(let l=0;l<3;l++){
        const a=Math.PI*l/3+.526,b=a+Math.PI/3;
        if(roll()>.38)line('#615c503a',.79,u+9.88*Math.cos(a),v+9.88*Math.sin(a),
          u+9.88*Math.cos(b),v+9.88*Math.sin(b));
      }
      for(let k=0;k<3;k++){
        const rr=6.1-1.7*k;
        line('#655b5326',.72,u-rr,v,u,v-rr,u+rr,v+1,u,v+rr,u-rr,v);
      }
    }
    noise(w,h,1438,'#40372846','#fff8eb78');
  });
  clip(1,198,125,57,(w,h)=>{
    rect(0,0,w,h,'#887c69');
    for(let j=0;j<7;j++)for(let i=0;i<15;i++){
      const t=(i*13+j*5)%5,x=i*8.4,y=j*8.2;
      rect(x+.63,y+.61,7.82,7.47,['#e1ded1','#d8d3bf','#c3bcac','#d1cfc1','#ebdac0'][t]);
      rect(x+.65,y+.62,.6,7,'#fff5e0bb');
    }
    noise(w,h,636);
  });
  clip(129,198,126,57,(w,h)=>{
    rect(0,0,w,h,'#ddd1b4');weather(w,h,34,false);
    for(let k=0;k<68;k++){
      const x=roll()*w,y=roll()*h;
      line(k%2?'#8c714fa1':'#664d3445',.8,x,y,x+roll()*8,y+roll()*4);
      if(k%2)dot(x-1,y+2,.6+1.9*roll(),'#6a5a3e66');
    }
    noise(w,h,930);
  });
  g.restore();
}

// Worn strokes suggest the texture and density of the inscriptions. Only
// the surviving title panel and the two short site labels use characters.
function paintKoryoEdge(g,lamps){
  if(lamps)return;
  const {rect,line,dot,roll,clip,noise,weather}=koryoBrush(g,60576);
  function strokes(x,y,w,h,n,r,colour){
    for(let i=0;i<n;i++)for(let j=0;j<r;j++){
      const u=x+(n-1-i)*w/n,v=y+j*h/r;
      if(roll()<.112+i*.001)continue;
      const a=w/n*.81,b=h/r*.72;
      rect(u,v+roll()*.44*b,a,.52,colour);
      rect(u+a*roll(),v,.48,b,colour);
      if(roll()>.36)rect(u,v+.78*b,a*(.38+.47*roll()),.42,colour);
    }
  }
  function curl(x,y,r,c){
    const p=[];
    for(let n=0;n<=19;n++){
      const a=n*.334,b=r*(1-n/23);
      p.push(x+Math.cos(a)*b,y+Math.sin(a)*b);
    }
    line(c,1.3,...p);
  }
  function sprig(x,y,r,tone){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      dot(x+Math.sin(a)*r*.56,y+Math.cos(a)*r*.56,r*.28,tone);
    }
    dot(x,y,r*.38,'#625847');dot(x-.59,y-.52,r*.22,'#f7ecc7');
  }
  g.save();
  rect(0,0,256,256,'#a59e94');
  clip(1,1,124,159,(w,h)=>{
    rect(0,0,w,h,'#4c4c51');
    noise(w,h,698,'#221a1a48','#aaa79f52');
    for(let x=3;x<w;x+=9){
      line('#181c2046',1,x,4,x+1,h-6);
      rect(x+2,0,.65,h,'#b0b3b739');
    }
    for(let j=4;j<157;j+=13)for(const x of [5,w-5])sprig(x,j,3.93,'#aa9f8f97');
    strokes(10,5,105,146,30,45,'#d3c8af77');
    noise(w,h,1216,'#2d241f66','#e3e2e449');
    for(let i=0;i<36;i++){
      const x=32+roll()*62,y=107+16*Math.sin(x*.1)+13*roll();
      line('#c4b29724',2,x,y,x-1,y+7+27*roll());
    }
    line('#241d1cc5',1.43,0,124,17,116,21,118,42,102,58,99,68,92,79,91,88,96);
    line('#2921208b',1.16,0,149,22,145,35,129,28,126,32,110);
    line('#d2c5b66d',1,68,2,68,70,66,90,69,98);
  });
  clip(129,1,126,82,(w,h)=>{
    rect(0,0,w,h,'#d1d0cd');weather(w,h,35,false);
    strokes(3,4,120,69,44,23,'#5f55515f');noise(w,h,969);
    for(let i=0;i<36;i++){
      const x=roll()*w;rect(x,roll()*10,roll()*3,24*roll(),'#968e8024');
    }
    line('#8e766b94',.85,75,1,74,18,72,23,76,31,79,64,85,73);
  });
  clip(129,86,126,35,(w,h)=>{
    rect(0,0,w,h,'#47494a');
    for(const s of [0,1]){
      g.save();if(s){g.translate(w,0);g.scale(-1,1);}
      for(let n=0;n<3;n++){
        line('#9b9685',.87,35,8,30,15,23,14,15,7+n*3,6,8+n*3,2,21+n*3,13,29-n*3);
      }
      curl(14,23,6,'#867f70');sprig(34,24,6,'#b1a694');
      g.restore();
    }
    rect(39,4,48,27,'#99917e');rect(40.4,5.3,45,24,'#565759');
    g.fillStyle='#cabfaa';g.textAlign='center';g.font='bold 9.8px "Noto Serif CJK KR",serif';
    Array.from('贈諡大覺國師碑銘').forEach((q,i)=>g.fillText(q,79-11*(i>>1),15.6+10.6*(i%2)));
    noise(w,h,430);
  });
  clip(129,124,126,35,(w,h)=>{
    rect(0,0,w,h,'#c9c6b5');
    for(let i=0;i<5;i++){
      const x=12+25*i;
      curl(x+2,11,7,'#857569');curl(x-2,24,7,'#857569');
      sprig(x+5,22,6,'#fff6e3');
    }
    noise(w,h,374);
  });
  const mark=(x,words,level,num,t)=>{
    clip(x,163,35,92,()=>{
      rect(0,0,35,92,'#dcd9d3');noise(35,92,475);
      g.fillStyle=t;g.textAlign='center';
      if(level){
        g.font='bold 8.65px "Noto Serif CJK KR",serif';
        Array.from(level+words).forEach((c,i)=>g.fillText(c,24.6,9.7+i*7.48+(i>=4?3.86:0)));
        g.fillText('제',9.1,13.2);
        g.fillText(num,9.1,23.6,15.4);
        g.fillText('호',9.1,34.1);
      }else{
        g.font='bold 10px "Noto Serif CJK KR",serif';
        Array.from(words).forEach((c,i)=>g.fillText(c,17.5,12+10.45*i));
      }
    });
  };
  mark(1,'광통보제선사비','국보유적','152','#903d31');
  mark(40,'령통사당간지주',null,'','#6d655a');
  mark(79,'령통사대각국사비',null,'','#797164');
  clip(118,163,137,28,(w,h)=>{
    rect(0,0,w,h,'#c2b49b');
    for(let x=0;x<w+22;x+=26){
      for(let s=0;s<2;s++){
        curl(x-5,15+s,9,s?'#876f51':'#f9e4b7');
        line(s?'#796044':'#ffedcc',1.52,x-1,11+s,x+5,19+s,x+18,5+s,x+24,8+s);
      }
    }
    noise(w,h,452);
  });
  clip(118,194,137,28,(w,h)=>{
    rect(0,0,w,h,'#ae9d7e');
    for(let x=9;x<w;x+=19)sprig(x,14,10,'#eeddb9');
    noise(w,h,415);
  });
  clip(118,225,137,30,(w,h)=>{
    rect(0,0,w,h,'#b0ada8');
    const p=[],q=[];
    for(let i=0;i<w;i+=1.5){
      const v=15+8*Math.sin(i*.17);
      p.push(i,v);q.push(i,v+3);
      if(i%3===0)dot(i,v-2,.89,'#62574c');
    }
    line('#706657',1.02,...p);line('#e9ddc9',1.12,...q);
    for(let i=17;i<120;i+=22){
      const a=15+8*Math.sin(i*.17);
      line('#746b58',.96,i,a,i-7,2*a%23+2,i-6,5);
      curl(i-7,7,4.3,'#857c73');
      line('#e5d5bd',.74,i,a,i-4,2*a%23+1,i-2,4);
    }
    curl(122,14,9,'#5a5548');noise(w,h,441);
  });
  g.restore();
}


// The ochre wood lattice, open green soffit and tablet follow the small
// three-bay memorial hall. This cell contains no emissive surfaces.
function paintKoryoSite(g,lamps){
  if(lamps)return;
  const {rect,line,dot,clip,noise}=koryoBrush(g,5220);
  const flower=(x,y,r)=>{
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7;
      dot(x+Math.sin(a)*r*.58,y+Math.cos(a)*r*.58,r*.36,'#f0e4ce');
    }
    dot(x,y,r*.53,'#b55135');dot(x,y,r*.35,'#fff5d5');dot(x,y,r*.19,'#d19535');
  };
  g.save();
  rect(0,0,256,256,'#33564b');
  clip(1,1,254,51,(w,h)=>{
    for(let i=0;i<12;i++){
      const x=i*21.16;
      rect(x+.4,0,19,h,'#518568');rect(x+2,0,2.4,h,'#98bb7e');
      rect(x+15,0,3.95,h,'#2a5b4d');rect(x+6,0,7,h,'#70a981');
    }
    for(const y of [2,44])rect(0,y,w,2,'#e1d5ae');
    noise(w,h,540);
  });
  clip(1,55,127,62,(w,h)=>{
    rect(0,0,w,h,'#252d30');
    for(let i=0;i<8;i++){
      const x=i*16;
      rect(x,0,13.42,h,'#505255');
      rect(x,0,1.4,h,'#8f8c80');rect(x+1.4,0,2.41,h,'#777771');
      rect(x+5,0,1.9,h,'#606060');rect(x+9.5,0,2,h,'#474748');
      rect(x+12,0,1.8,h,'#34393a');
      for(let j=0;j<5;j++)rect(x,j*13,13,.91,'#131c2280');
    }
    noise(w,h,182,'#18161752','#eee0d428');
  });
  clip(131,55,124,62,(w,h)=>{
    rect(0,0,w,h,'#254b45');rect(0,3,w,2,'#e9dcb2');
    rect(0,7,w,9,'#70a990');rect(0,18,w,4,'#c58455');
    rect(0,25,w,31,'#3c7961');rect(0,56,w,2,'#e7d9b2');
    for(let x=0;x<w;x+=24)flower(x+2,39,10);
  });
  clip(1,120,80,78,(w,h)=>{
    rect(0,0,w,h,'#342925');rect(0,0,w,3,'#bf9f6e');
    for(let i=-5;i<11;i++){
      const x=18*i,y=15*i;
      for(const s of [-1,1]){
        line('#b69a60',1.9,x,0,x+s*87,73);
        line('#f0d6a1',.75,x+1,0,x+1+s*87,73);
      }
      rect(0,y+6,w,1.09,'#ecce90');
    }
    for(let j=0;j<6;j++)for(let i=0;i<5;i++)flower(9+i*18,7+j*15,2.1);
    noise(w,h,418);
  });
  clip(85,120,77,78,(w,h)=>{
    rect(0,0,w,h,'#302729');
    for(let i=0;i<19;i++){
      rect(5*i,0,1.3,h,'#af8054');
      rect(0,4.7*i,w,1.3,'#c79761');
    }
    noise(w,h,399);
  });
  clip(166,120,89,47,(w,h)=>{
    rect(0,0,w,h,'#24745a');rect(0,1,w,2,'#d1e7b7');
    for(const x of [1,25,62,86]){
      for(const c of [-1,1]){
        line('#a6d6ae',2.6,x,42,x+4*c,31,x+3*c,13,x+10*c,5);
        line('#efe0b0',1.7,x,35,x+7*c,28,x+12*c,17);
      }
    }
    flower(w/2,24,19);
  });
  clip(166,170,89,28,(w,h)=>{
    rect(0,0,w,h,'#32735f');
    for(let x=3;x<100;x+=18){
      line('#7eb18b',3,x,2,x+6,12,x,26);
      line('#eeebc1',1,x-3,3,x+3,12,x-3,26);
      dot(x+10,13,3,'#bc6843');
    }
  });
  clip(1,201,114,54,(w,h)=>{
    rect(0,0,w,h,'#652e25');rect(3,3,w-6,h-6,'#d9b688');
    rect(4.5,4.5,w-9,h-9,'#332722');rect(6,6,w-12,h-12,'#f0eadd');
    g.fillStyle='#1e201f';g.font='bold 31px "Noto Serif CJK KR",serif';g.textAlign='center';
    g.fillText('院先敬',57,38,97);
    noise(w,h,146,'#7658352b','#ffffea29');
  });
  clip(119,201,136,54,(w,h)=>{
    rect(0,0,w,h,'#584b3f');
    for(let j=0;j<4;j++)for(let i=-1;i<6;i++){
      const x=i*28+(j%2?7:19),y=j*14;
      rect(x+1,y+1,27,13,['#d9cbbb','#b8ab9e','#c9c2ad','#d4d2c7'][(j+12+i*3)%4]);
      line('#eee9d1',1.25,x+1,y+12,x+1,y+1,x+26,y+1);
      rect(x+4,y+11,22,1.7,'#62554961');
    }
    noise(w,h,1727);
  });
  g.restore();
}
