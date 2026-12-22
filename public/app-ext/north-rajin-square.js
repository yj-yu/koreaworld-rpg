// Rajin. Original painted panels share one optional district sheet.
export function paintHeritage(g,cell,lamps){
  if(cell<1||cell>15)return false;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const fill=c=>rect(0,0,256,256,c);
  function gradient(...colors){
    const r=g.createLinearGradient(0,0,0,256);
    colors.forEach((c,i)=>r.addColorStop(i/(colors.length-1),c));
    fill(r);
  }
  function poly(points,c){
    g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.closePath();g.fillStyle=c;g.fill();
  }
  function oval(x,y,w,h,c,a=0){
    g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fillStyle=c;g.fill();
  }
  function label(text,x,y,w,size,c,style='900',font='sans-serif'){
    g.font=style+' '+size+'px '+font;
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(text,x,y,w);
  }
  function bands(n,y,h,base,wave,colour){
    const line=[[0,base]];
    for(let i=0;i<=n;i++)line.push([256*i/n,y+h*(Math.sin(i*.42)+Math.cos(i*.14+wave)+.26*Math.sin(i*1.52))]);
    poly([...line,[256,base]],colour);
  }
  const coal=lamps?'#0b1113':'#27393b',gold=lamps?'#ffdb69':'#e8b546',red=lamps?'#ff7053':'#b0392f';
  if(cell===1||cell===9||cell===14){
    const bank=cell===9,home=cell===14;
    const edge=lamps?'#232526':bank?'#a4c1c5':'#e4ddcb';
    if(lamps){
      if(bank)gradient('#1c2527','#283639','#674724','#a57338');
      else gradient('#b77637','#f8db97','#8a5936','#432d22');
    }else if(bank)gradient('#286384','#8eb4bd','#567b89','#2b495e');
    else gradient('#34484f','#769092','#374954');
    bands(44,164,14,256,2,lamps?'#472a19':'#3f585e');
    if(!bank){
      for(let j=0;j<4;j++)for(const x of [j*11,197+j*11])
        rect(x,0,14,256,j%2?lamps?'#9a5728':'#b5b1a5':lamps?'#d19454':'#e8e5d5');
    }
    if(!lamps)for(const x of [-114,19,86])poly([[x,256],[x+41,256],[x+252,0],[x+209,0]],'#deeff22d');
    for(const x of [0,124,246])rect(x,0,10,256,edge);
    for(const y of [0,bank?180:67,246])rect(0,y,256,10,edge);
    if(home)for(let y=167;y<244;y+=16)rect(0,y,256,6,edge);
  }else if(cell===2){
    gradient(coal,lamps?'#170d08':'#472c20',coal);
    label('남 산 호 텔',128,137,227,147,'#120e0b','italic 900','serif');
    label('남 산 호 텔',128,129,227,147,lamps?'#ffb17a':'#ec875c','italic 900','serif');
  }else if(cell===3){
    // A harbour scene for the outdoor screen and the painting in the twin room.
    gradient('#559bc2','#f4dfb8','#579198','#214760');
    oval(178,69,23,23,'#fff1c4');
    bands(54,108,11,152,1,'#6d8796');
    bands(38,128,8,159,0,'#426472');
    rect(0,152,256,104,'#447484');
    for(let j=0;j<51;j++){
      rect(j*43%247,155+j*17%98,4+j%26,2,j%3?'#6299a2':'#abc5b7');
      if(j<18)rect(150+j*13%29,156+j*5,5+j%17,3,'#dbb978');
    }
    for(const x of [16,54,83]){
      rect(x,111,4,45,'#1a3942');
      poly([[x-10,115],[x+25,88],[x+27,91],[x-7,119]],'#233d44');
      rect(x+23,92,1,29,'#173845');
    }
    poly([[35,184],[158,184],[141,200],[58,200]],'#213139');
    rect(61,163,23,21,'#f5f2de');rect(66,152,6,11,'#294047');
    for(let i=0;i<4;i++)rect(64+5*i,166,3,4,'#46647b');
    for(let i=0;i<3;i++)rect(87+i*18,173,17,10,['#d96838','#b59051','#f2a745'][i]);
    for(const x of [204,219,235])oval(x,x%10*3+188,4,7,'#fff7d1',.6);
  }else if(cell===4){
    // The lamp housings sample three distinct swatches.
    rect(0,0,256,86,lamps?'#6affb0':'#70be8b');
    rect(0,86,256,85,lamps?'#ffdc41':'#eab55e');
    rect(0,171,256,85,lamps?'#ffe9be':'#f6ebcc');
  }else if(cell===5){
    fill('#382925');
    const ink=['#963830','#666a57','#a18954','#d0c19f','#3e6970','#715050','#565972'];
    let s=5169;
    const next=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
    for(let k=1;k<=5;k++){
      const y=k*50;
      for(let x=6;x<243;){
        const h=20+next()*22,b=6+next()*11;
        rect(x,y-h,b-.8,h,ink[Math.floor(next()*ink.length)]);
        rect(x+1,y-h+3,b-3,3,'#d6c09b');
        rect(x+2,y-8,b-5,4,'#e2dbc0');
        if(b>10)rect(x+4,y-h+8,1.8,Math.max(2,h-20),'#dfceb7');
        x+=b;
      }
      rect(0,y,256,6,'#b68453');
    }
  }else if(cell===6||cell===7){
    const cafe=cell===6;
    fill(lamps?'#200f0a':cafe?'#5d3422':'#215152');
    for(const y of [23,225])rect(8,y,240,5,gold);
    label(cafe?'커 피 점':'서 점',128,128,209,124,lamps?'#ffdda3':'#f8ebc6','900','serif');
  }else if(cell===8){
    fill('#99734b');
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      const x=i*62+3,y=j*62+3;
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4;
        oval(x+Math.cos(a)*12,y+Math.sin(a)*12,11,5,(i+j)%2?'#6e3931':'#52684e',a);
        oval(x+Math.cos(a)*16,y+Math.sin(a)*16,6,2,'#d6a76e',a);
      }
      oval(x,y,7,7,'#e6ce95');
    }
  }else if(cell===10){
    gradient(lamps?'#14262a':'#336882',lamps?'#1d2d35':'#79b0c7');
    for(let k=1;k<8;k++)rect(32*k,0,2,256,coal);
    label('황금의 삼각주은행',128,104,241,112,gold);
    label('GOLDEN TRIANGLE BANK',128,190,226,39,red);
  }else if(cell===11){
    fill(lamps?'#130807':'#2b241f');
    label('외 화 교 환',128,126,225,120,red);
    for(let i=0;i<256;i+=13)rect(0,i,256,2,'#220e0880');
  }else if(cell===12){
    fill(lamps?'#211413':'#eadfce');
    for(let i=0;i<5;i++){
      const x=30+49*i;
      oval(x,128,24,98,lamps?'#76bcdf':'#4695ba');
      oval(x,128,21,88,lamps?'#ffecc1':'#f8ead3');
      label('꼬치구이집'[i],x,128,37,97,lamps?'#b02d19':'#b7342e');
    }
  }else if(cell===13){
    gradient(...(lamps?['#ba8540','#eec577','#7a5441']:['#aac6cc','#d7ded1','#607c70']));
    for(let i=0;i<256;i+=8){
      const d=22+Math.sin(i*Math.PI/250)*40;
      rect(i,0,7,d,lamps?'#ffe6a9':'#fbf1d6');
      oval(i,d+9,4,5,lamps?'#fff2cc':'#f1ead4');
    }
    for(const y of [151,170,195,220])for(let x=0;x<262;x+=13)
      poly([[x,y],[x+6,y-11],[x+12,y],[x+6,y+11]],lamps?'#95b1a2':'#509689');
    for(const y of [0,71,238])rect(0,y,256,9,coal);
    for(const x of [0,123,247])rect(x,0,9,256,coal);
  }else{
    fill(coal);
    for(let i=0;i<3;i++){
      const y=i*77+61;
      rect(10,y-38,236,2,gold);
      oval(51,y,34,23,lamps?'#f7d7a1':'#f8e8c4');
      for(let j=0;j<3;j++)oval(39+j*12,y,4,16,i===2?'#a39572':i?'#b85628':'#a14f34',.38);
      label(['꼬치구이','낙지구이','국수'][i],159,y,129,38,lamps?'#ffdfa4':'#fbefda');
    }
  }
  return true;
}
