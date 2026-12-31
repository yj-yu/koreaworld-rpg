import {leaves,petals,fence} from './north-chilbo-print.js';
import {court} from './north-chilbo-wall.js';

export function* soil(k,read,q,plant){
  const {a,b,z,back,length,n}=court(q);
  const d=length-.972,count=Math.floor((b-a-.657)/1.084);
  const span=(b-a-.657)/count;
  const row=z-.481;
  k.place(0,0,0,0);
  for(let i=0;i<count;i++){
    const x=a+.328+span*(.5+i);
    const at=(s,v,h)=>[x+s*span,read(x+s*span,v)+h,v];
    for(let j=0;j<3;j++){
      const v=row-d*j/3,r=row-d*(j+1)/3;
      if(!plant){
        k.face(at(-.467,v,-.047),at(-.426,v,.108),at(-.426,r,.108),at(-.467,r,-.047),0x775036);
        k.face(at(-.426,v,.108),at(.426,v,.108),at(.426,r,.108),at(-.426,r,.108),
          i%2?0x755137:0x6e4d37);
        k.face(at(.426,v,.108),at(.467,v,-.047),at(.467,r,-.047),at(.426,r,.108),0x603f29);
      }else{
        const shade=[0xbed68b,0x96b475,0x99be7e,0xc3c678][(n+i%2)%4];
        const size=.393+((i*3+n*2+j)%6)*.043;
        for(const t of [.284,.763]){
          const w=v+(r-v)*t;
          k.face(at(-.44,w,.056),at(.44,w,.056),at(.44,w-.064,size),at(-.44,w-.064,size),shade,leaves);
        }
        k.face(at(0,v,.058),at(0,r,.058),at(.121,r,size*.93),at(.121,v,size*.93),0xc7db77,leaves);
      }
    }
    if(!plant){
      for(const v of [row,row-d]){
        const u=x-span*.43,b=x+span*.43;
        const a=read(u,v),e=read(b,v);
        k.face([u,a-.112,v],[b,e-.112,v],[b,e+.11,v],[u,a+.11,v],0x755137);
      }
    }
    if(!plant&&n%3!==1){
      const v=back+.151;
      k.face(at(-.5,v,-.07),at(.5,v,-.07),at(.5,v,.536),at(-.5,v,.536),0xfff5ee,fence);
    }
    if(i%3===1)yield;
  }
}
export function flowers(k,q,read){
  const {a,b,z,n}=court(q);
  if(n%3===1)return;
  for(const i of [0,1]){
    const x=i?b-.587:a+.487,v=z-.508;
    const h=2.06+(n*11+i*5)%7*.069;
    k.place(x,read(x,v),v,42-i*66);
    k.box(0,h*.486,0,.031,h*1.143,.032,0x73843e);
    for(let j=1;j<=6;j++){
      const y=j*h/7,u=(j%2?1:-1)*(.337-j*.016);
      k.face([0,y,0],[u*.476,y+.108,.117],[u,y-.064,.073],[u*.433,y+.036,-.071],0x658437);
    }
    k.face([-.265,h-.256,.021],[.265,h-.256,.021],[.265,h+.243,.081],[-.265,h+.243,.081],0xfff6c7,petals);
  }
}
