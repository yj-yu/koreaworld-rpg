// One sheet for the animal sheds, pasture and three front doors.
// The cutouts in the sash leave the worker's illuminated pane visible.
import {meadow} from './north-sepho-fibres.js';

export const tin=[4,4,101,63],gate=[113,4,105,63],glass=[228,4,97,63];
export const sash=[334,4,71,63],hut=[415,4,71,63],blank=[502,12,0,0];
export const blades=[3,76,123,73],straw=[135,76,111,73],rut=[255,76,118,73];
export const brick=[382,76,124,73],field=[3,159,123,61],leaf=[135,159,44,61];
export const door=[188,159,85,61],wood=[282,159,82,61],feed=[373,159,79,61];
export const shade=[461,159,45,61];

export function* paint(T){
  const page=document.createElement('canvas');
  page.width=512;page.height=224;
  const g=page.getContext('2d');
  let seed=956266580;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function fill(tone,x,y,w,h){
    g.fillStyle=tone;g.fillRect(x,y,w,h);
  }
  function line(col,w,x,y,u,v){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.strokeStyle=col;g.lineWidth=w;g.stroke();
  }
  const clear=(x,y,w,h)=>g.clearRect(x,y,w,h);
  fill('#fff',493,3,18,57);
  fill('#94a5aa',1,1,107,69);
  for(let j=0;j<17;j++){
    const x=2+j*6;
    fill(j%3?'#d2d4cc':'#c2c1af',x,2,5,67);
    fill('#fff',x+1,2,1,67);
    fill('#71807b',x+4,2,1,67);
    for(const y of [13,53])fill('#857774',x+.3,y,1.16,1.2);
  }
  for(let j=0;j<89;j++)fill('#77675541',3+rand()*102,53*rand()+2,.54,rand()*14);
  fill('#655142',110,2,112,68);
  for(let j=0;j<18;j++){
    const x=112+j*6;
    fill(j%3?'#c5bba7':'#e4d1bc',x,3,5.43,66);
    fill('#efe8c7',x+1,3,.69,66);
  }
  for(const d of [113,166]){
    for(const j of [0,48]){
      fill('#eee7d3',d+j,5,4,61);
      for(const y of [9,56])fill('#3c312b',d+j+.62,y,2.25,1.76);
    }
    line('#f5ead2',4,d+4,58,d+49,12);
    for(const y of [5,58])fill('#fdf7e5',d,y,52,5);
  }
  yield;
  function window(box,n,curtain=false){
    const [x,y,w,h]=box;
    fill('#a69885',x-2,y-2,w+4,h+4);
    fill('#fff4dc',x,y,w,h);
    clear(x+3,y+3,w-6,h-6);
    if(curtain){
      for(let j=0;j<17;j++){
        const shade=j%3?'#c9d5c7':'#e4cfca',t=j*.732;
        fill(shade,x+3+t,y+4,.94,48-j*1.87);
        fill(shade,x+w-4-t,y+4,.94,48-j*1.87);
      }
    }
    for(let i=1;i<n;i++){
      const u=x+Math.round(w*i/n);
      fill('#807e69',u-1,y,3,h);
      fill('#f8efd8',u-1,y,2,h);
    }
    for(const b of (n===4?[18,43]:[20])){
      fill('#897b71',x,y+b,w,4);fill('#fce9cb',x,y+b,w,2);
    }
  }
  window(glass,4);window(sash,3,true);window(hut,2,true);
  fill('#7c5745',185,156,91,67);
  for(const u of [188,231]){
    fill('#b77150',u,159,40,60);
    fill('#f7e4cb',u+4,162,32,31);
    clear(u+6,164,28,27);
    fill('#ccbca7',u+19,164,2,28);fill('#ccbca7',u+5,173,31,2);
    fill('#70432e',u+6,199,28,16);fill('#965535',u+8,201,24,13);
  }
  yield;
  fill('#93847d',379,73,130,79);
  for(let j=0;j<=8;j++)for(let i=-1;i<8;i++){
    const x=382+16*i+8*(j%2),y=74+j*9;
    const w=Math.min(x+15.16,509)-Math.max(380,x);
    if(w>0)fill(['#d3cac1','#c3b2a1','#b3aaa0'][Math.floor(rand()*3)],Math.max(x,380),y,w,7.96);
  }
  fill('#9b6e47',279,156,88,67);
  for(let j=0;j<10;j++){
    fill(j%2?'#cc9e6c':'#e6c38e',280,158+j*6.25,86,5.6);
    for(let u=0;u<9;u++)fill('#7f572b50',282+rand()*63,158+j*6.25+rand()*4,13*rand(),.81);
  }
  yield* meadow({fill,line,rand,g});
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
