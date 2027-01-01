// Masikryong Hotel. Keep the original coastal glazing and the hotel
// nameplate. The remaining cells below are local to its lobby and porch.
import { paintHeritage as coastal } from './north-monuments.js';

export function paintHeritage(g,cell,lamps,art){
  if(cell===13)return coastal(g,cell,lamps,art);
  if(![7,8,9,10,11,12,14,15].includes(cell))return false;
  let seed=cell*251;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(a,b,x,y,w,c)=>{
    g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const tile=(x,y,r,c)=>{
    g.fillStyle=c;g.beginPath();g.moveTo(x-r,y);g.lineTo(x,y-r);
    g.lineTo(x+r,y);g.lineTo(x,y+r);g.closePath();g.fill();
  };
  if(cell===7){
    rect(0,0,256,256,lamps?'#ffcc77':'#fff1c2');
    for(let i=0;i<3;i++){
      const v=13+i*8,c=lamps?'#aa6431':'#c08748';
      rect(v,v,256-v*2,3,c);rect(v,253-v,256-v*2,3,c);
      rect(v,v,3,256-v*2,c);rect(253-v,v,3,256-v*2,c);
    }
    tile(128,128,87,lamps?'#ffe7a1':'#fff6cf');
    return true;
  }
  if(cell===8){
    // Maple boards, with taller panels above the dado.
    for(let j=0;j<9;j++){
      const x=j*29;
      rect(x,0,30,256,lamps?(j%2?'#59301c':'#572f1b'):(j%2?'#cf9065':'#c58156'));
      for(let i=0;i<25;i++)
        rect(x+2+rnd()*25,rnd()*256,.4+rnd(),28+rnd()*117,lamps?'#603421':'#b7794f');
      rect(x,0,1.3,256,lamps?'#381b0e':'#8c5634');
    }
    for(const y of [6,181,244])rect(0,y,256,7,lamps?'#2f1409':'#744324');
    for(const y of [5,174,241])rect(0,y,256,2,lamps?'#ad7738':'#ffdc89');
    return true;
  }
  if(cell===9){
    rect(0,0,256,256,lamps?'#653d20':'#bf8757');
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){
      const x=i*32,y=j*64;
      rect(x+1,y+1,30,62,lamps?'#976536':(i+j)%2?'#edc493':'#fbd5a4');
      rect(x+2,y+2,28,1.3,lamps?'#b98049':'#ffe4b0');
    }
    return true;
  }
  if(cell===10){
    // The wood floor is set on the diagonal to the entrance.
    rect(0,0,256,256,lamps?'#623316':'#9a5b34');
    for(let j=0;j<=16;j++)for(let i=0;i<=8;i++){
      const x=i*32+j%2*16,y=j*16;
      tile(x,y,15.55,lamps?'#855732':(i+j)%2?'#dfac78':'#d7a170');
      tile(x,y,12.32,lamps?'#744629':'#bc8456');
      tile(x,y,9.86,lamps?'#895f3c':(j+i)%3?'#d3a36f':'#e8b882');
      tile(x,y,3.3,lamps?'#613a1c':'#a36239');
    }
    return true;
  }
  if(cell===11){
    rect(0,0,256,256,lamps?'#070504':'#c8bdaf');
    for(let j=0;j<22;j++){
      const y=j*12;
      rect(0,y,256,1.1,lamps?'#090807':'#998e84');
      rect(0,y+1.1,256,1,lamps?'#100c07':'#e5daca');
      for(let k=0;k<63;k++)
        rect(rnd()*256,y+2+rnd()*10,rnd()*5,.8,lamps?'#091011':(k%2?'#ac9e8f':'#e0d6c9'));
      for(let i=-1;i<5;i++)rect(66*i+32*(j%2),y,.89,12,lamps?'#100804':'#b6ab99');
    }
    return true;
  }
  if(cell===12){
    // Narrow battens catch the light at the reception desk.
    rect(0,0,256,256,lamps?'#402219':'#844522');
    for(let i=0;i<30;i++){
      const x=i*8.56;
      rect(x+.4,0,7.8,256,lamps?(i%3?'#99552e':'#78441e'):'#ca8c54');
      rect(x+.4,0,1.39,256,lamps?'#c48b46':'#e8b774');
    }
    for(const y of [5,21,231,247])rect(0,y,256,3,lamps?'#452416':'#714526');
    return true;
  }
  if(cell===14){
    // Layered mountain ranges on the panel across the gallery.
    rect(0,0,256,256,lamps?'#755738':'#c6d0c7');
    g.fillStyle=lamps?'#c99755':'#ecc378';
    g.beginPath();g.arc(151,79,28,0,Math.PI*2);g.fill();
    const heights=[117,93,106,63,80,47,70,105,95,122,135,108,123,109,84,108,96];
    for(let j=0;j<4;j++){
      const color=(lamps?['#694630','#463421','#392713','#201b10']:['#a19a8e','#7b7b75','#605a4a','#454237'])[j];
      for(let i=0;i<256;i++){
        const k=Math.floor(i/16),t=i/16-k;
        const y=36*j+heights[k]*(1-t)+heights[k+1]*t+Math.sin(i*.11-j*2.89)*13+rnd()*5;
        rect(i,y,1.28,256-y,color);
        if(y<92)rect(i,y,1.28,Math.min(9,103-y)*rnd(),lamps?'#967656':'#ede1cc');
      }
    }
    for(let i=0;i<48;i++){
      const x=rnd()*256,y=241-rnd()*12,h=13+rnd()*54,c=lamps?'#161710':'#393b29';
      for(let j=0;j<4;j++){
        line(x,y-h+j*h*.16,x-3-j*1.42,y-h*.67+j*h*.16,3.1,c);
        line(x,y-h+j*h*.16,x+3+j*1.42,y-h*.67+j*h*.16,3.1,c);
      }
      line(x,y-h,x,y,2.32,c);
    }
    return true;
  }
  rect(0,0,256,256,lamps?'#2e160d':'#86532b');
  for(const x of [8,132]){
    rect(x,9,114,238,lamps?'#1d1a19':'#363a36');
    for(let j=0;j<2;j++){
      const z=x+4+j*55;
      rect(z,13,51,231,lamps?'#534333':'#90a1a7');
      rect(z,19,51,42,lamps?'#a37849':'#b4c3cb');
      rect(z,69,51,37,lamps?'#795434':'#afbec3');
      line(z,146,z+51,105,9,lamps?'#62513a':'#cad4d1');
      line(z,161,z+51,120,3,lamps?'#58432a':'#bec7c2');
      rect(z,178,51,65,lamps?'#655037':'#819599');
      for(const y of [62,177])rect(z,y,51,6,lamps?'#3d2718':'#5f554e');
    }
  }
  return true;
}
