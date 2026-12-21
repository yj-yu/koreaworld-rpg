// Wall windows repeat in the 8 by 8 grid. Individually modelled
// gallery bays use the whole cell, so mullions stay straight at eye level.
export function paintHeritage(g,k,night){
  if(k<1 || k>15)return false;
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const wash=(x,y,w,h,a,b)=>{
    const c=g.createLinearGradient(x,y,x,y+h);
    c.addColorStop(0,a);c.addColorStop(1,b);box(x,y,w,h,c);
  };
  const pane=(x,y,w,h,n,cols,shop=false)=>{
    const c=w*.047,r=h*.058;
    if(!night){
      box(x,y,w,h,'#5a5d52');
      box(x+c*.24,y+r*.31,w-c*.45,h-r*.5,'#d9d6bc');
    }
    for(let i=0;i<cols;i++){
      const a=x+c+i*(w-c)/cols,b=y+r*1.2,u=(w-c)/cols-c*.7,v=h-2*r;
      if(night){
        if(n%7<2||shop)wash(a,b,u,v,shop?'#dfa969':'#e7bb84',shop?'#593c29':'#775638');
      }else{
        wash(a,b,u,v,n%4===1?'#859894':'#6d7f87',n%3?'#334649':'#4a4b4a');
        if(!shop&&(n+i)%3===1)wash(a+.043*u,b+v*.24,u*.75,v*.76,'#c4c4ab','#86877d');
        box(a,b,u,v*.06,'#373a37');
        box(a,b+v*.054,u*.1,v*.92,'#485457');
      }
      if(!shop || n===0)box(a,b+v*.228,u,r*.81,night?'#000':'#c4c5b7');
    }
  };
  if(k<=3){
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=i*32,y=j*32,n=(i*3+7*j+i*j+5*k)%19;
      if(!night)box(x,y,32,32,n%4===0?'#beb28d':k===3?'#dacfa8':'#aaa684');
      if(k===3)pane(x+6,y+8,19,17,n,2);
      else pane(x+1.5,y+3,k===1?27:20,25,n,k===1?3:2);
    }
  }else if(k===4 || k===10 || k===11 || k===14 || k===15){
    if(!night)box(0,0,256,256,'#696548');
    pane(0,0,256,256,k===10?0:k===14?1:3,k===10?4:k===15||k===4?2:3,k===10||k===4);
    if(k===10){
      for(let i=0;i<2;i++){
        const y=132+i*79;
        for(let j=0;j<4;j++){
          const x=18+61*j;
          for(let l=0;l<3;l++){
            const h=13+((i+2*j+l*3)%4)*7;
            box(x+14*l,y-h,11,h,night?'#68412c':['#c99368','#8d533c','#b6b9a6','#4a6865'][(j+i*3+l)%4]);
            box(x+14*l,y-h+3,11,4,night?'#bf9260':'#ceb888');
          }
        }
        box(8,y,240,6,night?'#211713':'#6b6757');
      }
    }
  }else if(k===5 && !night){
    box(0,0,256,256,'#aaada7');
    for(let j=0;j<8;j++)for(let i=0;i<8;i++)
      box(i*32,j*32,30.7,30.7,(i*2+j)%5?'#f3f0e6':'#e9e4d9');
  }else if((k===6||k===7)&&!night){
    const red='#bd2138',gold='#f6c849';
    box(0,0,256,256,red);
    if(k===7){
      for(const x of [0,208]){
        box(x,0,48,256,'#fcf3db');
        box(x?217:0,0,39,256,'#143d83');
      }
      g.save();g.translate(128,122);g.scale(1,.103);
      g.fillStyle='#fff5e2';g.beginPath();g.arc(0,0,66,0,Math.PI*2);g.fill();
      g.fillStyle=red;g.beginPath();
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5,r=i%2?24:63;
        g.lineTo(-r*Math.cos(a),r*Math.sin(a));
      }
      g.closePath();g.fill();g.restore();
    }else{
      // Gold relief on the narrow red cloth.
      g.save();g.translate(128,122);g.scale(1,.103);
      g.strokeStyle=gold;g.lineWidth=10;g.beginPath();g.arc(5,-15,52,.12,2.93);g.stroke();
      g.rotate(-.72);box(-6,-57,12,130,gold);box(-31,-61,64,20,gold);
      g.rotate(1.44);box(-5,-53,10,122,gold);
      g.rotate(-.72);box(-4,-69,8,134,gold);box(-10,-81,20,33,gold);
      g.restore();
    }
  }else if(k===8||k===9){
    const name=k===8?'공업품상점':'사진관';
    box(0,0,256,256,night?'#120e09':'#6b5744');
    box(3,11,250,234,night?'#211c16':'#f1e3c3');
    g.font='bold 180px sans-serif';g.textAlign='center';g.textBaseline='middle';
    for(let i=0;i<name.length;i++){
      const w=245/name.length;
      g.fillStyle=night?'#634d32':k===9||i<name.length-2?'#b22a2b':'#184979';
      g.fillText(name[i],5+(i+.5)*w,132,w*.96);
    }
  }else if(k===12 && !night){
    box(0,0,256,256,'#615448');box(9,4,238,252,'#547570');
    for(const y of [18,143]){
      box(26,y,204,98,'#72948b');box(30,y+3,196,92,'#52706d');
    }
    box(35,113,26,5,'#b99656');
  }else if(k===13)box(0,0,256,256,night?'#f8b76a':'#f6e9c1');
  return true;
}
