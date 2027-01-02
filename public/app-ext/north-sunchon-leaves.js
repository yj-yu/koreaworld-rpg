import {source} from './north-kimchaek-kit.js';

export const canopy=[[396,4,92,56],[396,68,92,56]];

export function* leaves(g){
  const r=source(18621);
  g.clearRect(391,0,104,128);
  for(const [x,y,w,h] of canopy){
    for(let i=0;i<7;i++){
      const X=x+10+i*12,Y=y+11+r()*32;
      g.strokeStyle='#968662';g.lineWidth=1.72;
      g.beginPath();g.moveTo(x+w*.51,y+h*.57);g.lineTo(X,Y);g.stroke();
      for(let j=0;j<7;j++){
        const d=5+r()*4,q=r()-.5;
        const u=Math.min(x+w-9,Math.max(x+9,X+q*22));
        const v=Math.min(y+h-8,Math.max(y+8,Y+r()*25-12));
        g.beginPath();
        for(let m=0;m<12;m++){
          const t=m*Math.PI/6+q,R=d*(m%2?.683:1);
          const a=u+R*Math.cos(t),b=v+R*Math.sin(t)*.843;
          if(m===0)g.moveTo(a,b);else g.lineTo(a,b);
        }
        g.closePath();g.fillStyle=j<3?'#9d9e72':j===6?'#fffbd0':'#e0e2bf';g.fill();
        g.beginPath();g.moveTo(u,v);g.lineTo(u+q*d,v-d*.69);
        g.strokeStyle='#7e754e';g.lineWidth=.74;g.stroke();
      }
      yield;
    }
  }
}
