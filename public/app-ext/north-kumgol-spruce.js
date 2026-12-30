// Drooping outer tips, high notches and a narrower, taller leader.
// Reuse the same irregular profiles under the winter snow.
import {seed} from './north-kumgol-paint.js';

const boughs=[0x294933,0x2f583c,0x416f4c,0x507657,0x6b8960];
export function fir(k,x,y,z,h,key,frost){
  const r=seed(key*47587+87103);
  const slim=.819+.323*r(),count=key%3?4:5;
  k.place(x,y,z,key*131.07);
  if(!frost)k.barrel(0,0,[[-.07,.074,0x665140],[h*.61,.031]],5);
  for(let j=0;j<count;j++){
    const u=j/(count-1),m=j%2?10:8;
    const a=h*(.173+u*.521),b=h*(.583+u*.417);
    const star=h*slim*(.253-.154*u);
    const q=j*.758+.044*r(),s=frost?.031:0;
    let last,first;
    for(let i=0;i<=m;i++){
      const w=q+Math.PI*2*i/m,d=star*(i%2?.512+.259*r():.834+.306*r());
      const v=a+h*(i%2?.056+.026*r():.036*r());
      const coverage=frost?.787:1;
      const radius=d*coverage,tip=b+(v-b)*coverage+s;
      const p=i===m?first:[radius*Math.cos(w),tip,radius*Math.sin(w)];
      if(last){
        const c=frost?(i%2?0xe9f2fa:0xcbd8dd):boughs[Math.min(4,j+(i%2))];
        k.face(last,p,[0,b+s,0],null,c,null,frost?.91:.82);
      }else first=p;
      last=p;
    }
  }
}
