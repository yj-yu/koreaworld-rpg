import {source} from './north-kimchaek-kit.js';

export const green=[174,4,41,56],gold=[222,4,41,56];
// Keep the same gaps in the crown when the foliage turns.
function* spray(g,[x,y,w,h],tones){
  const r=source(34898);
  g.clearRect(x-3,y-3,w+6,h+6);
  for(let i=0;i<42;i++){
    const a=i*2.395,d=Math.sqrt(r())*.388;
    const v=y+h*(.5+Math.sin(a)*d),u=x+w*(.5+Math.cos(a)*d);
    for(let j=0;j<11;j++){
      const z=v+(r()-.5)*9.44,l=u+(r()-.5)*6.561;
      g.fillStyle=tones[(r()>.61?1:0)+(z<v?1:0)+(j>5?1:0)];
      g.beginPath();g.ellipse(l,z,1.088+r()*.976,.932+r()*.877,r()*3.14,0,6.284);
      g.fill();
    }
    if(i%21===20)yield;
  }
}
export function* foliagePaint(g){
  yield* spray(g,green,['#314b23','#476931','#73943e','#91a64b']);
  yield* spray(g,gold,['#6e552a','#967137','#c29236','#e6bd48']);
}
