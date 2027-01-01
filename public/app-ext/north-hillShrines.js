// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintShrine:cell===8?paintShrineEdge:cell===9?paintShrineGate:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Dark, rain-streaked granite. Scattered crusts on the shoulders run
// down the stone in broken vertical tracks. No scan or photo is used.
function paintShrine(g,lamps) {
  g.fillStyle=lamps?'#000':'#808283';
  g.fillRect(0,0,256,256);
  if(lamps)return;
  let seed=468541;
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const spot=(x,y,w,h,c)=>{
    g.fillStyle=c;
    g.beginPath();
    for(let i=0;i<10;i++){
      const a=Math.PI*i/5,r=.66+next()*.47;
      g[i?'lineTo':'moveTo'](x+w*r*Math.cos(a),y+h*r*Math.sin(a));
    }
    g.closePath();
    g.fill();
  };
  for(let i=0;i<301;i++){
    const x=next()*256,y=next()*288-22;
    spot(x,y,next()*18+7,next()*13+10,i%3?'#898988':'#76777a');
  }
  for(let i=0;i<90;i++){
    const x=next()*256,v=next(),y=v*v*87;
    const w=1+next()*6,h=next()*69+9;
    const c=i%7===0?'#6a6d71':i%3?'#9e9d94':'#898886';
    spot(x,y,w,h,c);
    for(let j=0;j<6;j++)spot(x+next()*w-w*.5,y+h*next()+4,.4+next()*w*.41,2+next()*7,j%4?c:'#a2a190');
  }
  for(let i=0;i<202;i++){
    const x=next()*266-7,v=next(),y=v*v*254;
    const n=next(),r=1.8+8.6*n**3;
    const grey=i%7===0,ash=i%5===0;
    spot(x,y,r,r*.78,grey?'#646260':ash?'#c0baaa':'#9e9e8a');
    for(let j=0;j<9;j++){
      const xx=x+(next()-.5)*2*r,yy=y+(next()-.5)*r*1.6;
      spot(xx,yy,r*(.14+.32*next()),r*(.21+.27*next()),
        grey?'#615f62':j%4===0?'#919182':ash?'#faf6e8':j%2?'#c5c4b7':'#d8d8cb');
    }
  }
  for(let i=0;i<116;i++){
    const x=next()*256,y=next()*58;
    spot(x,y,next()*12+2,next()*9+2,i%6?'#bfbfaf':'#666364');
    for(let j=0;j<5;j++)spot(x+next()*14-7,y+next()*12-6,1+next()*4,.9+next()*4,j%3?'#e9e7d2':'#97988d');
  }
  for(let i=0;i<4030;i++){
    g.fillStyle=['#bcbab1','#575758','#676668','#7f7e77','#9b9a99','#656663'][i%6];
    g.fillRect(next()*256,next()*256,.4+next()*1.66,.4+next()*1.56);
  }
  // Vertical hairline fractures are interrupted by grains of quartz.
  for(let i=0;i<7;i++){
    let x=next()*256,y=next()*197;
    for(let j=0;j<12;j++){
      const u=x+(next()-.55)*6,v=y+next()*6;
      g.strokeStyle=j%4?'#6a6967':'#a8a79a';
      g.lineWidth=.76;
      g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
      x=u;y=v;
    }
  }
}

// Weathered stone, a west-field marker and the trace of incised
// columns. No conjectural verse is substituted for damaged writing.
function paintShrineEdge(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  fill(0,0,256,256,lamps?'#000':'#e2ded6');
  if(lamps)return;
  let state=229991;
  const n=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const line=(coords,c,width)=>{
    g.beginPath();g.moveTo(...coords[0]);
    coords.slice(1).forEach(p=>g.lineTo(...p));
    g.strokeStyle=c;g.lineWidth=width;g.stroke();
  };
  for(let i=0;i<116;i++){
    const x=n()*252,h=1+23*n();
    fill(x,0,n()*2.7,h,'#b8b3a8');
    if(x<111)fill(x,142-h,n()*4,h+2,'#aba89d');
  }
  for(let i=0;i<2560;i++){
    fill(n()*256,n()*256,n()*1.42+.5,n()*1.72+.6,['#ada69c','#fcfaf2','#cac6c1','#bcbdb6'][i%4]);
  }
  for(let i=0;i<15;i++){
    const x=9+6.51*i,y=13+n()*11;
    for(let j=0;j<17;j++){
      const v=y+6.27*j;
      if(n()<.22)continue;
      const c=['#b3b0a6','#979285','#cbc8bd','#9a978e'][(i+2*j)%4];
      fill(x,v,2.9,.76,c);
      fill(x+.63+n()*1.66,v-.55,.81,2.74,c);
      fill(x+1.03,v+1.94,2.73,.74,c);
      if(j%2)fill(x+1.98,v+1.52,.76,2.06,c);
    }
  }
  line([[105,97],[92,100],[91,106],[62,114],[48,114],[39,119],[38,123],[24,128],[20,133],[3,136]],'#a29c90',.88);
  line([[39,120],[36,112],[20,104],[14,105]],'#a9a395',.68);
  fill(113,0,114,145,'#efeee8');
  fill(118,5,104,135,'#d3d2cc');fill(119,6,102,133,'#f3f3ed');
  g.fillStyle='#424443';g.textAlign='center';g.textBaseline='middle';
  g.font='bold 15px "Noto Serif CJK KR", serif';
  g.fillText('서 부 도',170,26);
  fill(129,38,82,1.33,'#757675');
  for(let j=0;j<12;j++){
    const x0=130+(j%5?0:3);
    const end=j===11?168:j===4?191:j===9?179:208;
    for(let i=x0;i<end;i+=3.76){
      if(n()<.19)continue;
      const c=n()>.12?'#858480':'#6a6b64',y=44+j*6.74;
      fill(i,y,2.76,.87,c);
      fill(i+1+n(),y-.46,.85,2.41,c);
      fill(i+n(),y+1.92,2.03,.79,c);
      if(n()>.5)fill(i+n(),y+3.21,2.21,.71,c);
    }
  }
  fill(126,131,88,.75,'#b5b0a5');
  for(let i=0;i<117;i++)fill(122+n()*95,8+n()*129,n()*1.4,.9,'#d9d7cd');
  // Worn masonry below the wood. Billows, seams and a line of raised lotus petals.
  for(let i=0;i<24;i++){
    const x=129+5.29*i;
    const h=5+n()*30;
    fill(x,151,1+n()*4,h,'#c3c1b9');
    fill(x+1.4,246-h,n()*3,h,'#b1afa3');
  }
  for(let i=0;i<5;i++){
    const y=150+i*24;
    fill(128,y,129,1.4,'#979489');
    fill(128,y+1.6,129,.9,'#f6f4ed');
    for(let j=0;j<2;j++){
      const x=141+j*66+(i%2)*32;
      fill(x,y+1.6,1.64,22.4,'#9d998f');
    }
  }
  fill(228,0,28,142,'#aaa699');
  for(let i=0;i<6;i++){
    const y=14+23*i;
    line([[229,y],[236,y-8],[245,y-9],[252,y],[244,y+8],[236,y+8],[229,y]],'#646257',2.7);
    line([[230,y],[237,y-6],[244,y-6],[249,y],[244,y+6],[237,y+6],[230,y]],'#e9e4d5',2.56);
    line([[233,y],[247,y]],'#817d6e',1.3);
  }
}

// Fine grit, marked bark, evergreen needles, summer crowns and sod.
function paintShrineGate(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  fill(0,0,256,256,lamps?'#000':'#d1c6b7');
  if(lamps)return;
  let state=954887;
  const n=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const chip=(x,y,w,h,c)=>{
    g.beginPath();
    g.moveTo(x-w,y);g.lineTo(x-w*.3,y-h);g.lineTo(x+w*.8,y-h*.4);g.lineTo(x+w,y+h*.23);
    g.lineTo(x+.2*w,y+h);g.lineTo(x-.8*w,y+h*.63);g.closePath();g.fillStyle=c;g.fill();
  };
  for(let i=0;i<536;i++)chip(n()*256,n()*103,3+n()*9,n()*4+1,i%3?'#d9d1c1':'#c9c1b4');
  for(let i=0;i<1577;i++){
    const x=256*n(),y=n()*102,w=.27+n()**3*2.68;
    chip(x,y,w,w*.82,i%4?'#9d998f':'#877d72');
    chip(x,y-.55,w*.88,w*.72,i%2?'#e8dfd2':'#c4bdb5');
  }
  fill(0,108,75,148,'#b3a08c');fill(77,108,88,68,'#c6c6b6');
  fill(164,108,92,68,'#9eab93');fill(76,178,180,78,'#c0bda5');
  for(let i=0;i<413;i++){
    const x=n()*72,y=107+n()*145;
    const h=n()*8+2;
    fill(x,y,n()*3+.8,h,['#675f58','#8c7d72','#c7b8a7','#a09384'][i%4]);
    fill(x+1,y+1,.75,h*.85,'#cec2ae');
  }
  for(let i=0;i<1307;i++){
    const w=1.4+n()*2.6;
    const c=['#eeefcf','#dedecb','#a5a692','#8e9584','#ceceb5'][i%5];
    if(i<850)chip(80+83*n(),109+65*n(),w,.46*w,c);
    else chip(78+178*n(),181+72*n(),w*2,w,c);
  }
  for(let i=0;i<730;i++){
    const x=167+n()*87,y=109+n()*67;
    g.beginPath();g.moveTo(x,y);g.lineTo(x-1+n()*8,y-5+n()*4);
    g.strokeStyle=['#c2c9a5','#858e70','#dce0b8','#b0b89a'][i%4];
    g.lineWidth=.98;g.stroke();
  }
  for(let i=0;i<1024;i++)fill(81+174*n(),182+72*n(),.7,1.2+n()*1.71,i%2?'#a49f85':'#ece6cf');
}
