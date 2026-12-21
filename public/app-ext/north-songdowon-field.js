// One set of day colours and aligned lamp masks for the camp field.
export function paintHeritage(g,k,night){
  if(!k || k>15 || k===10)return false;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function dot(x,y,r,c){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  }
  function poly(c,points){
    g.fillStyle=c;g.beginPath();g.moveTo(...points[0]);
    for(const p of points.slice(1))g.lineTo(...p);
    g.closePath();g.fill();
  }
  function label(s,y,f,w,c){
    g.fillStyle=c;g.font='bold '+f+'px sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.fillText(s,128,y,w);
  }
  const gradient=(...shades)=>{
    const shade=g.createLinearGradient(0,0,0,256);
    shades.forEach((c,i)=>shade.addColorStop(i/(shades.length-1),c));
    rect(0,0,256,256,shade);
  };
  let seed=631+k;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  if(night)rect(0,0,256,256,'#000');
  if(k===1 || k===2){
    if(!night)rect(0,0,256,256,k===1?'#abc4c2':'#ede6d5');
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*32,y=j*32,b=rand();
      if(night){
        if(b<.31)rect(x+4,y+4,24,22,b<.22?'#907647':'#50452e');
        rect(x+14,y+4,2,22,'#190f0b');
      }else{
        rect(x+1,y+1,30,29,k===1?'#899f9c':'#aec5cc');
        rect(x+3,y+3,26,24,b<.45?'#365265':'#496678');
        rect(x+4,y+11,24,14,b<.5?'#526d78':'#395467');
        rect(x+14,y+3,2,24,'#a9bbb9');
        rect(x+1,y+28,30,2,'#e9eadd');
      }
    }
  }
  if(k===3 || k===8){
    if(!night)rect(0,0,256,256,'#46585f');
    if(k===8)rect(2,2,252,252,night?'#ffedbd':'#f1f1e4');
    else for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const x=36+61*i,y=48+81*j;
      dot(x,y,29,night?'#624f32':'#c7cec4');
      dot(x,y,22,night?'#fff0c3':'#f2ebd0');
      dot(x,y,14,night?'#fffad9':'#e9e8dc');
    }
  }
  if(k===4){
    if(night)gradient('#062d3b','#0b4556','#0e3442');
    else gradient('#37bbd0','#69d3e2','#43bcdb','#389fbd');
    for(let i=0;i<=8;i++){
      rect(i*32-1.6,0,3.2,256,night?'#092431':'#278baa');
      rect(0,i*32-1.16,256,2.32,night?'#0c3446':'#2e95ad');
    }
    if(!night)for(let i=0;i<32;i++)rect(i*8+1,0,1,256,'#ffffff28');
  }
  if(k===5 && !night){
    rect(0,0,256,256,'#c4cac7');
    for(let j=0;j<4;j++)for(let i=0;i<17;i++)rect(i*15.35,j*64,14.51,60.02,'#f1eae0');
    rect(0,12,256,11,'#9c5a49');
  }
  if(k===6){
    // A painted sea, a lighthouse, two sails and a flight of gulls.
    gradient(...(night?['#020913','#1c364f','#533d27']:['#3071a3','#86c9dd','#f9d793']));
    g.save();g.translate(168,105);g.scale(.391,1);
    dot(0,0,32,night?'#897041':'#f6cc73');
    g.restore();
    poly(night?'#07121a':'#4a8191',[[0,97],[66,141],[113,125],[175,151],[256,123],[256,176],[0,177]]);
    rect(0,152,256,104,night?'#06151f':'#246383');
    for(let i=0;i<170;i++)rect(rand()*256,153+rand()*101,1+rand()*24,rand()*2,night?'#172a35':'#9bcacc97');
    poly(night?'#05080a':'#254651',[[0,109],[39,154],[88,178],[0,194]]);
    for(let j=0;j<3;j++)rect(31-j,71+21*j,11+2*j,22,night?'#152537':j%2?'#cc4e3b':'#f9edcf');
    rect(29,58,15,13,night?'#ffe59e':'#ffd66e');
    poly(night?'#09080b':'#ad4130',[[24,58],[36,44],[48,58]]);
    for(const [x,y] of [[126,178],[203,211]]){
      poly(night?'#27363f':'#f8f5d1',[[x,y-54],[x-14,y],[x+1,y]]);
      poly(night?'#211713':'#dc6043',[[x+3,y-38],[x+5,y],[x+13,y]]);
      poly('#172833',[[x-18,y+2],[x+17,y+2],[x+13,y+8],[x-11,y+8]]);
    }
    for(let i=0;i<5;i++){
      const x=62+i*21,y=42+12*Math.sin(i*3.6);
      poly(night?'#243440':'#fcf3dd',[[x-6,y-4],[x,y+1],[x+8,y-4],[x,y+5]]);
    }
  }
  if(k===7 && !night){
    for(let j=0;j<8;j++){
      const y=224-32*j;
      rect(0,y,256,32,j%2?'#9b3935':'#923633');
      g.save();g.translate(128,y+16);g.scale(8.11,1);
      g.font='bold 26px sans-serif';g.fillStyle='#fff3d6';
      g.textAlign='center';g.textBaseline='middle';
      g.fillText(String(j+1),0,0);
      g.restore();
    }
  }
  if(k===9 && !night){
    rect(0,0,256,256,'#d8e4dd');
    rect(3,3,250,250,'#2d5c52');rect(11,11,234,234,'#cadbd3');
    rect(76,124,104,104,'#965344');rect(83,132,90,88,'#d2e2d7');
  }
  if(k===11){
    if(!night)rect(0,0,256,256,'#2a696e');
    label('실내체육관',129,104,227,night?'#f5d890':'#fbeeca');
  }
  if(k===12 && !night){
    rect(0,0,256,256,'#f2f0e3');
    dot(128,128,112,'#3687a5');dot(128,128,93,'#ede4bd');
    for(let j=0;j<3;j++){
      const a=j*2*Math.PI/3;
      poly(['#c24840','#458682','#e69e4a'][j],[[128,128],[128+87*Math.cos(a),128+87*Math.sin(a)],[128+81*Math.cos(a+1.26),128+81*Math.sin(a+1.26)]]);
    }
  }
  if(k===13){
    gradient(...(night?['#061324','#14242d']:['#426b8b','#65adc2']));
    for(let i=0;i<6;i++)poly(night?'#0d3037':'#c5e4d8',[[0,7+i*43],[256,34+i*43],[256,39+i*43],[0,11+i*43]]);
  }
  if(k===14 && !night){
    rect(0,0,256,256,'#24292c');
    for(const [x,y,r] of [[128,75,67],[128,197,51]]){
      dot(x,y,r,'#5a6160');dot(x,y,r-6,'#222628');dot(x,y,r*.47,'#3b4343');
    }
  }
  if(k===15){
    rect(0,0,256,256,night?'#131c0e':'#f2f6df');
    if(!night)for(let j=0;j<2000;j++)rect(256*rand(),256*rand(),1.2,3.2,j%2?'#d4debb':'#f5f5ec');
  }
  return true;
}
