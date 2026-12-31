import {plate,series,ear,hay} from './north-rice-ink.js';

export function* grains(bytes){
  const {stroke}=plate(bytes,ear),rand=series(183203596);
  const [, ,w,h]=ear;
  for(let n=0;n<22;n++){
    const i=(n*7)%22,x=(i+.5)*w/22,y=7+rand()*27;
    const d=rand()>.61?-1:1,stalk=[206,172,65];
    const s=x-7*d;
    stroke(s,h,x-d*4,y+13,.884,stalk);
    stroke(x-4*d,y+13,x,y,.982,[243,196,76]);
    const at=t=>[x+d*t*10.83,y-8*t+25*t*t];
    for(let i=0;i<10;i++){
      const a=at(i*.1),b=at(.1+i*.1);
      stroke(...a,...b,.822,stalk);
      for(const j of [-1,1]){
        const x=a[0]+d*(rand()-.52)*3+j*2,y=a[1]+rand()*3;
        const f=.79+.21*rand();
        stroke(a[0],a[1],x,y+1,.771,[229,158,52]);
        stroke(x,y,x+j*.673,y+1.66,1.145,[253*f,215*f,108*f]);
      }
    }
    yield;
  }
}
export function* straw(bytes){
  const {stroke}=plate(bytes,hay),rand=series(718493754);
  for(let i=0;i<280;i++){
    const x=rand()*hay[2],v=rand()*10.6,c=.54+.46*rand();
    const rgb=[250*c,203*c,107*c],u=x+5*rand()-3;
    stroke(x,hay[3],u,27,1.24,rgb);
    stroke(u,27,x+3,v,.831,rgb);
    if(i%27===0)yield;
  }
}
