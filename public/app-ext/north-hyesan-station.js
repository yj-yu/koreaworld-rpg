// Original signs and wall patches. Cells 1, 2, 3 and 5 repeat in 8 x 8 bays.
// The same seed chooses occupied rooms for the day and the emission pass.
export function paintHeritage(g,cell,lamps){
  if(!cell)return false;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function shade(x,y,w,h,a,b){
    const t=g.createLinearGradient(0,y,0,y+h);
    t.addColorStop(0,a);t.addColorStop(1,b);rect(x,y,w,h,t);
  }
  function type(text,x,y,size,w,c){
    g.textAlign='center';g.textBaseline='middle';
    g.font='900 '+size+'px sans-serif';g.fillStyle=c;
    g.fillText(text,x,y,w);
  }
  let seed=85961+cell;
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  rect(0,0,256,256,'#000');
  if(cell===1||cell===2){
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=32*i,y=32*j,lit=r()<.34,curtain=r(),open=r();
      if(lamps&&!lit)continue;
      if(!lamps){
        rect(x,y,32,32,'#f2f2ec');
        rect(x+6,y+5,20,21,'#888e88');
        rect(x+6,y+4,20,21,'#fffdf3');
        rect(x+5,y+25,22,1,'#d3d2c3');
      }
      shade(x+8,y+6,16,17,lamps?'#93653e':cell===1?'#476071':'#364554',lamps?'#ffda8b':'#263337');
      if(curtain<.5)rect(x+8,y+6,16,5,lamps?'#865539':'#b3c8c8');
      if(open<.45)rect(x+8,y+6,4,17,lamps?'#674328':'#8298a3');
      rect(x+15,y+6,2,17,lamps?'#080604':'#efefeb');
      rect(x+8,y+11,16,1,lamps?'#080604':'#e4ebea');
    }
  }else if(cell===3||cell===5){
    if(lamps)return true;
    rect(0,0,256,256,cell===3?'#f7f8f1':'#edebe0');
    for(let i=0;i<2700;i++){
      const x=r()*256,y=r()*256;
      rect(x,y,1+r()*3,1+r()*1.7,r()<.54?'#45433613':'#ffffff66');
    }
    if(cell===5)for(let j=0;j<16;j++){
      rect(0,j*16,256,1,'#a6a39e');
      for(let i=0;i<8;i++)rect(32*i+16*(j%2),j*16,1,16,'#c7c4bd');
    }
  }else if(cell===4||cell===6){
    if(!lamps)shade(0,0,256,256,'#6b8a9c','#24323c');
    else if(cell===4)shade(0,0,256,256,'#89512b','#cda165');
    if(!lamps){
      rect(0,131,256,92,'#101c284c');
      rect(0,58,256,3,'#cfd7e048');
      for(let i=0;i<11;i++)rect(244-i*25,90+r()*40,12,123,'#0b182112');
    }
    for(const x of [0,124,248])rect(x,0,8,256,lamps?'#100a05':'#dfe3d9');
    for(const y of [0,58,248])rect(0,y,256,8,lamps?'#100a05':'#e9eddf');
  }else if(cell===7)rect(0,0,256,256,lamps?'#f7ca78':'#fff0bf');
  else if(cell===8||cell===9){
    if(!lamps)shade(0,0,256,256,cell===8?'#edece6':'#376b93',cell===8?'#e0ded4':'#1b4974');
    const label=cell===8?'혜 산 청 년 역':'혜산청년';
    if(!lamps)type(label,130,134,171,231,'#1b293450');
    type(label,128,127,171,231,lamps?(cell===8?'#ef3619':'#aea797'):(cell===8?'#c3271d':'#fffcf2'));
  }else if(cell===10){
    if(!lamps)rect(0,0,256,256,'#175053');
    type('짐보관소',128,128,178,224,lamps?'#d3a566':'#fbf0ce');
  }else if(cell===11){
    if(!lamps)rect(0,0,256,256,'#204760');
    type('표파는곳',128,128,168,228,lamps?'#d3a566':'#fff4e4');
  }else if(cell===12){
    if(lamps)return true;
    shade(0,0,256,256,'#fff7e6','#d9d4c9');
    for(let i=0;i<8;i++){
      rect(i*32,0,3,256,'#9560514a');rect(i*32+3,0,2,256,'#ffffff87');
    }
  }else return false;
  return true;
}
