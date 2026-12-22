// Original painted signs and exhibit panels for the square at Sinuiju.
export function paintHeritage(g,cell,lamps){
  if(cell<1||cell>15)return false;
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function stroke(x,y,u,v,w,c){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  function label(s,x,y,w,h,color){
    g.font='900 '+h+'px sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=color;g.fillText(s,x,y,w);
  }
  function grad(...tones){
    const c=g.createLinearGradient(0,0,0,256);
    tones.forEach((t,j)=>c.addColorStop(j/(tones.length-1),t));
    rect(0,0,256,256,c);
  }
  if(cell===11){
    // Save the strip below the shelves for pendant lights and reading lamps.
    rect(0,0,256,230,lamps?'#201409':'#443527');
    rect(0,230,256,26,lamps?'#ffe1a5':'#fff3c8');
    if(lamps)return true;
    const ink=['#735445','#7d3927','#395464','#48736a','#a99654','#606044','#925449','#969885'];
    let seed=834;
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    for(let i=0;i<4;i++){
      const base=i*57+53;
      for(let j=4;j<251;){
        const width=4+Math.floor(rand()*8),h=27+Math.floor(rand()*23);
        rect(j,base-h,width,h,ink[Math.floor(rand()*8)]);
        rect(j+1,base-h,width-1,2,'#c4a878');
        rect(j+1,base-14,width-2,6,'#d4ccb3');
        if(width>6)for(let k=0;k<4;k++)rect(j+2,base-h+6+k*3,width-5,1,'#ece0c4');
        j+=width+1+(rand()<.046?4:0);
      }
      rect(0,base,256,4,'#bc8b5a');
    }
    return true;
  }
  if(cell===1||cell===10){
    const warm=cell===10;
    if(lamps)grad(warm?'#e8aa64':'#785028','#ae6632',warm?'#efa053':'#7b4e27');
    else grad(warm?'#526968':'#2c4144','#869e9c','#b1c3bd','#324d51');
    for(let i=0;i<8;i++){
      rect(4+i*31,104-(i%4)*11,18,152+(i%4)*11,lamps?'#774221':'#4c686a');
      if(!lamps)stroke(36*i-20,185,36*i+64,81,3,'#93a8a5');
    }
    if(warm)for(const x of [0,194])for(let j=0;j<5;j++)
      rect(x+j*13,0,14,256,j%2?lamps?'#a3572e':'#ccad83':lamps?'#b9703b':'#e6cda2');
    const ink=lamps?'#3d2a20':'#2e4747';
    for(const x of [0,123,247])rect(x,0,9,256,ink);
    for(const y of [0,75,248])rect(0,y,256,8,ink);
    return true;
  }
  const signs={
    2:['평안북도혁명사적관','',0],
    3:['신의주정거장려관','',1],
    4:['평안북도도서관','',2],
    5:['압록강 철교','모형',0],
    9:['강을 오가는 배','모형',0],
    12:['접수','',1],
    13:['식사실','',1],
    14:['자료실','',2],
    15:['열람실','',2]
  };
  if(signs[cell]){
    const [s,detail,k]=signs[cell],small=cell>11;
    const fg=lamps?'#faca79':['#f9de8e','#fff0c5','#ffedbf'][k];
    const ink=lamps?'#321b12':['#69291e','#20414b','#554533'][k];
    rect(0,0,256,256,ink);
    for(const y of [12,237])rect(5,y,246,6,lamps?'#825023':'#c6a064');
    for(const x of [6,248])rect(x,16,3,222,lamps?'#825023':'#c6a064');
    const b=detail?91:128,size=detail?114:small?148:163;
    label(s,129,b+8,227,size,lamps?'#7e3d1c':'#282820');
    label(s,128,b,227,size,fg);
    if(detail)label(detail,128,188,118,61,fg);
    return true;
  }
  if(lamps)return true;
  // Three different views of the lower Amnok basin.
  grad('#7ca5bb','#f4e6ca','#d3a66c');
  const ridge=(h,d,start,c)=>{
    g.beginPath();g.moveTo(-1,256);
    for(let x=0;x<=256;x+=3){
      const y=h+d*Math.sin(x*.049+start)+d*.32*Math.sin(x*.111-start)+Math.sin(x*.323+start)*3;
      g.lineTo(x,y);
    }
    g.lineTo(260,256);g.fillStyle=c;g.fill();
  };
  ridge(89,17,cell*2,'#8e9c99');
  ridge(113,12,cell,'#597c77');
  ridge(126,10,cell*4,'#355855');
  rect(0,137,256,119,'#6b989e');
  for(let i=0;i<76;i++)rect((i*67+cell*13)%256,139+i*43%116,10+(i%6)*4,i%2+1,i%4?'#8eb0aa':'#ede1c1');
  if(cell===6){
    for(let x=-18;x<270;x+=49){
      rect(x-3,127,7,41,'#826f54');
      stroke(x,125,x+24,93,4,'#343c37');
      stroke(x+24,93,x+49,125,4,'#343c37');
      stroke(x,93,x+49,93,5,'#343c37');
    }
    rect(0,123,256,7,'#282c2e');
  }else if(cell===7){
    for(let j=0;j<14;j++){
      const y=61+(j*43)%58;
      rect(j*19,y,17,139-y,'#ddc4a1');
      for(let r=y+4;r<133;r+=10)rect(j*19+3,r,11,4,'#685f52');
    }
    rect(0,137,256,7,'#525c43');
  }else{
    for(let j=0;j<3;j++){
      const x=18+68*j,y=173+j%2*23;
      rect(x,y,55,11,'#512d23');rect(x+5,y-16,44,16,'#ede2c1');
      rect(x+9,y-12,36,5,'#395b5d');rect(x+26,y-37,4,22,'#4b3b34');
    }
  }
  for(let i=0;i<19;i++)stroke(i*13,258,i*13+6,222+(i*17)%26,4,'#726a39');
  return true;
}
