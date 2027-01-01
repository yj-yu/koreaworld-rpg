// Original pool mosaics and reflections. Cell 1 is the two-tone paving
// visible between the big flume and the pools, 4 and 5 the overflow channel.
export function paintHeritage(g,k,night){
  if(!k||k>13)return false;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(a,b,x,y,c,r)=>{
    g.strokeStyle=c;g.lineWidth=r;g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke();
  };
  const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const word=(s,h,w,c)=>{
    g.save();g.translate(128,130);g.scale(1,h/72);
    g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';
    g.font='900 72px sans-serif';g.fillText(s,0,0,w);g.restore();
  };
  rect(0,0,256,256,'#000');
  if(k<6&&night)return true;
  if(k===1){
    rect(0,0,256,256,'#b17a60');
    for(let j=0;j<12;j++)for(let i=0;i<12;i++){
      const x=256*i/12,y=256*j/12,h=(j*17+i*13+i*j)%4;
      const band=i%3===0||j%3===0;
      rect(x+.45,y+.45,20.5,20.5,band?
        ['#b77456','#bb775d','#be805f','#bc7759'][h]:
        ['#e6b382','#e3ac7b','#e1a673','#e6b083'][h]);
      if(i%3===0&&j%3===0)rect(x+2,y+2,17,17,'#976751');
    }
  }
  if(k===2||k===3){
    const deep=k===3;
    rect(0,0,256,256,deep?'#177ca5':'#37b5c5');
    for(let j=0;j<16;j++)for(let i=0;i<16;i++){
      const x=16*i,y=16*j;
      rect(x+.55,y+.55,15,15,(deep?
        ['#227da9','#237daa','#2888ae','#2885b5']:
        ['#4ac8cb','#46bfca','#49c0c7','#52c6ce'])[(j*i+j*3+i)%4]);
    }
    // A periodic pair of distorted ripple families. All four tile edges
    // use the same phase to avoid a line between adjacent patches.
    for(let d=0;d<2;d++){
      g.save();
      if(d){g.translate(256,0);g.rotate(Math.PI/2);}
      for(let j=-1;j<14;j++){
        const a=j*2*Math.PI/12;
        g.beginPath();
        for(let i=0;i<=96;i++){
          const t=Math.PI*i/48,x=i*256/96;
          const y=j*256/12+6*Math.sin(3*t+2*a)+4*Math.sin(5*t-3*a)+2*Math.sin(t+5*a);
          if(!i)g.moveTo(x,y);else g.lineTo(x,y);
        }
        g.strokeStyle=deep?'rgba(186,231,246,.24)':'rgba(232,253,237,.39)';
        g.lineWidth=1.55+.44*Math.sin(a*5);
        g.stroke();
      }
      g.restore();
    }
  }
  if((k===2||k===3)&&!night){
    for(let i=0;i<245;i++){
      const a=i*6.173,x=(i*107)%244,y=(i*67)%255;
      line(x,y,x+4+3*Math.sin(a),y+Math.cos(1.87*i)*1.45,
        i%4===0?'rgba(237,255,247,.56)':'rgba(4,84,109,.21)',1.1);
    }
  }
  if(k===4){
    rect(0,0,256,256,'#efede3');
    for(let i=0;i<32;i++)rect(i*8,25,3.6,206,'#7b9394');
  }
  if(k===5){
    rect(0,0,256,256,'#ecede8');
    for(let i=0;i<16;i++)for(let j=0;j<8;j++)
      rect(i*16+1,j*32+2,14,28,['#579fc3','#5994b9','#72b9d2','#85c5d8'][(j*i+2*i+j)%4]);
  }
  if(k===6){
    rect(0,0,256,256,night?'#03090b':'#2c697d');
    for(let j=0;j<10;j++)for(let i=0;i<8;i++){
      const x=i*32,y=j*25.6;
      rect(x+1.1,y+1.5,29.8,22.6,night?(i%3===1?'#877147':'#493e2b'):
        ['#80bbc8','#79aab9','#7fabb8','#6ca6b1','#6498a4',
          '#5c91a1','#46859b','#417e92','#366b7c','#396e82'][j]);
    }
  }
  if(k===7||k===8||k===9){
    rect(0,0,256,256,night?'#04151a':'#137fa0');
    for(const y of [11,245])line(0,y,256,y,night?'#415b61':'#9fd5df',4.5);
    word(k===7?'릉라물놀이장':k===8?'탈의실':'7 m    10 m',159,234,night?'#b7d4d4':'#fffef6');
  }
  if(k===13)rect(0,0,256,256,night?'#ffdc9a':'#fbf5d7');
  if(k===12&&!night){
    rect(0,0,256,256,'#efd095');
    for(let i=0;i<2600;i++){
      const x=(i*153+37*Math.sin(i*6))%256,y=(i*717+21*Math.cos(i))%256;
      rect(x,y,1+i%4,1+i%3,['#f3da9c','#dcbc83','#f3daa8','#ebc88b'][i%4]);
    }
  }
  if(k===11&&!night){
    rect(0,0,256,256,'#76c7d3');
    for(let i=0;i<57;i++){
      const x=2+(i*37)%252,y=(i*79)%256,r=2+(i*13)%9;
      rect(x,y,r,11+i%22,['#e5f7ef','#b7f0ed','#399bbb','#69d3de'][i%4]);
      if(i%5===0)circle(x,y,r*.53,'#eaf4df');
    }
    for(let i=0;i<5;i++)rect(i*57+6,0,4,256,'#a6e3e7');
  }
  if(k===10){
    rect(0,0,256,256,night?'#011117':'#1587a2');
    const c=night?'#8f7848':'#ffdf79';
    circle(140,102,49,c);
    for(let j=0;j<4;j++){
      const y=137+j*16;
      for(let i=-2;i<=24;i++){
        const h=y+6*Math.sin(i*.64);
        line(11*i,h,11*i+11,y+6*Math.sin((i+1)*.64),night?'#7294ae':'#d3edec',7);
      }
    }
  }
  return true;
}
