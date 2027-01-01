// Wall and sign artwork for Hyesan. The two lighting passes choose the
// same curtains, open casements and rows of occupied flats.
export function paintHeritage(g,cell,lamps){
  if(!cell||cell>15)return false;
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
  let seed=178331+cell;
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  rect(0,0,256,256,'#000');
  if(cell===1||cell===2||cell===12){
    const narrow=cell===1;
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=32*i,y=32*j,lit=r()<(narrow?.18:.29),curtain=r(),open=r();
      if(lamps&&!lit)continue;
      const w=narrow?12:19,u=x+16-w/2;
      if(!lamps){
        rect(x,y,32,32,narrow?'#e9e5da':'#fafbf3');
        rect(u-2,y+6,w+4,21,'#908e84');
        rect(u-2,y+5,w+4,21,'#fffcef');
        rect(u-3,y+25,w+6,1,'#d1cfc5');
      }
      shade(u,y+6,w,18,lamps?'#b58048':narrow?'#394549':'#495f6c',lamps?'#fbdf95':'#222e36');
      if(!narrow){
        rect(u,y+6,w,2+curtain*7,lamps?'#845428':'#adbec4');
        if(open<.48)rect(u,y+6,4,18,lamps?'#684227':'#7498a1');
      }
      rect(x+15,y+6,2,18,lamps?'#100806':'#efece0');
      if(cell!==1)rect(u,y+12,w,1,lamps?'#120a04':'#fbfbec');
      if(cell===12&&!lamps){
        rect(x,y+24,32,7,'#b6b9b8');rect(x,y+24,32,1,'#e7eff3');
        rect(x,y+31,32,1,'#646d69');
      }
    }
  }else if(cell===3||cell===5||cell===13){
    if(lamps)return true;
    rect(0,0,256,256,cell===3?'#faf8f0':'#edebe5');
    for(let i=0;i<3500;i++){
      const x=r()*256,y=r()*256;
      rect(x,y,1+r()*2.4,1+r()*2.2,r()<.55?'#473d2d15':'#ffffff72');
    }
    const rows=cell===5?32:8;
    for(let j=0;j<rows;j++){
      const y=j*256/rows,h=256/rows;
      rect(0,y,256,1,cell===3?'#b9b8b452':'#aaa7a5');
      rect(0,y+1,256,1,'#fffef3');
      for(let i=0;i<8;i++)rect(32*i+16*(j%2),y,1,h,cell===3?'#bdb8b73d':'#b6b1ad');
    }
  }else if(cell===4||cell===6||cell===14){
    if(!lamps)shade(0,0,256,256,cell===14?'#445461':'#5f7580','#1b272e');
    else if(cell===4)shade(0,0,256,256,'#71491e','#eab764');
    if(!lamps){
      rect(0,121,256,72,'#14202a54');
      rect(0,55,256,3,'#cfd7e048');
      for(let i=0;i<12;i++)rect(246-i*22,91+r()*52,11,112,'#0b182119');
      if(cell===6)rect(0,0,35,223,'#97a6a755');
    }
    for(const x of [0,121,244])rect(x,0,12,256,lamps?'#0c0907':'#e1ded3');
    for(const y of cell===14?[0,245]:[0,53,245])rect(0,y,256,11,lamps?'#0c0907':'#eeeae0');
  }else if(cell===7)rect(0,0,256,256,lamps?'#f7ca78':'#fff0bf');
  else if(cell===8){
    if(!lamps)shade(0,0,256,256,'#f2e9d9','#cdbfa8');
    type('량강도예술극장',128,129,156,240,lamps?'#931f0a':'#a52b1e');
  }else if(cell===9){
    if(!lamps)rect(0,0,256,256,'#245551');
    type('표파는곳',128,128,156,213,lamps?'#ae9964':'#f7ecd6');
  }else if(cell===10||cell===11){
    if(lamps)return true;
    const red=cell===10;
    const ink=red?'#972522':'#164a5d';
    shade(0,0,256,256,'#f3e9c7',red?'#cf9764':'#a7c6be');
    rect(0,0,256,10,ink);rect(0,239,256,17,ink);
    type(red?'노래와 춤':'음악회',128,54,53,209,ink);
    // A folded fan and a row of piano keys.
    if(red){
      for(let i=0;i<186;i++){
        const a=(i-92.5)*.012;
        for(const [radius,c] of [[88,i%28<14?'#bc3e32':'#eb6550'],[58,'#f4da99'],[51,i%28<14?'#bc3e32':'#eb6550']]){
          rect(126+radius*Math.sin(a),199-radius*Math.cos(a),5,5,c);
        }
        if(i%14===0)for(let j=1;j<83;j++)rect(127+j*Math.sin(a),205-j*Math.cos(a),3,3,ink);
      }
      rect(124,193,10,23,'#4c3122');
    }else{
      rect(26,112,204,83,ink);
      for(let i=0;i<10;i++)rect(29+20*i,115,18,77,'#fff5d3');
      for(const i of [1,2,4,5,6,8,9])rect(22+20*i,114,11,44,'#242631');
    }
  }else if(cell===15){
    if(lamps)return true;
    shade(0,0,256,256,'#edf3ec','#c1d5cf');
    for(let i=0;i<16;i++){
      rect(16*i,0,2,256,'#4546445a');
      rect(16*i+2,0,2,256,'#ffffff72');
    }
  }
  return true;
}
