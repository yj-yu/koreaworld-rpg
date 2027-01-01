// Chongchun Street hotels. Each bay has a matching night mask. All
// lettering and park scenes are drawn here, without downloaded images.
export function paintHeritage(g,cell,lamps){
  if(!cell)return false;
  function box(x,y,w,h,c){
    g.fillStyle=c;
    g.fillRect(x,y,w,h);
  }
  function line(x,y,u,v,c,w=1){
    g.strokeStyle=c;g.lineWidth=w;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  function disk(x,y,r,c){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  let random=cell*379;
  const rnd=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
  const warm='#ffc476',pale='#fff2ca';
  function tiles(sx,sy,grout){
    box(0,0,256,256,grout);
    for(let i=0;i<256;i+=sx)for(let j=0;j<256;j+=sy){
      const grey=225+Math.floor(rnd()*31);
      box(i+.4,j+.4,sx-.65,sy-.65,'rgb('+grey+','+grey+','+grey+')');
    }
  }
  if([1,2,6,7].includes(cell)){
    // Grey-green ribbon windows at the Youth Hotel, recessed balconies
    // under the half-round bays at Sosan. Eight storeys per repeat.
    const youth=cell<=2,far=cell===2||cell===7;
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=i*32,y=j*32,lit=rnd(),curtains=rnd();
      const width=youth?(far?16:30):24,l=x+16-width/2;
      const opening=youth?11.5:15;
      if(lamps){
        if(lit>.71)box(l+1,y+3,width-2,opening,lit>.92?'#a1babc':curtains>.58?'#f4ad5c':'#e7bf86');
      }else{
        box(x,y,32,32,youth?'#9ab0a6':'#bd7761');
        box(l,y+1,width,30,youth?'#625b59':'#513e3f');
        box(l,y+3,width,opening,lit>.63?'#5d6b71':'#37464e');
        box(l+1,y+3,width*.52,opening,curtains>.4?'#675e59':'#4a5964');
        if(curtains>.53)box(l+1,y+3,width*curtains*.59,opening,curtains>.8?'#999089':'#84756a');
        box(l,y+2,width,1.5,'#21272c');
        box(l,y+3+opening,width,1.6,'#303036');
        box(l,y+opening+5,width,12,youth?'#695e5b':far?'#c17e69':'#79645e');
        box(l,y+opening+5,width,1.2,youth?'#817875':'#ecc2a3');
        if(youth&&far)box(x+23.8,y,3.4,32,'#647d77');
      }
      if(!youth||!far)box(x+15.35,y+2,1.2,opening+1,lamps?'#000':'#b1aaaa');
    }
    return true;
  }
  if(cell===3||cell===5||cell===13){
    if(!lamps){
      if(cell===5)tiles(6.4,12.8,'#b7acab');
      else if(cell===13)tiles(32,16,'#a69890');
      else tiles(8,8,'#a6aba5');
    }
    return true;
  }
  if(cell===4||cell===14){
    for(let i=0;i<4;i++){
      const x=i*64,light=[rnd(),rnd(),rnd()][i%3];
      if(lamps)box(x+2,8,60,239,light>.73?'#d1aa7a':'#755b43');
      else{
        const glass=g.createLinearGradient(0,0,0,252);
        glass.addColorStop(0,'#282e32');glass.addColorStop(.53,'#687578');glass.addColorStop(1,'#373f3c');
        box(x,0,64,256,glass);
        if(cell===14||light>.846)for(let k=0;k<8;k++){
          box(x+k*8,5,8,244,k%2?'#85756c':'#9a8581');
          box(x+k*8,6,1.5,242,'#63575b');
        }
        box(x,0,3,256,'#242a29');box(x+3,0,1,256,'#b8b0a6');
      }
      box(x,43,64,4,lamps?'#110d0b':'#383b3b');
      box(x,235,64,3,lamps?'#000':'#444a49');
    }
    return true;
  }
  if(cell===8||cell===9){
    const red=cell===9,ko=red?'서산호텔':'청년호텔';
    const ink=red?'#eccc78':'#6a3823';
    if(!lamps){
      box(0,0,256,256,red?'#a6664e':'#d5d5d2');
      if(red){
        for(let i=0;i<256;i+=3)box(i,0,.45,256,'#935744');
        for(let i=0;i<256;i+=8)box(0,i,256,.5,'#844a3c');
      }
    }
    function type(word,y,size,spread){
      g.save();g.textAlign='center';g.textBaseline='middle';
      g.font='bold '+size+'px serif';
      const w=g.measureText(word)?.width || spread;
      g.translate(128,y);g.scale(spread/w,1);
      if(!lamps){
        g.fillStyle=red?'#4e3023':'#a2968f';
        g.fillText(word,4,5);
      }
      g.fillStyle=lamps?(red?warm:'#dfad76'):ink;g.fillText(word,0,0);
      g.restore();
    }
    if(red){
      g.save();g.translate(42,43);
      g.scale(1,1.386);
      const gold=lamps?warm:ink;
      disk(0,0,19.51,gold);disk(0,0,16.84,lamps?'#000':'#673d27');
      box(-31,-8,62,16,gold);box(-29,-6,58,12,lamps?'#060400':'#492e22');
      g.fillStyle=gold;g.font='bold 11px sans-serif';g.textAlign='center';g.fillText('SOSAN',0,4);
      g.restore();
    }
    if(red)g.translate(42,26);
    type([...ko].join(' '),red?121:77,red?43:100,red?127:199);
    type(red?'SOSAN HOTEL':'CHONGNYON HOTEL',red?163:181,red?23:49,red?94:201);
    if(red)g.translate(-42,-26);
    return true;
  }
  if(cell===10){
    // A little landscape panel at the revolving entrance.
    if(!lamps){
      const sky=g.createLinearGradient(0,18,0,244);
      sky.addColorStop(0,'#dfd3b1');sky.addColorStop(.56,'#a3bdc0');sky.addColorStop(1,'#beb279');
      box(0,0,256,256,sky);
      for(let i=0;i<38;i++){
        const x=rnd()*264,y=120+rnd()*80,r=16+rnd()*32;
        disk(x,y,r,y>150?'#637959':'#88a28b');
      }
      line(0,237,255,129,'#dad1af',19);
      line(146,252,61,177,'#e8dab2',12);
      box(119,63,34,92,'#a87152');box(153,63,11,92,'#764234');
      for(let i=0;i<12;i++)box(124,69+i*7,25,3,'#625d51');
      box(88,149,96,17,'#b78168');box(87,149,94,4,'#d2b38b');
      for(let i=0;i<48;i++)disk(rnd()*256,205+rnd()*57,5+rnd()*9,i%2?'#717e43':'#87945a');
      for(let i=0;i<4;i++)box(0,3+i*5,256,1,'#e9dfc4');
    }
    return true;
  }
  if(cell===15){
    // The 2015 photograph shows a flag above the porch and lettering
    // on a red cloth panel. The bottom strip lights both entrance soffits.
    if(lamps)box(0,215,256,41,pale);
    else{
      box(0,0,256,256,'#f6f4ef');
      box(0,0,256,114,'#244578');box(0,19,256,76,'#fbf5ed');box(0,23,256,68,'#ba2338');
      disk(87,57,28,'#fff9f2');
      g.fillStyle='#ba2338';g.beginPath();
      for(let i=0;i<10;i++){
        const t=i*Math.PI/5,r=i%2?10.3:25.72;
        g[i?'lineTo':'moveTo'](87+r*Math.sin(t),57-r*Math.cos(t));
      }
      g.closePath();g.fill();
      const dye=g.createLinearGradient(0,162,256,131);
      dye.addColorStop(0,'#c61242');dye.addColorStop(.23,'#f23456');
      dye.addColorStop(.7,'#d92140');dye.addColorStop(.97,'#d1bedc');
      box(0,118,256,91,dye);
      const words='원수님 따라 하늘땅 끝까지';
      g.save();g.fillStyle='#302045';g.strokeStyle='#fff6ef';g.lineWidth=7;
      g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
      g.font='italic bold 56px serif';g.translate(126,165);
      g.scale(235/(g.measureText(words)?.width||610),1);
      g.strokeText(words,0,0);g.fillText(words,0,0);
      g.restore();
    }
    return true;
  }
  if(cell===11){
    box(0,0,256,256,lamps?'#d59261':'#f2ecde');
    if(lamps){
      box(159,0,32,256,'#fa4bb1');box(191,0,32,256,'#93f365');box(223,0,33,256,'#ffd664');
    }
    return true;
  }
  if(cell===12){
    box(0,0,256,256,lamps?'#4d371b':'#273a40');
    if(!lamps){
      for(let i=0;i<30;i++)box(rnd()*256,75+rnd()*86,2+rnd()*11,84,rnd()>.6?'#425049':'#2e423c');
      box(0,217,256,39,'#675e54');
    }
    for(let i=0;i<6;i++)box(15+42*i,26,29,4,lamps?warm:'#8a8781');
    return true;
  }
  return false;
}
