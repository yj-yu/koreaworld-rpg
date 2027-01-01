import {panes} from './north-kumgol-glass.js';
import {sashes} from './north-kumgol-sashes.js';

export const plain=[481,239,0,0],stone=[5,90,238,71];
export const metal=[253,90,199,70],slats=[460,90,45,70];
export const brick=[5,171,132,75],gravel=[441,174,61,44];
export const cell=[151,214,98,31];
export const drinks=[151,175,101,29];
export const shop=[279,175,124,36],plate=[280,222,128,27];
export function seed(n){
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
function rock(fill,rand){
  fill('#888989',...stone);
  const colours=['#d4c7ae','#c4bcad','#c5bbaf','#ccc8bd','#bcbdb7','#b0aba3'];
  for(let j=0;j<7;j++){
    let x=6;
    for(let i=0;i<18&&x<241;i++){
      const u=x+12+15*rand(),w=(u>230?243:u)-x-1,y=91+10*j;
      fill(colours[Math.floor(6*rand())],x,y,w,9);
      fill('#fffee8a9',x+.75,y,w-1,1);
      fill('#6b635c49',x+.75,y+7.2,w-1,1.76);
      x+=w+1;
    }
  }
}
export function* paint(T){
  const page=panes(false),{fill,g}=page,rand=seed(27103);
  sashes(page);yield;
  rock(fill,rand);
  fill('#ddd2b9',...brick);
  for(let j=0;j<12;j++)for(let i=0;i<10;i++){
    const x=5+i*14-(j%2)*7,y=171+j*6.33;
    fill(rand()<.44?'#beb9b3':'#d6cfc1',Math.max(5,x),y,i===0&&x<4?6.5:13,5.17);
  }
  yield;
  fill('#dedbca',...metal);
  for(let j=0;j<20;j++){
    fill('#9f9f96',254+j*10,90,1.91,70);
    fill('#f9f4df',256+j*10,90,1.74,70);
  }
  fill('#8f9496',...slats);
  for(let i=0;i<8;i++)fill('#dddeda',460,90+i*9,45,6);
  fill('#d9d1b9',...gravel);
  for(let j=0;j<170;j++)fill(j%3?'#e8e4cd':'#a9a393',441+60*rand(),174+42*rand(),.75+rand()*2,1.38);
  yield;
  for(const [part,bg,txt,size] of [[shop,'#365766','식료품',28],
    [plate,'#356b85','금골1동',21],[drinks,'#824e3f','단물',23]]){
    const [x,y,w,h]=part;
    fill(bg,x,y,w,h);
    fill('#e5e2c8',x+2,y+2,w-4,h-4);
    fill(bg,x+3.5,y+3.5,w-7,h-7);
    g.fillStyle='#ffffff';
    g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+size+'px sans-serif';
    g.fillText(txt,x+w*.5,y+h*.514,w-11);
  }
  fill('#e5e6dd',...cell);
  for(let i=0;i<10;i++)for(let j=0;j<3;j++){
    fill(i%2?'#25374d':'#323d51',153+i*9.6,215.5+j*9.8,8.32,8.47);
  }
  const map=new T.CanvasTexture(page.page);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
