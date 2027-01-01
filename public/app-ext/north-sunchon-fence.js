import {wood,bricks,rough} from './north-sunchon-ink.js';

// Ends leave openings at the footpaths. The long runs sit behind
// the pavement and are interrupted at each turn into the next court.
const along=[
  [9.413,-48.3,-40.475],[9.413,-36.884,-23.44],[9.413,-21.71,-11.33],
  [9.127,-64.55,-54.96],[9.127,-78.56,-68.891],
  [35.964,-48.098,-38.04],[35.964,-35.411,-23.65],
  [34.581,-81.22,-68.33],[34.581,-66.09,-53.112],
  [63.106,-82.527,-66.269],[63.106,-63.412,-50.585],
  [-11.181,-76.482,-62.241],[-11.181,-59.6,-42.306],
  [-11.181,-39.451,-29.474],[-11.181,-26.302,-13.675],
  [-26.754,-60.117,-46.069],[-26.754,-43.212,-34.486],
  [-26.754,-31.442,-13.675],
];
const across=[
  [-11.33,9.413,16.141],[-11.33,18.856,34.566],
  [-13.675,-42.521,-30.741],[-13.675,-26.754,-11.181],
  [-35.412,9.413,18.548],[-35.412,20.367,32.41],
  [-51.936,9.127,18.664],[-51.936,21.044,31.937],
  [-66.09,9.127,15.524],[-66.09,18.261,31.641],
  [-81.22,17.696,34.581],[-81.22,37.122,56.678],
  [-51.313,35.964,47.371],[-51.313,49.729,63.106],
  [-36.587,38.568,50.369],[-36.587,53.19,59.712],
  [-55.102,-26.754,-11.181],[-35.109,-29.41,-14.314],
];

export function* fences(k,land,place){
  const brick=0xb6a686,cap=0x67695e;
  for(const side of [1,0]){
    for(const [i,[v,left,right]] of (side?along:across).entries()){
      const span=right-left,m=(left+right)*.5,n=Math.max(1,Math.round(span/3.79));
      const H=t=>side?land(v,t):land(t,v);
      const ground=H(m),top=ground+1.146+(i%4)*.073;
      place(side?v:m,side?m:v,side?90:0,ground,span,.26,top-ground+.09);
      const y=top-ground,L=span/n;
      for(let j=0;j<n;j++){
        const u=L*(j+.5)-span/2;
        const base=Math.min(H(m+u-L*.5),H(m+u+L*.5),H(m+u))-ground-.199;
        const color=(i+j)%4===1?0xf1ecdc:(i%3===1?0xe0dece:0xd3c7b1);
        k.box(u,(base+y)*.5,0,L+.008,y-base,.194,color,(i+j)%3?rough:bricks);
        k.box(u,y+.044,0,L-.019,.119,.281,cap);
        k.box(u-L*.5,y*.5-.15,0,.231,y+.41,.288,j%2?0xf2ebde:0xd7c8aa);
        if(j%3===1)k.front(u,.289,.128,L-.14,.58,brick,bricks);
      }
      k.box(span*.5,y*.5-.15,0,.278,y+.41,.327,0xe7dfcb);
      k.box(span*.5,y+.082,0,.345,.117,.426,0x65665d,wood);
      yield;
    }
  }
}
