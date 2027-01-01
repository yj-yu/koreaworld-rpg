import {source} from './north-kimchaek-kit.js';

// Two small cutouts in the unused edge of the enamel lettering sheet.
const leaves=[436,3,57,58],blades=[436,67,57,58];
export function* brush(g){
  const rand=source(5142);
  g.clearRect(432,0,65,128);
  for(let j=0;j<13;j++){
    const u=Math.cos(j*2.399)*Math.sqrt(j/13);
    const v=Math.sin(j*2.399)*Math.sqrt(j/13);
    for(let i=0;i<17;i++){
      const x=465+u*20+12*(rand()-.5),y=32+v*20+13*(rand()-.5);
      g.beginPath();
      const c=Math.floor(255*(.673+.181*rand()-.128*v));
      g.fillStyle='rgb('+c+','+c+','+c+')';
      g.ellipse(x,y,1.187+rand(),2.113+1.6*rand(),rand()*3.142,0,6.284);
      g.fill();
    }
    if(j%6===5)yield;
  }
  for(let i=0;i<38;i++){
    const x=441+46*rand(),d=465-x;
    const bottom=124,reach=122-rand()*44,lean=(rand()-.5)*5;
    g.beginPath();
    g.moveTo(x+d*.338-2,bottom);
    g.lineTo(x+d*.09-1+lean,reach*.6+48);
    g.lineTo(x,reach-7);
    g.lineTo(x+d*.09+1+lean,reach*.6+48);
    g.lineTo(x+d*.338+2,bottom);g.closePath();
    g.fillStyle=i<18?'#c4c3b9':'#f4f9ed';g.fill();
  }
}
export function spray(k,x,y,z,w,h,a,color,grass=false){
  const u=Math.cos(a)*w*.5,v=Math.sin(a)*w*.5;
  const s=grass?0:.426;
  k.face([x-u,y,z-v],[x+u,y,z+v],[x+u+v*s,y+h,z+v-u*s],
    [x-u+v*s,y+h,z-v-u*s],color,grass?blades:leaves,.69);
}
