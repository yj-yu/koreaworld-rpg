import {harvest} from './north-rice-work.js';
import {stem,plug,leaf,ear,series} from './north-rice-ink.js';
import {flood} from './north-rice-tread.js';
const {round,max,min,ceil}=Math;
const settings=[
  [stem,.874,3.174,.171,0xffecd2],
  [plug,.653,2.951,.255,0x9ade5e],
  [leaf,.672,2.819,.856,0x83b350],
  [ear,.809,2.813,.986,0xfff3b1]
];

function place(k,p,x,z,span,h,d,col,art,cross){
  const {to}=p;
  const a=flood-.009,b=a+h;
  if(cross){
    const u=span*.23,v=span*.141;
    k.face(to(x-u,a,z+v),to(x+u,a,z-v),to(x+u+d,b,z-v),
      to(x-u+d,b,z+v),col,art,.69);
  }else{
    const u=span*.501,t=d*(art===stem?5:1.86);
    k.face(to(x-u,a,z+t),to(x+u,a,z-t),to(x+u+d,b,z-t+.036),
      to(x-u+d,b,z+t+.036),col,art,.72);
  }
}

export function* rows(k,p,stage){
  const [art,step,width,h,colour]=settings[stage];
  const job=harvest(p);
  const {levels,cut}=p,start=levels[0]+.677;
  const rand=series(718493753+p.i*1021+stage);
  const count=ceil((levels[levels.length-1]-start-.63)/step);
  for(let j=0;j<count;j++){
    const z=start+j*step;
    const [l,r]=cut(z);
    const left=l+.664,end=r-.664;
    const gap=job&&stage>0&&z-job.v<2.064;
    const parts=gap?[[left,job.u-4.542],[job.u+4.793,end]]:[[left,end]];
    for(const [a,b] of parts){
      const n=max(1,round((b-a)/width)),span=(b-a)/n;
      if(span<.753)continue;
      for(let i=0;i<n;i++){
        const x=a+span*(i+.5),y=h*(.961+.127*rand());
        const d=(.198-rand()*.357)*min(1,y);
        const tone=stage===2&&rand()<.323?0x98bf51:colour;
        place(k,p,x,z,span,y,d,tone,art,false);
        if(i>0&&i<n-1&&(stage===2||(i+j)%(stage===3?4:3)===1))
          place(k,p,x,z,span,y*.944,d,colour,art,true);
      }
    }
    yield;
  }
}
