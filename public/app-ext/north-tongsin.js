// Details on the two banks of the Tongsin drive facing the river.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintTongsin:cell===8?paintInstitute:cell===9?paintPortico
    :cell===11?paintTin:cell===13?paintTongsinCafe:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Muted orange reveals, white aprons, occasional curtained or enclosed bays.
// Both passes use the same hashes so a lit window stays inside its frame.
function paintTongsin(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const x=i*32,y=j*32,seed=(i*113+j*39+i*j*5+3)%47;
    const patio=seed===5||seed===18||seed===41;
    const light=seed===1||seed===4||seed===8||seed===20||seed===37;
    if(lamps) {
      if(light)rect(x+4,y+5,seed===4?10:23,15,seed%3?'#ceae79':'#a1a095');
      if(seed===1)rect(x+15,y+5,1.6,15,'#281f1a');
      continue;
    }
    rect(x,y,32,32,'#ebe6dc');
    rect(x,y,32,21,patio?'#dad8d1':'#a96549');
    rect(x+1.5,y+1,29,20,seed%4?'#ca8156':'#b67154');
    rect(x+3,y+4,26,17,'#c5bbab');
    rect(x+4,y+5,23,16,seed%3?'#42494e':'#53626a');
    if(seed%7===2)rect(x+4,y+7,10,14,'#b4a392');
    if(seed%8===3)rect(x+17,y+6,10,15,'#817c70');
    if(seed%9===8)rect(x+4,y+5,10,16,'#292727');
    rect(x+15,y+5,1.5,16,'#d9d0bd');
    rect(x+3,y+9,25,1,'#9b968a');
    rect(x+1,y,30,5,'#2c242055');
    if(patio){
      for(let a=0;a<4;a++)rect(x+1+7.7*a,y+1,6.7,20,a%2?'#7b888e':'#617078');
      rect(x+1,y+5,30,1.5,'#efe7d6');
    }
    rect(x,y+20,32,1.3,'#faf4e6');
    rect(x,y+21.3,32,8.7,seed%3?'#eeeae0':'#e6e1db');
    rect(x,y+30,32,2,'#b3aca3');
    rect(x,y+22,1,8,'#c5bdb1');
  }
}
function paintInstitute(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const x=i*32,y=j*32,v=(37*i+73*j+i*j*53)%61;
    if(lamps){
      if(v===16||v===4||v===38||v===40||v===7)fill(x+9,y+8,14,16,v%2?'#dbaf7c':'#b7cacc');
      continue;
    }
    fill(x,y,32,32,v%2?'#e9dfc8':'#eae0c8');
    fill(x+2,y,28,32,'#dacfb7');
    fill(x+4,y,24,32,'#eee3ce');
    fill(x+7,y+6,18,20,'#bdae99');
    fill(x+8,y+6,16,19,'#fff5df');
    fill(x+9,y+7,14,17,['#63564f','#4e5152','#515455','#635d58','#434749'][v%5]);
    fill(x+9,y+7,14,2.5,'#27252561');
    if(v%4===1)fill(x+9,y+9,6.5,15,'#9e998d');
    if(v%5===0)fill(x+17,y+11,5,13,'#7b7874');
    fill(x+15.3,y+7,1.5,17,'#d8d0c1');
    fill(x+9,y+12,14,1.4,'#d2cdbd');
    fill(x+6,y+25,20,1,'#f9eada');
    fill(x+6,y+26,20,1.6,'#c3bba4');
  }
}
function paintPortico(g,lamps,art){
  if(!art)return;
  if(lamps)g.globalAlpha=.23;
  g.drawImage(art,0,0,art.width/2,art.height,0,0,256,256);
}
function paintTin(g,lamps){
  if(lamps)return;
  for(let i=0;i<48;i++){
    const x=i*256/48;
    g.fillStyle=['#829379','#788a6d','#819075','#7f8f75','#7b8d74'][i%5];
    g.fillRect(x,0,6.3,256);
    g.fillStyle='#57644f';g.fillRect(x,0,1,256);
    g.fillStyle='#96a485';g.fillRect(x+1,0,.9,256);
  }
  for(let j=0;j<8;j++){
    g.fillStyle='#677961';
    g.fillRect(0,j*32,256,1);
  }
}

// Uses from the two map points. Colours, lettering and displays are estimates.
function paintTongsinCafe(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const oval=(x,y,rx,ry,c)=>{
    g.fillStyle=c;
    g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
  };
  g.textAlign='center';
  g.textBaseline='middle';
  g.font='bold 36px "Noto Serif CJK KR", Batang, serif';
  for(let i=0;i<2;i++){
    const y=i*58;
    rect(0,y,256,58,lamps?'#291d16':i?'#135255':'#782825');
    for(const j of [8,49])rect(8,y+j,240,1.6,lamps?'#72553b':'#dab564');
    g.fillStyle=lamps?'#ddb979':'#fff2b9';
    g.fillText((i?'국수집':'식당').split('').join(i?' ':'   '),141,y+29,189);
    const c=lamps?'#a67c55':'#f7d381';
    oval(39,y+30,15,9,c);
    rect(22,y+21,34,9,lamps?'#291d16':i?'#135255':'#782825');
    oval(39,y+29,16,2,c);
    rect(32,y+39,14,2,c);
    for(let j=0;j<3;j++) {
      const x=33+j*6;
      g.beginPath();g.moveTo(x,y+26);
      g.bezierCurveTo(x+5,y+21,x-7,y+19,x+1,y+14);
      g.strokeStyle=c;g.lineWidth=1.7;g.stroke();
    }
  }
  rect(0,118,256,138,lamps?'#714529':'#38525d');
  rect(0,156,256,61,lamps?'#c2874b':'#635949');
  const dim=lamps?'#060503':'#212e32';
  for(const x of [64,192]){
    rect(x-2,118,4,44,dim);
    oval(x,163,16,8,lamps?'#ffe2ac':'#ebdfc1');
    rect(x-41,198,82,50,dim);
    for(const side of [-1,1]){
      oval(x+side*34,211,17,10,dim);
      rect(x+side*34-17,211,34,45,dim);
    }
    oval(x,205,51,8,lamps?'#7f512e':'#b69276');
    for(const j of [-1,1]){
      oval(x+22*j,202,10,6,lamps?'#bba57c':'#cbc2ae');
      oval(x+22*j,199,11,2,dim);
    }
  }
  if(!lamps)rect(0,134,256,84,'#6c909e48');
}
