// Reuse the panes, door skins and sheet metal in a single local print.
export const paper=[504,201,0,0];
export const pane=i=>[4+i%8*64,4,56,63];
export const door=i=>[4+(i%3)*56,78,48,80];
export const tin=[174,79,158,78],steps=[340,78,94,81];
export const numeral=i=>[5+i*38,171,30,32];
export const rail=[241,169,194,35],louvre=[443,81,65,75];
export const globe=[501,171,8,10];
export const brick=[442,169,52,35];

export function* print(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=208;
  const g=canvas.getContext('2d');
  function rect(c,x,y,w,h){
    g.fillStyle=c;g.fillRect(x,y,w,h);
  }
  function ramp(x,y,w,h,a,b){
    const gradient=g.createLinearGradient(x,y,x,y+h);
    gradient.addColorStop(0,a);gradient.addColorStop(1,b);
    g.fillStyle=gradient;g.fillRect(x,y,w,h);
  }
  rect('#ffffff',0,0,512,208);
  for(let i=0;i<8;i++){
    const x=i*64;
    const frame=i%3?'#e2e8e0':'#b3c8cb';
    rect('#8e9393',x,0,64,71);
    rect(frame,x+3,3,58,65);
    ramp(x+6,6,52,59,i===2?'#c5b589':'#435363',i===2?'#ffc581':'#9aadbb');
    for(let j=0;j<10;j++){
      const top=35+Math.sin(j*.86+i)*5+Math.sin(j*2)*4;
      rect('#48505963',x+6+j*5.2,top,5.23,65-top);
    }
    if(i%3!==1){
      const hue=['#dfa996','#d5b085','#e4d3be','#acc1ce'][i%4];
      for(let j=0;j<7+i%5;j++){
        const u=i%2?x+6+1.55*j:x+56-1.55*j;
        rect(j%3?hue:'#e7e0cb',u,7,1.59,55);
      }
    }
    rect('#24344783',x+5,7,53,6);
    rect('#3d4244ad',x+29,6,5,60);
    rect(frame,x+29,6,2.6,59);rect(frame,x+5,22,54,2.5);
    if(i===6||i===3){
      rect('#948167',x+34,53,11,9);
      rect('#49614b',x+32,47,11,7);
      rect('#627c55',x+37,39,9,12);
    }
  }
  yield;
  for(let i=0;i<3;i++){
    const x=i*56;
    const face=['#54859f','#50887d','#737c84'][i];
    rect('#d5d7d3',x,75,56,87);
    rect('#303946',x+2,77,52,82);
    for(const u of [x+4,x+29]){
      rect(face,u,78,23,80);
      ramp(u+3,81,17,37,'#243446','#7393a8');
      for(let j=0;j<3;j++)rect('#e0ece9',u+3,90+10*j,17,1.3);
      rect('#dfebe9',u+11,81,1,36);
      rect('#314956',u+3,124,17,31);
      rect(face,u+4,125,15,28);
      rect('#ded7c1',u+(u===x+4?19:2),116,2.4,11);
    }
  }
  rect('#fffdf5',170,75,166,88);
  for(let i=0;i<22;i++){
    const x=170+i*7.57;
    rect('#cfc7c4',x,75,1.9,88);
    rect('#bfb3ae',x+.5,75,.7,88);
    rect('#efe7e2',x+2,75,1.46,88);
  }
  rect('#938c80',338,74,99,89);
  for(let j=0;j<5;j++)for(let i=0;i<4;i++){
    const x=339+24.5*i,y=74+17.6*j;
    rect('#ebe5d8',x,y,23.8,17);
    rect((j*3+i)%4?'#d8d2c6':'#d1cbbb',x+1.3,y+1,22,15.6);
  }
  rect('#7b898d',439,74,73,89);
  for(let j=0;j<17;j++){
    rect('#344855',440,76+5*j,71,4.8);
    rect('#aec1c0',440,76+5*j,71,1.35);
  }
  yield;
  for(let i=0;i<6;i++){
    const x=2+38*i;
    rect('#21547a',x,166,36,42);
    rect('#e5eff0',x+3,170,30,34);
    rect('#275980',x+4,171,28,32);
    g.textBaseline='middle';g.textAlign='center';g.font='bold 28px sans-serif';
    g.fillStyle='#faf4e5';g.fillText(String(i+1),x+18.5,188,21);
  }
  rect('#e0e3de',238,166,201,41);
  for(let j=0;j<28;j++){
    const x=239+j*7.1;
    rect('#678694',x,173,5,21);rect('#475869',x,172,5,8);
  }
  for(let j=0;j<5;j++)for(let i=0;i<4;i++){
    const x=439+16*i,y=165+8.3*j;
    rect('#cd8e72',x,y,15,7.4);rect('#995c48',x,y+6,15,1.5);
  }
  // Keep the white sample outside every neighbouring patch.
  rect('#ffffff',497,166,15,42);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// A few occupied rooms and the small lamp under each canopy.
// One texel covers two paint pixels. Data rows start at the bottom.
export function litRooms(T){
  const pixels=new Uint8Array(256*104*4);
  const patch=(x,y,w,h,r,g,b)=>{
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
      const p=((103-j)*256+i)*4;
      pixels[p]=r;pixels[p+1]=g;pixels[p+2]=b;pixels[p+3]=255;
    }
  };
  for(const x of [68,80]){
    patch(x,4,10,7,117,74,31);
    patch(x,13,10,18,89,56,28);
  }
  // A narrow strip showing through the hanging curtain.
  patch(208,4,7,7,61,54,36);
  patch(208,13,7,18,46,39,22);
  patch(249,84,6,8,189,151,94);
  const light=new T.DataTexture(pixels,256,104);
  light.needsUpdate=true;
  return light;
}
