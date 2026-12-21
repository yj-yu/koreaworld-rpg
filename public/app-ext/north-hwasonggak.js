// Artwork for Hwasonggak. The roof and balustrade use individual
// repeats. Each dining room screen is a complete panoramic painting.
export function paintHeritage(g,cell,lamps){
  if(cell<1||cell>15)return false;
  let seed=3047+cell;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function grad(x,y,w,h,c,across=false){
    const f=g.createLinearGradient(x,y,across?x+w:x,across?y:y+h);
    c.forEach((k,i)=>f.addColorStop(i/(c.length-1),k));
    rect(x,y,w,h,f);
  }
  function oval(x,y,a,b,c,angle=0){
    g.beginPath();
    g.ellipse(x,y,a,b,angle,0,Math.PI*2);
    g.fillStyle=c;g.fill();
  }
  function shape(points,c){
    g.beginPath();g.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
    g.closePath();g.fillStyle=c;g.fill();
  }
  function star(x,y,a,b){
    for(let j=0;j<8;j++){
      const t=j*Math.PI/4;
      oval(x+Math.cos(t)*a*.47,y+Math.sin(t)*b*.47,a*.406,b*.203,'#efe1b0',t);
    }
    oval(x,y,a*.31,b*.31,'#b45139');
    oval(x,y,a*.17,b*.17,'#f9cd6b');
  }
  function label(text,c,n,w){
    g.fillStyle=c;
    g.font='900 '+n+'px serif';
    g.textAlign='center';g.textBaseline='middle';
    g.fillText(text,128,131,w);
  }
  rect(0,0,256,256,'#000');
  if(cell===1){
    if(lamps)return true;
    for(let i=0;i<8;i++){
      const x=i*32;
      grad(x,0,32,256,['#114f50','#369b8a','#4aa992','#228575','#267168','#12454b'],true);
      for(let j=0;j<7;j++){
        const y=3+j*39;
        rect(x,y,32,3,'#123a475a');
        rect(x+1,y+4,29,2,'#d6f2cd4d');
        rect(x+7,y+6,4,31,'#9ddcc748');
      }
    }
  }else if(cell===2){
    if(lamps)return true;
    grad(0,0,256,256,['#efeaca','#d5dac1','#639e91','#336557','#367166']);
    for(let i=0;i<8;i++){
      const a=i*32+16;
      oval(a,110,16,78,'#226663');
      oval(a+1,108,14,68,'#83b5a4');
      oval(a,103,11,49,'#e6dfb7');
      oval(a,101,8,41,'#648e76');
      oval(a,105,4,16,'#c5d7af');
    }
    rect(0,211,256,23,'#c8ceb0');
  }else if(cell===3){
    if(lamps)return true;
    rect(0,0,256,256,'#21555b');
    for(let i=0;i<9;i++){
      for(let j=0;j<4;j++){
        const x=i*32,y=j*86;
        shape([[x-18,y],[x,y-44],[x+18,y],[x,y+44]],'#d99d5a');
        shape([[x-15,y],[x,y-38],[x+15,y],[x,y+38]],'#406e64');
      }
    }
  }else if(cell===4||cell===5){
    const lit=cell===4;
    grad(0,0,256,256,lamps?(lit?['#ffeda8','#aa733e','#674327']:['#995e2a','#5d341b','#3c2413']):
      ['#334153','#557684','#8b9595','#475f63']);
    for(let i=0;i<6;i++){
      const x=i*49;
      for(let j=0;j<4;j++)rect(x+7*j,18,7,191,lamps?'#41261724':'#ede3ce1c');
      if(!lamps)rect(x,188-rnd()*54,45,76,'#142e3f4f');
    }
    if(!lamps)shape([[51,0],[106,0],[253,233],[201,233]],'#ddf3ee34');
    const c=lamps?'#1b1009':'#ecdfbc';
    for(const x of [1,75,175,248])rect(x,0,7,256,c);
    for(const y of [1,52,245])rect(0,y,256,9,c);
    for(const x of [15,93,191])rect(x,11,48,29,lamps?'#825331':'#82a2ad');
    if(lamps)rect(28,72,200,9,'#ffe9a1');
  }else if(cell===6){
    if(lamps)return true;
    grad(0,0,256,256,['#623a25','#aa6740','#5f3929'],true);
    for(let j=0;j<2;j++){
      const y=22+j*118;
      rect(22,y,212,93,'#e2b875');
      rect(26,y+3,204,87,'#3b5557');
      for(let i=0;i<7;i++)rect(43+i*28,y+3,5,87,'#9d6039');
      for(const u of [19,69])rect(24,y+u,207,4,'#dfb36e');
    }
  }else if(cell===7){
    grad(0,0,256,256,lamps?['#e8b065','#fff9d6','#e5a960']:['#caaf78','#fbeec6','#cca276']);
    for(const x of [0,83,171,251])rect(x,0,5,256,lamps?'#512d12':'#7d704c');
  }else if(cell===8){
    if(lamps){
      grad(0,0,256,256,['#503a2c','#160f0c','#362216']);
      return true;
    }
    grad(0,0,256,256,['#6992ce','#e4eff4','#cee7ec','#77b0ab','#375d71']);
    for(let i=0;i<22;i++)oval(256*rnd(),21+rnd()*53,45*rnd(),4+rnd()*11,'#f6f1e37e');
    for(let i=0;i<6;i++){
      const x=i*51-8,t=36+Math.abs(i-2.5)*17+rnd()*21;
      shape([[x-91,171],[x-14,t+15],[x,t],[x+69,158]],'#456383');
      shape([[x-15,t+9],[x,t-8],[x+31,t+57],[x+2,t+21],[x-32,t+63],[x-29,t+36],[x-56,t+79]],'#edf1fa');
      shape([[x-61,155],[x-9,t+29],[x-27,145]],'#9db3d8');
      shape([[x+8,t+29],[x+41,145],[x+14,t+73]],'#6987ab');
    }
    for(let i=0;i<380;i++){
      const x=rnd()*256,y=163+rnd()*86;
      rect(x,y,rnd()*33,.8+rnd(),i%2?'#f7f3db80':'#79b8cd69');
    }
    for(let i=0;i<62;i++){
      const x=i*4.21,z=Math.abs(x-157)/138;
      const y=155-z*39+rnd()*8;
      shape([[x-6,y],[x,y-12-rnd()*28*z],[x+6,y]],i%2?'#4b7356':'#426e61');
      rect(x-3,y,10,4+rnd()*9,'#758657');
    }
    for(let i=0;i<16;i++){
      const x=i<8?rnd()*66:209+rnd()*55;
      const y=112+rnd()*95,a=4+rnd()*16;
      rect(x-1,y,3,157,'#2f3b39');
      for(let j=0;j<4;j++){
        const b=a*(.33+j*.24),t=y+j*12;
        shape([[x-b,t],[x,t-37],[x+b,t]],i%2?'#244745':'#365940');
      }
    }
    for(let i=0;i<460;i++){
      const x=256*rnd(),y=237+28*rnd()-Math.abs(x-128)*.217;
      oval(x,y,3,3,['#285537','#90a650','#a95848','#d0b36c'][i%4]);
    }
  }else if(cell===9){
    if(lamps)return true;
    rect(0,0,256,256,'#171b1a');
    label('22','#ffe6a6',148,226);
  }else if(cell===10){
    if(lamps)return true;
    rect(0,0,256,256,'#376e5b');
    for(const j of [0,1,2,3]){
      const x=j*64+32;
      shape([[x-31,130],[x,14],[x+31,130],[x,236]],'#962e22');
      shape([[x-26,130],[x,29],[x+26,130],[x,221]],'#6fa287');
      star(x,128,22,92);
    }
    for(const y of [2,233]){
      rect(0,y,256,21,'#ae6542');
      rect(0,y+6,256,6,'#edd39c');
    }
  }else if(cell===11){
    rect(0,0,256,256,lamps?'#200b04':'#271814');
    if(!lamps){
      for(let i=0;i<28;i++)rect(rnd()*129,rnd()*254,167,2,'#1b090c95');
      for(const y of [8,240])rect(5,y,246,8,'#bf9946');
      for(const x of [4,250])rect(x,7,2,241,'#ca994a');
    }
    label('화 성 각',lamps?'#ffda83':'#ffe1a5',225,219);
  }else if(cell===12){
    if(lamps)return true;
    grad(0,0,256,256,['#ddd3be','#e7dfcf','#fbf5ee','#e2d9c6']);
    for(const x of [17,209])rect(x,0,30,256,'#c2bbac');
    shape([[128,37],[194,129],[128,217],[62,129]],'#baaf9b');
    shape([[128,62],[181,129],[128,203],[75,129]],'#f5f2e4');
  }else if(cell===13){
    if(!lamps)for(let y=0;y<256;y+=32){
      rect(0,y,256,32,'#ada392');
      for(let x=0;x<256;x+=64)rect(x+1,y+1,62,28,'#e6e2d7');
    }
  }else if(cell===14){
    rect(0,0,256,256,lamps?'#291b0c':'#f6e9d0');
    for(const x of [36,127,219])star(x,126,47,94);
  }else{
    if(!lamps)grad(0,0,256,256,['#304c54','#8ba993','#d2cfb0','#a68a5f']);
  }
  return true;
}
