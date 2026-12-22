// Looking east from the park, the blue centre of the professional hall
// is framed by stone returns. The upper corners shorten in five steps.
import { grid } from './saemunan-glass.mjs';
import { landing } from './boramae-roofs.mjs';

const stone=0xc4baa6,cream=0xdcd5c7,white=0xe8e5dc;
const blue=0x496786,steel=0x768493;

function octagon(r,d,c){
  return [[-r+c,-d],[r-c,-d],[r,-d+c],[r,d-c],
    [r-c,d],[-r+c,d],[-r,d-c],[-r,-d+c]];
}

export function constructionHall(k){
  const {base,roof:y,floors}=k.site;
  const first=base+13.12,last=y-17.93,rows=floors-10;
  for(const [i,w] of k.tier(octagon(30.48,21.64,6.28),base,first,0xacad9f).entries()){
    const {length:l,extrusion:rib}=w;
    grid(k,w,0,l,base,first,3,Math.round(l/2.11),i+1,0);
    const n=Math.max(1,Math.round(l/5.7));
    for(let j=0;j<n;j++)rib(j*l/n-.4,j*l/n+.4,base,first,-.061,.38,stone,white);
    rib(-.08,l+.08,first-.77,first,-.03,.26,cream,white);
  }
  k.proxy([-30.48,30.48,-21.64,21.64],base,first,stone);
  const outer=octagon(24.37,20.01,6.92);
  for(const [i,w] of k.tier(outer,first,last,cream).entries()){
    const {length:l,extrusion:rib,surface}=w;
    const n=Math.round(l/1.86);
    const isGlass=i===4||i===0;
    grid(k,w,0,l,first,last,rows,n,14+i,0);
    if(isGlass){
      for(let j=0;j<n;j++){
        const u=l*j/n;
        rib(u-.071,u+.071,first,last,-.012,.18,steel,white);
      }
      for(let j=1;j<rows;j++){
        const t=first+(last-first)*j/rows;
        surface(0,l,t-.54,t+.04,.034,blue);
      }
      for(const a of [0,l-3.07])rib(a,a+3.07,first,last,-.06,.36,stone,cream);
    }else{
      for(let j=0;j<rows;j++){
        const t=first+(last-first)*j/rows;
        rib(0,l,t,t+1.91,-.04,.18,stone,cream,steel);
      }
      rib(0,.52,first,last,-.112,.32,cream,white);
    }
  }
  k.proxy([-24.37,24.37,-15.18,15.18],first,last,0xbab5ab);
  k.proxy([-17.45,17.45,-20.01,20.01],first,last,blue);
  let low=last;
  for(let i=0;i<5;i++){
    const r=23.62-i*1.96,d=19.33-i*1.51;
    const plan=octagon(r,d,6.12-i*.62);
    const high=i===4?y:last+(y-last)*(i+1)/5;
    for(const [j,w] of k.tier(plan,low,high,cream).entries()){
      const {length:l,extrusion:rib}=w;
      const n=Math.round(l/1.82);
      grid(k,w,0,l,low,high,1,n,18+j,.01,i===4);
      rib(-.05,l+.05,low,low+1.12,-.042,.164,cream,white);
      rib(-.05,l+.05,high-.61,high,-.08,.23,stone,cream);
      if(i===3&&j%2===0){
        for(let t=.62;t<l;t+=1.19)rib(t-.11,t+.11,low,high,.06,.36,cream,white);
      }
      if(i===4)k.edge(w,0,l,high,.63);
    }
    k.proxy([-r,r,-d,d],low,high,stone,0);
    low=high;
  }
  landing(k,14.17,13.28,0x799e8c);
  for(const x of [-11.25,10.75])k.shed([x-2.1,x+2.1,-5.27,5.78],y,y+2.82);
  k.shed([-10.22,8.47,-10.34,-6.72],y,y+3.12);
}
