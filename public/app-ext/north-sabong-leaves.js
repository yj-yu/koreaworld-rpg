import {source} from './north-kimchaek-kit.js';

export const canopy=[187,54,92,71];
const tones={
  spring:['#526c31','#889c44','#a7bb49','#b6cf61'],
  summer:['#20452b','#386030','#56742d','#789946'],
  autumn:['#675224','#90722d','#bb8532','#e7bb45']
};
export function* shade(canvas,key){
  const colors=tones[key]||tones.summer;
  const g=canvas.getContext('2d'),rng=source(16251);
  const [at,y,w,h]=canopy;
  const x=at+(key==='spring'?100:key==='autumn'?200:0);
  g.clearRect(x-3,y-3,w+6,h+6);
  for(let i=0;i<96;i++){
    const a=i*2.39,b=Math.sqrt(rng());
    const u=x+w*(.5+.399*b*Math.cos(a)),v=y+h*(.5+.383*b*Math.sin(a));
    for(let j=0;j<16;j++){
      const t=(rng()-.5)*2.6;
      const r=1.151+rng()*1.527;
      const p=u+(rng()-.5)*11.53,q=v+(rng()-.5)*9.38;
      g.fillStyle=colors[Math.min(3,Math.floor(rng()*2)+(j>9?1:0)+(q<v?1:0))];
      g.beginPath();g.ellipse(p,q,r*1.394,r*.743,t,0,6.284);g.fill();
    }
    if(i%16===15)yield;
  }
}
// The leaves are the last quads in the mesh. Move their texture
// coordinates between three preprinted swatches only on a season change.
export function seasons(mesh,last,lat,y){
  const g=mesh.geometry,uv=g.attributes.uv;
  const count=g.index.count;
  let old='summer',offset=0;
  g.setDrawRange(0,count);
  return read=>{
    const phase=typeof read==='function'?read(Date.now(),lat,y)?.k:read?.k;
    const k=globalThis.__game?.weather?.mode==='snow'?'bare':phase||'summer';
    if(k===old)return;
    old=k;
    g.setDrawRange(0,k==='bare'?last:count);
    if(k==='bare')return;
    const next=k==='spring'?12800:k==='autumn'?25600:0;
    if(next===offset)return;
    const first=g.index.array[last];
    for(let i=first;i<uv.count;i++)uv.array[i*2]+=next-offset;
    uv.clearUpdateRanges();uv.addUpdateRange(first*2,(uv.count-first)*2);
    uv.needsUpdate=true;offset=next;
  };
}
