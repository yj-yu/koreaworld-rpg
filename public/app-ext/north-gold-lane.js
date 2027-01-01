// Original atlas for Pyongyang Gold Lane. The pin masking unit and its
// lane numbers use separate cells so the type stays sharp at eye level.
export function paintHeritage(g,cell,lamps){
  if(!cell)return false;
  let seed=432+cell;
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function wash(y,h,a,b){
    const grad=g.createLinearGradient(0,y,0,y+h);
    grad.addColorStop(0,a);grad.addColorStop(1,b);box(0,y,256,h,grad);
  }
  function disk(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
  function line(x,y,u,v,w,c){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  if(cell===1){
    if(!lamps){
      wash(0,256,'#665d54','#292d2a');
      for(let i=0;i<38;i++){
        const x=rnd()*256,y=170+rnd()*62;
        box(x,y,5,256-y,'#232d29');
        disk(x,y,rnd()*14,'rgba(25,37,33,.68)');
      }
      for(let i=-63;i<311;i+=81)line(i,216,i+122,13,12,'rgba(224,230,222,.068)');
    }
    for(let i=0;i<4;i++){
      const x=i*64;
      if(lamps&&rnd()>.21){
        box(x+3,4,59,213,'#715039');
        box(x+7,18,43,4,'#dbc998');
        box(x+4,134,52,96,'#332d26');
      }
      for(let y=0;y<3;y++)box(x,85*y,64,1.91,lamps?'#000':'#302b25');
      box(x,0,2.92,256,lamps?'#000':'#222424');
    }
  }else if(cell===2){
    if(!lamps){
      wash(0,256,'#586d7a','#31414e');
      for(let i=0;i<6;i++){
        box(i*43,0,1.72,256,'#222728');
        box(i*43+2,0,1.5,256,'#757679');
        box(0,i*43,256,1.4,'#464044');
      }
    }else box(5,136,246,117,'#36271c');
  }else if(cell===3||cell===8){
    if(!lamps){
      box(0,0,256,256,'#e3daca');
      for(let i=0;i<2400;i++)box(rnd()*256,rnd()*256,1,1,rnd()>.5?'#cfc1a7':'#fff5e4');
      for(let i=0;i<26;i++){
        box(i*10,0,.73,256,'#baad9d');
        box(i*10+.8,0,.55,256,'#f8f1df');
      }
    }
    if(cell===8){
      g.font='900 95px "Noto Serif KR",serif';g.textAlign='center';g.textBaseline='middle';
      [...'평양보링관'].forEach((c,i)=>{
        g.save();g.translate(26+i*51,133);g.scale(.155,1.29);
        if(!lamps){g.fillStyle='#8b8173';g.fillText(c,-6,6);}
        g.fillStyle=lamps?'#739a82':'#163f39';g.fillText(c,0,0);g.restore();
      });
      for(let i=0;i<4;i++)for(const d of [-1,1]){
        g.strokeStyle=lamps?'#999677':'#ada690';g.lineWidth=.8;
        g.beginPath();g.ellipse(51+51*i+d*2,130,4.3,41,d*.066,0,Math.PI*2);g.stroke();
      }
    }
  }else if(cell===4){
    if(!lamps){
      wash(0,256,'#273436','#435252');
      box(0,145,256,111,'#253633');
      for(let i=0;i<12;i++)box(rnd()*256,89+rnd()*67,12,78,'rgba(60,64,52,.48)');
    }else box(0,0,256,256,'#533a29');
    for(const y of [0,23,170,230])box(0,y,256,4,lamps?'#000':'#a7a79a');
    for(const x of [4,128,248])box(x,0,5,256,lamps?'#000':'#887f6f');
  }else if(cell===5){
    if(!lamps){
      box(0,0,256,256,'#d4a46a');
      for(let i=0;i<37;i++){
        const x=i*256/37;
        for(let j=-1;j<7;j++)box(x,j*43+rnd()*12,6.7,47,'rgba(255,227,161,'+(.23+rnd()*.48)+')');
        box(x,0,.86,256,'rgba(135,87,48,.58)');
      }
      for(let y=22;y<256;y+=51)box(0,y,256,4,'rgba(255,255,247,.119)');
      box(0,0,6,256,'#c29662');box(250,0,6,256,'#c29662');
    }else{
      box(0,0,256,256,'#66492e');
      for(let y=22;y<256;y+=51)box(0,y,256,4,'#947451');
    }
  }else if(cell===6){
    wash(0,256,lamps?'#62280f':'#e84816',lamps?'#8b350f':'#ff9233');
    for(let i=0;i<4;i++){
      box(i*64,0,4,256,lamps?'#b48856':'#ffe9b8');
      box(i*64+4,0,2,256,lamps?'#562211':'#bc481e');
    }
  }else if(cell===7||cell===15){
    box(0,0,256,256,lamps?'#000':'#171b1c');
    // The console repeats the paired overhead displays in a lighter bezel.
    if(cell===15&&!lamps)box(0,0,256,256,'#aba79b');
    const w=128;
    for(let j=0;j<2;j++){
      const x=j*w+11;
      if(cell===15)box(x-5,22,w-13,206,'#232827');
      box(x,28,w-23,194,j===0?'#74c595':'#bfcdec');
      box(x,44,w-23,18,j===0?'#305d54':'#304964');
      for(let i=0;i<11;i++)box(x+(w-25)*i/11,65,1.6,131,'#114237');
      for(let i=0;i<5;i++){
        box(x,65+i*32,w-22,2,'#3a5353');
        for(let k=0;k<11;k++)if(rnd()>.25)box(x+(w-25)*k/11+2,72+i*32,4,6,rnd()>.24?'#324933':'#a84322');
      }
    }
  }else if(cell===9){
    wash(0,256,lamps?'#847665':'#fafafa',lamps?'#41372e':'#e0e3e1');
    g.save();g.translate(128,136);g.scale(.103,.78);
    g.textAlign='center';g.textBaseline='middle';g.font='bold 118px sans-serif';
    g.fillStyle=lamps?'#312213':'#514831';g.fillText('PYONGYANG GOLD LANE',0,0);g.restore();
  }else if(cell===10){
    box(0,0,256,256,lamps?'#182539':'#2d425f');
    wash(48,139,'#3770ab','#699ccb');
    for(let i=0;i<128;i++){
      const h=58-i*.406;
      for(const x of [i,255-i])box(x,117-h,1,h*2,'#e5d858');
    }
    line(0,25,256,25,4,'#ebe9cc');
  }else if(cell===11){
    box(0,0,256,256,lamps?'#1d2122':'#243340');
    g.font='bold 19px sans-serif';g.textAlign='center';g.textBaseline='middle';
    for(let i=0;i<21;i++){
      g.fillStyle='#fffabe';
      g.fillText((i*2+1)+'  '+(i*2+2),32+i%4*64,21+Math.floor(i/4)*256/6);
    }
  }else if(cell===12){
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*32,y=j*32,r=Math.floor(rnd()*8);
      box(x,y,32,32,lamps?'#251f1d':'#aca193');
      box(x+1.05,y+1.05,31,31,lamps?'#4d4034':'rgb('+(185+r)+','+(178+r)+','+(165+r)+')');
      if(!lamps)for(let k=0;k<36;k++)box(x+rnd()*31,y+rnd()*31,1,1,'rgba(67,40,27,.12)');
    }
  }else if(cell===13){
    box(0,0,256,256,lamps?'#fff5db':'#fffcf3');
  }else if(cell===14){
    if(!lamps){
      box(0,0,256,256,'#662a28');
      for(let i=0;i<1800;i++)disk(rnd()*256,rnd()*256,1+rnd()*2,rnd()>.5?'#843930':'#532629');
    }
  }
  return true;
}
