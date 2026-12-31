import {glazing,gable} from './north-pegae-roof.js';

const shell=0xe6d9bf,beam=0x563933;
export function lodging(m,trim,w,d,y,rows,color,doors=0){
  const h=y+rows*3.37;
  m?.block(0,y-2.865,0,w,2.953,d,0x8f847b);
  m?.block(0,y+.012,0,w-.031,3.447,d-.011,0x92543a);
  if(rows>1)m?.block(0,y+3.38,0,w,3.37*(rows-1),d,shell);
  m?.block(0,y-.179,0,w+.127,.247,d+.122,0xc3bbad);
  for(const s of [-1,1]){
    const v=d*.5*s,n=Math.max(2,Math.round(w/3.83));
    for(let j=0;j<rows;j++){
      const a=y+j*3.37;
      trim?.block(0,a+3.19,v,w+.163,.186,.271,beam);
      for(let i=0;i<n;i++){
        const u=w*((i+.5)/n-.5);
        if(s===1&&j===0&&i===doors-1){
          m?.block(u,a+.021,v+.065,2.524,2.813,.195,beam);
          glazing(m,trim,u,a+.29,v+.133,2.046,2.171);
        }else glazing(m,trim,u,a+.841,v,Math.min(w/n*.636,2.521),1.69,s);
      }
      for(let i=0;i<=n;i++)
        trim?.block((w-.215)*(i/n-.5),a+.051,v,.176,3.192,.119,beam);
      if(!j)for(let t=1;t<15;t++)
        trim?.block(0,a+t*.213,v,w-.125,.035,.071,0x744430);
    }
    const x=(w-.121)*.5*s;
    for(let i=-1;i<=1;i+=2){
      const z=d*.269*i;
      for(let j=0;j<rows;j++){
        m?.pane(x+s*.16,y+.938+j*3.37,z,1.713,1.581,0x374c60,0,-s);
        trim?.block(x+s*.132,y+.778+j*3.37,z,.266,.148,2.073,shell);
      }
    }
  }
  gable(m,trim,h+.373,w,d,3.149,color,shell);
  m?.hit(0,0,w,d,h+3.52);
}
