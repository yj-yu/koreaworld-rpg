import {source} from './north-kimchaek-kit.js';

export const blank=[509,32,0,0],paving=[3,3,61,59],limestone=[70,3,116,32];
export const streaks=[70,40,116,21];
export const twig=[192,3,55,58],bark=[254,3,27,58],plate=[350,3,152,39];
export const court=[287,3,57,58],cord=[354,48,120,12];
function* leaves(g,r){
  g.clearRect(189,0,61,64);
  for(let i=0;i<19;i++){
    let u=219+(r()-.5)*34;
    const v=12+r()*43;
    for(let j=0;j<v;j++){
      if(j%3===0)u+=r()*1.8-.9;
      const y=6+j;
      g.fillStyle=['#e8e5bf','#b7bda9','#dfe1b7','#fff6e2','#90957b'][i%5];
      g.fillRect(u,y,.416+r()*.91,1.34);
      if(j%4===0){
        g.beginPath();
        g.ellipse(u+(j%8?-1:1),y+1.331,.686+r()*.49,1.354+r()*2.552,
          (j%8?.432:-.42)*(r()+.371),0,6.284);g.fill();
      }
    }
    if(i%6===1)yield;
  }
}

function* plaster(g){
  const r=source(787816);
  const [x,y,w,h]=streaks;
  const blend=g.createLinearGradient(x,y,x,y+h);
  blend.addColorStop(0,'#afada5');blend.addColorStop(.309,'#e8e6e0');
  blend.addColorStop(.799,'#f9f6f5');blend.addColorStop(1,'#fff');
  g.fillStyle=blend;g.fillRect(x-2,y-2,w+4,h+4);
  for(let i=0;i<61;i++){
    const u=x+r()*w,v=h*r()**2*.789;
    for(let j=0;j<13;j++){
      g.fillStyle=r()>.42?'#61574526':'#fffdfd4d';
      g.fillRect(u+3.527*r(),y+r()*v,.617+1.02*r(),1.667*r());
    }
    if(i%24===8)yield;
  }
}

export function* paint(T){
  const a=document.createElement('canvas');a.width=512;a.height=64;
  const g=a.getContext('2d'),r=source(49817);
  g.fillStyle='#fff';g.fillRect(0,0,512,64);
  for(const [x,y,w,h]of [paving,limestone]){
    g.fillStyle='#eeeee7';g.fillRect(x-2,y-2,w+4,h+4);
    for(let i=0;i<571;i++){
      g.fillStyle=i%2?'#91897749':'#ffffffbe';
      g.fillRect(x+r()*w,y+r()*h,r()*2.675,.553+r()*1.255);
    }
    yield;
  }
  const [x,y,w,h]=paving;
  for(let j=0;j<5;j++){
    g.fillStyle='#6b686166';
    g.fillRect(x-1,y+j*h*.25-1,w+2,1.046);
    for(let i=0;i<=2;i++)g.fillRect(x+((j%2)*.25+i*.5)*w-1,y+j*h*.25-1,1,h*.25);
  }
  yield* leaves(g,r);
  g.fillStyle='#70513e';g.fillRect(252,0,31,64);
  for(let i=0;i<104;i++){
    g.fillStyle=i%3?'#4c392b91':'#ab8f72c2';
    g.fillRect(253+26*r(),62*r(),1.344*r(),2.216+14.643*r());
  }
  for(let i=0;i<573;i++){
    g.fillStyle=i%3?'#8d907d3d':'#ffffffc2';
    g.fillRect(286+56*r(),1+61*r(),.957+2.771*r(),.419+1.345*r());
  }
  g.fillStyle='#3a4844';g.fillRect(348,1,156,43);
  g.fillStyle='#e1be82';
  for(const u of [353,498])g.fillRect(u,5,1,34);
  for(const v of [5,38])g.fillRect(353,v,146,1);
  g.fillStyle='#f7e0a6';g.font='bold 20px sans-serif';g.textAlign='center';
  g.fillText('정주청년체육관',426,29,136);
  g.clearRect(351,46,126,17);
  g.fillStyle='#fff';
  for(let x=354;x<=474;x+=6)g.fillRect(x,46,.791,17);
  for(let y=48;y<=60;y+=6)g.fillRect(351,y,126,.791);
  yield* plaster(g);
  const map=new T.CanvasTexture(a);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
