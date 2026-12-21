// Hwasong Street. Balcony sheets repeat in both directions. Keep their
// window lights staggered when the long shop cornices light up together.
export function paintHeritage(g,cell,lamps){
  if(cell<1||cell>15)return false;
  let seed=615+cell;
  const pick=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function shade(x,y,w,h,...colors){
    const f=g.createLinearGradient(x,y,x,y+h);
    colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));
    rect(x,y,w,h,f);
  }
  const frame=lamps?'#180f0b':'#b5b4a8';
  rect(0,0,256,256,'#000');
  if(cell===1||cell===8||cell===9){
    const red=cell===1,flat=cell===9;
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=i*32,y=j*32;
      if(!lamps)rect(x,y,32,32,red?'#763b31':flat?'#8599a7':'#827875');
      const n=red?2:4;
      for(let k=0;k<n;k++){
        const a=x+k*(32/n),w=32/n;
        const light=pick(),blind=pick();
        if(lamps&&light<.78)continue;
        const tint=lamps?(light<.97?'#e5b573':'#e9eeef'):(red?'#739caa':flat?'#8bc9e7':'#8b9e9f');
        const s=1;
        const h=flat?25:27;
        shade(a+s,y+4,w-s*2,h,lamps?'#765539':'#293947',tint,lamps?'#36261d':'#2a414c');
        if(blind>(flat?.93:.56))rect(a+s,y+4,w-s*2,h*blind,lamps?'#8f795c':'#aaa599');
        if(!lamps){
          rect(a+s,y+9,w-s*2,1,frame);
          rect(a+w/2,y+4,1,h,frame);
        }
      }
      if(!lamps)rect(x,y,32,2,red?'#b15c4b':'#d4cbc5');
    }
  }else if(cell===2){
    // A full-height curtain wall reflects the sky across all 34 storeys.
    if(!lamps)shade(0,0,256,256,'#9dbdcf','#467598','#234766','#47697c','#193343');
    const h=256/34;
    for(let j=0;j<34;j++){
      for(let i=0;i<9;i++){
        const x=i*256/9,y=j*h;
        const a=pick();
        if(lamps){
          if(a>.9)rect(x+1,y+1,25,h-1.5,a>.97?'#d5aa6c':'#778a86');
        }else{
          rect(x,y,28,h,a>.72?'#cbe2ef55':'#0d2a403d');
          rect(x,y,2,h,'#9ebbc6');
        }
      }
      rect(0,j*h,256,1,lamps?'#000':'#264157');
    }
  }else if(cell===3){
    if(lamps)return true;
    rect(0,0,256,256,'#938f85');
    for(let y=0;y<256;y+=16)for(let x=0;x<256;x+=32){
      const c=['#cac0ad','#d7d3c5','#cbc8c0','#bfbcaf'][(pick()*4)|0];
      rect(x+.5,y+.5,31,15,c);
      rect(x+.5,y+.5,31,1,'#efe8d7');
    }
  }else if(cell===7){
    rect(0,0,256,256,lamps?'#ffdb98':'#fff5e9');
  }else if(cell===10||cell>=12){
    const [label,ground,ink]=[
      ['화성거리','#ac3434','#ffedbd'],null,['식료품','#94352e','#fff5cf'],
      ['꽃상점','#9e3031','#fff8db'],['약국','#0c726b','#fffef3'],['리발관','#9b3832','#fff7da']
    ][cell-10];
    rect(0,0,256,256,lamps?'#0a0704':ground);
    for(const y of [11,237])rect(0,y,256,6,lamps?'#98673b':'#dab472');
    g.font='900 '+(cell===10?137:184)+'px sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=lamps?'#ffe6b4':ink;g.fillText(label,128,130,cell===10?219:label.length*47);
    if(cell!==10)for(const x of [21,235]){
      const c=lamps?'#e3af61':'#efcf94';
      rect(x-7,122,14,12,c);rect(x-3,97,6,63,c);
      rect(x-1,67,2,122,c);
    }
  }else{
    shade(0,0,256,256,...(lamps?['#51402c','#40301c','#16110b']:['#244555','#538093','#97a7a7','#213943']));
    for(let i=0;i<4;i++){
      const x=i*64;
      rect(x+5,24,55,5,lamps?'#fff5cd':'#dadcc4');
      if(cell!==11&&cell!==5){
        for(let j=0;j<3;j++){
          const y=207-j*39;
          for(let k=0;k<4;k++){
            const h=9+pick()*21;
            const ink=['#a34d34','#d0973a','#e2c994','#676d76','#928579','#6c824d'];
            rect(x+15*k+3,y-h,12,h,lamps?'#b78f57':ink[((j+i)*3+(k>>1)+cell)%6]);
            rect(x+15*k+3,y-h+4,12,4,lamps?'#967847':'#efdebe');
          }
          rect(x,y,64,5,lamps?'#483722':'#aa9a83');
        }
      }else if(cell===5){
        rect(x+2,46,60,154,lamps?'#604631':'#2039487f');
        for(let k=0;k<7;k++)rect(x+3,46+k*9,57,4,lamps?'#8f6a41':'#a2b3ae');
      }
      if(!lamps){
        rect(x,64-i*4,42,29,'#d0d6d734');
        for(let j=0;j<3;j++)rect(x+3+j*12,68-i*4,7,13,'#45697969');
      }
    }
    if(!lamps){
      g.fillStyle='#dbe8ec29';g.beginPath();
      g.moveTo(247,0);g.lineTo(184,0);g.lineTo(18,256);
      g.lineTo(94,256);g.fill();
    }
    for(const x of [1,125,249])rect(x,0,6,256,frame);
    for(const y of [1,44,247])rect(0,y,256,7,frame);
    if(cell===11)rect(0,147,256,7,frame);
  }
  return true;
}
