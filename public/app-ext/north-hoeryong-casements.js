// Painted casements and alternate grilles for the two sides of the avenue.
export const pairs=[4,260,120,56],stairs=[132,260,114,56],niche=[254,260,121,56];
export const grille=[383,260,125,56];
export function windows({rect,oval,path,wash,dice}){
  function panes(x,y,w,h){
    rect('#807b6a',x-2,y-2,w+4,h+4);
    rect('#eeeadd',x-1,y-1,w+2,h+2);
    wash(x,y,w,h,'#1d343f','#688084','#a4bcb4');
    for(let j=0;j<2;j++){
      const t=x+w*.5*j;
      if(dice()<.52){
        rect('#b1bcb2',t,y,w*.19,h);
        rect('#d1d0c7',t+.89,y,w*.068,h);
      }else path('#c8dada31',[t,y+5,t+w*.491,y+4,t+w*.49,y+h*.31,t,y+h*.87]);
    }
    rect('#d5d8d2',x+w*.5-1,y,2.05,h);
    rect('#d8d9cd',x,y+6.3,w,1.33);
    rect('#6d6a5b',x-3,y+h+2.1,w+6,1.51);
  }
  rect('#f8f9f4',0,257,128,63);
  for(const x of [12,77])panes(x,274,37,29);
  rect('#d8e2df',129,257,120,63);
  rect('#757d75',164,259,49,59);
  for(const x of [168,191])panes(x,268,17,39);
  wash(251,257,127,63,'#68635c','#898d8b','#bec7c3');
  panes(263,271,27,40);panes(304,271,56,28);
  rect('#59685c',366,266,3,41);
  for(let i=0;i<4;i++)oval(i%2?'#dde2a6':'#69855a',366.87,288+dice()*6,3,2.3);
  rect('#474c48',380,257,132,63);
  for(let j=0;j<4;j++){
    const x=385+j*30;
    wash(x,261,27,54,'#14252d','#b1c3bf','#657e75');
    rect('#cab999',x,277,27,2);
    for(let i=0;i<3;i++)rect('#bba571',x+i*9,262,1.6,52);
    path('#ded3ad',[x+13,283,x+23,297,x+13,311,x+4,297]);
    path('#495457',[x+13,286,x+20,297,x+13,308,x+6,297]);
  }
}
