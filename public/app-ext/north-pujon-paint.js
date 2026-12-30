// Locally seeded timber, corrugated sheets, furrows and worn tracks.
// Keep a white patch in the upper right for the unpainted triangles.
import {leaves} from './north-pujon-leaves.js';
export const plank=[4,4,120,70],siding=[133,4,105,70],shingle=[247,4,127,70];
export const stone=[384,4,94,70],blank=[499,9,0,0],road=[4,84,122,63];
export const wheel=[134,84,88,63],loam=[230,84,96,63],straw=[334,84,84,63];
export const weave=[427,84,81,63];
// Keep 160 texels for each line of text while fitting all four
// leaf samples on its left. Draw them at the same horizontal scale.
const crop=(x,w)=>[.73*x,156,.73*w,63];
export const cabbage=crop(4,71),leaf=crop(84,45),row=crop(138,122),pine=crop(269,57);
export const corn=[486,20,22,31];
export const left=[251.2,153.6,256,32],right=[251.2,190.4,256,32];

export function* paint(T){
  const page=document.createElement('canvas');
  page.width=320;page.height=140;
  const g=page.getContext('2d');
  // Draw in the same coordinates as the UV rectangles, including
  // the cutouts for the corn and the two lettered strips.
  g.scale(.625,.625);
  let seed=812680667;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const rect=(tone,x,y,w,h)=>{g.fillStyle=tone;g.fillRect(x,y,w,h);};
  function line(t,w,x,y,u,v){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.strokeStyle=t;g.lineWidth=w;g.stroke();
  }
  function disc(t,x,y,r){
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=t;g.fill();
  }
  const tools={g,rand,rect,line,disc,pick};
  rect('#fff',484,0,28,78);
  function boards(x,w,n,col,vertical=true){
    const d=(vertical?w:77)/n;
    for(let i=0;i<n;i++){
      const band=(t,a,b,r,h)=>vertical?rect(t,x+i*d+a,b,r,h):rect(t,x+b,i*d+a,h,r);
      const span=vertical?77:w;
      band(pick(col),0,0,d+.64,span);
      band('#4439318e',0,0,1,span);
      band('#fffff0a0',1,0,.58,span);
      for(let j=0;j<16;j++)band(j%2?'#453e351c':'#fff6e637',1+(d-1.4)*rand(),(span-18)*rand(),.71,17*rand());
      for(const y of [5,span-6])band('#43383588',d*.5,y,1.05,1.1);
    }
  }
  boards(1,126,16,['#ddd7be','#dedac8','#d2cfbb','#ece7cf']);
  boards(130,111,12,['#f1dac1','#f9ead3','#ecd6bc','#dfc9af'],false);
  boards(244,133,22,['#a29582','#7f7568','#9a8d79','#84786b','#918571']);
  for(let j=0;j<8;j++)for(let i=0;i<3;i++){
    const x=381+i*33-(j%2)*16,y=1+j*9.7;
    rect('#736e63',Math.max(381,x),y,x<381?17:33,10);
    rect(pick(['#9d9a8e','#8f8c7f','#aca798']),Math.max(381,x)+.7,y+.8,x<381?16:32.1,8.7);
    if(i===2&&j%2)rect('#999384',x+33,y+.7,17,8.5);
  }
  yield;
  yield* furrows(tools);
  g.save();g.scale(.73,1);
  yield* leaves(tools);
  g.restore();
  // A second row of corn behind the individual stalks. Keep a
  // gutter from the unpainted swatch and the three night lights.
  g.clearRect(483,16,29,39);
  for(let j=0;j<4;j++){
    const x=489+5*j,h=23+rand()*4;
    line('#83aa37',1.34,x,52,x,h);
    for(let i=0;i<6;i++){
      const y=h+1.73+i*3.5+rand()*1.71,s=(i+j)%2?1:-1;
      const w=1.64+i*.256+rand()*.88;
      line(i%3?'#6d963c':'#476630',1.08,x,y+3.39,x+s*w,y);
      line('#a9c55e',.88,x+s*w,y,x+s*(w+.76),y+1.16+rand()*1.51);
    }
    for(const s of [-1,1])line('#f3d786',.94,x,h+1,x+1.13*s,h-2.17);
  }
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

function* furrows({rect,line,pick,rand,g}){
  for(const [a,ink] of [[road,'#aa9474'],[wheel,'#ab916d'],[loam,'#654736']]){
    const [x,y,w,h]=a;
    rect(ink,x-3,y-3,w+6,h+6);
    for(let i=0;i<1182;i++){
      const u=x+w*rand(),v=y+h*rand();
      const t=pick(['#41281945','#53402e29','#d8cdad62','#fff3c72e']);
      rect(t,u,v,rand()*1.91+.34,.45+rand()*.93);
      if(i%9===0)rect(t,u,v,.44,rand()*2);
    }
    yield;
  }
  for(let i=0;i<2;i++){
    const x=146+i*61;
    rect('#5c412725',x-3,82,6,67);
    rect('#efd6ad57',x+3,82,1,67);
    for(let j=0;j<21;j++)line('#43291836',.76,x-3,83+j*3,x+2,84+j*3);
  }
  rect('#b29051',331,81,90,69);
  for(let i=0;i<853;i++){
    const x=337+76*rand(),y=81+56*rand();
    line(pick(['#66462397','#835925a7','#f3df8eaa','#fff1ab82']),
      .86,x,y,x+rand()*8-4,y+4+8*rand());
  }
  rect('#71573d',424,81,87,69);
  for(let i=0;i<12;i++)for(let j=0;j<16;j++){
    rect((i+j)%2?'#c6a26e':'#b08d5a',425+j*5.28,82+i*5.55,4.92,4.78);
  }
  for(const [a,word]of [[left,'부전고원 남새작업반'],[right,'가을남새를 제철에 거두자']]){
    const [x,y,w,h]=a;
    rect('#6c2d2b',x-3,y-3,w+6,h+6);
    rect('#fce1b7',x+1.6,y+1.6,w-3.2,h-3.2);
    rect('#8b2e29',x+3.2,y+3.2,w-6.4,h-6.4);
    g.font='bold 21px sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#fff1d4';g.fillText(word,x+w*.5,y+h*.5,w-15);
  }
}
