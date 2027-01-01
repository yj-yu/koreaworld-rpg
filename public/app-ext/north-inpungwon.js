// White and grey plaster by day. At night the lamps wash the columns
// in amber, with cool light grazing the tiles from below (NORTH_PHOTOS).
export function paintHeritage(g,k,night){
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function line(x,y,u,v,c,w){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  }
  function gradient(a,b,c){
    const t=g.createLinearGradient(0,0,0,256);
    t.addColorStop(0,a);t.addColorStop(.5,b);t.addColorStop(1,c);
    fill(0,0,256,256,t);
  }
  if(k===0)return true;
  if(k===7){
    // 인풍원. Draw the strokes so a compact atlas needs no web font.
    const gold=night?'#f2a748':'#ffdd92';
    fill(0,0,256,256,night?'#0f0d05':'#4e3124');
    const rule=(x,y,u,v)=>line(x,y,u,v,gold,7.5);
    const ring=(x,y,w,h)=>{
      g.beginPath();
      for(let j=0;j<=28;j++){
        const a=j*Math.PI/14,u=x+w*Math.cos(a),v=y+h*Math.sin(a);
        if(!j)g.moveTo(u,v);else g.lineTo(u,v);
      }
      g.lineWidth=7.5;g.strokeStyle=gold;g.stroke();
    };
    for(const y of [15,241])line(6,y,250,y,gold,6);
    g.save();g.translate(10,39);g.scale(.96,2.17);
    ring(25,25,16,18);rule(57,3,57,58);
    rule(20,54,20,77);rule(20,77,64,77);
    rule(87,6,151,6);rule(95,9,98,28);rule(142,9,139,28);rule(87,30,151,30);
    rule(82,43,156,43);rule(119,43,119,54);ring(119,67,22,11);
    ring(190,16,14,12);rule(168,41,213,39);rule(190,43,190,54);
    rule(207,51,227,51);rule(227,4,227,60);rule(183,59,183,77);rule(183,77,233,77);
    g.restore();
    return true;
  }
  if(k===4){
    gradient(...(night?['#626450','#969774','#d1d9bc']:['#546462','#647b79','#47585c']));
    for(let i=0;i<256;i+=32){
      fill(i+8,0,15,256,night?'#b3bea0':'#6c8280');
      line(i+8,0,i+8,256,night?'#d8e2c6':'#bbc7be',4);
      line(i+24,0,i+24,256,night?'#526044':'#293e45',5);
      for(let y=42;y<256;y+=49)fill(i+6,y,21,4,night?'#747963':'#344b4b');
    }
    return true;
  }
  if(k===1||k===2||k===3||k===13){
    const metal=k===3;
    const frame=night?'#161714':metal?'#cbb387':'#f5f3e8';
    const n=k===13?4:1;
    if(night){
      if(k===2||metal)gradient('#4f3720','#996126','#e79b45');
      else gradient('#271e12','#5a361b','#765024');
    }else gradient('#9da99f','#708281','#425755');
    for(let i=0;i<n;i++){
      const x=i*256/n,w=256/n;
      fill(x,0,w*.079,256,frame);fill(x+w*.925,0,w*.075,256,frame);
      fill(x+w*.483,0,w*.041,256,frame);
      if(!night)fill(x+w*.108,29,w*.34,181,'#596666');
      if(metal){
        for(const u of [.24,.75])fill(u*256,10,9,245,frame);
        for(const u of [.429,.546])fill(u*256,117,6,47,night?'#94663e':'#ffe4b1');
      }
    }
    for(const y of [0,59,245])fill(0,y,256,11,frame);
    if(metal)fill(0,234,256,16,frame);
    return true;
  }
  if(k===11&&night){gradient('#ffb244','#985419','#361905');return true;}
  if(k===14||k===15){
    if(night){
      if(k===15)fill(0,0,256,256,'#ffe9bd');
      else gradient('#ffb35c','#bb7329','#54280d');
    }
    return true;
  }
  if(night&&k!==5&&k!==12)return true;
  if(k===5||k===12){
    const beam=night?'#7d6741':k===5?'#365352':'#607573';
    fill(0,0,256,256,beam);
    for(let i=0;i<256;i+=32){
      fill(i+4,25,24,211,night?'#e2a751':'#9baea6');
      fill(i+9,118,14,110,night?'#ffcd62':'#eff4e8');
    }
    for(const y of [10,222])fill(0,y,256,16,night?'#cb8a35':'#e8dfd0');
  }else if(k===6||k===8){
    const n=k===6?2:8;
    fill(0,0,256,256,'#9b9f9d');
    for(let i=0;i<8;i++)for(let j=0;j<n;j++)
      fill(i*32+1,j*256/n+2,30,256/n-4,(5*i+j)%3?'#e7e5da':'#f1eee7');
  }else if(k===9){
    // Pictograms on the notice beside the entry are approximate.
    fill(0,0,256,256,'#cdd6db');fill(22,22,212,15,'#4d6185');
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){
      const x=17+i*57,y=53+j*97;
      fill(x,y,47,65,'#eef3f9');fill(x+4,y+4,39,48,'#88b9c9');
      fill(x+6,y+14+j*7,16,31,'#50809a');fill(x,y+71,45,6,'#59747a');
    }
  }else if(k===10){
    fill(0,0,256,256,'#45615a');
    for(let i=-256;i<512;i+=38){
      line(i,0,i+256,256,'#bdcfc4',7);
      line(i,0,i-256,256,'#c5d5cb',7);
    }
  }
  return true;
}
paintHeritage.compact=true;
