// Day paint and aligned night masks for the stadium. One 256 px tile
// per material. Faint reflected light reaches the seats and pitch.
export function paintHeritage(g,k,night){
  if(k<1 || k>9 && k!==11 && k!==15)return false;
  if(night && ![1,2,3,4,8,9].includes(k)){
    if(k===6||k===15){g.fillStyle=k===15?'#142113':'#240e0c';g.fillRect(0,0,256,256);}
    return true;
  }
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  };
  const wash=(x,y,w,h,a,b)=>{
    const col=g.createLinearGradient(x,y,x,y+h);
    col.addColorStop(0,a);col.addColorStop(1,b);box(x,y,w,h,col);
  };
  if(k===1||k===2||k===5||k===6){
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=i*32,y=j*32,n=(i*13+j*3+i*j)%9;
      if(night){
        if(n<3)box(x+2,y+2,28,27,n===0?'#c1783c':'#999369');
      }else if(k===6){
        box(x,y,32,32,'#974e48');
        wash(x+1,y+1,29,29,n<2?'#f39488':'#e78e81',n<3?'#c66d62':'#bc5e5b');
        box(x+4,y+2,23,2,'#f1a190');box(x+4,y+27,23,2,'#aa504f');
        box(x+3,y+7,2,12,'#cd7269');
      }else if(k===5){
        box(x,y,32,32,'#a69b8a');
        box(x+.8,y+.8,30.4,30.4,n<3?'#e0daca':'#d7ccbb');
      }else{
        box(x,y,32,32,'#b7bdba');
        box(x+1,y+1,30,30,'#364345');
        wash(x+2,y+2,28,27,k===1?'#275376':'#303c3b',k===1?'#7095a4':'#595f58');
        for(let t=0;t<7;t++)box(x+2+4*t,y+26-(t+n)%4,4,(t+n)%4+3,'#2c4248');
        box(x+1,y+8,30,1,'#b1a68e');box(x+15,y+2,1,27,'#b6b3a5');
        if(n===3)box(x+2,y+2,12,8,'#d7c19a');
      }
    }
  }else if(k===3){
    box(0,0,256,256,night?'#fff4cb':'#f7f1de');
  }else if(k===4){
    if(!night)wash(0,0,256,256,'#243840','#526464');
    for(let j=0;j<2;j++){
      const u=j*128;
      box(u+12,10,104,38,night?'#c49852':'#a8aca2');
      if(night)continue;
      box(u+12,64,106,152,'#243c46');box(u+14,66,102,147,'#405867');
      box(u+15,139,99,13,'#d3bd86');box(u+15,150,99,2,'#ada07c');
    }
  }else if(k===7){
    box(0,0,256,256,'#a35443');
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#eee7d6';
    g.font='bold 26px sans-serif';
    for(let n=0;n<8;n++){
      g.save();g.translate(131,240-32*n);g.scale(5.8,1);g.fillText(String(n+1),0,0);g.restore();
    }
  }else if(k===8){
    // A blank pre-match board with two amber zeroes. No real event data.
    if(!night){
      box(0,0,256,256,'#151e21');
      for(let j=0;j<256;j+=8)box(0,j,256,2,'#233736');
      box(14,22,228,2,'#4d5a53');box(14,232,228,2,'#4d5a53');
    }
    const bulb=night?'#ff992b':'#f5be62';
    for(const x of [74,182]){
      for(let j=0;j<=20;j++)for(let i=0;i<=10;i++){
        if(i>1&&i<9&&j>1&&j<19)continue;
        dot(x-30+i*6,48+j*8,2.52,bulb);
      }
    }
    for(const y of [116,140])dot(128,y,3.7,bulb);
  }else if(k===9){
    if(!night){
      box(0,0,256,256,'#343c3d');
      dot(128,128,120,'#65716f');dot(128,128,108,'#252c2d');
    }
    dot(128,128,96,night?'#b9cde1':'#8f9c98');
    dot(128,128,79,night?'#fcf9e8':'#b6bbaf');
    dot(128,128,41,night?'#ffffff':'#f4eee0');
  }else{
    box(0,0,256,256,k===11?'#e8e8dc':'#f2f3eb');
    let seed=87;
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    if(k===11)for(let j=0;j<64;j++)box(rnd()*256,rnd()*256,14+23*rnd(),31*rnd(),'rgba(70,92,34,.17)');
    for(let i=0;i<4300;i++)box(rnd()*256,rnd()*256,1+rnd()*4,k===11?1.86:.65,k===11?'#aabd94':'#bdcfaf');
  }
  return true;
}
