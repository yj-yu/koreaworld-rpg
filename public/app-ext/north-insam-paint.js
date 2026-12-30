import {growing} from './north-insam-shoot.js';

export const thatch=[5,4,226,91],ends=[5,105,226,49];
export const cloth=[241,4,143,94],timber=[483,4,22,108],log=[402,6,68,91];
export const soil=[243,111,136,43],dirt=[388,114,88,45];
export const stones=[440,167,38,46];
export const weave=[319,166,115,48],plain=[488,181,0,0];
export function seed(n){
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
export function* paint(T){
  const page=document.createElement('canvas');
  page.width=384;page.height=234;
  const g=page.getContext('2d'),r=seed(71613);
  g.scale(.75,.75);
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(c,x,y,u,v,s)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.lineWidth=s;g.strokeStyle=c;g.stroke();
  };
  const oval=(c,x,y,t,w=t)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,t,w,0,0,Math.PI*2);g.fill();
  };
  fill('#fff',458,166,53,54);
  fill('#965f34',2,2,232,95);
  fill('#654321',2,103,231,18);
  const tones=['#996039','#b97c42','#dfa661','#926335','#c79557'];
  for(let j=0;j<920;j++){
    const x=4+r()*228,y=3+r()*82;
    line(tones[j%5],x,y,x+13*r()-6,Math.min(98,y+8+44*r()),.7+1.65*r());
    if(j<343)line(tones[j%5],x,104,x+14*r()-7,121+32*r(),.91+2*r());
    if(j%148===0)yield;
  }
  for(let i=0;i<9;i++)fill(i%2?'#b17b3b':'#533826',5,5+i*10.754,226,1.18);
  for(let i=0;i<4;i++){
    const x=21+i*62;
    fill('#573522',x,2,2.3,97);
    fill('#ffdda1',x+2,2,1.4,97);
  }
  fill('#285d69',239,1,147,100);
  for(let i=0;i<51;i++)line('#4386a5',240+i*2.81,2,240+i*2.81,100,.93);
  for(let i=0;i<29;i++)fill('#213e45',240,3+3.34*i,145,1);
  yield;
  fill('#85572d',400,4,73,96);fill('#a7845c',481,1,27,112);
  for(let i=0;i<134;i++){
    const x=i<94?402+66*r():483+18*r();
    const y=6+71*r();
    line(tones[i%5],x,y,x+r()*2,y+13+11*r(),.77+2*r());
  }
  for(const t of [14,24,84,97])fill('#554333',482,t,24,2);
  fill('#755038',241,108,140,49);fill('#dbc097',386,110,92,51);
  for(let i=0;i<377;i++){
    oval(i%2?'#9d6948':'#503524',244+134*r(),110+44*r(),1+1.27*r(),.61+r());
    oval(i%2?'#ebd5af':'#cfb487',389+84*r(),113+45*r(),.4+2*r(),.41+r());
  }
  fill('#7f522f',316,164,122,53);
  for(let i=0;i<14;i++)for(let j=0;j<8;j++){
    fill(i%2?'#e0ba79':'#e7bb62',318+8.46*i,166+j*6,7.86,5.11);
    if((i+j)%2)fill('#ba8d54',321+8.46*i,166+j*6,2.06,7.02);
  }
  fill('#e7dac0',438,164,42,51);
  for(let i=0;i<4;i++)for(let j=0;j<7;j++){
    oval(['#906e55','#b29271','#a07a5e','#ac8c69'][(i+j)%4],
      443+9*i+3.5*(j%2),169.6+6.78*j,3.96,2.764);
  }
  yield* growing({g,r,line,oval});
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
