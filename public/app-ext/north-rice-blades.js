import {series,plate,leaf,stem,plug} from './north-rice-ink.js';

export function* blades(bytes,area){
  const {stroke}=plate(bytes,area),rand=series(5072+area[2]);
  const [,,w,h]=area;
  const cut=area===stem,young=area===plug;
  const count=cut?9:young?8:12;
  for(let i=0;i<count;i++){
    const x=(i+.41+rand()*.17)*w/count;
    const r=(.72+.237*rand())*h;
    const n=area===leaf?9:5;
    for(let j=0;j<n;j++){
      const f=(j+.35+.3*rand())/n-.5;
      const b=(cut?.511:young?.583:.49)*r;
      const g=f*b;
      const u=x+g*.321+(rand()-.5)*.047*b,v=h-r*(.37+rand()*.31);
      const col=cut?[168+rand()*77,118+rand()*69,64+rand()*37]:
        [132+rand()*109,174+rand()*78,72+rand()*98];
      const m=x+g*.69,l=v-r*(.124+.187*rand());
      const end=l-r*(cut?.07:rand()*.231-.024);
      stroke(x+f*(cut?5:2),h,u,v,cut?1.016:.886,col.map(n=>.689*n));
      stroke(u,v,m,l,cut?.865:.716,col);
      stroke(m,l,x+g,end,cut?.717:.613,col);
    }
    yield;
  }
}
