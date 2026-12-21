// Ryugyong General Ophthalmic Hospital. The eye is a recessed strip
// of windows. The wall around it and both reveals are part of the mesh.
export function paintHeritage(g,cell,lamps){
  if(!cell||cell>13)return false;
  let seed=521+cell;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function glass(a,b){
    const grad=g.createLinearGradient(0,0,0,256);
    grad.addColorStop(0,a);grad.addColorStop(1,b);
    rect(0,0,256,256,grad);
  }
  function circle(x,y,r,c){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  function label(s,x,y,h,w,c){
    g.save();g.translate(x,y);g.font='bold '+h+'px "Noto Sans KR", sans-serif';
    g.textBaseline='middle';g.textAlign='center';
    g.scale(w/(g.measureText(s)?.width||w),1);g.fillStyle=c;g.fillText(s,0,0);g.restore();
  }
  function emblem(x,y,c,b){
    g.save();g.translate(x,y);g.strokeStyle=c;g.lineWidth=8;
    g.beginPath();g.moveTo(-104,0);g.quadraticCurveTo(0,-108,104,0);
    g.quadraticCurveTo(0,108,-104,0);g.stroke();
    circle(0,0,51,c);circle(0,0,45,b);circle(0,0,28,c);circle(-9,-10,9,b);g.restore();
  }
  if(cell===1){
    // A single horizon in the glazing, with a reflected row of trees.
    if(!lamps){
      glass('#6fadd9','#24465e');
      for(let i=0;i<15;i++){
        const x=rnd()*256,y=50+rnd()*70;
        for(let j=0;j<10;j++)circle(x+rnd()*46-23,y+rnd()*22,rnd()*15,'rgba(248,249,252,.062)');
      }
      for(let i=0;i<=130;i++){
        const x=i*2,y=177+9*Math.cos(i*.18)+6*Math.sin(i*.4)-rnd()*14;
        rect(x-2,y,4,256-y,'#1f3b45');circle(x,y,3+rnd()*5,'#1f3b45');
      }
      const iris=g.createRadialGradient(128,128,8,128,128,80);
      iris.addColorStop(0,'#143047');iris.addColorStop(.84,'#30597c');iris.addColorStop(1,'#192d4a');
      g.save();g.translate(128,128);g.scale(.19,1);g.translate(-128,-128);
      circle(128,128,81,iris);circle(128,128,16,'#091929');
      circle(121,116,4,'#a9c8d7');g.restore();
    }
    for(let j=0;j<4;j++)for(let i=0;i<33;i++){
      const w=256/33,x=i*w,y=j*64;
      if(lamps)rect(x+.8,y+2,w-1,60,i>13&&i<19?'#0d1725':'#224560');
      else{
        rect(x,y,w,64,rnd()<.33?'rgba(235,240,255,.08)':'rgba(4,15,32,.052)');
        rect(x,y,.64,64,'#1c3551');rect(x,y,w,2.5,'#23374f');
      }
    }
  }else if(cell===2||cell===4){
    const n=cell===4?2:8;
    if(!lamps)glass('#326187','#182a3b');
    for(let i=0;i<n;i++){
      const x=i*256/n,w=256/n,h=cell===4?59:78;
      const lit=cell===4||rnd()>.52;
      if(lamps){
        if(lit){
          rect(x+1,3,w-2,251,cell===4?'#846644':'#755d45');
          rect(x+2,h+10,w-4,165,'#5f5446');
          rect(x+2,193,w-3,63,'#392e2d');
        }
      }else{
        rect(x,0,w,256,rnd()<.41?'rgba(7,18,41,.17)':'rgba(201,221,242,.102)');
        if(cell===2&&rnd()<.4){
          rect(x,3,w,242,'rgba(202,208,206,.46)');
          for(let j=0;j<6;j++)rect(x+j*w/6,3,2.2,239,'rgba(43,56,77,.14)');
        }
        rect(x,0,1.7,256,'#182131');rect(x,h,w,5,'#102438');
        rect(x+2,0,.85,256,'#a2aebe');
      }
    }
  }else if(cell===3||cell===5||cell===6){
    if(!lamps){
      const paving=cell===5,blue=cell===6;
      const base=blue?'#2b428c':paving?'#abaaa2':'#f4f2ed';
      const edge=blue?'#182660':paving?'#676c68':'#a4aaab';
      rect(0,0,256,256,edge);
      for(let j=0;j<8;j++)for(let i=-1;i<8;i++){
        const x=32*i+(paving&&j%2?16:0),y=j*32;
        rect(x+.6,y+.6,30.8,30.8,base);
        rect(x+.6,y+.6,30.8,30.8,'rgba(11,27,49,'+rnd()*(paving?.136:.06)+')');
        rect(x+1,y+1,30,1,'rgba(255,255,255,.19)');
      }
    }
  }else if(cell===7){
    rect(0,0,256,256,lamps?'#f4ddaf':'#fff7e0');
  }else if(cell===8||cell===9){
    if(!lamps)glass('#384e9d','#203779');
    const name='류경안과종합병원';
    for(let i=0;i<4;i++){
      const y=33+63*i,s=name[cell===8?i:i+4];
      if(!lamps){
        label(s,131,y+2,48,152,'#141e43');
        label(s,128,y,48,152,'#ffcd72');
        label(s,126,y-1,48,152,'#e9ad51');
      }else label(s,128,y,48,152,'#c28736');
    }
  }else if(cell===10){
    if(!lamps){
      glass('#335099','#243777');emblem(128,128,'#83bbd2','#314586');
    }else emblem(128,128,'#2d768f','#0a1023');
  }else if(cell===11){
    if(!lamps)glass('#282f32','#181b1b');
    const gold=lamps?'#8d622e':'#edae51';
    emblem(128,92,gold,lamps?'#110e08':'#251e16');
    label('류경안과종합병원',128,194,36,232,gold);
  }else if(cell===13){
    if(!lamps)glass('#1e395d','#122440');
    label('류경안과종합병원',128,133,167,174,lamps?'#d4b980':'#f4dda4');
  }else{
    if(!lamps)glass('#f2f0eb','#d6d8d4');
    emblem(128,93,lamps?'#2b817b':'#138080',lamps?'#070f10':'#eff1ed');
    label('류경안과종합병원',128,204,43,226,lamps?'#a96920':'#a46018');
  }
  return true;
}
